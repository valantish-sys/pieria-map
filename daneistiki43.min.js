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
    animals:  { lbl: "Ζώα", prefix: "ΖΩ", color: "#16a34a", stems: ["ζωα", "ζωο", "φαρμα", "σκυλ", "γατ", "αρκουδ", "λυκο", "λιονταρ", "πουλι", "δελφιν", "αλεπ", "λαγο", "χελων", "ποντικ", "δεινοσαυρ", "μελισσ"] },
    fairy:    { lbl: "Παραμύθια", prefix: "Π", color: "#7c3aed", stems: ["παραμυθ", "μαγισσ", "πριγκιπ", "δρακ", "βασιλια", "βασιλισσ", "βασιλοπ", "νεραιδ", "ξωτικ", "καστρ", "πειρατ"] },
    emotions: { lbl: "Συναισθήματα", prefix: "ΣΥΝ", color: "#e11d48", stems: ["αγαπ", "φιλια", "φιλοσ", "φιλοι", "θυμο", "θυμω", "φοβ", "χαρα", "χαρουμ", "λυπη", "λυπημ", "συναισθημ", "καρδι", "μοναξ", "ονειρ", "θαρρ", "εκφοβισμ"] },
    nature:   { lbl: "Φύση & Γνώσεις", prefix: "ΓΝ", color: "#0284c7", stems: ["φυση", "δασο", "δαση", "θαλασσ", "πλανητ", "διαστημ", "επιστημ", "οικολογ", "ανακυκλωσ", "δεντρ", "ουραν", "καιρο", "εκθεσ", "γραμματικ", "μαθηματικ", "γλωσσ", "ορθογραφ", "λυσαρ", "βοηθημ", "ασκησ", "λεξικ", "εγκυκλοπαιδ", "γεωγραφ", "φυσικ"] },
    hist:     { lbl: "Μυθολογία & Ιστορία", prefix: "ΙΣΤ", color: "#9a3412", stems: ["ιστορ", "μυθολογ", "μυθο", "ηρακλ", "οδυσσε", "αρχαι", "ελλαδ", "1821", "1940", "βυζαντ", "τροι", "θησε"] }
  };

const LS_KEYS = {
    dbUrl: "dl_db_url_v1",
    catTs: "dl_cat_ts_v1",
    catData: "dl_cat_data_v1",
    favs: "dl_favs_v1",
    read: "dl_read_v1",
    holdsRate: "dl_holds_rate_v1",
    admEm: "dl_adm_em_v1",
  diceAge: "dl_dice_age_v1",
 stuMem: "dl_stu_mem_v1",
    stuList: "dl_stu_list_v1",
    myHolds: "dl_my_holds_v1",
    lockAddAge: "dl_lock_add_age_v1",
    invData: "dl_inv_v1",
enrTried: "dl_enr_tried_v1",
    grFixSkip: "dl_grfix_skip_v1",
    bkpTs: "dl_bkp_ts_v1",
    bkpOps: "dl_bkp_ops_v1",
    metaData: "dl_meta_v1",
    admOff: "dl_adm_off_v1"
  };
const HOLD_TTL_MS = 48 * 3600000;
  const NEW_BOOK_MS = 14 * 86400000;
  const getOrthodoxEasterMs = (year) => {
    const a = year % 4, b = year % 7, c = year % 19;
    const d = (19 * c + 15) % 30;
    const e = (2 * a + 4 * b - d + 34) % 7;
    const month = Math.floor((d + e + 114) / 31);
    const day = ((d + e + 114) % 31) + 1;
    return new Date(year, month - 1, day + 13, 12, 0, 0, 0).getTime();
  };
 const isSchoolClosedDay = (d, withSummer = true) => {
    const wd = d.getDay();
    if (wd === 0 || wd === 6) return true;
    const m = d.getMonth(), dt = d.getDate();
    if (withSummer && ((m === 5 && dt >= 16) || m === 6 || m === 7 || (m === 8 && dt <= 10))) return true;
    if ((m === 11 && dt >= 24) || (m === 0 && (dt <= 7 || (dt === 8 && wd === 5)))) return true;
    if ((m === 0 && dt === 30) || (m === 2 && dt === 25) || (m === 4 && dt === 1) || (m === 9 && dt === 28) || (m === 10 && (dt === 17 || dt === 25))) return true;
    const dayMid = new Date(d.getFullYear(), m, dt, 12, 0, 0, 0).getTime();
    const diffEaster = Math.round((dayMid - getOrthodoxEasterMs(d.getFullYear())) / 86400000);
    return (diffEaster >= -6 && diffEaster <= 7) || diffEaster === -48 || diffEaster === 50;
  };
const calcSchoolHoldExp = (startMs) => {
    let cur = Number(startMs) || Date.now();
    let rem = HOLD_TTL_MS;
    for (let guard = 0; guard < 110 && rem > 0; guard++) {
      const d = new Date(cur);
      const nextMid = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0).getTime();
      const seg = Math.max(1, nextMid - cur);
      if (isSchoolClosedDay(d)) { cur = nextMid; continue; }
      if (rem <= seg) return cur + rem;
      rem -= seg;
      cur = nextMid;
    }
    return cur + rem;
  };
  const fmtHoldRem = (expMs, now = Date.now()) => {
    const hrs = Math.max(1, Math.ceil((expMs - now) / 3600000));
    return hrs > 48 ? `έως ${fmtShortTs(expMs)}` : `${hrs}ώ ακόμα`;
  };
  const fmtShortTs = (ms) => {
    if (!ms) return "-";
    const d = new Date(ms);
    return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  };
 const calcDueEndMs = (days, baseMs = Date.now()) => {
    const d = new Date(baseMs + days * 86400000);
    for (let guard = 0; guard < 30 && isSchoolClosedDay(d, false); guard++) {
      d.setDate(d.getDate() + 1);
    }
    d.setHours(23, 59, 59, 999);
    return d.getTime();
  };
  const isLoanOverdue = (l, now = Date.now()) => {
    if (!l?.dueMs || l.retTs) return false;
    const d = new Date(l.dueMs);
    d.setHours(23, 59, 59, 999);
    return now > d.getTime();
  };

  const EN_TO_EL = { a:"α",b:"β",c:"ψ",d:"δ",e:"ε",f:"φ",g:"γ",h:"η",i:"ι",j:"ξ",k:"κ",l:"λ",m:"μ",n:"ν",o:"ο",p:"π",r:"ρ",s:"σ",t:"τ",u:"θ",v:"ω",w:"σ",x:"χ",y:"υ",z:"ζ" };
  const PHON_EL_1 = { a:"α",b:"β",c:"κ",d:"δ",e:"ε",f:"φ",g:"γ",h:"η",i:"ι",j:"τζ",k:"κ",l:"λ",m:"μ",n:"ν",o:"ο",p:"π",q:"κ",r:"ρ",s:"σ",t:"τ",u:"υ",v:"β",w:"ω",x:"χ",y:"υ",z:"ζ" };
  const PHON_EL_2 = { ...PHON_EL_1, h:"χ", x:"ξ", u:"ου", i:"η" };
 const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const COLL_EL = typeof Intl !== "undefined" && Intl.Collator ? new Intl.Collator("el", { sensitivity: "base" }) : null;
  const COLL_EL_NUM = typeof Intl !== "undefined" && Intl.Collator ? new Intl.Collator("el", { sensitivity: "base", numeric: true }) : null;
  const cmpEl = (a, b) => COLL_EL ? COLL_EL.compare(String(a || ""), String(b || "")) : String(a || "").localeCompare(String(b || ""), "el");
  const cmpElNum = (a, b) => COLL_EL_NUM ? COLL_EL_NUM.compare(String(a || ""), String(b || "")) : String(a || "").localeCompare(String(b || ""), "el", { numeric: true });

  const FAST_ENT = { amp:"&", quot:'"', apos:"'", lt:"<", gt:">", nbsp:" ", laquo:"«", raquo:"»", ndash:"–", mdash:"—", hellip:"…", lsquo:"‘", rsquo:"’", ldquo:"“", rdquo:"”", bull:"•", middot:"·", euro:"€" };
  const ENT_TEST_RE = /&(?:#\d+|#x[0-9a-fA-F]+|[a-zA-Z]{2,10});/;
  const ENT_REPL_RE = /&(?:#(\d+)|#x([0-9a-fA-F]+)|([a-zA-Z]{2,10}));/g;
  let _decTa = null;
  const decEntStep = (str) => {
    let unknown = false;
    const out = str.replace(ENT_REPL_RE, (m, d, h, name) => {
      if (d) { const cp = parseInt(d, 10); return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m; }
      if (h) { const cp = parseInt(h, 16); return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m; }
      const hit = FAST_ENT[name] ?? FAST_ENT[name.toLowerCase()];
      if (hit !== undefined) return hit;
      unknown = true;
      return m;
    });
    if (!unknown) return out;
    if (!_decTa) _decTa = document.createElement("textarea");
    _decTa.innerHTML = out;
    return _decTa.value;
  };
  const decEnt = (s) => {
    let str = String(s ?? "");
    if (!str.includes("&") || !ENT_TEST_RE.test(str)) return str;
    str = decEntStep(str);
    if (str.includes("&") && ENT_TEST_RE.test(str)) str = decEntStep(str);
    return str;
  };
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ").trim();
  const buildCodeSearch = (code) => {
    const nc = norm(code);
    if (!nc) return "";
    const compact = nc.replace(/[-\s./_]+/g, "");
    const shortNum = compact.replace(/^([^\d]+?)0+(\d+)$/, "$1$2");
    const dashedShort = nc.replace(/^([^\d-]+)-0+(\d+)$/, "$1-$2");
    return `${nc} ${compact} ${shortNum} ${dashedShort}`;
  };
  const toGreeklishAlts = (s) => {
    if (!/[a-z]/.test(s)) return [];
    const applyDigraphs = (str) => str
      .replace(/th/g, "θ").replace(/ch|kh/g, "χ").replace(/ps/g, "ψ")
      .replace(/ks/g, "ξ").replace(/ou/g, "ου").replace(/mp/g, "μπ").replace(/nt/g, "ντ");
    const kbd = !s.includes("q") ? s.replace(/[a-z]/g, c => EN_TO_EL[c] || c) : "";
    const dStr = applyDigraphs(s);
    const p1 = dStr.replace(/[a-z]/g, c => PHON_EL_1[c] || c);
    const p2 = dStr.replace(/[a-z]/g, c => PHON_EL_2[c] || c);
    return Array.from(new Set([p1, p2, kbd].filter(x => x && x !== s)));
  };
 const VOICE_STOP_WORDS = new Set([
    "βιβλιο","βιβλια","βιβλιου","παραμυθι","παραμυθια","παραμυθακι","βρεσ","δειξε","ψαξε","θελω","ακου",
    "με","για","απο","στον","στην","στη","στο","στα","στουσ","στισ","μου","ενα","μια","ενασ",
    "ο","η","το","οι","τα","του","τησ","των","τον","την","και","που","πωσ","τι"
  ]);
 const stemEl = (w) => {
    if (!w || w.length < 4 || /\d/.test(w) || !/[α-ω]/.test(w)) return "";
    let s = w.replace(/(?:ουλεσ|ουλα|ουλι|ακια|ακι|ιτσεσ|ιτσα|ουδεσ|ηδεσ|αδεσ|ματα|ματων)$/u, "");
    if (s !== w && s.length >= 3) return s;
    s = w.replace(/(?:ιων|ιου|ια|ουσ|ων|εσ|οι|ου|ον|αν|ην|εισ|ισ|ησ|ασ|οσ)$/u, "");
    if (s !== w && s.length >= 3) return s;
    if (w.length >= 5) {
      s = w.replace(/[αεηιουωσ]$/u, "");
      if (s !== w && s.length >= 4) return s;
    }
    return "";
  };
const phonEl = (s) => String(s || "")
    .replace(/αι/g, "ε")
    .replace(/ει|οι|υι/g, "ι")
    .replace(/ου/g, "\x01")
    .replace(/α(?:υ|φ|β)/g, "αv")
    .replace(/ε(?:υ|φ|β)/g, "εv")
    .replace(/[ηυ]/g, "ι")
    .replace(/ω/g, "ο")
    .replace(/γκ|γγ/g, "γ")
    .replace(/τσ/g, "τ")
    .replace(/τζ/g, "ζ")
    .replace(/([α-ω])\1+/g, "$1")
    .replace(/\x01/g, "ου");

 const GR_Q_MAP = { "α": "#gr_a", "β": "#gr_b", "γ": "#gr_g", "δ": "#gr_d", "ε": "#gr_e", "στ": "#gr_st" };
  const expandQueryTokens = (rawQ) => {
    const pre = norm(rawQ)
      .replace(/(?:^|[\s,.;!?«»"“”()[\]\-–—/])(α|β|γ|δ|ε|στ)(?:\s*['’ʼʹ͵΄´]+(?:\s*(?:ταξ\p{L}*|δημοτ\p{L}*))?|\s+(?:ταξ\p{L}*|δημοτ\p{L}*))(?=$|[\s,.;!?«»"“”()[\]\-–—/])/gu, (_, g) => ` ${GR_Q_MAP[g] || g} `)
      .replace(/(?:^|[\s,.;!?«»"“”()[\]])ταξ\p{L}*\s+(α|β|γ|δ|ε|στ)['’ʼʹ͵΄´]*(?=$|[\s,.;!?«»"“”()[\]])/gu, (_, g) => ` ${GR_Q_MAP[g] || g} `);
    const nq = pre
      .replace(/[.,;!?«»"“”'’ʼʹ͵΄´()[\]]+/g, " ")
      .replace(/(\p{L})[-–—]+(\p{L})/gu, "$1 $2")
      .replace(/(\p{L})[-–—]+(\p{L})/gu, "$1 $2")
      .trim();
    if (!nq) return [];
    const rawParts = nq.split(/\s+/).filter(Boolean);
    const filtered = rawParts.filter(w => w.length > 1 && !VOICE_STOP_WORDS.has(w));
    const active = filtered.length ? filtered : rawParts;
    return active.map(t => {
      if (t.startsWith("#")) return { t, alts: [], p: "", pAlts: [] };
      const cleanCode = t.replace(/^([^\W\d_]+)-0*(\d+)$/u, "$1$2");
      const baseAlts = [...toGreeklishAlts(t), ...(cleanCode !== t ? [cleanCode, ...toGreeklishAlts(cleanCode)] : [])];
      const stems = [stemEl(t), ...baseAlts.map(stemEl)].filter(Boolean);
      const alts = Array.from(new Set([...baseAlts, ...stems]));
      const p = phonEl(t);
      const pAlts = Array.from(new Set(alts.map(phonEl).filter(x => x && x.length >= 3)));
      return { t, alts, p, pAlts };
    });
  };
const matchesQueryTokens = (tokens, hay, hayPhon = "") => {
    if (!tokens.length) return true;
    let hp = typeof hayPhon === "string" ? hayPhon : "";
    for (let i = 0; i < tokens.length; i++) {
      const tk = tokens[i];
      if (hay.includes(tk.t) || tk.alts.some(a => hay.includes(a))) continue;
      if (!hp) hp = typeof hayPhon === "function" ? hayPhon() : phonEl(hay);
      if (tk.p && tk.p.length >= 3 && hp.includes(tk.p)) continue;
      if (tk.pAlts.some(pa => hp.includes(pa))) continue;
      return false;
    }
    return true;
  };
  const makeSlug = (s) => norm(s).replace(/[^\p{L}\p{N}]+/gu, "-").replace(/(^-|-$)+/g, "");

  const readSet = (key) => {
    try { return new Set(JSON.parse(localStorage.getItem(key) || "[]")); } catch (e) { return new Set(); }
  };
  const writeSet = (key, set) => {
    try { localStorage.setItem(key, JSON.stringify(Array.from(set))); } catch (e) {}
  };

  /* --- ΚΑΤΑΣΤΑΣΗ ΕΦΑΡΜΟΓΗΣ --- */
const scheduleIdle = (fn) => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(fn, { timeout: 1200 });
    else setTimeout(fn, 220);
  };

const STATE = {
    dbUrl: localStorage.getItem(LS_KEYS.dbUrl) || DB_CANDIDATES[0],
    meta: (() => {
      try {
        const m = JSON.parse(localStorage.getItem(LS_KEYS.metaData) || "null");
        if (m && typeof m === "object") {
          return {
            ts: Number(m.ts) || 0,
            holdsOn: m.holdsOn !== false,
            goal: Number(m.goal) || 0,
            readTotal: Number(m.readTotal) || 0
          };
        }
      } catch (e) {}
      return { ts: 0, holdsOn: true, goal: 0, readTotal: 0 };
    })(),
    books: [],
    bookMap: new Map(),
    filtered: [],
    renderCursor: 0,
    BATCH: 36,
   view: "all",
    onlyAvail: false,
    ageFlt: "",
    cat: "all",
    sort: "new",
    query: "",
    featuredBook: null,
    favs: readSet(LS_KEYS.favs),
    read: readSet(LS_KEYS.read),
    fbDb: null,
    fbAuth: null,
    adminUser: null,
    loans: {},
    holds: {},
    holdLocks: {},
    roster: {},
  activeScanStream: null,
    autoPilotPhoto: false,
  lastAutoSaved: null,
    lastLoanCls: "Α1",
    lockLoanCls: false,
    packOpen: false,
    packDraft: [],
   packCls: "Α1",
    packTopic: "",
    packDays: 21,
   locksSynced: false,
    pendingSwapLoan: null,
  loanFltCls: "ALL",
    loanFltQ: "",
rosOpen: false,
    qEditOpen: false,
    qEditFlt: "all",
    qEditQ: "",
    qEditLim: 14,
    subTopic: "",
    openModalBid: "",
    bkpSnoozed: false,
    invScanned: (() => {
      try {
        const raw = JSON.parse(localStorage.getItem(LS_KEYS.invData) || "{}");
        return new Map(Object.entries(raw || {}).map(([k, v]) => [k, Math.max(1, Number(v) || 1)]));
      } catch (e) { return new Map(); }
    })(),
    invShelf: "ALL",
    lockedAddAge: (() => {
      try {
        const v = localStorage.getItem(LS_KEYS.lockAddAge) || "";
        return ["ab", "gd", "est"].includes(v) ? v : "";
      } catch (e) { return ""; }
    })()
  };

  const SUBTOPICS = [
    { k: "dino", lbl: "🦖 Δεινόσαυροι & Δράκοι", re: /(?:^|[^\p{L}\p{N}])(?:δεινοσαυρ|δρακ|τερατ|γιγαντ)/u },
    { k: "adv", lbl: "🏴‍☠️ Πειρατές & Κάστρα", re: /(?:^|[^\p{L}\p{N}])(?:πειρατ|καστρ|ιπποτ|θησαυρ|βασιλ|πριγκιπ)/u },
    { k: "pets", lbl: "🐶 Ζωάκια & Φίλοι", re: /(?:^|[^\p{L}\p{N}])(?:σκυλ|κουταβ|γατ|αρκουδ|λαγο|ποντικ|αλεπ)/u },
    { k: "space", lbl: "🚀 Διάστημα & Επιστήμη", re: /(?:^|[^\p{L}\p{N}])(?:διαστημ|πλανητ|αστερ|φεγγαρ|ρομποτ|επιστημ|εφευρεσ)/u },
    { k: "funny", lbl: "😂 Αστεία", re: /(?:^|[^\p{L}\p{N}])(?:αστει|γελι|σκανταλ|παραξεν|τρελ|χιουμορ)/u },
    { k: "myst", lbl: "🕵️ Μυστήριο", re: /(?:^|[^\p{L}\p{N}])(?:μυστηρ|ντετεκτιβ|γριφ|μυστικ|ερευν)/u }
  ];

let catalogHydrated = false;
  const isHoldActive = (h, now = Date.now()) => Boolean(h && (h.waitlist || !h.ts || calcSchoolHoldExp(h.ts) > now));

  const getActiveMyHolds = () => {
    let arr = [];
    try { arr = JSON.parse(localStorage.getItem(LS_KEYS.myHolds) || "[]") || []; } catch (e) { arr = []; }
    const now = Date.now();
    let mutated = false;
    const valid = arr.filter(h => {
      if (!h?.bookId || !h.exp || h.exp <= now) return false;
      if (catalogHydrated) {
        const bk = STATE.bookMap.get(h.bookId);
        if (!bk || bk.st === "hidden") return false;
      }
      if (STATE.locksSynced && h.holdKey) {
        if (STATE.holdLocks?._done?.[h.holdKey]) return false;
        const lockNode = STATE.holdLocks[h.bookId];
        const myLockTs = (lockNode && typeof lockNode === "object") ? Number(lockNode[h.holdKey] || 0) : 0;
        if (h.waitlist && myLockTs > 0) {
          const lockExp = getHoldLockExp(myLockTs);
          if (lockExp > now) {
            h.waitlist = false;
            h.readyAtDesk = true;
            h.ts = myLockTs;
            h.exp = lockExp;
            mutated = true;
          }
        } else if (!h.waitlist && (now - (h.ts || 0) > 120000)) {
          if (!lockNode || (typeof lockNode === "object" && !lockNode[h.holdKey])) return false;
        }
      }
      return true;
    });
    if (mutated || valid.length !== arr.length) {
      try { localStorage.setItem(LS_KEYS.myHolds, JSON.stringify(valid)); } catch (e) {}
    }
    return valid;
  };

const parseStuTokens = (raw) => {
    const s = norm(raw);
    if (!s) return null;
    const numM = s.match(/(?:^|[\s(])(\d+)(?:\)|$)/);
    const num = numM ? numM[1] : "";
    const parts = [];
    const re = /([\p{L}]+)(\.?)/gu;
    let m;
    while ((m = re.exec(s)) !== null) {
      parts.push({ w: m[1], abbr: Boolean(m[2]) || m[1].length <= 2 });
    }
    return parts.length ? { full: parts.map(p => p.w).join(" "), num, parts } : null;
  };

const matchParsedStu = (pa, pb) => {
    if (!pa || !pb || pa.num !== pb.num) return false;
    if (pa.full === pb.full) return true;
    const la = pa.parts.length, lb = pb.parts.length;
    if (la === 1 || lb === 1) {
      const single = la === 1 ? pa.parts[0] : pb.parts[0];
      const multi = la === 1 ? pb.parts : pa.parts;
      return single.w.length >= 3 && !single.abbr && multi.some(t => t.w === single.w);
    }
    const shorter = la <= lb ? pa.parts : pb.parts;
    const longer = la <= lb ? pb.parts : pa.parts;
    const used = new Uint8Array(longer.length);
    let strongCnt = 0;
    for (let i = 0; i < shorter.length; i++) {
      const ta = shorter[i];
      let hit = -1;
      for (let j = 0; j < longer.length; j++) {
        if (!used[j] && ta.w === longer[j].w) { hit = j; break; }
      }
      if (hit === -1) {
        for (let j = 0; j < longer.length; j++) {
          if (used[j]) continue;
          const tb = longer[j];
          if ((ta.abbr && tb.w.startsWith(ta.w)) || (tb.abbr && ta.w.startsWith(tb.w))) { hit = j; break; }
        }
      }
      if (hit === -1) return false;
      used[hit] = 1;
      if (!ta.abbr && !longer[hit].abbr && ta.w.length >= 3) strongCnt++;
    }
    return la === lb ? strongCnt >= 1 : strongCnt >= 2;
  };

  const sameStudentName = (a, b, cls = "") => {
    const pa = parseStuTokens(a), pb = parseStuTokens(b);
    if (!matchParsedStu(pa, pb)) return false;
    if (cls && pa.full !== pb.full) {
      const clsRos = Object.values(STATE.roster || {}).filter(r => r?.name && r.cls === cls);
      if (clsRos.length > 1) {
        let hitsA = 0, hitsB = 0;
        for (let i = 0; i < clsRos.length; i++) {
          const pr = parseStuTokens(clsRos[i].name);
          if (matchParsedStu(pa, pr) && ++hitsA > 1) return false;
          if (matchParsedStu(pb, pr) && ++hitsB > 1) return false;
        }
      }
    }
    return true;
  };

  const readSavedSiblings = () => {
    let list = [];
    try { list = JSON.parse(localStorage.getItem(LS_KEYS.stuList) || "[]") || []; } catch (e) { list = []; }
    list = Array.isArray(list) ? list.filter(x => x?.student && CLASSES.includes(x.cls)) : [];
    if (!list.length) {
      try {
        const leg = JSON.parse(localStorage.getItem(LS_KEYS.stuMem) || "null");
        if (leg?.student && CLASSES.includes(leg.cls)) list = [{ student: String(leg.student).trim(), cls: leg.cls }];
      } catch (e) {}
    }
    return list.slice(0, 4);
  };
  const rememberSiblingLocal = (student, cls) => {
    const cur = readSavedSiblings().filter(x => !(x.cls === cls && sameStudentName(x.student, student)));
    cur.unshift({ student, cls });
    const trimmed = cur.slice(0, 4);
    try {
      localStorage.setItem(LS_KEYS.stuList, JSON.stringify(trimmed));
      localStorage.setItem(LS_KEYS.stuMem, JSON.stringify({ student, cls }));
    } catch (e) {}
  };
  const forgetSiblingLocal = (idx) => {
    const cur = readSavedSiblings();
    cur.splice(idx, 1);
    try {
      localStorage.setItem(LS_KEYS.stuList, JSON.stringify(cur));
      if (cur[0]) localStorage.setItem(LS_KEYS.stuMem, JSON.stringify(cur[0]));
      else localStorage.removeItem(LS_KEYS.stuMem);
    } catch (e) {}
    return cur;
  };

  const saveMyHoldLocal = (entry) => {
    const cur = getActiveMyHolds().filter(h => h.bookId !== entry.bookId);
    cur.unshift(entry);
    try { localStorage.setItem(LS_KEYS.myHolds, JSON.stringify(cur.slice(0, 6))); } catch (e) {}
    renderMyHoldsBar();
  };

 const dismissMyHoldLocal = (bookId) => {
    const next = getActiveMyHolds().filter(h => h.bookId !== bookId);
    try { localStorage.setItem(LS_KEYS.myHolds, JSON.stringify(next)); } catch (e) {}
    renderMyHoldsBar();
  };

  const renderMyHoldsBar = () => {
    const holds = getActiveMyHolds();
    let box = document.getElementById("dl-myholds-root");
    if (!holds.length) {
      if (box) box.textContent = "";
      return;
    }
    if (!box) {
      const anchor = document.querySelector(".dl-sticky-head") || document.querySelector(".dl-toolbar-head");
      if (!anchor) return;
      box = document.createElement("div");
      box.id = "dl-myholds-root";
      anchor.before(box);
      box.addEventListener("click", (e) => {
        const xBtn = e.target.closest("[data-rm-myhold]");
        if (xBtn) { dismissMyHoldLocal(xBtn.dataset.rmMyhold); return; }
       const openBtn = e.target.closest("[data-open-myhold]");
        if (openBtn) {
          const b = STATE.bookMap.get(openBtn.dataset.openMyhold);
          if (b) openBookModal(b);
        }
      });
    }
    const now = Date.now();
    box.innerHTML = holds.map(h => {
      const b = STATE.bookMap.get(h.bookId);
      const remTxt = fmtHoldRem(h.exp, now);
      const waitReady = h.waitlist && b && isBookFreeNow(b);
      const isReady = Boolean(h.readyAtDesk || waitReady);
      const stTxt = h.readyAtDesk
        ? `🎉 Σε περιμένει στο γραφείο (${remTxt})`
        : (h.waitlist
            ? (waitReady ? "🟢 Επέστρεψε στο ράφι! Ζήτησέ το" : "⏳ Σε αναμονή")
            : `🎒 Δέσμευση (${remTxt})`);
      return `<div class="dl-myhold-bar${isReady ? " is-ready" : ""}">` +
        `<button type="button" class="dl-myhold-link" data-open-myhold="${esc(h.bookId)}">` +
          `${stTxt}: <strong>${esc(h.code ? `[${h.code}] ` : "")}${esc(h.t)}</strong> — ${esc(h.student)} (${esc(h.cls)})` +
        `</button>` +
        `<button type="button" class="dl-myhold-x" data-rm-myhold="${esc(h.bookId)}" title="Απόκρυψη υπενθύμισης">✕</button>` +
      `</div>`;
    }).join("");
  };
  const FMT_META = {
    first: { lbl: "🔤 Πρώτη Ανάγνωση", short: "🔤 1η Ανάγνωση", stems: ["πρωτη αναγνωση", "συλλαβ", "μικροι αναγνωστεσ"] },
    large: { lbl: "🔎 Μεγάλα Γράμματα", short: "🔎 Μεγάλα Γράμματα", stems: ["μεγαλα γραμματα", "κεφαλαια γραμματα"] },
    comic: { lbl: "💬 Κόμικ", short: "💬 Κόμικ", stems: ["κομικ", "comic", "graphic novel", "μικυ μαουσ", "αστεριξ", "λουκυ λουκ", "τεντεν", "dog man"] }
  };

  let scanAudioCtx = null;
  const playScanBeep = (warn = false) => {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!scanAudioCtx) scanAudioCtx = new AC();
      if (scanAudioCtx.state === "suspended") scanAudioCtx.resume();
      const osc = scanAudioCtx.createOscillator();
      const gain = scanAudioCtx.createGain();
      osc.type = warn ? "sawtooth" : "triangle";
      const now = scanAudioCtx.currentTime;
      osc.frequency.setValueAtTime(warn ? 270 : 880, now);
      if (!warn) osc.frequency.setValueAtTime(1175, now + 0.055);
      gain.gain.setValueAtTime(0.13, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (warn ? 0.18 : 0.12));
      osc.connect(gain);
      gain.connect(scanAudioCtx.destination);
      osc.start(now);
      osc.stop(now + (warn ? 0.19 : 0.13));
    } catch (e) {}
  };

 const getHoldLockExp = (rawVal) => {
    const v = Number(rawVal) || 0;
    if (!v) return 0;
    return v > Date.now() + 3600000 ? v : calcSchoolHoldExp(v);
  };
  const countActiveHoldLocks = (bookId) => {
    const raw = STATE.holdLocks[bookId];
    if (!raw) return 0;
    const now = Date.now();
    if (typeof raw === "number") return getHoldLockExp(raw) > now ? 1 : 0;
    if (typeof raw === "object") {
      let cnt = 0;
      Object.values(raw).forEach(v => { if (getHoldLockExp(v) > now) cnt++; });
      return cnt;
    }
    return 0;
  };
const isBookLocked48h = (b) => Boolean(b && !b.st && b.avail > 0 && countActiveHoldLocks(b.id) >= b.avail);
  const isBookVisible = (b) => Boolean(b && (b.st !== "hidden" || STATE.adminUser));
  const isBookLoanable = (b) => Boolean(b && !b.st && b.avail > 0);
  const isBookFreeNow = (b) => Boolean(isBookLoanable(b) && !isBookLocked48h(b));
  const isWideRatio = (w, h) => (w > 0 && h > 0) ? ((w / h) > 0.78 || (w / h) < 0.54) : false;

  /* --- TOAST & BACK-BUTTON GUARD --- */
  let toastTimer = 0;
  const showToast = (msg, warn = false, actLbl = "", actFn = null) => {
    let el = document.getElementById("dl-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "dl-toast";
      document.body.appendChild(el);
    }
    clearTimeout(toastTimer);
    if (actLbl && typeof actFn === "function") {
      el.innerHTML = `<span>${esc(msg)}</span><button type="button" class="dl-toast-undo">${esc(actLbl)}</button>`;
      el.className = warn ? "is-show is-warn has-act" : "is-show has-act";
      el.querySelector(".dl-toast-undo")?.addEventListener("click", () => {
        clearTimeout(toastTimer);
        el.classList.remove("is-show", "has-act");
        actFn();
      }, { once: true });
      toastTimer = setTimeout(() => el.classList.remove("is-show", "has-act"), 6000);
    } else {
      el.textContent = msg;
      el.className = warn ? "is-show is-warn" : "is-show";
      toastTimer = setTimeout(() => el.classList.remove("is-show"), 3400);
    }
  };

const modalStack = [];
  const pendingPopTimers = [];
  const syncModalLock = () => {
    document.documentElement.classList.toggle("dl-modal-lock", modalStack.length > 0);
  };
  const stripTrackingParams = (u) => {
    ["m", "fbclid", "gclid", "igshid", "mc_cid", "mc_eid"].forEach(k => u.searchParams.delete(k));
    Array.from(u.searchParams.keys()).forEach(k => { if (/^utm_/i.test(k)) u.searchParams.delete(k); });
    return u;
  };
  const getCleanBaseUrl = () => {
    const u = stripTrackingParams(new URL(location.href));
    u.searchParams.delete("book");
    return u.pathname + u.search + u.hash;
  };
  const pushBackGuard = (id, closeFn, targetUrl = "") => {
    const wasEmpty = modalStack.length === 0;
    const hadGuardedSlot = Boolean(history.state && history.state._dlModal);
    const idx = modalStack.findIndex(x => x.id === id);
    if (idx !== -1) modalStack.splice(idx, 1);
    const stacked = !wasEmpty && idx === -1;
    modalStack.push({ id, closeFn, stacked });
    syncModalLock();
    const urlToSet = targetUrl || (location.pathname + location.search + location.hash);
    try {
      if (wasEmpty && hadGuardedSlot) history.replaceState({ _dlModal: id }, "", urlToSet);
      else if (wasEmpty || stacked) history.pushState({ _dlModal: id, _stacked: stacked }, "", urlToSet);
      else history.replaceState({ _dlModal: id, _stacked: Boolean(history.state?._stacked) }, "", urlToSet);
    } catch (e) {}
  };
  const popBackGuard = (id, fromPop = false, keepHistorySlot = false) => {
    const idx = modalStack.findIndex(x => x.id === id);
    const entry = idx !== -1 ? modalStack.splice(idx, 1)[0] : null;
    syncModalLock();
    if (!fromPop && !keepHistorySlot) {
      if ((entry?.stacked && history.state?._dlModal === id) || (modalStack.length === 0 && history.state?._dlModal)) {
        const tid = setTimeout(() => {
          const ti = pendingPopTimers.indexOf(tid);
          if (ti !== -1) pendingPopTimers.splice(ti, 1);
        }, 400);
        pendingPopTimers.push(tid);
        try {
          history.back();
        } catch (e) {
          clearTimeout(tid);
          const ti = pendingPopTimers.indexOf(tid);
          if (ti !== -1) pendingPopTimers.splice(ti, 1);
        }
      } else if (modalStack.length === 0 && new URL(location.href).searchParams.has("book")) {
        try { history.replaceState(null, "", getCleanBaseUrl()); } catch (e) {}
      }
    }
  };
  window.addEventListener("popstate", () => {
    if (pendingPopTimers.length > 0) {
      clearTimeout(pendingPopTimers.shift());
      return;
    }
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

let catalogRev = 1;
  let searchIdxReady = false;
  const getBook = (id) => STATE.bookMap.get(id) || null;

const GR_IDX_TAGS = { ab: "#gr_a #gr_b", gd: "#gr_g #gr_d", est: "#gr_e #gr_st" };
  const ensureBookIdx = (b) => {
    if (!b._s) {
      const base = norm(`${b.t} ${b.a} ${buildCodeSearch(b.code)} ${b.isbn} ${b.pub} ${b.kw} ${b.donor} ${CAT_META[b.c]?.lbl || ""} ${CAT_META[b.age]?.lbl || ""} ${FMT_META[b.fmt]?.lbl || ""}`);
      const hyph = (base.match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+/gu) || []).map(w => w.replace(/-/g, "")).join(" ");
      const gk = GR_IDX_TAGS[b.age] ? b.age : (GR_IDX_TAGS[b.c] ? b.c : guessBookAge(b.t, `${b.kw} ${b.desc}`));
      b._s = `${base}${hyph ? " " + hyph : ""}${GR_IDX_TAGS[gk] ? " " + GR_IDX_TAGS[gk] : ""}`;
      b._sn = b.note ? norm(b.note) : "";
    }
    return b;
  };
 const getBookPhon = (b) => b._p || (b._p = phonEl(ensureBookIdx(b)._s));
  const getBookNotePhon = (b) => !b.note ? "" : (b._snp || (b._snp = phonEl(ensureBookIdx(b)._sn)));

  const descSearchMem = new Map();
  let descMemTimer = 0;
  const clearDescSearchMem = () => {
    if (descMemTimer) { clearTimeout(descMemTimer); descMemTimer = 0; }
    descSearchMem.clear();
  };
  const getTempDescEntry = (b) => {
    let en = descSearchMem.get(b.id);
    if (!en || en.raw !== b.desc) {
      en = { raw: b.desc, d: norm(b.desc), dp: "" };
      descSearchMem.set(b.id, en);
    }
    clearTimeout(descMemTimer);
    descMemTimer = setTimeout(clearDescSearchMem, 15000);
    return en;
  };
  const tokenHitsStr = (tk, hay) => hay.includes(tk.t) || tk.alts.some(a => hay.includes(a));
  const tokenHitsPhon = (tk, hp) =>
    Boolean(hp && ((tk.p && tk.p.length >= 3 && hp.includes(tk.p)) || tk.pAlts.some(pa => hp.includes(pa))));

  const matchBookQueryRank = (b, tokens, useNote = false) => {
    if (!tokens.length) return 2;
    ensureBookIdx(b);
    const hasNote = Boolean(useNote && b._sn);
    let hpLoaded = false, hp = "", np = "";
    let descEn = null, usedDesc = false;

    for (let i = 0; i < tokens.length; i++) {
      const tk = tokens[i];
      if (tokenHitsStr(tk, b._s) || (hasNote && tokenHitsStr(tk, b._sn))) continue;
      const hasPhonTk = Boolean((tk.p && tk.p.length >= 3) || tk.pAlts.length);
      if (hasPhonTk) {
        if (!hpLoaded) {
          hp = getBookPhon(b);
          np = hasNote ? getBookNotePhon(b) : "";
          hpLoaded = true;
        }
        if (tokenHitsPhon(tk, hp) || (np && tokenHitsPhon(tk, np))) continue;
      }
      if (!b.desc || tk.t.startsWith("#")) return 0;
      if (!descEn) descEn = getTempDescEntry(b);
      if (tokenHitsStr(tk, descEn.d)) { usedDesc = true; continue; }
      if (hasPhonTk) {
        if (!descEn.dp) descEn.dp = phonEl(descEn.d);
        if (tokenHitsPhon(tk, descEn.dp)) { usedDesc = true; continue; }
      }
      return 0;
    }
    return usedDesc ? 1 : 2;
  };

  const RE_SEA_GATE = /χριστουγεν|πρωτοχρον|βασιλ|καλαντ|καλικαντζ|βηθλεεμ|ρουντολφ|ταρανδ|χιονανθρωπ|καρυοθραυστ|μελομακαρον|κουραμπιε|ελατ|πασχα|λαμπρ|λαμπαδ|αναστασ|επιταφι|τσουρεκ|εβδομαδ|παρασκευ|σαββατ|αυγ|αβγ|καλοκαιρ|θεριν|παραλι|αμμουδ|ακρογιαλ|κατασκηνωσ|καμπινγκ|βουτιεσ|κουβαδακ|ηλιοθεραπ|αντιηλιακ|αμμ|ιουλι|αυγουστ|διακοπ/;
  const RE_SEA_XMAS = /[^α-ωa-z0-9](?:χριστουγενν|πρωτοχρονι|(?:αγι[οου][α-ω]*|α[ιη])[-\s]+βασιλ|καλαντα|καλαντων|καλικαντζαρ|βηθλεεμ|ρουντολφ|ταρανδ|χιονανθρωπ|καρυοθραυστ|μελομακαρον|κουραμπιε|βασιλοπιτ|στολισμεν[α-ω]*\s+(?:δεντρ|ελατ))/;
  const RE_SEA_EASTER = /[^α-ωa-z0-9](?:πασχα(?=[^α-ωa-z0-9])|πασχαλιν|πασχαλιασ?(?=[^α-ωa-z0-9])|(?:καλη|τησ|τη)\s+λαμπρησ?(?=[^α-ωa-z0-9])|λαμπριατικ|λαμπαδ|ανασταση(?=[^α-ωa-z0-9])|τησ\s+αναστασησ(?=[^α-ωa-z0-9])|αναστασιμ|επιταφι|τσουρεκ|μεγαλ[α-ω]*\s+(?:εβδομαδ|παρασκευ|σαββατ)|(?:κοκκιν|βαμμεν)[α-ω]*\s+α[υβ]γ)/;
  const RE_SEA_SUMMER = /[^α-ωa-z0-9](?:καλοκαιρ|θεριν|παραλια|παραλιεσ|παραλιων|αμμουδι|ακρογιαλ|κατασκηνωσ|καμπινγκ|βουτιεσ|κουβαδακ|ηλιοθεραπει|αντιηλιακ|καστρ[α-ω]*\s+στην\s+αμμ|(?:ιουλι|αυγουστ)(?:οσ|ου|ο)(?=[^α-ωa-z0-9]))/;
  const RE_SEA_VAC = /[^α-ωa-z0-9](?:διακοπεσ|διακοπων)(?=[^α-ωa-z0-9])/;

  const getBookSeasonMask = (b) => {
    if (b._sea !== -1) return b._sea;
    const descPart = b.desc ? (descSearchMem.get(b.id)?.d || norm(b.desc)) : "";
    const headPart = b.kw ? norm(b.t + " " + b.kw) : norm(b.t);
    const txt = " " + headPart + (descPart ? " " + descPart : "") + " ";
    if (!RE_SEA_GATE.test(txt)) { b._sea = 0; return 0; }
    let m = 0;
    if (RE_SEA_XMAS.test(txt)) m |= 1;
    if (RE_SEA_EASTER.test(txt)) m |= 2;
    if (RE_SEA_SUMMER.test(txt) || (m === 0 && RE_SEA_VAC.test(txt))) m |= 4;
    b._sea = m;
    return m;
  };

  const getBookSubMask = (b) => {
    if (b._sub !== -1) return b._sub;
    const descPart = b.desc ? (descSearchMem.get(b.id)?.d || norm(b.desc)) : "";
    const txt = b._s
      ? (descPart ? b._s + " " + descPart : b._s)
      : norm(b.t + " " + b.a + " " + b.kw + " " + b.desc + " " + (CAT_META[b.c]?.lbl || ""));
    let mask = 0;
    for (let i = 0; i < SUBTOPICS.length; i++) {
      if (SUBTOPICS[i].re.test(txt)) mask |= (1 << i);
    }
    b._sub = mask;
    return mask;
  };
  const ensureCatalogSearchIdx = () => {
    if (searchIdxReady) return;
    for (let i = 0; i < STATE.books.length; i++) ensureBookIdx(STATE.books[i]);
    searchIdxReady = true;
  };

  const prepareBook = (id, raw) => {
    const copies = Math.max(1, parseInt(raw.copies, 10) || 1);
    const avail = Math.max(0, Math.min(copies, raw.avail !== undefined ? parseInt(raw.avail, 10) : copies));
    const title = decEnt(raw.t || "Χωρίς Τίτλο").trim();
    const author = decEnt(raw.a || "").trim();
    const pub = decEnt(raw.pub || "").trim();
    const desc = decEnt(raw.desc || "").trim();
    const note = decEnt(raw.note || "").trim();
    const kw = decEnt(raw.kw || "").trim();
    const donor = decEnt(raw.donor || "").trim();
    const st = (raw.st === "repair" || raw.st === "hidden") ? raw.st : "";
    const code = String(raw.code || "").trim();
    const age = raw.age || "all";
    const cat = raw.c || "fairy";
    const fmt = FMT_META[raw.fmt] ? raw.fmt : "";
    const prn = Math.max(0, parseInt(raw.prn, 10) || 0);
    const rc = Math.max(0, parseInt(raw.rc, 10) || 0);
   return {
      id,
      t: title,
      a: author,
      _na: undefined,
      c: cat,
      age,
      fmt,
      st,
      note,
      _sn: "",
      _snp: "",
      kw,
      donor,
      code,
      isbn: String(raw.isbn || ""),
      pub,
      pages: parseInt(raw.pages, 10) || 0,
     desc,
      img: String(raw.img || ""),
      wide: raw.wide === 1 || raw.wide === true,
      rawWideKnown: raw.wide !== undefined,
      ebook: String(raw.ebook || ""),
      copies,
      avail,
      prn,
      rc,
      due: String(raw.due || ""),
      pcls: decEnt(raw.pcls || "").trim(),
      added: Number(raw.added) || 0,
      _bslug: "",
      slug: "",
      _s: "",
      _p: "",
      _sub: -1,
      _sea: -1,
      _ck: undefined,
      _ac: undefined
    };
  };

  let rawCatalogMem = null;
  let slugsReady = true;
  const getNormAuthor = (b) => b._na !== undefined ? b._na : (b._na = b.a ? norm(b.a) : "");
 const getRawCatalogMap = () => {
    if (rawCatalogMem && typeof rawCatalogMem === "object") return rawCatalogMem;
    try { rawCatalogMem = JSON.parse(localStorage.getItem(LS_KEYS.catData) || "{}") || {}; }
    catch (e) { rawCatalogMem = {}; }
    if (!Object.keys(rawCatalogMem).length && STATE.books.length) {
      rawCatalogMem = {};
      STATE.books.forEach(ex => {
        rawCatalogMem[ex.id] = {
          t: ex.t, a: ex.a, age: ex.age, c: ex.c, ...(ex.fmt ? { fmt: ex.fmt } : {}),
          ...(ex.st ? { st: ex.st } : {}), ...(ex.note ? { note: ex.note } : {}),
          ...(ex.kw ? { kw: ex.kw } : {}), ...(ex.donor ? { donor: ex.donor } : {}),
          ...(ex.prn ? { prn: ex.prn } : {}), ...(ex.rc ? { rc: ex.rc } : {}),
          ...(ex.pcls ? { pcls: ex.pcls } : {}),
          code: ex.code, copies: ex.copies, avail: ex.avail,
          due: ex.due, pub: ex.pub, pages: ex.pages || 0, isbn: ex.isbn, img: ex.img,
          ...(ex.rawWideKnown ? { wide: ex.wide ? 1 : 0 } : {}),
          ebook: ex.ebook, desc: ex.desc, added: ex.added
        };
      });
    }
    return rawCatalogMem;
  };

  const ensureUniqueSlugs = (arr) => {
    const used = new Set();
    const byOldest = [...arr].sort((a, b) => ((a.added || 0) - (b.added || 0)) || a.id.localeCompare(b.id));
    byOldest.forEach(b => {
      const base = b._bslug || (b._bslug = makeSlug(b.t) || b.id);
      let cand = base;
      if (used.has(cand)) {
        const suffix = makeSlug(b.code) || makeSlug(b.id.slice(-5)) || b.id;
        cand = `${base}-${suffix}`;
        let n = 2;
        while (used.has(cand)) cand = `${base}-${suffix}-${n++}`;
      }
      used.add(cand);
      b.slug = cand;
    });
  };
  const ensureSlugsReady = () => {
    if (slugsReady) return;
    slugsReady = true;
    ensureUniqueSlugs(STATE.books);
  };

  /* --- LAZY ΦΟΡΤΩΣΗ CUSTOM ΕΞΩΦΥΛΛΩΝ (fb:bookId) --- */
  const coverMem = new Map();
  const coverInflight = new Map();
  let coverObs = null;
  const setCoverMem = (bookId, dataUrl) => {
    if (coverMem.has(bookId)) coverMem.delete(bookId);
    else if (coverMem.size >= 80) coverMem.delete(coverMem.keys().next().value);
    coverMem.set(bookId, dataUrl);
  };
  const loadFbCoverNow = (imgEl, bookId) => {
    if (coverMem.has(bookId)) { imgEl.src = coverMem.get(bookId); return; }
    let p = coverInflight.get(bookId);
    if (!p) {
      p = fetchJson(`${STATE.dbUrl}/covers/${encodeURIComponent(bookId)}.json`, 5000)
        .then(d => {
          if (d?.data) setCoverMem(bookId, d.data);
          return d?.data || "";
        })
        .catch(() => "")
        .finally(() => coverInflight.delete(bookId));
      coverInflight.set(bookId, p);
    }
    p.then(data => { if (data) imgEl.src = data; });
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

 const hasBookLocks = (obj) => {
      if (!obj || typeof obj !== "object") return false;
      for (const k in obj) { if (k !== "_done") return true; }
      return false;
    };

if (cachedObj && typeof cachedObj === "object") {
      if (STATE.adminUser) rawCatalogMem = cachedObj;
      if (!forceNet) {
        renderGoalBar();
        hydrateBooksMap(cachedObj);
        catalogHydrated = true;
        renderMyHoldsBar();
        checkUrlDeepLink();
      }
    }

    let hasLocalHolds = false;
    try { hasLocalHolds = (JSON.parse(localStorage.getItem(LS_KEYS.myHolds) || "[]") || []).length > 0; } catch (e) {}

    const initDbGuess = STATE.dbUrl;
    const earlyLocksP = fetchJson(`${initDbGuess}/holdLocks.json`, 3500).catch(() => undefined);
    const remoteMeta = await resolveDbAndMeta();
    if (remoteMeta) {
      STATE.meta = {
        ts: Number(remoteMeta.ts) || 0,
        holdsOn: remoteMeta.holdsOn !== false,
        goal: Number(remoteMeta.goal) || 0,
        readTotal: Number(remoteMeta.readTotal) || 0
      };
      try { localStorage.setItem(LS_KEYS.metaData, JSON.stringify(STATE.meta)); } catch (e) {}
      renderGoalBar();
      if (STATE.meta.holdsOn || hasLocalHolds) {
        const locksP = STATE.dbUrl === initDbGuess ? earlyLocksP : fetchJson(`${STATE.dbUrl}/holdLocks.json`, 3500).catch(() => undefined);
        locksP.then(hl => {
          if (hl === undefined) return;
          STATE.locksSynced = true;
          const nextHl = (hl && typeof hl === "object") ? hl : {};
          const needDomPatch = hasBookLocks(STATE.holdLocks) || hasBookLocks(nextHl);
          STATE.holdLocks = nextHl;
          if (needDomPatch) {
            patchHoldLocksInDom();
            if (STATE.openModalBid && document.getElementById("dl-book-ov") && document.getElementById("dl-hold-box")?.hidden !== false) {
              const ob = getBook(STATE.openModalBid);
              if (ob) openBookModal(ob, lastModalFromDice, true);
            }
          }
          renderMyHoldsBar();
        });
      }
    }
  const rawLocalTs = localStorage.getItem(LS_KEYS.catTs);
    if (!forceNet && cachedObj && remoteMeta && rawLocalTs !== null && STATE.meta.ts === Number(rawLocalTs)) {
      checkUrlDeepLink(true);
      return;
    }

    const prevOpenSnap = STATE.openModalBid ? getBook(STATE.openModalBid) : null;
    try {
      const freshMap = (await fetchJson(`${STATE.dbUrl}/catalog.json`, 7000)) || {};
      rawCatalogMem = freshMap;
      hydrateBooksMap(freshMap);
      catalogHydrated = true;
      const tsToSave = String(STATE.meta.ts || 0);
      scheduleIdle(() => {
        try {
          localStorage.setItem(LS_KEYS.catData, JSON.stringify(freshMap));
          localStorage.setItem(LS_KEYS.catTs, tsToSave);
          if (!STATE.adminUser && rawCatalogMem === freshMap) rawCatalogMem = null;
        } catch (e) {}
      });
   if (prevOpenSnap && STATE.openModalBid === prevOpenSnap.id && document.getElementById("dl-book-ov") && document.getElementById("dl-hold-box")?.hidden !== false) {
        const nextOpen = getBook(prevOpenSnap.id);
        if (nextOpen && (nextOpen.avail !== prevOpenSnap.avail || nextOpen.due !== prevOpenSnap.due || nextOpen.st !== prevOpenSnap.st)) {
          const prevMScroll = document.querySelector("#dl-book-ov .dl-modal-card")?.scrollTop || 0;
          openBookModal(nextOpen, lastModalFromDice, true);
          const newMCard = document.querySelector("#dl-book-ov .dl-modal-card");
          if (newMCard && prevMScroll > 0) newMCard.scrollTop = prevMScroll;
        }
      }
  } catch (e) {
      if (!cachedObj) { rawCatalogMem = {}; hydrateBooksMap({}); }
    }
    renderMyHoldsBar();
    checkUrlDeepLink(true);
  };

const patchHoldLocksInDom = () => {
    catalogRev++;
    updateCategoryCounts();
    syncCountersUI();
    if (STATE.onlyAvail) {
      applyFilters(true);
    } else {
      document.querySelectorAll("#dl-grid .dl-card[data-bid]").forEach(card => {
        const b = getBook(card.dataset.bid);
        if (!b || !isBookLoanable(b)) return;
        const tag = card.querySelector(".dl-shelf-tag");
        if (!tag) return;
        const locked = isBookLocked48h(b);
        tag.textContent = locked ? "🟡 Κράτηση" : "🟢 Ράφι";
        tag.className = "dl-shelf-tag" + (locked ? " is-held" : "");
      });
    }
    if (STATE.featuredBook && isBookLocked48h(STATE.featuredBook)) {
      pickFeaturedBook(true);
    }
  };

  const hydrateBooksMap = (mapObj) => {
    const hadLoaded = STATE.bookMap.size > 0;
    const prevWide = hadLoaded ? new Map() : null;
    if (prevWide) {
      STATE.bookMap.forEach((oldB, k) => {
        if (oldB.rawWideKnown && oldB.img) prevWide.set(k, { img: oldB.img, wide: oldB.wide });
      });
    }
    const arr = [];
    STATE.bookMap.clear();
    Object.keys(mapObj || {}).forEach(k => {
      if (mapObj[k] && typeof mapObj[k] === "object") {
        const b = prepareBook(k, mapObj[k]);
        if (!b.rawWideKnown && prevWide) {
          const pw = prevWide.get(k);
          if (pw && pw.img === b.img) {
            b.wide = pw.wide;
            b.rawWideKnown = true;
          }
        }
        arr.push(b);
        STATE.bookMap.set(k, b);
      }
    });
    if (arr.length > 0) {
      let favChg = false, readChg = false;
      STATE.favs.forEach(id => { if (!STATE.bookMap.has(id)) { STATE.favs.delete(id); favChg = true; } });
      STATE.read.forEach(id => { if (!STATE.bookMap.has(id)) { STATE.read.delete(id); readChg = true; } });
      if (favChg) writeSet(LS_KEYS.favs, STATE.favs);
      if (readChg) writeSet(LS_KEYS.read, STATE.read);
    }
    arr.sort((a, b) => (b.added - a.added) || cmpEl(a.t, b.t));
    STATE.books = arr;
    slugsReady = false;
    searchIdxReady = false;
    catalogRev++;
    pickFeaturedBook(false);
    syncCountersUI();
    applyFilters(hadLoaded);
  };

  /* --- FEATURED BANNER & COUNTERS --- */
 /* --- FEATURED BANNER & COUNTERS --- */
  const renderGoalBar = () => {
    const feat = document.getElementById("dl-featured");
    const ws = document.getElementById("dl-workspace");
    if (!feat && !ws) return;
    let bar = document.getElementById("dl-goal-bar");
    const goal = STATE.meta.goal || 0;
    if (goal <= 0) {
      if (bar) bar.hidden = true;
      return;
    }
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "dl-goal-bar";
      bar.className = "dl-goal-bar" + (feat ? " in-hero" : "");
      bar.innerHTML =
        `<div class="dl-goal-head">` +
          `<span class="dl-goal-lbl">🌡️ Στόχος Ανάγνωσης</span>` +
          `<span class="dl-goal-pct" id="dl-goal-pct">0%</span>` +
        `</div>` +
        `<div class="dl-goal-cnt" id="dl-goal-txt"></div>` +
        `<div class="dl-goal-track"><div class="dl-goal-fill" id="dl-goal-fill"></div></div>`;
      if (feat) feat.appendChild(bar);
      else ws.insertBefore(bar, ws.firstChild);
    }
    bar.hidden = false;
    const readCnt = STATE.meta.readTotal || 0;
    const ratio = Math.min(1, Math.max(0, readCnt / goal));
    const pctEl = document.getElementById("dl-goal-pct");
    if (pctEl) pctEl.textContent = `${Math.round(ratio * 100)}%`;
    document.getElementById("dl-goal-txt").textContent = `${readCnt} / ${goal} βιβλία`;
    document.getElementById("dl-goal-fill").style.transform = `scaleX(${ratio.toFixed(3)})`;
  };

const pickFeaturedBook = (avoidCurrent = true) => {
    const visBooks = STATE.books.filter(b => b.st !== "hidden");
    const freePool = visBooks.filter(isBookFreeNow);
    const availPool = freePool.length ? freePool : visBooks.filter(isBookLoanable);
    const pool = availPool.length ? availPool : visBooks;
    const featSec = document.getElementById("dl-featured");
    if (!featSec) return;

 const featCov = document.getElementById("dl-feat-cover");
    if (!pool.length) {
      STATE.featuredBook = null;
      if (featCov) {
        featCov.dataset.imgKey = "";
        featCov.classList.remove("has-contain-cov");
        featCov.innerHTML = "📚";
      }
      document.getElementById("dl-feat-shelf").textContent = "🟢 Έτοιμη";
      const ageEmpty = document.getElementById("dl-feat-age");
      if (ageEmpty) ageEmpty.hidden = true;
      document.getElementById("dl-feat-title").textContent = "Καλωσορίσατε στη Δανειστική Βιβλιοθήκη του Σχολείου μας!";
      document.getElementById("dl-feat-open").textContent = "🔐 Προσθήκη 1ου Βιβλίου";
      document.getElementById("dl-feat-next").hidden = true;
      return;
    }

 let allCands = pool;
    if (avoidCurrent && STATE.featuredBook && pool.length > 1) {
      allCands = pool.filter(b => b.id !== STATE.featuredBook.id);
    }
    const unreadWithImg = allCands.filter(b => !(b.rc > 0) && b.img);
    const unreadPool = unreadWithImg.length ? unreadWithImg : allCands.filter(b => !(b.rc > 0));
    const candidates = (!avoidCurrent && unreadPool.length)
      ? unreadPool
      : ((avoidCurrent && unreadPool.length && (unreadPool.length === allCands.length || Math.random() < 0.75)) ? unreadPool : allCands);
    let pick = (!avoidCurrent && STATE.manualFeatId) ? allCands.find(b => b.id === STATE.manualFeatId) : null;
    if (!pick) {
      if (avoidCurrent) {
        pick = candidates[Math.floor(Math.random() * candidates.length)];
        STATE.manualFeatId = pick ? pick.id : "";
      } else {
        STATE.manualFeatId = "";
        const daySeed = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
        let bestSc = -1;
        for (let i = 0; i < candidates.length; i++) {
          const cid = candidates[i].id;
          let h = (daySeed ^ 2654435761) >>> 0;
          for (let c = 0; c < cid.length; c++) h = Math.imul(h ^ cid.charCodeAt(c), 2246822519) >>> 0;
          const sc = (h ^ (h >>> 15)) >>> 0;
          if (sc > bestSc) { bestSc = sc; pick = candidates[i]; }
        }
      }
    }
 STATE.featuredBook = pick;
  const covEl = document.getElementById("dl-feat-cover");
    const nextImgKey = pick.img || "";
    covEl.classList.toggle("has-contain-cov", Boolean(pick.wide));
    if (covEl.dataset.imgKey !== nextImgKey || (nextImgKey ? !covEl.querySelector("img") : covEl.textContent !== "📖")) {
      covEl.dataset.imgKey = nextImgKey;
      covEl.textContent = "";
      if (nextImgKey) {
        const im = document.createElement("img");
        im.alt = "";
        im.decoding = "async";
        im.fetchPriority = "high";
        if (pick.wide) im.classList.add("is-contain-cov");
        if (!pick.rawWideKnown) autoFitCoverImg(im, pick);
        attachCoverFallback(im, () => { covEl.dataset.imgKey = ""; covEl.classList.remove("has-contain-cov"); covEl.textContent = "📖"; });
        if (nextImgKey.startsWith("fb:")) observeLazyCover(im, nextImgKey.slice(3), true);
        else im.src = nextImgKey;
        covEl.appendChild(im);
      } else {
        covEl.textContent = "📖";
      }
    }
  const locked = isBookLocked48h(pick);
    const shelfEl = document.getElementById("dl-feat-shelf");
    const codeSpan = pick.code ? `<span class="dl-xs-hide"> · ${esc(pick.code)}</span>` : "";
   shelfEl.innerHTML = pick.st === "repair"
      ? `🛠️ Σε συντήρηση${codeSpan}`
      : (pick.avail > 0
          ? (locked ? `🟡 Σε κράτηση${codeSpan}` : `🟢 Στο ράφι${codeSpan}`)
          : (pick.pcls
              ? `🏫 Στο Τμήμα ${esc(pick.pcls)}${codeSpan}`
              : `🟠 Δανεισμένο${pick.due ? `<span class="dl-xs-hide"> έως ${esc(pick.due)}</span>` : ""}`));
    let ageEl = document.getElementById("dl-feat-age");
    if (!ageEl && shelfEl?.parentElement) {
      ageEl = document.createElement("span");
      ageEl.id = "dl-feat-age";
      ageEl.className = "dl-feat-pill is-age";
      shelfEl.after(ageEl);
    }
    if (ageEl) {
      const FEAT_AGES = {
        ab: `🎒 Α'–Β'<span class="dl-xs-hide"> Τάξη</span>`,
        gd: `🧭 Γ'–Δ'<span class="dl-xs-hide"> Τάξη</span>`,
        est: `🚀 Ε'–Στ'<span class="dl-xs-hide"> Τάξη</span>`
      };
      const ak = FEAT_AGES[pick.age] ? pick.age : (FEAT_AGES[pick.c] ? pick.c : "");
      const catLbl = (!["ab", "gd", "est"].includes(pick.c) && CAT_META[pick.c]?.lbl) ? CAT_META[pick.c].lbl : "";
      ageEl.innerHTML = ak
        ? `${FEAT_AGES[ak]}${catLbl ? `<span class="dl-feat-cat-sub"> · ${esc(catLbl)}</span>` : ""}`
        : (catLbl ? `🏷️ ${esc(catLbl)}` : `🎒 Όλες<span class="dl-xs-hide"> οι Τάξεις</span>`);
      ageEl.hidden = false;
    }
    document.getElementById("dl-feat-title").textContent = pick.a ? `${pick.t} — ${pick.a}` : pick.t;
    document.getElementById("dl-feat-open").innerHTML = `📖 Καρτέλα<span class="dl-xs-hide"> Βιβλίου</span>`;
    document.getElementById("dl-feat-next").hidden = pool.length <= 1;
  };

  const syncCountersUI = () => {
    const vis = STATE.books.filter(isBookVisible);
    const total = vis.length;
    const availCnt = vis.reduce((n, b) => n + (isBookFreeNow(b) ? 1 : 0), 0);
    const pill = document.getElementById("dl-stats-pill");
    if (pill) pill.textContent = String(total);
    const favEl = document.getElementById("dl-fav-cnt");
    if (favEl) favEl.textContent = String(STATE.favs.size);
    const readEl = document.getElementById("dl-read-cnt");
    if (readEl) readEl.textContent = String(STATE.read.size);
    const sub = document.getElementById("dl-substatus-pill");
    if (sub) {
      sub.innerHTML = total > 0
        ? `🟢 <span>${availCnt}<span class="dl-xs-hide"> διαθέσιμα</span> στο ράφι · ${total} συνολικά<span class="dl-xs-hide"> βιβλία</span></span>`
        : "📚 Έτοιμη για καταχώριση βιβλίων";
    }
  };

const attachCoverFallback = (im, onFinalFail) => {
    im.onerror = () => {
      if (im.src.includes("cdn.jsdelivr.net/gh/")) {
        im.src = im.src.replace("cdn.jsdelivr.net/gh/", "fastly.jsdelivr.net/gh/");
        return;
      }
      const mGh = im.src.match(/fastly\.jsdelivr\.net\/gh\/([^/]+\/[^@]+)@([^/]+)\/(.+)$/);
      if (mGh) {
        im.src = `https://raw.githubusercontent.com/${mGh[1]}/${mGh[2]}/${mGh[3]}`;
        return;
      }
      im.onerror = null;
      onFinalFail();
    };
  };

const autoFitCoverImg = (im, bookRef = null) => {
    const check = () => {
      const w = im.naturalWidth || 0;
      const h = im.naturalHeight || 0;
      if (!w || !h) return;
      const needContain = isWideRatio(w, h);
     if (bookRef) {
        const liveB = getBook(bookRef.id) || bookRef;
        const wideChanged = liveB.wide !== needContain;
        liveB.wide = bookRef.wide = needContain;
        liveB.rawWideKnown = bookRef.rawWideKnown = true;
        if (wideChanged) {
          const cardEl = im.closest(".dl-card");
          if (cardEl) cardEl.dataset.vsig = getCardVisualSig(liveB);
        }
      }
      if (im.classList.contains("is-contain-cov") !== needContain) {
        requestAnimationFrame(() => {
          im.classList.toggle("is-contain-cov", needContain);
          im.parentElement?.classList.toggle("has-contain-cov", needContain);
        });
      }
    };
    if (im.complete && im.naturalWidth > 0) check();
    else im.addEventListener("load", check, { once: true });
  };
  const guessBookAge = (title, desc = "") => {
    const clean = norm(`${title} ${desc}`).replace(/['’ʼʹ͵΄´.-]+/g, "");
    if (/(?:^|[^\p{L}\p{N}])(ε|στ)\s*δημοτ/u.test(clean)) return "est";
    if (/(?:^|[^\p{L}\p{N}])(γ|δ)\s*δημοτ/u.test(clean)) return "gd";
    if (/(?:^|[^\p{L}\p{N}])(α|β)\s*δημοτ|πρωτακ|αγγιζω και ακουω|πρωτεσ λεξεισ/u.test(clean)) return "ab";
    return "";
  };

 const CAT_STEM_RE = {};
  const hasCatStem = (txt, catKey) => {
    const stems = CAT_META[catKey]?.stems;
    if (!stems?.length) return false;
    if (!CAT_STEM_RE[catKey]) {
      CAT_STEM_RE[catKey] = new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:${stems.join("|")})`, "u");
    }
    return CAT_STEM_RE[catKey].test(txt);
  };

  const guessBookCategory = (title, desc = "") => {
    const txt = norm(`${title} ${desc}`);
    const order = ["hist", "animals", "nature", "emotions", "fairy"];
    for (let i = 0; i < order.length; i++) {
      if (hasCatStem(txt, order[i])) return order[i];
    }
    return "fairy";
  };

 const guessBookFormat = (title, desc = "") => {
    const txt = norm(`${title} ${desc}`);
    for (const k of ["comic", "large", "first"]) {
      if (FMT_META[k].stems.some(st => txt.includes(st))) return k;
    }
    return "";
  };

const isAgeCatKey = (k) => k === "ab" || k === "gd" || k === "est";
  const matchesAge = (b, ageKey) => !ageKey || b.age === ageKey || b.c === ageKey;
  const syncCatPillsUI = () => {
    document.querySelectorAll("#dl-cats-track [data-cat]").forEach(b => {
      const ck = b.dataset.cat;
      const on = ck === "all"
        ? (!STATE.ageFlt && STATE.cat === "all")
        : (isAgeCatKey(ck) ? STATE.ageFlt === ck : STATE.cat === ck);
      b.classList.toggle("is-active", on);
    });
  };

const matchesCat = (b, catKey) => {
    if (catKey === "all") return true;
    if (catKey === "new") return b.added > 0 && (Date.now() - b.added) < NEW_BOOK_MS;
    if (catKey === "pop") return (b.rc || 0) > 0;
    if (catKey === "fmt:first") return b.fmt === "first" || b.fmt === "large";
    if (catKey === "fmt:comic") return b.fmt === "comic";
    if (catKey === "sea:xmas") return (getBookSeasonMask(b) & 1) !== 0;
    if (catKey === "sea:easter") return (getBookSeasonMask(b) & 2) !== 0;
    if (catKey === "sea:summer") return (getBookSeasonMask(b) & 4) !== 0;
    if (isAgeCatKey(catKey)) {
      return b.age === catKey || b.c === catKey;
    }
    if (b.c === catKey) return true;
    if (isAgeCatKey(b.c)) {
      if (b._ac === undefined) {
        const txt = norm(`${b.t} ${b.desc}`);
        b._ac = ["hist", "animals", "nature", "emotions", "fairy"].filter(k => hasCatStem(txt, k));
      }
      return b._ac.includes(catKey);
    }
    return false;
  };

  let lastCatCountsSig = "";
  const updateCategoryCounts = () => {
    const track = document.getElementById("dl-cats-track");
    if (!track) return;
    const pills = track.querySelectorAll("[data-cat]");
    const sig = `${catalogRev}|${pills.length}|${STATE.view}|${STATE.onlyAvail ? 1 : 0}|${STATE.ageFlt}|${STATE.cat}|${STATE.adminUser ? 1 : 0}`;
    if (sig === lastCatCountsSig) return;
    lastCatCountsSig = sig;

    const dynKeys = ["new", "pop", "fmt:first", "fmt:comic"];
    const anyDyn = { "new": false, "pop": false, "fmt:first": false, "fmt:comic": false };
    const counts = Object.create(null);
    pills.forEach(p => { counts[p.dataset.cat] = 0; });
    let freeInCat = 0, baseTotal = 0;

    for (let i = 0; i < STATE.books.length; i++) {
      const b = STATE.books[i];
      if (!isBookVisible(b)) continue;
      if (STATE.view === "favs" && !STATE.favs.has(b.id)) continue;
      if (STATE.view === "read" && !STATE.read.has(b.id)) continue;

      for (let d = 0; d < dynKeys.length; d++) {
        const dk = dynKeys[d];
        if (!anyDyn[dk] && matchesCat(b, dk)) anyDyn[dk] = true;
      }
      const free = isBookFreeNow(b);
      const okActiveAge = matchesAge(b, STATE.ageFlt);
      const okActiveCat = matchesCat(b, STATE.cat);
      if (free && okActiveAge && okActiveCat) freeInCat++;
      if (STATE.onlyAvail && !free) continue;

      baseTotal++;
      for (const ck in counts) {
        if (ck === "all") continue;
        if (isAgeCatKey(ck)) {
          if (matchesAge(b, ck) && okActiveCat) counts[ck]++;
        } else if (okActiveAge && matchesCat(b, ck)) {
          counts[ck]++;
        }
      }
    }
    counts.all = baseTotal;

    const setBadge = (btn, val) => {
      let badge = btn.querySelector(".dl-cat-cnt");
      if (!badge) {
        badge = document.createElement("span");
        badge.className = "dl-cat-cnt";
        btn.appendChild(badge);
      }
      const s = String(val);
      if (badge.textContent !== s) badge.textContent = s;
    };

    const stAvailBtn = document.getElementById("dl-sticky-avail");
    if (stAvailBtn) setBadge(stAvailBtn, freeInCat);

    pills.forEach(btn => {
      const ck = btn.dataset.cat;
      if (ck in anyDyn) {
        const hide = !anyDyn[ck] && STATE.cat !== ck;
        if (btn.hidden !== hide) btn.hidden = hide;
        if (hide) return;
      }
      setBadge(btn, counts[ck] || 0);
    });
  };

let rulesFootEl = null;
  let gridCols = 2;
  let gridColsDirty = true;
  let rulesBreak = 36;
  let fillRaf = 0;
  const getRulesFoot = () => rulesFootEl || (rulesFootEl = document.querySelector(".dl-rules-foot"));
  const getGridCols = (grid) => {
    if (!grid || window.matchMedia?.("(max-width: 600px)").matches) return 2;
    const tpl = window.getComputedStyle(grid).gridTemplateColumns || "";
    if (tpl && tpl !== "none" && !tpl.includes("repeat")) {
      const n = tpl.trim().split(/\s+/).length;
      if (n >= 1) return n;
    }
    const w = grid.clientWidth || 0;
    return w > 0 ? Math.max(2, Math.floor((w + 16) / 170)) : 2;
  };
const getBatchSize = () => window.matchMedia?.("(max-width: 600px)").matches ? 20 : STATE.BATCH;
  const getScrollStep = (cols) => {
    const c = Math.max(2, cols || 2);
    const target = window.matchMedia?.("(max-width: 600px)").matches ? 10 : 18;
    return Math.max(c * 2, Math.round(target / c) * c);
  };
  const calcFirstBreak = (cols, total = 0) => {
    const base = Math.max(cols, Math.round(getBatchSize() / cols) * cols);
    return (total > base && (total - base) < cols) ? total : base;
  };
  const scheduleFillCheck = () => {
    if (fillRaf || STATE.renderCursor >= STATE.filtered.length) return;
    fillRaf = requestAnimationFrame(() => {
      fillRaf = 0;
      if (STATE.renderCursor >= STATE.filtered.length) return;
      const grid = document.getElementById("dl-grid");
      const sent = document.getElementById("dl-sentinel");
      if (!grid || !grid.clientWidth || !sent) return;
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      if (sent.getBoundingClientRect().top <= vh + 480) {
        renderNextBatch();
      }
    });
  };

const applyFilters = (preserveDepth = false) => {
    const grid = document.getElementById("dl-grid");
    if (grid) {
      if (gridColsDirty) {
        gridCols = getGridCols(grid);
        gridColsDirty = false;
      }
      rulesBreak = calcFirstBreak(gridCols);
    }
    if (fillRaf) { cancelAnimationFrame(fillRaf); fillRaf = 0; }
    updateCategoryCounts();
    const tokens = expandQueryTokens(STATE.query);
    const isAdmin = Boolean(STATE.adminUser);

const effSubAge = STATE.ageFlt || (isAgeCatKey(STATE.cat) ? STATE.cat : "");
    if (!tokens.length && !STATE.qEditQ && descSearchMem.size) clearDescSearchMem();
    const rankMap = new Map();
    const bookMatchesQ = (b) => {
      if (!tokens.length) return true;
      const r = matchBookQueryRank(b, tokens, isAdmin);
      if (r > 0) { rankMap.set(b.id, r); return true; }
      return false;
    };
    const subTrack = document.getElementById("dl-subtopics-track");
    if (subTrack) {
      if (effSubAge === "ab" || effSubAge === "gd") {
        let unionMask = 0;
        for (let i = 0; i < STATE.books.length; i++) {
          const b = STATE.books[i];
          if (isBookVisible(b) && (!STATE.onlyAvail || isBookFreeNow(b)) && matchesAge(b, effSubAge) && matchesCat(b, STATE.cat)) {
            unionMask |= getBookSubMask(b);
          }
        }
        const availSubs = SUBTOPICS.filter((_, idx) => (unionMask & (1 << idx)) !== 0);
        if (STATE.subTopic && !availSubs.some(st => st.k === STATE.subTopic)) STATE.subTopic = "";
        subTrack.hidden = !availSubs.length;
        subTrack.innerHTML = availSubs.map(st =>
          `<button type="button" class="dl-subtopic-chip${STATE.subTopic === st.k ? " is-active" : ""}" data-subtopic="${st.k}">${esc(st.lbl)}</button>`
        ).join("");
      } else {
        STATE.subTopic = "";
        subTrack.hidden = true;
        subTrack.textContent = "";
      }
    }
    const activeSubIdx = STATE.subTopic ? SUBTOPICS.findIndex(x => x.k === STATE.subTopic) : -1;
    const activeSubBit = activeSubIdx !== -1 ? (1 << activeSubIdx) : 0;

    STATE.filtered = STATE.books.filter(b => {
      if (!isBookVisible(b)) return false;
      if (STATE.onlyAvail && !isBookFreeNow(b)) return false;
      if (STATE.view === "favs" && !STATE.favs.has(b.id)) return false;
      if (STATE.view === "read" && !STATE.read.has(b.id)) return false;
      if (!matchesAge(b, STATE.ageFlt)) return false;
      if (!matchesCat(b, STATE.cat)) return false;
      if (activeSubBit && !(getBookSubMask(b) & activeSubBit)) return false;
      return bookMatchesQ(b);
    });

 if (STATE.sort === "az") {
      STATE.filtered.sort((a, b) => cmpEl(a.t, b.t));
    } else if (STATE.sort === "short") {
      STATE.filtered.sort((a, b) => ((a.pages > 0 ? a.pages : 9999) - (b.pages > 0 ? b.pages : 9999)) || cmpEl(a.t, b.t));
    } else if (STATE.sort === "pop" || STATE.cat === "pop") {
      STATE.filtered.sort((a, b) => ((b.rc || 0) - (a.rc || 0)) || ((b.added || 0) - (a.added || 0)) || cmpEl(a.t, b.t));
    } else if (tokens.length) {
      STATE.filtered.sort((a, b) => ((rankMap.get(b.id) || 0) - (rankMap.get(a.id) || 0)) || ((b.added || 0) - (a.added || 0)));
    }

    if (!grid) return;
    rulesBreak = calcFirstBreak(gridCols, STATE.filtered.length);
    const rf = getRulesFoot();

  if (STATE.view !== "favs" && STATE.filtered.length > 0 && !grid.querySelector(".dl-empty-box, .dl-slip-bar")) {
      const existingCards = grid.querySelectorAll(".dl-card[data-bid]");
      if (existingCards.length > 0) {
        const targetKeep = (preserveDepth && STATE.renderCursor >= rulesBreak)
          ? Math.min(STATE.renderCursor, STATE.filtered.length)
          : Math.min(rulesBreak, STATE.filtered.length);
        const nowSig = Date.now();
        if (existingCards.length === targetKeep) {
          let exactMatch = true;
          for (let i = 0; i < targetKeep; i++) {
            if (existingCards[i].dataset.vsig !== getCardVisualSig(STATE.filtered[i], nowSig)) {
              exactMatch = false;
              break;
            }
          }
          if (exactMatch) {
            for (let i = 0; i < targetKeep; i++) patchRenderedBookCard(existingCards[i], STATE.filtered[i]);
            STATE.renderCursor = targetKeep;
            scheduleFillCheck();
            return;
          }
        }
        const byId = new Map();
        for (let i = 0; i < existingCards.length; i++) byId.set(existingCards[i].dataset.bid, existingCards[i]);
        let reusableCnt = 0;
        for (let i = 0; i < targetKeep; i++) {
          const b = STATE.filtered[i];
          const old = byId.get(b.id);
          if (old && old.dataset.vsig === getCardVisualSig(b, nowSig)) reusableCnt++;
        }
        if (reusableCnt > 0) {
          const desired = [];
          const rfIdx = Math.min(rulesBreak, targetKeep);
          for (let i = 0; i < targetKeep; i++) {
            if (rf && i === rfIdx) desired.push(rf);
            const b = STATE.filtered[i];
            const old = byId.get(b.id);
            if (old && old.dataset.vsig === getCardVisualSig(b, nowSig)) {
              byId.delete(b.id);
              patchRenderedBookCard(old, b);
              desired.push(old);
            } else {
              desired.push(createBookCard(b, i));
            }
          }
          if (rf && rfIdx === targetKeep) desired.push(rf);
          byId.forEach(unusedCard => {
            if (coverObs) unusedCard.querySelectorAll("[data-fb-cover]").forEach(el => coverObs.unobserve(el));
            unusedCard.remove();
          });
          let cursor = grid.firstElementChild;
          for (let i = 0; i < desired.length; i++) {
            const node = desired[i];
            if (cursor === node) cursor = cursor.nextElementSibling;
            else grid.insertBefore(node, cursor);
          }
          STATE.renderCursor = targetKeep;
          scheduleFillCheck();
          return;
        }
      }
    }

    coverObs?.disconnect();
    grid.textContent = "";
    STATE.renderCursor = 0;
    if (!STATE.filtered.length) {
      const empty = document.createElement("div");
      empty.className = "dl-empty-box";
      if (!STATE.books.length) {
        empty.innerHTML = `<div style="font-size:40px">📚</div><h3>Η Δανειστική Βιβλιοθήκη είναι έτοιμη!</h3><p>Πατήστε «Διαχείριση» για να προσθέσετε ή να σκανάρετε με την κάμερα τα πρώτα σας βιβλία.</p><button type="button" class="dl-btn primary" data-open-admin="1">🔐 Άνοιγμα Διαχείρισης</button>`;
      } else {
     const hasFlt = Boolean(STATE.ageFlt || STATE.cat !== "all" || STATE.onlyAvail || STATE.view !== "all" || STATE.subTopic);
        const globalHits = (tokens.length && hasFlt) ? STATE.books.filter(b => isBookVisible(b) && bookMatchesQ(b)) : [];
        if (globalHits.length > 0) {
          empty.innerHTML = `<div style="font-size:36px">🔎</div><h3>Δεν βρέθηκε στην τρέχουσα κατηγορία</h3><p>Βρέθηκαν όμως <strong>${globalHits.length}</strong> βιβλία στην υπόλοιπη συλλογή του σχολείου!</p><button type="button" class="dl-btn primary" data-reset-filters="keep-q">📚 Προβολή αποτελεσμάτων (${globalHits.length})</button>`;
        } else if (STATE.view === "favs" && !STATE.favs.size) {
          empty.innerHTML = `<div style="font-size:36px">❤️</div><h3>Δεν έχετε επιλέξει Αγαπημένα ακόμα</h3><p>Πατήστε «♥ Αγαπημένο» σε όποια βιβλία σας αρέσουν για να φτιάξετε το Δελτίο Ραφιού σας!</p><button type="button" class="dl-btn primary" data-reset-filters="all">📖 Προβολή όλων των βιβλίων</button>`;
    } else if (STATE.view === "read" && !STATE.read.size) {
          empty.innerHTML = `<div style="font-size:36px">✅</div><h3>Δεν έχετε σημειώσει Διαβασμένα ακόμα</h3><p>Ανοίξτε ένα βιβλίο και πατήστε «☑️ Το διάβασα» για να κρατάτε όσα έχετε ήδη διαβάσει!</p><button type="button" class="dl-btn primary" data-reset-filters="all">📖 Προβολή όλων των βιβλίων</button>`;
        } else {
          empty.innerHTML = `<div style="font-size:36px">🔍</div><h3>Δεν βρέθηκαν βιβλία</h3><p>Δοκιμάστε άλλη λέξη ή καθαρίστε τα ενεργά φίλτρα.</p>` +
            ((hasFlt || STATE.query) ? `<button type="button" class="dl-btn primary" data-reset-filters="all">🔄 Εμφάνιση όλων των βιβλίων</button>` : "");
        }
      }
      grid.appendChild(empty);
      if (rf) grid.appendChild(rf);
      return;
    }

    if (STATE.view === "favs") {
      const slipBar = document.createElement("div");
      slipBar.className = "dl-slip-bar";
      slipBar.innerHTML =
        `<div style="font-size:13px;font-weight:800;">🎫 <strong>Δελτίο Ραφιού Μαθητή:</strong> Έτοιμοι μεγάλοι κωδικοί &amp; ενιαίο QR για εύκολη εύρεση στο σχολείο!</div>` +
        `<button type="button" class="dl-btn primary" data-open-slip="1" style="padding:8px 14px;font-size:12.5px;">🎫 Άνοιγμα Δελτίου (${STATE.filtered.length})</button>`;
      grid.appendChild(slipBar);
    }

    renderNextBatch();
  };

const AGE_SHORT_LBL = { ab: "Α'–Β'", gd: "Γ'–Δ'", est: "Ε'–Στ'" };
  const getCardVisualSig = (b, now = Date.now()) =>
    `${b.id}|${b.t}|${b.a}|${b.code}|${b.img}|${b.wide ? 1 : 0}|${b.age}|${b.c}|${b.fmt}|${b.pages}|${(b.rc || 0) >= 2 ? b.rc : 0}|${b.added > 0 && (now - b.added) < NEW_BOOK_MS ? 1 : 0}`;
  const getBookShelfBadge = (b) => {
    const isAvail = b.avail > 0;
    const isMaint = Boolean(b.st);
    const isHeld48 = isBookLocked48h(b);
    const txt = b.st === "hidden"
      ? "👁️‍🗨️ Κρυφό"
      : (b.st === "repair"
          ? "🛠️ Συντήρηση"
          : (!isAvail
              ? (b.pcls ? `🏫 Στο ${b.pcls}` : (b.due ? `🟠 Έως ${b.due}` : "🟠 Έξω"))
              : (isHeld48 ? "🟡 Κράτηση" : "🟢 Ράφι")));
    const cls = "dl-shelf-tag" + (isMaint ? " is-maint" : (!isAvail ? (b.pcls ? " is-pack" : " is-out") : (isHeld48 ? " is-held" : "")));
    return { txt, cls, isOut: !isAvail || isMaint };
  };
  const patchRenderedBookCard = (card, b) => {
    const isFav = STATE.favs.has(b.id);
    const isRead = STATE.read.has(b.id);
    const { txt, cls, isOut } = getBookShelfBadge(b);
    card.classList.toggle("is-read-card", isRead);
    card.classList.toggle("is-out-card", isOut);
    const tag = card.querySelector(".dl-shelf-tag");
    if (tag) {
      if (tag.textContent !== txt) tag.textContent = txt;
      if (tag.className !== cls) tag.className = cls;
    }
    card.querySelector(".is-read-btn")?.classList.toggle("is-on-read", isRead);
    card.querySelector(".is-fav-btn")?.classList.toggle("is-on-fav", isFav);
  };

 let cardProto = null;
  const getCardProto = () => {
    if (cardProto) return cardProto;
    const tpl = document.createElement("article");
    tpl.innerHTML =
      `<div class="dl-cover-box"><span class="dl-shelf-tag"></span></div>` +
      `<div class="dl-card-info"><h3 class="dl-card-title"></h3></div>` +
      `<div class="dl-card-acts">` +
        `<button type="button" class="dl-card-act is-read-btn" data-act="read" title="Το διάβασα!">✓<span class="dl-act-lbl"> Διάβασα</span></button>` +
        `<button type="button" class="dl-card-act is-fav-btn" data-act="fav" title="Αγαπημένο">♥<span class="dl-act-lbl"> Αγαπημένο</span></button>` +
      `</div>`;
    cardProto = tpl;
    return tpl;
  };

  const createBookCard = (b, renderIdx = 99) => {
    const isFav = STATE.favs.has(b.id);
    const isRead = STATE.read.has(b.id);
    const { txt: shelfTxt, cls: shelfFullCls, isOut } = getBookShelfBadge(b);
    const card = getCardProto().cloneNode(true);
    card.className = "dl-card" + (isRead ? " is-read-card" : "") + (isOut ? " is-out-card" : "");
    card.dataset.bid = b.id;
    card.dataset.vsig = getCardVisualSig(b);

    const covBox = card.firstElementChild;
    if (b.wide) covBox.className = "dl-cover-box has-contain-cov";
    const shelfEl = covBox.firstElementChild;
    shelfEl.className = shelfFullCls;
    shelfEl.textContent = shelfTxt;

    if (b.code) {
      const codeEl = document.createElement("span");
      const lvlCls = (b.age === "ab" || b.age === "gd" || b.age === "est")
        ? ` lvl-${b.age}`
        : (CAT_META[b.c] ? ` cat-${b.c}` : "");
      codeEl.className = "dl-code-pill" + lvlCls;
      codeEl.textContent = b.code;
      covBox.appendChild(codeEl);
    }

    const infoBox = covBox.nextElementSibling;
    infoBox.firstElementChild.textContent = b.t;
    if (b.a) {
      const auEl = document.createElement("span");
      auEl.className = "dl-card-author";
      auEl.textContent = b.a;
      infoBox.appendChild(auEl);
    }

    const isNewArrival = b.added > 0 && (Date.now() - b.added) < NEW_BOOK_MS;
    const metaParts = [];
    const ageShort = AGE_SHORT_LBL[b.age] || AGE_SHORT_LBL[b.c] || "";
    if (ageShort) metaParts.push(ageShort);
    if (b.pages > 0) metaParts.push(`${b.pages} σελ.`);
    if ((b.rc || 0) >= 2) metaParts.push(`🔥 ${b.rc}`);
    const fmtShort = b.fmt && FMT_META[b.fmt] ? FMT_META[b.fmt].short : "";

    if (isNewArrival || metaParts.length || fmtShort) {
      const metaRow = document.createElement("div");
      metaRow.className = "dl-card-meta";
      if (isNewArrival) {
        const nw = document.createElement("span");
        nw.className = "dl-meta-new";
        nw.textContent = "✨ Νέο";
        metaRow.appendChild(nw);
      }
      if (metaParts.length) {
        const mt = document.createElement("span");
        mt.className = "dl-meta-txt";
        mt.textContent = metaParts.join(" · ");
        metaRow.appendChild(mt);
      }
      if (fmtShort) {
        const fc = document.createElement("span");
        fc.className = "dl-fmt-chip";
        fc.textContent = fmtShort;
        metaRow.appendChild(fc);
      }
      infoBox.appendChild(metaRow);
    }

    const actsBox = infoBox.nextElementSibling;
    if (isRead) actsBox.firstElementChild.classList.add("is-on-read");
    if (isFav) actsBox.lastElementChild.classList.add("is-on-fav");

    if (b.img) {
      const im = document.createElement("img");
      if (renderIdx >= 4) {
        im.loading = "lazy";
        if (renderIdx >= 8) im.fetchPriority = "low";
      } else if (renderIdx < 2) {
        im.fetchPriority = "high";
      }
      im.decoding = "async";
      im.alt = b.t;
      if (b.wide) im.classList.add("is-contain-cov");
      if (!b.rawWideKnown) autoFitCoverImg(im, b);
      const fbKey = b.age !== "all" ? b.age : b.c;
      attachCoverFallback(im, () => { covBox.classList.remove("has-contain-cov"); im.replaceWith(makeFallbackCover(b.t, fbKey)); });
      if (b.img.startsWith("fb:")) observeLazyCover(im, b.img.slice(3));
      else im.src = b.img;
      covBox.insertBefore(im, shelfEl);
    } else {
      covBox.insertBefore(makeFallbackCover(b.t, b.age !== "all" ? b.age : b.c), shelfEl);
    }
    return card;
  };

  const FALLBACK_ICONS = { ab: "🎒", gd: "🧭", est: "🚀", animals: "🐾", fairy: "👑", emotions: "💛", nature: "🌿", hist: "🏛️" };
  const makeFallbackCover = (title, themeKey = "fairy") => {
    const d = document.createElement("div");
    const tk = FALLBACK_ICONS[themeKey] ? themeKey : "fairy";
    d.className = `dl-cover-fallback fb-${tk}`;
    const sp = document.createElement("span");
    sp.textContent = FALLBACK_ICONS[tk] || "📖";
    const tx = document.createElement("div");
    tx.textContent = title.slice(0, 52);
    d.append(sp, tx);
    return d;
  };

  const renderNextBatch = () => {
    const grid = document.getElementById("dl-grid");
    if (!grid || STATE.renderCursor >= STATE.filtered.length) return;
    const isFirstBatch = STATE.renderCursor === 0;
    const limit = isFirstBatch ? rulesBreak : (STATE.renderCursor + getScrollStep(gridCols));
    const end = Math.min(limit, STATE.filtered.length);
    const frag = document.createDocumentFragment();
    for (let i = STATE.renderCursor; i < end; i++) {
      frag.appendChild(createBookCard(STATE.filtered[i], i));
    }
    if (isFirstBatch) {
      const rf = getRulesFoot();
      if (rf) frag.appendChild(rf);
    }
    STATE.renderCursor = end;
    grid.appendChild(frag);
    scheduleFillCheck();
  };

 /* --- ΚΟΙΝΟΧΡΗΣΤΟΣ ΓΕΝΝΗΤΟΡΑΣ VECTOR SVG QR (UTF-8) --- */
/* --- ΚΟΙΝΟΧΡΗΣΤΟΣ ΓΕΝΝΗΤΟΡΑΣ VECTOR SVG QR (ΠΡΑΓΜΑΤΙΚΟ UTF-8 + ΚΑΘΑΡΙΣΜΟΣ ΕΚΤΥΠΩΣΗΣ) --- */
  const encodeUtf8Bytes = (str) => {
    const s = String(str ?? "");
    if (typeof TextEncoder !== "undefined") return Array.from(new TextEncoder().encode(s));
    return unescape(encodeURIComponent(s)).split("").map(c => c.charCodeAt(0));
  };
  const fixQrUtf8 = (raw) => {
    const s = String(raw || "");
    if (!/[\u00C0-\u00FF]/.test(s)) return s;
    try {
      const bytes = Uint8Array.from(s, c => c.charCodeAt(0) & 0xff);
      return new TextDecoder("utf-8", { fatal: true }).decode(bytes) || s;
    } catch (e) { return s; }
  };
let printCleanAbort = null;
  const printAndAutoClean = () => {
    printCleanAbort?.abort();
    const ac = new AbortController();
    printCleanAbort = ac;
    const t0 = Date.now();
    const clean = () => {
      ac.abort();
      if (printCleanAbort === ac) printCleanAbort = null;
      document.getElementById("dl-print-sheet")?.remove();
    };
    const arm = () => {
      window.addEventListener("pointerdown", clean, { passive: true, signal: ac.signal });
      window.addEventListener("keydown", clean, { signal: ac.signal });
    };
    window.addEventListener("afterprint", () => {
      if (Date.now() - t0 > 900) clean();
      else arm();
    }, { once: true, signal: ac.signal });
   window.addEventListener("focus", () => {
      if (Date.now() - t0 > 900) setTimeout(clean, 250);
      else arm();
    }, { signal: ac.signal });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        if (Date.now() - t0 > 900) setTimeout(clean, 250);
        else arm();
      }
    }, { signal: ac.signal });
    window.print();
  };
  const loadQrFn = async () => {
    if (typeof window.qrcode !== "function") {
      try {
        await loadScript("https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js")
          .catch(() => loadScript("https://fastly.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js"));
      } catch (e) {}
    }
    if (typeof window.qrcode === "function") {
      window.qrcode.stringToBytes = encodeUtf8Bytes;
      return window.qrcode;
    }
    return null;
  };

  const buildQrMarkup = (qrFn, rawText, clsName = "dl-spine-qr") => {
    if (qrFn) {
      try {
        const qr = qrFn(0, "M");
        qr.addData(rawText);
        qr.make();
        const n = qr.getModuleCount();
        let d = "";
        for (let r = 0; r < n; r++) {
          for (let c = 0; c < n; c++) {
            if (qr.isDark(r, c)) d += `M${c},${r}h1v1h-1z`;
          }
        }
        return `<svg class="${clsName}" viewBox="-1 -1 ${n + 2} ${n + 2}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" aria-hidden="true"><rect x="-1" y="-1" width="${n + 2}" height="${n + 2}" fill="#ffffff"/><path d="${d}" fill="#000000"/></svg>`;
      } catch (e) {}
    }
    return `<img class="${clsName}" src="https://api.qrserver.com/v1/create-qr-code/?size=140x140&margin=1&data=${encodeURIComponent(rawText)}" alt="">`;
  };

let ttsRunId = 0;
  let ttsActive = false;
  let ttsTimer = 0;
 let ttsUtter = null;
  let ttsVoiceHandler = null;
  const clearTtsTimers = () => {
    if (ttsTimer) { clearTimeout(ttsTimer); ttsTimer = 0; }
    if (ttsVoiceHandler && "speechSynthesis" in window) {
      try { window.speechSynthesis.removeEventListener?.("voiceschanged", ttsVoiceHandler); } catch (e) {}
      ttsVoiceHandler = null;
    }
    if (ttsUtter) {
      ttsUtter.onstart = ttsUtter.onend = ttsUtter.onerror = null;
      ttsUtter = null;
    }
  };
  const stopTts = () => {
    ttsRunId++;
    clearTtsTimers();
    if (ttsActive && "speechSynthesis" in window) {
      ttsActive = false;
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
    const activeBtn = document.getElementById("dl-m-tts");
    if (activeBtn) {
      activeBtn.dataset.speaking = "";
      activeBtn.textContent = "🔊 Άκου την υπόθεση";
    }
  };
const modalNavHist = [];
  let lastModalFromDice = false;

  const closeBookModal = (fromPop = false, keepHistorySlot = false) => {
    stopTts();
    STATE.openModalBid = "";
    modalNavHist.length = 0;
    lastModalFromDice = false;
    const root = document.getElementById("dl-modal-root");
    if (root) root.textContent = "";
    popBackGuard("book", fromPop, keepHistorySlot);
  };

  const attachSheetSwipeClose = (ov) => {
    let card = null, startX = 0, startY = 0, startTs = 0;
    let tracking = false, dragging = false, fromGrab = false, dragY = 0, raf = 0;

    const applyY = () => {
      raf = 0;
      if (dragging && card) card.style.transform = `translate3d(0,${dragY}px,0)`;
    };
    const cancelTrack = () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (card) {
        card.style.transition = "";
        card.style.transform = "";
        card.style.willChange = "";
      }
      tracking = dragging = false;
      card = null;
    };

  ov.addEventListener("touchstart", (e) => {
      if (e.touches.length !== 1 || !window.matchMedia?.("(max-width: 600px)").matches) return;
      const c = ov.querySelector(".dl-modal-card");
      if (!c) return;
      fromGrab = Boolean(e.target.closest(".dl-sheet-grab"));
      const subSc = !fromGrab ? e.target.closest(".dl-series-grid") : null;
      if (!fromGrab && (c.scrollTop > 1 || (subSc && subSc.scrollTop > 1) || e.target.closest("input, select, textarea"))) return;
      card = c;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startTs = performance.now();
      dragY = 0;
      tracking = true;
      dragging = false;
    }, { passive: true });

    ov.addEventListener("touchmove", (e) => {
      if (!tracking || !card || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;
      if (!dragging) {
        if (dy < -6 || (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) || (!fromGrab && card.scrollTop > 0)) {
          tracking = false;
          card = null;
          return;
        }
        if (dy > 10 && dy > Math.abs(dx) * 1.25) {
          dragging = true;
          card.style.willChange = "transform";
          card.style.transition = "none";
        } else {
          return;
        }
      }
      if (!fromGrab && (dy <= 2 || card.scrollTop > 0)) {
        cancelTrack();
        return;
      }
      dragY = Math.max(0, Math.round(dy - 10));
      if (!raf) raf = requestAnimationFrame(applyY);
    }, { passive: true });

    const finishTouch = (e) => {
      if (!tracking) return;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      const c = card;
      const wasDragging = dragging;
      const dist = dragY;
      const vel = dist / Math.max(1, performance.now() - startTs);
      tracking = dragging = false;
      card = null;
      if (!wasDragging || !c) return;
      if (e.type === "touchend" && (dist > 88 || (dist > 36 && vel > 0.55))) {
        c.style.transition = "transform 0.15s cubic-bezier(0.2, 0, 0, 1)";
        c.style.transform = "translate3d(0, 105%, 0)";
        setTimeout(() => { if (ov.isConnected) closeBookModal(); }, 145);
      } else {
        c.style.transition = "transform 0.16s cubic-bezier(0.2, 0.8, 0.2, 1)";
        c.style.transform = "translate3d(0, 0, 0)";
        setTimeout(() => {
          if (c.isConnected) {
            c.style.transition = "";
            c.style.transform = "";
            c.style.willChange = "";
          }
        }, 170);
      }
    };
    ov.addEventListener("touchend", finishTouch, { passive: true });
    ov.addEventListener("touchcancel", finishTouch, { passive: true });
  };

let stopSearchMic = () => {};
  const scrollCatalogToGridTop = () => {
    const anchor = document.querySelector(".dl-substatus-row") || document.getElementById("dl-grid");
    if (!anchor) return;
    const st = document.getElementById("dl-sticky-head");
    const stickyH = st ? st.getBoundingClientRect().height : 0;
    const rectTop = anchor.getBoundingClientRect().top;
    if (rectTop < stickyH - 8) {
      window.scrollTo(0, Math.max(0, Math.round(window.scrollY + rectTop - stickyH - 6)));
    }
  };

  const ensureBookOverlay = (root) => {
    stopSearchMic();
    let ov = root.querySelector("#dl-book-ov");
    if (!ov) {
      root.textContent = "";
      ov = document.createElement("div");
      ov.className = "dl-overlay";
      ov.id = "dl-book-ov";
      ov.addEventListener("click", (e) => {
        if (e.target === ov || e.target.closest("#dl-m-close")) closeBookModal();
      });
      attachSheetSwipeClose(ov);
      root.appendChild(ov);
    }
    return ov;
  };

  const openShelfSlipModal = async (fromBack = false) => {
    const favBooks = STATE.books
      .filter(b => isBookVisible(b) && STATE.favs.has(b.id))
      .sort((a, b) =>
        (Number(isBookFreeNow(b)) - Number(isBookFreeNow(a))) ||
        cmpElNum(a.code || "ΩΩΩ", b.code || "ΩΩΩ") ||
        cmpEl(a.t, b.t)
      );
    if (!favBooks.length) { showToast("🤍 Προσθέστε πρώτα αγαπημένα βιβλία με την καρδούλα!"); return; }
    const root = document.getElementById("dl-modal-root");
    if (!root) return;
    if (!fromBack && !root.querySelector("#dl-book-ov")) modalNavHist.length = 0;
    STATE.openModalBid = "";

  const SLIP_QR_MAX = 20;
    const slipPayload = `DLSLIP:${favBooks.slice(0, SLIP_QR_MAX).map(b => b.code || b.id).join(",")}`;
    const qrCapNote = favBooks.length > SLIP_QR_MAX ? ` (περιλαμβάνει τα πρώτα ${SLIP_QR_MAX} διαθέσιμα)` : "";
    const ov = ensureBookOverlay(root);
    ov.innerHTML =
      `<div class="dl-modal-card" role="dialog" aria-modal="true">` +
        `<div class="dl-sheet-grab" aria-hidden="true"></div>` +
        `<button type="button" class="dl-close-x" id="dl-m-close" aria-label="Κλείσιμο">&times;</button>` +
        `<h2 style="margin:0 0 4px;font-size:18.5px;font-weight:900;">🎫 Το Δελτίο Ραφιού μου (${favBooks.length})</h2>` +
        `<p style="margin:0 0 12px;font-size:12.5px;color:var(--text-muted);font-weight:700;">Δείξτε τους μεγάλους κωδικούς ή το QR στη Βιβλιοθήκη του σχολείου για να βρείτε αμέσως τα βιβλία σας!</p>` +
        `<div style="display:flex;align-items:center;gap:14px;padding:11px 13px;border-radius:14px;background:var(--surface-2);border:1px solid var(--brd);">` +
          `<div id="dl-slip-qr-box" style="width:94px;height:94px;flex:0 0 94px;background:#fff;border-radius:8px;padding:4px;border:1px solid var(--brd);display:flex;align-items:center;justify-content:center;">⏳</div>` +
          `<div style="min-width:0;flex:1;">` +
            `<div style="font-size:13px;font-weight:900;margin-bottom:4px;">📷 Ενιαίο QR Αγαπημένων</div>` +
            `<div style="font-size:12px;color:var(--text-muted);font-weight:600;margin-bottom:8px;">Ο υπεύθυνος βιβλιοθήκης μπορεί να το σκανάρει απευθείας στους Δανεισμούς${qrCapNote}.</div>` +
            `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
              `<button type="button" class="dl-btn primary" id="dl-slip-share" style="padding:7px 12px;font-size:12px;">📲 Αποστολή / Viber</button>` +
              `<button type="button" class="dl-btn" id="dl-slip-print" style="padding:7px 12px;font-size:12px;">🖨️ Εκτύπωση</button>` +
            `</div>` +
          `</div>` +
        `</div>` +
        `<div class="dl-slip-grid">` +
        favBooks.map(b => {
            const ok = isBookFreeNow(b);
            return `<div class="dl-slip-item" data-slip-bid="${b.id}" style="cursor:pointer;">` +
              `<div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">` +
                `<span style="font-size:18px;font-weight:900;color:var(--accent-text);">${esc(b.code || "Χωρίς Κωδ.")}</span>` +
                `<span style="font-size:11px;font-weight:800;">${ok ? "🟢 Ράφι" : "🟠 Έξω"}</span>` +
              `</div>` +
              `<div style="font-size:12.5px;font-weight:800;line-height:1.25;">${esc(b.t)}</div>` +
            `</div>`;
          }).join("") +
        `</div>` +
      `</div>`;

    pushBackGuard("book", closeBookModal, getCleanBaseUrl());

    loadQrFn().then(fn => {
      const qBox = document.getElementById("dl-slip-qr-box");
      if (qBox) qBox.innerHTML = buildQrMarkup(fn, slipPayload, "dl-slip-svg");
      const svg = qBox?.querySelector(".dl-slip-svg");
      if (svg) svg.style.cssText = "width:100%;height:100%;display:block;";
    });

    ov.firstElementChild?.addEventListener("click", (e) => {
      const itemEl = e.target.closest("[data-slip-bid]");
      if (itemEl) {
        const b = getBook(itemEl.dataset.slipBid);
        if (b) openBookModal(b);
      }
    });

  document.getElementById("dl-slip-share")?.addEventListener("click", async () => {
      const txt = `🎫 Δελτίο Ραφιού (12/Θ Δ.Σ. Περίστασης):\n` +
        favBooks.map(b => `• [${b.code || "-"}] ${b.t} (${isBookFreeNow(b) ? "Στο ράφι" : "Μη διαθέσιμο"})`).join("\n");
      if (navigator.share) {
        try { await navigator.share({ title: "Το Δελτίο Ραφιού μου", text: txt }); return; } catch (e) {
          if (e?.name === "AbortError") return;
        }
      }
      try {
        await navigator.clipboard.writeText(txt);
        showToast("✅ Οι κωδικοί ραφιού αντιγράφηκαν!");
      } catch (e) {}
    });

    document.getElementById("dl-slip-print")?.addEventListener("click", async () => {
      const fn = await loadQrFn();
      let sheet = document.getElementById("dl-print-sheet");
      if (!sheet) {
        sheet = document.createElement("div");
        sheet.id = "dl-print-sheet";
        document.body.appendChild(sheet);
      }
      sheet.className = "is-slip-sheet";
      sheet.innerHTML =
        `<div style="border:2px solid #0f172a;border-radius:14px;padding:16px;">` +
          `<div style="display:flex;justify-content:space-between;align-items:center;gap:14px;border-bottom:2px solid #cbd5e1;padding-bottom:12px;margin-bottom:12px;">` +
            `<div><div style="font-size:19px;font-weight:900;">🎫 Δελτίο Ραφιού Μαθητή</div><div style="font-size:12.5px;font-weight:700;">Δανειστική Βιβλιοθήκη 12/Θ Δ.Σ. Περίστασης</div></div>` +
            `<div style="width:82px;height:82px;">${buildQrMarkup(fn, slipPayload, "dl-spine-qr")}</div>` +
          `</div>` +
          `<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">` +
            favBooks.map(b => `<div style="border:1.5px solid #334155;border-radius:10px;padding:8px 10px;"><div style="font-size:18px;font-weight:900;">${esc(b.code || "ΒΙΒΛΙΟ")}</div><div style="font-size:12px;font-weight:700;">${esc(b.t)}</div></div>`).join("") +
          `</div>` +
        `</div>`;
    printAndAutoClean();
    });
  };
/* --- ΑΥΤΟΜΑΤΗ ΟΜΑΔΟΠΟΙΗΣΗ ΣΕΙΡΩΝ ΒΙΒΛΙΩΝ (0ms στο φόρτωμα, lazy ανά άνοιγμα καρτέλας) --- */
  const SERIES_ARTICLES = new Set(["ο", "η", "το", "οι", "τα", "ενασ", "μια", "ενα"]);
  const SERIES_STOP = new Set([
    "ο","η","το","οι","τα","του","τησ","των","τον","την","ενασ","μια","ενα","μιασ","ενοσ",
    "και","κι","η","με","σε","στον","στην","στη","στο","στα","στουσ","στισ","για","απο","πρωσ","ωσ","μου","σου","τουσ",
    "που","πωσ","οταν","παει","πανε"
  ]);
  const SERIES_GENERIC = new Set([
    "μικροσ","μικρη","μικρο","μικροι","μικρεσ","μικρα","μεγαλοσ","μεγαλη","μεγαλο","μεγαλοι","μεγαλεσ",
    "μαγικοσ","μαγικη","μαγικο","μυστικοσ","μυστικη","μυστικο","πρωτοσ","πρωτη","πρωτο","τελευταιοσ","τελευταια",
    "νεοσ","νεα","νεο","νεεσ","καλοσ","καλη","τρελοσ","τρελη","παραξενοσ","παραξενη","ωραιοσ","ωραια",
    "ιστορια","ιστοριεσ","παραμυθι","παραμυθια","περιπετεια","περιπετειεσ","μυστηριο","μυστηρια","ταξιδι","βιβλιο","βιβλια",
    "μυθοι","μυθοσ","κλασικα","ελληνικη","μυθολογια","αναγνωση","παιδι","παιδια","κοσμοσ","δασοσ","σχολειο","σπιτι",
    "χριστουγεννα","πασχα","καλοκαιρι","χειμωνασ","αγαπη","φιλια","ζωα","ελλαδα"
  ]);
  const SERIES_BANNED_STEMS = new Set([
    "παραμυθι","παραμυθια","κλασικα παραμυθια","ιστορια","ιστοριεσ","μυθοι","ελληνικη μυθολογια",
    "πρωτη αναγνωση","μικροι αναγνωστεσ","εικονογραφημενα","βιβλιο","βιβλια","παιδικο","παιδικα"
  ]);
  const cleanSeriesStr = (s) => norm(s).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
  const stripLeadArt = (s) => s.replace(/^(?:ο|η|το|οι|τα|ενασ|μια|ενα)\s+/u, "").trim();
  const stripTrailVol = (s) => String(s || "")
    .replace(/\s*(?:[([#\-]?\s*(?:τόμος|τομος|τ\.|βιβλίο|βιβλιο|μέρος|μερος|τεύχος|τευχος|νο\.?|no\.?|#)\s*\d{1,3}\)?|\(\d{1,2}\)|#?(?:[1-5]\d|[1-9]))\s*$/iu, "")
    .replace(/[\s:·—–\-]+$/u, "")
    .trim();

  const extractSeriesVol = (rawT) => {
    const t = String(rawT || "").trim();
    const nt = norm(t);
    let m = /(?:^|[\s([#:\-])(?:τομοσ|τ\.|βιβλιο|μεροσ|τευχοσ|νο\.?|no\.?|#)\s*(\d{1,3})\b/u.exec(nt);
    if (m) { const v = parseInt(m[1], 10); if (v >= 1 && v <= 99) return v; }
    m = /(?:\s+|\()(\d{1,2})(?:\)|\s*[:·—–.\-])\s*\S/u.exec(t);
    if (m) { const v = parseInt(m[1], 10); if (v >= 1 && v <= 60) return v; }
    m = /\s+#?(\d{1,2})\)?\s*$/u.exec(t);
    if (m) { const v = parseInt(m[1], 10); if (v >= 1 && v <= 60) return v; }
    return 0;
  };

  const getBookSeriesMeta = (b) => {
    if (b._ser) return b._ser;
    const rawT = String(b.t || "").trim();
    const vol = extractSeriesVol(rawT);
    const fullNorm = cleanSeriesStr(rawT);
    const fullKey = stripLeadArt(fullNorm);
    let expKey = "", expLabel = "";

   const dm = /^([^:·—–]{2,58}?)(?:\s*[:·—–]\s+|\s+-\s+)\S/u.exec(rawT);
    if (dm) {
      const cleaned = stripTrailVol(dm[1]);
      const ck = stripLeadArt(cleanSeriesStr(cleaned));
      if (ck.length >= 4 && !SERIES_BANNED_STEMS.has(ck)) { expKey = ck; expLabel = cleaned; }
    }
    if (!expKey) {
      const nm = /^(.{3,58}?)\s+(?:[([#]\s*)?(?:τόμος|τομος|τ\.|βιβλίο|βιβλιο|τεύχος|τευχος|νο\.?|no\.?|#)?\s*(\d{1,2})\)?\s*$/iu.exec(rawT);
      if (nm && parseInt(nm[2], 10) >= 1 && parseInt(nm[2], 10) <= 60) {
        const cleaned = stripTrailVol(nm[1]);
        const ck = stripLeadArt(cleanSeriesStr(cleaned));
        if (ck.length >= 4 && !SERIES_BANNED_STEMS.has(ck)) { expKey = ck; expLabel = cleaned; }
      }
    }

    const rawWords = rawT.replace(/[«»"“”'’()[\]:·—–\-.,;!?]+/gu, " ").trim().split(/\s+/).filter(Boolean);
    const normWords = rawWords.map(cleanSeriesStr);
    const hasArt = normWords.length > 1 && SERIES_ARTICLES.has(normWords[0]);
    const coreNormWords = hasArt ? normWords.slice(1) : normWords;
    const auTokens = getNormAuthor(b).replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(w => w.length >= 4);
    const pubNorm = b.pub ? cleanSeriesStr(b.pub) : "";
    const isMrMen = /^(?:ο κυριοσ|η κυρια)\s+\p{L}+/u.test(fullNorm);

    b._ser = { vol, fullNorm, fullKey, expKey, expLabel, rawWords, hasArt, coreNormWords, auTokens, pubNorm, isMrMen };
    return b._ser;
  };

 let seriesBuckets = null;
  let seriesBucketsSig = "";
  const getSeriesLeadWord = (title) => {
    const s = stripLeadArt(cleanSeriesStr(title));
    const sp = s.indexOf(" ");
    return sp === -1 ? s : s.slice(0, sp);
  };
  const getSeriesPoolFor = (book, me) => {
    const sig = `${catalogRev}|${STATE.adminUser ? 1 : 0}`;
    if (!seriesBuckets || seriesBucketsSig !== sig) {
      seriesBuckets = new Map();
      seriesBucketsSig = sig;
      for (let i = 0; i < STATE.books.length; i++) {
        const b = STATE.books[i];
        if (!isBookVisible(b)) continue;
        const w = getSeriesLeadWord(b.t);
        if (!w) continue;
        let arr = seriesBuckets.get(w);
        if (!arr) { arr = []; seriesBuckets.set(w, arr); }
        arr.push(b);
      }
    }
    if (me.isMrMen) {
      return [
        ...(seriesBuckets.get("κυριοσ") || []),
        ...(seriesBuckets.get("κυρια") || [])
      ].filter(b => b.id !== book.id);
    }
    const keys = new Set();
    if (me.fullKey) keys.add(me.fullKey.split(" ")[0]);
    if (me.expKey) keys.add(me.expKey.split(" ")[0]);
    if (me.coreNormWords[0]) keys.add(me.coreNormWords[0].split(" ")[0]);
    const out = [];
    keys.forEach(k => {
      const arr = k ? seriesBuckets.get(k) : null;
      if (!arr) return;
      for (let i = 0; i < arr.length; i++) {
        const cand = arr[i];
        if (cand.id !== book.id && !out.includes(cand)) out.push(cand);
      }
    });
    return out;
  };

  const findSeriesGroup = (book) => {
    const me = getBookSeriesMeta(book);
    const pool = getSeriesPoolFor(book, me);
    if (!pool.length) return null;

    const sameAu = (m1, m2) => m1.auTokens.length > 0 && m2.auTokens.length > 0 && m1.auTokens.some(t => m2.auTokens.includes(t));
    const conflictAu = (m1, m2) => m1.auTokens.length > 0 && m2.auTokens.length > 0 && !sameAu(m1, m2);
    const samePb = (m1, m2) => Boolean(m1.pubNorm && m2.pubNorm && m1.pubNorm === m2.pubNorm);
    const compatLoose = (other, om) => !conflictAu(me, om) || samePb(me, om) || book.fmt === "comic" || other.fmt === "comic";
    const compatStrict = (om) => sameAu(me, om) || (!conflictAu(me, om) && samePb(me, om));

    let res = null;
    if (me.isMrMen) {
      const mrPeers = pool.filter(p => compatStrict(getBookSeriesMeta(p)) && getBookSeriesMeta(p).isMrMen);
      if (mrPeers.length) res = { label: "Μικροί Κύριοι & Μικρές Κυρίες", key: "mr_men", peers: mrPeers };
    }

    if (!res) {
      let targetKey = me.expKey, targetLabel = me.expLabel;
      if (!targetKey && me.fullKey.length >= 4 && !SERIES_BANNED_STEMS.has(me.fullKey)) {
        if (pool.some(p => { const pm = getBookSeriesMeta(p); return pm.expKey === me.fullKey && compatLoose(p, pm); })) {
          targetKey = me.fullKey;
          targetLabel = stripTrailVol(book.t);
        }
      }
      if (targetKey) {
        const keyPref = targetKey + " ";
        const expPeers = pool.filter(p => {
          const pm = getBookSeriesMeta(p);
          if (pm.expKey === targetKey || pm.fullKey === targetKey) return compatLoose(p, pm);
          if (pm.fullKey.startsWith(keyPref)) return compatStrict(pm) || (book.fmt === "comic" && !conflictAu(me, pm));
          return false;
        });
        if (expPeers.length) res = { label: targetLabel || stripTrailVol(book.t), key: targetKey, peers: expPeers };
      }
    }

    if (!res && me.coreNormWords.length) {
      const cands = new Map();
      pool.forEach(p => {
        const pm = getBookSeriesMeta(p);
        if (!compatStrict(pm) || !pm.coreNormWords.length) return;
        let k = 0;
        const maxK = Math.min(me.coreNormWords.length, pm.coreNormWords.length);
        while (k < maxK && me.coreNormWords[k] === pm.coreNormWords[k]) k++;
        while (k > 0 && SERIES_STOP.has(me.coreNormWords[k - 1])) k--;
        if (k <= 0) return;
        const shared = me.coreNormWords.slice(0, k);
        if (!shared.some(w => w.length >= 3 && !SERIES_STOP.has(w) && !SERIES_GENERIC.has(w))) return;
        if (k === 1 && shared[0].length < 5) return;
        const pKey = shared.join(" ");
        if (SERIES_BANNED_STEMS.has(pKey)) return;
        if (!cands.has(pKey)) {
          cands.set(pKey, { key: pKey, wordCnt: k, label: me.rawWords.slice(0, me.hasArt ? k + 1 : k).join(" "), peers: [] });
        }
        cands.get(pKey).peers.push(p);
      });
      const valid = Array.from(cands.values())
        .filter(g => g.wordCnt >= 2 ? g.peers.length >= 1 : g.peers.length >= 2)
        .sort((a, b) => (b.peers.length - a.peers.length) || (b.wordCnt - a.wordCnt));
      if (valid.length) {
        const best = valid[0];
        const bPref = best.key + " ";
        const allPeers = pool.filter(p => {
          const pm = getBookSeriesMeta(p);
          return (pm.fullKey === best.key || pm.fullKey.startsWith(bPref) || pm.expKey === best.key) && compatStrict(pm);
        });
        if (allPeers.length) res = { label: best.label, key: best.key, peers: allPeers };
      }
    }

    if (!res) return null;
  res.peers.sort((a, b) => {
      const ma = getBookSeriesMeta(a), mb = getBookSeriesMeta(b);
      const va = ma.vol || (ma.fullKey === res.key ? 0.5 : 999);
      const vb = mb.vol || (mb.fullKey === res.key ? 0.5 : 999);
      if (va !== vb) return va - vb;
      return cmpElNum(a.code || "", b.code || "") || cmpEl(a.t, b.t);
    });
    return res;
  };

  const DICE_AGES = {
    ab:  { lbl: "🟡 Α' – Β' Τάξη", short: "Α'–Β'" },
    gd:  { lbl: "🟢 Γ' – Δ' Τάξη", short: "Γ'–Δ'" },
    est: { lbl: "🔵 Ε' – Στ' Τάξη", short: "Ε'–Στ'" },
    all: { lbl: "🌈 Όλες οι Τάξεις", short: "Όλες" }
  };
  const bookFitsDiceAge = (b, ageKey, strict = true) => {
    if (!ageKey || ageKey === "all") return true;
    if (b.age === ageKey || b.c === ageKey) return true;
    if (ageKey === "ab" && (b.fmt === "first" || b.fmt === "large")) return true;
    const hasOtherAge = (b.age && b.age !== "all" && b.age !== ageKey) || (["ab", "gd", "est"].includes(b.c) && b.c !== ageKey);
    if (hasOtherAge) return false;
    if (strict) {
      if (ageKey === "ab") return b.pages > 0 && b.pages <= 48;
      if (ageKey === "gd") return b.pages >= 40 && b.pages <= 130;
      if (ageKey === "est") return b.pages >= 90;
      return false;
    }
    if (ageKey === "ab" && b.pages > 72) return false;
    if (ageKey === "est" && (b.fmt === "first" || (b.pages > 0 && b.pages < 36))) return false;
    return true;
  };
const openDiceAgeModal = (excludeId = "") => {
    const root = document.getElementById("dl-modal-root");
    if (!root) return;
    STATE.openModalBid = "";
    let curSaved = "";
    try { curSaved = localStorage.getItem(LS_KEYS.diceAge) || ""; } catch (e) {}
   const ov = ensureBookOverlay(root);
    ov.innerHTML =
      `<div class="dl-modal-card" role="dialog" aria-modal="true" style="max-width:420px;">` +
        `<div class="dl-sheet-grab" aria-hidden="true"></div>` +
        `<button type="button" class="dl-close-x" id="dl-m-close" aria-label="Κλείσιμο">&times;</button>` +
        `<h2 style="margin:0 0 4px;font-size:18.5px;font-weight:900;">🎲 Σε ποια τάξη είσαι;</h2>` +
        `<p style="margin:0;font-size:12.5px;color:var(--text-muted);font-weight:700;">Το Έξυπνο Ζάρι θα σου προτείνει διαθέσιμα βιβλία από το ράφι που ταιριάζουν στην ηλικία σου!</p>` +
        `<div class="dl-dice-grid">` +
          Object.entries(DICE_AGES).map(([k, v]) =>
            `<button type="button" class="dl-dice-opt" data-pick-dage="${k}" style="${curSaved === k ? "border-color:var(--accent);background:var(--accent-soft);" : ""}">${esc(v.lbl)}</button>`
          ).join("") +
        `</div>` +
      `</div>`;
    pushBackGuard("book", closeBookModal, getCleanBaseUrl());
    ov.firstElementChild?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-pick-dage]");
      if (btn) {
        const chosen = btn.dataset.pickDage;
        try { localStorage.setItem(LS_KEYS.diceAge, chosen); } catch (err) {}
        rollRandomBook(chosen, excludeId);
      }
    });
  };
const rollRandomBook = (forceAge = "", excludeId = "") => {
    if (navigator.vibrate) navigator.vibrate(12);
    const visAll = STATE.books.filter(isBookVisible);
    if (!visAll.length) { showToast("📚 Προσθέστε πρώτα βιβλία στη βιβλιοθήκη!"); return; }
    let ageKey = forceAge || STATE.ageFlt || (isAgeCatKey(STATE.cat) ? STATE.cat : "");
    if (!ageKey) {
      try { ageKey = localStorage.getItem(LS_KEYS.diceAge) || ""; } catch (e) {}
    }
    if (!ageKey) { openDiceAgeModal(excludeId); return; }

    const freeFlt = STATE.filtered.filter(isBookFreeNow);
    const freeAll = visAll.filter(isBookFreeNow);
    const tiers = [
      freeFlt.filter(b => bookFitsDiceAge(b, ageKey, true)),
      freeAll.filter(b => bookFitsDiceAge(b, ageKey, true)),
      freeFlt.filter(b => bookFitsDiceAge(b, ageKey, false)),
      freeAll.filter(b => bookFitsDiceAge(b, ageKey, false)),
      freeFlt,
      freeAll,
      visAll
    ];
    let pool = tiers.find(arr => arr.length > 0) || visAll;
    if (excludeId && pool.length > 1) pool = pool.filter(b => b.id !== excludeId);
    openBookModal(pool[Math.floor(Math.random() * pool.length)], true);
  };

const openBookModal = (book, fromDice = false, isBackStep = false) => {
    if (!book) return;
    stopTts();
    ensureSlugsReady();
    const root = document.getElementById("dl-modal-root");
    if (!root) return;
    const hadOv = Boolean(root.querySelector("#dl-book-ov"));
    if (!hadOv) {
      modalNavHist.length = 0;
    } else if (!isBackStep) {
      if (STATE.openModalBid && STATE.openModalBid !== book.id) {
        modalNavHist.push({ kind: "book", id: STATE.openModalBid, dice: lastModalFromDice });
      } else if (!STATE.openModalBid && document.getElementById("dl-slip-qr-box")) {
        modalNavHist.push({ kind: "slip" });
      }
      if (modalNavHist.length > 12) modalNavHist.shift();
    }
    STATE.openModalBid = book.id;
    lastModalFromDice = Boolean(fromDice);
    const prevNav = modalNavHist.length ? modalNavHist[modalNavHist.length - 1] : null;
    const prevNavBk = prevNav?.kind === "book" ? getBook(prevNav.id) : null;
    const prevNavLbl = prevNav
      ? (prevNav.kind === "slip" ? "← Δελτίο Ραφιού" : `← ${prevNavBk ? prevNavBk.t : "Προηγούμενο"}`)
      : "";
    const isAvail = book.avail > 0;
    const isHeld48 = isBookLocked48h(book);
    const isWaitlistMode = !isAvail || isHeld48;
    const isFav = STATE.favs.has(book.id);
    const isRead = STATE.read.has(book.id);
    const catLbl = CAT_META[book.c]?.lbl || "Βιβλίο";
    const ageLbl = CAT_META[book.age]?.lbl || "Όλες οι Τάξεις";
const fmtLbl = book.fmt ? (FMT_META[book.fmt]?.lbl || "") : "";
  const canTts = Boolean("speechSynthesis" in window && book.desc && book.desc.trim().length >= 12);
const myHold = getActiveMyHolds().find(h => h.bookId === book.id) || null;
    const waitReturnedNow = Boolean(myHold && myHold.waitlist && !myHold.readyAtDesk && isBookFreeNow(book));
    let siblings = readSavedSiblings();
    const savedStu = (waitReturnedNow && myHold.student && CLASSES.includes(myHold.cls))
      ? { student: myHold.student, cls: myHold.cls }
      : (siblings[0] || { student: "", cls: CLASSES[0] });
    const donorHtml = book.donor
      ? `<div class="dl-donor-badge">🎁 Προσφορά στη Βιβλιοθήκη μας: <strong>${esc(book.donor)}</strong></div>`
      : "";
    const myHoldRem = myHold ? fmtHoldRem(myHold.exp, Date.now()) : "";
    const myHoldHtml = myHold
      ? (myHold.readyAtDesk
          ? `<div class="dl-hist-box is-ok" style="font-weight:800;">🎉 <strong>Το βιβλίο σου επέστρεψε και σε περιμένει κρατημένο στο γραφείο του σχολείου!</strong><br>Μαθητής: <strong>${esc(myHold.student)} (${esc(myHold.cls)})</strong> · Παραλαβή: ${myHoldRem}.</div>`
          : (waitReturnedNow
              ? `<div class="dl-hist-box is-ok" style="font-weight:800;">🟢 <strong>Το βιβλίο που περίμενες επέστρεψε στο ράφι!</strong><br>Πατήστε <strong>«🎒 Δέσμευση 48ώρου τώρα»</strong> για να κρατηθεί στο σχολείο για τον/την <strong>${esc(myHold.student)} (${esc(myHold.cls)})</strong>.</div>`
              : `<div class="dl-hist-box" style="border-color:var(--accent);background:var(--accent-soft);font-weight:800;">🎒 Έχετε κρατήσει αυτό το βιβλίο για: <strong>${esc(myHold.student)} (${esc(myHold.cls)})</strong>${myHold.waitlist ? " · Σε λίστα αναμονής" : ` · Παραλαβή: ${myHoldRem}`}</div>`))
      : "";

    let adminHistHtml = "";
    if (STATE.adminUser) {
      if (book.note) {
        adminHistHtml += `<div class="dl-hist-box" style="border-color:var(--accent);">📝 <strong>Εσωτερική Σημείωση:</strong> ${esc(book.note)}</div>`;
      }
      const bLoans = Object.values(STATE.loans || {})
        .filter(l => l && l.bookId === book.id)
        .sort((a, b) => (b.outTs || 0) - (a.outTs || 0));
      if (bLoans.length) {
        adminHistHtml += `<div class="dl-hist-box">` +
          `<div style="font-weight:900;margin-bottom:4px;">📜 Ιστορικό Αντιτύπου (${bLoans.length} δανεισμοί)</div>` +
          bLoans.slice(0, 5).map(l =>
            `<div style="font-weight:700;">• ${esc(l.student)} (${esc(l.cls)}) — ${l.retTs ? `Επεστράφη <strong>${fmtShortTs(l.retTs)}</strong>` : `<span style="color:#d97706;">Το έχει τώρα (έως ${esc(l.dueStr || "-")})</span>`}</div>`
          ).join("") +
        `</div>`;
      } else {
        adminHistHtml += `<div class="dl-hist-box">📜 <strong>Ιστορικό Αντιτύπου:</strong> Δεν έχει δανειστεί ακόμα.</div>`;
      }
    }

  /* Αυτόματος εντοπισμός άλλων βιβλίων της ίδιας σειράς */
    const seriesGroup = findSeriesGroup(book);
    const seriesPeers = seriesGroup ? seriesGroup.peers : [];
    const seriesIdSet = new Set(seriesPeers.map(x => x.id));
    const seriesHtml = seriesPeers.length ? (
      `<div class="dl-series-box">` +
        `<div style="font-size:12.5px;font-weight:900;color:var(--accent-text);">📚 Από τη σειρά «${esc(seriesGroup.label)}» (${seriesPeers.length + 1} βιβλία):</div>` +
        `<div class="dl-series-grid">` +
          seriesPeers.map(sb => {
            const sbVol = getBookSeriesMeta(sb).vol;
            const sbFree = isBookFreeNow(sb);
            const sbHeld = isBookLocked48h(sb);
            const sbRead = STATE.read.has(sb.id);
            const stHtml = sb.st === "hidden"
              ? `<span style="color:#64748b;">👁️‍🗨️ Κρυφό</span>`
              : (sb.st === "repair"
                  ? `<span style="color:#64748b;">🛠️ Συντήρηση</span>`
                  : (sbFree
                      ? `<span style="color:#059669;">🟢 ${esc(sb.code || "Στο ράφι")}</span>`
                   : (sbHeld
                          ? `<span style="color:#d97706;">🟡 Κράτηση${sb.code ? " · " + esc(sb.code) : ""}</span>`
                          : (sb.pcls
                              ? `<span style="color:#0284c7;">🏫 Στο ${esc(sb.pcls)}</span>`
                              : `<span style="color:#b45309;">🟠 ${sb.due ? "Έως " + esc(sb.due) : "Δανεισμένο"}</span>`))));
            return `<button type="button" class="dl-sim-card dl-series-card${sbFree ? "" : " is-busy"}" data-sim-bid="${sb.id}">` +
              `<div class="dl-sim-thumb" data-sim-cov="${sb.id}">📖</div>` +
              `<div style="min-width:0;flex:1;">` +
                `<div style="font-size:12px;font-weight:800;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${sbVol ? `<span class="dl-ser-vol">#${sbVol}</span>` : ""}${esc(sb.t)}</div>` +
                `<div style="font-size:10.5px;font-weight:800;margin-top:2px;">${stHtml}${sbRead ? ` <span style="color:#059669;">· ✓</span>` : ""}</div>` +
              `</div>` +
            `</button>`;
          }).join("") +
        `</div>` +
      `</div>`
    ) : "";

  /* Εύρεση έως 3 παρόμοιων βιβλίων (εκτός της ίδιας σειράς) που βρίσκονται ΤΩΡΑ ελεύθερα στο ράφι */
  /* Εύρεση έως 3 παρόμοιων βιβλίων (εκτός της ίδιας σειράς) που βρίσκονται ΤΩΡΑ ελεύθερα στο ράφι */
    const normAu = getNormAuthor(book);
    let top0 = null, top1 = null, top2 = null;
    let sc0 = 0, sc1 = 0, sc2 = 0;
    const beatsSim = (scA, bA, scB, bB) => scA !== scB ? scA > scB : (bA.added || 0) > (bB.added || 0);
    for (let i = 0; i < STATE.books.length; i++) {
      const b = STATE.books[i];
      if (b.id === book.id || seriesIdSet.has(b.id) || !isBookFreeNow(b)) continue;
      let sc = 0;
      if (normAu && b.a && getNormAuthor(b) === normAu) sc += 8;
      if (b.c === book.c) sc += 4;
      if (b.age === book.age && b.age !== "all") sc += 2;
      if (book.fmt && b.fmt === book.fmt) sc += 1;
      if (sc <= 0) continue;
      if (!top0 || beatsSim(sc, b, sc0, top0)) {
        top2 = top1; sc2 = sc1;
        top1 = top0; sc1 = sc0;
        top0 = b; sc0 = sc;
      } else if (!top1 || beatsSim(sc, b, sc1, top1)) {
        top2 = top1; sc2 = sc1;
        top1 = b; sc1 = sc;
      } else if (!top2 || beatsSim(sc, b, sc2, top2)) {
        top2 = b; sc2 = sc;
      }
    }
    const simBooks = [top0, top1, top2].filter(Boolean);

    const simHtml = simBooks.length ? (
      `<div class="dl-sim-box">` +
        `<div style="font-size:12.5px;font-weight:900;color:var(--text-muted);">${isWaitlistMode ? "💡 Μέχρι να επιστραφεί, δείτε παρόμοια διαθέσιμα στο ράφι:" : "💡 Παρόμοια βιβλία διαθέσιμα τώρα στο ράφι:"}</div>` +
        `<div class="dl-sim-grid">` +
          simBooks.map(sb =>
            `<button type="button" class="dl-sim-card" data-sim-bid="${sb.id}">` +
              `<div class="dl-sim-thumb" data-sim-cov="${sb.id}">📖</div>` +
              `<div style="min-width:0;flex:1;">` +
                `<div style="font-size:12px;font-weight:800;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">${esc(sb.t)}</div>` +
                `<div style="font-size:10.5px;font-weight:800;color:#059669;margin-top:2px;">🟢 ${esc(sb.code || "Στο ράφι")}</div>` +
              `</div>` +
            `</button>`
          ).join("") +
        `</div>` +
      `</div>`
    ) : "";

    const lockedCopies = countActiveHoldLocks(book.id);
    const freeCopies = Math.max(0, book.avail - lockedCopies);
 const statusPillHtml = book.st === "hidden"
      ? `<span class="dl-pill maint">👁️‍🗨️ Κρυφό από το κοινό</span>`
      : (book.st === "repair"
          ? `<span class="dl-pill maint">🛠️ Εκτός δανεισμού (Σε επιδιόρθωση)</span>`
          : (!isAvail
              ? (book.pcls
                  ? `<span class="dl-pill pack">🏫 Στο Τμήμα ${esc(book.pcls)}${book.due ? " · έως " + esc(book.due) : ""}</span>`
                  : `<span class="dl-pill out">🟠 Δανεισμένο${book.due ? " · έως " + esc(book.due) : ""}</span>`)
              : (isHeld48
                  ? `<span class="dl-pill held">🟡 Σε κράτηση 48ώρου (${book.avail}/${book.copies})</span>`
                  : `<span class="dl-pill ok">🟢 Στο ράφι (${lockedCopies > 0 ? `${freeCopies} ελεύθ. · ${lockedCopies} σε κράτηση` : `${book.avail}/${book.copies}`})</span>`)));

  const activeModalAge = STATE.ageFlt || (isAgeCatKey(STATE.cat) ? STATE.cat : "");
    let curDiceAge = activeModalAge || "all";
    if (!activeModalAge) {
      try { curDiceAge = localStorage.getItem(LS_KEYS.diceAge) || "all"; } catch (e) {}
    }
    const diceBarHtml = fromDice ? (
      `<div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:13px;padding:9px 11px;border-radius:13px;background:var(--accent-soft);border:1.5px solid var(--accent);">` +
        `<button type="button" class="dl-btn primary" id="dl-m-reroll" style="flex:1 1 auto;padding:8px 13px;">🎲 Άλλη πρόταση!</button>` +
        `<button type="button" class="dl-btn" id="dl-m-dice-age" style="padding:8px 11px;font-size:12.5px;">🎒 Τάξη: ${esc(DICE_AGES[curDiceAge]?.short || "Όλες")} ▾</button>` +
      `</div>`
    ) : "";

const authorParts = book.a ? book.a.split(/\s*[,;&·/]\s*/).map(s => s.trim()).filter(Boolean) : [];
    const authorsHtml = authorParts.length
      ? `✍️ ` + authorParts.map(au =>
          `<button type="button" class="dl-author-btn" data-author-q="${esc(au)}"${authorParts.length > 1 ? ` style="padding:2px 4px;margin:0;"` : ""} title="Δείτε όλα τα βιβλία του/της ${esc(au)}">${esc(au)}</button>`
        ).join(", ")
      : "";

    const u = stripTrackingParams(new URL(location.href));
    u.searchParams.set("book", book.slug);
    const bookUrl = u.pathname + u.search;

    const ov = ensureBookOverlay(root);
    ov.innerHTML =
      `<div class="dl-modal-card" role="dialog" aria-modal="true">` +
          `<div class="dl-sheet-grab" aria-hidden="true"></div>` +
          `<button type="button" class="dl-close-x" id="dl-m-close" aria-label="Κλείσιμο">&times;</button>` +
          (prevNavLbl ? `<div class="dl-m-nav-row"><button type="button" class="dl-back-prev" id="dl-m-prev">${esc(prevNavLbl)}</button></div>` : "") +
          `<div class="dl-m-top">` +
            `<div class="dl-m-cover" id="dl-m-cov"></div>` +
            `<div class="dl-m-meta">` +
              `<div class="dl-m-badges">` +
                statusPillHtml +
                (book.code ? `<span class="dl-pill">📍 Ράφι: ${esc(book.code)}</span>` : "") +
                `<span class="dl-pill">🎒 ${esc(ageLbl)}</span>` +
                `<span class="dl-pill">🏷️ ${esc(catLbl)}</span>` +
                (fmtLbl ? `<span class="dl-pill">${esc(fmtLbl)}</span>` : "") +
                ((book.rc || 0) > 0 ? `<span class="dl-pill">🔥 ${book.rc} ${book.rc === 1 ? "ανάγνωση" : "αναγνώσεις"}</span>` : "") +
              `</div>` +
              `<h2 class="dl-m-title">${esc(book.t)}</h2>` +
              ((authorsHtml || book.pub || book.pages) ? (
                `<p class="dl-m-author">` +
                  authorsHtml +
                  `${book.pub ? (authorsHtml ? " · " : "") + "Εκδ. " + esc(book.pub) : ""}${book.pages ? ` · ${book.pages} σελ.` : ""}` +
                `</p>`
              ) : "") +
            `</div>` +
          `</div>` +
       (book.desc ? `<div class="dl-m-desc">${esc(book.desc)}</div>` : "") +
          donorHtml +
          myHoldHtml +
          adminHistHtml +
          diceBarHtml +
          `<div class="dl-m-actions">` +
       (STATE.meta.holdsOn && !book.st
              ? (myHold && !waitReturnedNow
                  ? `<button type="button" class="dl-btn" disabled>${myHold.readyAtDesk ? "🎉 Σε περιμένει στο γραφείο" : "✅ Έχει κρατηθεί"} (${esc(myHold.student)})</button>`
                  : `<button type="button" class="dl-btn ${isWaitlistMode ? "amber" : "primary"}" id="dl-m-hold-trig">${waitReturnedNow ? `🎒 Δέσμευση 48ώρου τώρα (${esc(myHold.student)})` : (isWaitlistMode ? "⏳ Κράτηση Σειράς (Αναμονή)" : "🎒 Κράτηση (Δέσμευση 48ω)")}</button>`)
              : "") +
            (canTts ? `<button type="button" class="dl-btn" id="dl-m-tts">🔊 Άκου την υπόθεση</button>` : "") +
            (book.ebook ? `<a class="dl-btn" href="${esc(book.ebook)}" target="_blank" rel="noopener">💻 Ανάγνωση e-Book</a>` : "") +
            `<button type="button" class="dl-btn" id="dl-m-fav">${isFav ? "❤️ Στα Αγαπημένα" : "🤍 Αγαπημένο"}</button>` +
            `<button type="button" class="dl-btn" id="dl-m-read">${isRead ? "✅ Διαβασμένο" : "☑️ Το διάβασα"}</button>` +
            `<button type="button" class="dl-btn" id="dl-m-share">📲 Κοινοποίηση</button>` +
            (STATE.adminUser ? `<button type="button" class="dl-btn green" id="dl-m-adm-loan">⚡ Δανεισμός</button><button type="button" class="dl-btn amber" id="dl-m-adm-edit">✏️ Επεξεργασία</button>` : "") +
          `</div>` +
          `<div class="dl-hold-box" id="dl-hold-box" hidden>` +
            `<div style="font-size:13px;font-weight:800;margin-bottom:8px;">${isWaitlistMode ? "⏳ Κράτηση Σειράς (Μόλις επιστραφεί στο ράφι)" : "🎒 Κράτηση Βιβλίου (Δεσμεύεται για 48 ώρες στο σχολείο)"}</div>` +
            `<div class="dl-sib-bar" id="dl-sib-bar" hidden></div>` +
            `<div class="dl-form-row">` +
              `<input type="text" class="dl-inp" id="dl-hold-name" maxlength="38" placeholder="Μικρό όνομα & αρχικό (π.χ. Γιώργος Κ.)" value="${esc(savedStu.student)}">` +
              `<select class="dl-sel" id="dl-hold-cls">${CLASSES.map(c => `<option value="${c}"${c === savedStu.cls ? " selected" : ""}>Τμήμα ${c}</option>`).join("")}</select>` +
            `</div>` +
         `<button type="button" class="dl-btn green" id="dl-hold-send" style="width:100%;">✅ ${isWaitlistMode ? "Αποστολή σε Λίστα Αναμονής" : "Αποστολή Κράτησης"}</button>` +
          `</div>` +
         seriesHtml +
          simHtml +
        `</div>`;

    const mCov = document.getElementById("dl-m-cov");
    mCov.classList.toggle("has-contain-cov", Boolean(book.wide));
    if (book.img) {
      const im = document.createElement("img");
      im.alt = book.t;
      im.decoding = "async";
      if (book.wide) im.classList.add("is-contain-cov");
      if (!book.rawWideKnown) autoFitCoverImg(im, book);
      const mFbKey = book.age !== "all" ? book.age : book.c;
      attachCoverFallback(im, () => { mCov.classList.remove("has-contain-cov"); im.replaceWith(makeFallbackCover(book.t, mFbKey)); });
      if (book.img.startsWith("fb:")) observeLazyCover(im, book.img.slice(3), true);
      else im.src = book.img;
      mCov.appendChild(im);
    } else {
      mCov.appendChild(makeFallbackCover(book.t, book.age !== "all" ? book.age : book.c));
    }

    pushBackGuard("book", closeBookModal, bookUrl);

    const findRenderedCard = (bid) => {
      const escId = typeof CSS !== "undefined" && CSS.escape ? CSS.escape(bid) : bid.replace(/"/g, '\\"');
      return document.querySelector(`#dl-grid .dl-card[data-bid="${escId}"]`);
    };
document.getElementById("dl-m-prev")?.addEventListener("click", () => {
      const step = modalNavHist.pop();
      if (!step) return;
      if (step.kind === "slip") openShelfSlipModal(true);
      else {
        const pb = getBook(step.id);
        if (pb) openBookModal(pb, step.dice, true);
      }
    });
    document.getElementById("dl-m-reroll")?.addEventListener("click", () => rollRandomBook(curDiceAge, book.id));
    document.getElementById("dl-m-dice-age")?.addEventListener("click", () => openDiceAgeModal(book.id));
    document.getElementById("dl-m-fav")?.addEventListener("click", (e) => {
      toggleSetItem(STATE.favs, LS_KEYS.favs, book.id);
      const on = STATE.favs.has(book.id);
      e.currentTarget.textContent = on ? "❤️ Στα Αγαπημένα" : "🤍 Αγαπημένο";
      syncCountersUI();
      if (STATE.view === "favs") applyFilters();
      else findRenderedCard(book.id)?.querySelector(".is-fav-btn")?.classList.toggle("is-on-fav", on);
    });
    document.getElementById("dl-m-read")?.addEventListener("click", (e) => {
      toggleSetItem(STATE.read, LS_KEYS.read, book.id);
      const on = STATE.read.has(book.id);
      e.currentTarget.textContent = on ? "✅ Διαβασμένο" : "☑️ Το διάβασα";
      syncCountersUI();
      if (STATE.view === "read") applyFilters();
      else {
        const cEl = findRenderedCard(book.id);
        cEl?.classList.toggle("is-read-card", on);
        cEl?.querySelector(".is-read-btn")?.classList.toggle("is-on-read", on);
      }
    });
/* Μικρογραφίες για τα βιβλία της ίδιας σειράς & τα παρόμοια διαθέσιμα (lazy loading) */
    [...seriesPeers, ...simBooks].forEach(sb => {
      if (!sb.img) return;
      const box = root.querySelector(`[data-sim-cov="${sb.id}"]`);
      if (!box) return;
      const im = document.createElement("img");
      im.alt = "";
      im.loading = "lazy";
      im.decoding = "async";
      attachCoverFallback(im, () => { im.remove(); box.textContent = "📖"; });
      if (sb.img.startsWith("fb:")) observeLazyCover(im, sb.img.slice(3), true);
      else im.src = sb.img;
      box.textContent = "";
      box.appendChild(im);
    });

   root.querySelectorAll("[data-sim-bid]").forEach(btn => {
      btn.addEventListener("click", () => {
        const sb = getBook(btn.dataset.simBid);
        if (sb) openBookModal(sb);
      });
    });

  root.querySelectorAll("[data-author-q]").forEach(aBtn => {
      aBtn.addEventListener("click", () => {
        const authorName = aBtn.dataset.authorQ;
        if (!authorName) return;
        closeBookModal();
        STATE.view = "all";
        STATE.onlyAvail = false;
        STATE.ageFlt = "";
        STATE.cat = "all";
        STATE.subTopic = "";
        STATE.query = authorName;
        document.querySelectorAll("#dl-rail-nav [data-view]").forEach(b => b.classList.toggle("is-active", b.dataset.view === "all"));
        syncCatPillsUI();
        document.getElementById("dl-avail-toggle")?.classList.remove("is-on");
        const stAv = document.getElementById("dl-sticky-avail");
        stAv?.classList.remove("is-on-avail");
        stAv?.setAttribute("aria-pressed", "false");
        const sInp = document.getElementById("dl-search-input");
        if (sInp) {
          sInp.value = authorName;
          const clrBtn = sInp.parentElement?.querySelector(".dl-clear-btn");
          if (clrBtn) clrBtn.hidden = false;
        }
     applyFilters();
        scrollCatalogToGridTop();
        showToast(`✍️ Βιβλία του/της: ${authorName}`);
      });
    });

document.getElementById("dl-m-tts")?.addEventListener("click", (ev) => {
      const btn = ev.currentTarget;
      if (btn.dataset.speaking === "1" || (ttsActive && window.speechSynthesis.speaking)) {
        stopTts();
        return;
      }
      ttsRunId++;
      const myRun = ttsRunId;
      clearTtsTimers();
      ttsActive = true;
      try { window.speechSynthesis.cancel(); } catch (e) {}
      btn.dataset.speaking = "1";
      btn.textContent = "⏹️ Διακοπή φωνής";

      const pickElVoice = () => {
        const vs = window.speechSynthesis.getVoices?.() || [];
        return vs.find(v => /^el[-_]/i.test(v.lang)) || vs.find(v => /el|greek|ελλην/i.test(`${v.lang} ${v.name}`)) || null;
      };
    const addPeriod = (s) => (!s ? "" : (/[.!;?;…]/.test(s.slice(-1)) ? s : s + "."));
      const tClean = addPeriod(book.t.trim());
      const aClean = book.a ? addPeriod(book.a.trim()) : "";
      const descTxt = book.desc || "Αυτό το όμορφο βιβλίο σας περιμένει στα ράφια της σχολικής μας βιβλιοθήκης!";
      const fullTxt = (tClean + " " + (aClean ? "Συγγραφέας: " + aClean + " " : "") + descTxt)
        .replace(/\s+/g, " ").trim();

      const safeTxt = fullTxt
        .replace(/(?:^|[^\p{L}\p{N}])(π\.χ|κ\.λπ|κλπ|κ\.ο\.κ|π\.Χ|μ\.Χ|δηλ|σελ|εκδ|τόμ|τομ|κεφ|βλ|αρ|κα|δρ|χλμ)\./giu, (m) => m.slice(0, -1).replace(/\./g, "\x02") + "\x02")
        .replace(/(?:^|[^\p{L}\p{N}])(κ\.\s*[άα])\.(?!\s+[Α-ΩΆ-ΏA-Z«"“])/giu, (m) => m.slice(0, -1).replace(/\./g, "\x02") + "\x02")
        .replace(/(^|[\s(«"“])([Α-ΩΆ-ΏA-Z])\./gu, (_, p1, p2) => p1 + p2 + "\x02")
        .replace(/(\d)\.(\d)/g, (_, d1, d2) => d1 + "\x02" + d2);
      const rawParts = (safeTxt.match(/[^.!;?;·]+[.!;?;·]*/g) || [safeTxt]).map(s => s.replace(/\x02/g, "."));
      const chunks = [];
      rawParts.forEach(p => {
        let s = p.trim();
        while (s.length > 135) {
          let cut = s.lastIndexOf(",", 135);
          if (cut < 50) cut = s.lastIndexOf(" ", 135);
          if (cut < 30) cut = 135;
          chunks.push(s.slice(0, cut + 1).trim());
          s = s.slice(cut + 1).trim();
        }
        if (s) chunks.push(s);
      });

      let everStarted = false;
      const resetUi = (warnNoVoice = false) => {
        if (myRun !== ttsRunId) return;
        clearTtsTimers();
        ttsActive = false;
        btn.dataset.speaking = "";
        if (btn.isConnected) btn.textContent = "🔊 Άκου την υπόθεση";
        if (warnNoVoice && !everStarted) {
          try { window.speechSynthesis.cancel(); } catch (e) {}
          showToast("⚠️ Δεν βρέθηκε ενεργή Ελληνική φωνή ανάγνωσης στη συσκευή.", true);
        }
      };

      let idx = 0;
      const speakNext = () => {
        if (myRun !== ttsRunId || !btn.isConnected) return;
        clearTtsTimers();
        if (idx >= chunks.length) { resetUi(false); return; }
        const textChunk = chunks[idx++];
        const elVoice = pickElVoice();
        const ut = new SpeechSynthesisUtterance(textChunk);
        ttsUtter = ut;
        ut.lang = elVoice?.lang || "el-GR";
        ut.rate = 0.94;
        if (elVoice) ut.voice = elVoice;

        ttsTimer = setTimeout(() => {
          if (myRun === ttsRunId) resetUi(true);
        }, 2400);

        ut.onstart = () => {
          if (myRun !== ttsRunId) return;
          everStarted = true;
          clearTimeout(ttsTimer);
          ttsTimer = setTimeout(() => {
            if (myRun === ttsRunId) speakNext();
          }, Math.max(6000, textChunk.length * 140));
        };
        ut.onend = () => { if (myRun === ttsRunId) speakNext(); };
        ut.onerror = (err) => {
          if (myRun !== ttsRunId) return;
          if (err?.error === "canceled" || err?.error === "interrupted") { resetUi(false); return; }
          resetUi(true);
        };
        try {
          window.speechSynthesis.resume?.();
          window.speechSynthesis.speak(ut);
        } catch (e) {
          resetUi(true);
        }
      };

      const scheduleAfterCancel = () => {
        if (myRun !== ttsRunId) return;
        ttsTimer = setTimeout(speakNext, 65);
      };

      if ((window.speechSynthesis.getVoices?.() || []).length > 0) {
        scheduleAfterCancel();
      } else {
        let started = false;
        const go = () => {
          if (started) return;
          started = true;
          clearTimeout(ttsTimer);
          ttsTimer = 0;
          window.speechSynthesis.removeEventListener?.("voiceschanged", go);
          scheduleAfterCancel();
        };
      ttsVoiceHandler = go;
        window.speechSynthesis.addEventListener?.("voiceschanged", go);
        ttsTimer = setTimeout(go, 320);
      }
    });

 document.getElementById("dl-m-share")?.addEventListener("click", async () => {
      const uShare = stripTrackingParams(new URL(location.href));
      uShare.searchParams.set("book", book.slug);
      const shareUrl = uShare.toString();
      if (navigator.share && window.matchMedia?.("(pointer: coarse)").matches) {
        try {
          await navigator.share({
            title: book.t,
            text: `📚 «${book.t}»${book.code ? ` [Ράφι: ${book.code}]` : ""} — Δανειστική Βιβλιοθήκη 12/Θ Δ.Σ. Περίστασης`,
            url: shareUrl
          });
          return;
        } catch (e) {
          if (e?.name === "AbortError") return;
        }
      }
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast("✅ Ο σύνδεσμος του βιβλίου αντιγράφηκε!");
      } catch (e) {
        showToast(shareUrl);
      }
    });
  const holdNameInp = document.getElementById("dl-hold-name");
    const holdClsSel = document.getElementById("dl-hold-cls");
    const sibBar = document.getElementById("dl-sib-bar");
    const paintSiblingsBar = () => {
      if (!sibBar || !holdNameInp || !holdClsSel) return;
      if (!siblings.length) { sibBar.hidden = true; sibBar.textContent = ""; return; }
      const curN = holdNameInp.value.trim(), curC = holdClsSel.value;
      sibBar.hidden = false;
      sibBar.innerHTML =
        siblings.map((s, idx) => {
          const active = s.cls === curC && sameStudentName(s.student, curN);
          return `<span class="dl-sib-chip${active ? " is-on" : ""}">` +
            `<button type="button" class="dl-sib-pick" data-sib-idx="${idx}">👦 ${esc(s.student)} (${esc(s.cls)})</button>` +
            `<button type="button" class="dl-sib-rm" data-sib-rm="${idx}" title="Αφαίρεση">✕</button>` +
          `</span>`;
        }).join("") +
        `<button type="button" class="dl-sib-chip dl-sib-pick" id="dl-sib-new" style="border-style:dashed;cursor:pointer;">➕ Αδερφάκι / Άλλο παιδί</button>`;
    };
    sibBar?.addEventListener("click", (e) => {
      const rmBtn = e.target.closest("[data-sib-rm]");
      if (rmBtn) {
        siblings = forgetSiblingLocal(Number(rmBtn.dataset.sibRm));
        if (siblings[0]) { holdNameInp.value = siblings[0].student; holdClsSel.value = siblings[0].cls; }
        else holdNameInp.value = "";
        paintSiblingsBar();
        return;
      }
      const pBtn = e.target.closest("[data-sib-idx]");
      if (pBtn) {
        const picked = siblings[Number(pBtn.dataset.sibIdx)];
        if (picked) { holdNameInp.value = picked.student; holdClsSel.value = picked.cls; paintSiblingsBar(); }
        return;
      }
      if (e.target.closest("#dl-sib-new")) {
        holdNameInp.value = "";
        paintSiblingsBar();
        holdNameInp.focus();
      }
    });
    holdNameInp?.addEventListener("input", paintSiblingsBar);
    holdClsSel?.addEventListener("change", paintSiblingsBar);
    paintSiblingsBar();

  document.getElementById("dl-m-hold-trig")?.addEventListener("click", () => {
      const hb = document.getElementById("dl-hold-box");
      if (!hb) return;
      hb.hidden = !hb.hidden;
      if (!hb.hidden) {
        requestAnimationFrame(() => {
          try { hb.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { hb.scrollIntoView(); }
          if (!holdNameInp?.value) holdNameInp?.focus();
        });
      }
    });
    document.getElementById("dl-hold-send")?.addEventListener("click", async (e) => {
      const student = document.getElementById("dl-hold-name").value.trim();
      const cls = document.getElementById("dl-hold-cls").value;
      if (student.length < 2) { showToast("✍️ Γράψτε το μικρό όνομα μαθητή!", true); return; }
      const existingMyHold = getActiveMyHolds().find(h => h.bookId === book.id) || null;
      const upgradingWaitHold = Boolean(existingMyHold && existingMyHold.waitlist && !existingMyHold.readyAtDesk && isBookFreeNow(book));
      if (existingMyHold && !upgradingWaitHold) {
        showToast("🎒 Έχετε ήδη ενεργή κράτηση για αυτό το βιβλίο!", true);
        return;
      }

      const childKey = `${cls}|${norm(student)}`;
      let recent = [];
      try {
        const rawR = JSON.parse(localStorage.getItem(LS_KEYS.holdsRate) || "[]");
        recent = (Array.isArray(rawR) ? rawR : [])
          .map(x => typeof x === "number" ? { ts: x, k: "" } : x)
          .filter(x => x?.ts && (Date.now() - x.ts < 86400000));
      } catch (err) {}
      if (!upgradingWaitHold) {
        const childToday = recent.filter(x => !x.k || (x.k.startsWith(cls + "|") && sameStudentName(x.k.split("|")[1], student))).length;
        if (childToday >= 2) { showToast(`⏳ Ο/Η ${student} έχει ήδη κάνει 2 κρατήσεις σήμερα!`, true); return; }
        if (recent.length >= 6) { showToast("⏳ Έχετε φτάσει το ημερήσιο όριο κρατήσεων της συσκευής!", true); return; }
      }

      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = "Αποστολή...";
      try {
        let sendAsWaitlist = Boolean(isWaitlistMode);
        if (!sendAsWaitlist) {
          const freshLocks = await fetchJson(`${STATE.dbUrl}/holdLocks/${encodeURIComponent(book.id)}.json`, 2600).catch(() => undefined);
          if (freshLocks !== undefined) {
            if (freshLocks) STATE.holdLocks[book.id] = freshLocks;
            else delete STATE.holdLocks[book.id];
            patchHoldLocksInDom();
          }
          if (!isBookFreeNow(book)) {
            if (upgradingWaitHold) {
              showToast("⏳ Ένας άλλος γονιός μόλις το δέσμευσε — παραμένετε στη Λίστα Αναμονής!", true);
              openBookModal(book, lastModalFromDice, true);
              return;
            }
            if (!confirm("⏳ Ένας άλλος γονιός μόλις δέσμευσε το τελευταίο διαθέσιμο αντίτυπο!\n\nΘέλετε να μπείτε στη Λίστα Αναμονής ώστε να το πάρετε μόλις επιστραφεί;")) {
              openBookModal(book, lastModalFromDice, true);
              return;
            }
            sendAsWaitlist = true;
          }
        }
        const r = await fetch(`${STATE.dbUrl}/holds.json`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookId: book.id,
            bookTitle: book.t.slice(0, 180),
            code: String(book.code || "").slice(0, 24),
            student,
            cls,
            ts: { ".sv": "timestamp" },
            waitlist: sendAsWaitlist
          })
        });
        if (!r.ok) throw new Error("HOLD_FAIL");
        const postRes = await r.json().catch(() => null);
        const holdKey = postRes?.name || "";
        if (!sendAsWaitlist) {
          const prevObj = (STATE.holdLocks[book.id] && typeof STATE.holdLocks[book.id] === "object")
            ? { ...STATE.holdLocks[book.id] }
            : (Number(STATE.holdLocks[book.id]) ? { legacy: Number(STATE.holdLocks[book.id]) } : {});
          prevObj[holdKey || ("loc_" + Date.now())] = Date.now();
          STATE.holdLocks[book.id] = prevObj;
          patchHoldLocksInDom();
          if (holdKey) {
            const lCtrl = new AbortController();
            const lTimer = setTimeout(() => lCtrl.abort(), 3500);
            try {
              const lr = await fetch(`${STATE.dbUrl}/holdLocks/${encodeURIComponent(book.id)}/${encodeURIComponent(holdKey)}.json`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ ".sv": "timestamp" }),
                signal: lCtrl.signal
              });
              const srvTs = lr.ok ? await lr.json() : null;
              if (typeof srvTs === "number" && STATE.holdLocks[book.id] && typeof STATE.holdLocks[book.id] === "object") {
                STATE.holdLocks[book.id][holdKey] = srvTs;
              }
            } catch (e) {} finally {
              clearTimeout(lTimer);
            }
          }
        }
        const nowHold = Date.now();
        recent.push({ ts: nowHold, k: childKey });
        try { localStorage.setItem(LS_KEYS.holdsRate, JSON.stringify(recent)); } catch (err) {}
        rememberSiblingLocal(student, cls);
        saveMyHoldLocal({
          holdKey,
          bookId: book.id,
          t: book.t,
          code: book.code || "",
          student,
          cls,
          ts: nowHold,
          exp: sendAsWaitlist ? (nowHold + 14 * 86400000) : calcSchoolHoldExp(nowHold),
          waitlist: sendAsWaitlist
        });
        showToast(sendAsWaitlist ? "⏳ Μπήκατε στη λίστα αναμονής του βιβλίου!" : "🎒 Το βιβλίο δεσμεύτηκε για 48 ώρες στο σχολείο!");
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

let adminIdleDone = false;
  const checkUrlDeepLink = (isFinal = false) => {
    const curU = new URL(location.href);
    const slug = curU.searchParams.get("book");
    if (!slug) {
      if (isFinal && /(?:^|[?&])(?:fbclid|gclid|igshid|utm_)/i.test(curU.search)) {
        try { history.replaceState(history.state, "", getCleanBaseUrl()); } catch (e) {}
      }
      return;
    }
    if (document.getElementById("dl-book-ov")) return;
    if (STATE.books.length) {
      ensureSlugsReady();
      const hit = getBook(slug) || STATE.books.find(b => b.slug === slug);
      if (hit) {
        if (isBookVisible(hit)) {
          try { history.replaceState(null, "", getCleanBaseUrl()); } catch (e) {}
          openBookModal(hit);
          return;
        }
        if (hit.st === "hidden" && !STATE.adminUser && !adminIdleDone) {
          let waitAdm = false;
          try { waitAdm = Boolean(localStorage.getItem(LS_KEYS.admEm) && localStorage.getItem(LS_KEYS.admOff) !== "1"); } catch (e) {}
          if (waitAdm) return;
        }
      }
    }
    if (isFinal) {
      try { history.replaceState(null, "", getCleanBaseUrl()); } catch (e) {}
      showToast("🔍 Το βιβλίο του συνδέσμου δεν βρέθηκε στον κατάλογο.", true);
    }
  };
 const toggleSetItem = (set, lsKey, id) => {
    if (navigator.vibrate) navigator.vibrate(10);
    if (set.has(id)) set.delete(id);
    else set.add(id);
    catalogRev++;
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

let activeWakeLock = null;
  let batchPhotoBusy = false;
  let activePreviewObjUrl = "";
  let activeFormRec = null;
  let activeFormMicBtn = null;
const stopFormMic = () => {
    stopSearchMic();
    if (activeFormRec) {
      const r = activeFormRec;
      activeFormRec = null;
      try { r.abort(); } catch (e) {}
    }
    if (activeFormMicBtn) {
      activeFormMicBtn.textContent = "🎤";
      activeFormMicBtn = null;
    }
  };
  const revokeActivePreviewUrl = () => {
    if (activePreviewObjUrl) {
      URL.revokeObjectURL(activePreviewObjUrl);
      activePreviewObjUrl = "";
    }
  };
  const syncWakeLock = async () => {
    const need = Boolean(STATE.activeScanStream || batchPhotoBusy || (typeof SEW_STATE === "object" && (SEW_STATE.active || SEW_STATE.queue.length > 0)));
    if (need && !document.hidden) {
      if (!activeWakeLock && navigator.wakeLock?.request) {
        try {
          activeWakeLock = await navigator.wakeLock.request("screen");
          activeWakeLock.addEventListener?.("release", () => { activeWakeLock = null; });
        } catch (e) { activeWakeLock = null; }
      }
    } else if (!need && activeWakeLock) {
      try { await activeWakeLock.release(); } catch (e) {}
      activeWakeLock = null;
    }
  };

const stopScanner = () => {
    stopFormMic();
    document.querySelectorAll("#adm-scan-vid, #dl-sew-vid").forEach(v => {
      try { v.pause(); v.srcObject = null; } catch (e) {}
    });
    if (STATE.activeScanStream) {
      STATE.activeScanStream.getTracks().forEach(t => t.stop());
      STATE.activeScanStream = null;
    }
    if (scanAudioCtx && scanAudioCtx.state === "running") {
      setTimeout(() => {
        if (!STATE.activeScanStream && scanAudioCtx?.state === "running") {
          scanAudioCtx.suspend?.().catch(() => {});
        }
      }, 260);
    }
    syncWakeLock();
  };

 let catSaveTimer = 0;
  let catSaveDirty = false;
  const commitCatalogCacheNow = () => {
    if (!catSaveDirty) return;
    catSaveDirty = false;
    clearTimeout(catSaveTimer);
    catSaveTimer = 0;
    try {
      localStorage.setItem(LS_KEYS.catData, JSON.stringify(getRawCatalogMap()));
      localStorage.setItem(LS_KEYS.catTs, String(STATE.meta.ts || 0));
    } catch (e) {}
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { commitCatalogCacheNow(); stopScanner(); stopTts(); }
    else syncWakeLock();
  });
  window.addEventListener("pagehide", () => { commitCatalogCacheNow(); stopScanner(); stopTts(); });

 let adminOpenSeq = 0;
  let publicUiDirty = false;
  let slugSortDirty = false;
const flushPublicUiIfDirty = () => {
    if (!publicUiDirty) return;
    publicUiDirty = false;
    pickFeaturedBook(false);
    syncCountersUI();
    applyFilters(true);
  };
 const closeAdminDrawer = (fromPop = false) => {
    adminOpenSeq++;
    stopScanner();
    revokeActivePreviewUrl();
    if (typeof SEW_STATE === "object" && !SEW_STATE.active && !SEW_STATE.queue.length) {
      SEW_STATE.slotToBookId.clear();
    }
    const root = document.getElementById("dl-admin-root");
    if (root) root.textContent = "";
    popBackGuard("admin", fromPop, false);
    flushPublicUiIfDirty();
  };

  const bumpMetaTs = async (extraMeta = {}) => {
    const ts = Date.now();
    await STATE.fbDb.ref("meta").update({ ts, ...extraMeta });
    STATE.meta = { ...STATE.meta, ts, ...extraMeta };
    try {
      localStorage.setItem(LS_KEYS.metaData, JSON.stringify(STATE.meta));
      if (!catSaveDirty) localStorage.setItem(LS_KEYS.catTs, String(ts));
    } catch (e) {}
  };

  const calcTrueAvail = (bookId, copies) => {
    const c = Math.max(1, parseInt(copies, 10) || 1);
    let outCnt = 0;
    const loansMap = STATE.loans || {};
    for (const lid in loansMap) {
      const l = loansMap[lid];
      if (l && !l.retTs && l.bookId === bookId) outCnt++;
    }
    return Math.max(0, c - outCnt);
  };

  const calcEarliestDue = (bookId, nextAvail) => {
    if (nextAvail > 0) return "";
    const active = Object.values(STATE.loans)
      .filter(x => x && !x.retTs && x.bookId === bookId && x.dueMs)
      .sort((a, b) => a.dueMs - b.dueMs);
    return active[0]?.dueStr || "";
  };

  const calcPackCls = (bookId, nextAvail) => {
    if (nextAvail > 0) return "";
    const activePacks = Object.values(STATE.loans)
      .filter(x => x && !x.retTs && x.bookId === bookId && x.packId && x.cls)
      .sort((a, b) => (a.dueMs || 0) - (b.dueMs || 0));
    return activePacks[0]?.cls || "";
  };

 const markHoldKeyDone = async (holdIdOrArr) => {
    const ids = (Array.isArray(holdIdOrArr) ? holdIdOrArr : [holdIdOrArr]).filter(Boolean);
    if (!ids.length || !STATE.fbDb) return;
    const now = Date.now();
    const curDone = (STATE.holdLocks?._done && typeof STATE.holdLocks._done === "object") ? { ...STATE.holdLocks._done } : {};
    Object.keys(curDone).forEach(k => { if (now - (Number(curDone[k]) || 0) > 16 * 86400000) delete curDone[k]; });
    ids.forEach(id => { curDone[id] = now; });
    STATE.holdLocks._done = curDone;
    await STATE.fbDb.ref("holdLocks/_done").set(curDone).catch(() => {});
  };

  const downloadFileBlob = (content, filename, mime) => {
    const b = new Blob([content], { type: mime });
    const u = URL.createObjectURL(b);
    const a = document.createElement("a");
    a.href = u; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 5000);
  };

  const recordBackupOp = (n = 1) => {
    try {
      const cur = Math.max(0, parseInt(localStorage.getItem(LS_KEYS.bkpOps) || "0", 10) || 0) + n;
      localStorage.setItem(LS_KEYS.bkpOps, String(cur));
    } catch (e) {}
  };
  const markBackupDoneLocal = () => {
    STATE.bkpSnoozed = false;
    try {
      localStorage.setItem(LS_KEYS.bkpTs, String(Date.now()));
      localStorage.setItem(LS_KEYS.bkpOps, "0");
    } catch (e) {}
    document.getElementById("dl-bkp-guard")?.remove();
  };
  const getBackupAlertMsg = () => {
    if (STATE.bkpSnoozed || !STATE.books.length) return "";
    let lastTs = 0, ops = 0;
    try {
      lastTs = Number(localStorage.getItem(LS_KEYS.bkpTs) || 0);
      ops = Math.max(0, parseInt(localStorage.getItem(LS_KEYS.bkpOps) || "0", 10) || 0);
    } catch (e) {}
    if (!lastTs && (STATE.books.length >= 10 || ops >= 10)) {
      return `Δεν έχετε κατεβάσει ακόμα Backup JSON σε αυτή τη συσκευή (${STATE.books.length} βιβλία).`;
    }
    const days = lastTs ? Math.floor((Date.now() - lastTs) / 86400000) : 0;
    if (ops >= 20) return `Έχουν γίνει ${ops} νέες αλλαγές από το τελευταίο Backup JSON.`;
    if (days >= 25 && ops > 0) return `Πέρασαν ${days} ημέρες (${ops} αλλαγές) από το τελευταίο Backup.`;
    return "";
  };
  const exportFullBackupJson = async (btnEl = null) => {
    const origTxt = btnEl ? btnEl.textContent : "";
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = "⏳ Εξαγωγή..."; }
    try {
      const [metaS, catS, covS, loansS, rosterS, holdsS, locksS] = await Promise.all([
        STATE.fbDb.ref("meta").once("value"),
        STATE.fbDb.ref("catalog").once("value"),
        STATE.fbDb.ref("covers").once("value"),
        STATE.fbDb.ref("loans").once("value"),
        STATE.fbDb.ref("roster").once("value"),
        STATE.fbDb.ref("holds").once("value"),
        STATE.fbDb.ref("holdLocks").once("value")
      ]);
      const fullDb = {
        meta: metaS.val() || STATE.meta,
        catalog: catS.val() || {},
        covers: covS.val() || {},
        loans: loansS.val() || {},
        roster: rosterS.val() || {},
        holds: holdsS.val() || {},
        holdLocks: locksS.val() || {}
      };
      const dt = new Date().toISOString().slice(0, 10);
      downloadFileBlob(JSON.stringify(fullDb, null, 2), `daneistiki-full-backup-${dt}.json`, "application/json");
      markBackupDoneLocal();
      showToast("✅ Το πλήρες αντίγραφο ασφαλείας JSON κατέβηκε!");
    } catch (err) {
      showToast("⚠️ Σφάλμα κατά την εξαγωγή Backup.", true);
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = origTxt; }
    }
  };

const getClassBandColor = (cls) => {
    const c = String(cls || "");
    if (/^(?:Α|Β)\d/.test(c)) return "#d97706";
    if (/^(?:Γ|Δ)\d/.test(c)) return "#059669";
    if (/^(?:Ε|Στ)\d/.test(c)) return "#1d4ed8";
    return "#7c3aed";
  };

  const collectBookmarkStudents = (clsFilter = "ALL", nameQuery = "") => {
    const out = [];
    Object.values(STATE.roster || {}).forEach(r => {
      if (!r?.name || !r.cls) return;
      if (clsFilter !== "ALL" && r.cls !== clsFilter) return;
      out.push({ name: r.name.trim(), cls: r.cls });
    });
    Object.values(STATE.loans || {}).forEach(l => {
      if (!l?.student || !l.cls || l.packId || l.archived) return;
      if (clsFilter !== "ALL" && l.cls !== clsFilter) return;
      if (!CLASSES.includes(l.cls)) return;
      if (!out.some(x => x.cls === l.cls && sameStudentName(x.name, l.student, l.cls))) {
        out.push({ name: l.student.trim(), cls: l.cls });
      }
    });
    const qTokens = expandQueryTokens(nameQuery);
    const filtered = !qTokens.length
      ? out
      : out.filter(s => matchesQueryTokens(qTokens, norm(`${s.name} ${s.cls}`)));
    filtered.sort((a, b) => (CLASSES.indexOf(a.cls) - CLASSES.indexOf(b.cls)) || cmpEl(a.name, b.name));
    return filtered;
  };

  const printStudentBookmarksA4 = async (studentsList, offsetPos = 1, btnEl = null) => {
    if (!studentsList?.length) {
      showToast("👥 Δεν βρέθηκαν μαθητές — προσθέστε πρώτα μαθητές στο Μαθητολόγιο!", true);
      return;
    }
    const origTxt = btnEl ? btnEl.textContent : "";
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = "⏳ Προετοιμασία Σελιδοδεικτών..."; }
    try {
    const qrFn = await loadQrFn();
      const offset = Math.max(1, Math.min(12, parseInt(offsetPos, 10) || 1));
      const nowD = new Date();
      const sy0 = nowD.getMonth() >= 7 ? nowD.getFullYear() : nowD.getFullYear() - 1;
      const schYr = `${sy0}–${String(sy0 + 1).slice(-2)}`;
      let sheet = document.getElementById("dl-print-sheet");
      if (!sheet) {
        sheet = document.createElement("div");
        sheet.id = "dl-print-sheet";
        document.body.appendChild(sheet);
      }
      sheet.className = "is-bookmarks-sheet";
      const spacers = Array.from({ length: offset - 1 }, () => `<div class="dl-stu-bmk is-spacer"></div>`).join("");
      sheet.innerHTML = spacers + studentsList.map(s => {
        const col = getClassBandColor(s.cls);
        const safeQrName = s.name.replace(/\|/g, " ").slice(0, 44);
        const qrData = `DLSTU:${s.cls}|${safeQrName}`;
        return `<div class="dl-stu-bmk">` +
          `<div class="dl-bmk-band" style="background:${col};"><span class="dl-bmk-hole"></span></div>` +
          `<div class="dl-bmk-sch">12/Θ Δ.Σ. ΠΕΡΙΣΤΑΣΗΣ</div>` +
          `<div class="dl-bmk-lib">📚 Δανειστική Βιβλιοθήκη</div>` +
          `<div class="dl-bmk-qrwrap">${buildQrMarkup(qrFn, qrData, "dl-bmk-qr")}</div>` +
          `<div class="dl-bmk-cls" style="background:${col};">ΤΜΗΜΑ ${esc(s.cls)}</div>` +
          `<div class="dl-bmk-name">${esc(s.name)}</div>` +
          `<div class="dl-bmk-foot">🔖 Σελιδοδείκτης · ${schYr}</div>` +
        `</div>`;
      }).join("");

      const imgs = Array.from(sheet.querySelectorAll("img"));
      if (imgs.length) {
        await Promise.all(imgs.map(im => im.complete ? Promise.resolve() : new Promise(r => { im.onload = r; im.onerror = r; })));
      } else {
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      }
      if (typeof printAndAutoClean === "function") printAndAutoClean();
      else window.print();
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = origTxt; }
    }
  };

  const openReaderCardModal = (studentName, cls) => {
    if (!studentName) return;
    document.getElementById("dl-reader-ov")?.remove();
   const sLoans = Object.values(STATE.loans || {})
      .filter(l => l && !l.packId && !l.archived && (!cls || l.cls === cls) && sameStudentName(l.student, studentName, cls))
      .sort((a, b) => (b.outTs || 0) - (a.outTs || 0));
    const retLoans = sLoans.filter(l => l.retTs);
    const openLoans = sLoans.filter(l => !l.retTs);
    let totalPages = 0;
    const catCount = {};
  retLoans.forEach(l => {
      const bk = getBook(l.bookId);
      if (bk?.pages > 0) totalPages += bk.pages;
      if (bk?.c && CAT_META[bk.c]) catCount[bk.c] = (catCount[bk.c] || 0) + 1;
    });
    const topCatKey = Object.keys(catCount).sort((a, b) => catCount[b] - catCount[a])[0] || "";
    const topCatLbl = topCatKey ? CAT_META[topCatKey].lbl : "";

    const ov = document.createElement("div");
    ov.id = "dl-reader-ov";
    ov.className = "dl-overlay";
    ov.style.zIndex = "100015";
    ov.innerHTML =
      `<div class="dl-modal-card" role="dialog" aria-modal="true" style="max-width:510px;">` +
        `<button type="button" class="dl-close-x" id="dl-rdr-x" aria-label="Κλείσιμο">&times;</button>` +
        `<h2 style="margin:0 0 6px;font-size:18.5px;font-weight:900;">👦 ${esc(studentName)} ${cls ? `<span class="dl-pill">${esc(cls)}</span>` : ""}</h2>` +
        `<div class="dl-m-badges" style="margin-bottom:11px;">` +
          `<span class="dl-pill ok">✅ ${retLoans.length} διαβασμένα φέτος</span>` +
          (openLoans.length ? `<span class="dl-pill out">🟠 ${openLoans.length} κρατάει τώρα</span>` : "") +
          (totalPages > 0 ? `<span class="dl-pill">📄 ${totalPages} σελίδες</span>` : "") +
          (topCatLbl ? `<span class="dl-pill">🌟 ${esc(topCatLbl)}</span>` : "") +
        `</div>` +
        (!sLoans.length
          ? `<div class="dl-hist-box">Δεν υπάρχουν καταγεγραμμένοι δανεισμοί φέτος για τον/την ${esc(studentName)}.</div>`
          : `<div style="display:flex;flex-direction:column;gap:6px;max-height:52vh;overflow-y:auto;padding-right:2px;">` +
              sLoans.map(l =>
                `<div class="dl-qedit-row" style="padding:8px 10px;">` +
                  `<div style="min-width:0;flex:1;">` +
                    `<div style="font-size:12.5px;font-weight:800;">${esc(l.code ? `[${l.code}] ` : "")}${esc(l.bookTitle)}</div>` +
                    `<div style="font-size:11px;color:var(--text-muted);font-weight:700;margin-top:2px;">📅 Πήρε: ${fmtShortTs(l.outTs)} · ${l.retTs ? `<span style="color:#059669;">Επέστρεψε ${fmtShortTs(l.retTs)}</span>` : `<span style="color:#d97706;">Το έχει τώρα (έως ${esc(l.dueStr || "-")})</span>`}</div>` +
                  `</div>` +
                `</div>`
              ).join("") +
            `</div>` +
            `<div style="display:flex;justify-content:flex-end;margin-top:11px;">` +
              `<button type="button" class="dl-btn primary" id="dl-rdr-copy" style="padding:7px 13px;font-size:12px;">📋 Αντιγραφή Καρτέλας Αναγνώστη</button>` +
            `</div>`) +
      `</div>`;
    document.body.appendChild(ov);

    let closed = false;
    const closeRdr = (fromPop = false) => {
      if (closed) return;
      closed = true;
      ov.remove();
      popBackGuard("reader", fromPop === true, false);
    };
    pushBackGuard("reader", closeRdr);
    ov.addEventListener("click", (e) => {
      if (e.target === ov || e.target.closest("#dl-rdr-x")) closeRdr(false);
    });
    ov.querySelector("#dl-rdr-copy")?.addEventListener("click", async () => {
      const txt = `📚 Καρτέλα Αναγνώστη: ${studentName}${cls ? ` (${cls})` : ""} — ${retLoans.length} διαβασμένα βιβλία φέτος:\n` +
        sLoans.map(l => `• ${l.code ? `[${l.code}] ` : ""}${l.bookTitle} (${l.retTs ? `Επεστράφη ${fmtShortTs(l.retTs)}` : `Το έχει έως ${l.dueStr || "-"}`})`).join("\n");
      try {
        await navigator.clipboard.writeText(txt);
        showToast("📋 Η Καρτέλα Αναγνώστη αντιγράφηκε!");
      } catch (e) {}
    });
  };
const flushLocalCatalogUi = () => {
    getRawCatalogMap();
    catalogRev++;
    catSaveDirty = true;
    clearTimeout(catSaveTimer);
    catSaveTimer = setTimeout(() => {
      catSaveTimer = 0;
      scheduleIdle(commitCatalogCacheNow);
    }, 1500);
  if (slugSortDirty) {
      slugSortDirty = false;
      slugsReady = false;
      STATE.books.sort((a, b) => (b.added - a.added) || cmpEl(a.t, b.t));
    }
    syncCountersUI();
    if (document.getElementById("dl-adm-ov")) {
      publicUiDirty = true;
      return;
    }
  publicUiDirty = false;
    pickFeaturedBook(false);
    applyFilters(true);
  };

  const syncLocalCatalogItem = (bookId, rawObj, deferUi = false) => {
    const map = getRawCatalogMap();
    searchIdxReady = false;
    catalogRev++;
    if (rawObj === null) {
      delete map[bookId];
      STATE.bookMap.delete(bookId);
      STATE.books = STATE.books.filter(b => b.id !== bookId);
      slugSortDirty = true;
    } else {
   const prev = getBook(bookId);
      map[bookId] = rawObj;
      const prep = prepareBook(bookId, rawObj);
      if (prev && prev.t === prep.t && prev.kw === prep.kw && prev.desc === prep.desc) {
        prep._sea = prev._sea;
        if (prev.a === prep.a && prev.c === prep.c) prep._sub = prev._sub;
      }
      if (!prev || prev.t !== prep.t || prev.code !== prep.code || prev.added !== prep.added) {
        slugSortDirty = true;
        slugsReady = false;
      } else if (prev.slug) {
        prep._bslug = prev._bslug;
        prep.slug = prev.slug;
      }
      STATE.bookMap.set(bookId, prep);
      const idx = prev ? STATE.books.indexOf(prev) : -1;
      if (idx !== -1) STATE.books[idx] = prep;
      else { STATE.books.unshift(prep); slugSortDirty = true; }
    }
    if (!deferUi) flushLocalCatalogUi();
  };

  const syncLocalCatalogPatch = (bookId, patch) => {
    const ex = getBook(bookId);
    if (!ex) return;
    const map = getRawCatalogMap();
    const base = map[bookId] || {
      t: ex.t, a: ex.a, age: ex.age, c: ex.c, ...(ex.fmt ? { fmt: ex.fmt } : {}),
  ...(ex.st ? { st: ex.st } : {}), ...(ex.note ? { note: ex.note } : {}),
      ...(ex.kw ? { kw: ex.kw } : {}), ...(ex.donor ? { donor: ex.donor } : {}),
    ...(ex.prn ? { prn: ex.prn } : {}), ...(ex.rc ? { rc: ex.rc } : {}),
      ...(ex.pcls ? { pcls: ex.pcls } : {}),
      code: ex.code, copies: ex.copies, avail: ex.avail,
      due: ex.due, pub: ex.pub, pages: ex.pages || 0, isbn: ex.isbn, img: ex.img,
      ...(ex.rawWideKnown ? { wide: ex.wide ? 1 : 0 } : {}),
      ebook: ex.ebook, desc: ex.desc, added: ex.added
    };
    syncLocalCatalogItem(bookId, { ...base, ...patch });
  };

const reservedCodeKeys = new Set();
  const isCodeReserved = (c) => {
    const nk = normCodeKey(c);
    return Boolean(nk && reservedCodeKeys.has(nk));
  };
  const suggestNextCode = (catKey) => {
    const pref = CAT_META[catKey]?.prefix || "Β";
    let maxN = 0;
    const re = new RegExp("^" + pref + "-(\\d+)$", "i");
    STATE.books.forEach(b => {
      const m = re.exec(b.code);
      if (m) maxN = Math.max(maxN, parseInt(m[1], 10));
    });
    reservedCodeKeys.forEach(rk => {
      const m = new RegExp("^" + norm(pref) + "(\\d+)$", "i").exec(rk);
      if (m) maxN = Math.max(maxN, parseInt(m[1], 10));
    });
    let next = maxN + 1;
    let cand = pref + "-" + String(next).padStart(3, "0");
    while (findCodeConflict(cand) || isCodeReserved(cand)) {
      next++;
      cand = pref + "-" + String(next).padStart(3, "0");
    }
    return cand;
  };

const PREF_OWNER_MAP = new Map(Object.entries(CAT_META).map(([k, v]) => [norm(v.prefix), [k, v]]));
  const normCodeKey = (c) => norm(c).replace(/[-\s./_]+/g, "").replace(/^([^\d]+?)0+(\d+)$/, "$1$2");
  const formatShelfCodeInput = (raw) => {
    const s = String(raw || "").trim();
    const m = /^([Α-Ωα-ωΆ-Ώά-ώA-Za-z]{1,4})\s*[-./_\s]?\s*(\d{1,4})$/u.exec(s);
    if (!m) return s;
    const rawP = norm(m[1]);
    const owner = PREF_OWNER_MAP.get(rawP) || (/^[a-z]+$/.test(rawP) ? toGreeklishAlts(rawP).map(a => PREF_OWNER_MAP.get(a)).find(Boolean) : null);
    const pref = owner ? owner[1].prefix : m[1].normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
    return `${pref}-${String(parseInt(m[2], 10)).padStart(3, "0")}`;
  };
  const incrementBookCopy = async (dup, extraPatch = {}) => {
    const nextCopies = (dup.copies || 1) + 1;
    const nextAvail = calcTrueAvail(dup.id, nextCopies);
    const nextDue = calcEarliestDue(dup.id, nextAvail);
    const nextPcls = calcPackCls(dup.id, nextAvail);
    await STATE.fbDb.ref(`catalog/${dup.id}`).update({
      copies: nextCopies, avail: nextAvail, due: nextDue, pcls: nextPcls || null, ...extraPatch
    });
    recordBackupOp(1);
    await bumpMetaTs();
    syncLocalCatalogPatch(dup.id, {
      copies: nextCopies, avail: nextAvail, due: nextDue, pcls: nextPcls, ...extraPatch
    });
    return nextCopies;
  };
  const getBookCodeKey = (b) => b._ck !== undefined ? b._ck : (b._ck = b.code ? normCodeKey(b.code) : "");

  let codeAuditRev = -1;
  let badCodeIdSet = new Set();
  let codeFreqMap = new Map();
  const ensureCodeAudit = () => {
    if (codeAuditRev === catalogRev) return;
    codeAuditRev = catalogRev;
    codeFreqMap = new Map();
    badCodeIdSet = new Set();
    for (let i = 0; i < STATE.books.length; i++) {
      const ck = getBookCodeKey(STATE.books[i]);
      if (ck) codeFreqMap.set(ck, (codeFreqMap.get(ck) || 0) + 1);
    }
    for (let i = 0; i < STATE.books.length; i++) {
      const b = STATE.books[i];
      const ck = getBookCodeKey(b);
      if (!ck) continue;
      if ((codeFreqMap.get(ck) || 0) > 1) { badCodeIdSet.add(b.id); continue; }
      const m = /^([^\d\s-]+)\s*-\s*\d+/u.exec(b.code);
      if (m) {
        const owner = PREF_OWNER_MAP.get(norm(m[1]));
        if (owner && owner[0] !== b.age && owner[0] !== b.c) badCodeIdSet.add(b.id);
      }
    }
  };

  const findCodeConflict = (codeStr, ignoreId = "") => {
    const nk = normCodeKey(codeStr);
    if (!nk) return null;
    ensureCodeAudit();
    if (!ignoreId && !codeFreqMap.has(nk)) return null;
    return STATE.books.find(b => b.id !== ignoreId && getBookCodeKey(b) === nk) || null;
  };
  const detectCodeMismatch = (codeStr, ageKey, catKey) => {
    const m = /^([^\d\s-]+)\s*-\s*\d+/u.exec(String(codeStr || "").trim());
    if (!m) return null;
    const owner = PREF_OWNER_MAP.get(norm(m[1]));
    if (!owner) return null;
    const [ownerKey, ownerMeta] = owner;
    if (ownerKey === ageKey || ownerKey === catKey) return null;
    const targetKey = (ageKey && ageKey !== "all") ? ageKey : catKey;
    return { ownerKey, ownerLbl: ownerMeta.lbl, targetKey, suggested: suggestNextCode(targetKey) };
  };
const hasBookCodeIssue = (b) => {
    if (!b?.code) return false;
    ensureCodeAudit();
    return badCodeIdSet.has(b.id);
  };

  const POLLUTED_DESC_RE = /\b(?:metabook|bookpoint|politeianet|protoporia|captainbook|skroutz|bestprice)(?:\.gr)?\b|μεταχειρισμέν[οαηω]|αγόρασ[εέ]\s+το|καλάθι\s+αγορών|δωρεάν\s+μεταφορικά|κατάσταση\s+αντιτύπου/iu;
  const isPollutedDesc = (s) => Boolean(s && POLLUTED_DESC_RE.test(s));
  const needsBookDesc = (b) => Boolean(b && (!b.desc || isPollutedDesc(b.desc)));
  const aiDescSkippedIds = new Set();

  const notifyAiWarn = (aiWarn) => {
    if (aiWarn === "NO_KEY") {
      showToast("⚠️ Βάλτε το GEMINI_API_KEY στο Cloudflare για AI λειτουργίες.", true);
      return true;
    }
    if (aiWarn === "RATE_LIMIT") {
      showToast("⏳ Έφτασε το όριο κλήσεων/tokens του AI — περιμένετε ~1 λεπτό και δοκιμάστε ξανά!", true);
      return true;
    }
    return false;
  };

 const requestAiSummariesFromTitle = async (booksArr) => {
    const idToken = STATE.adminUser ? await STATE.adminUser.getIdToken() : "";
    if (!idToken || !booksArr?.length) return { items: [], aiWarn: "" };
    const fd = new FormData();
    fd.append("target", "ai_summaries");
    fd.append("idToken", idToken);
    fd.append("items", JSON.stringify(booksArr.slice(0, 5).map(b => ({
      id: b.id,
      t: b.t,
      a: b.a || "",
      pub: b.pub || "",
      age: CAT_META[b.age]?.lbl || "",
      cat: CAT_META[b.c]?.lbl || "",
      fmt: b.fmt ? (FMT_META[b.fmt]?.lbl || "") : "",
      kw: b.kw || "",
      pages: b.pages || 0
    }))));
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 26000);
    try {
      const res = await fetch(CLOUD_WORKER, { method: "POST", body: fd, signal: ctrl.signal });
      const j = await res.json().catch(() => null);
      return { items: Array.isArray(j?.items) ? j.items : [], aiWarn: j?.ai_warn || "" };
    } finally {
      clearTimeout(timer);
    }
  };

 /* --- ΜΕΤΑΤΡΟΠΕΑΣ ISBN-13 ⇄ ISBN-10 & ΕΞΑΓΩΓΗ ΑΠΟ BARCODE / QR --- */
  const isbn13To10 = (i13) => {
    if (!/^978\d{10}$/.test(i13)) return "";
    const core = i13.slice(3, 12);
    let sum = 0;
    for (let i = 0; i < 9; i++) sum += (10 - i) * Number(core[i]);
    const rem = (11 - (sum % 11)) % 11;
    return core + (rem === 10 ? "X" : String(rem));
  };
  const isbn10To13 = (i10) => {
    if (!/^\d{9}[\dX]$/.test(i10)) return "";
    const core = "978" + i10.slice(0, 9);
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += Number(core[i]) * (i % 2 === 0 ? 1 : 3);
    return core + String((10 - (sum % 10)) % 10);
  };
const extractIsbnVariants = (raw) => {
    const str = String(raw || "").trim();
    if (!/^https?:\/\/|^www\./i.test(str)) {
      let d = str.replace(/[^0-9Xx]/g, "").toUpperCase();
      if (d.length > 13 && /^(978|979|977|520)\d{10}/.test(d)) d = d.slice(0, 13);
      if (/^(978|979)\d{10}$/.test(d)) {
        const i10 = isbn13To10(d);
        return { primary: d, list: i10 ? [d, i10] : [d] };
      }
      if (/^\d{12,13}$/.test(d)) {
        return { primary: d, list: [d] };
      }
      if (/^\d{9}[\dX]$/.test(d)) {
        const i13 = isbn10To13(d);
        return { primary: i13 || d, list: i13 ? [i13, d] : [d] };
      }
    }
    const emb = /(97[789][-\s]?\d[-\s\d]{9,15}\d|520[-\s]?\d[-\s\d]{9,13}\d)/.exec(str);
    if (emb) {
      const clean = emb[1].replace(/[^0-9]/g, "").slice(0, 13);
      if (clean.length === 13) {
        const i10 = isbn13To10(clean);
        return { primary: clean, list: i10 ? [clean, i10] : [clean] };
      }
    }
    return { primary: "", list: [] };
  };

 const hasGreekChars = (s) => /[Α-Ωα-ωΆ-Ώά-ώ]/.test(String(s || ""));
  const isAllCapsGr = (s) => hasGreekChars(s) && s === s.toUpperCase() && s !== s.toLowerCase();
  const preferGreekText = (cur, next) => {
    const a = String(cur || "").trim();
    const b = String(next || "").trim();
    if (!b) return a;
    if (!a) return b;
    if (hasGreekChars(b) && !hasGreekChars(a)) return b;
    if (hasGreekChars(a) && !hasGreekChars(b)) return a;
    if (isAllCapsGr(a) && hasGreekChars(b) && !isAllCapsGr(b)) return b;
    return a;
  };

const cleanRecEntities = (r) => r ? ({
    ...r,
    t: decEnt(r.t || "").trim(),
    a: decEnt(r.a || "").trim(),
    pub: decEnt(r.pub || "").trim(),
    desc: decEnt(r.desc || "").trim(),
    ...(r.kw !== undefined ? { kw: decEnt(r.kw || "").trim() } : {})
  }) : null;

const mergeBookMeta = (...recs) => {
    const out = { t: "", a: "", pub: "", pages: 0, desc: "", isbn: "", img: "", kw: "", src: [] };
    for (let i = 0; i < recs.length; i++) {
      const r = cleanRecEntities(recs[i]);
      if (!r) continue;
      const prevT = out.t, prevA = out.a, prevImg = out.img;
      if (r.t) out.t = preferGreekText(out.t, r.t);
      if (r.a) out.a = preferGreekText(out.a, r.a);
      if (r.pub) out.pub = preferGreekText(out.pub, r.pub);
      if (!out.pages && r.pages > 0) out.pages = r.pages;
      if (r.desc) {
        if (!out.desc || (hasGreekChars(r.desc) && !hasGreekChars(out.desc)) || (hasGreekChars(r.desc) === hasGreekChars(out.desc) && r.desc.length > out.desc.length)) {
          out.desc = r.desc;
        }
      }
      if (!out.isbn && r.isbn) out.isbn = r.isbn;
      if (!out.img && r.img) out.img = r.img.replace(/^http:\/\//i, "https://");
      if (!out.kw && r.kw) out.kw = r.kw;
      if ((out.t !== prevT || out.a !== prevA || out.img !== prevImg) && r._src && !out.src.includes(r._src)) {
        out.src.push(r._src);
      }
    }
    return out.t ? out : null;
  };

  /* --- ΕΠΙΠΕΔΟ 1–8: ΠΟΛΛΑΠΛΕΣ ΒΑΣΕΙΣ ΔΕΔΟΜΕΝΩΝ ΒΙΒΛΙΩΝ --- */
  const lookupGoogleBooks = async (query, srcName = "Google Books") => {
    const r = await fetchJson(`https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(query)}&maxResults=6`, 5500);
    return (r?.items || []).map(it => {
      const v = it.volumeInfo || {};
      let img = v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail || "";
      if (img) img = img.replace(/^http:\/\//i, "https://").replace(/&edge=curl/gi, "").replace(/zoom=1/i, "zoom=2");
      const isbn13 = (v.industryIdentifiers || []).find(x => x.type === "ISBN_13")?.identifier
        || (v.industryIdentifiers || [])[0]?.identifier || "";
      return {
        t: v.title ? (v.subtitle ? `${v.title}: ${v.subtitle}` : v.title) : "",
        a: (v.authors || []).join(", "),
        pub: v.publisher || "",
        pages: v.pageCount || 0,
        desc: (v.description || "").slice(0, 650),
        isbn: isbn13,
        img,
        _src: srcName
      };
    }).filter(x => x.t);
  };

  const probeOpenLibCover = (isbn) => new Promise((resolve) => {
    const url = `https://covers.openlibrary.org/b/isbn/${encodeURIComponent(isbn)}-L.jpg?default=false`;
    const im = new Image();
    const t = setTimeout(() => { im.src = ""; resolve(""); }, 3200);
    im.onload = () => { clearTimeout(t); resolve(im.naturalWidth > 20 ? url : ""); };
    im.onerror = () => { clearTimeout(t); resolve(""); };
    im.src = url;
  });

  const lookupOpenLibrary = async (isbns) => {
    const keys = isbns.map(x => `ISBN:${x}`).join(",");
    try {
      const ol = await fetchJson(`https://openlibrary.org/api/books?bibkeys=${encodeURIComponent(keys)}&format=json&jscmd=data`, 4800);
      for (const k of Object.keys(ol || {})) {
        const it = ol[k];
        if (it?.title) {
          return {
            t: it.title,
            a: (it.authors || []).map(x => x.name).join(", "),
            pub: (it.publishers || [])[0]?.name || "",
            pages: it.number_of_pages || 0,
            desc: typeof it.notes === "string" ? it.notes.slice(0, 500) : "",
            isbn: isbns[0],
            img: it.cover?.large || it.cover?.medium || "",
            _src: "OpenLibrary"
          };
        }
      }
    } catch (e) {}
    try {
      const sr = await fetchJson(`https://openlibrary.org/search.json?isbn=${encodeURIComponent(isbns[0])}&limit=1`, 4800);
      const doc = sr?.docs?.[0];
      if (doc?.title) {
        return {
          t: doc.title,
          a: (doc.author_name || []).join(", "),
          pub: (doc.publisher || [])[0] || "",
          pages: doc.number_of_pages_median || 0,
          desc: "",
          isbn: isbns[0],
          img: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : "",
          _src: "OpenLibrary"
        };
      }
    } catch (e) {}
    return null;
  };

  const lookupWikidata = async (i13, i10) => {
    const sparql = `SELECT ?itemLabel ?authorLabel ?pubLabel ?pages WHERE {
      { ?item wdt:P212 ?v . FILTER(REPLACE(?v,"-","") = "${i13}") }
      ${i10 ? `UNION { ?item wdt:P957 ?v2 . FILTER(REPLACE(?v2,"-","") = "${i10}") }` : ""}
      OPTIONAL { ?item wdt:P50 ?author . }
      OPTIONAL { ?item wdt:P123 ?pub . }
      OPTIONAL { ?item wdt:P1104 ?pages . }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "el,en". }
    } LIMIT 1`;
    try {
      const r = await fetchJson(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`, 4500);
      const b = r?.results?.bindings?.[0];
      if (b?.itemLabel?.value && !/^Q\d+$/.test(b.itemLabel.value)) {
        return {
          t: b.itemLabel.value,
          a: b.authorLabel?.value && !/^Q\d+$/.test(b.authorLabel.value) ? b.authorLabel.value : "",
          pub: b.pubLabel?.value && !/^Q\d+$/.test(b.pubLabel.value) ? b.pubLabel.value : "",
          pages: parseInt(b.pages?.value || "0", 10) || 0,
          desc: "",
          isbn: i13,
          img: "",
          _src: "Wikidata"
        };
      }
    } catch (e) {}
    return null;
  };

 const lookupAppleAndCrossref = async (isbn) => {
    const [ap, cr, ia] = await Promise.all([
      fetchJson(`https://itunes.apple.com/lookup?isbn=${encodeURIComponent(isbn)}&country=GR`, 4200).catch(() => null),
      fetchJson(`https://api.crossref.org/works?filter=isbn:${encodeURIComponent(isbn)}&rows=1`, 4200).catch(() => null),
      fetchJson(`https://archive.org/advancedsearch.php?q=${encodeURIComponent(`isbn:${isbn}`)}&fl[]=identifier,title,creator,publisher,description&rows=1&output=json`, 4500).catch(() => null)
    ]);
    let recA = null, recC = null, recIa = null;
    const aIt = ap?.results?.[0];
    if (aIt?.trackName) {
      recA = {
        t: aIt.trackName,
        a: aIt.artistName || "",
        pub: "",
        pages: 0,
        desc: String(aIt.description || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 600),
        isbn,
        img: (aIt.artworkUrl100 || "").replace(/100x100bb/i, "600x600bb"),
        _src: "Apple Books"
      };
    }
    const cIt = cr?.message?.items?.[0];
    if (cIt?.title?.[0]) {
      recC = {
        t: cIt.title[0],
        a: (cIt.author || []).map(x => [x.given, x.family].filter(Boolean).join(" ")).join(", "),
        pub: cIt.publisher || "",
        pages: 0,
        desc: "",
        isbn,
        img: "",
        _src: "Crossref"
      };
    }
    const iaDoc = ia?.response?.docs?.[0];
    if (iaDoc?.title) {
      recIa = {
        t: Array.isArray(iaDoc.title) ? iaDoc.title[0] : iaDoc.title,
        a: Array.isArray(iaDoc.creator) ? iaDoc.creator.join(", ") : (iaDoc.creator || ""),
        pub: Array.isArray(iaDoc.publisher) ? iaDoc.publisher[0] : (iaDoc.publisher || ""),
        pages: 0,
        desc: String(Array.isArray(iaDoc.description) ? iaDoc.description[0] : (iaDoc.description || "")).replace(/<[^>]+>/g, " ").slice(0, 600),
        isbn,
        img: iaDoc.identifier ? `https://archive.org/services/img/${encodeURIComponent(iaDoc.identifier)}` : "",
        _src: "Internet Archive"
      };
    }
    return mergeBookMeta(recA, recIa, recC);
  };

const lookupGreekWorker = async (params) => {
    const qs = new URLSearchParams({ ...params, v: "6" }).toString();
    try {
      const r = await fetchJson(`${CLOUD_WORKER}/?${qs}`, 11500);
      const item = r?.item?.t ? cleanRecEntities({ ...r.item, _src: "Ελληνικοί Κατάλογοι" }) : null;
      const items = Array.isArray(r?.items)
        ? r.items.filter(x => x?.t).map(x => cleanRecEntities({ ...x, _src: "Ελληνικοί Κατάλογοι" }))
        : (item ? [item] : []);
      return { item, items, resolvedUrl: r?.resolvedUrl || "" };
    } catch (e) {
      return { item: null, items: [], resolvedUrl: "" };
    }
  };

  const smartResolveBook = async (rawInput, onProgress) => {
    let val = String(rawInput || "").trim();
    if (!val) return { single: null, list: [] };
    if (/^www\.[a-z0-9.-]+\.[a-z]{2,}\//i.test(val)) val = "https://" + val;

    if (/^https?:\/\//i.test(val)) {
      const { primary, list } = extractIsbnVariants(val);
      onProgress?.("🌐 Ανάγνωση σελίδας βιβλίου από QR Code...");
      const [wUrlRes, directIsbnRes] = await Promise.all([
        lookupGreekWorker({ url: val }),
        primary ? smartResolveIsbn(primary, list, onProgress) : Promise.resolve(null)
      ]);
      let merged = mergeBookMeta(wUrlRes.item, directIsbnRes);

      /* Αν το QR ήταν σύντομο link (π.χ. qrco.de / bit.ly) και βρέθηκε ISBN μέσα στη σελίδα, εμπλουτίζουμε από όλες τις βάσεις! */
      const foundIsbnVar = !primary ? extractIsbnVariants(wUrlRes.item?.isbn || wUrlRes.resolvedUrl || "") : { primary: "", list: [] };
      if (foundIsbnVar.primary && (!merged?.img || !merged?.a || !merged?.desc)) {
        const extraIsbn = await smartResolveIsbn(foundIsbnVar.primary, foundIsbnVar.list, onProgress);
        merged = mergeBookMeta(merged, extraIsbn);
      } else if (merged?.t && !merged.img) {
        const byTitle = await lookupGreekWorker({ q: `${merged.t} ${merged.a || ""}`.trim() });
        merged = mergeBookMeta(merged, byTitle.item);
      }
      return { single: merged, list: [] };
    }

    const { primary, list } = extractIsbnVariants(val);
    if (primary) {
      const single = await smartResolveIsbn(primary, list, onProgress);
      return { single, list: [] };
    }

    onProgress?.("🇬🇷 Αναζήτηση σε Ελληνικούς Καταλόγους & Google Books...");
    const [wRes, gList] = await Promise.all([
      lookupGreekWorker({ q: val }),
      lookupGoogleBooks(val).then(arr => arr.map(cleanRecEntities)).catch(() => [])
    ]);
    const combined = [...wRes.items, ...gList];
    combined.sort((a, b) => Number(hasGreekChars(b.t)) - Number(hasGreekChars(a.t)));
    return { single: combined.length === 1 ? combined[0] : null, list: combined };
  };

  const smartResolveIsbn = async (primaryIsbn, variants, onProgress) => {
    const isGreekIsbn = /^978(960|618)/.test(primaryIsbn) || /^(960|618)/.test(primaryIsbn);
    onProgress?.(isGreekIsbn
      ? "🇬🇷 Σάρωση σε Εθνική Βιβλιοθήκη, Metabook, BookPoint, Βιβλιονέτ & Πολιτεία..."
      : "🔎 Σάρωση σε διεθνείς & ελληνικές βάσεις βιβλίων...");

    const [grRes, gStrict, gQuotes, olRec, wdRec] = await Promise.all([
      lookupGreekWorker({ isbn: primaryIsbn }),
      Promise.all(variants.map(v => lookupGoogleBooks(`isbn:${v}`, "Google Books").catch(() => []))).then(a => a.flat()[0] || null),
      lookupGoogleBooks(`"${primaryIsbn}"`, "Google Books").then(a => a[0] || null).catch(() => null),
      lookupOpenLibrary(variants),
      isGreekIsbn ? lookupWikidata(primaryIsbn, variants[1] || "") : Promise.resolve(null)
    ]);

    let merged = isGreekIsbn
      ? mergeBookMeta(grRes.item, wdRec, gStrict, gQuotes, olRec)
      : mergeBookMeta(gStrict, gQuotes, olRec, grRes.item);

    if (!merged?.t || !merged?.img) {
      const [acRec, olCover] = await Promise.all([
        lookupAppleAndCrossref(primaryIsbn),
        (!merged?.img) ? probeOpenLibCover(primaryIsbn) : Promise.resolve("")
      ]);
      merged = mergeBookMeta(merged, acRec, olCover ? { img: olCover, _src: "OpenLibrary Cover" } : null);
    }

    return merged ? { ...merged, isbn: primaryIsbn } : null;
  };

  /* --- UNIVERSAL ΣΑΡΩΤΗΣ QR CODE & BARCODE (ANDROID + IPHONE/SAFARI + ΦΑΚΟΣ + ΑΠΟ ΦΩΤΟ) --- */
  const SCAN_FORMATS = ["qr_code", "ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39"];
  let detectorCtorPromise = null;

  const getUniversalBarcodeDetector = async () => {
    if ("BarcodeDetector" in window) {
      try {
        const sup = await window.BarcodeDetector.getSupportedFormats();
        if (sup.includes("ean_13") && sup.includes("qr_code")) return window.BarcodeDetector;
      } catch (e) {}
    }
    if (!detectorCtorPromise) {
      detectorCtorPromise = loadScript("https://cdn.jsdelivr.net/npm/barcode-detector@2.2.3/dist/umd/pure.min.js")
        .catch(() => loadScript("https://fastly.jsdelivr.net/npm/barcode-detector@2.2.3/dist/umd/pure.min.js"))
        .then(() => window.BarcodeDetectorPolyfill?.BarcodeDetector || window.BarcodeDetectorPolyfill || window.BarcodeDetector);
    }
    return detectorCtorPromise;
  };

const resolveLocalSpineScan = (rawVal) => {
    const s = fixQrUtf8(rawVal).trim();
    if (!s) return null;
    ensureSlugsReady();
    if (s.startsWith("DL:")) {
      const key = s.slice(3).trim();
      const ck = normCodeKey(key);
      return getBook(key) || STATE.books.find(b => b.code === key || (ck && normCodeKey(b.code) === ck) || b.slug === key) || null;
    }
    try {
      const u = new URL(s);
      const slug = u.searchParams.get("book");
      if (slug) return getBook(slug) || STATE.books.find(b => b.slug === slug) || null;
    } catch (e) {}
    const { primary, list } = extractIsbnVariants(s);
    if (primary) {
      return STATE.books.find(b => {
        const bClean = (b.isbn || "").replace(/[^0-9Xx]/g, "").toUpperCase();
        return bClean && list.includes(bClean);
      }) || null;
    }
    return null;
  };

  const resolveLocalSlipScan = (rawVal) => {
    const s = fixQrUtf8(rawVal).trim();
    if (!s.startsWith("DLSLIP:")) return null;
    const rawKeys = s.slice(7).split(",").map(x => x.trim()).filter(Boolean);
    if (!rawKeys.length) return [];
    const out = [];
    rawKeys.forEach(rk => {
      const nk = norm(rk);
      const ck = normCodeKey(rk);
      const hit = STATE.books.find(b => b.id === rk || norm(b.id) === nk || norm(b.code) === nk || (ck && normCodeKey(b.code) === ck));
      if (hit && !out.some(x => x.id === hit.id)) out.push(hit);
    });
    return out;
  };

const resolveLocalStudentScan = (rawVal) => {
    const s = fixQrUtf8(rawVal).trim();
    if (!s.startsWith("DLSTU:")) return null;
    const payload = s.slice(6);
    const sep = payload.indexOf("|");
    if (sep <= 0) return null;
    const cls = payload.slice(0, sep).trim();
    const rawName = payload.slice(sep + 1).trim();
    if (!rawName || !CLASSES.includes(cls)) return null;
    return { cls, student: resolveCanonicalRosterStudent(cls, rawName) };
  };

  const scoreScannedCode = (val) => {
    if (!val) return -1;
    if (val.startsWith("DL:") || val.startsWith("DLSLIP:") || val.startsWith("DLSTU:")) return 100;
    if (resolveLocalSpineScan(val)) return 90;
    if (extractIsbnVariants(val).primary) return 80;
    return 10;
  };
  const pickBestScannedCode = (hits) => {
    if (!hits?.length) return "";
    let best = "", bestSc = -1;
    for (let i = 0; i < hits.length; i++) {
      const v = String(hits[i]?.rawValue || "").trim();
      if (!v) continue;
      const sc = scoreScannedCode(v);
      if (sc > bestSc) { bestSc = sc; best = v; }
    }
    return best;
  };

  let scannerStarting = false;
  const toggleSmartScanner = async (slotEl, onDetected, opts = {}) => {
    const continuous = Boolean(opts.continuous);
    const reqFormats = Array.isArray(opts.formats) && opts.formats.length ? opts.formats : SCAN_FORMATS;
    if (!slotEl || scannerStarting) return;
    if (STATE.activeScanStream) {
      stopScanner();
      slotEl.textContent = "";
      return;
    }

    scannerStarting = true;
    slotEl.innerHTML = `<div class="dl-lookup-status">⏳ Προετοιμασία σαρωτή QR &amp; Barcode...</div>`;
    let DetectorClass = null;
    try {
      DetectorClass = await getUniversalBarcodeDetector();
    } catch (e) {}

    if (!DetectorClass) {
      scannerStarting = false;
      slotEl.textContent = "";
      showToast("⚠️ Αδυναμία φόρτωσης σαρωτή.", true);
      return;
    }

    let activeFormats = reqFormats;
    if (typeof DetectorClass.getSupportedFormats === "function") {
      try {
        const sup = await DetectorClass.getSupportedFormats();
        const flt = reqFormats.filter(f => sup.includes(f));
        if (flt.length) activeFormats = flt;
      } catch (e) {}
    }
  const det = new DetectorClass({ formats: activeFormats });
    const isNativeGpuDet = Boolean("BarcodeDetector" in window && DetectorClass === window.BarcodeDetector);
    scannerStarting = false;

    const decodePhotoFile = async (file) => {
      if (!file) return;
      showToast("⏳ Ανάγνωση κωδικού από φωτογραφία...");
      let bmp = null, cv = null, c2 = null;
      try {
        bmp = await decodeImageSource(file, 1600, false);
        const sc = Math.min(1, 1600 / Math.max(1, bmp.width, bmp.height));
        cv = document.createElement("canvas");
        cv.width = Math.max(1, Math.round(bmp.width * sc));
        cv.height = Math.max(1, Math.round(bmp.height * sc));
        const ctx = cv.getContext("2d", isNativeGpuDet ? undefined : { willReadFrequently: true });
        ctx.drawImage(bmp, 0, 0, cv.width, cv.height);
        let bestVal = pickBestScannedCode(await det.detect(cv));
        if (!bestVal || scoreScannedCode(bestVal) < 80) {
          const cw = Math.round(cv.width * 0.6), ch = Math.round(cv.height * 0.6);
          c2 = document.createElement("canvas");
          c2.width = cw; c2.height = ch;
          c2.getContext("2d").drawImage(cv, Math.round((cv.width - cw) / 2), Math.round((cv.height - ch) / 2), cw, ch, 0, 0, cw, ch);
          const roiVal = pickBestScannedCode(await det.detect(c2));
          if (scoreScannedCode(roiVal) > scoreScannedCode(bestVal)) bestVal = roiVal;
        }
       if (bestVal) {
          if (navigator.vibrate) navigator.vibrate(35);
          stopScanner();
          slotEl.textContent = "";
          const photoSetLive = (htmlMsg, stateCls = "") => {
            let box = slotEl.querySelector("#dl-scan-live");
            if (!box) {
              box = document.createElement("div");
              box.id = "dl-scan-live";
              slotEl.appendChild(box);
            }
            box.className = "dl-scan-live" + (stateCls ? ` ${stateCls}` : "");
            box.innerHTML = htmlMsg;
          };
          onDetected(bestVal, photoSetLive);
        } else {
          showToast("🔍 Δεν εντοπίστηκε καθαρό QR ή Barcode στη φωτογραφία.", true);
        }
      } catch (err) {
        showToast("⚠️ Δεν ήταν δυνατή η ανάγνωση της εικόνας.", true);
      } finally {
        if (c2) c2.width = c2.height = 0;
        if (cv) cv.width = cv.height = 0;
        bmp?.close?.();
      }
    };

    if (!navigator.mediaDevices?.getUserMedia) {
      slotEl.innerHTML = `<label class="dl-btn primary" style="cursor:pointer;width:100%;margin-bottom:10px;">📸 Φωτογράφιση QR / Barcode<input type="file" accept="image/*" capture="environment" hidden id="dl-fallback-scan-inp"></label>`;
      slotEl.querySelector("#dl-fallback-scan-inp")?.addEventListener("change", e => decodePhotoFile(e.target.files?.[0]));
      return;
    }

  try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 20, max: 24 } },
        audio: false
      });
      if (!slotEl.isConnected) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      STATE.activeScanStream = stream;
      syncWakeLock();
      const track = stream.getVideoTracks()[0];
      const caps = track?.getCapabilities?.() || {};
      const canTorch = Boolean(caps.torch);
      if (Array.isArray(caps.focusMode) && caps.focusMode.includes("continuous")) {
        track.applyConstraints({ advanced: [{ focusMode: "continuous" }] }).catch(() => {});
      }

 const hintTxt = opts.hint || (continuous ? "🔄 Συνεχείς Επιστροφές: Περάστε τα βιβλία ένα-ένα!" : "Σημαδέψτε QR Code ή Barcode (πατήστε 2x για μικρά QR)");
      const liveInitTxt = opts.liveInit || "🔄 Έτοιμο — περάστε τα βιβλία της ουράς μπροστά από την κάμερα.";
      slotEl.innerHTML =
        `<div class="dl-scanner-wrap">` +
          `<video id="adm-scan-vid" autoplay playsinline muted></video>` +
          `<div class="dl-scan-hint">${esc(hintTxt)}</div>` +
          `<div class="dl-scan-guide"></div>` +
          `<div class="dl-scan-bar">` +
            `<button type="button" class="dl-scan-ctrl" id="dl-scan-zoom">🔍 2x</button>` +
            (canTorch ? `<button type="button" class="dl-scan-ctrl" id="dl-scan-torch">🔦 Φακός</button>` : "") +
            `<label class="dl-scan-ctrl" style="cursor:pointer;margin:0;">🖼️ Από Φωτό<input type="file" accept="image/*" capture="environment" hidden id="dl-scan-photo"></label>` +
            `<button type="button" class="dl-scan-ctrl" id="dl-scan-stop">✕</button>` +
          `</div>` +
        `</div>` +
        (continuous ? `<div class="dl-scan-live" id="dl-scan-live">${liveInitTxt}</div>` : "");
      const vid = slotEl.querySelector("#adm-scan-vid");
      vid.srcObject = stream;

    let zoomOn = false;
      let cssZoomOn = false;
      slotEl.querySelector("#dl-scan-zoom")?.addEventListener("click", async (ev) => {
        zoomOn = !zoomOn;
        ev.currentTarget.classList.toggle("is-on", zoomOn);
        if (caps.zoom && caps.zoom.max >= 1.8) {
          const zVal = zoomOn ? Math.min(2.2, caps.zoom.max) : (caps.zoom.min || 1);
          try { await track.applyConstraints({ advanced: [{ zoom: zVal }] }); cssZoomOn = false; return; } catch (e) {}
        }
        cssZoomOn = zoomOn;
        vid.style.transform = zoomOn ? "scale(1.9)" : "";
      });

      let torchOn = false;
      slotEl.querySelector("#dl-scan-torch")?.addEventListener("click", async (ev) => {
        torchOn = !torchOn;
        try {
          await track.applyConstraints({ advanced: [{ torch: torchOn }] });
          ev.currentTarget.classList.toggle("is-on", torchOn);
        } catch (e) {}
      });
      slotEl.querySelector("#dl-scan-photo")?.addEventListener("change", e => decodePhotoFile(e.target.files?.[0]));
      slotEl.querySelector("#dl-scan-stop")?.addEventListener("click", () => { stopScanner(); slotEl.textContent = ""; });

const roiCanvas = document.createElement("canvas");
      const roiCtx = roiCanvas.getContext("2d", isNativeGpuDet ? undefined : { willReadFrequently: true });
      const seenRecent = new Map();
      const setLiveStatus = (htmlMsg, stateCls = "") => {
        const liveEl = slotEl.querySelector("#dl-scan-live");
        if (!liveEl) return;
        liveEl.className = "dl-scan-live" + (stateCls ? ` ${stateCls}` : "");
        liveEl.innerHTML = htmlMsg;
      };
      let tick = 0;
      let lastVidTime = -1;

    const poll = async () => {
        if (STATE.activeScanStream !== stream || !vid.isConnected) { roiCanvas.width = roiCanvas.height = 0; return; }
        try {
          if (vid.readyState >= 2 && vid.videoWidth > 0 && vid.currentTime !== lastVidTime) {
            lastVidTime = vid.currentTime;
            let val = "";
            if (cssZoomOn && roiCtx) {
              const cw = Math.round(vid.videoWidth * 0.54);
              const ch = Math.round(vid.videoHeight * 0.54);
              const sx = Math.round((vid.videoWidth - cw) / 2);
              const sy = Math.round((vid.videoHeight - ch) / 2);
              if (roiCanvas.width !== cw || roiCanvas.height !== ch) {
                roiCanvas.width = cw;
                roiCanvas.height = ch;
              }
              roiCtx.drawImage(vid, sx, sy, cw, ch, 0, 0, cw, ch);
              val = pickBestScannedCode(await det.detect(roiCanvas));
          } else if (!isNativeGpuDet && roiCtx && (++tick % (zoomOn ? 2 : 3) === 0)) {
              const cw = Math.round(vid.videoWidth * 0.52);
              const ch = Math.round(vid.videoHeight * 0.52);
              const sx = Math.round((vid.videoWidth - cw) / 2);
              const sy = Math.round((vid.videoHeight - ch) / 2);
              if (roiCanvas.width !== cw || roiCanvas.height !== ch) {
                roiCanvas.width = cw;
                roiCanvas.height = ch;
              }
              roiCtx.drawImage(vid, sx, sy, cw, ch, 0, 0, cw, ch);
              val = pickBestScannedCode(await det.detect(roiCanvas));
            } else {
              val = pickBestScannedCode(await det.detect(vid));
              if (isNativeGpuDet && (!val || scoreScannedCode(val) < 80) && roiCtx && (++tick % (zoomOn ? 2 : 4) === 0)) {
                const cw = Math.round(vid.videoWidth * 0.5);
                const ch = Math.round(vid.videoHeight * 0.5);
                const sx = Math.round((vid.videoWidth - cw) / 2);
                const sy = Math.round((vid.videoHeight - ch) / 2);
                if (roiCanvas.width !== cw || roiCanvas.height !== ch) {
                  roiCanvas.width = cw;
                  roiCanvas.height = ch;
                }
                roiCtx.drawImage(vid, sx, sy, cw, ch, 0, 0, cw, ch);
                const roiVal = pickBestScannedCode(await det.detect(roiCanvas));
                if (scoreScannedCode(roiVal) > scoreScannedCode(val)) val = roiVal;
              }
            }
            if (val) {
              {
                if (continuous) {
                  const prevTs = seenRecent.get(val) || 0;
                  if (Date.now() - prevTs >= 2400) {
                    seenRecent.set(val, Date.now());
                    if (navigator.vibrate) navigator.vibrate(35);
                    onDetected(val, setLiveStatus);
                  }
                } else {
                  roiCanvas.width = roiCanvas.height = 0;
                  if (navigator.vibrate) navigator.vibrate(40);
                  stopScanner();
                  slotEl.textContent = "";
                  onDetected(val);
                  return;
                }
              }
            }
          }
        } catch (e) {}
        setTimeout(poll, 160);
      };
      vid.addEventListener("playing", () => setTimeout(poll, 180), { once: true });
    } catch (err) {
      stopScanner();
      slotEl.innerHTML = `<label class="dl-btn primary" style="cursor:pointer;width:100%;margin-bottom:10px;">📸 Σάρωση μέσω Φωτογραφίας Κάμερας<input type="file" accept="image/*" capture="environment" hidden id="dl-fallback-scan-inp"></label>`;
      slotEl.querySelector("#dl-fallback-scan-inp")?.addEventListener("change", e => decodePhotoFile(e.target.files?.[0]));
      showToast("📷 Χρησιμοποιήστε τη Σάρωση μέσω Φωτογραφίας (δεν δόθηκε live κάμερα).", true);
    }
  };

 const findDuplicateBook = (title, isbn) => {
    const cleanIsbn = String(isbn || "").replace(/[^0-9Xx]/g, "").toUpperCase();
    if (cleanIsbn.length >= 10) {
      const byIsbn = STATE.books.find(b => (b.isbn || "").replace(/[^0-9Xx]/g, "").toUpperCase() === cleanIsbn);
      if (byIsbn) return byIsbn;
    }
    const cleanT = norm(title).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
    if (cleanT.length < 3) return null;
    return STATE.books.find(b => norm(b.t).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim() === cleanT) || null;
  };

const isManagedCoverUrl = (u) => !u || u.startsWith("fb:") || /(?:jsdelivr\.net\/gh|raw\.githubusercontent\.com)\/valantish-sys\//i.test(u);
  const proxyNeededImgs = new Set();
  const toPreviewImgSrc = (u) => (u && proxyNeededImgs.has(u)) ? (CLOUD_WORKER + "/?img_proxy=" + encodeURIComponent(u)) : u;

  const probeImgOk = (url, ms = 3200) => new Promise((resolve) => {
    const clean = String(url || "").trim().replace(/^http:\/\//i, "https://");
    if (!clean || !/^https:\/\//i.test(clean)) { resolve(false); return; }
    const tryLoad = (targetUrl, allowProxyRetry) => {
      const im = new Image();
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        clearTimeout(t);
        im.onload = im.onerror = null;
        if (!ok && allowProxyRetry) {
          tryLoad(CLOUD_WORKER + "/?img_proxy=" + encodeURIComponent(clean), false);
          return;
        }
        if (ok && !allowProxyRetry) proxyNeededImgs.add(clean);
        resolve(ok);
      };
    const t = setTimeout(() => { im.src = ""; finish(false); }, ms);
      im.onload = () => finish(im.naturalWidth > 40 && im.naturalHeight > 40);
      im.onerror = () => finish(false);
      if (targetUrl.startsWith(CLOUD_WORKER)) im.crossOrigin = "anonymous";
      im.src = targetUrl;
    };
    const canProxy = !isManagedCoverUrl(clean) && !clean.startsWith(CLOUD_WORKER);
    if (proxyNeededImgs.has(clean) && canProxy) {
      tryLoad(CLOUD_WORKER + "/?img_proxy=" + encodeURIComponent(clean), false);
    } else {
      tryLoad(clean, canProxy);
    }
  });

const scaledPhotoMem = new WeakMap();
  const decodeImageSource = async (file, maxDim = 1600, cacheScaled = true) => {
    const origKey = (file && typeof file === "object") ? file : null;
    const src = (origKey && maxDim <= 1600 && scaledPhotoMem.has(origKey)) ? scaledPhotoMem.get(origKey) : file;
    let raw = null;
    if (typeof createImageBitmap === "function") {
      try { raw = await createImageBitmap(src, { imageOrientation: "from-image" }); }
      catch (e) { try { raw = await createImageBitmap(src); } catch (e2) {} }
    }
    if (!raw) {
      raw = await new Promise((res, rej) => {
        const u = URL.createObjectURL(src);
        const im = new Image();
        im.onload = () => { URL.revokeObjectURL(u); res(im); };
        im.onerror = (err) => { URL.revokeObjectURL(u); rej(err); };
        im.src = u;
      });
    }
    const rw = raw.naturalWidth || raw.width || 0;
    const rh = raw.naturalHeight || raw.height || 0;
    if (!maxDim || !rw || !rh || Math.max(rw, rh) <= maxDim) return raw;
    const sc = maxDim / Math.max(rw, rh);
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(rw * sc));
    cv.height = Math.max(1, Math.round(rh * sc));
    const ctx = cv.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(raw, 0, 0, cv.width, cv.height);
    raw.close?.();

    let blobPending = false, closeReq = false;
    if (cacheScaled && origKey && maxDim >= 1400 && !scaledPhotoMem.has(origKey) && typeof cv.toBlob === "function") {
      blobPending = true;
      cv.toBlob(b => {
        blobPending = false;
        if (b) scaledPhotoMem.set(origKey, b);
        if (closeReq) cv.width = cv.height = 0;
      }, "image/webp", 0.9);
    }
    cv.close = () => {
      if (blobPending) closeReq = true;
      else cv.width = cv.height = 0;
    };
    return cv;
  };
 const normalizeQuadOrder = (pts) => {
    if (!Array.isArray(pts) || pts.length !== 4) return null;
    const clean = pts.map(p => [
      Math.max(0, Math.min(1000, Number(Array.isArray(p) ? p[0] : p?.x))),
      Math.max(0, Math.min(1000, Number(Array.isArray(p) ? p[1] : p?.y)))
    ]);
    if (!clean.every(p => Number.isFinite(p[0]) && Number.isFinite(p[1]))) return null;
    const cx = (clean[0][0] + clean[1][0] + clean[2][0] + clean[3][0]) * 0.25;
    const cy = (clean[0][1] + clean[1][1] + clean[2][1] + clean[3][1]) * 0.25;
    clean.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
    let tlIdx = 0, minS = Infinity;
    clean.forEach((p, i) => { if (p[0] + p[1] < minS) { minS = p[0] + p[1]; tlIdx = i; } });
    const ord = [0, 1, 2, 3].map(k => clean[(tlIdx + k) % 4]);
    let area2 = 0;
    for (let i = 0; i < 4; i++) {
      const p0 = ord[i], p1 = ord[(i + 1) % 4], p2 = ord[(i + 2) % 4];
      if ((p1[0] - p0[0]) * (p2[1] - p1[1]) - (p1[1] - p0[1]) * (p2[0] - p1[0]) <= 0) return null;
      area2 += p0[0] * p1[1] - p1[0] * p0[1];
    }
    return Math.abs(area2) * 0.5 >= 80000 ? ord : null;
  };

  const boxToQuad = (box) => {
    if (!Array.isArray(box) || box.length !== 4) return null;
    const [y1, x1, y2, x2] = box;
    if ((x2 - x1) < 160 || (y2 - y1) < 160) return null;
    return [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
  };

  /* Τοπικός Computer Vision ανιχνευτής 4 γωνιών βιβλίου (flood-fill κεντρικού αντικειμένου + rotating calipers) */
  const detectBookQuadLocal = (bmp, hintBox = null) => {
    try {
      const maxD = 200;
      const sc = Math.min(1, maxD / Math.max(bmp.width, bmp.height));
      const gw = Math.max(40, Math.round(bmp.width * sc));
      const gh = Math.max(40, Math.round(bmp.height * sc));
      const cv = document.createElement("canvas");
      cv.width = gw; cv.height = gh;
      const ctx = cv.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(bmp, 0, 0, gw, gh);
      const data = ctx.getImageData(0, 0, gw, gh).data;
      cv.width = cv.height = 0;

      /* Δειγματοληψία φόντου (σεντόνι / θρανίο / σκιές) από την περίμετρο 5% */
     /* Δειγματοληψία φόντου (σεντόνι / θρανίο / σκιές) από την περίμετρο 5% σε επίπεδο buffer */
      const rawBgIdx = [];
      const padX = Math.max(2, Math.round(gw * 0.05));
      const padY = Math.max(2, Math.round(gh * 0.05));
      for (let y = 0; y < gh; y += 3) {
        for (let x = 0; x < gw; x += 3) {
          if (x < padX || x >= gw - padX || y < padY || y >= gh - padY) rawBgIdx.push((y * gw + x) * 4);
        }
      }
      if (rawBgIdx.length < 12) return boxToQuad(hintBox);
      const stepBg = Math.max(1, Math.floor(rawBgIdx.length / 48));
      const bgCnt = Math.ceil(rawBgIdx.length / stepBg);
      const bgR = new Int16Array(bgCnt), bgG = new Int16Array(bgCnt), bgB = new Int16Array(bgCnt);
      for (let k = 0, s = 0; s < rawBgIdx.length; s += stepBg, k++) {
        const idx = rawBgIdx[s];
        bgR[k] = data[idx]; bgG[k] = data[idx + 1]; bgB[k] = data[idx + 2];
      }

      const xMinS = hintBox ? Math.max(1, Math.floor((hintBox[1] / 1000) * gw)) : 2;
      const yMinS = hintBox ? Math.max(1, Math.floor((hintBox[0] / 1000) * gh)) : 2;
      const xMaxS = hintBox ? Math.min(gw - 2, Math.ceil((hintBox[3] / 1000) * gw)) : gw - 3;
      const yMaxS = hintBox ? Math.min(gh - 2, Math.ceil((hintBox[2] / 1000) * gh)) : gh - 3;

      const rawMask = new Uint8Array(gw * gh);
      for (let y = yMinS; y <= yMaxS; y++) {
        const rowOff = y * gw;
        const nextRowOff = Math.min(gh - 1, y + 1) * gw;
        for (let x = xMinS; x <= xMaxS; x++) {
          const pos = rowOff + x;
          const i4 = pos * 4;
          const r = data[i4], g = data[i4 + 1], b = data[i4 + 2];
          const ir = (rowOff + Math.min(gw - 1, x + 1)) * 4;
          const idn = (nextRowOff + x) * 4;
          const grad = Math.abs(r - data[ir]) + Math.abs(g - data[ir + 1]) + Math.abs(r - data[idn]) + Math.abs(g - data[idn + 1]);
          if (grad > 85) { rawMask[pos] = 1; continue; }
          let farFromBg = true;
          for (let k = 0; k < bgCnt; k++) {
            const dr = r - bgR[k], dg = g - bgG[k], db = b - bgB[k];
            if (dr * dr + dg * dg + db * db <= 1350) { farFromBg = false; break; }
          }
          if (farFromBg) rawMask[pos] = 1;
        }
      }

      /* Μορφολογικό καθάρισμα 3x3 ώστε να κόβονται λεπτές σκιές/γέφυρες με άλλα αντικείμενα */
      const mask = new Uint8Array(gw * gh);
      for (let y = yMinS + 1; y < yMaxS; y++) {
        const r0 = (y - 1) * gw, r1 = y * gw, r2 = (y + 1) * gw;
        for (let x = xMinS + 1; x < xMaxS; x++) {
          const sum = rawMask[r0 + x - 1] + rawMask[r0 + x] + rawMask[r0 + x + 1]
                    + rawMask[r1 + x - 1] + rawMask[r1 + x] + rawMask[r1 + x + 1]
                    + rawMask[r2 + x - 1] + rawMask[r2 + x] + rawMask[r2 + x + 1];
          if (sum >= 5) mask[r1 + x] = 1;
        }
      }

      /* Εύρεση του κύριου κεντρικού συνδεδεμένου αντικειμένου (0 ενδιάμεσοι JS πίνακες) */
      const totalPx = gw * gh;
      const minCompPx = totalPx * 0.1;
      const invDiag = 1 / Math.hypot(gw, gh);
      const visited = new Uint8Array(totalPx);
      const q = new Int32Array(totalPx);
      const midX = (xMinS + xMaxS) * 0.5, midY = (yMinS + yMaxS) * 0.5;
      let bestComp = null, bestScore = 0;

      for (let y = yMinS + 1; y < yMaxS; y++) {
        for (let x = xMinS + 1; x < xMaxS; x++) {
          const start = y * gw + x;
          if (!mask[start] || visited[start]) continue;
          let head = 0, tail = 0, sumX = 0, sumY = 0;
          visited[start] = 1;
          q[tail++] = start;
          while (head < tail) {
            const cur = q[head++];
            const cy = (cur / gw) | 0, cx = cur - cy * gw;
            sumX += cx; sumY += cy;
            const n0 = cur - 1, n1 = cur + 1, n2 = cur - gw, n3 = cur + gw;
            if (n0 >= 0 && mask[n0] && !visited[n0]) { visited[n0] = 1; q[tail++] = n0; }
            if (n1 < totalPx && mask[n1] && !visited[n1]) { visited[n1] = 1; q[tail++] = n1; }
            if (n2 >= 0 && mask[n2] && !visited[n2]) { visited[n2] = 1; q[tail++] = n2; }
            if (n3 < totalPx && mask[n3] && !visited[n3]) { visited[n3] = 1; q[tail++] = n3; }
          }
          if (tail < minCompPx) continue;
          const ccx = sumX / tail, ccy = sumY / tail;
          const distPenalty = 1 + 2.4 * (Math.hypot(ccx - midX, ccy - midY) * invDiag);
          const scComp = tail / distPenalty;
          if (scComp > bestScore) { bestScore = scComp; bestComp = q.slice(0, tail); }
        }
      }
      if (!bestComp) return boxToQuad(hintBox);

      const compGrid = new Uint8Array(totalPx);
      for (let i = 0; i < bestComp.length; i++) compGrid[bestComp[i]] = 1;
      const bxArr = new Int16Array(bestComp.length);
      const byArr = new Int16Array(bestComp.length);
      let bLen = 0;
      for (let i = 0; i < bestComp.length; i++) {
        const p = bestComp[i];
        const py = (p / gw) | 0, px = p - py * gw;
        if (px <= 1 || px >= gw - 2 || py <= 1 || py >= gh - 2 || !compGrid[p - 1] || !compGrid[p + 1] || !compGrid[p - gw] || !compGrid[p + gw]) {
          bxArr[bLen] = px;
          byArr[bLen] = py;
          bLen++;
        }
      }
      if (bLen < 24) return boxToQuad(hintBox);

      /* Rotating Calipers: Εύρεση γωνίας κλίσης ελάχιστου εμβαδού (-26° έως +26°) */
      let bestDeg = 0, minArea = Infinity;
      for (let deg = -26; deg <= 26; deg += 1) {
        const rad = (deg * Math.PI) / 180;
        const cs = Math.cos(rad), sn = Math.sin(rad);
        let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
        for (let i = 0; i < bLen; i++) {
          const bx = bxArr[i], by = byArr[i];
          const u = bx * cs + by * sn, v = -bx * sn + by * cs;
          if (u < u0) u0 = u; if (u > u1) u1 = u;
          if (v < v0) v0 = v; if (v > v1) v1 = v;
        }
        const ar = (u1 - u0) * (v1 - v0);
        if (ar < minArea) { minArea = ar; bestDeg = deg; }
      }

      /* Εντοπισμός των 4 πραγματικών κορυφών προοπτικής πάνω στο περίγραμμα */
      const rad = (bestDeg * Math.PI) / 180;
      const cs = Math.cos(rad), sn = Math.sin(rad);
      let iTL = 0, iTR = 0, iBR = 0, iBL = 0;
      let sTL = -Infinity, sTR = -Infinity, sBR = -Infinity, sBL = -Infinity;
      for (let i = 0; i < bLen; i++) {
        const px = bxArr[i], py = byArr[i];
        const u = px * cs + py * sn;
        const v = -px * sn + py * cs;
        if (-u - v > sTL) { sTL = -u - v; iTL = i; }
        if (u - v > sTR) { sTR = u - v; iTR = i; }
        if (u + v > sBR) { sBR = u + v; iBR = i; }
        if (-u + v > sBL) { sBL = -u + v; iBL = i; }
      }
      const tl = [bxArr[iTL], byArr[iTL]], tr = [bxArr[iTR], byArr[iTR]], br = [bxArr[iBR], byArr[iBR]], bl = [bxArr[iBL], byArr[iBL]];
      const quad = normalizeQuadOrder([tl, tr, br, bl].map(p => [
        Math.round((p[0] / gw) * 1000),
        Math.round((p[1] / gh) * 1000)
      ]));
      if (!quad) return boxToQuad(hintBox);
      const qXs = quad.map(p => p[0]), qYs = quad.map(p => p[1]);
      if ((Math.max(...qXs) - Math.min(...qXs)) > 965 && (Math.max(...qYs) - Math.min(...qYs)) > 965) {
        return boxToQuad(hintBox);
      }
      return quad;
    } catch (e) {
      return boxToQuad(hintBox);
    }
  };

 const buildCoverLevelsLut = (lumaHist, totalSamples) => {
    if (totalSamples < 64) return null;
    const cutLow = Math.floor(totalSamples * 0.015);
    const cutHigh = Math.floor(totalSamples * 0.985);
    let acc = 0, pLow = 0, pHigh = 255;
    for (let i = 0; i < 256; i++) {
      acc += lumaHist[i];
      if (acc <= cutLow) pLow = i;
      if (acc >= cutHigh) { pHigh = i; break; }
    }
    const black = Math.min(26, Math.max(0, pLow - 3));
    const white = pHigh >= 150 ? Math.min(255, Math.max(200, pHigh + 3)) : 255;
    if (black <= 3 && white >= 247) return null;
    const span = Math.max(40, white - black);
    const gamma = (pHigh < 228 && pHigh >= 150) ? 0.93 : 1;
    const lut = new Uint8Array(256);
    for (let v = 0; v < 256; v++) {
      let nv = (v - black) / span;
      if (nv <= 0) { lut[v] = 0; continue; }
      if (nv >= 1) { lut[v] = 255; continue; }
      if (gamma !== 1) nv = Math.pow(nv, gamma);
      lut[v] = Math.round(nv * 255);
    }
    return lut;
  };

  /* Πραγματικό ίσιωμα 4 γωνιών + Auto-Levels Φωτισμού (0ms έξτρα CPU) */
  const warpPerspectiveQuad = async (bmp, quadNorm, maxPort = 540, maxWide = 490, quality = 0.84, insetPct = 0.01) => {
    const sw = bmp.width, sh = bmp.height;
    const pts = quadNorm.map(p => [(p[0] / 1000) * sw, (p[1] / 1000) * sh]);
    const cx = (pts[0][0] + pts[1][0] + pts[2][0] + pts[3][0]) * 0.25;
    const cy = (pts[0][1] + pts[1][1] + pts[2][1] + pts[3][1]) * 0.25;
    const q = pts.map(([px, py]) => [
      Math.max(0, Math.min(sw - 1, px + (cx - px) * insetPct)),
      Math.max(0, Math.min(sh - 1, py + (cy - py) * insetPct))
    ]);

    const estW = 0.5 * (Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) + Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1]));
    const estH = 0.5 * (Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]) + Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]));
    const maxSide = (estW / Math.max(1, estH)) > 0.78 ? maxWide : maxPort;
    const scale = Math.min(1, maxSide / Math.max(1, estW, estH));
    const W = Math.max(16, Math.round(estW * scale));
    const H = Math.max(16, Math.round(estH * scale));

 const [x0, y0] = q[0], [x1, y1] = q[1], [x2, y2] = q[2], [x3, y3] = q[3];
    const isRect = Math.abs(y1 - y0) < 1.2 && Math.abs(y2 - y3) < 1.2 && Math.abs(x3 - x0) < 1.2 && Math.abs(x2 - x1) < 1.2;

    const dstCv = document.createElement("canvas");
    dstCv.width = W; dstCv.height = H;
    if (isRect) {
      const dstCtx = dstCv.getContext("2d", { willReadFrequently: true });
      dstCtx.imageSmoothingEnabled = true;
      dstCtx.imageSmoothingQuality = "high";
      dstCtx.drawImage(bmp, x0, y0, Math.max(1, x1 - x0), Math.max(1, y3 - y0), 0, 0, W, H);
      const dstImg = dstCtx.getImageData(0, 0, W, H);
      const dstBuf = dstImg.data;
      const lumaHist = new Uint32Array(256);
      let sampleCnt = 0;
      const xStart = (W * 0.08) | 0, xEnd = (W * 0.92) | 0, xStep = Math.max(1, (W * 0.028) | 0);
      const yStart = (H * 0.08) | 0, yEnd = (H * 0.92) | 0, yStep = Math.max(1, (H * 0.028) | 0);
      for (let py = yStart; py <= yEnd; py += yStep) {
        const rOff = py * W * 4;
        for (let px = xStart; px <= xEnd; px += xStep) {
          const i4 = rOff + px * 4;
          lumaHist[(77 * dstBuf[i4] + 150 * dstBuf[i4 + 1] + 29 * dstBuf[i4 + 2]) >> 8]++;
          sampleCnt++;
        }
      }
      const lut = buildCoverLevelsLut(lumaHist, sampleCnt);
      if (lut) {
        for (let i = 0; i < dstBuf.length; i += 4) {
          dstBuf[i] = lut[dstBuf[i]];
          dstBuf[i + 1] = lut[dstBuf[i + 1]];
          dstBuf[i + 2] = lut[dstBuf[i + 2]];
        }
        dstCtx.putImageData(dstImg, 0, 0);
      }
  } else {
      let bx0 = Math.max(0, Math.floor(Math.min(x0, x1, x2, x3)) - 1);
      let by0 = Math.max(0, Math.floor(Math.min(y0, y1, y2, y3)) - 1);
      const bx1 = Math.min(sw, Math.ceil(Math.max(x0, x1, x2, x3)) + 2);
      const by1 = Math.min(sh, Math.ceil(Math.max(y0, y1, y2, y3)) + 2);
      if (bx1 - bx0 < 2) bx0 = Math.max(0, bx1 - 2);
      if (by1 - by0 < 2) by0 = Math.max(0, by1 - 2);
      const bw = Math.max(2, bx1 - bx0), bh = Math.max(2, by1 - by0);

      let srcBuf;
      if (typeof HTMLCanvasElement !== "undefined" && bmp instanceof HTMLCanvasElement) {
        srcBuf = bmp.getContext("2d").getImageData(bx0, by0, bw, bh).data;
      } else {
        const srcCv = document.createElement("canvas");
        srcCv.width = bw; srcCv.height = bh;
        const srcCtx = srcCv.getContext("2d", { willReadFrequently: true });
        srcCtx.drawImage(bmp, bx0, by0, bw, bh, 0, 0, bw, bh);
        srcBuf = srcCtx.getImageData(0, 0, bw, bh).data;
        srcCv.width = srcCv.height = 0;
      }

      const lx0 = x0 - bx0, lx1 = x1 - bx0, lx2 = x2 - bx0, lx3 = x3 - bx0;
      const ly0 = y0 - by0, ly1 = y1 - by0, ly2 = y2 - by0, ly3 = y3 - by0;
      const dx1 = lx1 - lx2, dx2 = lx3 - lx2, sxSum = lx0 - lx1 + lx2 - lx3;
      const dy1 = ly1 - ly2, dy2 = ly3 - ly2, sySum = ly0 - ly1 + ly2 - ly3;
      const det = dx1 * dy2 - dx2 * dy1;
      const g = Math.abs(det) > 1e-7 ? (sxSum * dy2 - dx2 * sySum) / det : 0;
      const h = Math.abs(det) > 1e-7 ? (dx1 * sySum - sxSum * dy1) / det : 0;
      const a = lx1 - lx0 + g * lx1, b = lx3 - lx0 + h * lx3, c = lx0;
      const d = ly1 - ly0 + g * ly1, e = ly3 - ly0 + h * ly3, f = ly0;

      const lumaHist = new Uint32Array(256);
      let sampleCnt = 0;
      for (let st = 0.08; st <= 0.92; st += 0.028) {
        const sbt = b * st + c, set = e * st + f, sht = h * st + 1;
        for (let ss = 0.08; ss <= 0.92; ss += 0.028) {
          const iden = 1 / (g * ss + sht);
          const smx = Math.max(0, Math.min(bw - 1, ((a * ss + sbt) * iden) | 0));
          const smy = Math.max(0, Math.min(bh - 1, ((d * ss + set) * iden) | 0));
          const idx4 = (smy * bw + smx) * 4;
          lumaHist[(77 * srcBuf[idx4] + 150 * srcBuf[idx4 + 1] + 29 * srcBuf[idx4 + 2]) >> 8]++;
          sampleCnt++;
        }
      }
      const lut = buildCoverLevelsLut(lumaHist, sampleCnt);

      const dstCtx = dstCv.getContext("2d");
      const dstImg = dstCtx.createImageData(W, H);
      const dstBuf = dstImg.data;
      const invW = 1 / Math.max(1, W - 1), invH = 1 / Math.max(1, H - 1);
      const maxX = bw - 1.001, maxY = bh - 1.001;
      const stride = bw * 4;

      let outIdx = 0;
      for (let py = 0; py < H; py++) {
        const t = py * invH;
        const bt_c = b * t + c, et_f = e * t + f, ht_1 = h * t + 1;
        for (let px = 0; px < W; px++) {
          const s = px * invW;
          const invDen = 1 / (g * s + ht_1);
          let sx = (a * s + bt_c) * invDen;
          let sy = (d * s + et_f) * invDen;
          if (sx < 0) sx = 0; else if (sx > maxX) sx = maxX;
          if (sy < 0) sy = 0; else if (sy > maxY) sy = maxY;

          const ix = sx | 0, iy = sy | 0;
          const ifx = ((sx - ix) * 256) | 0, ify = ((sy - iy) * 256) | 0;
          const iw0 = 256 - ifx, ih0 = 256 - ify;
          const w00 = iw0 * ih0, w10 = ifx * ih0, w01 = iw0 * ify, w11 = ifx * ify;
          const row0 = iy * stride + (ix << 2);
          const row1 = row0 + stride;

          const rV = (srcBuf[row0] * w00 + srcBuf[row0 + 4] * w10 + srcBuf[row1] * w01 + srcBuf[row1 + 4] * w11 + 32768) >> 16;
          const gV = (srcBuf[row0 + 1] * w00 + srcBuf[row0 + 5] * w10 + srcBuf[row1 + 1] * w01 + srcBuf[row1 + 5] * w11 + 32768) >> 16;
          const bV = (srcBuf[row0 + 2] * w00 + srcBuf[row0 + 6] * w10 + srcBuf[row1 + 2] * w01 + srcBuf[row1 + 6] * w11 + 32768) >> 16;
          dstBuf[outIdx]     = lut ? lut[rV] : rV;
          dstBuf[outIdx + 1] = lut ? lut[gV] : gV;
          dstBuf[outIdx + 2] = lut ? lut[bV] : bV;
          dstBuf[outIdx + 3] = 255;
          outIdx += 4;
        }
      }
      dstCtx.putImageData(dstImg, 0, 0);
    }
    const blob = await new Promise(r => dstCv.toBlob(r, "image/webp", quality));
    if (blob) blob._wide = isWideRatio(W, H) ? 1 : 0;
    dstCv.width = dstCv.height = 0;
    return blob;
  };

 const renderCroppedBlob = async (file, boxOrQuad = null, maxPort = 540, maxWide = 490, quality = 0.84, singleUse = false) => {
    const bmp = await decodeImageSource(file, singleUse && !boxOrQuad ? Math.max(maxPort, maxWide) : 1600, !singleUse);
    try {
      if (Array.isArray(boxOrQuad) && boxOrQuad.length === 4 && Array.isArray(boxOrQuad[0])) {
        const validQ = normalizeQuadOrder(boxOrQuad);
        if (validQ) return await warpPerspectiveQuad(bmp, validQ, maxPort, maxWide, quality, 0.01);
      }
      if (Array.isArray(boxOrQuad) && boxOrQuad.length === 4 && typeof boxOrQuad[0] === "number") {
        const [y1, x1, y2, x2] = boxOrQuad;
        const bw = x2 - x1, bh = y2 - y1;
        if (bw >= 160 && bh >= 160 && (bw < 960 || bh < 960)) {
          const qFromBox = detectBookQuadLocal(bmp, boxOrQuad) || boxToQuad(boxOrQuad);
          if (qFromBox) return await warpPerspectiveQuad(bmp, qFromBox, maxPort, maxWide, quality, 0.01);
        }
      }
      const maxSide = (bmp.width / Math.max(1, bmp.height)) > 0.78 ? maxWide : maxPort;
      const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
      const W = Math.max(1, Math.round(bmp.width * scale));
      const H = Math.max(1, Math.round(bmp.height * scale));
      const c = document.createElement("canvas");
      c.width = W; c.height = H;
      const ctx = c.getContext("2d");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bmp, 0, 0, W, H);
      const blob = await new Promise(r => c.toBlob(r, "image/webp", quality));
      if (blob) blob._wide = isWideRatio(W, H) ? 1 : 0;
      c.width = c.height = 0;
      return blob;
    } finally {
      bmp.close?.();
    }
  };

  /* Αυτόματος Συνδυασμός AI Γωνιών + Τοπικού CV Fallback για 100% ίσιωμα εξωφύλλου */
  const extractBookCoverBlob = async (file, aiRes = null) => {
    const aiQuad = aiRes?.corners ? normalizeQuadOrder(aiRes.corners) : null;
    if (aiQuad) return { blob: await renderCroppedBlob(file, aiQuad), hadQuad: true, quad: aiQuad };
    const bmp = await decodeImageSource(file);
    try {
      const localQuad = detectBookQuadLocal(bmp, aiRes?.box || null);
      if (localQuad) {
        return { blob: await warpPerspectiveQuad(bmp, localQuad), hadQuad: true, quad: localQuad };
      }
    } finally {
      bmp.close?.();
    }
    return { blob: await renderCroppedBlob(file, aiRes?.box || null), hadQuad: false, quad: null };
  };

 const DIRECT_CORS_IMG_RE = /^https:\/\/(?:[^/]+\.)?(?:jsdelivr\.net|githubusercontent\.com|googleusercontent\.com|books\.google\.com|openlibrary\.org|archive\.org|mzstatic\.com|wikimedia\.org)\//i;
  const getCoverFetchTargets = (u) => {
    const proxy = `${CLOUD_WORKER}/?img_proxy=${encodeURIComponent(u)}`;
    return DIRECT_CORS_IMG_RE.test(u) ? [u, proxy] : [proxy];
  };

  /* Διαδραστικός Επιλογέας 4 Γωνιών («📐 Γωνίες») για Νέα ή Ήδη Αποθηκευμένα Βιβλία */
  const fetchImageAsBlob = async (srcUrl) => {
    if (!srcUrl) return null;
    if (srcUrl.startsWith("fb:")) {
      const bid = srcUrl.slice(3);
      const dUrl = coverMem.get(bid) || (await fetchJson(`${STATE.dbUrl}/covers/${encodeURIComponent(bid)}.json`, 5000).catch(() => null))?.data || "";
      if (!dUrl) return null;
      const r = await fetch(dUrl);
      return await r.blob();
    }
    for (const u of getCoverFetchTargets(srcUrl)) {
      try {
        const r = await fetch(u);
        if (r.ok) {
          const b = await r.blob();
          if (b && b.size > 300) return b;
        }
      } catch (e) {}
    }
    return null;
  };

  const openCornerCropModal = async (sourceBlobOrUrl, initQuad, onCropped) => {
    showToast("⏳ Φόρτωση εργαλείου 4 γωνιών...");
    const srcBlob = (sourceBlobOrUrl instanceof Blob) ? sourceBlobOrUrl : await fetchImageAsBlob(String(sourceBlobOrUrl || ""));
    if (!srcBlob) {
      showToast("⚠️ Δεν ήταν δυνατή η φόρτωση της εικόνας για ξάκρισμα.", true);
      return;
    }
    const bmp = await decodeImageSource(srcBlob);
    let pts = normalizeQuadOrder(initQuad) || detectBookQuadLocal(bmp, null) || [[60, 60], [940, 60], [940, 940], [60, 940]];
    const objUrl = URL.createObjectURL(srcBlob);

const ov = document.createElement("div");
    ov.id = "dl-crop-ov";
    ov.className = "dl-overlay";
    ov.style.zIndex = "100010";
    ov.innerHTML =
      `<div class="dl-modal-card" style="max-width:480px;">` +
        `<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">` +
          `<div style="font-size:15.5px;font-weight:900;">📐 Ίσιωμα 4 Γωνιών Εξωφύλλου</div>` +
          `<button type="button" class="dl-close-x" id="dl-crp-x" style="position:static;">&times;</button>` +
        `</div>` +
        `<p style="margin:0 0 10px;font-size:12px;color:var(--text-muted);font-weight:700;">Σύρετε τις 4 κίτρινες γωνίες ακριβώς πάνω στις 4 γωνίες του βιβλίου. Το τραπέζιο θα ισιώσει αυτόματα σε τέλειο ορθογώνιο!</p>` +
        `<div class="dl-crop-stage" id="dl-crp-stage" style="aspect-ratio:${bmp.width}/${bmp.height};width:min(calc(100% - 28px),400px,calc(55vh * ${bmp.width} / ${bmp.height}));">` +
          `<img id="dl-crp-img" src="${objUrl}" alt="">` +
          `<svg class="dl-crop-svg" id="dl-crp-svg" viewBox="0 0 1000 1000" preserveAspectRatio="none">` +
            `<polygon id="dl-crp-poly" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" stroke-width="6" stroke-dasharray="16 10"/>` +
            `<circle class="dl-crop-handle" data-cidx="0" r="28"/>` +
            `<circle class="dl-crop-handle" data-cidx="1" r="28"/>` +
            `<circle class="dl-crop-handle" data-cidx="2" r="28"/>` +
            `<circle class="dl-crop-handle" data-cidx="3" r="28"/>` +
          `</svg>` +
        `</div>` +
        `<div style="display:flex;flex-wrap:wrap;gap:7px;">` +
          `<button type="button" class="dl-btn amber" id="dl-crp-ai" style="flex:1 1 auto;font-size:12.5px;">🤖 Αυτόματος Εντοπισμός</button>` +
          `<button type="button" class="dl-btn" id="dl-crp-full" style="font-size:12.5px;">⬜ Όλο</button>` +
          `<button type="button" class="dl-btn green" id="dl-crp-ok" style="flex:1 1 100%;">✂️ Ίσιωμα Γωνιών &amp; Εφαρμογή</button>` +
        `</div>` +
      `</div>`;
    document.body.appendChild(ov);

    const svg = ov.querySelector("#dl-crp-svg");
    const poly = ov.querySelector("#dl-crp-poly");
    const handles = Array.from(ov.querySelectorAll(".dl-crop-handle"));

    const paintQuad = () => {
      poly.setAttribute("points", pts.map(p => `${p[0]},${p[1]}`).join(" "));
      handles.forEach((h, i) => {
        h.setAttribute("cx", String(pts[i][0]));
        h.setAttribute("cy", String(pts[i][1]));
      });
    };
    paintQuad();

  let dragIdx = -1;
    let dragRect = null;
    let dragRaf = 0;
    const movePoint = (clientX, clientY) => {
      if (dragIdx < 0) return;
      const rect = dragRect || (dragRect = svg.getBoundingClientRect());
      if (!rect.width || !rect.height) return;
      const nx = Math.round(Math.max(0, Math.min(1000, ((clientX - rect.left) / rect.width) * 1000)));
      const ny = Math.round(Math.max(0, Math.min(1000, ((clientY - rect.top) / rect.height) * 1000)));
      pts[dragIdx] = [nx, ny];
      if (!dragRaf) {
        dragRaf = requestAnimationFrame(() => {
          dragRaf = 0;
          paintQuad();
        });
      }
    };

    svg.addEventListener("pointerdown", (e) => {
      dragRect = svg.getBoundingClientRect();
      const h = e.target.closest("[data-cidx]");
      if (h) {
        dragIdx = Number(h.dataset.cidx);
      } else if (dragRect.width && dragRect.height) {
        const ux = ((e.clientX - dragRect.left) / dragRect.width) * 1000;
        const uy = ((e.clientY - dragRect.top) / dragRect.height) * 1000;
        let bestI = 0, bestD = Infinity;
        pts.forEach((p, i) => {
          const d = Math.hypot(p[0] - ux, p[1] - uy);
          if (d < bestD) { bestD = d; bestI = i; }
        });
        if (bestD < 160) dragIdx = bestI;
      }
      if (dragIdx >= 0) {
        e.preventDefault();
        svg.setPointerCapture?.(e.pointerId);
        movePoint(e.clientX, e.clientY);
      }
    });
    svg.addEventListener("pointermove", (e) => { if (dragIdx >= 0) { e.preventDefault(); movePoint(e.clientX, e.clientY); } });
    const endDrag = () => { dragIdx = -1; dragRect = null; };
    svg.addEventListener("pointerup", endDrag);
    svg.addEventListener("pointercancel", endDrag);

  let cleaned = false;
    const cleanup = (fromPop = false) => {
      if (cleaned) return;
      cleaned = true;
      URL.revokeObjectURL(objUrl);
      bmp.close?.();
      ov.remove();
      popBackGuard("crop", fromPop === true, false);
    };
    pushBackGuard("crop", cleanup);
    ov.querySelector("#dl-crp-x").addEventListener("click", () => cleanup(false));
    ov.querySelector("#dl-crp-full").addEventListener("click", () => {
      pts = [[15, 15], [985, 15], [985, 985], [15, 985]];
      paintQuad();
    });
    ov.querySelector("#dl-crp-ai").addEventListener("click", async (ev) => {
      const b = ev.currentTarget;
      b.disabled = true; b.textContent = "⏳ Εντοπισμός...";
      const { ai } = await scanCoverWithAi(srcBlob, true);
      const found = (ai?.corners && normalizeQuadOrder(ai.corners)) || detectBookQuadLocal(bmp, ai?.box || null);
      b.disabled = false; b.textContent = "🤖 Αυτόματος Εντοπισμός";
      if (found) {
        pts = found;
        paintQuad();
        showToast("✨ Οι 4 γωνίες εντοπίστηκαν!");
      } else {
        showToast("Σύρετε χειροκίνητα τις 4 κίτρινες κουκκίδες στις γωνίες του βιβλίου.", true);
      }
    });
    ov.querySelector("#dl-crp-ok").addEventListener("click", async (ev) => {
      const ordered = normalizeQuadOrder(pts);
      if (!ordered) {
        showToast("⚠️ Οι 4 γωνίες διασταυρώνονται — βάλτε τες στις 4 άκρες του βιβλίου!", true);
        return;
      }
      ev.currentTarget.disabled = true;
      ev.currentTarget.textContent = "⏳ Ίσιωμα...";
    const warped = await warpPerspectiveQuad(bmp, ordered, 540, 490, 0.85, 0.004);
      onCropped(warped, ordered);
      cleanup(false);
      showToast("✂️ Το εξώφυλλο ίσιωσε! Πατήστε Αποθήκευση.");
    });
  };

const mirrorExternalCoverToCdn = async (extUrl) => {
    if (!extUrl || isManagedCoverUrl(extUrl) || !/^https?:\/\//i.test(extUrl)) {
      return { url: extUrl, wide: undefined };
    }
    let rawBlob = null;
  for (const target of getCoverFetchTargets(extUrl)) {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 5500);
      try {
        const r = await fetch(target, { signal: ctrl.signal });
        if (r.ok) {
          const b = await r.blob();
          if (b && b.size > 400 && (!b.type || b.type.startsWith("image/"))) { rawBlob = b; break; }
        }
      } catch (e) {} finally {
        clearTimeout(t);
      }
    }
    if (!rawBlob) return { url: extUrl, wide: undefined };
    try {
   const webpBlob = await renderCroppedBlob(rawBlob, null, 520, 480, 0.82, true);
      if (!webpBlob) return { url: extUrl, wide: undefined };
      const wideVal = webpBlob._wide;
      const up = await uploadCoverBlob(webpBlob);
      return { url: up.remoteUrl || extUrl, wide: wideVal };
    } catch (e) {
      return { url: extUrl, wide: undefined };
    }
  };

  const blobToDataUrl = (blob) => blob ? new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result || ""));
    fr.onerror = rej;
    fr.readAsDataURL(blob);
  }) : Promise.resolve("");

const scanCoverWithAi = async (file, cropOnly = false) => {
    try {
      const idToken = STATE.adminUser ? await STATE.adminUser.getIdToken() : "";
      let previewBlob = (!cropOnly && file?._aiThumb) ? file._aiThumb : null;
      if (file?._aiThumb) delete file._aiThumb;
      if (!previewBlob) previewBlob = await renderCroppedBlob(file, null, 600, 600, 0.78, file?.type === "image/webp");
      if (!idToken || !previewBlob) return { ai: null, aiWarn: "" };
      const fd = new FormData();
      fd.append("file", previewBlob, "scan.webp");
      fd.append("target", "ai_scan");
      fd.append("idToken", idToken);
      if (cropOnly) fd.append("cropOnly", "1");
     const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), cropOnly ? 12000 : 24000);
      const res = await fetch(CLOUD_WORKER, { method: "POST", body: fd, signal: ctrl.signal });
      clearTimeout(timer);
      const j = await res.json().catch(() => null);
      if (res.ok && j) return { ai: j.ai || null, aiWarn: j.ai_warn || "" };
    } catch (e) {}
    return { ai: null, aiWarn: "" };
  };

  const uploadCoverBlob = async (blob) => {
    if (!blob) return { remoteUrl: "", dataUrl: "" };
    try {
      const idToken = STATE.adminUser ? await STATE.adminUser.getIdToken() : "";
      if (idToken) {
        const fd = new FormData();
        fd.append("file", blob, "cover.webp");
        fd.append("target", "github");
        fd.append("idToken", idToken);
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 12000);
        const res = await fetch(CLOUD_WORKER, { method: "POST", body: fd, signal: ctrl.signal });
        clearTimeout(timer);
        const j = await res.json().catch(() => null);
        if (res.ok && j?.secure_url) return { remoteUrl: j.secure_url, dataUrl: "" };
      if (j?.error) console.warn("GitHub cover upload:", j.error);
      }
    } catch (e) {}
    return { remoteUrl: "", dataUrl: await blobToDataUrl(blob) };
  };

  const deleteGithubCover = async (url) => {
    const m = String(url || "").match(/\/(covers\/c_[a-z0-9_]+\.webp)(?:$|[?#])/i);
    if (!m || !STATE.adminUser) return;
    try {
      const idToken = await STATE.adminUser.getIdToken();
      const fd = new FormData();
      fd.append("target", "github_delete");
      fd.append("coverPath", m[1]);
      fd.append("idToken", idToken);
      await fetch(CLOUD_WORKER, { method: "POST", body: fd });
    } catch (e) {}
  };

const syncAdminPrivateNodes = async () => {
    const [loansSnap, holdsSnap, rosterSnap, locksSnap] = await Promise.all([
      STATE.fbDb.ref("loans").once("value"),
      STATE.fbDb.ref("holds").once("value"),
      STATE.fbDb.ref("roster").once("value"),
      STATE.fbDb.ref("holdLocks").once("value")
    ]);
    STATE.loans = loansSnap.val() || {};
    STATE.holds = holdsSnap.val() || {};
    STATE.roster = rosterSnap.val() || {};
    STATE.holdLocks = locksSnap.val() || {};

  const nowSync = Date.now();
    const rawHoldPairs = Object.entries(STATE.holds);
    for (let i = 0; i < rawHoldPairs.length; i++) {
      const [hid, h] = rawHoldPairs[i];
      if (!h?.bookId || !h.waitlist) continue;
      const hasUpgraded = rawHoldPairs.some(([hid2, h2]) =>
        hid2 !== hid && h2 && h2.bookId === h.bookId && !h2.waitlist &&
        isHoldActive(h2, nowSync) && h2.cls === h.cls && sameStudentName(h2.student, h.student, h.cls)
      );
      if (hasUpgraded) {
        delete STATE.holds[hid];
        STATE.fbDb.ref("holds/" + hid).remove().catch(() => {});
      }
    }
    const missingLocks = {};
    Object.entries(STATE.holds).forEach(([hid, h]) => {
      if (!h?.bookId || h.waitlist || !isHoldActive(h, nowSync)) return;
      if (!isBookLoanable(getBook(h.bookId))) return;
      const curNode = STATE.holdLocks[h.bookId];
      if (!curNode || typeof curNode !== "object" || !curNode[hid]) {
        const tsVal = Number(h.ts) || nowSync;
        if (!curNode || typeof curNode !== "object") STATE.holdLocks[h.bookId] = {};
        STATE.holdLocks[h.bookId][hid] = tsVal;
        missingLocks[`${h.bookId}/${hid}`] = tsVal;
      }
    });
    if (Object.keys(missingLocks).length && STATE.fbDb) {
      STATE.fbDb.ref("holdLocks").update(missingLocks).catch(() => {});
      patchHoldLocksInDom();
    }
  };

const pendingWaitlistQueue = [];
  const enqueueWaitlistNotice = (bookId) => {
    if (bookId && getNextHoldForBook(bookId) && !pendingWaitlistQueue.includes(bookId)) {
      pendingWaitlistQueue.push(bookId);
      return true;
    }
    return false;
  };
  const removeWaitlistNotice = (bookId) => {
    const idx = pendingWaitlistQueue.indexOf(bookId);
    if (idx !== -1) pendingWaitlistQueue.splice(idx, 1);
  };
 const getNextHoldForBook = (bookId) => {
    const now = Date.now();
    const matches = Object.entries(STATE.holds || {})
      .map(([id, h]) => ({ id, ...h }))
      .filter(h => h && h.bookId === bookId && isHoldActive(h, now))
      .sort((a, b) => (Number(Boolean(a.waitlist)) - Number(Boolean(b.waitlist))) || ((a.ts || 0) - (b.ts || 0)));
    return matches[0] || null;
  };

  /* --- ΟΥΡΑ ΠΑΡΑΣΚΗΝΙΟΥ: ΖΩΝΤΑΝΗ «ΡΑΠΤΟΜΗΧΑΝΗ ΕΞΩΦΥΛΛΩΝ» AI --- */
 const setLockedAddAge = (val) => {
    STATE.lockedAddAge = ["ab", "gd", "est"].includes(val) ? val : "";
    try { localStorage.setItem(LS_KEYS.lockAddAge, STATE.lockedAddAge); } catch (e) {}
  };
  const resolveAddAge = (title, desc = "", aiAge = "") => {
    if (["ab", "gd", "est"].includes(STATE.lockedAddAge)) return STATE.lockedAddAge;
    const exp = guessBookAge(title, desc);
    if (exp) return exp;
    if (["ab", "gd", "est"].includes(aiAge)) return aiAge;
    return "all";
  };

const scanBackCoverWithAi = async (file) => {
    try {
      const idToken = STATE.adminUser ? await STATE.adminUser.getIdToken() : "";
      const previewBlob = file?._directBack ? file : await renderCroppedBlob(file, null, 920, 920, 0.82, true);
      if (!idToken || !previewBlob) return { ai: null, aiWarn: "" };
      const fd = new FormData();
      fd.append("file", previewBlob, "back.webp");
      fd.append("target", "ai_back");
      fd.append("idToken", idToken);
   const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 24000);
      const res = await fetch(CLOUD_WORKER, { method: "POST", body: fd, signal: ctrl.signal });
      clearTimeout(timer);
      const j = await res.json().catch(() => null);
      if (res.ok && j) return { ai: j.ai || null, aiWarn: j.ai_warn || "" };
    } catch (e) {}
    return { ai: null, aiWarn: "" };
  };

  const saveAiPhotoAsNewBook = async (sourceFileOrBlob, ai, rawAi, deferUi = false, addedOffset = 0) => {
    const { blob: croppedBlob } = await extractBookCoverBlob(sourceFileOrBlob, rawAi);
    let imgVal = "", wideVal = croppedBlob?._wide, fallbackDataUrl = "";
    if (croppedBlob) {
      const up = await uploadCoverBlob(croppedBlob);
      imgVal = up.remoteUrl || "";
      fallbackDataUrl = up.dataUrl || "";
    }
    if (!imgVal && !fallbackDataUrl && rawAi?.dbImg && (await probeImgOk(rawAi.dbImg))) {
      const mir = await mirrorExternalCoverToCdn(rawAi.dbImg);
      imgVal = mir.url;
      wideVal = mir.wide;
    }
    const ageVal = resolveAddAge(ai.t, ai.desc || "", rawAi?.age);
    const catVal = ["animals", "fairy", "emotions", "nature", "hist"].includes(rawAi?.c) ? rawAi.c : guessBookCategory(ai.t, ai.desc || "");
  const fmtVal = FMT_META[rawAi?.fmt] ? rawAi.fmt : guessBookFormat(ai.t, ai.desc || "");
    const kwClean = decEnt(ai.kw || rawAi?.kw || "").trim();

    const ref = STATE.fbDb.ref("catalog").push();
    const bid = ref.key;
    if (!imgVal && fallbackDataUrl) {
      await STATE.fbDb.ref(`covers/${bid}`).set({ data: fallbackDataUrl });
      coverMem.set(bid, fallbackDataUrl);
      imgVal = `fb:${bid}`;
    }
    const codeVal = suggestNextCode(ageVal !== "all" ? ageVal : catVal);
    const rsvKey = normCodeKey(codeVal);
    if (rsvKey) reservedCodeKeys.add(rsvKey);
    const payload = {
      t: ai.t, a: ai.a || "", age: ageVal, c: catVal,
      ...(fmtVal ? { fmt: fmtVal } : {}),
      ...(kwClean ? { kw: kwClean } : {}),
      code: codeVal, copies: 1, avail: 1, due: "",
      pub: ai.pub || "", pages: ai.pages || 0, isbn: ai.isbn || "",
      img: imgVal, ...(wideVal !== undefined ? { wide: wideVal } : {}),
      ebook: "", desc: ai.desc || "", added: Date.now() + addedOffset
    };
    try {
      await ref.set(payload);
      syncLocalCatalogItem(bid, payload, deferUi);
    } finally {
      if (rsvKey) reservedCodeKeys.delete(rsvKey);
    }
    const entry = { id: bid, code: codeVal, t: ai.t };
    STATE.lastAutoSaved = entry;
    return entry;
  };

  const prepBackPhotoAndBarcode = async (file) => {
    let bmp = null, cv = null, roiCv = null, bCv = null;
    let scannedRaw = "", backBlob = null;
    try {
      const [DetectorClass, decoded] = await Promise.all([
        getUniversalBarcodeDetector().catch(() => null),
        decodeImageSource(file, 1500, false)
      ]);
      bmp = decoded;
      const isNative = Boolean("BarcodeDetector" in window && DetectorClass === window.BarcodeDetector);
      if (DetectorClass && bmp) {
        let activeFmts = ["ean_13", "ean_8", "upc_a", "upc_e", "qr_code"];
        if (typeof DetectorClass.getSupportedFormats === "function") {
          try {
            const sup = await DetectorClass.getSupportedFormats();
            const flt = activeFmts.filter(fmt => sup.includes(fmt));
            if (flt.length) activeFmts = flt;
          } catch (e) {}
        }
        const det = new DetectorClass({ formats: activeFmts });
        let fullSrc = bmp;
        if (!isNative && !(typeof HTMLCanvasElement !== "undefined" && bmp instanceof HTMLCanvasElement)) {
          cv = document.createElement("canvas");
          cv.width = bmp.width; cv.height = bmp.height;
          cv.getContext("2d", { willReadFrequently: true }).drawImage(bmp, 0, 0);
          fullSrc = cv;
        }
        scannedRaw = pickBestScannedCode(await det.detect(fullSrc).catch(() => []));
        if (cv) { cv.width = cv.height = 0; cv = null; }
        if (!scannedRaw || scoreScannedCode(scannedRaw) < 80) {
          const rw = Math.max(1, Math.round(bmp.width * 0.84));
          const rh = Math.max(1, Math.round(bmp.height * 0.55));
          roiCv = document.createElement("canvas");
          roiCv.width = rw; roiCv.height = rh;
          roiCv.getContext("2d", isNative ? undefined : { willReadFrequently: true }).drawImage(
            bmp, Math.round(bmp.width * 0.08), Math.round(bmp.height * 0.42), rw, rh, 0, 0, rw, rh
          );
          const roiHit = pickBestScannedCode(await det.detect(roiCv).catch(() => []));
          if (scoreScannedCode(roiHit) > scoreScannedCode(scannedRaw)) scannedRaw = roiHit;
          roiCv.width = roiCv.height = 0; roiCv = null;
        }
      }
      if (bmp) {
        if (file?._directBack) {
          backBlob = file;
        } else {
          const sc = Math.min(1, 920 / Math.max(1, bmp.width, bmp.height));
          bCv = document.createElement("canvas");
          bCv.width = Math.max(1, Math.round(bmp.width * sc));
          bCv.height = Math.max(1, Math.round(bmp.height * sc));
          const bCtx = bCv.getContext("2d");
          bCtx.imageSmoothingEnabled = true;
          bCtx.imageSmoothingQuality = "high";
          bCtx.drawImage(bmp, 0, 0, bCv.width, bCv.height);
          bmp.close?.(); bmp = null;
          backBlob = await new Promise(r => bCv.toBlob(r, "image/webp", 0.82));
          if (backBlob) backBlob._directBack = true;
          bCv.width = bCv.height = 0; bCv = null;
        }
      }
    } catch (e) {} finally {
      if (roiCv) roiCv.width = roiCv.height = 0;
      if (cv) cv.width = cv.height = 0;
      if (bCv) bCv.width = bCv.height = 0;
      bmp?.close?.();
    }
    return { backBlob, scannedRaw };
  };

  const resolveHybridBackCover = async (file, opts = {}) => {
    const { title = "", author = "", needCatalog = true, allowTitleFallback = true, onBarcode = null } = opts;
    const { backBlob, scannedRaw } = await prepBackPhotoAndBarcode(file);
    const localVar = extractIsbnVariants(scannedRaw);
    const isQrLink = !localVar.primary && /^https?:\/\//i.test(scannedRaw);
    if (localVar.primary) onBarcode?.(localVar.primary);

    const [aiOut, directCat] = await Promise.all([
      scanBackCoverWithAi(backBlob || file),
      localVar.primary
        ? smartResolveIsbn(localVar.primary, localVar.list).catch(() => null)
        : (isQrLink ? smartResolveBook(scannedRaw).then(r => r.single).catch(() => null) : Promise.resolve(null))
    ]);
    const ai = aiOut?.ai || null;
    const aiWarn = aiOut?.aiWarn || "";
    let catMeta = directCat;

    if (!catMeta && ai?.isbn && needCatalog) {
      const ocrVar = extractIsbnVariants(ai.isbn);
      if (ocrVar.primary) {
        catMeta = await smartResolveIsbn(ocrVar.primary, ocrVar.list).catch(() => null);
      }
    }
    const cleanT = String(title || "").trim();
    if (!catMeta && allowTitleFallback && needCatalog && cleanT) {
      const qStr = (cleanT + " " + String(author || "").trim()).trim();
      const [wRes, gList] = await Promise.all([
        lookupGreekWorker({ q: qStr }),
        lookupGoogleBooks(qStr).then(arr => arr.map(cleanRecEntities)).catch(() => [])
      ]);
      const cleanM = (s) => norm(s).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
      const n1 = cleanM(cleanT);
      const w1 = n1.split(" ").filter(w => w.length >= 3);
      const gRe = /(?:^|\s)(\d+|α|β|γ|δ|ε|στ)(?=\s)/g;
      const g1 = ((n1 + " ").match(gRe) || []).map(x => x.trim()).join(",");
      const safeHits = [...wRes.items, ...gList].filter(c => {
        if (!c?.t) return false;
        const n2 = cleanM(c.t);
        if (!n1 || !n2) return false;
        const g2 = ((n2 + " ").match(gRe) || []).map(x => x.trim()).join(",");
        if (g1 && g2 && g1 !== g2) return false;
        if (n1 === n2) return true;
        const w2 = n2.split(" ").filter(w => w.length >= 3);
        if (!w1.length || !w2.length) return false;
        const [sh, lg] = w1.length <= w2.length ? [w1, new Set(w2)] : [w2, new Set(w1)];
        const hits = sh.filter(w => lg.has(w)).length;
        return sh.length >= 2 ? (hits / sh.length) >= 0.75 : (hits === 1 && w1.length === w2.length && sh[0].length >= 5);
      });
      if (safeHits.length) catMeta = mergeBookMeta(...safeHits);
    }
    return { ai, aiWarn, localIsbn: localVar.primary || "", catMeta };
  };

  const SEW_STATE = {
    queue: [],
    active: false,
    done: [],
    dups: [],
    failedItems: [],
    lastSlotId: "",
    slotToBookId: new Map(),
    onUi: null
  };
  const pushFailedSewItem = (blob, slotId = "") => {
    if (!blob) return;
    const uid = "sf_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    SEW_STATE.failedItems.unshift({ uid, slotId, blob, backBlob: null, thumb: URL.createObjectURL(blob) });
    if (SEW_STATE.failedItems.length > 6) {
      const old = SEW_STATE.failedItems.pop();
      if (old?.thumb) URL.revokeObjectURL(old.thumb);
    }
  };

  const processSewQueue = async () => {
    if (SEW_STATE.active) return;
    SEW_STATE.active = true;
    syncWakeLock();
    SEW_STATE.onUi?.();
    let addedInRun = 0;
    try {
      while (SEW_STATE.queue.length > 0) {
        if (SEW_STATE.queue[0] && SEW_STATE.queue[0].ready === false) break;
        const job = SEW_STATE.queue.shift();
        const isBack = Boolean(job && job.kind === "back");
        const frameBlob = (job instanceof Blob) ? job : job?.blob;
        SEW_STATE.onUi?.();
        if (!frameBlob) continue;

        if (isBack) {
          try {
            const failedFront = job.targetSlotId ? SEW_STATE.failedItems.find(f => f.slotId === job.targetSlotId) : null;
            if (failedFront) {
              failedFront.backBlob = frameBlob;
              SEW_STATE.onUi?.();
              continue;
            }
            const pendingDup = job.targetSlotId ? SEW_STATE.dups.find(d => d.slotId === job.targetSlotId) : null;
            if (pendingDup) {
              const needDupCat = Boolean(!pendingDup.ai?.a || !pendingDup.ai?.pages || !pendingDup.ai?.pub);
              const { ai: bAi, localIsbn, catMeta } = await resolveHybridBackCover(frameBlob, {
                title: pendingDup.ai?.t || pendingDup.t,
                author: pendingDup.ai?.a || "",
                needCatalog: needDupCat,
                allowTitleFallback: false
              });
              if (bAi?.desc) pendingDup.ai.desc = decEnt(bAi.desc).trim();
              else if (!pendingDup.ai.desc && catMeta?.desc && !isPollutedDesc(catMeta.desc)) pendingDup.ai.desc = decEnt(catMeta.desc).trim();
              const bestIsbn = localIsbn || bAi?.isbn || catMeta?.isbn || "";
              if (bestIsbn && (localIsbn || !pendingDup.ai.isbn)) pendingDup.ai.isbn = bestIsbn;
              if (!pendingDup.ai.a && catMeta?.a) pendingDup.ai.a = decEnt(catMeta.a).trim();
              const bestPub = preferGreekText(catMeta?.pub || "", bAi?.pub || "");
              if (bestPub && !pendingDup.ai.pub) pendingDup.ai.pub = decEnt(bestPub).trim();
              if (!pendingDup.ai.pages && catMeta?.pages > 0) pendingDup.ai.pages = catMeta.pages;
              const mKw = Array.from(new Set(
                [pendingDup.ai.kw, bAi?.kw, catMeta?.kw].filter(Boolean).join(", ").split(/\s*,\s*/).map(s => decEnt(s).trim()).filter(Boolean)
              )).join(", ").slice(0, 200);
              if (mKw) pendingDup.ai.kw = mKw;
              SEW_STATE.onUi?.();
              continue;
            }
            const targetBid = job.targetSlotId
              ? (SEW_STATE.slotToBookId.get(job.targetSlotId) || "")
              : (job.fallbackBookId || STATE.lastAutoSaved?.id || "");
            const targetBk = STATE.books.find(b => b.id === targetBid);
            if (targetBk) {
              const isNewFromSew = SEW_STATE.done.some(d => d.id === targetBid);
              const needBkCat = Boolean(!targetBk.a || !targetBk.pages || !targetBk.pub);
              const { ai: bAi, localIsbn, catMeta } = await resolveHybridBackCover(frameBlob, {
                title: targetBk.t,
                author: targetBk.a,
                needCatalog: needBkCat,
                allowTitleFallback: false
              });
              const patch = {};
              if (bAi?.desc && (isNewFromSew || !targetBk.desc)) patch.desc = decEnt(bAi.desc).trim();
              else if (catMeta?.desc && !targetBk.desc && !isPollutedDesc(catMeta.desc)) patch.desc = decEnt(catMeta.desc).trim();
              const bestIsbn = localIsbn || bAi?.isbn || catMeta?.isbn || "";
              if (bestIsbn && ((localIsbn && isNewFromSew) || !targetBk.isbn)) patch.isbn = bestIsbn;
              if (!targetBk.a && catMeta?.a) patch.a = decEnt(catMeta.a).trim();
              const bestPub = preferGreekText(catMeta?.pub || "", bAi?.pub || "");
              if (bestPub && !targetBk.pub) patch.pub = decEnt(bestPub).trim();
              if (!targetBk.pages && catMeta?.pages > 0) patch.pages = catMeta.pages;
              if (!targetBk.kw) {
                const mKw = Array.from(new Set(
                  [bAi?.kw, catMeta?.kw].filter(Boolean).join(", ").split(/\s*,\s*/).map(s => decEnt(s).trim()).filter(Boolean)
                )).join(", ").slice(0, 200);
                if (mKw) patch.kw = mKw;
              }
              if ((!targetBk.age || targetBk.age === "all") && !STATE.lockedAddAge && ["ab", "gd", "est"].includes(bAi?.age)) {
                patch.age = bAi.age;
              }
              if (Object.keys(patch).length) {
                await STATE.fbDb.ref(`catalog/${targetBid}`).update(patch);
                syncLocalCatalogPatch(targetBid, patch);
                const dHit = SEW_STATE.done.find(d => d.id === targetBid);
                if (dHit) dHit.hasBack = true;
                addedInRun++;
                showToast(`📖 Οπισθότυπο${localIsbn ? " + Barcode" : ""} στο «${targetBk.t.slice(0, 24)}»!`);
              }
            }
          } catch (e) {}
          SEW_STATE.onUi?.();
          continue;
        }

        try {
          const { ai: rawAi, aiWarn: sewWarn } = await scanCoverWithAi(frameBlob, false);
          const ai = rawAi?.t ? cleanRecEntities(rawAi) : null;
          if (!ai?.t) {
            notifyAiWarn(sewWarn);
            pushFailedSewItem(frameBlob, job?.slotId || "");
            SEW_STATE.onUi?.();
            continue;
          }

          const dup = findDuplicateBook(ai.t, ai.isbn);
          if (dup) {
            const uid = "sd_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
            SEW_STATE.dups.unshift({ uid, slotId: job?.slotId || "", id: dup.id, t: dup.t, code: dup.code, blob: frameBlob, ai, rawAi });
            if (SEW_STATE.dups.length > 8) SEW_STATE.dups.length = 8;
            SEW_STATE.onUi?.();
            continue;
          }

          const entry = await saveAiPhotoAsNewBook(frameBlob, ai, rawAi, SEW_STATE.queue.length > 0);
          if (job?.slotId) SEW_STATE.slotToBookId.set(job.slotId, entry.id);
          SEW_STATE.done.unshift(entry);
          if (SEW_STATE.done.length > 10) SEW_STATE.done.length = 10;
          addedInRun++;
          if (addedInRun % 3 === 0 && SEW_STATE.queue.length > 0) {
            await bumpMetaTs().catch(() => {});
          }
        } catch (e) {
          pushFailedSewItem(frameBlob, job?.slotId || "");
        }
        SEW_STATE.onUi?.();
      }
      if (addedInRun > 0) {
        recordBackupOp(addedInRun);
        await bumpMetaTs().catch(() => {});
        flushLocalCatalogUi();
      }
    } finally {
      SEW_STATE.active = false;
      syncWakeLock();
      SEW_STATE.onUi?.();
    }
  };

  const toggleSewCamera = async (slotEl) => {
    if (!slotEl) return;
    if (STATE.activeScanStream && slotEl.dataset.mode === "sew") {
      stopScanner();
      slotEl.dataset.mode = "";
      slotEl.textContent = "";
      return;
    }
    stopScanner();
    if (!navigator.mediaDevices?.getUserMedia) {
      document.getElementById("adm-ai-photo")?.click();
      return;
    }
  try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1600 }, height: { ideal: 1200 }, frameRate: { ideal: 20, max: 24 } },
        audio: false
      });
      if (!slotEl.isConnected) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      STATE.activeScanStream = stream;
      syncWakeLock();
      slotEl.dataset.mode = "sew";
      const track = stream.getVideoTracks()[0];
      const caps = track?.getCapabilities?.() || {};
      if (Array.isArray(caps.focusMode) && caps.focusMode.includes("continuous")) {
        track.applyConstraints({ advanced: [{ focusMode: "continuous" }] }).catch(() => {});
      }
      slotEl.innerHTML =
        `<div class="dl-scanner-wrap" id="dl-sew-wrap">` +
          `<video id="dl-sew-vid" autoplay playsinline muted></video>` +
          `<div class="dl-scan-hint" id="dl-sew-hint">⚡ Ραπτομηχανή: Βγάλτε Εξώφυλλο (και προαιρετικά γυρίστε για +Οπισθότυπο)!</div>` +
          `<div class="dl-scan-guide" style="inset:10% 18% 22%;border-color:#facc15;"></div>` +
          `<div class="dl-scan-bar">` +
            `<button type="button" class="dl-scan-ctrl is-on" id="dl-sew-snap" style="padding:8px 14px;font-size:12.5px;">📸 Εξώφυλλο</button>` +
            `<button type="button" class="dl-scan-ctrl" id="dl-sew-back" style="padding:8px 11px;font-size:12px;border-color:#f59e0b;color:#fde68a;" title="Γυρίστε το βιβλίο που μόλις βγάλατε για αυτόματη υπόθεση &amp; ISBN">📖 +Οπισθότυπο</button>` +
            (caps.torch ? `<button type="button" class="dl-scan-ctrl" id="dl-sew-torch">🔦</button>` : "") +
            `<button type="button" class="dl-scan-ctrl" id="dl-sew-stop">✕</button>` +
          `</div>` +
        `</div>`;
      const vid = slotEl.querySelector("#dl-sew-vid");
      const hintEl = slotEl.querySelector("#dl-sew-hint");
      vid.srcObject = stream;
      let torchOn = false;
      slotEl.querySelector("#dl-sew-torch")?.addEventListener("click", async (ev) => {
        torchOn = !torchOn;
        try { await track.applyConstraints({ advanced: [{ torch: torchOn }] }); ev.currentTarget.classList.toggle("is-on", torchOn); } catch (e) {}
      });
      slotEl.querySelector("#dl-sew-stop")?.addEventListener("click", () => {
        stopScanner();
        slotEl.dataset.mode = "";
        slotEl.textContent = "";
      });
const captureFrameBlob = (kind, cb) => {
        if (!vid.videoWidth || vid.readyState < 2) { cb(null); return false; }
        const maxSide = kind === "back" ? 1360 : 1440;
        const sc = Math.min(1, maxSide / Math.max(1, vid.videoWidth, vid.videoHeight));
        const cw = Math.max(1, Math.round(vid.videoWidth * sc));
        const ch = Math.max(1, Math.round(vid.videoHeight * sc));
        const cv = document.createElement("canvas");
        cv.width = cw;
        cv.height = ch;
        cv.getContext("2d").drawImage(vid, 0, 0, cw, ch);
        try {
          if (kind === "back") {
            cv.toBlob((blob) => {
              cv.width = cv.height = 0;
              cb(blob || null);
            }, "image/webp", 0.85);
          } else {
            const tsc = Math.min(1, 600 / Math.max(1, cw, ch));
            const tCv = document.createElement("canvas");
            tCv.width = Math.max(1, Math.round(cw * tsc));
            tCv.height = Math.max(1, Math.round(ch * tsc));
            tCv.getContext("2d").drawImage(cv, 0, 0, tCv.width, tCv.height);
            Promise.all([
              new Promise(r => cv.toBlob(r, "image/webp", 0.86)),
              new Promise(r => tCv.toBlob(r, "image/webp", 0.78))
            ]).then(([mainBlob, thumbBlob]) => {
              cv.width = cv.height = 0;
              tCv.width = tCv.height = 0;
              if (mainBlob && thumbBlob) mainBlob._aiThumb = thumbBlob;
              cb(mainBlob || null);
            }).catch(() => {
              cv.width = cv.height = 0;
              tCv.width = tCv.height = 0;
              cb(null);
            });
          }
        } catch (e) {
          cv.width = cv.height = 0;
          cb(null);
        }
        return true;
      };
      const settleSewJob = (entry, blob) => {
        if (blob) {
          entry.blob = blob;
          entry.ready = true;
        } else {
          const qIdx = SEW_STATE.queue.indexOf(entry);
          if (qIdx !== -1) SEW_STATE.queue.splice(qIdx, 1);
        }
        SEW_STATE.onUi?.();
        processSewQueue();
      };
      slotEl.querySelector("#dl-sew-snap")?.addEventListener("click", () => {
        if (!vid.videoWidth || vid.readyState < 2) return;
        const slotId = "sw_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 5);
        const jobEntry = { kind: "front", slotId, blob: null, ready: false };
        SEW_STATE.lastSlotId = slotId;
        SEW_STATE.queue.push(jobEntry);
        captureFrameBlob("front", (blob) => settleSewJob(jobEntry, blob));
        if (navigator.vibrate) navigator.vibrate(22);
        playScanBeep(false);
        const wrap = slotEl.querySelector("#dl-sew-wrap");
        if (wrap) { wrap.style.borderColor = "#10b981"; setTimeout(() => { if (wrap) wrap.style.borderColor = ""; }, 180); }
        if (hintEl) hintEl.textContent = "✅ Εξώφυλλο στην ουρά! Γυρίστε για 📖 +Οπισθότυπο ή βάλτε επόμενο βιβλίο.";
      });
      slotEl.querySelector("#dl-sew-back")?.addEventListener("click", () => {
        if (!vid.videoWidth || vid.readyState < 2) return;
        if (!SEW_STATE.lastSlotId && !STATE.lastAutoSaved?.id) {
          playScanBeep(true);
          showToast("⚠️ Φωτογραφίστε πρώτα το μπροστινό εξώφυλλο!", true);
          return;
        }
        const targetSlotId = SEW_STATE.lastSlotId;
        const fallbackBookId = !targetSlotId ? (STATE.lastAutoSaved?.id || "") : "";
        const backEntry = { kind: "back", targetSlotId, fallbackBookId, blob: null, ready: false };
        SEW_STATE.queue.push(backEntry);
        captureFrameBlob("back", (blob) => settleSewJob(backEntry, blob));
        if (navigator.vibrate) navigator.vibrate(20);
        playScanBeep(false);
        const wrap = slotEl.querySelector("#dl-sew-wrap");
        if (wrap) { wrap.style.borderColor = "#f59e0b"; setTimeout(() => { if (wrap) wrap.style.borderColor = ""; }, 200); }
        if (hintEl) hintEl.textContent = "📖 Οπισθότυπο στην ουρά! Ακουμπήστε το επόμενο βιβλίο.";
      });
    } catch (err) {
      stopScanner();
      document.getElementById("adm-ai-photo")?.click();
    }
  };

 const resolveCanonicalRosterStudent = (cls, rawName) => {
    const trimmed = String(rawName || "").trim();
    if (!trimmed || !cls) return trimmed;
    const targetNorm = norm(trimmed);
    const clsEntries = Object.values(STATE.roster || {}).filter(v => v?.name && v.cls === cls);
    const exact = clsEntries.find(v => norm(v.name) === targetNorm);
    if (exact) return exact.name;
    const fuzzy = clsEntries.filter(v => sameStudentName(v.name, trimmed));
    return fuzzy.length === 1 ? fuzzy[0].name : trimmed;
  };

  const promoteRemainingHoldsToWaitlist = async (bookId, nextAvail) => {
    if (!bookId || nextAvail > 0 || !STATE.fbDb) return;
    const nowCheck = Date.now();
    await Promise.all(Object.entries(STATE.holds || {}).map(([hid, h]) => {
      if (h && h.bookId === bookId && !h.waitlist && isHoldActive(h, nowCheck)) {
        h.waitlist = true;
        return STATE.fbDb.ref(`holds/${hid}/waitlist`).set(true).catch(() => {});
      }
      return Promise.resolve();
    }));
  };

  const refreshBookHoldLock = async (bookId) => {
    if (!bookId || !STATE.fbDb) return;
    const b = STATE.books.find(x => x.id === bookId);
    const activeEntries = Object.entries(STATE.holds || {})
      .filter(([, h]) => h && h.bookId === bookId && !h.waitlist && (!h.ts || calcSchoolHoldExp(h.ts) > Date.now()));
    if (!isBookLoanable(b) || !activeEntries.length) {
      delete STATE.holdLocks[bookId];
      await STATE.fbDb.ref(`holdLocks/${bookId}`).remove().catch(() => {});
    } else {
      const lockMap = {};
      activeEntries.forEach(([hid, h]) => { lockMap[hid] = h.ts || Date.now(); });
      STATE.holdLocks[bookId] = lockMap;
      await STATE.fbDb.ref(`holdLocks/${bookId}`).set(lockMap).catch(() => {});
    }
  };

 const openAdminDrawer = async (initialTab = "add", targetBookId = "") => {
    stopSearchMic();
    const root = document.getElementById("dl-admin-root");
    if (!root) return;
    const mySeq = ++adminOpenSeq;
    root.innerHTML = `<div class="dl-overlay" id="dl-adm-ov"><div class="dl-modal-card" style="text-align:center;padding:32px;">⏳ Φόρτωση Διαχείρισης...</div></div>`;
    pushBackGuard("admin", closeAdminDrawer, getCleanBaseUrl());
    try {
      await ensureFirebaseAdmin();
    } catch (e) {
      if (mySeq === adminOpenSeq) closeAdminDrawer();
      showToast("⚠️ Αδυναμία φόρτωσης Firebase.", true);
      return;
    }
    if (mySeq !== adminOpenSeq) return;

    if (!STATE.adminUser) {
      renderAdminLogin(root, initialTab, targetBookId);
      return;
    }
    syncCountersUI();
    applyFilters();
    await syncAdminPrivateNodes().catch(() => {});
    if (mySeq !== adminOpenSeq) return;
    renderAdminShell(root, initialTab, targetBookId);
  };

const renderAdminLogin = (root, nextTab, targetBookId) => {
    let savedEm = "";
    try { savedEm = localStorage.getItem(LS_KEYS.admEm) || ""; } catch (e) {}
    root.innerHTML =
      `<div class="dl-overlay" id="dl-adm-ov">` +
        `<div class="dl-modal-card" style="max-width:410px;">` +
          `<button type="button" class="dl-close-x" id="dl-adm-x">&times;</button>` +
          `<h2 style="margin:0 0 6px;font-size:19px;font-weight:900;">🔐 Είσοδος Βιβλιοθηκάριου</h2>` +
          `<p style="margin:0 0 14px;font-size:13px;color:var(--text-muted);font-weight:600;">Συνδεθείτε για προσθήκη βιβλίων, σάρωση ISBN & δανεισμούς μαθητών.</p>` +
          `<input type="email" class="dl-inp" id="dl-login-em" autocomplete="username" placeholder="Email εκπαιδευτικού" value="${esc(savedEm)}" style="margin-bottom:9px;">` +
          `<input type="password" class="dl-inp" id="dl-login-pw" autocomplete="current-password" placeholder="Κωδικός πρόσβασης" style="margin-bottom:12px;">` +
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
    const cred = await STATE.fbAuth.signInWithEmailAndPassword(em, pw);
     STATE.adminUser = cred?.user || STATE.fbAuth.currentUser;
        try {
          localStorage.setItem(LS_KEYS.admEm, em);
          localStorage.removeItem(LS_KEYS.admOff);
        } catch (e) {}
        syncCountersUI();
        applyFilters();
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

 const fmtLoansCountSummary = (loansMapOrArr, withPackBooks = false) => {
    const list = Array.isArray(loansMapOrArr) ? loansMapOrArr : Object.values(loansMapOrArr || {});
    let stuCnt = 0, packBooks = 0;
    const packIds = new Set();
    list.forEach(l => {
      if (!l || l.retTs || !l.bookId) return;
      if (l.packId) { packIds.add(l.packId); packBooks++; }
      else stuCnt++;
    });
    const pCnt = packIds.size;
    if (!stuCnt && !pCnt) return "0";
    const parts = [];
    if (stuCnt > 0 || !pCnt) parts.push(`${stuCnt} ${stuCnt === 1 ? "μαθητής" : "μαθητές"}`);
    if (pCnt > 0) parts.push(`${pCnt} ${pCnt === 1 ? "βαλίτσα" : "βαλίτσες"}${withPackBooks ? ` [${packBooks} βιβλ.]` : ""}`);
    return parts.join(" · ");
  };

  const renderAdminShell = (root, activeTab = "add", targetBookId = "") => {
    stopScanner();
    const prevTab = root.querySelector(".dl-adm-tab.is-active")?.dataset.atab || "";
    const keepScroll = prevTab === activeTab && !targetBookId && !STATE.pendingSwapLoan;
    const prevBodyScroll = keepScroll ? (document.getElementById("dl-adm-body")?.scrollTop || 0) : 0;
    const prevBoardScroll = keepScroll ? (document.querySelector("#ln-cls-board .dl-cls-list")?.scrollTop || 0) : 0;
    const loansBadgeTxt = fmtLoansCountSummary(STATE.loans, false);
    const holdsCnt = Object.keys(STATE.holds).length;
    const bkpAlert = getBackupAlertMsg();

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
            `<button type="button" class="dl-adm-tab${activeTab === "loans" ? " is-active" : ""}" data-atab="loans">📖 Δανεισμοί (${esc(loansBadgeTxt)})</button>` +
            `<button type="button" class="dl-adm-tab${activeTab === "holds" ? " is-active" : ""}" data-atab="holds">🎒 Κρατήσεις (${holdsCnt})</button>` +
            `<button type="button" class="dl-adm-tab${activeTab === "tools" ? " is-active" : ""}" data-atab="tools">🖨️ Ετικέτες Α4 &amp; Backup</button>` +
          `</div>` +
          (bkpAlert ? (
            `<div class="dl-bkp-guard" id="dl-bkp-guard">` +
              `<span>💾 ${esc(bkpAlert)}</span>` +
              `<div style="display:flex;gap:6px;">` +
                `<button type="button" class="dl-btn green" id="dl-bkp-now" style="padding:5px 11px;font-size:12px;">📦 Λήψη Backup JSON</button>` +
                `<button type="button" class="dl-btn" id="dl-bkp-snooze" style="padding:5px 9px;font-size:11.5px;">✕ Αργότερα</button>` +
              `</div>` +
            `</div>`
          ) : "") +
          `<div class="dl-adm-body" id="dl-adm-body"></div>` +
        `</div>` +
      `</div>`;

    document.getElementById("dl-adm-ov").addEventListener("click", e => {
      if (e.target.id === "dl-adm-ov" || e.target.closest("#dl-adm-x")) closeAdminDrawer();
    });
document.getElementById("dl-adm-logout").addEventListener("click", async () => {
      try { localStorage.setItem(LS_KEYS.admOff, "1"); } catch (e) {}
      await STATE.fbAuth.signOut();
      STATE.adminUser = null;
      syncCountersUI();
      applyFilters();
      closeAdminDrawer();
      showToast("Αποσυνδεθήκατε.");
    });
   document.getElementById("dl-adm-tabs").addEventListener("click", e => {
      const b = e.target.closest("[data-atab]");
      if (b) renderAdminShell(root, b.dataset.atab, "");
    });
    document.getElementById("dl-bkp-now")?.addEventListener("click", e => exportFullBackupJson(e.currentTarget));
    document.getElementById("dl-bkp-snooze")?.addEventListener("click", () => {
      STATE.bkpSnoozed = true;
      document.getElementById("dl-bkp-guard")?.remove();
    });

  const body = document.getElementById("dl-adm-body");
    if (activeTab === "add") renderTabAddBook(body, targetBookId);
    else if (activeTab === "loans") renderTabLoans(body, targetBookId);
    else if (activeTab === "holds") renderTabHolds(body);
    else renderTabTools(body);
    if (keepScroll) {
      if (prevBodyScroll > 0) body.scrollTop = prevBodyScroll;
      const clsListEl = document.querySelector("#ln-cls-board .dl-cls-list");
      if (clsListEl && prevBoardScroll > 0) clsListEl.scrollTop = prevBoardScroll;
    }
  };
const renderTabAddBook = (body, editBookId, autoDraftAiDesc = false) => {
    const editing = editBookId ? STATE.books.find(b => b.id === editBookId) : null;
    const initAge = editing ? (editing.age || "all") : (STATE.lockedAddAge || "all");
    const initCat = editing?.c || STATE.lastCat || "fairy";
    const initFmt = editing?.fmt || "";
    const initSt = editing?.st || "";
    const initCode = editing?.code || suggestNextCode(initAge !== "all" ? initAge : initCat);
    const maintBooks = STATE.books.filter(b => b.st === "repair" || b.st === "hidden");
  let pendingCoverDataUrl = "";
    let pendingCoverBlob = null;
    let lastRawCoverSource = null;
    let lastDetectedQuad = null;
  revokeActivePreviewUrl();
    let pendingPages = editing?.pages || 0;
    let altCoverState = null;

 const noImgCnt = STATE.books.filter(b => !b.img).length;
    const noDescCnt = STATE.books.filter(needsBookDesc).length;
    const noAgeCnt = STATE.books.filter(b => !b.age || b.age === "all").length;
    const badCodeCnt = STATE.books.filter(hasBookCodeIssue).length;

    body.innerHTML =
      `<div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:8px;">` +
        `<button type="button" class="dl-btn primary" id="adm-btn-cam" style="flex:1 1 auto;">📷 QR / ISBN</button>` +
        `<button type="button" class="dl-btn green" id="adm-btn-sew" style="flex:1 1 auto;" title="Ζωντανή κάμερα χωρίς αναμονή: φωτογραφίζετε εξώφυλλα στη σειρά &amp; καταχωρούνται στο παρασκήνιο!">⚡ Ραπτομηχανή AI</button>` +
        `<label class="dl-btn amber" style="cursor:pointer;margin:0;flex:1 1 auto;" title="Μονή φωτογράφιση εξωφύλλου με AI ανάγνωση">📸 1 Φωτό AI<input type="file" id="adm-ai-photo" accept="image/*" capture="environment" hidden></label>` +
        `<label class="dl-btn" style="cursor:pointer;margin:0;flex:1 1 auto;border-color:var(--accent);color:var(--accent-text);" title="Επιλέξτε 1 ή πολλές φωτογραφίες μαζί από τη Συλλογή">🖼️ Συλλογή<input type="file" id="adm-ai-gallery" accept="image/*" multiple hidden></label>` +
      `</div>` +
      `<div style="display:flex;gap:7px;margin-bottom:9px;">` +
        `<input type="text" class="dl-inp" id="adm-quick-q" placeholder="ISBN, Link QR ή Τίτλος νέου βιβλίου..." style="flex:1 1 auto;min-width:0;">` +
        `<button type="button" class="dl-btn green" id="adm-btn-lookup" style="flex-shrink:0;">🔎 Εύρεση</button>` +
      `</div>` +
    (!editing ? (
        `<div class="dl-agelock-bar${STATE.lockedAddAge ? " has-lock" : ""}" id="adm-agelock-bar">` +
          `<span class="dl-agelock-lbl">${STATE.lockedAddAge ? "🔒" : "🎒"} Τάξη Καταχώρισης:</span>` +
          `<button type="button" class="dl-agelock-btn${!STATE.lockedAddAge ? " is-on" : ""}" data-lock-age="">🔓 Αυτόματα</button>` +
          `<button type="button" class="dl-agelock-btn is-ab${STATE.lockedAddAge === "ab" ? " is-on" : ""}" data-lock-age="ab">🟡 Α'–Β'</button>` +
          `<button type="button" class="dl-agelock-btn is-gd${STATE.lockedAddAge === "gd" ? " is-on" : ""}" data-lock-age="gd">🟢 Γ'–Δ'</button>` +
          `<button type="button" class="dl-agelock-btn is-est${STATE.lockedAddAge === "est" ? " is-on" : ""}" data-lock-age="est">🔵 Ε'–Στ'</button>` +
        `</div>` +
        `<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">` +
          `<label style="display:inline-flex;align-items:center;gap:8px;font-size:12.5px;font-weight:800;padding:6px 11px;border-radius:10px;background:var(--surface-2);border:1px solid var(--brd);cursor:pointer;">` +
            `<input type="checkbox" id="adm-autopilot" ${STATE.autoPilotPhoto ? "checked" : ""} style="width:16px;height:16px;">` +
            `<span>⚡ Αυτόματος Πιλότος (1 Φωτό = Αυτόματη Αποθήκευση)</span>` +
          `</label>` +
          (STATE.lastAutoSaved ? (
            `<div style="display:inline-flex;align-items:center;gap:8px;padding:5px 10px;border-radius:10px;background:#ecfdf5;border:1px solid #10b981;color:#065f46;font-size:12px;font-weight:800;">` +
              `<span>✅ [${esc(STATE.lastAutoSaved.code)}] ${esc(STATE.lastAutoSaved.t.slice(0, 28))}</span>` +
              `<button type="button" class="dl-btn" id="adm-edit-last" style="padding:3px 8px;font-size:11.5px;">✏️ Διόρθωση</button>` +
            `</div>`
          ) : "") +
        `</div>`
      ) : "") +
      `<div id="adm-sew-status"></div>` +
      `<div id="adm-cam-slot"></div>` +
      `<div id="adm-gbooks-slot"></div>` +

      (STATE.books.length ? (
        `<details class="dl-pack-panel" id="adm-qedit-panel" style="margin-bottom:12px;padding:10px 12px;" ${STATE.qEditOpen || badCodeCnt > 0 ? "open" : ""}>` +
          `<summary style="font-size:13px;font-weight:900;cursor:pointer;">🔎 Γρήγορη Επεξεργασία &amp; Έλεγχος Καταλόγου (${STATE.books.length} βιβλία${badCodeCnt ? ` · ⚠️ ${badCodeCnt} κωδικοί` : ""})</summary>` +
          `<div style="margin-top:9px;">` +
            `<input type="search" class="dl-inp" id="adm-qedit-q" value="${esc(STATE.qEditQ)}" placeholder="🔎 Γράψτε τίτλο, συγγραφέα ή κωδικό υπάρχοντος βιβλίου..." style="margin-bottom:7px;padding:8px 11px;font-size:13.5px;">` +
            `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;" id="adm-qedit-chips">` +
              `<button type="button" class="dl-stu-chip${STATE.qEditFlt === "all" ? " is-on" : ""}" data-qflt="all">📚 Όλα (${STATE.books.length})</button>` +
              (badCodeCnt ? `<button type="button" class="dl-stu-chip has-open${STATE.qEditFlt === "badcode" ? " is-on" : ""}" data-qflt="badcode">⚠️ Κωδικοί (${badCodeCnt})</button>` : "") +
              `<button type="button" class="dl-stu-chip${STATE.qEditFlt === "noimg" ? " is-on" : ""}" data-qflt="noimg">🖼️ Χωρίς Εξώφυλλο (${noImgCnt})</button>` +
              `<button type="button" class="dl-stu-chip${STATE.qEditFlt === "nodesc" ? " is-on" : ""}" data-qflt="nodesc">📝 Χωρίς Περίληψη (${noDescCnt})</button>` +
              `<button type="button" class="dl-stu-chip${STATE.qEditFlt === "noage" ? " is-on" : ""}" data-qflt="noage">🎒 Χωρίς Τάξη (${noAgeCnt})</button>` +
              (maintBooks.length ? `<button type="button" class="dl-stu-chip${STATE.qEditFlt === "maint" ? " is-on" : ""}" data-qflt="maint">🛠️ Εκτός/Κρυφά (${maintBooks.length})</button>` : "") +
            `</div>` +
     `<input type="file" id="adm-qcov-file" accept="image/*" capture="environment" hidden>` +
            `<input type="file" id="adm-qback-file" accept="image/*" capture="environment" hidden>` +
            `<div id="adm-qedit-list" style="display:flex;flex-direction:column;gap:5px;max-height:260px;overflow-y:auto;"></div>` +
          `</div>` +
        `</details>`
      ) : "") +

      `<div id="adm-form-card" style="padding:14px;border-radius:16px;background:var(--surface-2);border:1px solid var(--brd);">` +
        `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">` +
          `<div style="font-size:14px;font-weight:900;">${editing ? `✏️ Επεξεργασία: ${esc(editing.t)}` : "📘 Στοιχεία Βιβλίου"}</div>` +
          (editing ? `<button type="button" class="dl-btn primary" id="adm-new-book" style="padding:5px 11px;font-size:12px;">➕ Νέο Βιβλίο</button>` : "") +
        `</div>` +
        `<div class="dl-form-row">` +
          `<div style="display:flex;gap:6px;flex:1 1 180px;min-width:0;">` +
            `<input type="text" class="dl-inp" id="f-title" placeholder="Τίτλος Βιβλίου *" value="${esc(editing?.t || "")}">` +
            `<button type="button" class="dl-btn" data-mic-for="f-title" title="Φωνητική υπαγόρευση τίτλου" style="padding:0 12px;flex-shrink:0;">🎤</button>` +
          `</div>` +
          `<div style="display:flex;gap:6px;flex:1 1 180px;min-width:0;">` +
            `<input type="text" class="dl-inp" id="f-author" placeholder="Συγγραφέας" value="${esc(editing?.a || "")}">` +
            `<button type="button" class="dl-btn" data-mic-for="f-author" title="Φωνητική υπαγόρευση συγγραφέα" style="padding:0 12px;flex-shrink:0;">🎤</button>` +
          `</div>` +
        `</div>` +
        `<div class="dl-form-row">` +
          `<select class="dl-sel" id="f-age">` +
            `<option value="all"${initAge === "all" ? " selected" : ""}>🎒 Όλες οι Τάξεις</option>` +
            `<option value="ab"${initAge === "ab" ? " selected" : ""}>🟡 Α'–Β' Τάξη</option>` +
            `<option value="gd"${initAge === "gd" ? " selected" : ""}>🟢 Γ'–Δ' Τάξη</option>` +
            `<option value="est"${initAge === "est" ? " selected" : ""}>🔵 Ε'–Στ' Τάξη</option>` +
          `</select>` +
          `<select class="dl-sel" id="f-cat">` +
            Object.entries(CAT_META).filter(([k]) => !["ab","gd","est"].includes(k)).map(([k, v]) =>
              `<option value="${k}"${initCat === k ? " selected" : ""}>🏷️ ${esc(v.lbl)}</option>`
            ).join("") +
          `</select>` +
       `<input type="text" class="dl-inp" id="f-code" placeholder="Κωδικός Ραφιού (π.χ. Π-001)" value="${esc(initCode)}">` +
        `</div>` +
        `<div id="f-code-warn" class="dl-hist-box is-warn" style="margin:0 0 9px;" hidden></div>` +
        `<div class="dl-form-row">` +
          `<select class="dl-sel" id="f-fmt">` +
            `<option value=""${!initFmt ? " selected" : ""}>📖 Μορφή: Κανονικό</option>` +
            `<option value="first"${initFmt === "first" ? " selected" : ""}>🔤 Πρώτη Ανάγνωση</option>` +
            `<option value="large"${initFmt === "large" ? " selected" : ""}>🔎 Μεγάλα Γράμματα</option>` +
            `<option value="comic"${initFmt === "comic" ? " selected" : ""}>💬 Κόμικ / Graphic Novel</option>` +
          `</select>` +
         `<input type="number" class="dl-inp" id="f-copies" min="1" max="30" placeholder="Αντίτυπα" value="${editing?.copies || 1}">` +
          `<input type="number" class="dl-inp" id="f-pages" min="0" max="2500" placeholder="Σελίδες" value="${editing?.pages || ""}">` +
          `<input type="text" class="dl-inp" id="f-pub" placeholder="Εκδόσεις" value="${esc(editing?.pub || "")}">` +
         `<input type="text" inputmode="numeric" class="dl-inp" id="f-isbn" placeholder="ISBN" value="${esc(editing?.isbn || "")}">` +
        `</div>` +
        `<div class="dl-form-row" style="align-items:center;">` +
          `<div style="display:flex;gap:8px;align-items:center;min-width:0;">` +
            `<div id="f-cov-prev" style="width:38px;height:52px;border-radius:7px;border:1px solid var(--brd);background:var(--surface);display:flex;align-items:center;justify-content:center;overflow:hidden;flex-shrink:0;font-size:17px;">📖</div>` +
            `<input type="url" class="dl-inp" id="f-img" placeholder="URL Εξωφύλλου (ή επιλέξτε φωτό 👉)" value="${esc(editing?.img?.startsWith("fb:") ? "" : (editing?.img || ""))}">` +
          `</div>` +
        `<div style="display:flex;gap:6px;flex-wrap:wrap;">` +
            `<button type="button" class="dl-btn" id="f-cov-swap" hidden style="flex:1 1 auto;padding:9px 11px;font-size:12px;">🔄 Δική μου φωτό</button>` +
            `<button type="button" class="dl-btn amber" id="f-cov-corners" ${editing?.img ? "" : "hidden"} style="flex:1 1 auto;padding:9px 11px;font-size:12px;" title="Χειροκίνητο ή αυτόματο ίσιωμα 4 γωνιών εξωφύλλου">📐 Γωνίες</button>` +
            `<label class="dl-btn" style="cursor:pointer;margin:0;flex:1 1 auto;" title="Κάμερα ή Συλλογή (με αυτόματο ίσιωμα 4 γωνιών)">📸 Εξώφυλλο / Συλλογή<input type="file" id="f-file" accept="image/*" hidden></label>` +
          `</div>` +
        `</div>` +
      `<div class="dl-form-row">` +
          `<select class="dl-sel" id="f-status">` +
            `<option value=""${!initSt ? " selected" : ""}>🟢 Κατάσταση: Κανονικά στο Ράφι</option>` +
            `<option value="repair"${initSt === "repair" ? " selected" : ""}>🛠️ Σε επιδιόρθωση (Εκτός δανεισμού)</option>` +
            `<option value="hidden"${initSt === "hidden" ? " selected" : ""}>👁️‍🗨️ Προσωρινά Κρυφό από το κοινό</option>` +
          `</select>` +
       `<input type="text" class="dl-inp" id="f-note" placeholder="📝 Εσωτερική σημείωση (μόνο για εσάς, π.χ. λείπει σελ.)" value="${esc(editing?.note || "")}">` +
        `</div>` +
        `<div class="dl-form-row">` +
          `<input type="text" class="dl-inp" id="f-donor" list="dl-donors-dl" placeholder="🎁 Δωρεά από (προαιρετικό — φαίνεται στην καρτέλα)" value="${esc(editing?.donor || "")}">` +
          `<datalist id="dl-donors-dl">${Array.from(new Set(["Σύλλογος Γονέων & Κηδεμόνων", ...STATE.books.map(x => x.donor).filter(Boolean)])).map(dn => `<option value="${esc(dn)}">`).join("")}</datalist>` +
          `<input type="text" class="dl-inp" id="f-kw" placeholder="🔑 Θεματικές λέξεις αναζήτησης (αόρατες στις κάρτες)" value="${esc(editing?.kw || "")}">` +
        `</div>` +
        `<input type="url" class="dl-inp" id="f-ebook" placeholder="Link Ψηφιακού e-Book (προαιρετικό)" value="${esc(editing?.ebook || "")}" style="margin-bottom:9px;">` +
      `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:6px;">` +
          `<span style="font-size:12px;font-weight:800;color:var(--text-muted);">📝 Υπόθεση / Περίληψη (για το «🔊 Άκου την υπόθεση»)</span>` +
          `<div style="display:flex;flex-wrap:wrap;gap:5px;">` +
          `<button type="button" class="dl-btn" id="f-ai-desc-btn" style="padding:5px 10px;font-size:11.5px;border-color:var(--accent);color:var(--accent-text);" title="Δημιουργεί πρόταση 1–2 προτάσεων από τον τίτλο για να την ελέγξετε πριν αποθηκεύσετε">✨ Πρόταση AI από Τίτλο</button>` +
            `<label class="dl-btn amber" style="cursor:pointer;margin:0;padding:5px 10px;font-size:11.5px;" title="Φωτογραφίστε το πίσω μέρος του βιβλίου για αυτολεξεί αντιγραφή υπόθεσης &amp; ISBN">📖 + Φωτό Οπισθότυπου AI<input type="file" id="f-back-file" accept="image/*" capture="environment" hidden></label>` +
            `<label class="dl-btn green" style="cursor:pointer;margin:0;padding:5px 10px;font-size:11.5px;" title="Τοπική ανάγνωση Barcode (15ms) + AI Υπόθεση + Αυτόματη συμπλήρωση Συγγραφέα, Σελίδων &amp; Εκδόσεων από Ελληνικούς Καταλόγους">⚡ Υβριδικό Οπισθότυπο<input type="file" id="f-hyb-back-file" accept="image/*" capture="environment" hidden></label>` +
          `</div>` +
        `</div>` +
        `<div id="f-ai-desc-note" class="dl-hist-box" style="margin:0 0 7px;font-weight:800;" hidden></div>` +
        `<textarea class="dl-ta" id="f-desc" placeholder="Σύντομη περιγραφή (ή πατήστε «✨ Πρόταση AI από Τίτλο» / «📖 + Φωτό Οπισθότυπου AI»)" style="margin-bottom:10px;">${esc(editing?.desc || "")}</textarea>` +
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
    const codeInp = document.getElementById("f-code");
    const swapBtn = document.getElementById("f-cov-swap");
    let codeTouched = Boolean(editing);

  const checkCodeIntegrity = () => {
      const wBox = document.getElementById("f-code-warn");
      if (!wBox) return;
      const cVal = codeInp.value.trim();
      if (!cVal) { wBox.hidden = true; return; }
      const conflict = findCodeConflict(cVal, editing?.id || "");
      if (conflict) {
        const sug = suggestNextCode(ageSel.value !== "all" ? ageSel.value : catSel.value);
        wBox.hidden = false;
        wBox.innerHTML =
          `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:7px;">` +
            `<span>⛔ Ο κωδικός <strong>${esc(cVal)}</strong> ανήκει ήδη στο «${esc(conflict.t)}»!</span>` +
            `<button type="button" class="dl-btn amber" id="f-fix-code" data-sug="${esc(sug)}" style="padding:4px 10px;font-size:11.5px;">✨ Πάρε ${esc(sug)}</button>` +
          `</div>`;
        wBox.querySelector("#f-fix-code")?.addEventListener("click", (ev) => {
          codeInp.value = ev.currentTarget.dataset.sug;
          codeTouched = false;
          checkCodeIntegrity();
        });
        return;
      }
      const mism = detectCodeMismatch(cVal, ageSel.value, catSel.value);
      if (mism) {
        wBox.hidden = false;
        wBox.innerHTML =
          `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:7px;">` +
            `<span>⚠️ Το πρόθεμα <strong>${esc(cVal)}</strong> είναι «${esc(mism.ownerLbl)}» — δεν ταιριάζει με την επιλεγμένη Τάξη/Κατηγορία!</span>` +
            `<button type="button" class="dl-btn amber" id="f-fix-code" data-sug="${esc(mism.suggested)}" style="padding:4px 10px;font-size:11.5px;">✨ Αλλαγή σε ${esc(mism.suggested)}</button>` +
          `</div>`;
        wBox.querySelector("#f-fix-code")?.addEventListener("click", (ev) => {
          codeInp.value = ev.currentTarget.dataset.sug;
          codeTouched = false;
          checkCodeIntegrity();
        });
        return;
      }
      wBox.hidden = true;
    };

   codeInp.addEventListener("input", () => {
      codeTouched = codeInp.value.trim().length > 0;
      checkCodeIntegrity();
    });
    codeInp.addEventListener("blur", () => {
      const fmtC = formatShelfCodeInput(codeInp.value);
      if (fmtC !== codeInp.value) {
        codeInp.value = fmtC;
        checkCodeIntegrity();
      }
    });
    const refreshAutoCode = () => {
      if (!editing && !codeTouched) {
        codeInp.value = suggestNextCode(ageSel.value !== "all" ? ageSel.value : catSel.value);
      }
      checkCodeIntegrity();
    };
  ageSel.addEventListener("change", refreshAutoCode);
    catSel.addEventListener("change", refreshAutoCode);
    checkCodeIntegrity();

    document.getElementById("adm-agelock-bar")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-lock-age]");
      if (!btn) return;
      const raw = btn.dataset.lockAge;
      const nextLock = (raw && raw === STATE.lockedAddAge) ? "" : raw;
      setLockedAddAge(nextLock);
      const bar = document.getElementById("adm-agelock-bar");
      bar?.classList.toggle("has-lock", Boolean(nextLock));
      const lbl = bar?.querySelector(".dl-agelock-lbl");
      if (lbl) lbl.textContent = `${nextLock ? "🔒" : "🎒"} Τάξη Καταχώρισης:`;
      bar?.querySelectorAll("[data-lock-age]").forEach(b => b.classList.toggle("is-on", b.dataset.lockAge === nextLock));
      if (!editing) {
        ageSel.value = nextLock || "all";
        codeTouched = false;
        refreshAutoCode();
      }
      showToast(nextLock
        ? `🔒 Κλειδώθηκε μόνιμα σε: ${CAT_META[nextLock]?.lbl || nextLock} (μέχρι να το αλλάξετε)!`
        : "🔓 Αυτόματος εντοπισμός τάξης.");
    });

    document.getElementById("adm-new-book")?.addEventListener("click", () => renderTabAddBook(body, ""));

let runHybridBackOnForm = null;
    const paintSewStatus = () => {
      const sBox = document.getElementById("adm-sew-status");
      if (!sBox) return;
      const inFlight = SEW_STATE.queue.length + (SEW_STATE.active ? 1 : 0);
      const failCnt = SEW_STATE.failedItems.length;
      if (!inFlight && !SEW_STATE.done.length && !SEW_STATE.dups.length && !failCnt) {
        sBox.textContent = "";
        return;
      }
      sBox.innerHTML =
        `<div class="dl-sew-bar">` +
          `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">` +
            `<span>⚡ Ραπτομηχανή AI: ${inFlight ? `<strong>${inFlight} στην ουρά...</strong> · ` : ""}✅ <strong>${SEW_STATE.done.length}</strong> καταχωρίστηκαν${failCnt ? ` · ⚠️ ${failCnt} προς διάσωση` : ""}</span>` +
            (!inFlight ? `<button type="button" class="dl-btn" id="sew-clr-bar" style="padding:2px 8px;font-size:11px;">✕</button>` : "") +
          `</div>` +
          (SEW_STATE.done.length ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:6px;">` +
            SEW_STATE.done.slice(0, 6).map(d => `<button type="button" class="dl-btn" data-sew-edit="${d.id}" style="padding:3px 8px;font-size:11px;">✏️ ${d.hasBack ? "📖 " : ""}[${esc(d.code)}] ${esc(d.t.slice(0, 20))}</button>`).join("") +
          `</div>` : "") +
          (SEW_STATE.dups.length ? `<div style="display:flex;flex-direction:column;gap:5px;margin-top:6px;padding-top:6px;border-top:1px solid #a7f3d0;color:#92400e;">` +
            SEW_STATE.dups.map(d =>
              `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:5px;font-size:11.5px;">` +
                `<span>📚 Υπάρχει «<strong>${esc(d.t.slice(0, 22))}</strong>» [${esc(d.code)}]:</span>` +
                `<button type="button" class="dl-btn amber" data-sew-plus="${esc(d.uid)}" style="padding:3px 8px;font-size:11px;">➕ +1 Αντίτυπο</button>` +
                `<button type="button" class="dl-btn green" data-sew-newed="${esc(d.uid)}" style="padding:3px 8px;font-size:11px;">🆕 Νέα Έκδοση</button>` +
              `</div>`
            ).join("") +
          `</div>` : "") +
          (failCnt ? `<div class="dl-sew-fails">` +
            SEW_STATE.failedItems.map(f =>
              `<div class="dl-sew-fail-card">` +
                `<img src="${esc(f.thumb)}" alt="">` +
                (f.backBlob ? `<span title="Περιλαμβάνει και τη λήψη του οπισθότυπου" style="font-size:11px;font-weight:900;">+📖</span>` : "") +
                `<button type="button" class="dl-btn amber" data-sew-retry="${esc(f.uid)}" style="padding:3px 7px;font-size:11px;">🔄 Ξανά</button>` +
                `<button type="button" class="dl-btn" data-sew-manual="${esc(f.uid)}" style="padding:3px 7px;font-size:11px;">✍️ Τίτλος</button>` +
              `</div>`
            ).join("") +
          `</div>` : "") +
        `</div>`;
      sBox.querySelector("#sew-clr-bar")?.addEventListener("click", () => {
        SEW_STATE.failedItems.forEach(f => { if (f.thumb) URL.revokeObjectURL(f.thumb); });
        SEW_STATE.done = []; SEW_STATE.dups = []; SEW_STATE.failedItems = [];
        paintSewStatus();
      });
      sBox.querySelectorAll("[data-sew-edit]").forEach(b => b.addEventListener("click", () => renderTabAddBook(body, b.dataset.sewEdit)));
      sBox.querySelectorAll("[data-sew-plus]").forEach(b => b.addEventListener("click", async () => {
        const item = SEW_STATE.dups.find(x => x.uid === b.dataset.sewPlus);
        const dup = item ? getBook(item.id) : null;
        if (!dup) return;
        b.disabled = true;
        const extra = {};
        if (!dup.desc && item.ai?.desc) extra.desc = item.ai.desc;
        if (!dup.isbn && item.ai?.isbn) extra.isbn = item.ai.isbn;
        if (!dup.a && item.ai?.a) extra.a = item.ai.a;
        if (!dup.pub && item.ai?.pub) extra.pub = item.ai.pub;
        if (!dup.pages && item.ai?.pages > 0) extra.pages = item.ai.pages;
        if (!dup.kw && item.ai?.kw) extra.kw = item.ai.kw;
        const totalC = await incrementBookCopy(dup, extra);
        SEW_STATE.dups = SEW_STATE.dups.filter(x => x.uid !== item.uid);
        paintSewStatus();
        showToast(`✅ Τα αντίτυπα του «${dup.t}» έγιναν ${totalC}!`);
      }));
      sBox.querySelectorAll("[data-sew-newed]").forEach(b => b.addEventListener("click", async () => {
        const item = SEW_STATE.dups.find(x => x.uid === b.dataset.sewNewed);
        if (!item?.blob || !item.ai) return;
        b.disabled = true; b.textContent = "⏳...";
        const entry = await saveAiPhotoAsNewBook(item.blob, item.ai, item.rawAi, false);
        await bumpMetaTs();
        SEW_STATE.dups = SEW_STATE.dups.filter(x => x.uid !== item.uid);
        SEW_STATE.done.unshift(entry);
        paintSewStatus();
        refreshAutoCode();
        showToast(`🆕 Καταχωρίστηκε ως νέα έκδοση: [${entry.code}] ${entry.t}`);
      }));
      sBox.querySelectorAll("[data-sew-retry]").forEach(b => b.addEventListener("click", () => {
        const idx = SEW_STATE.failedItems.findIndex(x => x.uid === b.dataset.sewRetry);
        if (idx === -1) return;
        const [fItem] = SEW_STATE.failedItems.splice(idx, 1);
        if (fItem.thumb) URL.revokeObjectURL(fItem.thumb);
        const retrySlotId = fItem.slotId || ("sw_r_" + Date.now());
        SEW_STATE.queue.push({ kind: "front", slotId: retrySlotId, blob: fItem.blob, ready: true });
        if (fItem.backBlob) {
          SEW_STATE.queue.push({ kind: "back", targetSlotId: retrySlotId, blob: fItem.backBlob, ready: true });
        }
        paintSewStatus();
        processSewQueue();
      }));
      sBox.querySelectorAll("[data-sew-manual]").forEach(b => b.addEventListener("click", async () => {
        const idx = SEW_STATE.failedItems.findIndex(x => x.uid === b.dataset.sewManual);
        if (idx === -1) return;
        const [fItem] = SEW_STATE.failedItems.splice(idx, 1);
        if (fItem.thumb) URL.revokeObjectURL(fItem.thumb);
        stopScanner();
        const camSlot = document.getElementById("adm-cam-slot");
        if (camSlot) { camSlot.dataset.mode = ""; camSlot.textContent = ""; }
        paintSewStatus();
        lastRawCoverSource = fItem.blob;
        const { blob: cropped, quad } = await extractBookCoverBlob(fItem.blob, null);
        lastDetectedQuad = quad;
        if (cropped) {
          pendingCoverBlob = cropped;
          pendingCoverDataUrl = "";
          document.getElementById("f-img").value = "";
          paintCoverPreview(URL.createObjectURL(cropped), true);
        }
        document.getElementById("adm-form-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
        if (fItem.backBlob && typeof runHybridBackOnForm === "function") {
          await runHybridBackOnForm(fItem.backBlob);
        }
        if (!document.getElementById("f-title")?.value.trim()) {
          document.getElementById("f-title")?.focus();
          showToast(fItem.backBlob
            ? "📸 Εξώφυλλο & οπισθότυπο φορτώθηκαν — γράψτε ή πείτε στο 🎤 τον τίτλο!"
            : "📸 Το εξώφυλλο φορτώθηκε στη φόρμα — γράψτε ή πείτε στο 🎤 τον τίτλο!");
        }
      }));
    };
    SEW_STATE.onUi = () => {
      if (!body.isConnected) { SEW_STATE.onUi = null; return; }
      paintSewStatus();
      refreshAutoCode();
    };
    paintSewStatus();

 const qPanel = document.getElementById("adm-qedit-panel");
    const qInp = document.getElementById("adm-qedit-q");
    const qList = document.getElementById("adm-qedit-list");
    const qCovInp = document.getElementById("adm-qcov-file");
    const qBackInp = document.getElementById("adm-qback-file");
    let qCovTargetId = "";
    let qBackTargetId = "";

    const paintQuickEditList = () => {
      if (!qList) return;
      const noImgBtn = document.querySelector('#adm-qedit-chips [data-qflt="noimg"]');
      if (noImgBtn) noImgBtn.textContent = `🖼️ Χωρίς Εξώφυλλο (${STATE.books.filter(b => !b.img).length})`;
      const noAgeBtn = document.querySelector('#adm-qedit-chips [data-qflt="noage"]');
      if (noAgeBtn) noAgeBtn.textContent = `🎒 Χωρίς Τάξη (${STATE.books.filter(b => !b.age || b.age === "all").length})`;
    const noDescBtn = document.querySelector('#adm-qedit-chips [data-qflt="nodesc"]');
      if (noDescBtn) noDescBtn.textContent = `📝 Χωρίς Περίληψη (${STATE.books.filter(needsBookDesc).length})`;
      const badBtn = document.querySelector('#adm-qedit-chips [data-qflt="badcode"]');
      if (badBtn) badBtn.textContent = `⚠️ Κωδικοί (${STATE.books.filter(hasBookCodeIssue).length})`;

    const flt = STATE.qEditFlt;
      const qTks = expandQueryTokens(STATE.qEditQ);
      if (!qTks.length && !STATE.query && descSearchMem.size) clearDescSearchMem();
      const hits = STATE.books.filter(b => {
        if (flt === "noimg" && b.img) return false;
        if (flt === "nodesc" && !needsBookDesc(b)) return false;
        if (flt === "noage" && b.age && b.age !== "all") return false;
        if (flt === "badcode" && !hasBookCodeIssue(b)) return false;
        if (flt === "maint" && !b.st) return false;
        if (qTks.length && !matchBookQueryRank(b, qTks, true)) return false;
        return true;
      });
     if (!hits.length) {
        qList.innerHTML = `<div style="font-size:12px;color:var(--text-muted);padding:6px 2px;font-weight:700;">Κανένα βιβλίο σε αυτό το φίλτρο.</div>`;
        return;
      }
      const lim = Math.max(14, STATE.qEditLim || 14);
      const remCnt = Math.max(0, hits.length - lim);
      const prevQScroll = qList.scrollTop;
      qList.innerHTML = hits.slice(0, lim).map(b =>
        `<div class="dl-qedit-row">` +
          `<span style="min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">` +
            `${b.st ? (b.st === "hidden" ? "👁️‍🗨️ " : "🛠️ ") : (hasBookCodeIssue(b) ? "⚠️ " : "")}` +
            `<strong>[${esc(b.code || "-")}]</strong> ${esc(b.t)}${b.a ? ` — <span style="color:var(--text-muted);">${esc(b.a)}</span>` : ""}` +
          `</span>` +
          `<div class="dl-qage-grp" title="Αστραπιαία ανάθεση τάξης με 1 πάτημα">` +
            `<button type="button" class="dl-qage-btn is-ab${b.age === "ab" ? " is-on" : ""}" data-qbid="${b.id}" data-qage="ab">ΑΒ</button>` +
            `<button type="button" class="dl-qage-btn is-gd${b.age === "gd" ? " is-on" : ""}" data-qbid="${b.id}" data-qage="gd">ΓΔ</button>` +
            `<button type="button" class="dl-qage-btn is-est${b.age === "est" ? " is-on" : ""}" data-qbid="${b.id}" data-qage="est">ΕΣΤ</button>` +
          `</div>` +
        (!b.img ? `<button type="button" class="dl-btn primary" data-qcov="${b.id}" title="1-Tap Φωτό Εξωφύλλου (με αυτόματο ίσιωμα 4 γωνιών)" style="padding:4px 7px;font-size:11px;flex-shrink:0;">📸${flt === "noimg" ? " +Εξώφ." : ""}</button>` : "") +
          (needsBookDesc(b)
            ? `<button type="button" class="dl-btn" data-qaidesc="${b.id}" title="${isPollutedDesc(b.desc) ? "Καθαρισμός διαφημιστικού κειμένου &amp; πρόταση AI με έγκριση" : "Πρόταση περίληψης AI από τίτλο με έλεγχο στη φόρμα"}" style="padding:4px 7px;font-size:11px;flex-shrink:0;border-color:var(--accent);">${isPollutedDesc(b.desc) ? "🧹" : "✨"}${flt === "nodesc" ? " AI" : ""}</button>` +
              `<button type="button" class="dl-btn amber" data-qback="${b.id}" title="1-Tap Φωτό Οπισθότυπου AI για αυτόματη περίληψη" style="padding:4px 7px;font-size:11px;flex-shrink:0;">📖${flt === "nodesc" ? " +Οπισθ." : ""}</button>`
            : "") +
          `<button type="button" class="dl-btn" data-qopen="${b.id}" style="padding:4px 8px;font-size:11.5px;flex-shrink:0;">✏️</button>` +
        `</div>`
      ).join("") + (remCnt > 0
        ? `<button type="button" class="dl-btn" id="adm-qedit-more" style="padding:6px 10px;font-size:11.5px;width:100%;">➕ Εμφάνιση περισσότερων (+${Math.min(20, remCnt)} από ${remCnt} ακόμα)</button>`
        : "");
    if (prevQScroll > 0) qList.scrollTop = prevQScroll;
    };

    qList?.addEventListener("click", async (e) => {
      if (e.target.closest("#adm-qedit-more")) {
        STATE.qEditLim = Math.max(14, STATE.qEditLim || 14) + 20;
        paintQuickEditList();
        return;
      }
      const ageBtn = e.target.closest("[data-qage]");
      if (ageBtn) {
        const bk = getBook(ageBtn.dataset.qbid);
        if (!bk) return;
        const nextAge = bk.age === ageBtn.dataset.qage ? "all" : ageBtn.dataset.qage;
        const patch = { age: nextAge };
        if (!bk.code || ((bk.prn || 0) === 0 && detectCodeMismatch(bk.code, nextAge, bk.c))) {
          patch.code = suggestNextCode(nextAge !== "all" ? nextAge : bk.c);
        }
        ageBtn.disabled = true;
        await STATE.fbDb.ref(`catalog/${bk.id}`).update(patch);
        syncLocalCatalogPatch(bk.id, patch);
        recordBackupOp(1);
        await bumpMetaTs();
        paintQuickEditList();
        refreshAutoCode();
        showToast(`🎒 [${patch.code || bk.code}] → ${CAT_META[nextAge]?.lbl || "Όλες οι Τάξεις"}`);
        return;
      }
      const covBtn = e.target.closest("[data-qcov]");
      if (covBtn) {
        qCovTargetId = covBtn.dataset.qcov;
        qCovInp?.click();
        return;
      }
      const backBtn = e.target.closest("[data-qback]");
      if (backBtn) {
        qBackTargetId = backBtn.dataset.qback;
        qBackInp?.click();
        return;
      }
    const aiDescBtn = e.target.closest("[data-qaidesc]");
      if (aiDescBtn) {
        renderTabAddBook(body, aiDescBtn.dataset.qaidesc, true);
        return;
      }
      const openBtn = e.target.closest("[data-qopen]");
      if (openBtn) {
        renderTabAddBook(body, openBtn.dataset.qopen);
        document.getElementById("adm-form-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });

    const saveQuickCoverBlob = async (targetId, blobToUpload) => {
      const curBk = STATE.books.find(x => x.id === targetId);
      if (!curBk || !blobToUpload) return null;
      const wideVal = blobToUpload._wide;
      const up = await uploadCoverBlob(blobToUpload);
      let imgVal = up.remoteUrl || "";
      if (!imgVal && up.dataUrl) {
        await STATE.fbDb.ref(`covers/${curBk.id}`).set({ data: up.dataUrl });
        coverMem.set(curBk.id, up.dataUrl);
        imgVal = `fb:${curBk.id}`;
      }
      if (!imgVal) throw new Error("UPLOAD_FAIL");

      const oldImg = curBk.img || "";
      const patch = { img: imgVal, ...(wideVal !== undefined ? { wide: wideVal } : {}) };
      await STATE.fbDb.ref(`catalog/${curBk.id}`).update(patch);
      if (oldImg && oldImg !== imgVal) {
        if (oldImg.startsWith("fb:")) STATE.fbDb.ref(`covers/${curBk.id}`).remove().catch(() => {});
        else deleteGithubCover(oldImg);
      }
      syncLocalCatalogPatch(curBk.id, patch);
      recordBackupOp(1);
      await bumpMetaTs();
      if (editing?.id === curBk.id) {
        pendingCoverBlob = null;
        pendingCoverDataUrl = "";
        const fImgEl = document.getElementById("f-img");
        if (fImgEl) fImgEl.value = imgVal.startsWith("fb:") ? "" : imgVal;
        paintCoverPreview(imgVal);
      }
      paintQuickEditList();
      return STATE.books.find(x => x.id === targetId) || curBk;
    };

    qCovInp?.addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      e.target.value = "";
      const targetId = qCovTargetId;
      qCovTargetId = "";
      const bk = targetId ? STATE.books.find(x => x.id === targetId) : null;
      if (!f || !bk) return;

      stopScanner();
      batchPhotoBusy = true;
      syncWakeLock();
      const rowBtn = qList?.querySelector(`[data-qcov="${bk.id}"]`);
      if (rowBtn) { rowBtn.disabled = true; rowBtn.textContent = "⏳"; }
      const slot = document.getElementById("adm-gbooks-slot");
      if (slot) slot.innerHTML = `<div class="dl-lookup-status">📸 Αυτόματο ίσιωμα 4 γωνιών &amp; αποθήκευση εξωφύλλου για «<strong>${esc(bk.t)}</strong>»...</div>`;

      try {
        const { ai: cropAi } = await scanCoverWithAi(f, true);
        const { blob: croppedBlob, quad } = await extractBookCoverBlob(f, cropAi);
        if (!croppedBlob) throw new Error("CROP_FAIL");
        const savedBk = await saveQuickCoverBlob(bk.id, croppedBlob);
        if (slot) slot.textContent = "";
        if (savedBk) {
          showToast(
            `📸 Αποθηκεύτηκε εξώφυλλο για [${savedBk.code || "-"}] «${savedBk.t.slice(0, 22)}»!`,
            false,
            "📐 Γωνίες",
            () => {
              openCornerCropModal(f, quad, async (warpedBlob) => {
                await Promise.resolve();
                batchPhotoBusy = true;
                syncWakeLock();
                showToast("⏳ Αποθήκευση διορθωμένου εξωφύλλου στο CDN...");
                try {
                  await saveQuickCoverBlob(savedBk.id, warpedBlob);
                  showToast(`✂️ Το διορθωμένο εξώφυλλο αποθηκεύτηκε στο [${savedBk.code || "-"}]!`);
                } catch (err2) {
                  showToast("⚠️ Σφάλμα αποθήκευσης διορθωμένου εξωφύλλου.", true);
                } finally {
                  batchPhotoBusy = false;
                  syncWakeLock();
                }
              });
            }
          );
        }
      } catch (err) {
        if (slot) slot.textContent = "";
        paintQuickEditList();
        showToast("⚠️ Αδυναμία επεξεργασίας ή ανεβάσματος εξωφύλλου.", true);
      } finally {
        batchPhotoBusy = false;
        syncWakeLock();
      }
    });

  qBackInp?.addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      e.target.value = "";
      const bk = qBackTargetId ? STATE.books.find(x => x.id === qBackTargetId) : null;
      qBackTargetId = "";
      if (!f || !bk) return;
      stopScanner();
      batchPhotoBusy = true;
      syncWakeLock();
      const rowBtn = qList?.querySelector(`[data-qback="${bk.id}"]`);
      if (rowBtn) { rowBtn.disabled = true; rowBtn.textContent = "⏳"; }
      const slot = document.getElementById("adm-gbooks-slot");
      if (slot) slot.innerHTML = `<div class="dl-lookup-status">⚡ Υβριδική ανάγνωση οπισθότυπου &amp; Barcode για «<strong>${esc(bk.t)}</strong>»...</div>`;
      try {
        const needCat = Boolean(!bk.a || !bk.pub || !bk.pages || !bk.img);
        const { ai, aiWarn, localIsbn, catMeta } = await resolveHybridBackCover(f, {
          title: bk.t,
          author: bk.a,
          needCatalog: needCat,
          allowTitleFallback: true,
          onBarcode: (code) => {
            if (slot) slot.innerHTML = `<div class="dl-lookup-status">⚡ Βρέθηκε Barcode <strong>${esc(code)}</strong>! Ταυτόχρονη AI υπόθεση &amp; άντληση στοιχείων...</div>`;
          }
        });
        const patch = {};
        if (ai?.desc) patch.desc = decEnt(ai.desc).trim();
        else if (catMeta?.desc && needsBookDesc(bk) && !isPollutedDesc(catMeta.desc)) patch.desc = decEnt(catMeta.desc).trim();
        const bestIsbn = localIsbn || ai?.isbn || catMeta?.isbn || "";
        if (bestIsbn && !bk.isbn) patch.isbn = bestIsbn;
        if (!bk.a && catMeta?.a) patch.a = decEnt(catMeta.a).trim();
        const bestPub = preferGreekText(catMeta?.pub || "", ai?.pub || "");
        if (bestPub && !bk.pub) patch.pub = decEnt(bestPub).trim();
        if (!bk.pages && catMeta?.pages > 0) patch.pages = catMeta.pages;
        if (!bk.kw) {
          const mKw = Array.from(new Set(
            [ai?.kw, catMeta?.kw].filter(Boolean).join(", ").split(/\s*,\s*/).map(s => decEnt(s).trim()).filter(Boolean)
          )).join(", ").slice(0, 200);
          if (mKw) patch.kw = mKw;
        }
        if ((!bk.age || bk.age === "all") && ["ab", "gd", "est"].includes(ai?.age)) {
          patch.age = ai.age;
        }
        if (!bk.img && catMeta?.img && (await probeImgOk(catMeta.img, 2600))) {
          if (slot) slot.innerHTML = `<div class="dl-lookup-status">🖼️ Μετατροπή εξωφύλλου καταλόγου σε WebP στο CDN...</div>`;
          const mir = await mirrorExternalCoverToCdn(catMeta.img);
          patch.img = mir.url;
          if (mir.wide !== undefined) patch.wide = mir.wide;
        }
        if (slot) slot.textContent = "";
        if (!Object.keys(patch).length) {
          paintQuickEditList();
          if (!notifyAiWarn(aiWarn)) {
            showToast("🔍 Δεν εντοπίστηκε Barcode ή νέα στοιχεία στο οπισθότυπο — δοκιμάστε λίγο πιο κοντά.", true);
          }
          return;
        }
        if (localIsbn) playScanBeep(false);
        await STATE.fbDb.ref(`catalog/${bk.id}`).update(patch);
        syncLocalCatalogPatch(bk.id, patch);
        recordBackupOp(1);
        await bumpMetaTs();
        paintQuickEditList();
        const addedTags = [];
        if (patch.desc) addedTags.push("Υπόθεση");
        if (patch.isbn) addedTags.push("ISBN");
        if (patch.a || patch.pages || patch.pub) addedTags.push("Στοιχεία Καταλόγου");
        if (patch.img) addedTags.push("Εξώφυλλο CDN");
        showToast(`⚡ [${bk.code || "-"}]: Αποθηκεύτηκε ${addedTags.join(" + ") || "ενημέρωση"}!`);
      } finally {
        batchPhotoBusy = false;
        syncWakeLock();
      }
    });
   qPanel?.addEventListener("toggle", () => { STATE.qEditOpen = qPanel.open; });
    qInp?.addEventListener("input", () => {
      STATE.qEditQ = qInp.value;
      STATE.qEditLim = 14;
      if (qList) qList.scrollTop = 0;
      paintQuickEditList();
    }, { passive: true });
    document.getElementById("adm-qedit-chips")?.addEventListener("click", (e) => {
      const chip = e.target.closest("[data-qflt]");
      if (!chip) return;
      STATE.qEditFlt = chip.dataset.qflt;
      STATE.qEditLim = 14;
      if (qList) qList.scrollTop = 0;
      document.querySelectorAll("#adm-qedit-chips [data-qflt]").forEach(c => c.classList.toggle("is-on", c === chip));
      paintQuickEditList();
    });
    paintQuickEditList();
    const checkAndRenderDupBanner = () => {
      if (editing) return null;
      const tVal = document.getElementById("f-title")?.value.trim() || "";
      const iVal = document.getElementById("f-isbn")?.value.trim() || "";
      const dup = findDuplicateBook(tVal, iVal);
      const slot = document.getElementById("adm-gbooks-slot");
      if (!dup || !slot) return dup;
      slot.innerHTML =
        `<div class="dl-lookup-status" style="background:#fffbeb;color:#92400e;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">` +
          `<span>📚 Το «${esc(dup.t)}» υπάρχει ήδη (${esc(dup.code)} · ${dup.copies} αντίτ.)!</span>` +
          `<div style="display:flex;gap:6px;">` +
            `<button type="button" class="dl-btn green" id="adm-dup-plus1" style="padding:5px 10px;font-size:12px;">➕ +1 Αντίτυπο (${dup.copies + 1})</button>` +
            `<button type="button" class="dl-btn" id="adm-dup-open" style="padding:5px 10px;font-size:12px;">✏️ Άνοιγμα</button>` +
          `</div>` +
        `</div>`;
   document.getElementById("adm-dup-plus1")?.addEventListener("click", async (ev) => {
        ev.currentTarget.disabled = true;
        const totalC = await incrementBookCopy(dup);
        showToast(`✅ Τα αντίτυπα του «${dup.t}» έγιναν ${totalC}!`);
        renderTabAddBook(body, "");
      });
      document.getElementById("adm-dup-open")?.addEventListener("click", () => renderTabAddBook(body, dup.id));
      return dup;
    };

    document.getElementById("f-title").addEventListener("blur", checkAndRenderDupBanner);
    document.getElementById("f-isbn").addEventListener("blur", checkAndRenderDupBanner);

  const cornersBtn = document.getElementById("f-cov-corners");
    const paintCoverPreview = (srcUrl, isObjUrl = false) => {
      if (activePreviewObjUrl && activePreviewObjUrl !== srcUrl) {
        URL.revokeObjectURL(activePreviewObjUrl);
        activePreviewObjUrl = "";
      }
      if (isObjUrl) activePreviewObjUrl = srcUrl;
      if (cornersBtn) cornersBtn.hidden = !Boolean(srcUrl || lastRawCoverSource || pendingCoverBlob);
      const box = document.getElementById("f-cov-prev");
      if (!box) return;
      box.textContent = "";
      if (!srcUrl) { box.textContent = "📖"; return; }
      const im = document.createElement("img");
      im.style.cssText = "width:100%;height:100%;object-fit:contain;";
      attachCoverFallback(im, () => { box.textContent = "📖"; });
  if (srcUrl.startsWith("fb:")) observeLazyCover(im, srcUrl.slice(3), true);
      else {
        const pSrc = toPreviewImgSrc(srcUrl);
        if (pSrc.startsWith(CLOUD_WORKER)) im.crossOrigin = "anonymous";
        im.src = pSrc;
      }
      box.appendChild(im);
    };
    if (editing?.img) paintCoverPreview(editing.img);

 cornersBtn?.addEventListener("click", () => {
      const fImgVal = document.getElementById("f-img").value.trim();
      const useFactoryNow = Boolean(altCoverState?.usingFactory && fImgVal);
      const srcToEdit = useFactoryNow
        ? fImgVal
        : (lastRawCoverSource || pendingCoverBlob || fImgVal || editing?.img || "");
      if (!srcToEdit) return;
      openCornerCropModal(srcToEdit, useFactoryNow ? null : lastDetectedQuad, (warpedBlob, usedQuad) => {
        if (!useFactoryNow) lastDetectedQuad = usedQuad;
        pendingCoverBlob = warpedBlob;
        pendingCoverDataUrl = "";
        document.getElementById("f-img").value = "";
        if (altCoverState) {
          if (!useFactoryNow) altCoverState.myBlob = warpedBlob;
          altCoverState.usingFactory = false;
          if (swapBtn) swapBtn.textContent = "🌐 Εξώφυλλο Καταλόγου";
        }
        paintCoverPreview(URL.createObjectURL(warpedBlob), true);
      });
    });

    document.getElementById("f-img").addEventListener("input", e => {
      pendingCoverDataUrl = "";
      pendingCoverBlob = null;
      lastRawCoverSource = null;
      lastDetectedQuad = null;
      altCoverState = null;
      if (swapBtn) swapBtn.hidden = true;
      paintCoverPreview(e.target.value.trim());
    });

 swapBtn?.addEventListener("click", () => {
      if (!altCoverState) return;
      if (altCoverState.usingFactory) {
        pendingCoverBlob = altCoverState.myBlob || null;
        pendingCoverDataUrl = "";
        document.getElementById("f-img").value = "";
        if (pendingCoverBlob) paintCoverPreview(URL.createObjectURL(pendingCoverBlob), true);
        altCoverState.usingFactory = false;
        swapBtn.textContent = "🌐 Εξώφυλλο Καταλόγου";
        showToast("📸 Επιλέχθηκε η δική σας ξακρισμένη φωτογραφία!");
      } else {
        pendingCoverDataUrl = "";
        pendingCoverBlob = null;
        document.getElementById("f-img").value = altCoverState.factoryUrl;
        paintCoverPreview(altCoverState.factoryUrl);
        altCoverState.usingFactory = true;
        swapBtn.textContent = "📸 Δική μου φωτό";
        showToast("🌐 Επιλέχθηκε το εξώφυλλο καταλόγου!");
      }
    });

  body.querySelectorAll("[data-mic-for]").forEach(mBtn => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) { mBtn.hidden = true; return; }
      mBtn.addEventListener("click", () => {
        if (activeFormMicBtn === mBtn && activeFormRec) {
          try { activeFormRec.stop(); } catch (e) { stopFormMic(); }
          return;
        }
        stopFormMic();
        const inp = document.getElementById(mBtn.dataset.micFor);
        if (!inp) return;
        const rec = new SR();
        activeFormRec = rec;
        activeFormMicBtn = mBtn;
        rec.lang = "el-GR";
        rec.interimResults = false;
        mBtn.textContent = "🔴";
        rec.onresult = (ev) => {
          const txt = ev.results?.[0]?.[0]?.transcript?.trim() || "";
          if (txt) {
            inp.value = txt.charAt(0).toUpperCase() + txt.slice(1);
            if (inp.id === "f-title" && !editing) {
              ageSel.value = resolveAddAge(inp.value);
              catSel.value = guessBookCategory(inp.value);
              refreshAutoCode();
              checkAndRenderDupBanner();
            }
          }
        };
        const resetFormMic = () => {
          if (activeFormRec === rec) activeFormRec = null;
          if (activeFormMicBtn === mBtn) activeFormMicBtn = null;
          mBtn.textContent = "🎤";
        };
        rec.onerror = resetFormMic;
        rec.onend = resetFormMic;
        try { rec.start(); } catch (e) { resetFormMic(); }
      });
    });

  const fillForm = (rawInfo, silentToast = false) => {
      const info = cleanRecEntities(rawInfo) || {};
      altCoverState = null;
      pendingCoverBlob = null;
      pendingCoverDataUrl = "";
      lastRawCoverSource = null;
      lastDetectedQuad = null;
      if (swapBtn) swapBtn.hidden = true;
  if (info.t) {
        document.getElementById("f-title").value = info.t;
        if (!editing) {
          ageSel.value = resolveAddAge(info.t, info.desc || "");
          catSel.value = guessBookCategory(info.t, info.desc || "");
          document.getElementById("f-fmt").value = FMT_META[rawInfo?.fmt] ? rawInfo.fmt : guessBookFormat(info.t, info.desc || "");
          refreshAutoCode();
        }
      }
   if (info.a || !editing) document.getElementById("f-author").value = info.a || "";
      if (info.pub || !editing) document.getElementById("f-pub").value = info.pub || "";
      if (info.isbn || !editing) document.getElementById("f-isbn").value = info.isbn || "";
      if (info.desc || !editing) document.getElementById("f-desc").value = info.desc || "";
      if (info.kw || !editing) { const kwEl = document.getElementById("f-kw"); if (kwEl) kwEl.value = info.kw || ""; }
      if (info.pages) {
        pendingPages = info.pages;
        document.getElementById("f-pages").value = info.pages;
      } else if (!editing) {
        pendingPages = 0;
        document.getElementById("f-pages").value = "";
      }
      if (info.img) {
        pendingCoverDataUrl = "";
        document.getElementById("f-img").value = info.img;
        paintCoverPreview(info.img);
      } else if (!editing) {
        document.getElementById("f-img").value = "";
        paintCoverPreview("");
      }
     if (!silentToast) showToast("✨ Τα στοιχεία συμπληρώθηκαν αυτόματα!");
      checkAndRenderDupBanner();
    };

    const runLookup = async (qRaw) => {
      const q = String(qRaw ?? document.getElementById("adm-quick-q").value).trim();
      if (!q) return;
      const slot = document.getElementById("adm-gbooks-slot");

      if (!editing) {
        const existing = resolveLocalSpineScan(q);
        if (existing) {
          showToast(`📚 Υπάρχει ήδη στο ράφι (${existing.code || existing.t})!`, true);
          renderTabAddBook(body, existing.id);
          return;
        }
      }

      const { primary } = extractIsbnVariants(q);
      if (primary) document.getElementById("f-isbn").value = primary;

      const setStatus = (msg) => { slot.innerHTML = `<div class="dl-lookup-status">${esc(msg)}</div>`; };
      const { single, list } = await smartResolveBook(q, setStatus);

      if (single) {
        slot.textContent = "";
        fillForm(single, true);
        const srcTxt = single.src?.length ? ` (${single.src.join(" + ")})` : "";
        showToast(`✨ Βρέθηκε αυτόματα${srcTxt}!`);
        return;
      }

      if (!list.length) {
        slot.innerHTML = `<div class="dl-lookup-status" style="color:#b45309;background:#fffbeb;">Δεν βρέθηκε στις ηλεκτρονικές βάσεις — γράψτε 2 λέξεις του τίτλου πάνω ή συμπληρώστε χειροκίνητα.</div>`;
        document.getElementById("f-title").focus();
        return;
      }

      slot.innerHTML = `<div class="dl-gbook-res">${list.map((it, idx) =>
        `<button type="button" class="dl-gbook-item" data-gidx="${idx}">` +
          (it.img ? `<img src="${esc(it.img)}" loading="lazy" decoding="async" alt="">` : `<div style="font-size:24px">📖</div>`) +
          `<div style="min-width:0;"><div style="font-size:12.5px;font-weight:800;line-height:1.25;">${esc(it.t)}</div><div style="font-size:11px;color:var(--text-muted);">${esc(it.a || it.pub || "")}</div></div>` +
        `</button>`
      ).join("")}</div>`;
      slot.querySelectorAll("[data-gidx]").forEach(btn => {
        btn.addEventListener("click", () => {
          slot.textContent = "";
          fillForm(list[Number(btn.dataset.gidx)]);
        });
      });
    };

    document.getElementById("adm-btn-lookup").addEventListener("click", () => runLookup());
    document.getElementById("adm-quick-q").addEventListener("keydown", e => { if (e.key === "Enter") runLookup(); });

  document.getElementById("adm-btn-cam").addEventListener("click", () => {
      const slot = document.getElementById("adm-cam-slot");
      if (slot) slot.dataset.mode = "";
      toggleSmartScanner(slot, (scannedVal) => {
        document.getElementById("adm-quick-q").value = scannedVal;
        runLookup(scannedVal);
      });
    });
    document.getElementById("adm-btn-sew")?.addEventListener("click", () => {
      toggleSewCamera(document.getElementById("adm-cam-slot"));
    });

    document.getElementById("adm-autopilot")?.addEventListener("change", e => {
      STATE.autoPilotPhoto = e.target.checked;
      showToast(STATE.autoPilotPhoto ? "⚡ Αυτόματος Πιλότος Ενεργός: 1 Φωτό = Καταχώριση!" : "Αυτόματος Πιλότος Ανενεργός");
    });
    document.getElementById("adm-edit-last")?.addEventListener("click", () => {
      if (STATE.lastAutoSaved?.id) renderTabAddBook(body, STATE.lastAutoSaved.id);
    });

    /* --- 1. ΜΟΝΗ ΦΩΤΟΓΡΑΦΙΑ: AI ΑΝΑΓΝΩΣΗ + ΕΡΓΟΣΤΑΣΙΑΚΟ ΕΞΩΦΥΛΛΟ + ΑΥΤΟΜΑΤΟ ΞΑΚΡΙΣΜΑ ΘΡΑΝΙΟΥ --- */
    const handleCoverPhoto = async (file, forceAi = false) => {
      if (!file) return;
      stopScanner();
      document.getElementById("adm-cam-slot").textContent = "";
      const slot = document.getElementById("adm-gbooks-slot");
      const saveBtn = document.getElementById("f-save");
      const titleEmpty = !document.getElementById("f-title").value.trim();
      const shouldReadMeta = Boolean(forceAi || (!editing && (titleEmpty || STATE.autoPilotPhoto)));

      altCoverState = null;
      pendingCoverBlob = null;
      if (swapBtn) swapBtn.hidden = true;
      if (saveBtn) saveBtn.disabled = true;

      slot.innerHTML = `<div class="dl-lookup-status">${shouldReadMeta
        ? "🤖 AI ανάγνωση εξωφύλλου, αναζήτηση καθαρής εικόνας &amp; ξάκρισμα..."
        : "✂️ Αυτόματο AI ξάκρισμα εξωφύλλου &amp; ανέβασμα στο CDN..."}</div>`;

   try {
        lastRawCoverSource = file;
        lastDetectedQuad = null;

        /* Αλλαγή μόνο εικόνας σε υπάρχον/γραμμένο βιβλίο: προοπτικό ίσιωμα 4 γωνιών (AI + CV) */
        if (!shouldReadMeta) {
          const { ai } = await scanCoverWithAi(file, true);
          const { blob: croppedBlob, hadQuad, quad } = await extractBookCoverBlob(file, ai);
          lastDetectedQuad = quad;
          if (saveBtn) saveBtn.disabled = false;
          slot.textContent = "";
          if (croppedBlob) {
            pendingCoverBlob = croppedBlob;
            pendingCoverDataUrl = "";
            document.getElementById("f-img").value = "";
            paintCoverPreview(URL.createObjectURL(croppedBlob), true);
          }
          showToast(hadQuad ? "📐 Οι 4 γωνίες ίσιωσαν αυτόματα (πατήστε Αποθήκευση ή 📐 Γωνίες)!" : "📸 Πατήστε «📐 Γωνίες» αν θέλετε χειροκίνητο ξάκρισμα!");
          return;
        }

        /* Πλήρης AI Ανάγνωση Παλιού Βιβλίου + Προοπτικό Ίσιωμα 4 Γωνιών */
        const { ai: rawAi, aiWarn } = await scanCoverWithAi(file, false);
        const ai = rawAi?.t ? cleanRecEntities(rawAi) : null;
        const { blob: croppedBlob, hadQuad, quad } = await extractBookCoverBlob(file, rawAi);
        lastDetectedQuad = quad;
        const factoryOk = (rawAi?.dbImg) ? await probeImgOk(rawAi.dbImg) : false;
        const factoryUrl = factoryOk ? rawAi.dbImg : "";

     if (ai?.t) {
          document.getElementById("f-title").value = ai.t;
          if (ai.a || !editing) document.getElementById("f-author").value = ai.a || "";
          if (ai.pub || !editing) document.getElementById("f-pub").value = ai.pub || "";
          if (ai.isbn || !editing) document.getElementById("f-isbn").value = ai.isbn || "";
          if (ai.desc || !editing) document.getElementById("f-desc").value = ai.desc || "";
          if (ai.kw || !editing) document.getElementById("f-kw").value = ai.kw || "";
          if (ai.pages) {
            pendingPages = ai.pages;
            document.getElementById("f-pages").value = ai.pages;
          } else if (!editing) {
            pendingPages = 0;
            document.getElementById("f-pages").value = "";
          }

          if (!editing) {
            ageSel.value = resolveAddAge(ai.t, ai.desc || "", rawAi.age);
            catSel.value = ["animals", "fairy", "emotions", "nature", "hist"].includes(rawAi.c)
              ? rawAi.c
              : guessBookCategory(ai.t, ai.desc || "");
            document.getElementById("f-fmt").value = FMT_META[rawAi.fmt] ? rawAi.fmt : guessBookFormat(ai.t, ai.desc || "");
            refreshAutoCode();
          }

          /* ΠΑΝΤΑ ΠΡΩΤΗ Η ΔΙΚΗ ΣΟΥ ΞΑΚΡΙΣΜΕΝΗ ΦΩΤΟΓΡΑΦΙΑ (fallback στο e-shop μόνο αν αποτύχει η φωτό) */
          if (croppedBlob) {
            pendingCoverBlob = croppedBlob;
            pendingCoverDataUrl = "";
            document.getElementById("f-img").value = "";
            paintCoverPreview(URL.createObjectURL(croppedBlob), true);
          } else if (factoryUrl) {
            pendingCoverDataUrl = "";
            document.getElementById("f-img").value = factoryUrl;
            paintCoverPreview(factoryUrl);
          }

          /* Έλεγχος διπλοτύπου ΠΡΙΝ ανέβει αρχείο στο GitHub */
          const dup = !editing ? findDuplicateBook(ai.t, ai.isbn) : null;
          if (dup) {
            if (saveBtn) saveBtn.disabled = false;
            slot.innerHTML =
              `<div class="dl-lookup-status" style="background:#fffbeb;color:#92400e;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">` +
                `<span>📚 Το «${esc(dup.t)}» υπάρχει ήδη (${esc(dup.code)} · ${dup.copies} αντίτ.)!</span>` +
                `<div style="display:flex;gap:6px;">` +
                  `<button type="button" class="dl-btn green" id="adm-dup-plus1" style="padding:5px 10px;font-size:12px;">➕ +1 Αντίτυπο (${dup.copies + 1})</button>` +
                  `<button type="button" class="dl-btn" id="adm-dup-open" style="padding:5px 10px;font-size:12px;">✏️ Άνοιγμα</button>` +
                `</div>` +
              `</div>`;
          document.getElementById("adm-dup-plus1")?.addEventListener("click", async (ev) => {
              ev.currentTarget.disabled = true;
              const totalC = await incrementBookCopy(dup);
              showToast(`✅ Τα αντίτυπα του «${dup.t}» έγιναν ${totalC}!`);
              renderTabAddBook(body, "");
            });
            document.getElementById("adm-dup-open")?.addEventListener("click", () => renderTabAddBook(body, dup.id));
            return;
          }

          if (saveBtn) saveBtn.disabled = false;
          slot.textContent = "";

          if (STATE.autoPilotPhoto && !editing) {
            document.getElementById("f-save")?.click();
            return;
          }
          if (croppedBlob && factoryUrl && swapBtn) {
            altCoverState = { factoryUrl, myBlob: croppedBlob, usingFactory: false };
            swapBtn.hidden = false;
            swapBtn.textContent = "🌐 Εξώφυλλο Καταλόγου";
          }
          showToast(hadQuad
            ? "📸 Το δικό σας εξώφυλλο ίσιωσε & τα στοιχεία συμπληρώθηκαν από το ίντερνετ!"
            : "🤖 Διαβάστηκαν τα στοιχεία & μπήκε η δική σας φωτογραφία!");
          return;
        }

        /* Fallback αν δεν διαβάστηκε τίτλος (π.χ. έλειπε το GEMINI_API_KEY) */
        if (saveBtn) saveBtn.disabled = false;
        slot.textContent = "";
        if (croppedBlob) {
          pendingCoverBlob = croppedBlob;
          pendingCoverDataUrl = "";
          document.getElementById("f-img").value = "";
          paintCoverPreview(URL.createObjectURL(croppedBlob), true);
        }
      if (!notifyAiWarn(aiWarn)) {
          showToast("📸 Το εξώφυλλο ετοιμάστηκε — πείτε στο 🎤 ή γράψτε τον τίτλο.");
          document.getElementById("f-title").focus();
        }
      } catch (err) {
        if (saveBtn) saveBtn.disabled = false;
        slot.textContent = "";
        showToast("⚠️ Σφάλμα επεξεργασίας εικόνας.", true);
      }
    };

  const handleBatchCoverPhotos = async (files) => {
      stopScanner();
      batchPhotoBusy = true;
      syncWakeLock();
      document.getElementById("adm-cam-slot").textContent = "";
      const slot = document.getElementById("adm-gbooks-slot");
      const saveBtn = document.getElementById("f-save");
      if (saveBtn) saveBtn.disabled = true;

      let aborted = false;
      const addedBooks = [];
      const skippedDups = [];
      let failedCnt = 0;

      try {
        for (let i = 0; i < files.length; i++) {
          if (aborted) break;
          slot.innerHTML =
            `<div class="dl-lookup-status" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">` +
              `<span>🤖 Μαζική AI Καταχώριση: <strong>${i + 1} / ${files.length}</strong>...</span>` +
              `<button type="button" class="dl-btn red" id="adm-batch-stop" style="padding:4px 10px;font-size:11.5px;">⏹️ Διακοπή</button>` +
            `</div>`;
          document.getElementById("adm-batch-stop")?.addEventListener("click", () => { aborted = true; });
          await new Promise(r => setTimeout(r, 0));

          try {
            const { ai: rawAi } = await scanCoverWithAi(files[i], false);
            const ai = rawAi?.t ? cleanRecEntities(rawAi) : null;
            if (!ai?.t) { failedCnt++; continue; }

            const dup = findDuplicateBook(ai.t, ai.isbn);
            if (dup) {
              skippedDups.push({ uid: "bd_" + i, dup, file: files[i], ai, rawAi });
              continue;
            }
            const entry = await saveAiPhotoAsNewBook(files[i], ai, rawAi, true, i);
            addedBooks.push(entry);
          } catch (err) {
            failedCnt++;
          }
        }

      if (addedBooks.length > 0) {
          recordBackupOp(addedBooks.length);
          await bumpMetaTs().catch(() => {});
          flushLocalCatalogUi();
        }
      } finally {
        batchPhotoBusy = false;
        syncWakeLock();
        if (saveBtn) saveBtn.disabled = false;
      }
      refreshAutoCode();

      slot.innerHTML =
        `<div class="dl-lookup-status" style="background:#ecfdf5;color:#065f46;border-color:#10b981;">` +
          `<div style="margin-bottom:6px;">🎉 Καταχωρίστηκαν <strong>${addedBooks.length}</strong> βιβλία!${failedCnt ? ` (${failedCnt} δεν αναγνωρίστηκαν)` : ""}</div>` +
          (addedBooks.length ? `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:${skippedDups.length ? "8px" : "0"};">` +
            addedBooks.slice(-8).map(b => `<button type="button" class="dl-btn" data-edit-batch="${b.id}" style="padding:3px 8px;font-size:11.5px;">✏️ [${esc(b.code)}] ${esc(b.t.slice(0, 22))}</button>`).join("") +
          `</div>` : "") +
          (skippedDups.length ? `<div style="padding-top:6px;border-top:1px solid #a7f3d0;color:#92400e;display:flex;flex-direction:column;gap:5px;">` +
            skippedDups.map(d =>
              `<div style="display:flex;align-items:center;flex-wrap:wrap;gap:5px;">` +
                `<span>📚 Υπάρχει «<strong>${esc(d.dup.t.slice(0, 22))}</strong>»:</span>` +
                `<button type="button" class="dl-btn amber" data-plus-batch="${d.dup.id}" style="padding:3px 8px;font-size:11px;">➕ +1 Αντίτυπο</button>` +
                `<button type="button" class="dl-btn green" data-newed-batch="${d.uid}" style="padding:3px 8px;font-size:11px;">🆕 Νέα Έκδοση</button>` +
              `</div>`
            ).join("") +
          `</div>` : "") +
        `</div>`;

      slot.querySelectorAll("[data-edit-batch]").forEach(b => {
        b.addEventListener("click", () => renderTabAddBook(body, b.dataset.editBatch));
      });
    slot.querySelectorAll("[data-plus-batch]").forEach(b => {
        b.addEventListener("click", async () => {
          const dup = getBook(b.dataset.plusBatch);
          if (!dup) return;
          b.disabled = true;
          const totalC = await incrementBookCopy(dup);
          b.textContent = `✅ ${totalC} αντίτ.`;
        });
      });
      slot.querySelectorAll("[data-newed-batch]").forEach(b => {
        b.addEventListener("click", async () => {
          const item = skippedDups.find(x => x.uid === b.dataset.newedBatch);
          if (!item) return;
          b.disabled = true; b.textContent = "⏳...";
          const entry = await saveAiPhotoAsNewBook(item.file, item.ai, item.rawAi, false);
          await bumpMetaTs();
          refreshAutoCode();
          b.textContent = `✅ [${entry.code}]`;
        });
      });
    };

    document.getElementById("adm-ai-photo")?.addEventListener("change", e => {
      const f = e.target.files?.[0];
      e.target.value = "";
      handleCoverPhoto(f, true);
    });
    document.getElementById("adm-ai-gallery")?.addEventListener("change", e => {
      const files = Array.from(e.target.files || []);
      e.target.value = "";
      if (!files.length) return;
      if (files.length === 1) handleCoverPhoto(files[0], true);
      else handleBatchCoverPhotos(files);
    });
   document.getElementById("f-file").addEventListener("change", e => {
      const f = e.target.files?.[0];
      e.target.value = "";
      handleCoverPhoto(f, false);
    });

   const runSingleFormAiDesc = async () => {
      const tVal = document.getElementById("f-title")?.value.trim() || "";
      if (!tVal) {
        showToast("✍️ Γράψτε πρώτα τον Τίτλο του βιβλίου!", true);
        document.getElementById("f-title")?.focus();
        return;
      }
      const descEl = document.getElementById("f-desc");
      const noteEl = document.getElementById("f-ai-desc-note");
      const btnEl = document.getElementById("f-ai-desc-btn");
      if (!descEl || !btnEl) return;
      const curD = descEl.value.trim();
      if (curD && !isPollutedDesc(curD) && !confirm("Υπάρχει ήδη περίληψη στο πεδίο.\nΘέλετε να δημιουργηθεί νέα πρόταση AI προς έλεγχο;")) {
        return;
      }
      const origLbl = btnEl.textContent;
      btnEl.disabled = true;
      btnEl.textContent = "⏳ Σύνταξη...";
      try {
        const draftReq = {
          id: editing?.id || "draft",
          t: tVal,
          a: document.getElementById("f-author")?.value.trim() || "",
          pub: document.getElementById("f-pub")?.value.trim() || "",
          age: ageSel.value,
          c: catSel.value,
          fmt: document.getElementById("f-fmt")?.value || "",
          kw: document.getElementById("f-kw")?.value.trim() || "",
          pages: parseInt(document.getElementById("f-pages")?.value || "0", 10) || 0
        };
        const { items, aiWarn } = await requestAiSummariesFromTitle([draftReq]);
        if (notifyAiWarn(aiWarn)) return;
        const hit = items[0];
        if (!hit?.desc) {
          showToast("⚠️ Δεν κατέστη δυνατή η παραγωγή πρότασης — δοκιμάστε ξανά.", true);
          return;
        }
        descEl.value = hit.desc;
        if (noteEl) {
          noteEl.hidden = false;
          noteEl.className = "dl-hist-box " + (hit.known ? "is-ok" : "is-warn");
          noteEl.innerHTML = hit.known
            ? `🎯 <strong>Αναγνωρίστηκε γνωστό έργο:</strong> Ελέγξτε την περίληψη κάτω (διορθώστε ό,τι θέλετε) και πατήστε <strong>Αποθήκευση</strong>!`
            : `✨ <strong>Επινόηση από τον τίτλο:</strong> Ελέγξτε ότι ταιριάζει στο βιβλίο σας και πατήστε <strong>Αποθήκευση</strong> για έγκριση!`;
        }
        descEl.scrollIntoView({ behavior: "smooth", block: "center" });
        descEl.focus();
      } catch (err) {
        showToast("⚠️ Χρονικό όριο σύνδεσης με το AI.", true);
      } finally {
        btnEl.disabled = false;
        btnEl.textContent = origLbl;
      }
    };
    document.getElementById("f-ai-desc-btn")?.addEventListener("click", runSingleFormAiDesc);
    if (autoDraftAiDesc && editing) {
      setTimeout(() => {
        document.getElementById("adm-form-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
        runSingleFormAiDesc();
      }, 60);
    }

    document.getElementById("f-back-file")?.addEventListener("change", async (e) => {
      const f = e.target.files?.[0];
      e.target.value = "";
      if (!f) return;
      const slot = document.getElementById("adm-gbooks-slot");
      slot.innerHTML = `<div class="dl-lookup-status">📖 AI ανάγνωση υπόθεσης &amp; ISBN από το οπισθότυπο...</div>`;
      const { ai, aiWarn } = await scanBackCoverWithAi(f);
      slot.textContent = "";
      if (notifyAiWarn(aiWarn)) return;
      if (!ai?.desc && !ai?.isbn) {
        showToast("🔍 Δεν εντοπίστηκε καθαρό κείμενο στο οπισθότυπο — δοκιμάστε πιο κοντά.", true);
        return;
      }
      if (ai.desc) document.getElementById("f-desc").value = decEnt(ai.desc).trim();
      const isbnInp = document.getElementById("f-isbn");
      if (ai.isbn && !isbnInp.value.trim()) isbnInp.value = ai.isbn;
    const pubInp = document.getElementById("f-pub");
      if (ai.pub && !pubInp.value.trim()) pubInp.value = decEnt(ai.pub).trim();
      const kwInp = document.getElementById("f-kw");
      if (ai.kw && kwInp && !kwInp.value.trim()) kwInp.value = decEnt(ai.kw).trim();
      if (!editing && !STATE.lockedAddAge && ageSel.value === "all" && ["ab", "gd", "est"].includes(ai.age)) {
        ageSel.value = ai.age;
        refreshAutoCode();
      }
    checkAndRenderDupBanner();
      showToast("📖 Η υπόθεση αντιγράφηκε αυτολεξεί από το οπισθότυπο!");
    });

   runHybridBackOnForm = async (f) => {
      if (!f) return;
      stopScanner();
      const slot = document.getElementById("adm-gbooks-slot");
      const saveBtn = document.getElementById("f-save");
      if (saveBtn) saveBtn.disabled = true;
      if (slot) slot.innerHTML = `<div class="dl-lookup-status">⚡ Υβριδική σάρωση οπισθότυπου (Τοπικό Barcode + AI Υπόθεση + Ελληνικοί Κατάλογοι)...</div>`;

      try {
        const titleInp = document.getElementById("f-title");
        const authorInp = document.getElementById("f-author");
        const pubInp = document.getElementById("f-pub");
        const pagesInp = document.getElementById("f-pages");
        const isbnInp = document.getElementById("f-isbn");
        const kwInp = document.getElementById("f-kw");
        const descInp = document.getElementById("f-desc");
        const imgInp = document.getElementById("f-img");

        const curT = titleInp?.value.trim() || "";
        const needExtraMeta = !curT || !authorInp?.value.trim() || !pubInp?.value.trim() || !(parseInt(pagesInp?.value || "0", 10) > 0);
        const { ai, aiWarn, localIsbn, catMeta } = await resolveHybridBackCover(f, {
          title: curT,
          author: authorInp?.value.trim() || "",
          needCatalog: needExtraMeta,
          allowTitleFallback: true,
          onBarcode: (code) => {
            if (slot) slot.innerHTML = `<div class="dl-lookup-status">⚡ Βρέθηκε Barcode <strong>${esc(code)}</strong>! Ταυτόχρονη AI ανάγνωση υπόθεσης &amp; άντληση στοιχείων...</div>`;
          }
        });

        if (slot) slot.textContent = "";
        if (!ai?.desc && !ai?.isbn && !localIsbn && !catMeta) {
          if (!notifyAiWarn(aiWarn)) {
            showToast("🔍 Δεν εντοπίστηκε Barcode ή καθαρό κείμενο στο οπισθότυπο — δοκιμάστε πιο κοντά.", true);
          }
          return;
        }

        if (localIsbn && isbnInp) {
          isbnInp.value = localIsbn;
        } else {
          const fallbackIsbn = ai?.isbn || catMeta?.isbn || "";
          if (fallbackIsbn && isbnInp && !isbnInp.value.trim()) isbnInp.value = fallbackIsbn;
        }

        if (ai?.desc && descInp) {
          descInp.value = decEnt(ai.desc).trim();
        } else if (catMeta?.desc && descInp && (!descInp.value.trim() || isPollutedDesc(descInp.value))) {
          descInp.value = decEnt(catMeta.desc).trim();
        }

        if (!curT && catMeta?.t && titleInp) {
          titleInp.value = decEnt(catMeta.t).trim();
          if (!editing) {
            const dNow = descInp?.value || "";
            ageSel.value = resolveAddAge(titleInp.value, dNow, ai?.age);
            catSel.value = guessBookCategory(titleInp.value, dNow);
            document.getElementById("f-fmt").value = guessBookFormat(titleInp.value, dNow);
            refreshAutoCode();
          }
        }

        let enrichedCnt = 0;
        if (catMeta?.a && authorInp && !authorInp.value.trim()) {
          authorInp.value = decEnt(catMeta.a).trim();
          enrichedCnt++;
        }
        const bestPub = preferGreekText(catMeta?.pub || "", ai?.pub || "");
        if (bestPub && pubInp && !pubInp.value.trim()) {
          pubInp.value = decEnt(bestPub).trim();
          enrichedCnt++;
        }
        if (catMeta?.pages > 0 && pagesInp && !(parseInt(pagesInp.value || "0", 10) > 0)) {
          pendingPages = catMeta.pages;
          pagesInp.value = catMeta.pages;
          enrichedCnt++;
        }
        if (kwInp && !kwInp.value.trim()) {
          const mergedKw = Array.from(new Set(
            [ai?.kw, catMeta?.kw].filter(Boolean).join(", ").split(/\s*,\s*/).map(s => decEnt(s).trim()).filter(Boolean)
          )).join(", ").slice(0, 200);
          if (mergedKw) kwInp.value = mergedKw;
        }
        if (!editing && !pendingCoverBlob && !pendingCoverDataUrl && imgInp && !imgInp.value.trim() && catMeta?.img) {
          if (await probeImgOk(catMeta.img, 2600)) {
            imgInp.value = catMeta.img;
            paintCoverPreview(catMeta.img);
            enrichedCnt++;
          }
        }
        if (!editing && !STATE.lockedAddAge && ageSel.value === "all") {
          const nextAge = ["ab", "gd", "est"].includes(ai?.age) ? ai.age : guessBookAge(titleInp?.value || "", descInp?.value || "");
          if (nextAge) {
            ageSel.value = nextAge;
            refreshAutoCode();
          }
        }

        if (localIsbn) playScanBeep(false);
        checkAndRenderDupBanner();
        const partsMsg = [];
        if (localIsbn) partsMsg.push("Barcode ISBN");
        if (ai?.desc) partsMsg.push("Υπόθεση AI");
        else if (catMeta?.desc) partsMsg.push("Περίληψη Καταλόγου");
        if (enrichedCnt > 0) partsMsg.push("+" + enrichedCnt + " στοιχεία καταλόγου");
        showToast("⚡ Οπισθότυπο: " + (partsMsg.join(" · ") || "Τα στοιχεία ενημερώθηκαν!"));
      } finally {
        if (saveBtn) saveBtn.disabled = false;
      }
    };

    document.getElementById("f-hyb-back-file")?.addEventListener("change", (e) => {
      const f = e.target.files?.[0];
      e.target.value = "";
      if (f) runHybridBackOnForm(f);
    });

    document.getElementById("f-save").addEventListener("click", async (e) => {
      const t = document.getElementById("f-title").value.trim();
      if (!t) { showToast("✍️ Ο τίτλος είναι υποχρεωτικός!", true); return; }
      const codeEl = document.getElementById("f-code");
      codeEl.value = formatShelfCodeInput(codeEl.value);
      if (!editing && !codeTouched && (findCodeConflict(codeEl.value.trim(), "") || isCodeReserved(codeEl.value.trim()))) {
        codeEl.value = suggestNextCode(ageSel.value !== "all" ? ageSel.value : catSel.value);
      }
      const codeCandidate = codeEl.value.trim();
      const codeDup = findCodeConflict(codeCandidate, editing?.id || "");
      if (codeDup) {
        checkCodeIntegrity();
        if (!confirm(`⛔ Ο κωδικός ραφιού «${codeCandidate}» χρησιμοποιείται ήδη στο βιβλίο «${codeDup.t}»!\n\nΠατήστε «Άκυρο» για να πάρετε τον επόμενο ελεύθερο κωδικό, ή «ΟΚ» μόνο αν θέλετε σίγουρα διπλό κωδικό.`)) {
          return;
        }
      } else {
        const codeMism = detectCodeMismatch(codeCandidate, document.getElementById("f-age").value, document.getElementById("f-cat").value);
        if (codeMism && !confirm(`⚠️ Το πρόθεμα του κωδικού «${codeCandidate}» (${codeMism.ownerLbl}) δεν ταιριάζει με την επιλεγμένη Τάξη/Κατηγορία (προτεινόμενος: ${codeMism.suggested}).\n\nΘέλετε παρ' όλα αυτά να κρατήσετε το «${codeCandidate}»;`)) {
          checkCodeIntegrity();
          return;
        }
      }
      const copies = Math.max(1, parseInt(document.getElementById("f-copies").value, 10) || 1);
      if (editing) {
        const outNow = Object.values(STATE.loans || {}).reduce((n, l) => n + (l && !l.retTs && l.bookId === editing.id ? 1 : 0), 0);
        if (copies < outNow) {
          document.getElementById("f-copies").value = String(outNow);
          showToast(`🟠 Υπάρχουν ${outNow} αντίτυπα ενεργά δανεισμένα τώρα — επιστρέψτε τα πρώτα πριν μειώσετε τα αντίτυπα!`, true);
          return;
        }
      }
      if (!editing) {
        const dupHit = findDuplicateBook(t, document.getElementById("f-isbn").value);
        if (dupHit && !confirm(`📚 Το «${dupHit.t}» υπάρχει ήδη στη βιβλιοθήκη (${dupHit.code} · ${dupHit.copies} αντίτ.)!\n\nΠατήστε «ΟΚ» μόνο αν θέλετε να αποθηκευτεί ως ξεχωριστό βιβλίο, ή «Άκυρο» για να πατήσετε «+1 Αντίτυπο».`)) {
          checkAndRenderDupBanner();
          return;
        }
      }
      const btn = e.currentTarget;
      btn.disabled = true; btn.textContent = "Αποθήκευση...";

      const avail = editing ? calcTrueAvail(editing.id, copies) : copies;
      const ref = editing ? STATE.fbDb.ref(`catalog/${editing.id}`) : STATE.fbDb.ref("catalog").push();
      const bid = editing ? editing.id : ref.key;

    let imgVal = document.getElementById("f-img").value.trim();
      const keptSameImg = Boolean(editing && (imgVal === editing.img || (!imgVal && !pendingCoverBlob && !pendingCoverDataUrl && editing.img?.startsWith("fb:"))));
      let wideVal = (keptSameImg && editing.rawWideKnown) ? (editing.wide ? 1 : 0) : undefined;
      if (imgVal && !isManagedCoverUrl(imgVal)) {
        btn.textContent = "Βελτιστοποίηση εξωφύλλου...";
        const mir = await mirrorExternalCoverToCdn(imgVal);
        imgVal = mir.url;
        if (mir.wide !== undefined) wideVal = mir.wide;
      } else if (!imgVal && pendingCoverBlob) {
        wideVal = pendingCoverBlob._wide;
        const up = await uploadCoverBlob(pendingCoverBlob);
        imgVal = up.remoteUrl || "";
        if (!imgVal && up.dataUrl) pendingCoverDataUrl = up.dataUrl;
        pendingCoverBlob = null;
      }
      if (!imgVal && pendingCoverDataUrl) {
        await STATE.fbDb.ref(`covers/${bid}`).set({ data: pendingCoverDataUrl });
        coverMem.set(bid, pendingCoverDataUrl);
        imgVal = `fb:${bid}`;
      } else if (!imgVal && editing?.img?.startsWith("fb:")) {
        imgVal = editing.img;
      }
      if (wideVal === undefined) {
        const prevIm = document.querySelector("#f-cov-prev img");
        if (prevIm?.complete && prevIm.naturalWidth > 0) {
          wideVal = isWideRatio(prevIm.naturalWidth, prevIm.naturalHeight) ? 1 : 0;
        }
      }

const chosenFmt = document.getElementById("f-fmt").value;
      const chosenSt = document.getElementById("f-status").value;
      const noteVal = document.getElementById("f-note").value.trim();
      const donorVal = document.getElementById("f-donor")?.value.trim() || "";
      const kwVal = document.getElementById("f-kw")?.value.trim() || "";
     let finalCode = document.getElementById("f-code").value.trim();
      if (!editing && !codeTouched && (findCodeConflict(finalCode, "") || isCodeReserved(finalCode))) {
        finalCode = suggestNextCode(ageSel.value !== "all" ? ageSel.value : catSel.value);
        document.getElementById("f-code").value = finalCode;
      }
      const keptSameCode = Boolean(editing && normCodeKey(editing.code) === normCodeKey(finalCode));
      const payload = {
        t,
        a: document.getElementById("f-author").value.trim(),
        age: document.getElementById("f-age").value,
        c: document.getElementById("f-cat").value,
        ...(FMT_META[chosenFmt] ? { fmt: chosenFmt } : {}),
        ...(chosenSt === "repair" || chosenSt === "hidden" ? { st: chosenSt } : {}),
        ...(noteVal ? { note: noteVal } : {}),
        ...(donorVal ? { donor: donorVal } : {}),
        ...(kwVal ? { kw: kwVal } : {}),
        ...(keptSameCode && editing?.prn ? { prn: editing.prn } : {}),
        ...(editing?.rc ? { rc: editing.rc } : {}),
        code: finalCode,
       copies,
        avail,
        due: calcEarliestDue(bid, avail),
        ...(calcPackCls(bid, avail) ? { pcls: calcPackCls(bid, avail) } : {}),
        pub: document.getElementById("f-pub").value.trim(),
      pages: document.getElementById("f-pages").value.trim() !== "" ? Math.max(0, parseInt(document.getElementById("f-pages").value, 10) || 0) : 0,
        isbn: document.getElementById("f-isbn").value.trim(),
        img: imgVal,
        ...(wideVal !== undefined ? { wide: wideVal } : {}),
        ebook: document.getElementById("f-ebook").value.trim(),
        desc: document.getElementById("f-desc").value.trim(),
        added: editing?.added || Date.now()
      };

      try {
        const oldImg = editing?.img || "";
        STATE.lastAge = payload.age;
        STATE.lastCat = payload.c;
        if (!editing) STATE.lastAutoSaved = { id: bid, code: payload.code, t: payload.t };
        await ref.set(payload);
        if (oldImg && oldImg !== imgVal) {
          if (oldImg.startsWith("fb:")) STATE.fbDb.ref(`covers/${bid}`).remove().catch(() => {});
          else deleteGithubCover(oldImg);
        }
        if (editing && (editing.t !== payload.t || editing.code !== payload.code)) {
          const loanPatch = {}, holdPatch = {};
          Object.entries(STATE.loans || {}).forEach(([lid, l]) => {
            if (l && l.bookId === bid) {
              l.bookTitle = payload.t;
              l.code = payload.code;
              loanPatch[`${lid}/bookTitle`] = payload.t;
              loanPatch[`${lid}/code`] = payload.code;
            }
          });
          Object.entries(STATE.holds || {}).forEach(([hid, h]) => {
            if (h && h.bookId === bid) {
              h.bookTitle = payload.t.slice(0, 180);
              h.code = payload.code.slice(0, 24);
              holdPatch[`${hid}/bookTitle`] = h.bookTitle;
              holdPatch[`${hid}/code`] = h.code;
            }
          });
          await Promise.all([
            Object.keys(loanPatch).length ? STATE.fbDb.ref("loans").update(loanPatch) : Promise.resolve(),
            Object.keys(holdPatch).length ? STATE.fbDb.ref("holds").update(holdPatch) : Promise.resolve()
          ]);
        }
   syncLocalCatalogItem(bid, payload);
        if (chosenSt) await refreshBookHoldLock(bid);
        recordBackupOp(1);
        await bumpMetaTs();
        paintCoverPreview("");
        showToast(`✅ Καταχωρίστηκε: [${payload.code}] ${payload.t}`);
        renderTabAddBook(body, "");
      } catch (err) {
        showToast("⚠️ Σφάλμα αποθήκευσης (ελέγξτε τα Firebase Rules).", true);
        btn.disabled = false; btn.textContent = "💾 Αποθήκευση";
      }
    });

    document.getElementById("f-del")?.addEventListener("click", async (ev) => {
      if (!confirm(`Οριστική διαγραφή του «${editing.t}»;`)) return;
      ev.currentTarget.disabled = true;
      delete STATE.holdLocks[editing.id];
      await Promise.all([
        STATE.fbDb.ref(`catalog/${editing.id}`).remove(),
        STATE.fbDb.ref(`covers/${editing.id}`).remove().catch(() => {}),
        STATE.fbDb.ref(`holdLocks/${editing.id}`).remove().catch(() => {})
      ]);
      coverMem.delete(editing.id);
      if (editing.img && !editing.img.startsWith("fb:")) deleteGithubCover(editing.img);

    const delHoldIds = [];
      await Promise.all([
        ...Object.entries(STATE.holds).map(([hid, h]) => {
          if (h?.bookId === editing.id) {
            delHoldIds.push(hid);
            delete STATE.holds[hid];
            return STATE.fbDb.ref(`holds/${hid}`).remove().catch(() => {});
          }
          return Promise.resolve();
        }),
        ...Object.entries(STATE.loans).map(([lid, l]) => {
          if (l?.bookId === editing.id && !l.retTs) {
            delete STATE.loans[lid];
            return STATE.fbDb.ref(`loans/${lid}`).remove().catch(() => {});
          }
          return Promise.resolve();
        })
      ]);

  if (delHoldIds.length) await markHoldKeyDone(delHoldIds);
      recordBackupOp(1);
      await bumpMetaTs();
      syncLocalCatalogItem(editing.id, null);
      paintCoverPreview("");
      showToast("🗑️ Το βιβλίο διαγράφηκε.");
      renderAdminShell(document.getElementById("dl-admin-root"), "add", "");
    });

    /* Μαζική Εισαγωγή Excel με Αυτόματη Κατηγοριοποίηση & Αρίθμηση ανά Κατηγορία */
    document.getElementById("adm-bulk-go").addEventListener("click", async (e) => {
      const lines = document.getElementById("adm-bulk-ta").value.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
      if (!lines.length) return;
      const btn = e.currentTarget;
      btn.disabled = true; btn.textContent = "Εισαγωγή...";
      const updates = {};
      const maxByPref = {};
      const nextCodeForKey = (catOrAge) => {
        const pref = CAT_META[catOrAge]?.prefix || "Π";
        if (maxByPref[pref] === undefined) {
          let maxN = 0;
          const re = new RegExp(`^${pref}-(\\d+)$`, "i");
          STATE.books.forEach(b => {
            const m = re.exec(b.code);
            if (m) maxN = Math.max(maxN, parseInt(m[1], 10));
          });
          maxByPref[pref] = maxN;
        }
        maxByPref[pref]++;
        return `${pref}-${String(maxByPref[pref]).padStart(3, "0")}`;
      };
      let n = 0;
      lines.forEach((ln, idx) => {
        const parts = ln.includes("\t") ? ln.split("\t") : ln.split(";");
        const t = (parts[0] || "").trim();
        if (!t) return;
   const autoAge = resolveAddAge(t);
        const autoCat = guessBookCategory(t);
        const autoFmt = guessBookFormat(t);
        const manualCode = (parts[2] || "").trim();
        if (manualCode) {
          const mm = /^([^\d-]+)-(\d+)$/.exec(manualCode);
          if (mm) {
            const pUp = mm[1].toUpperCase();
            maxByPref[pUp] = Math.max(maxByPref[pUp] || 0, parseInt(mm[2], 10));
          }
        }
        const key = STATE.fbDb.ref("catalog").push().key;
        updates[key] = {
          t,
          a: (parts[1] || "").trim(),
          code: manualCode || nextCodeForKey(autoAge !== "all" ? autoAge : autoCat),
        c: autoCat,
          age: autoAge,
          ...(autoFmt ? { fmt: autoFmt } : {}),
          copies: 1,
          avail: 1,
          due: "",
          added: Date.now() + idx
        };
        n++;
      });
    await STATE.fbDb.ref("catalog").update(updates);
      recordBackupOp(n);
      await bumpMetaTs();
      await loadCatalog(true);
      showToast(`🎉 Προστέθηκαν ${n} βιβλία!`);
      renderTabAddBook(body, "");
    });
  };

const confirmHoldStudentOpenLoans = (cls, studentName) => {
    const open = Object.values(STATE.loans || {}).filter(l =>
      l && !l.retTs && !l.packId && l.cls === cls && sameStudentName(l.student, studentName, cls)
    );
    if (!open.length) return true;
    const now = Date.now();
    const hasOv = open.some(l => isLoanOverdue(l, now));
    const listTxt = open.map(l =>
      "• " + (l.code ? "[" + l.code + "] " : "") + "«" + l.bookTitle + "» (έως " + (l.dueStr || "-") + ")" + (isLoanOverdue(l, now) ? " 🔴 ΕΚΠΡΟΘΕΣΜΟ" : "")
    ).join("\n");
    return confirm(
      (hasOv ? "🔴 ΕΚΠΡΟΘΕΣΜΟ ΒΙΒΛΙΟ" : "🟠 ΕΚΚΡΕΜΗΣ ΔΑΝΕΙΣΜΟΣ") + ":\n" +
      "Ο/Η " + studentName + " (" + cls + ") κρατάει ήδη " + (open.length === 1 ? "το βιβλίο" : open.length + " βιβλία") + ":\n" +
      listTxt + "\n\nΘέλετε παρ' όλα αυτά να παραδοθεί ΚΑΙ η κράτηση;"
    );
  };

  const renderTabLoans = (body, preselectedBookId = "") => {
    let availBooks = [], outBooks = [];
    const rebuildLoanBookPools = (pinId = "") => {
      availBooks = STATE.books.filter(b => isBookLoanable(b) || (pinId && b.id === pinId));
      outBooks = STATE.books.filter(b => !b.st && b.avail <= 0 && b.id !== pinId);
    };
    rebuildLoanBookPools(preselectedBookId);
    const allLoans = Object.entries(STATE.loans || {})
      .map(([id, v]) => (v && v.bookId ? { id, ...v, _ns: norm(v.student) } : null))
      .filter(Boolean);
    const activeLoans = allLoans
      .filter(l => !l.retTs)
      .sort((a, b) => (a.dueMs || 0) - (b.dueMs || 0));
 const nowMs = Date.now();
    const overdueLoans = activeLoans.filter(l => isLoanOverdue(l, nowMs));
    const swapStu = STATE.pendingSwapLoan;
    STATE.pendingSwapLoan = null;
    if (swapStu?.cls && CLASSES.includes(swapStu.cls)) STATE.lastLoanCls = swapStu.cls;
const rosterEntries = Object.entries(STATE.roster || {})
      .map(([k, v]) => (v?.name ? { key: k, name: v.name, cls: v.cls || "", full: v.full || "", _ns: norm(v.name) } : null))
      .filter(Boolean)
      .sort((a, b) => (CLASSES.indexOf(a.cls) - CLASSES.indexOf(b.cls)) || cmpEl(a.name, b.name));
    const rosterNames = Array.from(new Set(rosterEntries.map(r => r.name)));

    const waitAlerts = [];
    for (let wi = pendingWaitlistQueue.length - 1; wi >= 0; wi--) {
      const wb = getBook(pendingWaitlistQueue[wi]);
      const wh = (wb && wb.avail > 0) ? getNextHoldForBook(wb.id) : null;
      if (!wb || !wh) pendingWaitlistQueue.splice(wi, 1);
      else waitAlerts.unshift({ book: wb, hold: wh });
    }
    STATE.packDraft = STATE.packDraft.filter(bid => isBookLoanable(getBook(bid)));

    /* Υπολογισμός Στατιστικών Φετινής Χρονιάς (χωρίς αρχειοθετημένους περσινούς δανεισμούς) */
    const yearLoans = allLoans.filter(l => !l.archived);
    const clsStats = CLASSES.map(c => {
      const cLoans = yearLoans.filter(l => l.cls === c);
      return { cls: c, total: cLoans.length, returned: cLoans.filter(l => l.retTs).length };
    }).filter(x => x.total > 0).sort((a, b) => (b.returned - a.returned) || (b.total - a.total));

    const bookCounts = new Map();
    yearLoans.forEach(l => {
      const cur = bookCounts.get(l.bookId) || { t: l.bookTitle || "", code: l.code || "", cnt: 0 };
      cur.cnt++;
      bookCounts.set(l.bookId, cur);
    });
    const topBooks = Array.from(bookCounts.values()).sort((a, b) => b.cnt - a.cnt).slice(0, 5);

    body.innerHTML =
      waitAlerts.map(({ book: wb, hold: wh }) =>
        `<div class="dl-wait-bridge" data-wb-bid="${wb.id}">` +
          `<div style="margin-bottom:8px;">🔔 <strong>ΜΗΝ ΤΟ ΒΑΛΕΤΕ ΣΤΟ ΡΑΦΙ!</strong> Το «${esc(wb.t)}» ${wb.code ? `[${esc(wb.code)}] ` : ""}το περιμένει στις Κρατήσεις ο/η <strong>${esc(wh.student)} (${esc(wh.cls)})</strong>!</div>` +
          `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
            `<button type="button" class="dl-btn green" data-wb-deliver="${wb.id}" style="padding:7px 12px;font-size:12px;">✅ Παράδοση τώρα (14ημ)</button>` +
            `<button type="button" class="dl-btn amber" data-wb-lock48="${wb.id}" style="padding:7px 12px;font-size:12px;">🎒 Δέσμευση 48ώρου στο γραφείο</button>` +
            `<button type="button" class="dl-btn" data-wb-close="${wb.id}" style="padding:7px 10px;font-size:12px;">✕</button>` +
          `</div>` +
        `</div>`
      ).join("") +
      `<div style="padding:14px;border-radius:16px;background:var(--surface-2);border:1px solid var(--brd);margin-bottom:12px;">` +
        `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:9px;">` +
          `<div style="font-size:14px;font-weight:900;">⚡ Νέος Δανεισμός / Επιστροφή</div>` +
          `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
            `<button type="button" class="dl-btn amber" id="ln-btn-batch-ret" style="padding:7px 11px;font-size:12px;" title="Κρατάει την κάμερα ανοιχτή για γρήγορες επιστροφές στη σειρά με ήχο επιβεβαίωσης">🔄 Συνεχείς Επιστροφές</button>` +
            `<button type="button" class="dl-btn primary" id="ln-btn-scan" style="padding:7px 12px;font-size:12px;">📷 Σάρωση QR / ISBN</button>` +
          `</div>` +
        `</div>` +
     (swapStu ? `<div class="dl-lookup-status" style="background:#ecfdf5;color:#065f46;border-color:#10b981;margin-bottom:8px;">⇄ Έτοιμος νέος δανεισμός για: <strong>${esc(swapStu.student)} (${esc(swapStu.cls)})</strong> — σκανάρετε ή διαλέξτε το νέο βιβλίο!</div>` : "") +
        `<div id="ln-cam-slot"></div>` +
        `<input type="search" class="dl-inp" id="ln-book-q" placeholder="🔎 Γρήγορη εύρεση με κωδικό ραφιού ή τίτλο (π.χ. π5 ή Π-005)..." style="margin-bottom:8px;">` +
        `<div class="dl-form-row">` +
          `<select class="dl-sel" id="ln-book"></select>` +
          `<div style="display:flex;gap:6px;">` +
            `<select class="dl-sel" id="ln-cls" style="flex:1 1 auto;">${CLASSES.map(c => `<option value="${c}"${c === STATE.lastLoanCls ? " selected" : ""}>Τμήμα ${c}</option>`).join("")}</select>` +
            `<button type="button" class="dl-btn${STATE.lockLoanCls ? " primary" : ""}" id="ln-lock-cls" title="Κλείδωμα Τμήματος (όταν δανείζεται ολόκληρη τάξη)" style="padding:0 12px;flex-shrink:0;">${STATE.lockLoanCls ? "🔒" : "🔓"}</button>` +
          `</div>` +
        `</div>` +
     `<div id="ln-hold-alert" class="dl-wait-bridge" style="margin:0 0 9px;" hidden></div>` +
        `<div id="ln-book-hist" class="dl-hist-box" style="margin:0 0 9px;" hidden></div>` +
        `<div class="dl-form-row">` +
        `<input type="text" class="dl-inp" id="ln-student" list="dl-roster-dl" placeholder="Ονοματεπώνυμο Μαθητή * (ή πατήστε όνομα κάτω)">` +
          `<datalist id="dl-roster-dl"></datalist>` +
          `<select class="dl-sel" id="ln-days">` +
            `<option value="14" selected>📅 Διάρκεια: 14 ημέρες</option>` +
            `<option value="7">📅 Διάρκεια: 7 ημέρες</option>` +
            `<option value="21">📅 Διάρκεια: 21 ημέρες</option>` +
          `</select>` +
        `</div>` +
     `<div id="ln-cls-board" class="dl-cls-board" hidden></div>` +
        `<div id="ln-stu-chips" class="dl-stu-chips" hidden></div>` +
        `<div id="ln-stu-hist" class="dl-hist-box" style="margin:0 0 9px;" hidden></div>` +
        `<button type="button" class="dl-btn green" id="ln-submit" style="width:100%;">✅ Καταχώριση Δανεισμού</button>` +
      `</div>` +

      `<details class="dl-pack-panel" id="ln-pack-panel" ${STATE.packOpen || STATE.packDraft.length ? "open" : ""}>` +
        `<summary style="font-size:14px;font-weight:900;cursor:pointer;">🧳 Βαλίτσα Τάξης / Εργαστήρια Δεξιοτήτων (Ομαδικός Δανεισμός σε Τμήμα)</summary>` +
        `<div style="margin-top:11px;">` +
          `<div class="dl-form-row">` +
            `<select class="dl-sel" id="pk-cls">${CLASSES.map(c => `<option value="${c}"${c === STATE.packCls ? " selected" : ""}>Τμήμα ${c}</option>`).join("")}</select>` +
            `<input type="text" class="dl-inp" id="pk-topic" placeholder="Θέμα / Εκπ/κός (π.χ. Οικολογία - κα Λίτσα)" value="${esc(STATE.packTopic)}">` +
            `<select class="dl-sel" id="pk-days">` +
              `<option value="14"${STATE.packDays === 14 ? " selected" : ""}>📅 14 ημέρες</option>` +
              `<option value="21"${STATE.packDays === 21 ? " selected" : ""}>📅 21 ημέρες (3 εβδ.)</option>` +
              `<option value="30"${STATE.packDays === 30 ? " selected" : ""}>📅 30 ημέρες (1 μήνας)</option>` +
              `<option value="45"${STATE.packDays === 45 ? " selected" : ""}>📅 45 ημέρες (Εργαστήριο)</option>` +
            `</select>` +
          `</div>` +
          `<div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:8px;">` +
            `<button type="button" class="dl-btn primary" id="pk-btn-scan" style="padding:8px 12px;font-size:12.5px;">📷 Συνεχής Σάρωση Βαλίτσας</button>` +
            `<input type="search" class="dl-inp" id="pk-book-q" placeholder="🔎 Κωδικός (π.χ. ζω3) ή τίτλος + Enter..." style="flex:1 1 180px;min-width:0;">` +
            `<button type="button" class="dl-btn" id="pk-btn-add" style="padding:8px 13px;font-size:12.5px;">➕ Προσθήκη</button>` +
          `</div>` +
          `<select class="dl-sel" id="pk-book-sel" style="margin-bottom:9px;"></select>` +
          `<div id="pk-cam-slot"></div>` +
          `<div id="pk-draft-box"></div>` +
        `</div>` +
      `</details>` +

     `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">` +
     `<div id="ln-active-hdr" style="font-size:14.5px;font-weight:900;">📖 Ενεργοί Δανεισμοί (${esc(fmtLoansCountSummary(activeLoans, true))})${overdueLoans.length ? ` · <span style="color:#dc2626;">🔴 ${overdueLoans.length} εκπρόθεσμα</span>` : ""}</div>` +
      `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">` +
          (overdueLoans.length ? (
            `<button type="button" class="dl-btn amber" id="ln-copy-overdue" style="padding:6px 10px;font-size:12px;" title="Αντιγραφή λίστας εκπρόθεσμων ανά τμήμα για τους δασκάλους">📋 Σημείωμα Τμημάτων</button>` +
            `<button type="button" class="dl-btn" id="ln-print-overdue" style="padding:6px 10px;font-size:12px;" title="Εκτύπωση σημειωμάτων Α4 ανά τμήμα">🖨️ Εκτύπωση Εκπρόθεσμων</button>`
          ) : "") +
        `<input type="search" class="dl-inp" id="ln-filter-q" value="${esc(STATE.loanFltQ)}" placeholder="🔎 Μαθητής, τίτλος ή κωδικός..." style="width:auto;min-width:175px;flex:1 1 175px;padding:6px 11px;font-size:13px;">` +
          `<select class="dl-sel" id="ln-filter-cls" style="width:auto;padding:6px 12px;font-size:13px;">` +
            `<option value="ALL"${STATE.loanFltCls === "ALL" ? " selected" : ""}>Όλα τα Τμήματα</option>` +
          `<option value="OVERDUE"${STATE.loanFltCls === "OVERDUE" ? " selected" : ""}>🔴 Μόνο Εκπρόθεσμα</option>` +
            (activeLoans.some(l => l.cls === "Απόφοιτοι") || STATE.loanFltCls === "Απόφοιτοι"
              ? `<option value="Απόφοιτοι"${STATE.loanFltCls === "Απόφοιτοι" ? " selected" : ""}>🎓 Απόφοιτοι</option>`
              : "") +
            CLASSES.map(c => `<option value="${c}"${STATE.loanFltCls === c ? " selected" : ""}>${c}</option>`).join("") +
          `</select>` +
        `</div>` +
      `</div>` +
      `<div id="ln-active-list"></div>` +

      `<details style="margin-top:16px;padding:12px;border-radius:14px;border:1px solid var(--brd);background:var(--surface-2);">` +
        `<summary style="font-weight:900;cursor:pointer;">🏆 Στατιστικά Φιλαναγνωσίας ανά Τμήμα &amp; Δημοφιλή Βιβλία</summary>` +
        `<div style="margin-top:10px;display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;">` +
          `<div>` +
            `<div style="font-size:12.5px;font-weight:900;margin-bottom:6px;">🏫 Κατάταξη Τμημάτων (Επιστραμμένα / Σύνολο)</div>` +
            (clsStats.length
              ? clsStats.map((s, idx) => `<div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;padding:4px 0;border-bottom:1px solid var(--brd);"><span>${idx === 0 ? "🥇 " : (idx === 1 ? "🥈 " : (idx === 2 ? "🥉 " : "• "))}Τμήμα <strong>${esc(s.cls)}</strong></span><span><strong>${s.returned}</strong> διαβασμένα (${s.total} δαν.)</span></div>`).join("")
              : `<div style="font-size:12.5px;color:var(--text-muted);">Δεν υπάρχουν ακόμα δανεισμοί.</div>`) +
          `</div>` +
          `<div>` +
            `<div style="font-size:12.5px;font-weight:900;margin-bottom:6px;">🌟 Top 5 Βιβλία με τους Περισσότερους Δανεισμούς</div>` +
            (topBooks.length
              ? topBooks.map(b => `<div style="display:flex;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:700;padding:4px 0;border-bottom:1px solid var(--brd);"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(b.code ? `[${b.code}] ` : "")}${esc(b.t)}</span><span style="flex-shrink:0;"><strong>${b.cnt}x</strong></span></div>`).join("")
              : `<div style="font-size:12.5px;color:var(--text-muted);">Δεν υπάρχουν ακόμα δεδομένα.</div>`) +
          `</div>` +
        `</div>` +
      `</details>` +

    `<details id="ln-ros-details" style="margin-top:10px;padding:12px;border-radius:14px;border:1px solid var(--brd);background:var(--surface-2);" ${STATE.rosOpen ? "open" : ""}>` +
        `<summary style="font-weight:900;cursor:pointer;">👥 Μαθητολόγιο &amp; Αλλαγή Σχολικής Χρονιάς (${rosterEntries.length} μαθητές)</summary>` +
      `<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin:10px 0;">` +
          `<span style="font-size:12px;color:var(--text-muted);font-weight:700;">Επικολλήστε έτοιμη λίστα τμήματος από Excel/myschool ή τυπώστε QR σελιδοδείκτες.</span>` +
          `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
            `<button type="button" class="dl-btn green" id="ln-print-cls-bmk" style="padding:6px 11px;font-size:12px;" title="Εκτύπωση QR σελιδοδεικτών Α4 για το επιλεγμένο τμήμα">🔖 QR Σελιδοδείκτες Τμήματος</button>` +
            `<button type="button" class="dl-btn amber" id="ln-promote-year" style="padding:6px 11px;font-size:12px;">🎓 Νέα Σχολική Χρονιά (+1 Τάξη)</button>` +
          `</div>` +
        `</div>` +
        `<div style="padding:10px;border-radius:11px;background:var(--surface);border:1px solid var(--brd);margin-bottom:10px;">` +
          `<div class="dl-form-row" style="margin-bottom:7px;">` +
            `<select class="dl-sel" id="ros-bulk-cls" style="padding:7px 10px;font-size:13px;">${CLASSES.map(c => `<option value="${c}"${c === STATE.lastLoanCls ? " selected" : ""}>📥 Εισαγωγή στο Τμήμα ${c}</option>`).join("")}</select>` +
            `<select class="dl-sel" id="ros-bulk-fmt" style="padding:7px 10px;font-size:13px;">` +
              `<option value="myschool">📋 Από myschool (Επώνυμο Όνομα → Όνομα Ε.)</option>` +
              `<option value="firstlast">✂️ Όνομα Επώνυμο → Όνομα Ε.</option>` +
              `<option value="keep">✍️ Όπως γράφτηκαν (διόρθωση ΚΕΦΑΛΑΙΩΝ)</option>` +
            `</select>` +
          `</div>` +
          `<textarea class="dl-ta" id="ros-bulk-ta" placeholder="Επικολλήστε εδώ γραμμές μαθητών από Excel ή myschool (1 μαθητής ανά γραμμή)..." style="min-height:66px;font-size:13px;margin-bottom:7px;"></textarea>` +
          `<button type="button" class="dl-btn primary" id="ros-bulk-go" style="padding:7px 13px;font-size:12.5px;">📥 Μαζική Προσθήκη στο Τμήμα</button>` +
        `</div>` +
        `<div id="ln-ros-list" style="max-height:220px;overflow-y:auto;display:flex;flex-direction:column;gap:5px;"></div>` +
      `</details>`;

  const bookSel = document.getElementById("ln-book");
    const bookQInp = document.getElementById("ln-book-q");
    const stuInp = document.getElementById("ln-student");
    const clsSel = document.getElementById("ln-cls");
    const lnSubBtn = document.getElementById("ln-submit");
    let pendingChipSwapLid = "";

    const populateBookSelect = (qStr = "", keepId = "") => {
      const qTokens = expandQueryTokens(qStr);
      if (qTokens.length) ensureCatalogSearchIdx();
      const matchFn = (b) => matchesQueryTokens(qTokens, b._s, () => getBookPhon(b));
      const availMatches = !qTokens.length ? availBooks : availBooks.filter(matchFn);
      const outMatches = qTokens.length
        ? outBooks.filter(matchFn)
        : (keepId ? outBooks.filter(b => b.id === keepId) : []);
      const list = [...availMatches, ...outMatches];
      if (!list.length) {
        bookSel.innerHTML = `<option value="">Δεν βρέθηκε βιβλίο με αυτό το κριτήριο</option>`;
      } else {
        const firstTk = qTokens.length === 1 ? qTokens[0] : null;
        const exactCode = firstTk ? list.find(b => {
          const cVariants = buildCodeSearch(b.code).split(" ");
          return cVariants.includes(firstTk.t) || firstTk.alts.some(a => cVariants.includes(a));
        }) : null;
        const targetObj = exactCode || list.find(b => b.id === keepId) || list[0];
        const targetId = targetObj.id;
        let shown = list.slice(0, 80);
        if (!shown.some(b => b.id === targetId)) shown = [targetObj, ...shown.slice(0, 79)];
        const moreCnt = list.length - shown.length;
        bookSel.innerHTML = shown.map(b =>
          `<option value="${b.id}"${b.id === targetId ? " selected" : ""}>${b.avail > 0 ? "" : "🟠 "}${esc(b.code ? `[${b.code}] ` : "")}${esc(b.t)} (${b.avail > 0 ? `${b.avail} διαθ.` : "Δανεισμένο — Αυτο-επιστροφή"})</option>`
        ).join("") + (moreCnt > 0 ? `<option value="" disabled>➕ ${moreCnt} ακόμα βιβλία — γράψτε κωδικό ή τίτλο πάνω για φιλτράρισμα</option>` : "");
      }
      refreshHistoryHints();
    };
 const paintStudentChips = () => {
      const chipsBox = document.getElementById("ln-stu-chips");
      const boardBox = document.getElementById("ln-cls-board");
      if (!chipsBox) return;
      const chosenCls = clsSel.value;
      const clsHolds = Object.entries(STATE.holds || {})
        .map(([id, h]) => (h && h.cls === chosenCls && isHoldActive(h, nowMs) ? { id, ...h } : null))
        .filter(Boolean);

      const clsStudents = rosterEntries
        .filter(r => r.cls === chosenCls)
        .map(r => ({ name: r.name, _ns: r._ns, loans: [], holds: [] }));

      const findUniqueStuRow = (candName) => {
        const cn = norm(candName);
        if (!cn) return null;
        const exact = clsStudents.find(x => x._ns === cn);
        if (exact) return exact;
        const fuzzy = clsStudents.filter(x => sameStudentName(x.name, candName));
        return fuzzy.length === 1 ? fuzzy[0] : null;
      };

      activeLoans.filter(l => l.cls === chosenCls && !l.packId).forEach(l => {
        let row = findUniqueStuRow(l.student);
        if (!row) {
          row = { name: l.student, _ns: l._ns, loans: [], holds: [] };
          clsStudents.push(row);
        }
        row.loans.push(l);
      });
      clsHolds.forEach(h => {
        let row = findUniqueStuRow(h.student);
        if (!row) {
          row = { name: h.student, _ns: norm(h.student), loans: [], holds: [] };
          clsStudents.push(row);
        }
        row.holds.push(h);
      });
    clsStudents.sort((a, b) => cmpEl(a.name, b.name));

      if (STATE.lockLoanCls && boardBox) {
        chipsBox.hidden = true;
        boardBox.hidden = false;
        const selBook = getBook(bookSel.value);
        const canQuickLoan = Boolean(selBook && isBookLoanable(selBook));
        const withLoanCnt = clsStudents.filter(s => s.loans.length > 0).length;
        boardBox.innerHTML =
          `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;font-size:12.5px;font-weight:900;">` +
            `<span>🏫 Λειτουργία Τμήματος ${esc(chosenCls)} (${clsStudents.length} μαθητές)</span>` +
            `<span style="font-size:11.5px;color:var(--text-muted);">🟢 ${Math.max(0, clsStudents.length - withLoanCnt)} ελεύθεροι · 🟠 ${withLoanCnt} με βιβλίο${clsHolds.length ? ` · 🎒 ${clsHolds.length} κρατήσεις` : ""}</span>` +
          `</div>` +
          (!clsStudents.length
            ? `<div style="margin-top:8px;font-size:12px;color:var(--text-muted);font-weight:700;">Δεν υπάρχουν μαθητές στο ${esc(chosenCls)} ακόμα — επικολλήστε τη λίστα κάτω στο Μαθητολόγιο!</div>`
            : `<div class="dl-cls-list">` +
                clsStudents.map(s => {
                  const sLoans = s.loans;
                  const sHold = s.holds[0] || null;
                  const sHoldBk = sHold ? getBook(sHold.bookId) : null;
                  const holdSubHtml = sHold
                    ? `<div style="font-size:11.5px;font-weight:800;margin-top:2px;">🎒 Κράτηση: <strong>${esc(sHold.code ? `[${sHold.code}] ` : "")}${esc(sHold.bookTitle)}</strong>${sHoldBk && isBookLoanable(sHoldBk) ? " (Στο ράφι)" : " (Αναμονή)"}</div>`
                    : "";
                 const holdDeliverBtn = (sHold && sHoldBk && isBookLoanable(sHoldBk))
                    ? `<button type="button" class="dl-btn amber" data-brd-hold="${sHold.id}" style="padding:5px 8px;font-size:11px;">🎒 Παράδοση [${esc(sHold.code || "Κράτ.")}]</button>`
                    : "";
                  if (sLoans.length) {
                    const anyOv = sLoans.some(ln => isLoanOverdue(ln, nowMs));
                    if (sLoans.length === 1) {
                      const fl = sLoans[0];
                      const canInstantSwap = Boolean(canQuickLoan && selBook.id !== fl.bookId);
                      return `<div class="dl-cls-row ${anyOv ? "is-overdue" : "has-loan"}">` +
                        `<div style="min-width:0;flex:1;">` +
                          `<div><button type="button" class="dl-stu-link" data-open-rdr="${esc(s.name)}" data-rdr-cls="${esc(chosenCls)}" title="Ατομική Καρτέλα Αναγνώστη">👦 ${esc(s.name)}</button></div>` +
                          `<div style="font-size:11.5px;font-weight:700;">🟠 ${esc(fl.code ? `[${fl.code}] ` : "")}${esc(fl.bookTitle)} · έως ${esc(fl.dueStr || "-")}${anyOv ? " 🔴" : ""}</div>` +
                          holdSubHtml +
                        `</div>` +
                        `<div style="display:flex;gap:4px;flex-wrap:wrap;">` +
                          holdDeliverBtn +
                          (canInstantSwap
                            ? `<button type="button" class="dl-btn green" data-brd-qswap="${fl.id}" style="padding:5px 8px;font-size:11px;" title="Ακαριαία επιστροφή παλιού &amp; χρέωση του επιλεγμένου βιβλίου">⇄ Αλλαγή με [${esc(selBook.code || selBook.t.slice(0, 12))}]</button>`
                            : `<button type="button" class="dl-btn green" data-brd-swap="${fl.id}" style="padding:5px 8px;font-size:11px;" title="Επιστροφή &amp; επιλογή νέου βιβλίου">⇄ Αλλαγή</button>`) +
                          `<button type="button" class="dl-btn primary" data-brd-ret="${fl.id}" style="padding:5px 8px;font-size:11px;">↩️ Επιστρ.</button>` +
                          `<button type="button" class="dl-btn amber" data-brd-dmg="${fl.id}" style="padding:5px 7px;font-size:11px;" title="Επιστροφή &amp; δήλωση φθοράς">🛠️</button>` +
                        `</div>` +
                      `</div>`;
                    }
                    return `<div class="dl-cls-row ${anyOv ? "is-overdue" : "has-loan"}" style="flex-direction:column;align-items:stretch;gap:6px;">` +
                      `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;">` +
                        `<div><button type="button" class="dl-stu-link" data-open-rdr="${esc(s.name)}" data-rdr-cls="${esc(chosenCls)}" title="Ατομική Καρτέλα Αναγνώστη">👦 ${esc(s.name)}</button> <span class="dl-pill" style="padding:1px 7px;font-size:10.5px;">${sLoans.length} βιβλία</span></div>` +
                        holdDeliverBtn +
                      `</div>` +
                      sLoans.map(ln => {
                        const lnOv = isLoanOverdue(ln, nowMs);
                        const canInstantSwap = Boolean(canQuickLoan && selBook.id !== ln.bookId);
                        return `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:5px;padding-top:5px;border-top:1px dashed var(--brd);">` +
                          `<div style="min-width:0;flex:1;font-size:11.5px;font-weight:700;">🟠 ${esc(ln.code ? `[${ln.code}] ` : "")}${esc(ln.bookTitle)} · έως ${esc(ln.dueStr || "-")}${lnOv ? " 🔴" : ""}</div>` +
                          `<div style="display:flex;gap:4px;flex-wrap:wrap;">` +
                            (canInstantSwap
                              ? `<button type="button" class="dl-btn green" data-brd-qswap="${ln.id}" style="padding:4px 8px;font-size:11px;" title="Ακαριαία επιστροφή αυτού &amp; χρέωση του επιλεγμένου βιβλίου">⇄ Αλλαγή με [${esc(selBook.code || selBook.t.slice(0, 12))}]</button>`
                              : `<button type="button" class="dl-btn green" data-brd-swap="${ln.id}" style="padding:4px 8px;font-size:11px;" title="Επιστροφή &amp; επιλογή νέου βιβλίου">⇄ Αλλαγή</button>`) +
                            `<button type="button" class="dl-btn primary" data-brd-ret="${ln.id}" style="padding:4px 8px;font-size:11px;">↩️ Επιστρ.</button>` +
                            `<button type="button" class="dl-btn amber" data-brd-dmg="${ln.id}" style="padding:4px 7px;font-size:11px;" title="Επιστροφή &amp; δήλωση φθοράς">🛠️</button>` +
                          `</div>` +
                        `</div>`;
                      }).join("") +
                      holdSubHtml +
                    `</div>`;
                  }
                  return `<div class="dl-cls-row"${sHold ? ` style="border-color:var(--accent);"` : ""}>` +
                    `<div style="min-width:0;flex:1;"><span>🟢 <button type="button" class="dl-stu-link" data-open-rdr="${esc(s.name)}" data-rdr-cls="${esc(chosenCls)}" title="Ατομική Καρτέλα Αναγνώστη">${esc(s.name)}</button></span>${holdSubHtml}</div>` +
                    `<div style="display:flex;gap:5px;flex-wrap:wrap;">` +
                      holdDeliverBtn +
                      `<button type="button" class="dl-btn" data-tap-stu="${esc(s.name)}" style="padding:5px 9px;font-size:11px;">👦 Επιλογή</button>` +
                      (canQuickLoan ? `<button type="button" class="dl-btn green" data-brd-loan="${esc(s.name)}" style="padding:5px 9px;font-size:11px;">⚡ Χρέωση [${esc(selBook.code || selBook.t.slice(0, 12))}]</button>` : "") +
                    `</div>` +
                  `</div>`;
                }).join("") +
              `</div>`);
        return;
      }

      if (boardBox) { boardBox.hidden = true; boardBox.textContent = ""; }
      if (!clsStudents.length) {
        chipsBox.hidden = true;
        chipsBox.textContent = "";
        return;
      }
      const curTyped = norm(stuInp.value);
      chipsBox.hidden = false;
      chipsBox.innerHTML = clsStudents.map(r => {
        const openN = r.loans.length;
        const isSel = curTyped && curTyped === r._ns;
        return `<button type="button" class="dl-stu-chip${openN ? " has-open" : ""}${isSel ? " is-on" : ""}" data-tap-stu="${esc(r.name)}" data-ns="${esc(r._ns)}">` +
          `<span>${esc(r.name)}</span>` +
          (openN ? `<span>(${openN})</span>` : "") +
        `</button>`;
      }).join("");
    };

    const syncSelectedStuChip = () => {
      const chipsBox = document.getElementById("ln-stu-chips");
      if (!chipsBox || chipsBox.hidden) return;
      const curTyped = norm(stuInp.value);
      chipsBox.querySelectorAll(".dl-stu-chip").forEach(c => {
        c.classList.toggle("is-on", Boolean(curTyped && c.dataset.ns === curTyped));
      });
    };

    document.getElementById("ln-stu-chips")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tap-stu]");
      if (!btn) return;
      stuInp.value = btn.dataset.tapStu;
      stuInp.dataset.clsLocked = "1";
      refreshHistoryHints(false);
    });

    document.getElementById("ln-cls-board")?.addEventListener("click", async (e) => {
      const chosenCls = clsSel.value;
    const holdBtn = e.target.closest("[data-brd-hold]");
      if (holdBtn) {
        const hObj = STATE.holds[holdBtn.dataset.brdHold] ? { id: holdBtn.dataset.brdHold, ...STATE.holds[holdBtn.dataset.brdHold] } : null;
        const hBk = hObj ? getBook(hObj.bookId) : null;
        if (!hObj || !hBk || !isBookLoanable(hBk)) return;
        if (!confirmHoldStudentOpenLoans(hObj.cls, hObj.student)) return;
        holdBtn.disabled = true;
        removeWaitlistNotice(hBk.id);
        await fulfillHoldDirectly(hObj, hBk);
        showToast(`✅ Παραδόθηκε στον/στην ${hObj.student} (${hObj.cls})!`);
        renderAdminShell(document.getElementById("dl-admin-root"), "loans", "");
        return;
      }
      const tapBtn = e.target.closest("[data-tap-stu]");
      if (tapBtn) {
        stuInp.value = tapBtn.dataset.tapStu;
        stuInp.dataset.clsLocked = "1";
        refreshHistoryHints(false);
        return;
      }
      const loanBtn = e.target.closest("[data-brd-loan]");
      if (loanBtn) {
        stuInp.value = loanBtn.dataset.brdLoan;
        stuInp.dataset.clsLocked = "1";
        lnSubBtn?.click();
        return;
      }
      const retBtn = e.target.closest("[data-brd-ret]");
      if (retBtn) { retBtn.disabled = true; returnLoanById(retBtn.dataset.brdRet); return; }
      const dmgBtn = e.target.closest("[data-brd-dmg]");
      if (dmgBtn) { dmgBtn.disabled = true; returnLoanById(dmgBtn.dataset.brdDmg, null, true); return; }
      const swapBtn = e.target.closest("[data-brd-swap]");
      if (swapBtn) {
        const ol = STATE.loans[swapBtn.dataset.brdSwap];
        swapBtn.disabled = true;
        returnLoanById(swapBtn.dataset.brdSwap, ol ? { student: resolveCanonicalRosterStudent(ol.cls, ol.student), cls: ol.cls } : null);
        return;
      }
      const qswapBtn = e.target.closest("[data-brd-qswap]");
      if (qswapBtn) {
        const oldLid = qswapBtn.dataset.brdQswap;
        const oldLoan = STATE.loans[oldLid];
        const newBook = getBook(bookSel.value);
        if (!oldLoan || oldLoan.retTs || !newBook || !isBookLoanable(newBook) || newBook.id === oldLoan.bookId) return;
        const student = resolveCanonicalRosterStudent(chosenCls, oldLoan.student);
        const stuNorm = norm(student);
        const bookHolds = getHoldsForBook(newBook.id);
       const matchingHold = bookHolds.find(h => h.cls === chosenCls && sameStudentName(h.student, student, chosenCls));
        if (!matchingHold && bookHolds.length > 0 && countActiveHoldLocks(newBook.id) >= newBook.avail) {
          const fh = bookHolds[0];
          if (!confirm(`🎒 Προσοχή: Το «${newBook.t}» είναι κρατημένο από τον/την ${fh.student} (${fh.cls})!\nΘέλετε σίγουρα να δοθεί στον/στην ${student};`)) return;
        }
        const prevSame = yearLoans.find(l => l.bookId === newBook.id && (l._ns === stuNorm || (l.cls === chosenCls && sameStudentName(l.student, student, chosenCls))));
        if (prevSame && !confirm(`⚠️ Ο/Η ${student} έχει ξαναδανειστεί φέτος το «${newBook.t}» (${fmtShortTs(prevSame.outTs)})!\nΘέλετε σίγουρα να καταχωριστεί ξανά;`)) return;

        qswapBtn.disabled = true;
        qswapBtn.textContent = "⏳...";
        const nowTs = Date.now();
        await STATE.fbDb.ref(`loans/${oldLid}/retTs`).set(nowTs);
        oldLoan.retTs = nowTs;
      const oldBk = getBook(oldLoan.bookId);
        if (oldBk) {
          const oa = calcTrueAvail(oldBk.id, oldBk.copies);
          const od = calcEarliestDue(oldBk.id, oa);
          const opcls = calcPackCls(oldBk.id, oa);
          const orc = (oldBk.rc || 0) + 1;
          await STATE.fbDb.ref(`catalog/${oldBk.id}`).update({ avail: oa, due: od, pcls: opcls || null, rc: orc });
          syncLocalCatalogPatch(oldBk.id, { avail: oa, due: od, pcls: opcls, rc: orc });
        }
        const waitingOld = getNextHoldForBook(oldLoan.bookId);
        if (waitingOld) enqueueWaitlistNotice(oldLoan.bookId);

        const days = parseInt(document.getElementById("ln-days")?.value || "14", 10) || 14;
        const dueMs = calcDueEndMs(days, nowTs);
        const dueStr = fmtShortTs(dueMs);
        const loanRef = STATE.fbDb.ref("loans").push();
        const loanObj = { bookId: newBook.id, bookTitle: newBook.t, code: newBook.code || "", student, cls: chosenCls, outTs: nowTs, dueMs, dueStr };
        await loanRef.set(loanObj);
        STATE.loans[loanRef.key] = loanObj;

        if (matchingHold) {
          delete STATE.holds[matchingHold.id];
          removeWaitlistNotice(newBook.id);
          await STATE.fbDb.ref(`holds/${matchingHold.id}`).remove().catch(() => {});
          await markHoldKeyDone(matchingHold.id);
        }
        const rKey = makeSlug(`${chosenCls}-${student}`);
        if (rKey) {
          STATE.roster[rKey] = { name: student, cls: chosenCls };
          STATE.fbDb.ref(`roster/${rKey}`).set({ name: student, cls: chosenCls }).catch(() => {});
        }

      const na = calcTrueAvail(newBook.id, newBook.copies);
        const nd = calcEarliestDue(newBook.id, na);
        const npcls = calcPackCls(newBook.id, na);
        await STATE.fbDb.ref(`catalog/${newBook.id}`).update({ avail: na, due: nd, pcls: npcls || null });
        if (na <= 0) await promoteRemainingHoldsToWaitlist(newBook.id, na);
        syncLocalCatalogPatch(newBook.id, { avail: na, due: nd, pcls: npcls });
        if (matchingHold || na <= 0) await refreshBookHoldLock(newBook.id);

        recordBackupOp(2);
        const nextReadTotal = (STATE.meta.readTotal || 0) + 1;
        await bumpMetaTs({ readTotal: nextReadTotal });
        renderGoalBar();
        if (waitingOld) {
          playScanBeep(false);
          setTimeout(() => playScanBeep(false), 140);
        }
        showToast(
          waitingOld
            ? `🔔 Αλλάχθηκε! Κρατήστε στην άκρη το «${oldLoan.bookTitle}» για ${waitingOld.student} (${waitingOld.cls})!`
            : `⇄ ${student}: Επέστρεψε & πήρε το [${newBook.code || newBook.t.slice(0, 18)}]!`,
          Boolean(waitingOld)
        );
        renderAdminShell(document.getElementById("dl-admin-root"), "loans", "");
      }
    });

  const getHoldsForBook = (bId) => {
      const now = Date.now();
      return Object.entries(STATE.holds || {})
        .map(([id, h]) => (h && h.bookId === bId && isHoldActive(h, now) ? { id, ...h } : null))
        .filter(Boolean)
        .sort((a, b) => (Number(Boolean(a.waitlist)) - Number(Boolean(b.waitlist))) || ((a.ts || 0) - (b.ts || 0)));
    };

  const refreshHistoryHints = (withBookAndBoard = true) => {
      const bId = bookSel.value;
      const bObj = getBook(bId);
      const bHistBox = document.getElementById("ln-book-hist");
      const sHistBox = document.getElementById("ln-stu-hist");
      const hAlertBox = document.getElementById("ln-hold-alert");

      if (withBookAndBoard) {
        const openForSelected = (bObj && bObj.avail <= 0) ? activeLoans.filter(l => l.bookId === bObj.id && !l.retTs) : [];
        if (lnSubBtn) {
          lnSubBtn.textContent = openForSelected.length
            ? `⇄ Αυτόματη Επιστροφή (από ${openForSelected[0].student}) & Νέος Δανεισμός`
            : "✅ Καταχώριση Δανεισμού";
        }
        if (hAlertBox) {
        const bHolds = bId ? getHoldsForBook(bId) : [];
        if (bHolds.length && bObj) {
          const fh = bHolds[0];
          hAlertBox.hidden = false;
          hAlertBox.innerHTML =
            `<div style="margin-bottom:7px;">🎒 <strong>ΚΡΑΤΗΜΕΝΟ ΒΙΒΛΙΟ:</strong> Το έχει ζητήσει ο/η <strong>${esc(fh.student)} (${esc(fh.cls)})</strong>${bHolds.length > 1 ? ` (+${bHolds.length - 1} ακόμα)` : ""}!</div>` +
            `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
              `<button type="button" class="dl-btn amber" id="ln-fill-hold" style="padding:6px 11px;font-size:12px;">👦 Επιλογή ${esc(fh.student)}</button>` +
              (bObj.avail > 0 && !bObj.st ? `<button type="button" class="dl-btn green" id="ln-ok-hold-now" style="padding:6px 11px;font-size:12px;">✅ Άμεση Παράδοση (14ημ)</button>` : "") +
            `</div>`;
          hAlertBox.querySelector("#ln-fill-hold")?.addEventListener("click", () => {
            clsSel.value = fh.cls;
            STATE.lastLoanCls = fh.cls;
            stuInp.value = fh.student;
            stuInp.dataset.clsLocked = "1";
            syncRosterDatalist();
            refreshHistoryHints();
          });
       hAlertBox.querySelector("#ln-ok-hold-now")?.addEventListener("click", async (ev) => {
            if (!confirmHoldStudentOpenLoans(fh.cls, fh.student)) return;
            ev.currentTarget.disabled = true;
            removeWaitlistNotice(bObj.id);
            await fulfillHoldDirectly(fh, bObj);
            showToast(`✅ Παραδόθηκε στον/στην ${fh.student} (${fh.cls})!`);
            renderAdminShell(document.getElementById("dl-admin-root"), "loans", "");
          });
        } else {
          hAlertBox.hidden = true;
          hAlertBox.textContent = "";
        }
      }

    if (bId && bHistBox) {
        const bHistory = allLoans.filter(l => l.bookId === bId).sort((a, b) => (b.outTs || 0) - (a.outTs || 0));
        const lastRet = bHistory.find(l => l.retTs);
        const maintWarn = bObj?.st ? `<div style="color:#b45309;font-weight:900;margin-bottom:3px;">🛠️ Προσοχή: Το βιβλίο είναι δηλωμένο «${bObj.st === "hidden" ? "Κρυφό" : "Σε επιδιόρθωση"}»!</div>` : "";
        const noteHint = bObj?.note ? `<div style="font-weight:800;margin-bottom:3px;">📝 ${esc(bObj.note)}</div>` : "";
        const healHtml = openForSelected.length ? (
          `<div style="padding:7px 9px;margin-bottom:6px;border-radius:9px;background:#fffbeb;border:1px solid #f59e0b;color:#92400e;">` +
            `<div style="font-weight:900;margin-bottom:5px;">🟠 Ξεχασμένη Επιστροφή; Φαίνεται χρεωμένο στον/στην:</div>` +
            (openForSelected.length > 1
              ? `<select class="dl-sel" id="ln-heal-lid" style="padding:5px 9px;font-size:12px;margin-bottom:6px;">` +
                  openForSelected.map(ol => `<option value="${ol.id}">${esc(ol.student)} (${esc(ol.cls)}) — έως ${esc(ol.dueStr || "-")}</option>`).join("") +
                `</select>`
              : `<div style="font-weight:800;margin-bottom:6px;">👦 <strong>${esc(openForSelected[0].student)} (${esc(openForSelected[0].cls)})</strong> · έως ${esc(openForSelected[0].dueStr || "-")}</div>`) +
            `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">` +
              `<span style="font-size:11.5px;font-weight:700;">Γράψτε κάτω τον νέο μαθητή για αυτόματη επιστροφή + δανεισμό, ή:</span>` +
              `<button type="button" class="dl-btn primary" id="ln-heal-onlyret" style="padding:4px 10px;font-size:11.5px;">↩️ Μόνο Επιστροφή στο Ράφι</button>` +
            `</div>` +
          `</div>`
        ) : "";
        bHistBox.hidden = false;
        bHistBox.className = "dl-hist-box" + (openForSelected.length ? " is-warn" : "");
        bHistBox.innerHTML = healHtml + maintWarn + noteHint + (lastRet
          ? `🕒 <strong>Τελευταίος αναγνώστης:</strong> ${esc(lastRet.student)} (${esc(lastRet.cls)}) · επεστράφη ${fmtShortTs(lastRet.retTs)} · Σύνολο δανεισμών: <strong>${bHistory.length}</strong>`
          : (bHistory.length
              ? `📖 Ενεργός δανεισμός τώρα (${bHistory.length} συνολικά) · κανένα προηγούμενο ιστορικό επιστροφής.`
              : `✨ Πρώτος δανεισμός — δεν έχει ξαναδανειστεί αυτό το βιβλίο.`));
        bHistBox.querySelector("#ln-heal-onlyret")?.addEventListener("click", (ev) => {
          const lid = document.getElementById("ln-heal-lid")?.value || openForSelected[0]?.id;
          if (lid) { ev.currentTarget.disabled = true; returnLoanById(lid); }
        });
        bHistBox.querySelector("#ln-heal-lid")?.addEventListener("change", (ev) => {
          const picked = openForSelected.find(x => x.id === ev.target.value);
          if (picked && lnSubBtn) lnSubBtn.textContent = `⇄ Αυτόματη Επιστροφή (από ${picked.student}) & Νέος Δανεισμός`;
        });
   } else if (bHistBox) {
          bHistBox.hidden = true;
        }
      }

      let autoSwitchedCls = false;
      const typedName = norm(stuInp.value);
      if (typedName.length >= 2 && sHistBox) {
        const matchedRoster = rosterEntries.find(r => r._ns === typedName && (!STATE.lockLoanCls || r.cls === clsSel.value))
          || (!STATE.lockLoanCls ? rosterEntries.find(r => r._ns === typedName) : null);
        if (matchedRoster && matchedRoster.cls && clsSel.value !== matchedRoster.cls && !stuInp.dataset.clsLocked && !STATE.lockLoanCls) {
          clsSel.value = matchedRoster.cls;
          STATE.lastLoanCls = matchedRoster.cls;
          autoSwitchedCls = true;
        }
        const stuLoans = yearLoans.filter(l => l._ns === typedName && (!stuInp.dataset.clsLocked || l.cls === clsSel.value)).sort((a, b) => (b.outTs || 0) - (a.outTs || 0));
        if (stuLoans.length) {
          const sameBookHit = bId ? stuLoans.find(l => l.bookId === bId) : null;
          const openStuLoans = stuLoans.filter(l => !l.retTs && !l.packId);
          const readCnt = stuLoans.filter(l => l.retTs).length;
          sHistBox.hidden = false;
          sHistBox.className = "dl-hist-box" + ((sameBookHit || openStuLoans.length) ? " is-warn" : "");
          sHistBox.innerHTML =
            (sameBookHit ? `<div style="font-weight:900;margin-bottom:4px;">⚠️ ΠΡΟΣΟΧΗ: Ο/Η ${esc(stuLoans[0].student)} έχει ήδη πάρει αυτό το βιβλίο (${fmtShortTs(sameBookHit.outTs)})!</div>` : "") +
            openStuLoans.map(ol =>
              `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;padding:6px 8px;margin-bottom:5px;border-radius:9px;background:var(--surface);border:1px solid var(--brd);color:var(--text-main);">` +
                `<span style="font-size:12px;font-weight:800;">🟠 Κρατάει: <strong>${esc(ol.code ? `[${ol.code}] ` : "")}${esc(ol.bookTitle)}</strong> (έως ${esc(ol.dueStr || "-")})</span>` +
                `<div style="display:flex;gap:5px;flex-wrap:wrap;">` +
                  (bObj && bObj.id !== ol.bookId && bObj.avail > 0
                    ? `<button type="button" class="dl-btn green" data-chip-swap="${ol.id}" style="padding:4px 9px;font-size:11.5px;">⇄ Επέστρεψε &amp; παίρνει το νέο</button>`
                    : "") +
                  `<button type="button" class="dl-btn primary" data-chip-ret="${ol.id}" style="padding:4px 9px;font-size:11.5px;">↩️ Επιστροφή</button>` +
                `</div>` +
              `</div>`
            ).join("") +
            `<div>👦 <strong>Ιστορικό Μαθητή:</strong> ${readCnt} διαβασμένα · ${openStuLoans.length} ενεργά τώρα. ` +
            `<span style="color:var(--text-muted);">(${stuLoans.slice(0, 4).map(x => esc(x.bookTitle.slice(0, 24))).join(", ")}${stuLoans.length > 4 ? "…" : ""})</span></div>`;

          sHistBox.querySelectorAll("[data-chip-ret]").forEach(b => {
            b.addEventListener("click", () => {
              const ol = STATE.loans[b.dataset.chipRet];
              b.disabled = true;
              returnLoanById(b.dataset.chipRet, ol ? { student: ol.student, cls: ol.cls } : null);
            });
          });
         sHistBox.querySelectorAll("[data-chip-swap]").forEach(b => {
            b.addEventListener("click", () => {
              if (!STATE.loans[b.dataset.chipSwap] || !bObj || bObj.avail <= 0) return;
              pendingChipSwapLid = b.dataset.chipSwap;
              lnSubBtn?.click();
            });
          });
        } else {
          sHistBox.hidden = true;
        }
     } else if (sHistBox) {
        sHistBox.hidden = true;
      }
      if (withBookAndBoard || autoSwitchedCls) paintStudentChips();
      else syncSelectedStuChip();
    };

    populateBookSelect("", preselectedBookId);
    bookQInp.addEventListener("input", () => populateBookSelect(bookQInp.value, bookSel.value), { passive: true });
    bookSel.addEventListener("change", () => refreshHistoryHints(true));
   let stuHintTimer = 0;
    stuInp.addEventListener("input", () => {
      clearTimeout(stuHintTimer);
      stuHintTimer = setTimeout(() => { if (stuInp.isConnected) refreshHistoryHints(false); }, 60);
    }, { passive: true });

const paintLoansList = () => {
      const flt = document.getElementById("ln-filter-cls")?.value || STATE.loanFltCls || "ALL";
      const qRaw = document.getElementById("ln-filter-q")?.value ?? STATE.loanFltQ ?? "";
      STATE.loanFltCls = flt;
      STATE.loanFltQ = qRaw;
      const qTokens = expandQueryTokens(qRaw);
      const box = document.getElementById("ln-active-list");
      const now = Date.now();
      const hdrEl = document.getElementById("ln-active-hdr");
      if (hdrEl) {
        const liveOvCnt = activeLoans.reduce((n, l) => n + (!l.retTs && isLoanOverdue(l, now) ? 1 : 0), 0);
        hdrEl.innerHTML = `📖 Ενεργοί Δανεισμοί (${esc(fmtLoansCountSummary(activeLoans, true))})${liveOvCnt ? ` · <span style="color:#dc2626;">🔴 ${liveOvCnt} εκπρόθεσμα</span>` : ""}`;
        const cpOv = document.getElementById("ln-copy-overdue");
        const prOv = document.getElementById("ln-print-overdue");
        if (cpOv) cpOv.hidden = liveOvCnt === 0;
        if (prOv) prOv.hidden = liveOvCnt === 0;
      }
      const rows = activeLoans.filter(l => {
        if (flt === "OVERDUE" && !isLoanOverdue(l, now)) return false;
        if (flt !== "ALL" && flt !== "OVERDUE" && l.cls !== flt) return false;
     if (qTokens.length) {
          const hay = `${l._ns} ${norm(l.bookTitle)} ${buildCodeSearch(l.code)} ${norm(l.cls)}`;
          if (!matchesQueryTokens(qTokens, hay)) return false;
        }
        return true;
      });
      if (!rows.length) {
        box.innerHTML = `<div style="padding:20px;text-align:center;color:var(--text-muted);font-weight:700;">Κανένας ενεργός δανεισμός σε αυτό το φίλτρο.</div>`;
        return;
      }
      const packMap = new Map();
      const singleRows = [];
      rows.forEach(l => {
        if (l.packId) {
          if (!packMap.has(l.packId)) packMap.set(l.packId, []);
          packMap.get(l.packId).push(l);
        } else {
          singleRows.push(l);
        }
      });

      const packsHtml = Array.from(packMap.entries()).map(([pid, pLoans]) => {
        const first = pLoans[0];
        const overdue = pLoans.some(x => isLoanOverdue(x, now));
        return `<div class="dl-pack-card${overdue ? " is-overdue" : ""}">` +
          `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">` +
            `<div>` +
              `<div style="font-size:13.5px;font-weight:900;">🧳 ${esc(first.student)} <span class="dl-pill" style="padding:2px 8px;">${esc(first.cls)}</span> <span class="dl-pill" style="padding:2px 8px;">${pLoans.length} βιβλία</span></div>` +
              `<div style="font-size:12px;font-weight:800;margin-top:2px;">📅 Έως <strong>${esc(first.dueStr || "-")}</strong>${overdue ? " · 🔴 ΕΚΠΡΟΘΕΣΜΗ ΒΑΛΙΤΣΑ" : ""}</div>` +
            `</div>` +
            `<div style="display:flex;gap:6px;flex-wrap:wrap;">` +
              `<button type="button" class="dl-btn" data-ext-pack="${esc(pid)}" style="padding:7px 10px;font-size:12px;">⏳ +14ημ Όλα</button>` +
              `<button type="button" class="dl-btn green" data-ret-pack="${esc(pid)}" style="padding:7px 12px;font-size:12px;">↩️ Επιστροφή Βαλίτσας (${pLoans.length})</button>` +
            `</div>` +
          `</div>` +
     `<div class="dl-pack-chips">` +
            pLoans.map(pl =>
              `<span class="dl-pack-chip">` +
                `<span>${esc(pl.code ? `[${pl.code}] ` : "")}${esc(pl.bookTitle.slice(0, 26))}</span>` +
                `<button type="button" class="dl-btn" data-ret-loan="${pl.id}" title="Μεμονωμένη επιστροφή" style="padding:1px 6px;font-size:11px;border-radius:99px;">↩️</button>` +
              `</span>`
            ).join("") +
          `</div>` +
        `</div>`;
      }).join("");

      const singlesHtml = singleRows.map(l => {
        const overdue = isLoanOverdue(l, now);
        return `<div class="dl-list-row${overdue ? " is-overdue" : ""}">` +
          `<div style="min-width:0;flex:1;">` +
            `<div style="font-size:13.5px;font-weight:900;"><button type="button" class="dl-stu-link" data-open-rdr="${esc(l.student)}" data-rdr-cls="${esc(l.cls)}" title="Ατομική Καρτέλα Αναγνώστη">👦 ${esc(l.student)}</button> <span class="dl-pill" style="padding:2px 8px;">${esc(l.cls)}</span></div>` +
            `<div style="font-size:12.5px;font-weight:700;margin-top:3px;">📖 ${esc(l.code ? `[${l.code}] ` : "")}${esc(l.bookTitle)} · Έως <strong>${esc(l.dueStr || "-")}</strong>${l.extCnt ? ` (+${l.extCnt} παρ.)` : ""}${overdue ? " 🔴 ΕΚΠΡΟΘΕΣΜΟ" : ""}</div>` +
          `</div>` +
          `<div style="display:flex;gap:6px;flex-wrap:wrap;">` +
            `<button type="button" class="dl-btn" data-ext-loan="${l.id}" title="Παράταση +7 ημέρες" style="padding:8px 10px;font-size:12px;">⏳ +7ημ</button>` +
            `<button type="button" class="dl-btn amber" data-dmg-loan="${l.id}" title="Επιστροφή &amp; δήλωση φθοράς (Σε επιδιόρθωση)" style="padding:8px 10px;font-size:12px;">🛠️</button>` +
            `<button type="button" class="dl-btn green" data-swap-loan="${l.id}" title="Επιστροφή &amp; νέος δανεισμός στον ίδιο μαθητή" style="padding:8px 11px;font-size:12px;">⇄ Επιστροφή &amp; Νέο</button>` +
            `<button type="button" class="dl-btn primary" data-ret-loan="${l.id}" style="padding:8px 13px;font-size:12.5px;">↩️ Επιστράφηκε</button>` +
          `</div>` +
        `</div>`;
      }).join("");

     box.innerHTML = packsHtml + singlesHtml;
    };

    document.getElementById("ln-active-list")?.addEventListener("click", async (e) => {
      const extPackBtn = e.target.closest("[data-ext-pack]");
      if (extPackBtn) {
        const pid = extPackBtn.dataset.extPack;
        const pLoans = activeLoans.filter(x => x.packId === pid && !x.retTs);
        if (!pLoans.length) return;
        extPackBtn.disabled = true;
        const baseMs = Math.max(Date.now(), pLoans[0].dueMs || Date.now());
        const nextDueMs = calcDueEndMs(14, baseMs);
        const nextDueStr = fmtShortTs(nextDueMs);
        const lUpdates = {}, touchedB = new Set();
        pLoans.forEach(l => {
          const refL = STATE.loans[l.id];
          if (!refL) return;
          refL.dueMs = nextDueMs;
          refL.dueStr = nextDueStr;
          refL.extCnt = (refL.extCnt || 0) + 1;
          lUpdates[`${l.id}/dueMs`] = nextDueMs;
          lUpdates[`${l.id}/dueStr`] = nextDueStr;
          lUpdates[`${l.id}/extCnt`] = refL.extCnt;
          touchedB.add(l.bookId);
        });
        await STATE.fbDb.ref("loans").update(lUpdates);
        await Promise.all(Array.from(touchedB).map(bid => {
          const bk = getBook(bid);
          if (!bk || bk.avail > 0) return Promise.resolve();
          const earliest = calcEarliestDue(bid, bk.avail);
          syncLocalCatalogPatch(bid, { due: earliest });
          return STATE.fbDb.ref(`catalog/${bid}`).update({ due: earliest });
        }));
        await bumpMetaTs();
        showToast(`⏳ Παράταση +14 ημέρες σε όλη τη Βαλίτσα (έως ${nextDueStr})!`);
        renderAdminShell(document.getElementById("dl-admin-root"), "loans", "");
        return;
      }

      const retPackBtn = e.target.closest("[data-ret-pack]");
      if (retPackBtn) {
        const pid = retPackBtn.dataset.retPack;
        const pLoans = activeLoans.filter(x => x.packId === pid && !x.retTs);
        if (!pLoans.length) return;
        retPackBtn.disabled = true; retPackBtn.textContent = "Επιστροφή...";
        const retNow = Date.now();
        const lUpdates = {}, countByBook = {};
        pLoans.forEach(l => {
          if (STATE.loans[l.id]) STATE.loans[l.id].retTs = retNow;
          lUpdates[`${l.id}/retTs`] = retNow;
          countByBook[l.bookId] = (countByBook[l.bookId] || 0) + 1;
        });
        await STATE.fbDb.ref("loans").update(lUpdates);

        const catUpdates = {};
        let waitingHits = 0;
     Object.entries(countByBook).forEach(([bid, addCnt]) => {
          const bk = getBook(bid);
          if (bk) {
            const nAvail = calcTrueAvail(bid, bk.copies);
            const nDue = calcEarliestDue(bid, nAvail);
            const nPcls = calcPackCls(bid, nAvail);
            const nRc = (bk.rc || 0) + addCnt;
            catUpdates[`${bid}/avail`] = nAvail;
            catUpdates[`${bid}/due`] = nDue;
            catUpdates[`${bid}/pcls`] = nPcls || null;
            catUpdates[`${bid}/rc`] = nRc;
            syncLocalCatalogPatch(bid, { avail: nAvail, due: nDue, pcls: nPcls, rc: nRc });
          }
          if (enqueueWaitlistNotice(bid)) waitingHits++;
        });
      if (Object.keys(catUpdates).length) await STATE.fbDb.ref("catalog").update(catUpdates);
        recordBackupOp(pLoans.length);
        const nextRead = (STATE.meta.readTotal || 0) + pLoans.length;
        await bumpMetaTs({ readTotal: nextRead });
        renderGoalBar();
        if (waitingHits > 0) playScanBeep(false);
        showToast(waitingHits > 0
          ? `🔔 Επέστρεψαν ${pLoans.length} βιβλία — ${waitingHits} τα περιμένουν μαθητές στις Κρατήσεις!`
          : `🧳 Επέστρεψε όλη η Βαλίτσα (${pLoans.length} βιβλία)!`, waitingHits > 0);
        renderAdminShell(document.getElementById("dl-admin-root"), "loans", "");
        return;
      }

      const extLoanBtn = e.target.closest("[data-ext-loan]");
      if (extLoanBtn) {
        const lid = extLoanBtn.dataset.extLoan;
        const loan = STATE.loans[lid];
        if (!loan) return;
        extLoanBtn.disabled = true;
        const baseMs = Math.max(Date.now(), loan.dueMs || Date.now());
        const nextDueMs = calcDueEndMs(7, baseMs);
        const nextDueStr = fmtShortTs(nextDueMs);
        const nextExtCnt = (loan.extCnt || 0) + 1;

        await STATE.fbDb.ref(`loans/${lid}`).update({ dueMs: nextDueMs, dueStr: nextDueStr, extCnt: nextExtCnt });
        loan.dueMs = nextDueMs;
        loan.dueStr = nextDueStr;
        loan.extCnt = nextExtCnt;

        const book = getBook(loan.bookId);
        if (book && book.avail <= 0) {
          const earliest = calcEarliestDue(book.id, book.avail);
          await STATE.fbDb.ref(`catalog/${book.id}`).update({ due: earliest });
          syncLocalCatalogPatch(book.id, { due: earliest });
        }
        await bumpMetaTs();
        showToast(`⏳ Δόθηκε παράταση +7 ημέρες (νέα λήξη: ${nextDueStr})!`);
        renderAdminShell(document.getElementById("dl-admin-root"), "loans", "");
        return;
      }

      const swapLoanBtn = e.target.closest("[data-swap-loan]");
      if (swapLoanBtn) {
        const l = STATE.loans[swapLoanBtn.dataset.swapLoan];
        swapLoanBtn.disabled = true;
        swapLoanBtn.textContent = "...";
        returnLoanById(swapLoanBtn.dataset.swapLoan, l ? { student: l.student, cls: l.cls } : null);
        return;
      }

      const dmgLoanBtn = e.target.closest("[data-dmg-loan]");
      if (dmgLoanBtn) {
        dmgLoanBtn.disabled = true;
        returnLoanById(dmgLoanBtn.dataset.dmgLoan, null, true);
        return;
      }

      const retLoanBtn = e.target.closest("[data-ret-loan]");
      if (retLoanBtn) {
        retLoanBtn.disabled = true;
        retLoanBtn.textContent = "...";
        returnLoanById(retLoanBtn.dataset.retLoan);
      }
    });

body.addEventListener("click", (e) => {
      const rBtn = e.target.closest("[data-open-rdr]");
      if (rBtn) openReaderCardModal(rBtn.dataset.openRdr, rBtn.dataset.rdrCls || "");
    });

   const fulfillHoldDirectly = async (holdObj, targetBook) => {
      if (!holdObj || !targetBook || targetBook.avail <= 0) return;
      const canonStudent = resolveCanonicalRosterStudent(holdObj.cls, holdObj.student);
      const dueMs = calcDueEndMs(14);
      const dueStr = fmtShortTs(dueMs);
      const lRef = STATE.fbDb.ref("loans").push();
      const lObj = { bookId: targetBook.id, bookTitle: targetBook.t, code: targetBook.code || "", student: canonStudent, cls: holdObj.cls, outTs: Date.now(), dueMs, dueStr };
      await lRef.set(lObj);
      STATE.loans[lRef.key] = lObj;
      const rKey = makeSlug(`${holdObj.cls}-${canonStudent}`);
      if (rKey) {
        STATE.roster[rKey] = { name: canonStudent, cls: holdObj.cls };
        STATE.fbDb.ref(`roster/${rKey}`).set({ name: canonStudent, cls: holdObj.cls }).catch(() => {});
      }
      await STATE.fbDb.ref(`holds/${holdObj.id}`).remove();
      delete STATE.holds[holdObj.id];
      await markHoldKeyDone(holdObj.id);
   const nAvail = calcTrueAvail(targetBook.id, targetBook.copies);
      const nDue = calcEarliestDue(targetBook.id, nAvail);
      await STATE.fbDb.ref(`catalog/${targetBook.id}`).update({ avail: nAvail, due: nDue });
      await promoteRemainingHoldsToWaitlist(targetBook.id, nAvail);
      syncLocalCatalogPatch(targetBook.id, { avail: nAvail, due: nDue });
      await refreshBookHoldLock(targetBook.id);
      recordBackupOp(1);
      await bumpMetaTs();
    };

    const lockReturnedBookForHold48h = async (holdObj, targetBook) => {
      if (!holdObj || !targetBook) return;
      const nowTs = Date.now();
      STATE.holds[holdObj.id] = { ...STATE.holds[holdObj.id], waitlist: false, ts: nowTs };
      await STATE.fbDb.ref(`holds/${holdObj.id}`).update({ waitlist: false, ts: nowTs });
      await refreshBookHoldLock(targetBook.id);
      patchHoldLocksInDom();
    };

 const ensureLiveWaitBridge = (bid) => {
      if (!bid || body.querySelector(`[data-wb-bid="${bid}"]`)) return;
      const wb = getBook(bid);
      const wh = (wb && wb.avail > 0) ? getNextHoldForBook(bid) : null;
      if (!wb || !wh) return;
      body.insertAdjacentHTML("afterbegin",
        `<div class="dl-wait-bridge" data-wb-bid="${wb.id}">` +
          `<div style="margin-bottom:8px;">🔔 <strong>ΜΗΝ ΤΟ ΒΑΛΕΤΕ ΣΤΟ ΡΑΦΙ!</strong> Το «${esc(wb.t)}» ${wb.code ? `[${esc(wb.code)}] ` : ""}το περιμένει στις Κρατήσεις ο/η <strong>${esc(wh.student)} (${esc(wh.cls)})</strong>!</div>` +
          `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
            `<button type="button" class="dl-btn green" data-wb-deliver="${wb.id}" style="padding:7px 12px;font-size:12px;">✅ Παράδοση τώρα (14ημ)</button>` +
            `<button type="button" class="dl-btn amber" data-wb-lock48="${wb.id}" style="padding:7px 12px;font-size:12px;">🎒 Δέσμευση 48ώρου στο γραφείο</button>` +
            `<button type="button" class="dl-btn" data-wb-close="${wb.id}" style="padding:7px 10px;font-size:12px;">✕</button>` +
          `</div>` +
        `</div>`
      );
    };

    body.addEventListener("click", async (e) => {
      const cBtn = e.target.closest("[data-wb-close]");
      if (cBtn) {
        removeWaitlistNotice(cBtn.dataset.wbClose);
        cBtn.closest(".dl-wait-bridge")?.remove();
        return;
      }
    const dBtn = e.target.closest("[data-wb-deliver]");
      if (dBtn) {
        const bid = dBtn.dataset.wbDeliver;
        const wb = getBook(bid);
        const wh = getNextHoldForBook(bid);
        if (!wb || !wh) return;
        if (!confirmHoldStudentOpenLoans(wh.cls, wh.student)) return;
        dBtn.disabled = true;
        removeWaitlistNotice(bid);
        await fulfillHoldDirectly(wh, wb);
        showToast(`✅ Παραδόθηκε στον/στην ${wh.student} (${wh.cls})!`);
        renderAdminShell(document.getElementById("dl-admin-root"), "loans", "");
        return;
      }
      const lBtn = e.target.closest("[data-wb-lock48]");
      if (lBtn) {
        const bid = lBtn.dataset.wbLock48;
        const wb = getBook(bid);
        const wh = getNextHoldForBook(bid);
        if (!wb || !wh) return;
        lBtn.disabled = true;
        removeWaitlistNotice(bid);
        await lockReturnedBookForHold48h(wh, wb);
        showToast(`🎒 Δεσμεύτηκε για 48 ώρες για τον/την ${wh.student}!`);
        renderAdminShell(document.getElementById("dl-admin-root"), "loans", "");
      }
    });

    /* --- ΛΟΓΙΚΗ ΒΑΛΙΤΣΑΣ ΤΑΞΗΣ / ΕΡΓΑΣΤΗΡΙΩΝ ΔΕΞΙΟΤΗΤΩΝ --- */
    const packPanel = document.getElementById("ln-pack-panel");
    const pkSel = document.getElementById("pk-book-sel");
    const pkQ = document.getElementById("pk-book-q");
    const pkDraftBox = document.getElementById("pk-draft-box");

    packPanel?.addEventListener("toggle", () => { STATE.packOpen = packPanel.open; });
    document.getElementById("pk-cls")?.addEventListener("change", e => { STATE.packCls = e.target.value; });
    document.getElementById("pk-topic")?.addEventListener("input", e => { STATE.packTopic = e.target.value; });
    document.getElementById("pk-days")?.addEventListener("change", e => { STATE.packDays = parseInt(e.target.value, 10) || 21; });

const populatePackSelect = (qStr = "") => {
      if (!pkSel) return;
      const qTokens = expandQueryTokens(qStr);
      if (qTokens.length) ensureCatalogSearchIdx();
      const pool = STATE.books.filter(isBookLoanable);
     const list = !qTokens.length ? pool : pool.filter(b => matchesQueryTokens(qTokens, b._s, () => getBookPhon(b)));
      if (!list.length) {
        pkSel.innerHTML = `<option value="">Δεν βρέθηκε διαθέσιμο βιβλίο</option>`;
        return;
      }
    const firstTk = qTokens.length === 1 ? qTokens[0] : null;
      const exact = firstTk ? list.find(b => {
        const cv = buildCodeSearch(b.code).split(" ");
        return cv.includes(firstTk.t) || firstTk.alts.some(a => cv.includes(a));
      }) : null;
      const targetObj = exact || list[0];
      const selId = targetObj.id;
      let shown = list.slice(0, 80);
      if (!shown.some(b => b.id === selId)) shown = [targetObj, ...shown.slice(0, 79)];
      const moreCnt = list.length - shown.length;
      pkSel.innerHTML = shown.map(b =>
        `<option value="${b.id}"${b.id === selId ? " selected" : ""}>${esc(b.code ? `[${b.code}] ` : "")}${esc(b.t)} (${b.avail} διαθ.)</option>`
      ).join("") + (moreCnt > 0 ? `<option value="" disabled>➕ ${moreCnt} ακόμα βιβλία — γράψτε κωδικό ή τίτλο πάνω</option>` : "");
    };

    const paintPackDraft = () => {
      if (!pkDraftBox) return;
      if (!STATE.packDraft.length) {
        pkDraftBox.innerHTML = `<div style="font-size:12px;color:var(--text-muted);font-weight:700;">Η βαλίτσα είναι άδεια — σκανάρετε ή προσθέστε 2+ βιβλία για ομαδική χρέωση σε τμήμα.</div>`;
        return;
      }
      pkDraftBox.innerHTML =
        `<div class="dl-pack-chips" style="margin:0 0 10px;">` +
          STATE.packDraft.map((bid, idx) => {
            const b = STATE.books.find(x => x.id === bid);
            if (!b) return "";
            return `<span class="dl-pack-chip">` +
              `<span>${esc(b.code ? `[${b.code}] ` : "")}${esc(b.t.slice(0, 28))}</span>` +
              `<button type="button" class="dl-btn red" data-rm-pk="${idx}" style="padding:1px 6px;font-size:11px;border-radius:99px;">✕</button>` +
            `</span>`;
          }).join("") +
        `</div>` +
        `<div style="display:flex;flex-wrap:wrap;gap:8px;">` +
          `<button type="button" class="dl-btn green" id="pk-checkout" style="flex:1 1 200px;">🧳 Χρέωση Βαλίτσας (${STATE.packDraft.length} βιβλία)</button>` +
          `<button type="button" class="dl-btn" id="pk-clear">🧹 Καθαρισμός</button>` +
        `</div>`;

      pkDraftBox.querySelectorAll("[data-rm-pk]").forEach(b => {
        b.addEventListener("click", () => {
          STATE.packDraft.splice(Number(b.dataset.rmPk), 1);
          paintPackDraft();
        });
      });
      pkDraftBox.querySelector("#pk-clear")?.addEventListener("click", () => {
        STATE.packDraft = [];
        paintPackDraft();
      });
      pkDraftBox.querySelector("#pk-checkout")?.addEventListener("click", async (ev) => {
        if (!STATE.packDraft.length) return;
        const cls = document.getElementById("pk-cls").value;
        const topic = document.getElementById("pk-topic").value.trim();
        const days = parseInt(document.getElementById("pk-days").value, 10) || 21;
        const label = `Βαλίτσα ${cls}${topic ? " · " + topic : ""}`;
        const packId = "pk_" + Date.now().toString(36);
       const nowTs = Date.now();
        const dueMs = calcDueEndMs(days, nowTs);
        const dueStr = fmtShortTs(dueMs);

        ev.currentTarget.disabled = true;
        ev.currentTarget.textContent = "Καταχώριση Βαλίτσας...";

        const loanUpdates = {}, usedByBook = {};
        STATE.packDraft.forEach(bid => {
          const bk = STATE.books.find(x => x.id === bid);
          if (!bk) return;
          const used = usedByBook[bid] || 0;
          if (used >= bk.avail) return;
          usedByBook[bid] = used + 1;
          const lid = STATE.fbDb.ref("loans").push().key;
          const lObj = {
            bookId: bk.id,
            bookTitle: bk.t,
            code: bk.code || "",
            student: label,
            cls,
            packId,
            outTs: nowTs,
            dueMs,
            dueStr
          };
          STATE.loans[lid] = lObj;
          loanUpdates[lid] = lObj;
        });

        const addedCnt = Object.keys(loanUpdates).length;
        if (!addedCnt) {
          showToast("⚠️ Τα βιβλία δεν είναι πλέον διαθέσιμα.", true);
          renderAdminShell(document.getElementById("dl-admin-root"), "loans", "");
          return;
        }
        await STATE.fbDb.ref("loans").update(loanUpdates);

        const catUpdates = {};
      await Promise.all(Object.entries(usedByBook).map(async ([bid]) => {
          const bk = getBook(bid);
          if (!bk) return;
          const nAvail = calcTrueAvail(bid, bk.copies);
          const nDue = calcEarliestDue(bid, nAvail);
          const nPcls = calcPackCls(bid, nAvail);
          catUpdates[`${bid}/avail`] = nAvail;
          catUpdates[`${bid}/due`] = nDue;
          catUpdates[`${bid}/pcls`] = nPcls || null;
          syncLocalCatalogPatch(bid, { avail: nAvail, due: nDue, pcls: nPcls });
          if (nAvail <= 0) {
            await promoteRemainingHoldsToWaitlist(bid, nAvail);
            await refreshBookHoldLock(bid);
          }
        }));
        if (Object.keys(catUpdates).length) await STATE.fbDb.ref("catalog").update(catUpdates);
        recordBackupOp(addedCnt);
        await bumpMetaTs();
        STATE.packDraft = [];
        STATE.packTopic = "";
        STATE.packOpen = false;
        stopScanner();
        showToast(`🧳 Χρεώθηκε ${label} (${addedCnt} βιβλία έως ${dueStr})!`);
        renderAdminShell(document.getElementById("dl-admin-root"), "loans", "");
      });
    };

  const addBookToPackDraft = (book, silent = false) => {
      if (!book) return false;
      const inDraft = STATE.packDraft.filter(id => id === book.id).length;
      if (book.avail <= inDraft) {
        if (!silent) {
          playScanBeep(true);
          showToast(`🟠 Το «${book.t}» δεν έχει άλλο διαθέσιμο αντίτυπο (${book.avail} διαθ.)!`, true);
        }
        return false;
      }
      STATE.packDraft.push(book.id);
      if (!silent) {
        playScanBeep(false);
        paintPackDraft();
      }
      return true;
    };

    const importSlipIntoPack = (booksArr) => {
      let added = 0, skipped = 0;
      (booksArr || []).forEach(b => {
        if (isBookLoanable(b) && addBookToPackDraft(b, true)) added++;
        else skipped++;
      });
      if (packPanel) { packPanel.open = true; STATE.packOpen = true; }
      paintPackDraft();
      if (added > 0) {
        playScanBeep(false);
        showToast(`🧳 Φορτώθηκαν ${added} βιβλία του Δελτίου στη Βαλίτσα!${skipped ? ` (${skipped} μη διαθέσιμα)` : ""}`);
      } else {
        playScanBeep(true);
        showToast("⚠️ Κανένα από τα βιβλία του Δελτίου δεν είναι διαθέσιμο τώρα.", true);
      }
      return { added, skipped };
    };

    const tryAddMultiPackInput = (rawStr) => {
      const s = String(rawStr || "").trim();
      if (s.startsWith("DLSLIP:")) {
        importSlipIntoPack(resolveLocalSlipScan(s) || []);
        return true;
      }
      if (/[,;\n]/.test(s)) {
        const parts = s.split(/[,;\n]+/).map(x => normCodeKey(x)).filter(Boolean);
        if (parts.length >= 2) {
          const found = parts.map(pk => STATE.books.find(b => normCodeKey(b.code) === pk)).filter(Boolean);
          if (found.length) { importSlipIntoPack(found); return true; }
        }
      }
      return false;
    };

    populatePackSelect("");
    paintPackDraft();
    pkQ?.addEventListener("input", () => populatePackSelect(pkQ.value));
    pkQ?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (tryAddMultiPackInput(pkQ.value)) { pkQ.value = ""; populatePackSelect(""); return; }
        const b = STATE.books.find(x => x.id === pkSel?.value);
        if (addBookToPackDraft(b)) { pkQ.value = ""; populatePackSelect(""); }
      }
    });
    document.getElementById("pk-btn-add")?.addEventListener("click", () => {
      if (pkQ && tryAddMultiPackInput(pkQ.value)) { pkQ.value = ""; populatePackSelect(""); return; }
      const b = STATE.books.find(x => x.id === pkSel?.value);
      if (addBookToPackDraft(b) && pkQ) { pkQ.value = ""; populatePackSelect(""); }
    });
    document.getElementById("pk-btn-scan")?.addEventListener("click", () => {
      const pSlot = document.getElementById("pk-cam-slot");
      toggleSmartScanner(pSlot, (scannedVal, setLive) => {
        const slipBooks = resolveLocalSlipScan(scannedVal);
        if (slipBooks) {
          const { added, skipped } = importSlipIntoPack(slipBooks);
          stopScanner();
          pSlot.innerHTML = `<div class="dl-lookup-status" style="background:#ecfdf5;color:#065f46;border-color:#10b981;">🎫 Φορτώθηκαν <strong>${added}</strong> βιβλία από το Δελτίο Ραφιού στη Βαλίτσα Τάξης!${skipped ? ` (${skipped} μη διαθέσιμα)` : ""}</div>`;
          return;
        }
        const hit = resolveLocalSpineScan(scannedVal);
        if (!hit) {
          playScanBeep(true);
          setLive("⚠️ Άγνωστος κωδικός — το βιβλίο δεν υπάρχει στον κατάλογο.", "is-warn");
          return;
        }
        if (addBookToPackDraft(hit)) {
          setLive(`🧳 <strong>Προστέθηκε στη Βαλίτσα (${STATE.packDraft.length}):</strong> [${esc(hit.code)}] ${esc(hit.t)}`, "is-ok");
        } else {
          setLive(`🟠 Το «<strong>${esc(hit.t)}</strong>» είναι ήδη δανεισμένο ή στη βαλίτσα!`, "is-warn");
        }
      }, { continuous: true, formats: ["qr_code", "ean_13"] });
    });

const returnLoanById = async (lid, swapTarget = null, markRepair = false) => {
      const loan = STATE.loans[lid];
      if (!loan || loan.retTs) return;
      const book = STATE.books.find(b => b.id === loan.bookId);
      const prevSt = book?.st || "";
      const retNow = Date.now();
      await STATE.fbDb.ref(`loans/${lid}/retTs`).set(retNow);
      loan.retTs = retNow;
      if (swapTarget) STATE.pendingSwapLoan = swapTarget;

 let nextAvail = 0, nextDue = "", nextRc = 0;
      if (book) {
        nextAvail = calcTrueAvail(book.id, book.copies);
        nextDue = calcEarliestDue(book.id, nextAvail);
        const nextPcls = calcPackCls(book.id, nextAvail);
        nextRc = (book.rc || 0) + 1;
        await STATE.fbDb.ref(`catalog/${book.id}`).update({ avail: nextAvail, due: nextDue, pcls: nextPcls || null, rc: nextRc, ...(markRepair ? { st: "repair" } : {}) });
        syncLocalCatalogPatch(book.id, { avail: nextAvail, due: nextDue, pcls: nextPcls, rc: nextRc, ...(markRepair ? { st: "repair" } : {}) });
        if (markRepair) await refreshBookHoldLock(book.id);
      }
    recordBackupOp(1);
      const nextReadTotal = (STATE.meta.readTotal || 0) + 1;
      await bumpMetaTs({ readTotal: nextReadTotal });
      renderGoalBar();

      const nextWaiting = !markRepair ? getNextHoldForBook(loan.bookId) : null;
      if (nextWaiting) {
        enqueueWaitlistNotice(loan.bookId);
        playScanBeep(false);
        setTimeout(() => playScanBeep(false), 140);
      }

      showToast(
        markRepair
          ? `🛠️ Επεστράφη & δηλώθηκε «Σε επιδιόρθωση»!`
          : (nextWaiting
              ? `🔔 ΚΡΑΤΗΣΗ: Το περιμένει ο/η ${nextWaiting.student} (${nextWaiting.cls})!`
              : (swapTarget ? `⇄ Επεστράφη! Επιλέξτε νέο βιβλίο για ${swapTarget.student}` : `↩️ Επεστράφη από ${loan.student}!`)),
        Boolean(nextWaiting || markRepair),
        "↶ Αναίρεση",
        async () => {
          STATE.pendingSwapLoan = null;
          removeWaitlistNotice(loan.bookId);
          await STATE.fbDb.ref(`loans/${lid}/retTs`).remove();
          delete loan.retTs;
         const curBook = getBook(loan.bookId);
          if (curBook) {
            const revAvail = calcTrueAvail(curBook.id, curBook.copies);
            const revDue = calcEarliestDue(curBook.id, revAvail);
            const revPcls = calcPackCls(curBook.id, revAvail);
            const revRc = Math.max(0, (curBook.rc || 1) - 1);
            const revPatch = { avail: revAvail, due: revDue, pcls: revPcls || null, rc: revRc, ...(markRepair ? { st: prevSt || null } : {}) };
            await STATE.fbDb.ref(`catalog/${curBook.id}`).update(revPatch);
            syncLocalCatalogPatch(curBook.id, { avail: revAvail, due: revDue, pcls: revPcls, rc: revRc, ...(markRepair ? { st: prevSt } : {}) });
          }
          const revRead = Math.max(0, (STATE.meta.readTotal || 1) - 1);
          await bumpMetaTs({ readTotal: revRead });
          renderGoalBar();
          showToast("✅ Η επιστροφή αναιρέθηκε!");
          if (document.getElementById("dl-adm-ov")) {
            renderAdminShell(document.getElementById("dl-admin-root"), "loans", "");
          }
        }
      );

      renderAdminShell(document.getElementById("dl-admin-root"), "loans", "");
    };

const groupOverdueByClass = () => {
      const groups = [];
      const nowOv = Date.now();
      [...CLASSES, "Απόφοιτοι"].forEach(c => {
        const items = activeLoans.filter(l => !l.retTs && l.cls === c && isLoanOverdue(l, nowOv));
        if (items.length) groups.push({ cls: c, items });
      });
      return groups;
    };

    document.getElementById("ln-copy-overdue")?.addEventListener("click", async () => {
      const groups = groupOverdueByClass();
      if (!groups.length) return;
      const lines = [`📚 Υπενθύμιση Δανειστικής Βιβλιοθήκης (${fmtShortTs(Date.now())})`, ""];
      groups.forEach(g => {
        lines.push(`🏫 Τμήμα ${g.cls} (${g.items.length}):`);
        g.items.forEach(it => {
          lines.push(`  • ${it.student} — «${it.bookTitle}»${it.code ? ` [${it.code}]` : ""} (έληξε ${it.dueStr || "-"})`);
        });
        lines.push("");
      });
      try {
        await navigator.clipboard.writeText(lines.join("\n").trim());
        showToast("📋 Το σημείωμα εκπρόθεσμων ανά τμήμα αντιγράφηκε!");
      } catch (e) {
        showToast("⚠️ Αδυναμία αντιγραφής στο πρόχειρο.", true);
      }
    });

    document.getElementById("ln-print-overdue")?.addEventListener("click", () => {
      const groups = groupOverdueByClass();
      if (!groups.length) return;
      let sheet = document.getElementById("dl-print-sheet");
      if (!sheet) {
        sheet = document.createElement("div");
        sheet.id = "dl-print-sheet";
        document.body.appendChild(sheet);
      }
    sheet.className = "is-notes-sheet";
      const todayStr = fmtShortTs(Date.now());
      sheet.innerHTML = groups.map(g =>
        `<div class="dl-overdue-card">` +
          `<div class="dl-overdue-head">` +
            `<span>🏫 Τμήμα ${esc(g.cls)}</span>` +
            `<span style="font-size:11px;font-weight:700;">📚 Δανειστική · ${todayStr}</span>` +
          `</div>` +
          `<div style="font-size:11px;margin-bottom:6px;color:#334155;">Παρακαλούμε να επιστραφούν στη βιβλιοθήκη τα παρακάτω εκπρόθεσμα βιβλία:</div>` +
          g.items.map(it =>
            `<div style="padding:3px 0;border-bottom:1px dashed #e2e8f0;">` +
              `• <strong>${esc(it.student)}</strong> — «${esc(it.bookTitle)}»${it.code ? ` <strong>[${esc(it.code)}]</strong>` : ""} (έως ${esc(it.dueStr || "-")})` +
            `</div>`
          ).join("") +
       `</div>`
      ).join("");
      printAndAutoClean();
    });

  /* Μαζική Επικόλληση Μαθητολογίου ανά Τμήμα (Excel / myschool με αυτόματη διάκριση συνωνύμων) */
    document.getElementById("ros-bulk-go")?.addEventListener("click", async (ev) => {
      const targetCls = document.getElementById("ros-bulk-cls").value;
      const fmtMode = document.getElementById("ros-bulk-fmt").value;
      const rawLines = (document.getElementById("ros-bulk-ta").value || "").split(/\r?\n/);
      const toTitleGr = (s) => s.toLowerCase().replace(/(?:^|[\s-])\S/gu, c => c.toUpperCase());
      const parsedRows = [];

      rawLines.forEach(ln => {
        let s = ln.replace(/^\s*(?:\d+[.)\s-]+)?/, "").trim();
        if (!s) return;
        if (s.includes("\t") || s.includes(";")) {
          const cols = s.split(/[\t;]+/).map(x => x.trim()).filter(x => x && !/^\d+$/.test(x) && !/^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/.test(x));
          if (!cols.length) return;
          s = cols.slice(0, 2).join(" ");
        }
        s = s.replace(/\s+/g, " ").trim();
        if (s.length < 2 || /^(?:επωνυμο|ονομα|ον\/μο|ονοματεπωνυμο|α\/α)$/i.test(norm(s))) return;
        if (isAllCapsGr(s)) s = toTitleGr(s);

        const words = s.split(" ").filter(Boolean);
        if (words.length >= 2 && fmtMode !== "keep" && !words.some(w => w.length <= 2 && w.endsWith("."))) {
          const first = fmtMode === "myschool" ? words.slice(1).join(" ") : words.slice(0, -1).join(" ");
          const last = fmtMode === "myschool" ? words[0] : words[words.length - 1];
          parsedRows.push({ first, last, fixed: "" });
        } else {
          parsedRows.push({ first: "", last: "", fixed: s });
        }
      });

      const groups = new Map();
      parsedRows.forEach((row, idx) => {
        if (!row.first || !row.last) return;
        const gk = `${norm(row.first)}|${norm(row.last).charAt(0)}`;
        if (!groups.has(gk)) groups.set(gk, []);
        groups.get(gk).push(idx);
      });

    const existingClsEntries = Object.entries(STATE.roster || {})
        .filter(([, v]) => v?.name && v.cls === targetCls)
        .map(([k, v]) => ({ key: k, name: v.name, fullNorm: v.full ? norm(v.full) : "" }));
      const usedKeys = new Set(existingClsEntries.map(x => x.key));
      const isPartialAdd = existingClsEntries.length > 0 && parsedRows.length < Math.max(5, Math.ceil(existingClsEntries.length * 0.6));
      const patch = {};
      let added = 0;

      parsedRows.forEach((row, idx) => {
        let finalName = row.fixed;
        const rowFull = (!finalName && row.first && row.last) ? `${row.first} ${row.last}` : "";
        const rowFullNorm = rowFull ? norm(rowFull) : "";
        if (!finalName) {
          const gk = `${norm(row.first)}|${norm(row.last).charAt(0)}`;
          const peers = groups.get(gk) || [idx];
          const exactEx = (peers.length === 1 && rowFullNorm) ? existingClsEntries.find(x => x.fullNorm === rowFullNorm) : null;
          if (exactEx) {
            finalName = exactEx.name;
          } else {
            let prefLen = peers.length > 1 ? 3 : 1;
            const buildCandKey = (len) => {
              const ab = row.last.slice(0, len);
              return makeSlug(`${targetCls}-${row.first} ${ab}${ab.length < row.last.length ? "." : ""}`);
            };
            const hitsDifferentExisting = (candK) => existingClsEntries.some(ex =>
              ex.key === candK && (ex.fullNorm ? ex.fullNorm !== rowFullNorm : isPartialAdd)
            );
            if (prefLen === 1 && hitsDifferentExisting(buildCandKey(1))) prefLen = Math.min(row.last.length, 3);
            while (prefLen < row.last.length && (
              peers.some(pi => pi !== idx && norm(parsedRows[pi].last) !== norm(row.last) && norm(parsedRows[pi].last).slice(0, prefLen) === norm(row.last).slice(0, prefLen)) ||
              hitsDifferentExisting(buildCandKey(prefLen))
            )) {
              prefLen++;
            }
            const surAbbr = row.last.slice(0, prefLen);
            finalName = `${row.first} ${surAbbr}${surAbbr.length < row.last.length ? "." : ""}`;
          }
        }
        let rKey = makeSlug(`${targetCls}-${finalName}`);
        const collidesPatch = Boolean(rKey && patch[rKey] && (rowFullNorm ? norm(patch[rKey].full || "") !== rowFullNorm : true));
        const exAtKey = rKey ? STATE.roster[rKey] : null;
        const collidesExisting = Boolean(exAtKey && exAtKey.cls === targetCls && (
          (rowFullNorm && exAtKey.full) ? norm(exAtKey.full) !== rowFullNorm : isPartialAdd
        ));
        if (rKey && (collidesPatch || collidesExisting)) {
          let dupN = 2;
          while (patch[`${rKey}-${dupN}`] || usedKeys.has(`${rKey}-${dupN}`)) dupN++;
          finalName = `${finalName} (${dupN})`;
          rKey = makeSlug(`${targetCls}-${finalName}`);
        }
        if (rKey) {
          const fullKeep = rowFull || STATE.roster[rKey]?.full || "";
          const rec = { name: finalName, cls: targetCls, ...(fullKeep ? { full: fullKeep } : {}) };
          patch[rKey] = rec;
          STATE.roster[rKey] = rec;
          added++;
        }
      });

      if (!added) {
        showToast("✍️ Επικολλήστε πρώτα τα ονόματα των μαθητών!", true);
        return;
      }
      ev.currentTarget.disabled = true;
      STATE.lastLoanCls = targetCls;
      await STATE.fbDb.ref("roster").update(patch);
      showToast(`👥 Προστέθηκαν ${added} μαθητές στο Τμήμα ${targetCls}!`);
      renderAdminShell(document.getElementById("dl-admin-root"), "loans", preselectedBookId);
    });

   /* Διαχείριση Μαθητολογίου (Lazy Render + 1 Delegated Listener) & Προαγωγή Τάξεων */
    const rosDetailsEl = document.getElementById("ln-ros-details");
    const rosListEl = document.getElementById("ln-ros-list");
    let rosPainted = false;
  const paintRosterRows = () => {
      if (rosPainted || !rosListEl) return;
      rosPainted = true;
      rosListEl.innerHTML = rosterEntries.length
        ? rosterEntries.map(r =>
            `<div class="dl-ros-row">` +
              `<span><button type="button" class="dl-stu-link" data-open-rdr="${esc(r.name)}" data-rdr-cls="${esc(r.cls)}" title="Άνοιγμα Ατομικής Καρτέλας Αναγνώστη">👦 ${esc(r.name)}</button> <span class="dl-pill" style="padding:1px 7px;">${esc(r.cls)}</span></span>` +
              `<div style="display:flex;gap:5px;">` +
                `<button type="button" class="dl-btn" data-bmk-ros="${esc(r.key)}" title="Επανεκτύπωση QR Σελιδοδείκτη μαθητή" style="padding:3px 7px;font-size:11.5px;">🔖</button>` +
                `<button type="button" class="dl-btn" data-edit-ros="${esc(r.key)}" style="padding:3px 8px;font-size:11.5px;">✏️</button>` +
                `<button type="button" class="dl-btn red" data-del-ros="${esc(r.key)}" style="padding:3px 8px;font-size:11.5px;">✕</button>` +
              `</div>` +
            `</div>`
          ).join("")
        : `<div style="font-size:12.5px;color:var(--text-muted);">Το μαθητολόγιο συμπληρώνεται αυτόματα με κάθε νέο δανεισμό.</div>`;
    };
    if (STATE.rosOpen) paintRosterRows();
    rosDetailsEl?.addEventListener("toggle", () => {
      STATE.rosOpen = rosDetailsEl.open;
      if (rosDetailsEl.open) paintRosterRows();
    });

    document.getElementById("ln-print-cls-bmk")?.addEventListener("click", (ev) => {
      const targetCls = document.getElementById("ros-bulk-cls")?.value || clsSel.value || "ALL";
      const list = collectBookmarkStudents(targetCls);
      printStudentBookmarksA4(list.length ? list : collectBookmarkStudents("ALL"), 1, ev.currentTarget);
    });

    rosListEl?.addEventListener("click", async (e) => {
      const bmkBtn = e.target.closest("[data-bmk-ros]");
      if (bmkBtn) {
        const item = STATE.roster[bmkBtn.dataset.bmkRos];
        if (item?.name) printStudentBookmarksA4([{ name: item.name, cls: item.cls }], 1, bmkBtn);
        return;
      }
      const delBtn = e.target.closest("[data-del-ros]");
      if (delBtn) {
        const rKey = delBtn.dataset.delRos;
        const item = STATE.roster[rKey];
        if (!item || !confirm(`Διαγραφή του/της «${item.name} (${item.cls})» από τις προτάσεις ονομάτων;`)) return;
        await STATE.fbDb.ref(`roster/${rKey}`).remove();
        delete STATE.roster[rKey];
        showToast("🗑️ Διαγράφηκε από το μαθητολόγιο.");
        renderAdminShell(document.getElementById("dl-admin-root"), "loans", preselectedBookId);
        return;
      }
      const editBtn = e.target.closest("[data-edit-ros]");
      if (editBtn) {
        const oldKey = editBtn.dataset.editRos;
        const item = STATE.roster[oldKey];
        if (!item) return;
        const nextName = (prompt("Διόρθωση Ονοματεπώνυμου Μαθητή:", item.name) || "").trim();
        if (!nextName) return;
        const nextClsRaw = (prompt(`Τμήμα Μαθητή (${CLASSES.join(", ")}):`, item.cls) || item.cls).trim();
        const nextCls = CLASSES.includes(nextClsRaw) ? nextClsRaw : item.cls;
        const newKey = makeSlug(`${nextCls}-${nextName}`);
        if (!newKey) return;

        const oldNorm = norm(item.name);
        const loanPatch = {}, holdPatch = {};
        Object.entries(STATE.loans || {}).forEach(([lid, l]) => {
          if (l && norm(l.student) === oldNorm && l.cls === item.cls) {
            l.student = nextName;
            l.cls = nextCls;
            loanPatch[`${lid}/student`] = nextName;
            loanPatch[`${lid}/cls`] = nextCls;
          }
        });
        Object.entries(STATE.holds || {}).forEach(([hid, h]) => {
          if (h && norm(h.student) === oldNorm && h.cls === item.cls) {
            h.student = nextName;
            h.cls = nextCls;
            holdPatch[`${hid}/student`] = nextName;
            holdPatch[`${hid}/cls`] = nextCls;
          }
        });

        if (newKey !== oldKey) {
          await STATE.fbDb.ref(`roster/${oldKey}`).remove();
          delete STATE.roster[oldKey];
        }
        STATE.roster[newKey] = { name: nextName, cls: nextCls };
        await Promise.all([
          STATE.fbDb.ref(`roster/${newKey}`).set({ name: nextName, cls: nextCls }),
          Object.keys(loanPatch).length ? STATE.fbDb.ref("loans").update(loanPatch) : Promise.resolve(),
          Object.keys(holdPatch).length ? STATE.fbDb.ref("holds").update(holdPatch) : Promise.resolve()
        ]);
        showToast("✅ Το όνομα ενημερώθηκε σε μαθητολόγιο & ιστορικό!");
        renderAdminShell(document.getElementById("dl-admin-root"), "loans", preselectedBookId);
      }
    });

    document.getElementById("ln-promote-year")?.addEventListener("click", async () => {
      if (!rosterEntries.length && !allLoans.length) { showToast("Δεν υπάρχουν δεδομένα προς ενημέρωση."); return; }
      const warnActive = activeLoans.length ? `\n⚠️ Τα ${activeLoans.length} ενεργά δανεισμένα βιβλία θα μεταφερθούν αυτόματα στη νέα τάξη των μαθητών.` : "";
      if (!confirm(`🎓 Αλλαγή Σχολικής Χρονιάς:\n• Οι μαθητές Α'–Ε' ανεβαίνουν +1 τάξη (Α1→Β1 κ.ο.κ.) και η Στ' αποφοιτά.\n• Οι περσινοί επιστραμμένοι δανεισμοί αρχειοθετούνται (διατηρείται το ιστορικό αντιτύπου, μηδενίζει η φετινή κατάταξη τμημάτων & ο μετρητής ανάγνωσης).${warnActive}\n\nΘέλετε να προχωρήσετε;`)) return;
     const NEXT_CLS = { "Α1":"Β1", "Α2":"Β2", "Β1":"Γ1", "Β2":"Γ2", "Γ1":"Δ1", "Γ2":"Δ2", "Δ1":"Ε1", "Δ2":"Ε2", "Ε1":"Στ1", "Ε2":"Στ2", "Στ1":null, "Στ2":null, "Εκπ/κός":"Εκπ/κός" };
      const nextRoster = {};
      rosterEntries.forEach(r => {
        const targetCls = NEXT_CLS[r.cls];
        if (!targetCls) return;
        const nk = makeSlug(`${targetCls}-${r.name}`);
        if (nk) nextRoster[nk] = { name: r.name, cls: targetCls, ...(r.full ? { full: r.full } : {}) };
      });
      const loanPatch = {};
      Object.entries(STATE.loans || {}).forEach(([lid, l]) => {
        if (!l) return;
        if (l.retTs && !l.archived) {
          l.archived = true;
          loanPatch[`${lid}/archived`] = true;
        } else if (!l.retTs && NEXT_CLS[l.cls]) {
          const oldCls = l.cls, newCls = NEXT_CLS[oldCls];
          l.cls = newCls;
          loanPatch[`${lid}/cls`] = newCls;
          if (l.packId && typeof l.student === "string" && l.student.startsWith(`Βαλίτσα ${oldCls}`)) {
            l.student = `Βαλίτσα ${newCls}` + l.student.slice(`Βαλίτσα ${oldCls}`.length);
            loanPatch[`${lid}/student`] = l.student;
          }
        } else if (!l.retTs && (l.cls === "Στ1" || l.cls === "Στ2")) {
          l.cls = "Απόφοιτοι";
          loanPatch[`${lid}/cls`] = "Απόφοιτοι";
        }
      });
      const catPackPatch = {};
      STATE.books.forEach(b => {
        const nextP = calcPackCls(b.id, b.avail);
        if ((b.pcls || "") !== nextP) {
          catPackPatch[`${b.id}/pcls`] = nextP || null;
          syncLocalCatalogPatch(b.id, { pcls: nextP });
        }
      });
      const nowProm = Date.now();
      const nextHolds = {};
      const nextLocks = STATE.holdLocks?._done ? { _done: STATE.holdLocks._done } : {};
      const removedHoldIds = [];
      Object.entries(STATE.holds || {}).forEach(([hid, h]) => {
        const targetHCls = h ? NEXT_CLS[h.cls] : null;
        if (!h || !targetHCls || !isHoldActive(h, nowProm)) {
          removedHoldIds.push(hid);
          return;
        }
        nextHolds[hid] = { ...h, cls: targetHCls };
        if (!h.waitlist && isBookLoanable(getBook(h.bookId))) {
          if (!nextLocks[h.bookId]) nextLocks[h.bookId] = {};
          nextLocks[h.bookId][hid] = h.ts || nowProm;
        }
      });
      STATE.holds = nextHolds;
      STATE.holdLocks = nextLocks;
      await Promise.all([
        STATE.fbDb.ref("roster").set(nextRoster),
        Object.keys(loanPatch).length ? STATE.fbDb.ref("loans").update(loanPatch) : Promise.resolve(),
        Object.keys(catPackPatch).length ? STATE.fbDb.ref("catalog").update(catPackPatch) : Promise.resolve(),
        STATE.fbDb.ref("holds").set(nextHolds),
        STATE.fbDb.ref("holdLocks").set(nextLocks),
        bumpMetaTs({ readTotal: 0 })
      ]);
      if (removedHoldIds.length) await markHoldKeyDone(removedHoldIds);
      STATE.roster = nextRoster;
      patchHoldLocksInDom();
      renderGoalBar();
      showToast("🎓 Έτοιμη η βιβλιοθήκη για τη νέα σχολική χρονιά!");
      renderAdminShell(document.getElementById("dl-admin-root"), "loans", preselectedBookId);
    });

 const syncRosterDatalist = () => {
      const chosenCls = clsSel?.value || "";
      const dl = document.getElementById("dl-roster-dl");
      if (!dl) return;
      const clsMatches = rosterEntries.filter(r => r.cls === chosenCls).map(r => r.name);
      const names = Array.from(new Set((STATE.lockLoanCls || clsMatches.length) ? clsMatches : rosterNames));
      dl.innerHTML = names.map(nm => `<option value="${esc(nm)}">`).join("");
      paintStudentChips();
    };
    syncRosterDatalist();
    clsSel.addEventListener("change", () => {
      STATE.lastLoanCls = clsSel.value;
      stuInp.dataset.clsLocked = "1";
      syncRosterDatalist();
    });
    document.getElementById("ln-lock-cls")?.addEventListener("click", (ev) => {
      STATE.lockLoanCls = !STATE.lockLoanCls;
      STATE.lastLoanCls = clsSel.value;
      const b = ev.currentTarget;
      b.classList.toggle("primary", STATE.lockLoanCls);
      b.textContent = STATE.lockLoanCls ? "🔒" : "🔓";
      syncRosterDatalist();
      showToast(STATE.lockLoanCls ? `🔒 Κλειδώθηκε το Τμήμα ${clsSel.value} για συνεχόμενους δανεισμούς!` : "🔓 Ξεκλειδώθηκε το Τμήμα.");
    });

const selectBookForNewLoan = (hit) => {
      rebuildLoanBookPools(hit.id);
      bookQInp.value = "";
      populateBookSelect("", hit.id);
      if (Array.from(bookSel.options).some(o => o.value === hit.id)) {
        bookSel.value = hit.id;
        refreshHistoryHints();
        stuInp?.focus();
        showToast(hit.avail > 0 ? `📖 Επιλέχθηκε: ${hit.t}` : `🟠 Επιλέχθηκε για αυτο-επιστροφή & νέο δανεισμό: ${hit.t}`, hit.avail <= 0);
      }
    };

 const LOAN_SCAN_FORMATS = ["qr_code", "ean_13"];

    /* 0ms Αισιόδοξη Επιστροφή εντός ενεργής κάμερας + άμεση γέφυρα Λίστας Αναμονής */
    const returnLoanLiveInStream = (lid, setLive) => {
      const loan = STATE.loans[lid];
      if (!loan || loan.retTs) return;
      const retNow = Date.now();
      const prevReadTotal = STATE.meta.readTotal || 0;
      const nextReadTotal = prevReadTotal + 1;
      loan.retTs = retNow;

    const aLoanObj = activeLoans.find(x => x.id === lid);
      if (aLoanObj) aLoanObj.retTs = retNow;
      const aIdx = activeLoans.findIndex(x => x.id === lid);
      if (aIdx !== -1) activeLoans.splice(aIdx, 1);

 const book = getBook(loan.bookId);
      const prevAvail = book ? book.avail : 0;
      const prevDue = book ? book.due : "";
      const prevPcls = book ? (book.pcls || "") : "";
      const prevRc = book ? (book.rc || 0) : 0;
      let nextAvail = 0, nextDue = "", nextPcls = "", nextRc = 0;
   if (book) {
        nextAvail = calcTrueAvail(book.id, book.copies);
        nextDue = calcEarliestDue(book.id, nextAvail);
        nextPcls = calcPackCls(book.id, nextAvail);
        nextRc = prevRc + 1;
        syncLocalCatalogPatch(book.id, { avail: nextAvail, due: nextDue, pcls: nextPcls, rc: nextRc });
        rebuildLoanBookPools(bookSel.value);
      }
      STATE.meta.readTotal = nextReadTotal;
      renderGoalBar();

    const tabBtn = document.querySelector('.dl-adm-tab[data-atab="loans"]');
      if (tabBtn) tabBtn.textContent = `📖 Δανεισμοί (${fmtLoansCountSummary(activeLoans, false)})`;
      paintLoansList(document.getElementById("ln-filter-cls")?.value || "ALL");
      populateBookSelect(bookQInp.value, bookSel.value);

     const nextWaiting = getNextHoldForBook(loan.bookId);
      if (nextWaiting) {
        enqueueWaitlistNotice(loan.bookId);
        ensureLiveWaitBridge(loan.bookId);
        playScanBeep(true);
        setTimeout(() => playScanBeep(false), 130);
        const camSlot = document.getElementById("ln-cam-slot");
        setLive(
          `<div style="margin-bottom:6px;">🔔 <strong>ΚΡΑΤΗΣΗ ΑΝΑΜΟΝΗΣ — ΜΗΝ ΜΠΕΙ ΣΤΟ ΡΑΦΙ!</strong><br>Το «${esc(loan.bookTitle)}» το περιμένει ο/η <strong>${esc(nextWaiting.student)} (${esc(nextWaiting.cls)})</strong>!</div>` +
          `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
            `<button type="button" class="dl-btn amber" id="ln-live-lock48" style="padding:5px 10px;font-size:11.5px;">🎒 Δέσμευση 48ω στο γραφείο</button>` +
            `<button type="button" class="dl-btn green" id="ln-live-deliver" style="padding:5px 10px;font-size:11.5px;">✅ Παράδοση (14ημ)</button>` +
          `</div>`,
          "is-warn"
        );
        camSlot?.querySelector("#ln-live-lock48")?.addEventListener("click", async (ev) => {
          ev.currentTarget.disabled = true;
          removeWaitlistNotice(loan.bookId);
          body.querySelector(`[data-wb-bid="${loan.bookId}"]`)?.remove();
          const curB = getBook(loan.bookId);
          if (curB) await lockReturnedBookForHold48h(nextWaiting, curB);
          setLive(`🎒 Δεσμεύτηκε για 48 ώρες για τον/την <strong>${esc(nextWaiting.student)} (${esc(nextWaiting.cls)})</strong>!`, "is-ok");
        });
      camSlot?.querySelector("#ln-live-deliver")?.addEventListener("click", async (ev) => {
          if (!confirmHoldStudentOpenLoans(nextWaiting.cls, nextWaiting.student)) return;
          ev.currentTarget.disabled = true;
          removeWaitlistNotice(loan.bookId);
          body.querySelector(`[data-wb-bid="${loan.bookId}"]`)?.remove();
          const curB = getBook(loan.bookId);
          if (curB) await fulfillHoldDirectly(nextWaiting, curB);
          const holdsTab = document.querySelector('.dl-adm-tab[data-atab="holds"]');
          if (holdsTab) holdsTab.textContent = `🎒 Κρατήσεις (${Object.keys(STATE.holds).length})`;
          setLive(`✅ Παραδόθηκε απευθείας στον/στην <strong>${esc(nextWaiting.student)} (${esc(nextWaiting.cls)})</strong>!`, "is-ok");
        });
      } else {
        playScanBeep(false);
        setLive(`✅ <strong>Επεστράφη:</strong> «${esc(loan.bookTitle)}» — 👦 ${esc(loan.student)} (${esc(loan.cls)})`, "is-ok");
      }

Promise.all([
        STATE.fbDb.ref(`loans/${lid}/retTs`).set(retNow),
        book ? STATE.fbDb.ref(`catalog/${book.id}`).update({ avail: nextAvail, due: nextDue, pcls: nextPcls || null, rc: nextRc }) : Promise.resolve(),
        bumpMetaTs({ readTotal: nextReadTotal })
   ]).then(() => {
        recordBackupOp(1);
      }).catch(() => {
        removeWaitlistNotice(loan.bookId);
        body.querySelector(`[data-wb-bid="${loan.bookId}"]`)?.remove();
        delete loan.retTs;
        if (aLoanObj) {
          delete aLoanObj.retTs;
          activeLoans.unshift(aLoanObj);
        }
    if (book) syncLocalCatalogPatch(book.id, { avail: prevAvail, due: prevDue, pcls: prevPcls, rc: prevRc });
        rebuildLoanBookPools(bookSel.value);
        populateBookSelect(bookQInp.value, bookSel.value);
        STATE.meta.readTotal = prevReadTotal;
        renderGoalBar();
        paintLoansList();
        playScanBeep(true);
        setLive(`⚠️ Σφάλμα δικτύου — η επιστροφή του «${esc(loan.bookTitle)}» δεν αποθηκεύτηκε!`, "is-warn");
        showToast("⚠️ Απώλεια σύνδεσης! Ξανασκανάρετε το βιβλίο.", true);
      });
    };

  document.getElementById("ln-btn-batch-ret")?.addEventListener("click", () => {
      const camSlot = document.getElementById("ln-cam-slot");
      toggleSmartScanner(camSlot, (scannedVal, setLive) => {
        const stuHit = resolveLocalStudentScan(scannedVal);
        if (stuHit) {
          const stuOpen = activeLoans.filter(l => !l.retTs && !l.packId && l.cls === stuHit.cls && sameStudentName(l.student, stuHit.student, stuHit.cls));
          if (!stuOpen.length) {
            playScanBeep(true);
            setLive(`🟢 Ο/Η <strong>${esc(stuHit.student)} (${esc(stuHit.cls)})</strong> δεν έχει εκκρεμές βιβλίο!`, "is-ok");
            return;
          }
          playScanBeep(false);
          setLive(
            `<div style="margin-bottom:6px;">👦 <strong>${esc(stuHit.student)} (${esc(stuHit.cls)})</strong> — Πατήστε για επιστροφή:</div>` +
            `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
              stuOpen.map(l => `<button type="button" class="dl-btn primary" data-live-ret="${l.id}" style="padding:6px 10px;font-size:12px;">↩️ [${esc(l.code || "-")}] ${esc(l.bookTitle.slice(0, 24))}</button>`).join("") +
            `</div>`,
            "is-warn"
          );
          camSlot.querySelectorAll("[data-live-ret]").forEach(b => {
            b.addEventListener("click", () => { b.disabled = true; returnLoanLiveInStream(b.dataset.liveRet, setLive); });
          });
          return;
        }
        const hit = resolveLocalSpineScan(scannedVal);
        if (!hit) {
          playScanBeep(true);
          setLive("⚠️ Άγνωστος κωδικός — το βιβλίο δεν βρέθηκε στον κατάλογο.", "is-warn");
          return;
        }
        const activeForBook = activeLoans.filter(l => l.bookId === hit.id && !l.retTs);
        if (!activeForBook.length) {
          playScanBeep(true);
          setLive(`🟢 Το «<strong>${esc(hit.t)}</strong>» [${esc(hit.code)}] είναι ήδη στο ράφι!`, "is-warn");
          return;
        }
        if (activeForBook.length === 1) {
          returnLoanLiveInStream(activeForBook[0].id, setLive);
          return;
        }
        playScanBeep(true);
        setLive(
          `<div style="margin-bottom:6px;">📖 Ποιος μαθητής επέστρεψε το «<strong>${esc(hit.t)}</strong>»;</div>` +
          `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
            activeForBook.map(l => `<button type="button" class="dl-btn primary" data-live-ret="${l.id}" style="padding:6px 10px;font-size:12px;">↩️ ${esc(l.student)} (${esc(l.cls)})</button>`).join("") +
          `</div>`,
          "is-warn"
        );
        camSlot.querySelectorAll("[data-live-ret]").forEach(b => {
          b.addEventListener("click", () => { b.disabled = true; returnLoanLiveInStream(b.dataset.liveRet, setLive); });
        });
      }, { continuous: true, formats: LOAN_SCAN_FORMATS });
    });

 document.getElementById("ln-btn-scan").addEventListener("click", () => {
      const camSlot = document.getElementById("ln-cam-slot");
      let armedStu = null;
      let expressBusy = false;
      let ignoreBookId = "";
      let ignoreBookUntil = 0;
      let activePromptSig = "";

      const executeExpressLoan = async (stu, bookId, setLive, swapOldLid = "", healOldLid = "") => {
        if (expressBusy) return;
        const curBook = getBook(bookId);
        if (!curBook) return;
        expressBusy = true;
        try {
          const nowTs = Date.now();
          const canonStu = resolveCanonicalRosterStudent(stu.cls, stu.student);
          let readBump = 0;

          if (healOldLid && STATE.loans[healOldLid] && !STATE.loans[healOldLid].retTs) {
            await STATE.fbDb.ref(`loans/${healOldLid}/retTs`).set(nowTs);
            STATE.loans[healOldLid].retTs = nowTs;
            const hIdx = activeLoans.findIndex(x => x.id === healOldLid);
            if (hIdx !== -1) activeLoans.splice(hIdx, 1);
            readBump++;
          }

          let waitingOld = null;
          if (swapOldLid && STATE.loans[swapOldLid] && !STATE.loans[swapOldLid].retTs) {
            const oldL = STATE.loans[swapOldLid];
            await STATE.fbDb.ref(`loans/${swapOldLid}/retTs`).set(nowTs);
            oldL.retTs = nowTs;
            const sIdx = activeLoans.findIndex(x => x.id === swapOldLid);
            if (sIdx !== -1) activeLoans.splice(sIdx, 1);
         const oldBk = getBook(oldL.bookId);
            if (oldBk) {
              const oa = calcTrueAvail(oldBk.id, oldBk.copies);
              const od = calcEarliestDue(oldBk.id, oa);
              const opcls = calcPackCls(oldBk.id, oa);
              const orc = (oldBk.rc || 0) + 1;
              await STATE.fbDb.ref(`catalog/${oldBk.id}`).update({ avail: oa, due: od, pcls: opcls || null, rc: orc });
              syncLocalCatalogPatch(oldBk.id, { avail: oa, due: od, pcls: opcls, rc: orc });
            }
            waitingOld = getNextHoldForBook(oldL.bookId);
            if (waitingOld) enqueueWaitlistNotice(oldL.bookId);
            readBump++;
          }

          const freshBook = getBook(bookId) || curBook;
          const days = parseInt(document.getElementById("ln-days")?.value || "14", 10) || 14;
          const dueMs = calcDueEndMs(days, nowTs);
          const dueStr = fmtShortTs(dueMs);
          const lRef = STATE.fbDb.ref("loans").push();
          const lObj = {
            bookId: freshBook.id,
            bookTitle: freshBook.t,
            code: freshBook.code || "",
            student: canonStu,
            cls: stu.cls,
            outTs: nowTs,
            dueMs,
            dueStr
          };
          await lRef.set(lObj);
          STATE.loans[lRef.key] = lObj;
          const memLoan = { id: lRef.key, ...lObj, _ns: norm(canonStu) };
          allLoans.push(memLoan);
          yearLoans.push(memLoan);
          activeLoans.push(memLoan);
          activeLoans.sort((a, b) => (a.dueMs || 0) - (b.dueMs || 0));

          const matchingHold = getHoldsForBook(freshBook.id).find(h => h.cls === stu.cls && sameStudentName(h.student, canonStu, stu.cls));
          if (matchingHold) {
            delete STATE.holds[matchingHold.id];
            removeWaitlistNotice(freshBook.id);
            await STATE.fbDb.ref(`holds/${matchingHold.id}`).remove().catch(() => {});
            await markHoldKeyDone(matchingHold.id);
          }

          const rKey = makeSlug(`${stu.cls}-${canonStu}`);
          if (rKey) {
            STATE.roster[rKey] = { name: canonStu, cls: stu.cls };
            if (!rosterEntries.some(r => r.key === rKey)) {
              rosterEntries.push({ key: rKey, name: canonStu, cls: stu.cls, _ns: norm(canonStu) });
              rosterEntries.sort((a, b) => (CLASSES.indexOf(a.cls) - CLASSES.indexOf(b.cls)) || cmpEl(a.name, b.name));
            }
            STATE.fbDb.ref(`roster/${rKey}`).set({ name: canonStu, cls: stu.cls }).catch(() => {});
          }

      const nextAvail = calcTrueAvail(freshBook.id, freshBook.copies);
          const nextDue = calcEarliestDue(freshBook.id, nextAvail);
          const nextPcls = calcPackCls(freshBook.id, nextAvail);
          const rcPatch = healOldLid ? { rc: (freshBook.rc || 0) + 1 } : {};
          await STATE.fbDb.ref(`catalog/${freshBook.id}`).update({ avail: nextAvail, due: nextDue, pcls: nextPcls || null, ...rcPatch });
          if (nextAvail <= 0) await promoteRemainingHoldsToWaitlist(freshBook.id, nextAvail);
          syncLocalCatalogPatch(freshBook.id, { avail: nextAvail, due: nextDue, pcls: nextPcls, ...rcPatch });
          if (matchingHold || nextAvail <= 0) await refreshBookHoldLock(freshBook.id);

          recordBackupOp(swapOldLid ? 2 : 1);
          if (readBump > 0) {
            await bumpMetaTs({ readTotal: (STATE.meta.readTotal || 0) + readBump });
            renderGoalBar();
          } else {
            await bumpMetaTs();
          }

      armedStu = null;
          activePromptSig = "";
          ignoreBookId = freshBook.id;
          ignoreBookUntil = Date.now() + 8000;
          stuInp.value = "";
          rebuildLoanBookPools();
          populateBookSelect(bookQInp.value, "");
          paintLoansList();
          paintStudentChips();
          const loansTab = document.querySelector('.dl-adm-tab[data-atab="loans"]');
          if (loansTab) loansTab.textContent = `📖 Δανεισμοί (${fmtLoansCountSummary(activeLoans, false)})`;
          const holdsTab = document.querySelector('.dl-adm-tab[data-atab="holds"]');
          if (holdsTab) holdsTab.textContent = `🎒 Κρατήσεις (${Object.keys(STATE.holds).length})`;

          playScanBeep(false);
          if (waitingOld) setTimeout(() => playScanBeep(false), 140);
          setLive(
            waitingOld
              ? `🔔 <strong>Χρεώθηκε το [${esc(freshBook.code)}]!</strong> Κρατήστε στην άκρη το επιστραμμένο βιβλίο για <strong>${esc(waitingOld.student)} (${esc(waitingOld.cls)})</strong>!`
              : `✅ <strong>Χρεώθηκε!</strong> 👦 ${esc(canonStu)} (${esc(stu.cls)}) → 📖 [${esc(freshBook.code || "-")}] ${esc(freshBook.t)} (έως ${dueStr})<br><span style="font-size:11.5px;opacity:0.85;">🔖 Έτοιμο για τον επόμενο Σελιδοδείκτη Μαθητή!</span>`,
            waitingOld ? "is-warn" : "is-ok"
          );
        } catch (err) {
          playScanBeep(true);
          setLive("⚠️ Σφάλμα αποθήκευσης δανεισμού — δοκιμάστε ξανά.", "is-warn");
        } finally {
          expressBusy = false;
        }
      };

      toggleSmartScanner(camSlot, (scannedVal, setLive) => {
        if (expressBusy) return;

      /* 1. Σάρωση QR Σελιδοδείκτη Μαθητή (DLSTU:Τμήμα|Όνομα) */
        const stuHit = resolveLocalStudentScan(scannedVal);
        if (stuHit) {
          armedStu = stuHit;
          ignoreBookId = "";
          activePromptSig = "";
          playScanBeep(false);
          clsSel.value = stuHit.cls;
          STATE.lastLoanCls = stuHit.cls;
          stuInp.value = stuHit.student;
          stuInp.dataset.clsLocked = "1";
          syncRosterDatalist();
          refreshHistoryHints(false);

          const showPostReturnReady = (retCode) => {
            setLive(
              `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">` +
                `<span>✅ Επεστράφη το <strong>[${esc(retCode || "-")}]</strong>! 👉 Σκανάρετε τώρα το <strong>ΝΕΟ βιβλίο</strong> για <strong>${esc(stuHit.student)}</strong></span>` +
                `<button type="button" class="dl-btn" id="ln-exp-done" style="padding:4px 9px;font-size:11.5px;">✕ Τέλος μαθητή</button>` +
              `</div>`,
              "is-ok"
            );
            camSlot.querySelector("#ln-exp-done")?.addEventListener("click", () => {
              armedStu = null;
              activePromptSig = "";
              setLive("🔖 Έτοιμο — σκανάρετε επόμενο Σελιδοδείκτη Μαθητή ή Βιβλίο.");
            });
          };

          const stuOpen = activeLoans.filter(l => !l.retTs && !l.packId && l.cls === stuHit.cls && sameStudentName(l.student, stuHit.student, stuHit.cls));
          if (stuOpen.length > 0) {
            const fl = stuOpen[0];
            setLive(
              `<div style="margin-bottom:6px;">👦 <strong>${esc(stuHit.student)} (${esc(stuHit.cls)})</strong> · Κρατάει: <strong>${esc(fl.code ? `[${fl.code}] ` : "")}${esc(fl.bookTitle)}</strong><br>👉 Σκανάρετε το παλιό για <strong>Επιστροφή</strong> ή νέο βιβλίο για <strong>Αλλαγή (⇄)</strong>!</div>` +
              `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
                `<button type="button" class="dl-btn primary" id="ln-exp-retonly" style="padding:5px 10px;font-size:11.5px;">↩️ Άμεση Επιστροφή [${esc(fl.code || "Παλιού")}]</button>` +
                `<button type="button" class="dl-btn" id="ln-exp-unarm" style="padding:5px 9px;font-size:11.5px;">✕ Ακύρωση μαθητή</button>` +
              `</div>`,
              "is-warn"
            );
            camSlot.querySelector("#ln-exp-retonly")?.addEventListener("click", (ev) => {
              ev.currentTarget.disabled = true;
              ignoreBookId = fl.bookId;
              ignoreBookUntil = Date.now() + 10000;
              const hadWaiter = Boolean(getNextHoldForBook(fl.bookId));
              returnLoanLiveInStream(fl.id, setLive);
              if (hadWaiter) armedStu = null;
              else showPostReturnReady(fl.code);
            });
            camSlot.querySelector("#ln-exp-unarm")?.addEventListener("click", () => {
              armedStu = null;
              setLive("🔖 Καθαρίστηκε — σκανάρετε επόμενο Σελιδοδείκτη Μαθητή ή Βιβλίο.");
            });
          } else {
            setLive(
              `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">` +
                `<span>👦 <strong>${esc(stuHit.student)} (${esc(stuHit.cls)})</strong> — 👉 <strong>Σκανάρετε τώρα τη ράχη του βιβλίου!</strong></span>` +
                `<button type="button" class="dl-btn" id="ln-exp-unarm" style="padding:3px 8px;font-size:11px;">✕</button>` +
              `</div>`,
              "is-ok"
            );
            camSlot.querySelector("#ln-exp-unarm")?.addEventListener("click", () => {
              armedStu = null;
              setLive("🔖 Καθαρίστηκε — σκανάρετε επόμενο Σελιδοδείκτη Μαθητή ή Βιβλίο.");
            });
          }
          return;
        }

        /* 2. Σάρωση Δελτίου Ραφιού Αγαπημένων (DLSLIP:) */
        const slipBooks = resolveLocalSlipScan(scannedVal);
        if (slipBooks) {
          stopScanner();
          if (!slipBooks.length) {
            camSlot.textContent = "";
            showToast("⚠️ Δεν βρέθηκαν βιβλία στο Δελτίο Ραφιού.", true);
            return;
          }
          playScanBeep(false);
          const availInSlip = slipBooks.filter(isBookLoanable).length;
          camSlot.innerHTML =
            `<div class="dl-lookup-status" style="display:flex;flex-direction:column;gap:7px;margin-bottom:10px;">` +
              `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">` +
                `<span>🎫 <strong>Δελτίο Ραφιού (${slipBooks.length} βιβλία):</strong> Επιλέξτε βιβλίο ή γεμίστε Βαλίτσα:</span>` +
                `<div style="display:flex;gap:5px;">` +
                  (availInSlip >= 2 ? `<button type="button" class="dl-btn amber" id="ln-slip-topack" style="padding:4px 10px;font-size:11.5px;">🧳 Όλα στη Βαλίτσα (${availInSlip})</button>` : "") +
                  `<button type="button" class="dl-btn" id="ln-slip-x" style="padding:2px 8px;font-size:12px;">✕</button>` +
                `</div>` +
              `</div>` +
              `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
                slipBooks.map(sb => `<button type="button" class="dl-btn ${isBookLoanable(sb) ? "green" : ""}" data-pick-slip="${sb.id}" style="padding:6px 10px;font-size:12px;">${isBookLoanable(sb) ? "🟢" : "🟠"} [${esc(sb.code)}] ${esc(sb.t.slice(0, 26))}</button>`).join("") +
              `</div>` +
            `</div>`;
          camSlot.querySelector("#ln-slip-x")?.addEventListener("click", () => { camSlot.textContent = ""; });
          camSlot.querySelector("#ln-slip-topack")?.addEventListener("click", () => {
            camSlot.textContent = "";
            importSlipIntoPack(slipBooks);
            packPanel?.scrollIntoView({ behavior: "smooth", block: "start" });
          });
          camSlot.querySelectorAll("[data-pick-slip]").forEach(b => {
            b.addEventListener("click", () => {
              const chosen = getBook(b.dataset.pickSlip);
              camSlot.textContent = "";
              if (chosen) selectBookForNewLoan(chosen);
            });
          });
          return;
        }

      /* 3. Σάρωση Ράχης Βιβλίου (QR ή ISBN) */
        const hit = resolveLocalSpineScan(scannedVal);
        if (!hit) {
          activePromptSig = "";
          playScanBeep(true);
          if (armedStu) {
            setLive(`🔍 Άγνωστος κωδικός βιβλίου — ο/η <strong>${esc(armedStu.student)}</strong> παραμένει επιλεγμένος/η.`, "is-warn");
          } else {
            stopScanner();
            camSlot.textContent = "";
            showToast("🔍 Αυτό το βιβλίο δεν έχει καταχωριστεί ακόμα — προσθέστε το πρώτα!", true);
          }
          return;
        }
        if (hit.id !== ignoreBookId) {
          ignoreBookId = "";
        } else if (Date.now() < ignoreBookUntil) {
          return;
        }

        /* 3α. Ενεργός Μαθητής από Σελιδοδείκτη -> Ακαριαία Επιστροφή ή Δανεισμός 0 Κλικ! */
        if (armedStu) {
          const curStu = armedStu;
          const ownLoan = activeLoans.find(l => l.bookId === hit.id && !l.retTs && !l.packId && l.cls === curStu.cls && sameStudentName(l.student, curStu.student, curStu.cls));
          if (ownLoan) {
            activePromptSig = "";
            ignoreBookId = hit.id;
            ignoreBookUntil = Date.now() + 10000;
            const hadWaiter = Boolean(getNextHoldForBook(hit.id));
            returnLoanLiveInStream(ownLoan.id, setLive);
            if (hadWaiter) {
              armedStu = null;
            } else {
              setLive(
                `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">` +
                  `<span>✅ Επεστράφη το <strong>[${esc(hit.code || "-")}]</strong>! 👉 Σκανάρετε τώρα το <strong>ΝΕΟ βιβλίο</strong> για <strong>${esc(curStu.student)}</strong></span>` +
                  `<button type="button" class="dl-btn" id="ln-exp-done" style="padding:4px 9px;font-size:11.5px;">✕ Τέλος μαθητή</button>` +
                `</div>`,
                "is-ok"
              );
              camSlot.querySelector("#ln-exp-done")?.addEventListener("click", () => {
                armedStu = null;
                activePromptSig = "";
                setLive("🔖 Έτοιμο — σκανάρετε επόμενο Σελιδοδείκτη Μαθητή ή Βιβλίο.");
              });
            }
            return;
          }
          if (hit.st) {
            activePromptSig = "";
            playScanBeep(true);
            setLive(`🛠️ Το «<strong>${esc(hit.t)}</strong>» είναι δηλωμένο εκτός δανεισμού!`, "is-warn");
            return;
          }
          const pSig = `${curStu.cls}|${curStu.student}|${hit.id}`;
          const otherOpen = activeLoans.find(l => !l.retTs && !l.packId && l.cls === curStu.cls && sameStudentName(l.student, curStu.student, curStu.cls));
          if (hit.avail <= 0) {
            if (activePromptSig === pSig) return;
            activePromptSig = pSig;
            const healCand = activeLoans.find(l => l.bookId === hit.id && !l.retTs);
            playScanBeep(true);
            if (!healCand) {
              setLive(`🟠 Το «<strong>${esc(hit.t)}</strong>» δεν έχει διαθέσιμο αντίτυπο!`, "is-warn");
              return;
            }
            setLive(
              `<div style="margin-bottom:6px;">🟠 Το «<strong>${esc(hit.t)}</strong>» φαίνεται χρεωμένο στον/στην <strong>${esc(healCand.student)} (${esc(healCand.cls)})</strong>:</div>` +
              `<button type="button" class="dl-btn green" id="ln-exp-heal" style="padding:6px 11px;font-size:12px;">⇄ Αυτο-επιστροφή &amp; Δανεισμός σε ${esc(curStu.student)}</button>`,
              "is-warn"
            );
            camSlot.querySelector("#ln-exp-heal")?.addEventListener("click", (ev) => {
              ev.currentTarget.disabled = true;
              executeExpressLoan(curStu, hit.id, setLive, otherOpen?.id || "", healCand.id);
            });
            return;
          }
         if (otherOpen) {
            if (activePromptSig === pSig) return;
            activePromptSig = pSig;
            playScanBeep(true);
            setLive(
              `<div style="margin-bottom:6px;">👦 Ο/Η <strong>${esc(curStu.student)}</strong> κρατάει ακόμα το <strong>${esc(otherOpen.code ? `[${otherOpen.code}] ` : "")}${esc(otherOpen.bookTitle)}</strong>:</div>` +
              `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
                `<button type="button" class="dl-btn green" id="ln-exp-swap" style="padding:6px 11px;font-size:12px;">⇄ Επέστρεψε το παλιό &amp; παίρνει [${esc(hit.code || hit.t.slice(0, 14))}]</button>` +
                `<button type="button" class="dl-btn" id="ln-exp-second" style="padding:6px 10px;font-size:12px;">➕ Χρέωση ως 2ο βιβλίο</button>` +
              `</div>`,
              "is-warn"
            );
            camSlot.querySelector("#ln-exp-swap")?.addEventListener("click", (ev) => {
              ev.currentTarget.disabled = true;
              executeExpressLoan(curStu, hit.id, setLive, otherOpen.id);
            });
            camSlot.querySelector("#ln-exp-second")?.addEventListener("click", (ev) => {
              ev.currentTarget.disabled = true;
              executeExpressLoan(curStu, hit.id, setLive);
            });
            return;
          }

          const bHolds = getHoldsForBook(hit.id);
          const myHold = bHolds.find(h => h.cls === curStu.cls && sameStudentName(h.student, curStu.student, curStu.cls));
          const heldByOther = !myHold && bHolds.length > 0 && countActiveHoldLocks(hit.id) >= hit.avail;
          const prevSame = yearLoans.find(l => l.bookId === hit.id && l.cls === curStu.cls && sameStudentName(l.student, curStu.student, curStu.cls));
         if (heldByOther || prevSame) {
            if (activePromptSig === pSig) return;
            activePromptSig = pSig;
            playScanBeep(true);
            const warnWhy = heldByOther
              ? `🎒 Κρατημένο από <strong>${esc(bHolds[0].student)} (${esc(bHolds[0].cls)})</strong>!`
              : `⚠️ Ο/Η <strong>${esc(curStu.student)}</strong> το έχει ξαναπάρει φέτος (${fmtShortTs(prevSame.outTs)})!`;
            setLive(
              `<div style="margin-bottom:6px;">${warnWhy}</div>` +
              `<button type="button" class="dl-btn amber" id="ln-exp-force" style="padding:6px 11px;font-size:12px;">✅ Χρέωση [${esc(hit.code || hit.t.slice(0, 16))}] παρ' όλα αυτά</button>`,
              "is-warn"
            );
            camSlot.querySelector("#ln-exp-force")?.addEventListener("click", (ev) => {
              ev.currentTarget.disabled = true;
              executeExpressLoan(curStu, hit.id, setLive);
            });
            return;
          }

          executeExpressLoan(curStu, hit.id, setLive);
          return;
        }

        /* 3β. Απευθείας σάρωση βιβλίου χωρίς σελιδοδείκτη μαθητή (κλασική ροή) */
        stopScanner();
        camSlot.textContent = "";
        playScanBeep(false);
        const activeForBook = activeLoans.filter(l => l.bookId === hit.id && !l.retTs);
        if (activeForBook.length >= 1) {
          camSlot.innerHTML =
            `<div class="dl-lookup-status" style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px;">` +
              `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">` +
                `<span>📖 <strong>${esc(hit.t)}</strong> (${hit.avail}/${hit.copies} στο ράφι)</span>` +
                `<button type="button" class="dl-btn" id="ln-scan-pick-x" style="padding:3px 9px;font-size:12px;">✕</button>` +
              `</div>` +
              `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
                activeForBook.map(l => `<button type="button" class="dl-btn primary" data-qr-ret="${l.id}" style="padding:7px 11px;font-size:12px;">↩️ Επιστροφή: ${esc(l.student)} (${esc(l.cls)})</button>`).join("") +
                (hit.avail > 0
                  ? `<button type="button" class="dl-btn green" id="ln-qr-newloan" style="padding:7px 11px;font-size:12px;">⚡ Νέος Δανεισμός (${hit.avail} διαθ.)</button>`
                  : `<button type="button" class="dl-btn amber" id="ln-qr-newloan" style="padding:7px 11px;font-size:12px;">⇄ Επιστροφή &amp; Δανεισμός σε άλλον</button>`) +
              `</div>` +
            `</div>`;
          camSlot.querySelector("#ln-scan-pick-x")?.addEventListener("click", () => { camSlot.textContent = ""; });
          camSlot.querySelectorAll("[data-qr-ret]").forEach(b => {
            b.addEventListener("click", () => { b.disabled = true; returnLoanById(b.dataset.qrRet); });
          });
          camSlot.querySelector("#ln-qr-newloan")?.addEventListener("click", () => {
            camSlot.textContent = "";
            selectBookForNewLoan(hit);
          });
          return;
        }
        selectBookForNewLoan(hit);
      }, {
        continuous: true,
        formats: LOAN_SCAN_FORMATS,
        hint: "Σκανάρετε Σελιδοδείκτη Μαθητή → Βιβλίο (ή σκέτο Βιβλίο)",
        liveInit: "🔖 Σκανάρετε <strong>Σελιδοδείκτη Μαθητή</strong> για αυτόματο δανεισμό 2 δευτ., ή απευθείας <strong>Βιβλίο / Δελτίο</strong>."
      });
    });
   if (swapStu?.student) {
      stuInp.value = swapStu.student;
      stuInp.dataset.clsLocked = "1";
      refreshHistoryHints();
      body.scrollTo?.({ top: 0, behavior: "smooth" });
      if (window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) bookQInp.focus();
    }

  paintLoansList();
    document.getElementById("ln-filter-cls").addEventListener("change", () => paintLoansList());
  let loanFltTimer = 0;
    document.getElementById("ln-filter-q")?.addEventListener("input", () => {
      clearTimeout(loanFltTimer);
      loanFltTimer = setTimeout(() => { if (body.isConnected) paintLoansList(); }, 70);
    }, { passive: true });

 document.getElementById("ln-submit").addEventListener("click", async (e) => {
      const chipSwapLid = pendingChipSwapLid;
      pendingChipSwapLid = "";
      const bookId = bookSel.value;
      const cls = clsSel.value;
      const student = resolveCanonicalRosterStudent(cls, stuInp.value.trim());
      const days = parseInt(document.getElementById("ln-days").value, 10) || 14;
      const book = getBook(bookId);
      if (!book || !student) { showToast("✍️ Επιλέξτε βιβλίο και γράψτε όνομα μαθητή!", true); return; }

      if (book.st && !confirm(`🛠️ Το «${book.t}» είναι δηλωμένο «${book.st === "hidden" ? "Κρυφό" : "Σε επιδιόρθωση"}».\nΘέλετε σίγουρα να δανειστεί;`)) {
        return;
      }
      const stuNorm = norm(student);
      const bookHolds = getHoldsForBook(book.id);
      const matchingHold = bookHolds.find(h => h.cls === cls && sameStudentName(h.student, student, cls));
      if (!matchingHold && bookHolds.length > 0 && countActiveHoldLocks(book.id) >= book.avail) {
        const fh = bookHolds[0];
        if (!confirm(`🎒 Προσοχή: Το βιβλίο είναι κρατημένο από τον/την ${fh.student} (${fh.cls})!\nΘέλετε σίγουρα να δοθεί σε άλλον μαθητή;`)) {
          return;
        }
      }
      const prevSame = yearLoans.find(l => l.bookId === book.id && (l._ns === stuNorm || (l.cls === cls && sameStudentName(l.student, student, cls))));
      if (prevSame && !confirm(`⚠️ Ο/Η ${student} έχει ξαναδανειστεί φέτος το «${book.t}» (${fmtShortTs(prevSame.outTs)})!\nΘέλετε σίγουρα να καταχωριστεί ξανά;`)) {
        return;
      }

      let healId = "", healLoan = null;
      if (book.avail <= 0) {
        healId = document.getElementById("ln-heal-lid")?.value || activeLoans.find(l => l.bookId === book.id && !l.retTs)?.id || "";
        healLoan = healId ? STATE.loans[healId] : null;
        if (!healLoan) {
          showToast("🟠 Δεν υπάρχει διαθέσιμο αντίτυπο για αυτό το βιβλίο!", true);
          return;
        }
        if (norm(healLoan.student) === stuNorm && healLoan.cls === cls) {
          showToast("⚠️ Το βιβλίο είναι ήδη χρεωμένο στον ίδιο μαθητή!", true);
          return;
        }
      }

      STATE.lastLoanCls = cls;
      const btn = e.currentTarget;
      btn.disabled = true;

      let healedFrom = "";
      let healedBonus = 0;
      let swapReadBonus = 0;
      const retNow = Date.now();

      if (healLoan) {
        healedFrom = `${healLoan.student} (${healLoan.cls})`;
        await STATE.fbDb.ref(`loans/${healId}/retTs`).set(retNow);
        healLoan.retTs = retNow;
        healedBonus = 1;
      }

      const swapOldLoan = (chipSwapLid && STATE.loans[chipSwapLid] && !STATE.loans[chipSwapLid].retTs && STATE.loans[chipSwapLid].bookId !== book.id)
        ? STATE.loans[chipSwapLid]
        : null;
      if (swapOldLoan) {
        await STATE.fbDb.ref(`loans/${chipSwapLid}/retTs`).set(retNow);
        swapOldLoan.retTs = retNow;
     const oldBk = getBook(swapOldLoan.bookId);
        if (oldBk) {
          const oa = calcTrueAvail(oldBk.id, oldBk.copies);
          const od = calcEarliestDue(oldBk.id, oa);
          const opcls = calcPackCls(oldBk.id, oa);
          const orc = (oldBk.rc || 0) + 1;
          await STATE.fbDb.ref(`catalog/${oldBk.id}`).update({ avail: oa, due: od, pcls: opcls || null, rc: orc });
          syncLocalCatalogPatch(oldBk.id, { avail: oa, due: od, pcls: opcls, rc: orc });
        }
        if (enqueueWaitlistNotice(swapOldLoan.bookId)) {
          playScanBeep(false);
          setTimeout(() => playScanBeep(false), 140);
        }
        swapReadBonus = 1;
      }
      const dueMs = calcDueEndMs(days);
      const dueStr = fmtShortTs(dueMs);
      const loanRef = STATE.fbDb.ref("loans").push();
      const loanObj = {
        bookId: book.id,
        bookTitle: book.t,
        code: book.code || "",
        student,
        cls,
        outTs: Date.now(),
        dueMs,
        dueStr
      };

    await loanRef.set(loanObj);
      STATE.loans[loanRef.key] = loanObj;
      if (matchingHold) {
        delete STATE.holds[matchingHold.id];
        removeWaitlistNotice(book.id);
        await STATE.fbDb.ref(`holds/${matchingHold.id}`).remove().catch(() => {});
        await markHoldKeyDone(matchingHold.id);
      }
      const rKey = makeSlug(`${cls}-${student}`);
      if (rKey) {
        STATE.roster[rKey] = { name: student, cls };
        STATE.fbDb.ref(`roster/${rKey}`).set({ name: student, cls }).catch(() => {});
      }
  const nextAvail = calcTrueAvail(book.id, book.copies);
      const nextDue = calcEarliestDue(book.id, nextAvail);
      const nextPcls = calcPackCls(book.id, nextAvail);
      const nextRcPatch = healedBonus ? { rc: (book.rc || 0) + 1 } : {};
      await STATE.fbDb.ref(`catalog/${book.id}`).update({ avail: nextAvail, due: nextDue, pcls: nextPcls || null, ...nextRcPatch });
      if (nextAvail <= 0) await promoteRemainingHoldsToWaitlist(book.id, nextAvail);
      syncLocalCatalogPatch(book.id, { avail: nextAvail, due: nextDue, pcls: nextPcls, ...nextRcPatch });
      if (matchingHold || nextAvail <= 0) await refreshBookHoldLock(book.id);
      recordBackupOp(swapOldLoan ? 2 : 1);
      const totalReadBump = healedBonus + swapReadBonus;
      if (totalReadBump > 0) {
        await bumpMetaTs({ readTotal: (STATE.meta.readTotal || 0) + totalReadBump });
        renderGoalBar();
      } else {
        await bumpMetaTs();
      }
      showToast(healedFrom
        ? `⇄ Αυτόματη επιστροφή από ${healedFrom} & δανεισμός στον/στην ${student}!`
        : `📖 Δανείστηκε στον/στην ${student} (έως ${dueStr})!`);
      renderAdminShell(document.getElementById("dl-admin-root"), "loans", "");
    });
  };

 /* --- ΚΑΡΤΕΛΑ 3: ΚΡΑΤΗΣΕΙΣ 48ΩΡΟΥ & ΛΙΣΤΑ ΑΝΑΜΟΝΗΣ ΑΠΟ ΤΟ ΣΠΙΤΙ --- */
  const renderTabHolds = (body) => {
    const entries = Object.entries(STATE.holds || {})
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => (a.ts || 0) - (b.ts || 0));
    if (!entries.length) {
      body.innerHTML = `<div style="padding:28px;text-align:center;color:var(--text-muted);font-weight:700;">🎒 Δεν υπάρχουν εκκρεμείς κρατήσεις ή λίστες αναμονής.</div>`;
      return;
    }

 const now = Date.now();
    const expiredIds = entries.filter(h => !h.waitlist && h.ts && now > calcSchoolHoldExp(h.ts)).map(h => h.id);
    const waitRankByBook = {};

    body.innerHTML =
      (expiredIds.length ? (
        `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;margin-bottom:10px;border-radius:12px;background:#fffbeb;border:1px solid #f59e0b;color:#92400e;font-size:12.5px;font-weight:800;">` +
          `<span>⌛ ${expiredIds.length} κρατήσεις ξεπέρασαν το σχολικό 48ωρο παραλαβής.</span>` +
          `<button type="button" class="dl-btn amber" id="hold-clean-exp" style="padding:5px 10px;font-size:12px;">🧹 Καθαρισμός Ληγμένων</button>` +
        `</div>`
      ) : "") +
      entries.map((h) => {
        const b = STATE.books.find(x => x.id === h.bookId);
        const canDeliver = isBookLoanable(b);
        const expMs = (!h.waitlist && h.ts) ? calcSchoolHoldExp(h.ts) : 0;
        const isExp = Boolean(expMs && now > expMs);
        const remLbl = (expMs && !isExp) ? fmtHoldRem(expMs, now) : "";
        const wPos = h.waitlist ? (waitRankByBook[h.bookId] = (waitRankByBook[h.bookId] || 0) + 1) : 0;
        const kindBadge = h.waitlist
          ? (canDeliver
              ? `<span class="dl-pill ok" style="padding:2px 8px;">🔔 ΕΠΕΣΤΡΕΨΕ! (Αναμονή #${wPos})</span>`
              : `<span class="dl-pill held" style="padding:2px 8px;">⏳ Αναμονή #${wPos}</span>`)
          : (isExp
              ? `<span class="dl-pill out" style="padding:2px 8px;">⌛ Έληξε 48ωρο</span>`
              : `<span class="dl-pill ok" style="padding:2px 8px;">🎒 Δέσμευση (${remLbl})</span>`);
        return `<div class="dl-list-row"${h.waitlist && canDeliver ? ` style="border-color:#f59e0b;background:#fffbeb;color:#78350f;"` : ""}>` +
          `<div style="min-width:0;flex:1;">` +
            `<div style="font-size:13.5px;font-weight:900;display:flex;flex-wrap:wrap;align-items:center;gap:6px;">` +
              `<span>👦 ${esc(h.student)}</span>` +
              `<span class="dl-pill" style="padding:2px 8px;">${esc(h.cls)}</span>` +
              kindBadge +
            `</div>` +
            `<div style="font-size:12.5px;font-weight:700;margin-top:4px;">📖 ${esc(h.code ? `[${h.code}] ` : "")}${esc(h.bookTitle)} · <span style="color:var(--text-muted);">${fmtShortTs(h.ts)}</span>${!b ? " 🔴 (Διαγράφηκε)" : (!canDeliver ? ` 🟠 (Δανεισμένο${b.due ? " έως " + esc(b.due) : ""})` : " 🟢 (Στο ράφι — κρατήστε το στην άκρη!)")}</div>` +
          `</div>` +
          `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
            (h.waitlist && canDeliver ? `<button type="button" class="dl-btn amber" data-lock-hold="${h.id}" style="padding:7px 10px;font-size:12px;">🎒 Δέσμευση 48ω</button>` : "") +
            `<button type="button" class="dl-btn green" data-ok-hold="${h.id}" ${canDeliver ? "" : "disabled"} style="padding:7px 12px;font-size:12px;">✅ Παράδοση (14ημ)</button>` +
            `<button type="button" class="dl-btn red" data-rm-hold="${h.id}" style="padding:7px 11px;font-size:12px;">✕</button>` +
          `</div>` +
        `</div>`;
      }).join("");

    body.querySelectorAll("[data-lock-hold]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const hid = btn.dataset.lockHold;
        const h = STATE.holds[hid];
        if (!h) return;
        btn.disabled = true;
        const nowTs = Date.now();
        STATE.holds[hid] = { ...h, waitlist: false, ts: nowTs };
        await STATE.fbDb.ref(`holds/${hid}`).update({ waitlist: false, ts: nowTs });
        removeWaitlistNotice(h.bookId);
        await refreshBookHoldLock(h.bookId);
        patchHoldLocksInDom();
        showToast(`🎒 Το βιβλίο δεσμεύτηκε για 48 ώρες για τον/την ${h.student}!`);
        renderAdminShell(document.getElementById("dl-admin-root"), "holds", "");
      });
    });

    document.getElementById("hold-clean-exp")?.addEventListener("click", async (ev) => {
      ev.currentTarget.disabled = true;
      const touchedBooks = new Set();
      await Promise.all(expiredIds.map(hid => {
        const bId = STATE.holds[hid]?.bookId;
        if (bId) touchedBooks.add(bId);
        delete STATE.holds[hid];
        return STATE.fbDb.ref(`holds/${hid}`).remove();
      }));
    await markHoldKeyDone(expiredIds);
      await Promise.all(Array.from(touchedBooks).map(bId => refreshBookHoldLock(bId)));
      applyFilters();
      showToast("🧹 Οι ληγμένες κρατήσεις καθαρίστηκαν!");
      renderAdminShell(document.getElementById("dl-admin-root"), "holds", "");
    });

  body.querySelectorAll("[data-rm-hold]").forEach(btn => {
      btn.addEventListener("click", async () => {
        btn.disabled = true;
        const hid = btn.dataset.rmHold;
        const bId = STATE.holds[hid]?.bookId || "";
        await STATE.fbDb.ref(`holds/${hid}`).remove();
        delete STATE.holds[hid];
        await markHoldKeyDone(hid);
        if (bId) await refreshBookHoldLock(bId);
        applyFilters();
        renderAdminShell(document.getElementById("dl-admin-root"), "holds", "");
      });
    });

  body.querySelectorAll("[data-ok-hold]").forEach(btn => {
      btn.addEventListener("click", async () => {
        const hid = btn.dataset.okHold;
        const h = STATE.holds[hid];
        if (!h) return;
        const book = STATE.books.find(b => b.id === h.bookId);
    if (!book) { showToast("⚠️ Το βιβλίο δεν υπάρχει πλέον στον κατάλογο.", true); return; }
        if (book.avail <= 0) { showToast("🟠 Δεν υπάρχει διαθέσιμο αντίτυπο στο ράφι!", true); return; }
        if (!confirmHoldStudentOpenLoans(h.cls, h.student)) return;

        btn.disabled = true;
        const canonStudent = resolveCanonicalRosterStudent(h.cls, h.student);
        const dueMs = calcDueEndMs(14);
        const dueStr = fmtShortTs(dueMs);
        const lRef = STATE.fbDb.ref("loans").push();
        const lObj = { bookId: book.id, bookTitle: book.t, code: book.code || "", student: canonStudent, cls: h.cls, outTs: Date.now(), dueMs, dueStr };
        await lRef.set(lObj);
        STATE.loans[lRef.key] = lObj;

        const rKey = makeSlug(`${h.cls}-${canonStudent}`);
        if (rKey) {
          STATE.roster[rKey] = { name: canonStudent, cls: h.cls };
          STATE.fbDb.ref(`roster/${rKey}`).set({ name: canonStudent, cls: h.cls }).catch(() => {});
        }

     await STATE.fbDb.ref(`holds/${hid}`).remove();
        delete STATE.holds[hid];
        await markHoldKeyDone(hid);
        const nextAvail = calcTrueAvail(book.id, book.copies);
        const nextDue = calcEarliestDue(book.id, nextAvail);
        await STATE.fbDb.ref(`catalog/${book.id}`).update({ avail: nextAvail, due: nextDue });
        await promoteRemainingHoldsToWaitlist(book.id, nextAvail);
        syncLocalCatalogPatch(book.id, { avail: nextAvail, due: nextDue });
        await refreshBookHoldLock(book.id);
        recordBackupOp(1);
        await bumpMetaTs();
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
        `<div style="font-size:14px;font-weight:900;margin-bottom:6px;">🖨️ Έξυπνη Εκτύπωση Αυτοκόλλητων Ράχης Α4</div>` +
        `<p style="margin:0 0 10px;font-size:12.5px;color:var(--text-muted);font-weight:600;">Επιλέξτε ποια βιβλία θα τυπώσετε, μέγεθος ετικέτας (3 ή 4 στήλες) και θέση εκκίνησης πάνω σε μισοχρησιμοποιημένο φύλλο Α4.</p>` +
        `<div class="dl-form-row">` +
          `<select class="dl-sel" id="tool-prn-mode">` +
            `<option value="unprinted"${STATE.books.some(b => (b.prn || 0) < b.copies) ? " selected" : ""}>🆕 Μόνο όσα δεν τυπώθηκαν ακόμα (${STATE.books.filter(b => (b.prn || 0) < b.copies).length})</option>` +
            `<option value="all"${!STATE.books.some(b => (b.prn || 0) < b.copies) ? " selected" : ""}>📚 Όλα τα βιβλία (${STATE.books.length})</option>` +
            `<option value="today">🕒 Μόνο τα σημερινά (τελευταίες 24 ώρες)</option>` +
            `<option value="last10">🔟 Τελευταία 10 που προστέθηκαν</option>` +
            `<option value="last24">📄 Τελευταία 24 που προστέθηκαν</option>` +
            `<option value="custom">🔎 Επιλογή με κωδικούς ή τίτλο...</option>` +
          `</select>` +
          `<select class="dl-sel" id="tool-prn-cols">` +
            `<option value="3" selected>📏 Κανονικές Ετικέτες (3 στήλες · ~36/Α4)</option>` +
            `<option value="4">🤏 Μικρές για Λεπτά Βιβλία (4 στήλες · ~60/Α4)</option>` +
          `</select>` +
        `</div>` +
        `<input type="text" class="dl-inp" id="tool-prn-q" placeholder="Κωδικοί ή λέξεις χωρισμένα με κόμμα (π.χ. Π-001, Π-004, ΖΩ-)" style="margin-bottom:9px;" hidden>` +
        `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:10px;">` +
          `<label style="display:inline-flex;align-items:center;gap:8px;font-size:12.5px;font-weight:800;cursor:pointer;">` +
            `<input type="checkbox" id="tool-prn-copies" checked style="width:16px;height:16px;">` +
            `Ετικέτα για κάθε αντίτυπο` +
          `</label>` +
          `<div style="display:inline-flex;align-items:center;gap:8px;">` +
            `<span style="font-size:12.5px;font-weight:800;white-space:nowrap;">Θέση εκκίνησης Α4:</span>` +
            `<input type="number" class="dl-inp" id="tool-prn-offset" min="1" max="60" value="1" style="width:78px;padding:7px 9px;" title="1 = πάνω αριστερά, π.χ. 5 = αφήνει 4 κενές θέσεις">` +
          `</div>` +
        `</div>` +
        `<div id="tool-prn-preview" class="dl-hist-box" style="margin:0 0 10px;font-weight:800;"></div>` +
     `<button type="button" class="dl-btn green" id="tool-print-a4">🖨️ Εκτύπωση Ετικετών Ράχης Α4</button>` +
        `<div id="tool-prn-confirm-slot"></div>` +
      `</div>` +

      `<div style="padding:14px;border-radius:16px;background:var(--surface-2);border:1px solid var(--brd);margin-bottom:14px;">` +
        `<div style="font-size:14px;font-weight:900;margin-bottom:6px;">🔖 Εκτύπωση QR Σελιδοδεικτών / Καρτών Μαθητή Α4</div>` +
        `<p style="margin:0 0 10px;font-size:12.5px;color:var(--text-muted);font-weight:600;">Τυπώνει 12 προσωπικούς QR σελιδοδείκτες ανά φύλλο Α4. Στους Δανεισμούς σκανάρετε <strong>Σελιδοδείκτη → Βιβλίο</strong> για αυτόματη χρέωση ή επιστροφή σε 2 δευτερόλεπτα!</p>` +
        `<div class="dl-form-row">` +
          `<select class="dl-sel" id="tool-bmk-cls">` +
            `<option value="ALL">🏫 Όλα τα Τμήματα</option>` +
            CLASSES.map(c => `<option value="${c}"${c === STATE.lastLoanCls ? " selected" : ""}>Τμήμα ${c}</option>`).join("") +
          `</select>` +
          `<input type="search" class="dl-inp" id="tool-bmk-q" placeholder="🔎 Όνομα (κενό = όλο το τμήμα)">` +
        `</div>` +
        `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:10px;">` +
          `<span id="tool-bmk-preview" style="font-size:12.5px;font-weight:800;color:var(--text-muted);"></span>` +
          `<div style="display:inline-flex;align-items:center;gap:8px;">` +
            `<span style="font-size:12.5px;font-weight:800;white-space:nowrap;">Θέση εκκίνησης Α4 (1–12):</span>` +
            `<input type="number" class="dl-inp" id="tool-bmk-offset" min="1" max="12" value="1" style="width:74px;padding:7px 9px;">` +
          `</div>` +
        `</div>` +
        `<button type="button" class="dl-btn primary" id="tool-print-bmk">🔖 Εκτύπωση QR Σελιδοδεικτών Α4</button>` +
      `</div>` +

      `<div style="padding:14px;border-radius:16px;background:var(--surface-2);border:1px solid var(--brd);margin-bottom:14px;">` +
        `<div style="font-size:14px;font-weight:900;margin-bottom:6px;">🛠️ Αυτο-έλεγχος Βάσης &amp; Βελτιστοποίηση Εξωφύλλων CDN</div>` +
        `<p style="margin:0 0 10px;font-size:12.5px;color:var(--text-muted);font-weight:600;">Διασταυρώνει όλους τους ενεργούς δανεισμούς με τα ράφια και μετατρέπει όσα εξώφυλλα δείχνουν ακόμα σε ξένα βιβλιοπωλεία σε ελαφριά WebP (~25KB) στο δικό σας GitHub CDN.</p>` +
       `<div id="tool-maint-status"></div>` +
        `<div style="display:flex;flex-wrap:wrap;gap:8px;">` +
          `<button type="button" class="dl-btn primary" id="tool-audit-db">🩺 Αυτο-έλεγχος Διαθεσιμότητας</button>` +
          `<button type="button" class="dl-btn amber" id="tool-migrate-cdn">🖼️ Μεταφορά Ξένων Εξωφύλλων σε CDN (${STATE.books.filter(b => b.img && !isManagedCoverUrl(b.img)).length})</button>` +
       `<button type="button" class="dl-btn" id="tool-clean-orphans">🧹 Έλεγχος Ορφανών Εξωφύλλων CDN</button>` +
          `<button type="button" class="dl-btn" id="tool-unify-names" style="border-color:var(--accent);color:var(--accent-text);">🧹 Ενοποίηση Συγγραφέων &amp; Εκδοτών</button>` +
        `</div>` +
        `<div id="tool-unify-slot"></div>` +
      `</div>` +
   `<div style="padding:14px;border-radius:16px;background:var(--surface-2);border:1px solid var(--brd);margin-bottom:14px;">` +
        `<div style="font-size:14px;font-weight:900;margin-bottom:6px;">✨ Μαζική Συμπλήρωση, AI Λέξεις-Κλειδιά, Περιλήψεις &amp; Ελληνικά (με Έγκριση)</div>` +
        `<p style="margin:0 0 10px;font-size:12.5px;color:var(--text-muted);font-weight:600;">Ψάξτε στους καταλόγους, παράξτε λέξεις-κλειδιά ή περιλήψεις και μετατρέψτε ξενόγλωσσα ονόματα/εκδόσεις/περιλήψεις ή ΚΕΦΑΛΑΙΑ/άτονα σε σωστά Ελληνικά — τίποτα δεν αποθηκεύεται χωρίς δική σας έγκριση.</p>` +
        `<div id="tool-kw-done-banner"></div>` +
        `<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">` +
          `<button type="button" class="dl-btn primary" id="tool-enrich-scan">🔎 Εύρεση Στοιχείων Καταλόγου</button>` +
          `<button type="button" class="dl-btn" id="tool-enrich-reset" hidden style="padding:8px 11px;font-size:12px;">↺ Επανέλεγχος Καταλόγων</button>` +
          `<button type="button" class="dl-btn amber" id="tool-ai-kw-scan">🤖 AI Λέξεις-Κλειδιά &amp; Τάξη</button>` +
          `<button type="button" class="dl-btn" id="tool-ai-desc-scan" style="border-color:var(--accent);color:var(--accent-text);">✍️ AI Περιλήψεις από Τίτλο</button>` +
          `<button type="button" class="dl-btn" id="tool-desc-skip-reset" hidden style="padding:8px 11px;font-size:12px;">↺ Παραλειφθέντα</button>` +
          `<button type="button" class="dl-btn" id="tool-ai-grfix-scan" style="border-color:#059669;color:#059669;">🇬🇷 AI Ελληνικά &amp; Τόνοι</button>` +
          `<button type="button" class="dl-btn" id="tool-grfix-skip-reset" hidden style="padding:8px 11px;font-size:12px;">↺ Εξαιρέσεις Ελληνικών</button>` +
        `</div>` +
        `<div id="tool-enrich-slot" style="margin-top:10px;"></div>` +
      `</div>` +

      `<details class="dl-pack-panel" id="tool-inv-panel" style="margin-bottom:14px;">` +
        `<summary style="font-size:14px;font-weight:900;cursor:pointer;">📋 Απογραφή Ραφιού με Κάμερα (Έλεγχος Χαμένων Βιβλίων)</summary>` +
        `<p style="margin:8px 0 10px;font-size:12.5px;color:var(--text-muted);font-weight:600;">Περάστε την κάμερα μπροστά από τις ράχες των βιβλίων χωρίς να τα κατεβάσετε, για να δείτε ποια λείπουν από το ράφι.</p>` +
        `<div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:9px;">` +
          `<button type="button" class="dl-btn primary" id="inv-btn-scan" style="padding:8px 12px;font-size:12.5px;">📷 Συνεχής Σάρωση Ραφιού</button>` +
          `<select class="dl-sel" id="inv-shelf-sel" style="width:auto;flex:1 1 150px;">` +
            `<option value="ALL">📚 Όλα τα Ράφια</option>` +
            Object.entries(CAT_META).map(([k, v]) => `<option value="${k}"${STATE.invShelf === k ? " selected" : ""}>[${esc(v.prefix)}] ${esc(v.lbl)}</option>`).join("") +
          `</select>` +
          `<button type="button" class="dl-btn" id="inv-btn-reset" style="padding:8px 11px;font-size:12px;">🧹 Μηδενισμός</button>` +
        `</div>` +
        `<input type="search" class="dl-inp" id="inv-manual-q" placeholder="ή πληκτρολογήστε κωδικό (π.χ. Π-005) + Enter..." style="margin-bottom:9px;">` +
        `<div id="inv-cam-slot"></div>` +
        `<div id="inv-report-box"></div>` +
      `</details>` +

      `<div style="padding:14px;border-radius:16px;background:var(--surface-2);border:1px solid var(--brd);">` +
        `<div style="font-size:14px;font-weight:900;margin-bottom:8px;">💾 Αντίγραφο Ασφαλείας &amp; Επαναφορά Βάσης</div>` +
        `<div style="display:flex;flex-wrap:wrap;gap:8px;">` +
          `<button type="button" class="dl-btn" id="tool-exp-csv">📊 Λήψη Excel (.csv)</button>` +
          `<button type="button" class="dl-btn primary" id="tool-exp-json">📦 Λήψη Πλήρους JSON</button>` +
          `<label class="dl-btn amber" style="cursor:pointer;margin:0;">📥 Επαναφορά από JSON<input type="file" id="tool-imp-json" accept=".json,application/json" hidden></label>` +
        `</div>` +
      `</div>`;

   const buildPrintJobSpec = () => {
      const mode = document.getElementById("tool-prn-mode")?.value || "unprinted";
      const cols = parseInt(document.getElementById("tool-prn-cols")?.value || "3", 10) === 4 ? 4 : 3;
      const perPage = cols === 4 ? 60 : 36;
      const offset = Math.max(1, Math.min(perPage, parseInt(document.getElementById("tool-prn-offset")?.value || "1", 10) || 1));
      const perCopy = Boolean(document.getElementById("tool-prn-copies")?.checked);
      const byNewest = [...STATE.books].sort((a, b) => (b.added || 0) - (a.added || 0));

      let toPrint = STATE.books;
      if (mode === "unprinted") {
        toPrint = byNewest.filter(b => (b.prn || 0) < b.copies);
      } else if (mode === "today") {
        const cut = Date.now() - 86400000;
        toPrint = byNewest.filter(b => (b.added || 0) >= cut);
      } else if (mode === "last10") {
        toPrint = byNewest.slice(0, 10);
      } else if (mode === "last24") {
        toPrint = byNewest.slice(0, 24);
 } else if (mode === "custom") {
        const rawParts = (document.getElementById("tool-prn-q")?.value || "").split(/[,;\n]+/).map(s => s.trim()).filter(Boolean);
        let needIdx = false;
        const specs = rawParts.map(raw => {
          const np = norm(raw);
          if (np.endsWith("-")) return { kind: "pref", pref: np };
          if (/^[Α-Ωα-ωΆ-Ώά-ώA-Za-z]{1,4}\s*[-./_]?\s*\d{1,4}$/u.test(raw)) {
            return { kind: "code", ck: normCodeKey(formatShelfCodeInput(raw)) };
          }
          const tks = expandQueryTokens(raw);
          if (tks.length) needIdx = true;
          return { kind: "text", tks };
        });
        if (needIdx) ensureCatalogSearchIdx();
        toPrint = !specs.length ? [] : STATE.books.filter(b => specs.some(sp => {
          if (sp.kind === "pref") return norm(b.code).startsWith(sp.pref);
          if (sp.kind === "code") return Boolean(sp.ck && getBookCodeKey(b) === sp.ck);
          return sp.tks.length > 0 && matchesQueryTokens(sp.tks, b._s, () => getBookPhon(b));
        }));
      }

      const stickerItems = [];
      toPrint.forEach(b => {
        const totalC = perCopy ? Math.max(1, b.copies || 1) : 1;
        const startC = (mode === "unprinted" && perCopy && (b.prn || 0) > 0 && (b.prn || 0) < totalC) ? ((b.prn || 0) + 1) : 1;
        for (let ci = startC; ci <= totalC; ci++) {
          stickerItems.push({ b, copyBadge: totalC > 1 ? ` · #${ci}/${totalC}` : "" });
        }
      });
      const pagesEst = stickerItems.length ? Math.max(1, Math.ceil(((offset - 1) + stickerItems.length) / perPage)) : 0;
      return { mode, cols, perPage, offset, perCopy, toPrint, stickerItems, pagesEst };
    };

    const refreshPrintPreview = () => {
      const pBox = document.getElementById("tool-prn-preview");
      const pBtn = document.getElementById("tool-print-a4");
      const offInp = document.getElementById("tool-prn-offset");
      if (!pBox) return;
      const job = buildPrintJobSpec();
      if (offInp) offInp.max = String(job.perPage);
      if (!job.stickerItems.length) {
        pBox.innerHTML = `🔍 Δεν υπάρχουν ετικέτες προς εκτύπωση με τα τρέχοντα κριτήρια.`;
        if (pBtn) pBtn.textContent = "🖨️ Εκτύπωση Ετικετών Ράχης Α4";
        return;
      }
      const lblWord = job.stickerItems.length === 1 ? "ετικέτα" : "ετικέτες";
      const bkWord = job.toPrint.length === 1 ? "βιβλίο" : "βιβλία";
      const pgWord = job.pagesEst === 1 ? "σελίδα Α4" : "σελίδες Α4";
      pBox.innerHTML =
        `📊 Προεπισκόπηση: <strong>${job.stickerItems.length} ${lblWord}</strong> (${job.toPrint.length} ${bkWord})` +
        (job.offset > 1 ? ` · από θέση <strong>#${job.offset}</strong> (${job.offset - 1} κενά)` : "") +
        ` · <strong>~${job.pagesEst} ${pgWord}</strong> (${job.cols === 4 ? "4 στήλες · μικρές" : "3 στήλες · κανονικές"}).`;
      if (pBtn) pBtn.textContent = `🖨️ Εκτύπωση ${job.stickerItems.length} Ετικετών Α4 (${job.cols} στήλες)`;
    };

    document.getElementById("tool-prn-mode").addEventListener("change", e => {
      const qInp = document.getElementById("tool-prn-q");
      qInp.hidden = e.target.value !== "custom";
      if (!qInp.hidden) qInp.focus();
      refreshPrintPreview();
    });
    document.getElementById("tool-prn-cols")?.addEventListener("change", refreshPrintPreview);
    document.getElementById("tool-prn-copies")?.addEventListener("change", refreshPrintPreview);
    document.getElementById("tool-prn-offset")?.addEventListener("input", refreshPrintPreview);
   document.getElementById("tool-prn-q")?.addEventListener("input", refreshPrintPreview);
    refreshPrintPreview();

    const refreshBmkPreview = () => {
      const pEl = document.getElementById("tool-bmk-preview");
      const bEl = document.getElementById("tool-print-bmk");
      if (!pEl) return;
      const clsV = document.getElementById("tool-bmk-cls")?.value || "ALL";
      const qV = document.getElementById("tool-bmk-q")?.value || "";
      const offV = Math.max(1, Math.min(12, parseInt(document.getElementById("tool-bmk-offset")?.value || "1", 10) || 1));
      const list = collectBookmarkStudents(clsV, qV);
      if (!list.length) {
        pEl.textContent = "Δεν βρέθηκαν μαθητές σε αυτό το φίλτρο.";
        if (bEl) bEl.textContent = "🔖 Εκτύπωση QR Σελιδοδεικτών Α4";
        return;
      }
      const pgs = Math.max(1, Math.ceil(((offV - 1) + list.length) / 12));
      pEl.textContent = `📊 ${list.length} ${list.length === 1 ? "σελιδοδείκτης" : "σελιδοδείκτες"} · ~${pgs} ${pgs === 1 ? "σελίδα Α4" : "σελίδες Α4"} (12/Α4)`;
      if (bEl) bEl.textContent = `🔖 Εκτύπωση ${list.length} QR Σελιδοδεικτών Α4`;
    };
    document.getElementById("tool-bmk-cls")?.addEventListener("change", refreshBmkPreview);
    document.getElementById("tool-bmk-q")?.addEventListener("input", refreshBmkPreview);
    document.getElementById("tool-bmk-offset")?.addEventListener("input", refreshBmkPreview);
    document.getElementById("tool-print-bmk")?.addEventListener("click", (ev) => {
      const clsV = document.getElementById("tool-bmk-cls")?.value || "ALL";
      const qV = document.getElementById("tool-bmk-q")?.value || "";
      const offV = document.getElementById("tool-bmk-offset")?.value || "1";
      printStudentBookmarksA4(collectBookmarkStudents(clsV, qV), offV, ev.currentTarget);
    });
    refreshBmkPreview();

    document.getElementById("set-save").addEventListener("click", async () => {
      const holdsOn = document.getElementById("set-holds").checked;
      const goal = Math.max(0, parseInt(document.getElementById("set-goal").value, 10) || 0);
      const readTotal = Math.max(0, parseInt(document.getElementById("set-readtotal").value, 10) || 0);
      await bumpMetaTs({ holdsOn, goal, readTotal });
      renderGoalBar();
      showToast("✅ Οι ρυθμίσεις αποθηκεύτηκαν!");
    });

    document.getElementById("tool-audit-db").addEventListener("click", async (ev) => {
      const btn = ev.currentTarget;
      const stBox = document.getElementById("tool-maint-status");
      btn.disabled = true;
      stBox.innerHTML = `<div class="dl-lookup-status">⏳ Διασταύρωση καταλόγου, δανεισμών &amp; 48ωρων κρατήσεων...</div>`;
      try {
        await syncAdminPrivateNodes();
        const catSnap = await STATE.fbDb.ref("catalog").once("value");
        const catMap = catSnap.val() || {};
     const activeByBook = {};
        const returnedByBook = {};
        Object.values(STATE.loans || {}).forEach(l => {
          if (!l || !l.bookId) return;
          if (!l.retTs) (activeByBook[l.bookId] = activeByBook[l.bookId] || []).push(l);
          else returnedByBook[l.bookId] = (returnedByBook[l.bookId] || 0) + 1;
        });

        const catUpdates = {};
        let fixedBooks = 0;
        Object.entries(catMap).forEach(([bid, raw]) => {
          if (!raw || typeof raw !== "object") return;
          const copies = Math.max(1, parseInt(raw.copies, 10) || 1);
          const outLoans = activeByBook[bid] || [];
        const trueAvail = Math.max(0, copies - outLoans.length);
          const trueDue = trueAvail > 0 ? "" : (outLoans.filter(x => x.dueMs).sort((a, b) => a.dueMs - b.dueMs)[0]?.dueStr || "");
          const truePcls = trueAvail > 0 ? "" : (outLoans.filter(x => x.packId && x.cls).sort((a, b) => (a.dueMs || 0) - (b.dueMs || 0))[0]?.cls || "");
          const minRc = returnedByBook[bid] || 0;
          let changed = false;
          if (raw.avail !== trueAvail || String(raw.due || "") !== trueDue || String(raw.pcls || "") !== truePcls) {
            catUpdates[`${bid}/avail`] = trueAvail;
            catUpdates[`${bid}/due`] = trueDue;
            catUpdates[`${bid}/pcls`] = truePcls || null;
            raw.avail = trueAvail;
            raw.due = trueDue;
            if (truePcls) raw.pcls = truePcls; else delete raw.pcls;
            changed = true;
          }
          if ((raw.rc || 0) < minRc) {
            catUpdates[`${bid}/rc`] = minRc;
            raw.rc = minRc;
            changed = true;
          }
          if (changed) fixedBooks++;
        });

        let cleanedLocks = 0;
        const lockUpdates = {};
        const nowAudit = Date.now();
        Object.entries(STATE.holdLocks || {}).forEach(([bid, rawLock]) => {
          if (bid === "_done") {
            if (rawLock && typeof rawLock === "object") {
              const keptDone = {};
              let pruned = 0;
              Object.entries(rawLock).forEach(([hk, tsV]) => {
                if (nowAudit - (Number(tsV) || 0) <= 16 * 86400000) keptDone[hk] = tsV;
                else pruned++;
              });
              if (pruned > 0) {
                lockUpdates._done = Object.keys(keptDone).length ? keptDone : null;
                STATE.holdLocks._done = keptDone;
                cleanedLocks += pruned;
              }
            }
            return;
          }
          const bRaw = catMap[bid];
          if (!bRaw || (bRaw.avail || 0) <= 0 || !rawLock) {
            lockUpdates[bid] = null;
            delete STATE.holdLocks[bid];
            cleanedLocks++;
            return;
          }
          if (typeof rawLock === "number") {
            if (getHoldLockExp(rawLock) <= nowAudit) {
              lockUpdates[bid] = null;
              delete STATE.holdLocks[bid];
              cleanedLocks++;
            }
            return;
          }
          if (typeof rawLock === "object") {
            const validSub = {};
            let subRemoved = 0;
            Object.entries(rawLock).forEach(([hid, tsVal]) => {
              const hExists = STATE.holds[hid] && STATE.holds[hid].bookId === bid && !STATE.holds[hid].waitlist;
              if (hExists && getHoldLockExp(tsVal) > nowAudit) validSub[hid] = tsVal;
              else subRemoved++;
            });
            if (subRemoved > 0) {
              if (Object.keys(validSub).length) {
                lockUpdates[bid] = validSub;
                STATE.holdLocks[bid] = validSub;
              } else {
                lockUpdates[bid] = null;
                delete STATE.holdLocks[bid];
              }
              cleanedLocks += subRemoved;
            }
          }
        });

        if (fixedBooks > 0) await STATE.fbDb.ref("catalog").update(catUpdates);
        if (cleanedLocks > 0) await STATE.fbDb.ref("holdLocks").update(lockUpdates);
        if (fixedBooks > 0) {
          await bumpMetaTs();
          await loadCatalog(true);
        } else if (cleanedLocks > 0) {
          patchHoldLocksInDom();
        }
        stBox.innerHTML = `<div class="dl-lookup-status" style="background:#ecfdf5;color:#065f46;border-color:#10b981;">✅ Έλεγχος ολοκληρώθηκε: <strong>${fixedBooks ? `Διορθώθηκαν ${fixedBooks} βιβλία` : "100% ακριβής διαθεσιμότητα"}</strong>${cleanedLocks ? ` · Καθαρίστηκαν ${cleanedLocks} ληγμένα κλειδώματα` : ""}.</div>`;
      } catch (err) {
        stBox.innerHTML = `<div class="dl-lookup-status" style="background:#fef2f2;color:#991b1b;">⚠️ Σφάλμα κατά τον αυτο-έλεγχο βάσης.</div>`;
      } finally {
        btn.disabled = false;
      }
    });

    document.getElementById("tool-migrate-cdn").addEventListener("click", async (ev) => {
      const extBooks = STATE.books.filter(b => b.img && !isManagedCoverUrl(b.img));
      const stBox = document.getElementById("tool-maint-status");
      if (!extBooks.length) {
        stBox.innerHTML = `<div class="dl-lookup-status" style="background:#ecfdf5;color:#065f46;border-color:#10b981;">✨ Όλα τα εξώφυλλα βρίσκονται ήδη βελτιστοποιημένα στο CDN σας!</div>`;
        return;
      }
      const btn = ev.currentTarget;
      btn.disabled = true;
      let stopNow = false;
      let migrated = 0, failed = 0;

      for (let i = 0; i < extBooks.length; i++) {
        if (stopNow) break;
        const b = extBooks[i];
        stBox.innerHTML =
          `<div class="dl-lookup-status" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">` +
            `<span>🖼️ Μετατροπή σε WebP CDN: <strong>${i + 1} / ${extBooks.length}</strong> (${esc(b.t.slice(0, 26))})...</span>` +
            `<button type="button" class="dl-btn red" id="tool-mig-stop" style="padding:3px 9px;font-size:11.5px;">⏹️ Διακοπή</button>` +
          `</div>`;
        document.getElementById("tool-mig-stop")?.addEventListener("click", () => { stopNow = true; });

     const mir = await mirrorExternalCoverToCdn(b.img);
        if (mir.url && mir.url !== b.img && isManagedCoverUrl(mir.url)) {
          const patch = { img: mir.url, ...(mir.wide !== undefined ? { wide: mir.wide } : {}) };
          await STATE.fbDb.ref(`catalog/${b.id}`).update(patch);
          const curMapRaw = getRawCatalogMap()[b.id];
          if (curMapRaw) syncLocalCatalogItem(b.id, { ...curMapRaw, ...patch }, true);
          migrated++;
        } else {
          failed++;
        }
      }

      if (migrated > 0) {
        await bumpMetaTs();
        await loadCatalog(true);
      }
      const leftCnt = STATE.books.filter(b => b.img && !isManagedCoverUrl(b.img)).length;
      btn.disabled = false;
      btn.textContent = `🖼️ Μεταφορά Ξένων Εξωφύλλων σε CDN (${leftCnt})`;
    stBox.innerHTML = `<div class="dl-lookup-status" style="background:#ecfdf5;color:#065f46;border-color:#10b981;">🎉 Μεταφέρθηκαν <strong>${migrated}</strong> εξώφυλλα σε γρήγορο WebP στο GitHub CDN!${failed ? ` (${failed} δεν επέτρεψαν λήψη)` : ""}</div>`;
    });

    document.getElementById("tool-clean-orphans")?.addEventListener("click", async (ev) => {
      if (batchPhotoBusy || SEW_STATE.active || SEW_STATE.queue.length > 0) {
        showToast("⏳ Περιμένετε πρώτα να ολοκληρωθεί το ανέβασμα φωτογραφιών στο παρασκήνιο!", true);
        return;
      }
      const btn = ev.currentTarget;
      const stBox = document.getElementById("tool-maint-status");
      btn.disabled = true;
      stBox.innerHTML = `<div class="dl-lookup-status">⏳ Σάρωση αποθετηρίου εξωφύλλων GitHub CDN &amp; διασταύρωση με τη βάση Firebase...</div>`;

      try {
        const idToken = STATE.adminUser ? await STATE.adminUser.getIdToken() : "";
        const fd = new FormData();
        fd.append("target", "github_list_covers");
        fd.append("idToken", idToken);
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 18000);
        const [ghRes, catSnap] = await Promise.all([
          fetch(CLOUD_WORKER, { method: "POST", body: fd, signal: ctrl.signal }).finally(() => clearTimeout(timer)),
          STATE.fbDb.ref("catalog").once("value")
        ]);
        const ghJson = ghRes.ok ? await ghRes.json() : null;
        if (!ghJson?.ok || !Array.isArray(ghJson.files)) {
          throw new Error(ghJson?.error || "GH_LIST_FAIL");
        }
        const catMap = catSnap.val() || {};
        const ghFiles = ghJson.files;
        if (!Object.keys(catMap).length && ghFiles.length > 3) {
          stBox.innerHTML = `<div class="dl-hist-box is-warn" style="margin:0 0 10px;font-weight:800;">⚠️ Ο κατάλογος της βάσης φαίνεται κενός — η εκκαθάριση ακυρώθηκε αυτόματα για προστασία των εξωφύλλων σας.</div>`;
          return;
        }

        const usedPaths = new Set();
        const addUsed = (u) => {
          const m = String(u || "").match(/\/(covers\/c_[a-z0-9_]+\.webp)(?:$|[?#])/i);
          if (m) usedPaths.add(m[1].toLowerCase());
        };
        Object.values(catMap).forEach(raw => { if (raw?.img) addUsed(raw.img); });
        STATE.books.forEach(b => { if (b?.img) addUsed(b.img); });

        const nowCheck = Date.now();
        const GRACE_MS = 15 * 60000;
        const orphans = ghFiles.filter(f => {
          if (!f?.path || !/^covers\/c_[a-z0-9_]+\.webp$/i.test(f.path)) return false;
          if (usedPaths.has(f.path.toLowerCase())) return false;
          const tm = /^covers\/c_([a-z0-9]+)_/i.exec(f.path);
          if (tm) {
            const createdMs = parseInt(tm[1], 36);
            if (Number.isFinite(createdMs) && createdMs > 1700000000000 && (nowCheck - createdMs) < GRACE_MS) return false;
          }
          return true;
        });

        if (!orphans.length) {
          stBox.innerHTML = `<div class="dl-lookup-status" style="background:#ecfdf5;color:#065f46;border-color:#10b981;">✅ Το GitHub CDN είναι πεντακάθαρο! Βρέθηκαν <strong>${ghFiles.length}</strong> εξώφυλλα και ανήκουν όλα σε ενεργά βιβλία (0 ορφανά).</div>`;
          return;
        }

        const repo = ghJson.repo || "valantish-sys/daneistiki-covers";
        const branch = ghJson.branch || "main";
        const totalKb = Math.max(1, Math.round(orphans.reduce((n, x) => n + (Number(x.size) || 0), 0) / 1024));
        stBox.innerHTML =
          `<div class="dl-hist-box is-warn" style="margin:0 0 10px;">` +
            `<div style="font-weight:900;margin-bottom:6px;">🧹 Βρέθηκαν <strong>${orphans.length}</strong> ορφανά εξώφυλλα (~${totalKb} KB) από σύνολο ${ghFiles.length} αρχείων στο CDN που δεν ανήκουν σε κανένα βιβλίο.</div>` +
            `<details id="tool-orph-det" style="margin-bottom:8px;">` +
              `<summary style="cursor:pointer;font-size:12px;font-weight:800;">👁️ Προεπισκόπηση ορφανών εικόνων (${orphans.length > 30 ? `πρώτα 30 από ${orphans.length}` : orphans.length})</summary>` +
              `<div id="tool-orph-grid" class="dl-sew-fails" style="max-height:176px;overflow-y:auto;"></div>` +
            `</details>` +
            `<div style="display:flex;flex-wrap:wrap;gap:7px;">` +
              `<button type="button" class="dl-btn red" id="tool-orph-del" style="padding:6px 12px;font-size:12px;">🗑️ Οριστική Διαγραφή (${orphans.length})</button>` +
              `<button type="button" class="dl-btn" id="tool-orph-cancel" style="padding:6px 10px;font-size:12px;">✕ Ακύρωση</button>` +
            `</div>` +
          `</div>`;

        const detEl = stBox.querySelector("#tool-orph-det");
        let thumbsPainted = false;
        detEl?.addEventListener("toggle", () => {
          if (!detEl.open || thumbsPainted) return;
          thumbsPainted = true;
          const gEl = stBox.querySelector("#tool-orph-grid");
          if (gEl) {
            gEl.innerHTML = orphans.slice(0, 30).map(o =>
              `<a class="dl-sew-fail-card" href="https://cdn.jsdelivr.net/gh/${esc(repo)}@${esc(branch)}/${esc(o.path)}" target="_blank" rel="noopener" style="text-decoration:none;">` +
                `<img src="https://cdn.jsdelivr.net/gh/${esc(repo)}@${esc(branch)}/${esc(o.path)}" loading="lazy" decoding="async" alt="">` +
                `<span style="font-size:10.5px;font-weight:800;">${Math.max(1, Math.round((Number(o.size) || 0) / 1024))} KB</span>` +
              `</a>`
            ).join("");
          }
        });

        stBox.querySelector("#tool-orph-cancel")?.addEventListener("click", () => { stBox.textContent = ""; });
        stBox.querySelector("#tool-orph-del")?.addEventListener("click", async (dEv) => {
          if (!confirm(`Οριστική διαγραφή ${orphans.length} ορφανών αρχείων (.webp) από το GitHub CDN (~${totalKb} KB);`)) return;
          const dBtn = dEv.currentTarget;
          dBtn.disabled = true;
          dBtn.textContent = "⏳ Διαγραφή από GitHub...";
          try {
            const tok = STATE.adminUser ? await STATE.adminUser.getIdToken() : "";
            let deletedTotal = 0;
            for (let i = 0; i < orphans.length; i += 200) {
              const chunk = orphans.slice(i, i + 200).map(o => ({ path: o.path, sha: o.sha }));
              const cFd = new FormData();
              cFd.append("target", "github_clean_covers");
              cFd.append("idToken", tok);
              cFd.append("items", JSON.stringify(chunk));
              const cr = await fetch(CLOUD_WORKER, { method: "POST", body: cFd });
              const cj = cr.ok ? await cr.json() : null;
              deletedTotal += Number(cj?.deleted) || 0;
            }
            stBox.innerHTML = `<div class="dl-lookup-status" style="background:#ecfdf5;color:#065f46;border-color:#10b981;">🎉 Καθαρίστηκαν <strong>${deletedTotal}</strong> ορφανά εξώφυλλα (ελευθερώθηκαν ~${totalKb} KB στο GitHub CDN)!</div>`;
            showToast(`🧹 Διαγράφηκαν ${deletedTotal} ορφανά εξώφυλλα!`);
          } catch (err2) {
            stBox.innerHTML = `<div class="dl-lookup-status" style="background:#fef2f2;color:#991b1b;">⚠️ Σφάλμα κατά τη διαγραφή ορφανών εξωφύλλων.</div>`;
          }
        });
      } catch (err) {
        stBox.innerHTML = `<div class="dl-lookup-status" style="background:#fef2f2;color:#991b1b;">⚠️ Αδυναμία ελέγχου αποθετηρίου GitHub CDN.</div>`;
      } finally {
        btn.disabled = false;
      }
    });

   document.getElementById("tool-unify-names")?.addEventListener("click", () => {
      const slot = document.getElementById("tool-unify-slot");
      if (!slot) return;

      const orthWord = (s) => norm(s)
        .replace(/αι/g, "ε")
        .replace(/ει|οι|υι/g, "ι")
        .replace(/[ηυ]/g, "ι")
        .replace(/ω/g, "ο")
        .replace(/([α-ωa-z])\1+/g, "$1");

      const toTitleGr = (s) => String(s || "").toLowerCase().replace(/(?:^|[\s\-–.])\S/gu, c => c.toUpperCase());

      /* 1. Εντοπισμός παραλλαγών Εκδοτών */
      const pubCounts = new Map();
      STATE.books.forEach(b => {
        const p = (b.pub || "").trim();
        if (p) pubCounts.set(p, (pubCounts.get(p) || 0) + 1);
      });
      const pubKeyOf = (raw) => {
        let s = norm(raw).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
        s = s.replace(/^(?:εκδοσεισ|εκδοτικη|εκδοτικοσ\s+οικοσ|εκδ)\s+/u, "");
        s = s.replace(/\s+(?:εκδοσεισ|εκδοτικη|α\s*ε|ε\s*π\s*ε|ο\s*ε|ltd|inc)$/u, "").trim();
        if (s.length < 2) s = norm(raw).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
        const words = s.split(" ").filter(Boolean);
        if (!words.length) return "";
        const last = words[words.length - 1];
        if (last.length >= 5 && /[α-ω]/.test(last)) {
          const st = last.replace(/(?:ησ|ου|οσ|ασ|η|α)$/u, "");
          if (st.length >= 4) words[words.length - 1] = st;
        }
        return words.map(orthWord).join(" ");
      };

      const pubBuckets = new Map();
      pubCounts.forEach((cnt, raw) => {
        const k = pubKeyOf(raw);
        if (!k) return;
        if (!pubBuckets.has(k)) pubBuckets.set(k, []);
        pubBuckets.get(k).push({ raw, cnt });
      });

      /* 2. Εντοπισμός παραλλαγών Συγγραφέων (με υποστήριξη "Επώνυμο, Όνομα" & αρχικών "Ε. Τριβιζάς") */
      const nonCommaAuthorKeys = new Set();
      STATE.books.forEach(b => {
        if (!b.a || b.a.includes(",")) return;
        b.a.split(/\s*[;&·/]\s*/).forEach(part => {
          const ws = norm(part).match(/[\p{L}\p{N}]+/gu) || [];
          if (ws.length >= 2) nonCommaAuthorKeys.add(ws.map(orthWord).sort().join("|"));
        });
      });

      const splitAuthorSlots = (rawA) => {
        const s = String(rawA || "").trim();
        if (!s) return [];
        if (s.includes(",") && !/[;&·/]/.test(s)) {
          const cp = s.split(",").map(x => x.trim()).filter(Boolean);
          if (cp.length === 2) {
            const wL = norm(cp[0]).match(/[\p{L}\p{N}]+/gu) || [];
            const wR = norm(cp[1]).match(/[\p{L}\p{N}]+/gu) || [];
            const rightIsInit = /^[\p{L}]{1,3}\.(?:\s*[\p{L}]{1,3}\.)*$/u.test(cp[1]) || (wR.length === 1 && wR[0].length <= 2);
            const wholeKey = [...wL, ...wR].map(orthWord).sort().join("|");
            if (wL.length >= 1 && wL.length <= 2 && wR.length >= 1 && wR.length <= 3 && (rightIsInit || nonCommaAuthorKeys.has(wholeKey))) {
              return [s];
            }
          }
        }
        return s.split(/\s*[,;&·/]\s*/).map(x => x.trim()).filter(Boolean);
      };

      const parseAuthorTokens = (raw) => {
        const spaced = String(raw || "").replace(/\.(\p{L})/gu, ". $1");
        const out = [];
        const re = /([\p{L}\p{N}]+)(\.?)/gu;
        let m;
        while ((m = re.exec(spaced)) !== null) {
          const nw = norm(m[1]);
          if (!nw) continue;
          const isParticle = /^(?:ντε|ντα|ντι|ντ|λα|λε|de|da|di|la|le|el|al|von|van)$/u.test(nw);
          out.push({ w: nw, op: orthWord(nw), abbr: !isParticle && (Boolean(m[2]) || nw.length <= 2) });
        }
        return out;
      };

      const authorCounts = new Map();
      STATE.books.forEach(b => {
        splitAuthorSlots(b.a).forEach(slotStr => {
          authorCounts.set(slotStr, (authorCounts.get(slotStr) || 0) + 1);
        });
      });

      const fullAuGroups = new Map();
      const abbrAuGroups = new Map();
      authorCounts.forEach((cnt, raw) => {
        const tks = parseAuthorTokens(raw);
        if (!tks.length) return;
        if (!tks.some(t => t.abbr)) {
          const fk = tks.map(t => t.op).sort().join("|");
          if (!fullAuGroups.has(fk)) fullAuGroups.set(fk, { tks, variants: [] });
          fullAuGroups.get(fk).variants.push({ raw, cnt });
        } else {
          const ak = tks.map(t => (t.abbr ? t.w + "." : t.op)).sort().join("|");
          if (!abbrAuGroups.has(ak)) abbrAuGroups.set(ak, { tks, variants: [] });
          abbrAuGroups.get(ak).variants.push({ raw, cnt });
        }
      });

      const fullList = Array.from(fullAuGroups.values());
      const extraAbbrGroups = [];
      abbrAuGroups.forEach(ag => {
        if (ag.tks.length >= 2 && ag.tks.some(t => !t.abbr && t.w.length >= 4)) {
          const matches = fullList.filter(fg => {
            if (fg.tks.length !== ag.tks.length) return false;
            const used = new Uint8Array(fg.tks.length);
            let strong = 0;
            for (let i = 0; i < ag.tks.length; i++) {
              const ta = ag.tks[i];
              let hit = -1;
              for (let j = 0; j < fg.tks.length; j++) {
                if (!used[j] && !ta.abbr && ta.op === fg.tks[j].op) { hit = j; break; }
              }
              if (hit === -1) {
                for (let j = 0; j < fg.tks.length; j++) {
                  if (used[j]) continue;
                  const tf = fg.tks[j];
                  if (ta.op === tf.op || (ta.abbr && (tf.w.startsWith(ta.w) || tf.op.startsWith(ta.op)))) { hit = j; break; }
                }
              }
              if (hit === -1) return false;
              used[hit] = 1;
              if (!ta.abbr && ta.w.length >= 4) strong++;
            }
            return strong >= 1;
          });
          if (matches.length === 1) {
            matches[0].variants.push(...ag.variants);
            return;
          }
        }
        extraAbbrGroups.push(ag);
      });

      const uninvertAuthor = (s) => {
        if (!s.includes(",")) return s;
        const p = s.split(",").map(x => x.trim()).filter(Boolean);
        return p.length === 2 ? (p[1] + " " + p[0]).replace(/\s+/g, " ").trim() : s;
      };

      const groups = [];
      [...fullList, ...extraAbbrGroups].forEach(g => {
        const hasInverted = g.variants.length === 1 && g.variants[0].raw.includes(",");
        if (g.variants.length < 2 && !hasInverted) return;
        g.variants.sort((a, b) => b.cnt - a.cnt);
        let best = "", bestSc = -1e9;
        g.variants.forEach(v => {
          const cand = uninvertAuthor(v.raw);
          const tks = parseAuthorTokens(cand);
          const abbrCnt = tks.filter(t => t.abbr).length;
          const lastW = tks.length ? tks[tks.length - 1].w : "";
          const surLike = /(?:ιδησ|ακησ|πουλοσ|ογλου|ατοσ|ακη|ιδου|πουλου)$/u.test(lastW) ? 18 : 0;
          const sc = v.cnt * 12
            + (!isAllCapsGr(cand) ? 120 : 0)
            + (!v.raw.includes(",") ? 40 : 0)
            + (abbrCnt === 0 ? 90 : -25 * abbrCnt)
            + (/[άέήίόύώϊϋΐΰ]/.test(cand) ? 20 : 0)
            + surLike;
          if (sc > bestSc) { bestSc = sc; best = isAllCapsGr(cand) ? toTitleGr(cand) : cand; }
        });
        const totalCnt = g.variants.reduce((n, v) => n + v.cnt, 0);
        if (g.variants.length === 1 && g.variants[0].raw === best) return;
        groups.push({ kind: "author", variants: g.variants, suggested: best, totalCnt, checked: true });
      });

      pubBuckets.forEach(vars => {
        if (vars.length < 2) return;
        vars.sort((a, b) => b.cnt - a.cnt);
        let best = "", bestSc = -1e9;
        vars.forEach(v => {
          const noPref = !/^(?:εκδόσεις|εκδοσεις|εκδ\.?|εκδοτικός|εκδοτικος)\s+/iu.test(v.raw);
          const sc = v.cnt * 10
            + (!isAllCapsGr(v.raw) ? 100 : 0)
            + (noPref ? 35 : 0)
            + (/[άέήίόύώϊϋΐΰ]/.test(v.raw) ? 20 : 0);
          if (sc > bestSc) { bestSc = sc; best = isAllCapsGr(v.raw) ? toTitleGr(v.raw) : v.raw; }
        });
        const totalCnt = vars.reduce((n, v) => n + v.cnt, 0);
        groups.push({ kind: "pub", variants: vars, suggested: best, totalCnt, checked: true });
      });

      groups.sort((a, b) => (a.kind === b.kind ? (b.totalCnt - a.totalCnt) : (a.kind === "author" ? -1 : 1)));

      const applyGroupToMap = (g, targetVal, fbMulti) => {
        const cleanTarget = String(targetVal || "").trim();
        if (!cleanTarget) return 0;
        const varSet = new Set(g.variants.map(v => v.raw));
        let touched = 0;
        STATE.books.forEach(b => {
          if (g.kind === "pub") {
            const curP = (b.pub || "").trim();
            if (varSet.has(curP) && curP !== cleanTarget) {
              fbMulti[b.id + "/pub"] = cleanTarget;
              syncLocalCatalogPatch(b.id, { pub: cleanTarget });
              touched++;
            }
          } else if (b.a) {
            const slots = splitAuthorSlots(b.a);
            if (!slots.some(s => varSet.has(s))) return;
            const nextSlots = Array.from(new Set(slots.map(s => (varSet.has(s) ? cleanTarget : s))));
            const nextA = nextSlots.join(", ");
            if (nextA !== b.a) {
              fbMulti[b.id + "/a"] = nextA;
              syncLocalCatalogPatch(b.id, { a: nextA });
              touched++;
            }
          }
        });
        return touched;
      };

      const paintUnifyUi = () => {
        if (!groups.length) {
          slot.innerHTML = `<div class="dl-hist-box is-ok" style="margin:10px 0 0;font-weight:800;">✅ Όλα τα ονόματα Συγγραφέων &amp; Εκδοτών είναι ομοιόμορφα στον κατάλογο (0 διπλές παραλλαγές)!</div>`;
          return;
        }
        slot.innerHTML =
          `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-top:10px;padding:9px 11px;border-radius:12px;background:var(--accent-soft);border:1.5px solid var(--accent);">` +
            `<span style="font-size:12.5px;font-weight:900;">🧹 Βρέθηκαν ${groups.length} ομάδες παραλλαγών — πατήστε σε όποια μορφή προτιμάτε ή διορθώστε:</span>` +
            `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
              `<button type="button" class="dl-btn" id="uni-chk-all" style="padding:6px 10px;font-size:12px;">☑️ Όλα</button>` +
              `<button type="button" class="dl-btn green" id="uni-save-all" style="padding:6px 11px;font-size:12px;">💾 Ενοποίηση Επιλεγμένων</button>` +
              `<button type="button" class="dl-btn" id="uni-close" style="padding:6px 10px;font-size:12px;">✕</button>` +
            `</div>` +
          `</div>` +
          groups.map((g, idx) =>
            `<div class="dl-enrich-card" data-uni-idx="${idx}">` +
              `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">` +
                `<label style="display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:900;cursor:pointer;">` +
                  `<input type="checkbox" class="uni-chk" ${g.checked ? "checked" : ""} style="width:17px;height:17px;">` +
                  `<span class="dl-pill" style="padding:2px 8px;font-size:11px;">${g.kind === "author" ? "✍️ Συγγραφέας" : "🏢 Εκδόσεις"} · ${g.totalCnt} βιβλ.</span>` +
                `</label>` +
                `<button type="button" class="dl-btn green" data-uni-one="${idx}" style="padding:4px 10px;font-size:11.5px;">💾 Εφαρμογή</button>` +
              `</div>` +
              `<div style="display:flex;flex-wrap:wrap;gap:5px;">` +
                g.variants.map(v =>
                  `<button type="button" class="dl-stu-chip" data-uni-pick="${esc(uninvertAuthor(v.raw))}" title="Πάτημα για επιλογή αυτής της γραφής" style="font-size:11.5px;padding:3px 9px;">` +
                    `${esc(v.raw)} <strong>(${v.cnt})</strong>` +
                  `</button>`
                ).join("") +
              `</div>` +
              `<input type="text" class="dl-inp uni-val" value="${esc(g.suggested)}" style="padding:7px 10px;font-size:13px;font-weight:800;">` +
            `</div>`
          ).join("");

        slot.querySelector("#uni-close")?.addEventListener("click", () => { slot.textContent = ""; });
        slot.querySelector("#uni-chk-all")?.addEventListener("click", () => {
          const chks = Array.from(slot.querySelectorAll(".uni-chk"));
          const nextOn = chks.some(c => !c.checked);
          chks.forEach((c, i) => { c.checked = nextOn; if (groups[i]) groups[i].checked = nextOn; });
        });
        slot.querySelectorAll("[data-uni-pick]").forEach(chip => {
          chip.addEventListener("click", () => {
            const card = chip.closest("[data-uni-idx]");
            const inp = card?.querySelector(".uni-val");
            if (inp) {
              inp.value = chip.dataset.uniPick;
              const idx = Number(card.dataset.uniIdx);
              if (groups[idx]) groups[idx].suggested = inp.value;
            }
          });
        });
        slot.querySelectorAll("[data-uni-one]").forEach(btnOne => {
          btnOne.addEventListener("click", async () => {
            const idx = Number(btnOne.dataset.uniOne);
            const card = slot.querySelector('[data-uni-idx="' + idx + '"]');
            const g = groups[idx];
            const val = card?.querySelector(".uni-val")?.value.trim() || "";
            if (!g || !val) return;
            btnOne.disabled = true;
            const fbMulti = {};
            const touched = applyGroupToMap(g, val, fbMulti);
            if (touched > 0) {
              await STATE.fbDb.ref("catalog").update(fbMulti);
              recordBackupOp(touched);
              await bumpMetaTs();
            }
            groups.splice(idx, 1);
            showToast("✅ Ενοποιήθηκαν " + touched + " βιβλία σε «" + val + "»!");
            paintUnifyUi();
          });
        });
        slot.querySelector("#uni-save-all")?.addEventListener("click", async (ev) => {
          const bAll = ev.currentTarget;
          const fbMulti = {};
          const kept = [];
          let totalTouched = 0, appliedGroups = 0;
          groups.forEach((g, idx) => {
            const card = slot.querySelector('[data-uni-idx="' + idx + '"]');
            const val = card?.querySelector(".uni-val")?.value.trim() || g.suggested;
            const isOn = Boolean(card?.querySelector(".uni-chk")?.checked);
            g.suggested = val;
            g.checked = isOn;
            if (!isOn || !val) { kept.push(g); return; }
            totalTouched += applyGroupToMap(g, val, fbMulti);
            appliedGroups++;
          });
          if (!appliedGroups) {
            showToast("Τσεκάρετε πρώτα τις ομάδες που θέλετε να ενοποιήσετε!", true);
            return;
          }
          bAll.disabled = true;
          if (totalTouched > 0) {
            await STATE.fbDb.ref("catalog").update(fbMulti);
            recordBackupOp(totalTouched);
            await bumpMetaTs();
          }
          groups.length = 0;
          groups.push(...kept);
          showToast("🎉 Ενοποιήθηκαν " + appliedGroups + " ομάδες (" + totalTouched + " εγγραφές βιβλίων)!");
          paintUnifyUi();
        });
      };

      paintUnifyUi();
    });

    document.getElementById("tool-print-a4").addEventListener("click", async (ev) => {
      const { cols, offset, toPrint, stickerItems } = buildPrintJobSpec();
      if (!stickerItems.length) {
        showToast("🔍 Δεν βρέθηκαν βιβλία με αυτό το κριτήριο εκτύπωσης!", true);
        return;
      }

      const btn = ev.currentTarget;
      btn.disabled = true;
      btn.textContent = "⏳ Προετοιμασία QR Ετικετών...";
      const qrFn = await loadQrFn();
      let sheet = document.getElementById("dl-print-sheet");
      if (!sheet) {
        sheet = document.createElement("div");
        sheet.id = "dl-print-sheet";
        document.body.appendChild(sheet);
      }
      sheet.className = cols === 4 ? "is-compact-4" : "";

      const spacersHtml = Array.from({ length: offset - 1 }, () => `<div class="dl-spine-lbl is-spacer"></div>`).join("");
      sheet.innerHTML = spacersHtml + stickerItems.map(({ b, copyBadge }) => {
        const col = CAT_META[b.age]?.color || CAT_META[b.c]?.color || "#1e6cff";
        return `<div class="dl-spine-lbl">` +
          `<div class="dl-spine-band" style="background:${col};"></div>` +
          `<div style="min-width:0;flex:1;">` +
            `<div class="dl-spine-code">${esc(b.code || "ΒΙΒΛΙΟ")}</div>` +
            `<div class="dl-spine-ttl">${esc(b.t)}</div>` +
            `<div class="dl-spine-sub">12/Θ Δ.Σ. Περίστασης${esc(copyBadge)}</div>` +
          `</div>` +
          buildQrMarkup(qrFn, `DL:${b.id}`) +
        `</div>`;
      }).join("");

      const imgs = Array.from(sheet.querySelectorAll("img"));
      if (imgs.length) {
        await Promise.all(imgs.map(im => im.complete ? Promise.resolve() : new Promise(r => { im.onload = r; im.onerror = r; })));
      } else {
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      }
     btn.disabled = false;
      refreshPrintPreview();
      printAndAutoClean();

    const printedByBid = new Map();
      stickerItems.forEach(({ b }) => {
        printedByBid.set(b.id, (printedByBid.get(b.id) || 0) + 1);
      });
      const unprintedInJob = toPrint.filter(b => (b.prn || 0) < b.copies && (printedByBid.get(b.id) || 0) > 0);
      const cSlot = document.getElementById("tool-prn-confirm-slot");
      if (unprintedInJob.length > 0 && cSlot) {
        cSlot.innerHTML =
          `<div class="dl-prn-confirm">` +
            `<span>🖨️ Τυπώθηκαν σωστά οι ετικέτες για τα <strong>${unprintedInJob.length}</strong> νέα βιβλία;</span>` +
            `<div style="display:flex;gap:6px;">` +
              `<button type="button" class="dl-btn green" id="prn-cnf-yes" style="padding:5px 11px;font-size:12px;">✅ Ναι, σημείωσε ως τυπωμένα</button>` +
              `<button type="button" class="dl-btn" id="prn-cnf-no" style="padding:5px 10px;font-size:12px;">✕ Όχι ακόμα</button>` +
            `</div>` +
          `</div>`;
        cSlot.querySelector("#prn-cnf-no")?.addEventListener("click", () => { cSlot.textContent = ""; });
        cSlot.querySelector("#prn-cnf-yes")?.addEventListener("click", async (cEv) => {
          cEv.currentTarget.disabled = true;
          const prnUpdates = {};
          unprintedInJob.forEach(b => {
            const nextPrn = Math.min(b.copies, (b.prn || 0) + (printedByBid.get(b.id) || 1));
            prnUpdates[b.id + "/prn"] = nextPrn;
            syncLocalCatalogPatch(b.id, { prn: nextPrn });
          });
          await STATE.fbDb.ref("catalog").update(prnUpdates).catch(() => {});
          await bumpMetaTs().catch(() => {});
          cSlot.textContent = "";
          const unpCnt = STATE.books.filter(b => (b.prn || 0) < b.copies).length;
          const unpOpt = document.querySelector('#tool-prn-mode option[value="unprinted"]');
          if (unpOpt) unpOpt.textContent = `🆕 Μόνο όσα δεν τυπώθηκαν ακόμα (${unpCnt})`;
          refreshPrintPreview();
          showToast(`✅ Σημειώθηκαν ${unprintedInJob.length} βιβλία ως τυπωμένα!`);
        });
      }
    });

    document.getElementById("tool-exp-csv").addEventListener("click", () => {
      const header = "\uFEFFΚωδικός;Τίτλος;Συγγραφέας;Τάξη;Κατηγορία;Μορφή;Εκδόσεις;Σελίδες;Αντίτυπα;Διαθέσιμα;Αναγνώσεις;ISBN;Δωρεά;Κατάσταση;Σημείωση\n";
      const rows = STATE.books.map(b =>
        [
          b.code, b.t, b.a,
          CAT_META[b.age]?.lbl || "Όλες οι Τάξεις",
          CAT_META[b.c]?.lbl || b.c,
          b.fmt ? (FMT_META[b.fmt]?.lbl || b.fmt) : "",
          b.pub, b.pages || "", b.copies, b.avail, b.rc || 0,
          b.isbn, b.donor || "",
          b.st === "repair" ? "Σε επιδιόρθωση" : (b.st === "hidden" ? "Κρυφό" : "Ενεργό"),
          b.note || ""
        ].map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(";")
      ).join("\n");
      downloadFileBlob(header + rows, "daneistiki-vivliothiki.csv", "text/csv;charset=utf-8");
    });

    document.getElementById("tool-exp-json").addEventListener("click", (ev) => exportFullBackupJson(ev.currentTarget));

    document.getElementById("tool-imp-json").addEventListener("change", async (ev) => {
      const file = ev.target.files?.[0];
      ev.target.value = "";
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        let catObj = (parsed.catalog && typeof parsed.catalog === "object" && !Array.isArray(parsed.catalog)) ? parsed.catalog : null;
        if (!catObj && Array.isArray(parsed.books)) {
          catObj = {};
          parsed.books.forEach(b => {
            if (!b?.id) return;
  const { id, slug, _bslug, _s, _p, _sn, _snp, _sd, _sdp, _na, _ac, _ser, _sub, _sea, _ck, rawWideKnown, ...rest } = b;
            catObj[id] = rest;
          });
        }
        if (!catObj) {
          showToast("❌ Μη έγκυρο αρχείο Backup JSON.", true);
          return;
        }
        const booksCnt = Object.keys(catObj).length;
        const loansCnt = Object.keys(parsed.loans || {}).length;
        if (!confirm(`📥 Επαναφορά Βάσης:\nΘα αντικατασταθεί η βάση με ${booksCnt} βιβλία και ${loansCnt} εγγραφές δανεισμών από το αρχείο «${file.name}».\n\nΘέλετε σίγουρα να συνεχίσετε;`)) return;

        showToast("⏳ Επαναφορά δεδομένων στη Firebase...");
        const nextTs = Date.now();
        const nextMeta = { ...(parsed.meta || STATE.meta), ts: nextTs };
        const writes = [
          STATE.fbDb.ref("catalog").set(catObj),
          STATE.fbDb.ref("meta").set(nextMeta),
          STATE.fbDb.ref("loans").set(parsed.loans || {})
        ];
        if (parsed.covers && typeof parsed.covers === "object") writes.push(STATE.fbDb.ref("covers").set(parsed.covers));
        if (parsed.roster && typeof parsed.roster === "object") writes.push(STATE.fbDb.ref("roster").set(parsed.roster));
        if (parsed.holds && typeof parsed.holds === "object") writes.push(STATE.fbDb.ref("holds").set(parsed.holds));
        if (parsed.holdLocks && typeof parsed.holdLocks === "object") writes.push(STATE.fbDb.ref("holdLocks").set(parsed.holdLocks));

        await Promise.all(writes);
      markBackupDoneLocal();
        await syncAdminPrivateNodes();
        await loadCatalog(true);
        showToast(`✅ Επαναφέρθηκαν επιτυχώς ${booksCnt} βιβλία!`);
        renderAdminShell(document.getElementById("dl-admin-root"), "tools", "");
      } catch (err) {
       showToast("⚠️ Σφάλμα ανάγνωσης ή εγγραφής του JSON Backup.", true);
      }
    });

  const saveInvLocal = () => {
      try { localStorage.setItem(LS_KEYS.invData, JSON.stringify(Object.fromEntries(STATE.invScanned))); } catch (e) {}
    };
    let lastInvHitId = "", lastInvHitTs = 0;

    const paintInventoryReport = () => {
      const rBox = document.getElementById("inv-report-box");
      if (!rBox) return;
      const shelf = document.getElementById("inv-shelf-sel")?.value || "ALL";
      STATE.invShelf = shelf;
      const pref = shelf !== "ALL" ? norm(CAT_META[shelf]?.prefix || "") : "";
      const expected = STATE.books.filter(b => {
        if (!isBookLoanable(b)) return false;
        if (!pref) return true;
        return norm(b.code).startsWith(pref + "-") || b.age === shelf || b.c === shelf;
      });
      const missing = expected.filter(b => (STATE.invScanned.get(b.id) || 0) < b.avail);
      const foundOnShelfButOut = STATE.books.filter(b => (STATE.invScanned.get(b.id) || 0) > 0 && b.avail <= 0 && !b.st);
      const totalExpCopies = expected.reduce((n, b) => n + b.avail, 0);
      const scannedCopies = expected.reduce((n, b) => n + Math.min(b.avail, STATE.invScanned.get(b.id) || 0), 0);

      rBox.innerHTML =
        `<div class="dl-hist-box" style="margin:0 0 8px;font-weight:800;">✅ Καταμετρήθηκαν: <strong>${scannedCopies} / ${totalExpCopies}</strong> αναμενόμενα αντίτυπα · 🔴 Λείπουν: <strong>${missing.length}</strong> τίτλοι</div>` +
        (foundOnShelfButOut.length ? (
          `<div class="dl-hist-box is-warn" style="margin:0 0 8px;">` +
            `<div style="font-weight:900;margin-bottom:4px;">🟠 Βρέθηκαν στο ράφι ενώ φαίνονται δανεισμένα (${foundOnShelfButOut.length}):</div>` +
            foundOnShelfButOut.map(b => `<div style="font-weight:700;">• [${esc(b.code || "-")}] ${esc(b.t)}</div>`).join("") +
          `</div>`
        ) : "") +
        (STATE.invScanned.size > 0 && missing.length > 0 ? (
          `<div style="max-height:190px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;">` +
            missing.slice(0, 40).map(b => {
              const scCnt = STATE.invScanned.get(b.id) || 0;
              return `<div class="dl-qedit-row">` +
                `<span>${scCnt > 0 ? "🟡" : "🔴"} <strong>[${esc(b.code || "-")}]</strong> ${esc(b.t)}${b.avail > 1 ? ` <strong>(${scCnt}/${b.avail} αντίτ.)</strong>` : ""}</span>` +
                (b.avail > 1 ? `<button type="button" class="dl-btn" data-inv-plus="${b.id}" style="padding:2px 8px;font-size:11px;">+1</button>` : "") +
              `</div>`;
            }).join("") +
            (missing.length > 40 ? `<div style="font-size:11.5px;color:var(--text-muted);font-weight:700;">+${missing.length - 40} ακόμα...</div>` : "") +
          `</div>`
        ) : "");
      rBox.querySelectorAll("[data-inv-plus]").forEach(btn => {
        btn.addEventListener("click", () => {
          const bk = STATE.books.find(x => x.id === btn.dataset.invPlus);
          if (bk) markInventoryBook(bk, null, true);
        });
      });
    };

    const markInventoryBook = (hit, setLive = null, forceInc = false) => {
      if (!hit) {
        playScanBeep(true);
        setLive?.("⚠️ Άγνωστος κωδικός βιβλίου.", "is-warn");
        return;
      }
      const now = Date.now();
      const prev = STATE.invScanned.get(hit.id) || 0;
      const maxC = Math.max(1, hit.copies || 1);
      if (!forceInc && prev > 0 && hit.id === lastInvHitId && (now - lastInvHitTs < 3500)) return;
      lastInvHitId = hit.id;
      lastInvHitTs = now;
      const next = Math.min(maxC, prev + 1);
      STATE.invScanned.set(hit.id, next);
      saveInvLocal();
      playScanBeep(false);
      const copyTxt = maxC > 1 ? ` (${next}/${Math.max(1, hit.avail)} αντίτ.)` : "";
      setLive?.(`✅ <strong>Καταμετρήθηκε:</strong> [${esc(hit.code)}] ${esc(hit.t)}${copyTxt}${hit.avail <= 0 ? " · 🟠 Φαίνεται δανεισμένο!" : ""}`, hit.avail <= 0 ? "is-warn" : "is-ok");
      paintInventoryReport();
    };

    paintInventoryReport();
    document.getElementById("inv-shelf-sel")?.addEventListener("change", paintInventoryReport);
    document.getElementById("inv-btn-reset")?.addEventListener("click", () => {
      if (STATE.invScanned.size && !confirm("Μηδενισμός της αποθηκευμένης απογραφής;")) return;
      STATE.invScanned.clear();
      saveInvLocal();
      paintInventoryReport();
    });
    document.getElementById("inv-manual-q")?.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      const qk = normCodeKey(e.target.value);
      if (!qk) return;
      const hit = STATE.books.find(b => normCodeKey(b.code) === qk) || resolveLocalSpineScan(e.target.value);
      markInventoryBook(hit);
      if (hit) e.target.value = "";
    });
  document.getElementById("inv-btn-scan")?.addEventListener("click", () => {
      toggleSmartScanner(document.getElementById("inv-cam-slot"), (val, setLive) => {
        markInventoryBook(resolveLocalSpineScan(val), setLive);
      }, { continuous: true, formats: ["qr_code", "ean_13"] });
    });

   const validBookIdSet = new Set(STATE.books.map(b => b.id));
    const enrichTriedIds = new Set(Array.from(readSet(LS_KEYS.enrTried)).filter(id => validBookIdSet.has(id)));
    const saveEnrichTried = () => writeSet(LS_KEYS.enrTried, enrichTriedIds);

    const isbn12Key = (raw) => {
      const d = String(raw || "").replace(/[^0-9Xx]/g, "").toUpperCase();
      if (d.length === 13) return d.slice(0, 12);
      if (d.length === 10) return "978" + d.slice(0, 9);
      return "";
    };
    const isSafeEnrichMatch = (bk, cand) => {
      if (!cand?.t) return false;
      const bKey = isbn12Key(bk.isbn), cKey = isbn12Key(cand.isbn);
      if (bKey && cKey && bKey === cKey) return true;
      const cleanT = (s) => norm(s).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
      const n1 = cleanT(bk.t), n2 = cleanT(cand.t);
      if (!n1 || !n2) return false;
      const gRe = /(?:^|\s)(\d+|α|β|γ|δ|ε|στ)(?=\s|$)/g;
      const g1 = (n1.match(gRe) || []).map(x => x.trim()).join(",");
      const g2 = (n2.match(gRe) || []).map(x => x.trim()).join(",");
      if (g1 && g2 && g1 !== g2) return false;
      const w1 = n1.split(" ").filter(w => w.length >= 3);
      const w2 = n2.split(" ").filter(w => w.length >= 3);
      if (!w1.length || !w2.length) return n1 === n2;
      const [shorter, longerSet] = w1.length <= w2.length ? [w1, new Set(w2)] : [w2, new Set(w1)];
      const hits = shorter.filter(w => longerSet.has(w)).length;
      if (shorter.length === 1) {
        if (hits !== 1 || w1.length !== w2.length) return false;
        if (bk.a && cand.a) {
          const a1 = cleanT(bk.a).split(" ").filter(w => w.length >= 4);
          const a2 = new Set(cleanT(cand.a).split(" ").filter(w => w.length >= 4));
          return a1.some(w => a2.has(w));
        }
        return !bk.a && shorter[0].length >= 5;
      }
      return n1 === n2 || (hits / shorter.length) >= 0.75;
    };

   const samePubHint = (p1, p2) => {
      if (!p1 || !p2) return false;
      const t1 = norm(p1).replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(w => w.length >= 4 && w !== "εκδοσεισ");
      const t2 = norm(p2);
      return t1.length > 0 && t1.some(w => t2.includes(w));
    };

    const grFixSkipSet = readSet(LS_KEYS.grFixSkip);
    const saveGrFixSkip = () => writeSet(LS_KEYS.grFixSkip, grFixSkipSet);

  const GRF_FOREIGN_RE = /[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F\u0400-\u04FF]/;
    const GRF_FOREIGN_G_RE = /[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u024F\u0400-\u04FF]/g;
    const GRF_GREEK_G_RE = /[Α-Ωα-ωΆΈΉΊΌΎΏάέήίόύώϊϋΐΰ]/g;
    const GRF_GREEK_WORDS_RE = /[Α-Ωα-ωΆΈΉΊΌΎΏάέήίόύώϊϋΐΰ]+/g;
    const GRF_MIXED_WORD_RE = /[Α-Ωα-ωΆΈΉΊΌΎΏάέήίόύώϊϋΐΰ][A-Za-z\u0400-\u04FF]|[A-Za-z\u0400-\u04FF][Α-Ωα-ωΆΈΉΊΌΎΏάέήίόύώϊϋΐΰ]/;
    const GRF_ACCENT_RE = /[άέήίόύώΐΰΆΈΉΊΌΎΏ]/;
    const GRF_SYLL_RE = /ού|αί|εί|οί|υί|αύ|εύ|ηύ|(?:αι|ει|οι|υι|ι|υ)[αεηοω]|αι|ει|οι|υι|ου|αυ|ευ|ηυ|[αεηιουω]/gi;
    const GRF_PARTICLE_RE = /^(?:(?:ντε|ντα|ντι|ντελ|λα|λε|φον|βαν|μακ|de|da|di|del|della|du|la|le|von|van|mc|mac|st\.?|saint)\s+)+/i;

    const isMostlyCapsGr = (s) => {
      const gr = String(s || "").match(GRF_GREEK_G_RE);
      if (!gr || gr.length < 4) return false;
      let up = 0;
      for (let i = 0; i < gr.length; i++) {
        const c = gr[i];
        if (c === c.toUpperCase() && c !== c.toLowerCase()) up++;
      }
      return (up / gr.length) >= 0.85;
    };

    const isTonelessGr = (s, minWordLen = 4) => {
      if (!hasGreekChars(s) || GRF_ACCENT_RE.test(s)) return false;
      const words = String(s || "").match(GRF_GREEK_WORDS_RE);
      if (!words) return false;
      for (let i = 0; i < words.length; i++) {
        const w = words[i];
        if (w.length < minWordLen) continue;
        const syl = w.match(GRF_SYLL_RE);
        if (syl && syl.length >= 2) return true;
      }
      return false;
    };

    const splitGrFixAuthorSlots = (rawA) => {
      const s = String(rawA || "").trim();
      if (!s) return [];
      if (s.includes(",") && !/[;&·/]/.test(s)) {
        const cp = s.split(",").map(x => x.trim()).filter(Boolean);
        if (cp.length === 2) {
          const wL = cp[0].split(/\s+/).filter(Boolean);
          const wR = cp[1].split(/\s+/).filter(Boolean);
          if ((wL.length === 1 || GRF_PARTICLE_RE.test(cp[0])) && wR.length >= 1 && wR.length <= 2) {
            return [s];
          }
        }
      }
      return s.split(/\s*[,;&·/]\s*/).map(x => x.trim()).filter(Boolean);
    };

    const needsNameGrFix = (s) => {
      const clean = String(s || "").trim();
      if (clean.length < 2) return "";
      if (GRF_FOREIGN_RE.test(clean)) return "foreign";
      if (isMostlyCapsGr(clean)) return "caps";
      if (isTonelessGr(clean, 4)) return "toneless";
      return "";
    };

    const needsTitleGrFix = (s) => {
      const clean = String(s || "").trim();
      if (clean.length < 2) return "";
      if ((!hasGreekChars(clean) && GRF_FOREIGN_RE.test(clean)) || GRF_MIXED_WORD_RE.test(clean)) return "foreign";
      if (isMostlyCapsGr(clean)) return "caps";
      if (isTonelessGr(clean, 4)) return "toneless";
      return "";
    };

    const needsDescGrFix = (s) => {
      const clean = String(s || "").trim();
      if (clean.length < 12 || isPollutedDesc(clean)) return "";
    const grCnt = (clean.match(GRF_GREEK_G_RE) || []).length;
      const forCnt = (clean.match(GRF_FOREIGN_G_RE) || []).length;
      if ((grCnt === 0 && forCnt >= 6) || (forCnt > grCnt && forCnt >= 15)) return "foreign";
      if (isMostlyCapsGr(clean)) return "caps";
      if (isTonelessGr(clean, 5)) return "toneless";
      return "";
    };

    const collectPendingGrFixTasks = () => {
      const pubMap = new Map();
      const auMap = new Map();
      const titleTasks = [];
      const descTasks = [];
      const seenSkippedKeys = new Set();

      for (let i = 0; i < STATE.books.length; i++) {
        const b = STATE.books[i];

        if (b.pub) {
          const pRaw = b.pub.trim();
          const pReason = needsNameGrFix(pRaw);
          if (pReason) {
            const pNorm = norm(pRaw);
            const sk = "p:" + pNorm;
            if (grFixSkipSet.has(sk)) {
              seenSkippedKeys.add(sk);
            } else {
              let g = pubMap.get(sk);
              if (!g) {
                g = { id: sk, skipKey: sk, kind: "pub", reason: pReason, raw: pRaw, normKey: pNorm, books: [] };
                pubMap.set(sk, g);
              }
              g.books.push(b);
            }
          }
        }

        if (b.a) {
          const slots = splitGrFixAuthorSlots(b.a);
          for (let s = 0; s < slots.length; s++) {
            const aRaw = slots[s];
            const aReason = needsNameGrFix(aRaw);
            if (!aReason) continue;
            const aNorm = norm(aRaw);
            const sk = "a:" + aNorm;
            if (grFixSkipSet.has(sk)) {
              seenSkippedKeys.add(sk);
            } else {
              let g = auMap.get(sk);
              if (!g) {
                g = { id: sk, skipKey: sk, kind: "author", reason: aReason, raw: aRaw, normKey: aNorm, books: [] };
                auMap.set(sk, g);
              }
              if (!g.books.includes(b)) g.books.push(b);
            }
          }
        }

        const tReason = needsTitleGrFix(b.t);
        if (tReason) {
          const sk = "t:" + b.id;
          if (grFixSkipSet.has(sk)) seenSkippedKeys.add(sk);
          else titleTasks.push({ id: sk, skipKey: sk, kind: "title", reason: tReason, raw: b.t, bookId: b.id, books: [b] });
        }

        const dReason = needsDescGrFix(b.desc);
        if (dReason) {
          const sk = "d:" + b.id;
          if (grFixSkipSet.has(sk)) seenSkippedKeys.add(sk);
          else descTasks.push({ id: sk, skipKey: sk, kind: "desc", reason: dReason, raw: b.desc, bookId: b.id, books: [b] });
        }
      }

      const pubTasks = Array.from(pubMap.values()).sort((a, b) => b.books.length - a.books.length);
      const auTasks = Array.from(auMap.values()).sort((a, b) => b.books.length - a.books.length);
      return {
        tasks: [...pubTasks, ...auTasks, ...titleTasks, ...descTasks],
        skippedCnt: seenSkippedKeys.size
      };
    };

    const refreshEnrichBtnLbl = () => {
      const bMeta = document.getElementById("tool-enrich-scan");
      const bReset = document.getElementById("tool-enrich-reset");
      const bKw = document.getElementById("tool-ai-kw-scan");
      const bDesc = document.getElementById("tool-ai-desc-scan");
      const bDescReset = document.getElementById("tool-desc-skip-reset");
      const bGrFix = document.getElementById("tool-ai-grfix-scan");
      const bGrReset = document.getElementById("tool-grfix-skip-reset");
      const kwBanner = document.getElementById("tool-kw-done-banner");

      const missMeta = STATE.books.filter(b => !b.img || needsBookDesc(b) || !b.pages || !b.pub || !b.a);
      const untriedMeta = missMeta.filter(b => !enrichTriedIds.has(b.id));
      if (bMeta) {
        if (!missMeta.length) {
          bMeta.disabled = true;
          bMeta.className = "dl-btn green";
          bMeta.textContent = "✅ Στοιχεία Καταλόγου: Πλήρη σε όλα!";
          if (bReset) bReset.hidden = true;
        } else if (!untriedMeta.length) {
          bMeta.disabled = true;
          bMeta.className = "dl-btn";
          bMeta.textContent = `✅ Ελέγχθηκαν όλα στους καταλόγους (0 νέα)`;
          if (bReset) { bReset.hidden = false; bReset.textContent = `↺ Επανέλεγχος (${missMeta.length})`; }
        } else {
          bMeta.disabled = false;
          bMeta.className = "dl-btn primary";
          bMeta.textContent = `🔎 Εύρεση Στοιχείων Καταλόγου (${untriedMeta.length} προς έλεγχο)`;
          if (bReset) bReset.hidden = enrichTriedIds.size === 0;
        }
      }

      const missKwCnt = STATE.books.filter(b => !b.kw).length;
      if (bKw) {
        if (STATE.books.length > 0 && missKwCnt === 0) {
          bKw.disabled = true;
          bKw.className = "dl-btn green";
          bKw.textContent = `✅ AI Λέξεις-Κλειδιά: Έχουν όλα (${STATE.books.length}/${STATE.books.length})`;
          if (kwBanner) {
            kwBanner.innerHTML = `<div class="dl-hist-box is-ok" style="margin:0 0 10px;font-weight:800;">🎉 <strong>Όλα τα βιβλία (${STATE.books.length}) διαθέτουν ήδη AI θεματικές λέξεις-κλειδιά αναζήτησης!</strong></div>`;
          }
        } else {
          bKw.disabled = STATE.books.length === 0;
          bKw.className = "dl-btn amber";
          bKw.textContent = `🤖 AI Λέξεις-Κλειδιά & Τάξη (${missKwCnt} εκκρεμή)`;
          if (kwBanner) kwBanner.textContent = "";
        }
      }

      const allNeedDesc = STATE.books.filter(needsBookDesc);
      const activeNeedDesc = allNeedDesc.filter(b => !aiDescSkippedIds.has(b.id));
      const skippedStillNeed = allNeedDesc.length - activeNeedDesc.length;
      if (bDesc) {
        if (STATE.books.length > 0 && allNeedDesc.length === 0) {
          bDesc.disabled = true;
          bDesc.className = "dl-btn green";
          bDesc.style.cssText = "";
          bDesc.textContent = `✅ Περιλήψεις: Πλήρεις σε όλα (${STATE.books.length}/${STATE.books.length})`;
          if (bDescReset) bDescReset.hidden = true;
        } else if (!activeNeedDesc.length) {
          bDesc.disabled = true;
          bDesc.className = "dl-btn";
          bDesc.textContent = `✍️ AI Περιλήψεις (0 ενεργά · ${skippedStillNeed} σε παράλειψη)`;
          if (bDescReset) { bDescReset.hidden = false; bDescReset.textContent = `↺ Επαναφορά (${skippedStillNeed})`; }
        } else {
          bDesc.disabled = STATE.books.length === 0;
          bDesc.className = "dl-btn";
          bDesc.style.cssText = "border-color:var(--accent);color:var(--accent-text);";
          const polCnt = activeNeedDesc.filter(b => isPollutedDesc(b.desc)).length;
          bDesc.textContent = `✍️ AI Περιλήψεις από Τίτλο (${activeNeedDesc.length}${polCnt ? ` · 🧹${polCnt}` : ""})`;
          if (bDescReset) {
            bDescReset.hidden = skippedStillNeed === 0;
            if (skippedStillNeed > 0) bDescReset.textContent = `↺ Παραλειφθέντα (${skippedStillNeed})`;
          }
        }
      }

      if (bGrFix) {
        const { tasks: grTasks, skippedCnt: grSkipped } = collectPendingGrFixTasks();
        if (STATE.books.length > 0 && grTasks.length === 0) {
          bGrFix.disabled = true;
          bGrFix.className = "dl-btn green";
          bGrFix.style.cssText = "";
          bGrFix.textContent = "✅ Ελληνικά & Τόνοι: Πλήρη σε όλα!";
          if (bGrReset) {
            bGrReset.hidden = grSkipped === 0;
            if (grSkipped > 0) bGrReset.textContent = `↺ Εξαιρέσεις (${grSkipped})`;
          }
        } else {
          bGrFix.disabled = STATE.books.length === 0;
          bGrFix.className = "dl-btn";
          bGrFix.style.cssText = "border-color:#059669;color:#059669;";
          bGrFix.textContent = `🇬🇷 AI Ελληνικά & Τόνοι (${grTasks.length})`;
          if (bGrReset) {
            bGrReset.hidden = grSkipped === 0;
            if (grSkipped > 0) bGrReset.textContent = `↺ Εξαιρέσεις (${grSkipped})`;
          }
        }
      }
    };
    refreshEnrichBtnLbl();

    document.getElementById("tool-enrich-reset")?.addEventListener("click", () => {
      enrichTriedIds.clear();
      saveEnrichTried();
      refreshEnrichBtnLbl();
      showToast("↺ Η λίστα ελέγχου καταλόγων μηδενίστηκε.");
    });
    document.getElementById("tool-desc-skip-reset")?.addEventListener("click", () => {
      aiDescSkippedIds.clear();
      refreshEnrichBtnLbl();
      showToast("↺ Τα παραλειφθέντα βιβλία χωρίς περίληψη επανήλθαν.");
    });
    document.getElementById("tool-grfix-skip-reset")?.addEventListener("click", () => {
      grFixSkipSet.clear();
      saveGrFixSkip();
      refreshEnrichBtnLbl();
      showToast("↺ Οι εξαιρέσεις εξελληνισμού επανήλθαν για έλεγχο.");
    });

    const renderEnrichProposalsUi = (proposals, doneMsg) => {
      const slot = document.getElementById("tool-enrich-slot");
      if (!slot) return;
      const paintProposals = () => {
        if (!proposals.length) {
          slot.innerHTML = `<div class="dl-hist-box is-ok" style="margin:0;font-weight:800;">${doneMsg}</div>`;
          refreshEnrichBtnLbl();
          return;
        }
        const hasUnchecked = proposals.some(p => p.autoCheck === false);
        slot.innerHTML =
          `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:9px 11px;border-radius:12px;background:var(--accent-soft);border:1.5px solid var(--accent);">` +
            `<span style="font-size:12.5px;font-weight:900;">✨ Προτάσεις για ${proposals.length} βιβλία — Ελέγξτε ή διορθώστε πριν την αποθήκευση:</span>` +
            `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
              (hasUnchecked ? `<button type="button" class="dl-btn" id="enr-chk-all" style="padding:6px 10px;font-size:12px;">☑️ Επιλογή όλων</button>` : "") +
              `<button type="button" class="dl-btn green" id="enr-save-all" style="padding:6px 11px;font-size:12px;">💾 Αποθήκευση Επιλεγμένων</button>` +
              `<button type="button" class="dl-btn" id="enr-clear" style="padding:6px 10px;font-size:12px;">✕</button>` +
            `</div>` +
          `</div>` +
          proposals.map((p, idx) =>
            `<div class="dl-enrich-card" data-enr-idx="${idx}"${p.warnBrd ? ` style="border-color:#f59e0b;"` : ""}>` +
              `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">` +
                `<label style="display:flex;align-items:center;gap:7px;font-size:13px;font-weight:900;cursor:pointer;min-width:0;">` +
                  `<input type="checkbox" class="enr-chk" ${p.autoCheck === false ? "" : "checked"} style="width:17px;height:17px;">` +
                  `<span>[${esc(p.bk.code || "-")}] ${esc(p.bk.t)}${p.bk.a ? ` <span style="font-weight:700;color:var(--text-muted);">— ${esc(p.bk.a)}</span>` : ""}</span>` +
                `</label>` +
                `<div style="display:flex;align-items:center;gap:6px;">` +
                  `<span class="dl-pill${p.pillCls || ""}" style="font-size:10.5px;padding:2px 7px;">${esc(p.src)}</span>` +
                  `<button type="button" class="dl-btn green" data-enr-one="${idx}" style="padding:4px 9px;font-size:11.5px;">💾 Εφαρμογή</button>` +
                  (p.canSkip ? `<button type="button" class="dl-btn" data-enr-skip="${idx}" title="Παράλειψη αυτού του βιβλίου (να μείνει χωρίς AI περίληψη)" style="padding:4px 8px;font-size:11.5px;">⏭️</button>` : "") +
                `</div>` +
              `</div>` +
              (p.oldPolluted ? `<div style="font-size:11px;color:#b45309;font-weight:700;">🧹 Είχε χαλασμένο κείμενο e-shop: «${esc(p.oldPolluted.slice(0, 110))}${p.oldPolluted.length > 110 ? "…" : ""}»</div>` : "") +
              ((p.newA || p.newPub || p.newPages || p.newIsbn || p.newKw || p.askAge) ? (
                `<div class="dl-form-row" style="margin-bottom:0;">` +
                  (p.newA ? `<input type="text" class="dl-inp enr-a" value="${esc(p.newA)}" placeholder="✍️ Συγγραφέας" title="Νέος Συγγραφέας" style="padding:6px 9px;font-size:12.5px;">` : "") +
                  (p.newPub ? `<input type="text" class="dl-inp enr-pub" value="${esc(p.newPub)}" placeholder="🏢 Εκδόσεις" title="Νέες Εκδόσεις" style="padding:6px 9px;font-size:12.5px;">` : "") +
                  (p.newPages ? `<input type="number" class="dl-inp enr-pages" value="${p.newPages}" placeholder="📄 Σελίδες" title="Νέες Σελίδες" style="padding:6px 9px;font-size:12.5px;">` : "") +
                  (p.newIsbn ? `<input type="text" class="dl-inp enr-isbn" value="${esc(p.newIsbn)}" placeholder="🔢 ISBN" title="Νέο ISBN" style="padding:6px 9px;font-size:12.5px;">` : "") +
                  (p.newKw ? `<input type="text" class="dl-inp enr-kw" value="${esc(p.newKw)}" placeholder="🔑 Θεματικές λέξεις αναζήτησης" title="Αόρατες Θεματικές Λέξεις" style="padding:6px 9px;font-size:12.5px;grid-column:1 / -1;">` : "") +
                  (p.askAge ? (
                    `<select class="dl-sel enr-age" title="Προτεινόμενη Τάξη" style="padding:6px 9px;font-size:12.5px;">` +
                      `<option value="all"${!p.newAge || p.newAge === "all" ? " selected" : ""}>🎒 Όλες οι Τάξεις (Καμία αλλαγή)</option>` +
                      `<option value="ab"${p.newAge === "ab" ? " selected" : ""}>🟡 Α'–Β' Τάξη</option>` +
                      `<option value="gd"${p.newAge === "gd" ? " selected" : ""}>🟢 Γ'–Δ' Τάξη</option>` +
                      `<option value="est"${p.newAge === "est" ? " selected" : ""}>🔵 Ε'–Στ' Τάξη</option>` +
                    `</select>`
                  ) : "") +
                `</div>`
              ) : "") +
             (p.newImg ? (
                `<label style="display:inline-flex;align-items:center;gap:9px;padding:6px 10px;border-radius:10px;background:var(--surface-2);border:1px solid var(--brd);cursor:pointer;align-self:flex-start;">` +
              `<input type="checkbox" class="enr-img-chk" data-img-url="${esc(p.newImg)}" checked style="width:16px;height:16px;">` +
                  `<img src="${esc(toPreviewImgSrc(p.newImg))}"${toPreviewImgSrc(p.newImg).startsWith(CLOUD_WORKER) ? ' crossorigin="anonymous"' : ""} loading="lazy" decoding="async" alt="" style="width:36px;height:50px;object-fit:contain;border-radius:5px;background:#fff;border:1px solid var(--brd);">` +
                  `<span style="font-size:12px;font-weight:800;">🖼️ Προσθήκη Εξωφύλλου (WebP στο CDN)</span>` +
                `</label>`
              ) : "") +
              (p.newDesc ? `<textarea class="dl-ta enr-desc" style="min-height:58px;padding:7px 9px;font-size:12.5px;" title="Νέα Περίληψη">${esc(p.newDesc)}</textarea>` : "") +
            `</div>`
          ).join("");

        const readCardPatch = (cardEl) => {
          const patch = {};
          const aVal = cardEl.querySelector(".enr-a")?.value.trim();
          const pubVal = cardEl.querySelector(".enr-pub")?.value.trim();
          const pgVal = parseInt(cardEl.querySelector(".enr-pages")?.value || "0", 10) || 0;
          const isVal = cardEl.querySelector(".enr-isbn")?.value.trim();
          const dVal = cardEl.querySelector(".enr-desc")?.value.trim();
          const kwVal = cardEl.querySelector(".enr-kw")?.value.trim();
          const ageEl = cardEl.querySelector(".enr-age");
          const imgChk = cardEl.querySelector(".enr-img-chk");
          if (aVal) patch.a = aVal;
          if (pubVal) patch.pub = pubVal;
          if (pgVal > 0) patch.pages = pgVal;
          if (isVal) patch.isbn = isVal;
          if (dVal) patch.desc = dVal;
          if (kwVal) patch.kw = kwVal;
          if (ageEl && ["ab", "gd", "est"].includes(ageEl.value)) patch.age = ageEl.value;
          if (imgChk?.checked && imgChk.dataset.imgUrl) patch.img = imgChk.dataset.imgUrl;
          return patch;
        };

        slot.querySelector("#enr-clear")?.addEventListener("click", () => { slot.textContent = ""; });
        slot.querySelector("#enr-chk-all")?.addEventListener("click", () => {
          const chks = Array.from(slot.querySelectorAll(".enr-chk"));
          const turnOn = chks.some(c => !c.checked);
          chks.forEach(c => { c.checked = turnOn; });
        });

        slot.querySelectorAll("[data-enr-skip]").forEach(bSkip => {
          bSkip.addEventListener("click", () => {
            const idx = Number(bSkip.dataset.enrSkip);
            const item = proposals[idx];
            if (!item) return;
            aiDescSkippedIds.add(item.bk.id);
            proposals.splice(idx, 1);
            paintProposals();
          });
        });

        slot.querySelectorAll("[data-enr-one]").forEach(bOne => {
          bOne.addEventListener("click", async () => {
            const idx = Number(bOne.dataset.enrOne);
            const cardEl = slot.querySelector('[data-enr-idx="' + idx + '"]');
            const item = proposals[idx];
            if (!cardEl || !item) return;
            const patch = readCardPatch(cardEl);
            if (!Object.keys(patch).length) return;
            bOne.disabled = true;
            if (patch.img && !isManagedCoverUrl(patch.img)) {
              bOne.textContent = "⏳ CDN...";
              const mir = await mirrorExternalCoverToCdn(patch.img);
              patch.img = mir.url;
              if (mir.wide !== undefined) patch.wide = mir.wide;
            }
            await STATE.fbDb.ref("catalog/" + item.bk.id).update(patch);
            syncLocalCatalogPatch(item.bk.id, patch);
            recordBackupOp(1);
            await bumpMetaTs();
            proposals.splice(idx, 1);
            showToast("✅ Εγκρίθηκε & αποθηκεύτηκε το [" + (item.bk.code || "-") + "]!");
            paintProposals();
          });
        });

        slot.querySelector("#enr-save-all")?.addEventListener("click", async (bAllEv) => {
          const bAll = bAllEv.currentTarget;
          const toSave = [];
          const kept = [];
          proposals.forEach((p, idx) => {
            const cardEl = slot.querySelector('[data-enr-idx="' + idx + '"]');
            const checked = cardEl?.querySelector(".enr-chk")?.checked;
            if (!cardEl || !checked) {
              if (cardEl) {
                const curTa = cardEl.querySelector(".enr-desc");
                if (curTa) p.newDesc = curTa.value;
                const imgChk = cardEl.querySelector(".enr-img-chk");
                if (imgChk && !imgChk.checked) p.newImg = "";
                p.autoCheck = false;
              }
              kept.push(p);
              return;
            }
            const patch = readCardPatch(cardEl);
            if (!Object.keys(patch).length) return;
            toSave.push({ p, patch });
          });
          if (!toSave.length) { showToast("Τσεκάρετε πρώτα όσες προτάσεις εγκρίνετε (ή πατήστε 💾 Εφαρμογή)!", true); return; }
          bAll.disabled = true;
          const imgJobsTotal = toSave.filter(x => x.patch.img && !isManagedCoverUrl(x.patch.img)).length;
          let imgJobsDone = 0;
          const fbMulti = {};
          for (let s = 0; s < toSave.length; s++) {
            const { p, patch } = toSave[s];
            if (patch.img && !isManagedCoverUrl(patch.img)) {
              imgJobsDone++;
              bAll.textContent = "⏳ Εξώφυλλα " + imgJobsDone + "/" + imgJobsTotal + "...";
              const mir = await mirrorExternalCoverToCdn(patch.img);
              patch.img = mir.url;
              if (mir.wide !== undefined) patch.wide = mir.wide;
            }
            Object.entries(patch).forEach(([k, v]) => { fbMulti[p.bk.id + "/" + k] = v; });
            syncLocalCatalogPatch(p.bk.id, patch);
          }
          await STATE.fbDb.ref("catalog").update(fbMulti);
          recordBackupOp(toSave.length);
          await bumpMetaTs();
          proposals.length = 0;
          proposals.push(...kept);
          showToast("🎉 Αποθηκεύτηκαν τα εγκεκριμένα στοιχεία σε " + toSave.length + " βιβλία!");
          paintProposals();
        });
      };
      paintProposals();
    };

 document.getElementById("tool-enrich-scan")?.addEventListener("click", async (ev) => {
      const slot = document.getElementById("tool-enrich-slot");
      const btn = ev.currentTarget;
      const pool = STATE.books.filter(b => (!b.img || needsBookDesc(b) || !b.pages || !b.pub || !b.a) && !enrichTriedIds.has(b.id));
      if (!pool.length) {
        refreshEnrichBtnLbl();
        return;
      }
      const batch = pool.slice(0, 12);
      btn.disabled = true;
      let stopEnrich = false;
      const proposals = [];

      for (let i = 0; i < batch.length; i++) {
        if (stopEnrich) break;
        const bk = batch[i];
        enrichTriedIds.add(bk.id);
        saveEnrichTried();
        slot.innerHTML =
          `<div class="dl-lookup-status" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">` +
            `<span>🔎 Αναζήτηση <strong>${i + 1} / ${batch.length}</strong>: «${esc(bk.t.slice(0, 28))}»... (Βρέθηκαν: ${proposals.length})</span>` +
            `<button type="button" class="dl-btn amber" id="tool-enr-stop" style="padding:3px 9px;font-size:11.5px;">⏹️ Προβολή μέχρι εδώ</button>` +
          `</div>`;
        document.getElementById("tool-enr-stop")?.addEventListener("click", () => { stopEnrich = true; });

        try {
          let hit = null;
          const isbnVar = extractIsbnVariants(bk.isbn);
          if (isbnVar.primary) hit = await smartResolveIsbn(isbnVar.primary, isbnVar.list);
          if (!hit) {
            const qStr = `${bk.t} ${bk.a || ""}`.trim();
            const [wRes, gList] = await Promise.all([
              lookupGreekWorker({ q: qStr }),
              lookupGoogleBooks(qStr).then(arr => arr.map(cleanRecEntities)).catch(() => [])
            ]);
            let matches = [...wRes.items, ...gList].filter(c => isSafeEnrichMatch(bk, c));
            if (matches.length > 1 && bk.pub) {
              const samePb = matches.filter(c => samePubHint(bk.pub, c.pub));
              if (samePb.length) matches = [...samePb, ...matches.filter(c => !c.pub)];
            }
            if (matches.length) {
              const leadPub = bk.pub || matches[0]?.pub || "";
              const editionSafe = leadPub ? matches.filter(c => !c.pub || samePubHint(leadPub, c.pub)) : matches;
              hit = mergeBookMeta(...(editionSafe.length ? editionSafe : [matches[0]]));
            }
          }
         if (hit) {
            const hadPolluted = isPollutedDesc(bk.desc);
            const candDesc = hit.desc ? decEnt(hit.desc).trim() : "";
            const newA = !bk.a && hit.a ? decEnt(hit.a).trim() : "";
            const newPub = !bk.pub && hit.pub ? decEnt(hit.pub).trim() : "";
            const newPages = !bk.pages && hit.pages > 0 ? hit.pages : 0;
            const newIsbn = !bk.isbn && hit.isbn ? String(hit.isbn).trim() : "";
            const newDesc = (needsBookDesc(bk) && candDesc && !isPollutedDesc(candDesc)) ? candDesc : "";
            const candImg = (!bk.img && hit.img) ? hit.img.replace(/^http:\/\//i, "https://") : "";
            const newImg = (candImg && (await probeImgOk(candImg, 2600))) ? candImg : "";
            if (newA || newPub || newPages || newIsbn || newDesc || newImg) {
              proposals.push({
                bk, newA, newPub, newPages, newIsbn, newDesc, newImg,
                oldPolluted: (hadPolluted && newDesc) ? bk.desc : "",
                src: (hit.src || []).join(" + ") || hit._src || "Κατάλογος"
              });
            }
          }
        } catch (e) {}
      }

      refreshEnrichBtnLbl();
      if (!proposals.length) {
        const remUntried = STATE.books.filter(b => (!b.img || needsBookDesc(b) || !b.pages || !b.pub || !b.a) && !enrichTriedIds.has(b.id)).length;
        slot.innerHTML = `<div class="dl-lookup-status">🔍 Δεν βρέθηκαν επιπλέον στοιχεία σε αυτή τη δωδεκάδα.${remUntried ? ` Πατήστε ξανά το κουμπί για τα επόμενα (${remUntried} απομένουν).` : " Ελέγχθηκαν όλα τα βιβλία!"}</div>`;
        return;
      }
      renderEnrichProposalsUi(proposals, "✅ Αποθηκεύτηκαν! Πατήστε ξανά το κουμπί πάνω αν απομένουν κι άλλα βιβλία προς έλεγχο.");
    });

 document.getElementById("tool-ai-kw-scan")?.addEventListener("click", async (ev) => {
      const slot = document.getElementById("tool-enrich-slot");
      const btn = ev.currentTarget;
      const missingKw = STATE.books.filter(b => !b.kw);
      if (!missingKw.length) {
        refreshEnrichBtnLbl();
        return;
      }
      const batch = missingKw.slice(0, 6);
      btn.disabled = true;
      slot.innerHTML = `<div class="dl-lookup-status">🤖 Παραγωγή AI θεματικών λέξεων-κλειδιών &amp; τάξης για <strong>${batch.length}</strong> βιβλία (απομένουν ${missingKw.length} συνολικά)...</div>`;

      try {
        const idToken = STATE.adminUser ? await STATE.adminUser.getIdToken() : "";
        const fd = new FormData();
        fd.append("target", "ai_keywords");
        fd.append("idToken", idToken);
        fd.append("items", JSON.stringify(batch.map(b => ({ id: b.id, t: b.t, a: b.a, desc: (b.desc || "").slice(0, 240) }))));
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 25000);
        const res = await fetch(CLOUD_WORKER, { method: "POST", body: fd, signal: ctrl.signal });
        clearTimeout(timer);
        const j = await res.json().catch(() => null);

        if (j?.ai_warn === "NO_KEY") {
          slot.innerHTML = `<div class="dl-hist-box is-warn">⚠️ Βάλτε το GEMINI_API_KEY στο Cloudflare για μαζική παραγωγή AI λέξεων-κλειδιών.</div>`;
          refreshEnrichBtnLbl();
          return;
        }
        if (j?.ai_warn === "RATE_LIMIT") {
          notifyAiWarn("RATE_LIMIT");
          slot.innerHTML = `<div class="dl-hist-box is-warn">⏳ Έφτασε το όριο κλήσεων/tokens του AI — περιμένετε ~1 λεπτό και ξαναδοκιμάστε.</div>`;
          refreshEnrichBtnLbl();
          return;
        }
        const aiMap = new Map((j?.items || []).map(it => [it.id, it]));
        const proposals = batch.map(bk => {
          const hit = aiMap.get(bk.id);
          if (!hit?.kw) return null;
          const needAge = !bk.age || bk.age === "all";
          return {
            bk,
            newKw: decEnt(hit.kw).trim(),
            askAge: needAge && ["ab", "gd", "est"].includes(hit.age),
            newAge: needAge ? (hit.age || "all") : bk.age,
            src: "🤖 Gemini AI"
          };
        }).filter(Boolean);

        refreshEnrichBtnLbl();
        if (!proposals.length) {
          slot.innerHTML = `<div class="dl-hist-box is-warn">⚠️ Δεν επιστράφηκαν λέξεις-κλειδιά — δοκιμάστε ξανά σε λίγο.</div>`;
          return;
        }
        renderEnrichProposalsUi(proposals, "✅ Οι θεματικές λέξεις-κλειδιά αποθηκεύτηκαν! Αν υπάρχουν κι άλλα εκκρεμή βιβλία, πατήστε ξανά το πορτοκαλί κουμπί μέχρι να πρασινίσει.");
      } catch (err) {
        refreshEnrichBtnLbl();
        slot.innerHTML = `<div class="dl-hist-box is-warn">⚠️ Χρονικό όριο σύνδεσης με το AI — πατήστε ξανά.</div>`;
      }
    });

    document.getElementById("tool-ai-desc-scan")?.addEventListener("click", async (ev) => {
      const slot = document.getElementById("tool-enrich-slot");
      const btn = ev.currentTarget;
      const pool = STATE.books.filter(b => needsBookDesc(b) && !aiDescSkippedIds.has(b.id));
      if (!pool.length) {
        refreshEnrichBtnLbl();
        return;
      }
      const batch = pool.slice(0, 5);
      btn.disabled = true;
      slot.innerHTML = `<div class="dl-lookup-status">✍️ Σύνταξη σύντομων AI περιλήψεων (1–2 προτάσεις) προς έγκριση για <strong>${batch.length}</strong> βιβλία (απομένουν ${pool.length})...</div>`;

      try {
        const { items, aiWarn } = await requestAiSummariesFromTitle(batch);
        if (aiWarn === "NO_KEY") {
          slot.innerHTML = `<div class="dl-hist-box is-warn">⚠️ Βάλτε το GEMINI_API_KEY στο Cloudflare για παραγωγή AI περιλήψεων.</div>`;
          refreshEnrichBtnLbl();
          return;
        }
        if (aiWarn === "RATE_LIMIT") {
          notifyAiWarn("RATE_LIMIT");
          slot.innerHTML = `<div class="dl-hist-box is-warn">⏳ Έφτασε το όριο κλήσεων/tokens του AI — περιμένετε ~1 λεπτό και πατήστε ξανά.</div>`;
          refreshEnrichBtnLbl();
          return;
        }
        const sumMap = new Map(items.map(it => [it.id, it]));
        const proposals = batch.map(bk => {
          const hit = sumMap.get(bk.id);
          if (!hit?.desc) return null;
          const isKnown = Boolean(hit.known);
          return {
            bk,
            newDesc: decEnt(hit.desc).trim(),
            oldPolluted: isPollutedDesc(bk.desc) ? bk.desc : "",
            src: isKnown ? "🎯 Γνωστό έργο" : "✨ Από τίτλο (Ελέγξτε)",
            pillCls: isKnown ? " ok" : " held",
            autoCheck: isKnown,
            warnBrd: !isKnown,
            canSkip: true
          };
        }).filter(Boolean);

        refreshEnrichBtnLbl();
        if (!proposals.length) {
          slot.innerHTML = `<div class="dl-hist-box is-warn">⚠️ Δεν επιστράφηκαν περιλήψεις — δοκιμάστε ξανά σε λίγο.</div>`;
          return;
        }
      renderEnrichProposalsUi(proposals, "✅ Οι εγκεκριμένες περιλήψεις αποθηκεύτηκαν! Πατήστε ξανά «✍️ AI Περιλήψεις από Τίτλο» για την επόμενη πεντάδα.");
      } catch (err) {
        refreshEnrichBtnLbl();
        slot.innerHTML = `<div class="dl-hist-box is-warn">⚠️ Χρονικό όριο σύνδεσης με το AI — πατήστε ξανά.</div>`;
      }
    });

    document.getElementById("tool-ai-grfix-scan")?.addEventListener("click", async (ev) => {
      const slot = document.getElementById("tool-enrich-slot");
      const btn = ev.currentTarget;
      const { tasks } = collectPendingGrFixTasks();
      if (!tasks.length) {
        refreshEnrichBtnLbl();
        return;
      }

      /* Επιλογή παρτίδας με βάρος (έως 15 ονόματα/τίτλοι ή έως 5 περιλήψεις ανά κλήση) */
      const batch = [];
      let weight = 0;
      for (let i = 0; i < tasks.length; i++) {
        const w = tasks[i].kind === "desc" ? 3 : 1;
        if (batch.length > 0 && weight + w > 15) continue;
        batch.push(tasks[i]);
        weight += w;
        if (weight >= 15 || batch.length >= 15) break;
      }

      /* Συλλογή υπαρχόντων καθαρών Ελληνικών Εκδοτών & Συγγραφέων της βιβλιοθήκης */
      const orthGr = (s) => norm(s)
        .replace(/αι/g, "ε")
        .replace(/ει|οι|υι/g, "ι")
        .replace(/[ηυ]/g, "ι")
        .replace(/ω/g, "ο")
        .replace(/([α-ωa-z])\1+/g, "$1");
      const makePubCanonKey = (raw) => {
        let s = norm(raw).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
        s = s.replace(/^(?:εκδοσεισ|εκδοτικη|εκδοτικοσ\s+οικοσ|εκδ)\s+/u, "")
             .replace(/\s+(?:εκδοσεισ|εκδοτικη|α\s*ε|ε\s*π\s*ε|ο\s*ε|ltd|inc)$/u, "").trim();
        const ws = s.split(" ").filter(Boolean);
        if (!ws.length) return "";
        const last = ws[ws.length - 1];
        if (last.length >= 5 && /[α-ω]/.test(last)) {
          const st = last.replace(/(?:ησ|ου|οσ|ασ|η|α)$/u, "");
          if (st.length >= 4) ws[ws.length - 1] = st;
        }
        return ws.map(orthGr).join(" ");
      };

      const cleanPubFreq = new Map();
      const cleanAuFreq = new Map();
      STATE.books.forEach(b => {
        if (b.pub && !needsNameGrFix(b.pub)) {
          const p = b.pub.trim();
          cleanPubFreq.set(p, (cleanPubFreq.get(p) || 0) + 1);
        }
        if (b.a) {
          splitGrFixAuthorSlots(b.a).forEach(sl => {
            if (!needsNameGrFix(sl)) cleanAuFreq.set(sl, (cleanAuFreq.get(sl) || 0) + 1);
          });
        }
      });

      const sortedCleanPubs = Array.from(cleanPubFreq.entries()).sort((a, b) => b[1] - a[1]);
      const knownPubs = sortedCleanPubs.slice(0, 35).map(e => e[0]);
      const canonPubMap = new Map();
      sortedCleanPubs.forEach(([pName]) => {
        const ck = makePubCanonKey(pName);
        if (ck && !canonPubMap.has(ck)) canonPubMap.set(ck, pName);
      });
      const canonAuMap = new Map();
      Array.from(cleanAuFreq.entries()).sort((a, b) => b[1] - a[1]).forEach(([aName]) => {
        const ws = norm(aName).match(/[\p{L}\p{N}]+/gu) || [];
        if (ws.length >= 2 && ws.every(w => w.length >= 3)) {
          const ak = ws.map(orthGr).sort().join("|");
          if (!canonAuMap.has(ak)) canonAuMap.set(ak, aName);
        }
      });

      btn.disabled = true;
      slot.innerHTML = `<div class="dl-lookup-status">🇬🇷 AI μετατροπή σε Ελληνικά &amp; έλεγχος τόνων για <strong>${batch.length}</strong> στοιχεία (απομένουν ${tasks.length} συνολικά)...</div>`;

      try {
        const idToken = STATE.adminUser ? await STATE.adminUser.getIdToken() : "";
        const reqPayload = batch.map(t => {
          const sampleB = t.books[0];
          const ctx = (t.kind === "author" || t.kind === "pub")
            ? t.books.slice(0, 2).map(x => x.t).join(" / ")
            : (sampleB ? `${sampleB.t}${sampleB.a ? " — " + sampleB.a : ""}` : "");
          return { id: t.id, kind: t.kind, reason: t.reason, raw: t.raw, ctx };
        });

        const fd = new FormData();
        fd.append("target", "ai_greek_fix");
        fd.append("idToken", idToken);
        fd.append("knownPubs", JSON.stringify(knownPubs));
        fd.append("items", JSON.stringify(reqPayload));

        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 26000);
        const res = await fetch(CLOUD_WORKER, { method: "POST", body: fd, signal: ctrl.signal });
        clearTimeout(timer);
        const j = await res.json().catch(() => null);

        if (j?.ai_warn === "NO_KEY") {
          slot.innerHTML = `<div class="dl-hist-box is-warn">⚠️ Βάλτε το GEMINI_API_KEY στο Cloudflare για AI εξελληνισμό &amp; τόνους.</div>`;
          refreshEnrichBtnLbl();
          return;
        }
        if (j?.ai_warn === "RATE_LIMIT") {
          notifyAiWarn("RATE_LIMIT");
          slot.innerHTML = `<div class="dl-hist-box is-warn">⏳ Έφτασε το όριο κλήσεων/tokens του AI — περιμένετε ~1 λεπτό και πατήστε ξανά.</div>`;
          refreshEnrichBtnLbl();
          return;
        }

        const aiMap = new Map((j?.items || []).map(it => [it.id, it]));
        const KIND_META = {
          pub:    { ico: "🏢 Εκδόσεις" },
          author: { ico: "✍️ Συγγραφέας" },
          title:  { ico: "📘 Τίτλος" },
          desc:   { ico: "📝 Περίληψη" }
        };
        const REASON_LBL = {
          foreign:  "🌐 Από Ξένη Γλώσσα",
          caps:     "🔠 Από ΚΕΦΑΛΑΙΑ",
          toneless: "΄ Προσθήκη Τόνων"
        };

        const proposals = batch.map(t => {
          const hit = aiMap.get(t.id);
          if (!hit?.gr) return null;
          let suggested = decEnt(hit.gr).trim();

          if (t.kind === "pub" && !needsNameGrFix(suggested)) {
            const pk = makePubCanonKey(suggested);
            if (pk && canonPubMap.has(pk)) suggested = canonPubMap.get(pk);
          } else if (t.kind === "author" && !suggested.includes(",") && !needsNameGrFix(suggested)) {
            const ws = norm(suggested).match(/[\p{L}\p{N}]+/gu) || [];
            if (ws.length >= 2) {
              const ak = ws.map(orthGr).sort().join("|");
              if (canonAuMap.has(ak)) suggested = canonAuMap.get(ak);
            }
          }

          const isSameOrKeep = Boolean(hit.keep || suggested === t.raw);
          let foreignKwStr = "";
          if (t.kind === "author" && GRF_FOREIGN_RE.test(t.raw) && !GRF_MIXED_WORD_RE.test(t.raw)) {
            if (t.raw.includes(",") && !suggested.includes(",")) {
              const cp = t.raw.split(",").map(x => x.trim()).filter(Boolean);
              foreignKwStr = cp.length === 2 ? `${cp[1]} ${cp[0]}` : t.raw;
            } else {
              foreignKwStr = t.raw;
            }
            foreignKwStr = foreignKwStr.replace(/\s+/g, " ").trim();
          }

          return {
            ...t,
            suggested,
            keepFlag: isSameOrKeep,
            checked: !isSameOrKeep,
            foreignKwStr,
            keepForeignKw: Boolean(foreignKwStr && hit.foreign && !isSameOrKeep)
          };
        }).filter(Boolean);

        refreshEnrichBtnLbl();
        if (!proposals.length) {
          slot.innerHTML = `<div class="dl-hist-box is-warn">⚠️ Δεν επιστράφηκαν προτάσεις — δοκιμάστε ξανά σε λίγο.</div>`;
          return;
        }

        const applyOneProposal = (p, newVal, addKwFlag, fbMulti, loanPatch, holdPatch) => {
          const cleanVal = String(newVal || "").trim();
          if (!cleanVal) return 0;
          let touched = 0;

          if (p.kind === "pub") {
            STATE.books.forEach(b => {
              if (b.pub && norm(b.pub) === p.normKey && b.pub.trim() !== cleanVal) {
                fbMulti[b.id + "/pub"] = cleanVal;
                syncLocalCatalogPatch(b.id, { pub: cleanVal });
                touched++;
              }
            });
          } else if (p.kind === "author") {
            STATE.books.forEach(b => {
              if (!b.a) return;
              const slots = splitGrFixAuthorSlots(b.a);
              if (!slots.some(sl => norm(sl) === p.normKey)) return;
              const nextSlots = Array.from(new Set(slots.map(sl => (norm(sl) === p.normKey ? cleanVal : sl))));
              const nextA = nextSlots.join(", ");
              const patch = {};
              if (nextA !== b.a) patch.a = nextA;
              if (addKwFlag && p.foreignKwStr && cleanVal !== p.raw) {
                const curKw = b.kw || "";
                if (!norm(curKw + " " + b.t).includes(norm(p.foreignKwStr))) {
                  const candKw = curKw ? `${curKw}, ${p.foreignKwStr}` : p.foreignKwStr;
                  if (candKw.length <= 200) patch.kw = candKw;
                }
              }
              if (Object.keys(patch).length) {
                Object.entries(patch).forEach(([k, v]) => { fbMulti[b.id + "/" + k] = v; });
                syncLocalCatalogPatch(b.id, patch);
                touched++;
              }
            });
          } else if (p.kind === "title") {
            const b = getBook(p.bookId);
            if (b && b.t !== cleanVal) {
              fbMulti[b.id + "/t"] = cleanVal;
              syncLocalCatalogPatch(b.id, { t: cleanVal });
              Object.entries(STATE.loans || {}).forEach(([lid, l]) => {
                if (l && l.bookId === b.id) {
                  l.bookTitle = cleanVal;
                  loanPatch[lid + "/bookTitle"] = cleanVal;
                }
              });
              Object.entries(STATE.holds || {}).forEach(([hid, h]) => {
                if (h && h.bookId === b.id) {
                  h.bookTitle = cleanVal.slice(0, 180);
                  holdPatch[hid + "/bookTitle"] = h.bookTitle;
                }
              });
              touched = 1;
            }
          } else if (p.kind === "desc") {
            const b = getBook(p.bookId);
            if (b && b.desc !== cleanVal) {
              fbMulti[b.id + "/desc"] = cleanVal;
              syncLocalCatalogPatch(b.id, { desc: cleanVal });
              touched = 1;
            }
          }

          if (touched === 0) {
            grFixSkipSet.add(p.skipKey);
            saveGrFixSkip();
          }
          return touched;
        };

        const commitGrFixUpdates = async (fbMulti, loanPatch, holdPatch, touchedTotal) => {
          if (!Object.keys(fbMulti).length) return;
          await Promise.all([
            STATE.fbDb.ref("catalog").update(fbMulti),
            Object.keys(loanPatch).length ? STATE.fbDb.ref("loans").update(loanPatch) : Promise.resolve(),
            Object.keys(holdPatch).length ? STATE.fbDb.ref("holds").update(holdPatch) : Promise.resolve()
          ]);
          recordBackupOp(Math.max(1, touchedTotal));
          await bumpMetaTs();
        };

        const syncProposalInputsFromDom = () => {
          proposals.forEach((p, idx) => {
            const cardEl = slot.querySelector('[data-grf-idx="' + idx + '"]');
            if (!cardEl) return;
            const valEl = cardEl.querySelector(".grf-val");
            const chkEl = cardEl.querySelector(".grf-chk");
            const kwEl = cardEl.querySelector(".grf-kw-chk");
            if (valEl) p.suggested = valEl.value;
            if (chkEl) p.checked = chkEl.checked;
            if (kwEl) p.keepForeignKw = kwEl.checked;
          });
        };

        const paintGrFixUi = () => {
          refreshEnrichBtnLbl();
          if (!proposals.length) {
            const remCnt = collectPendingGrFixTasks().tasks.length;
            slot.innerHTML = `<div class="dl-hist-box is-ok" style="margin:0;font-weight:800;">${remCnt > 0 ? `✅ Η παρτίδα ολοκληρώθηκε! Πατήστε ξανά «🇬🇷 AI Ελληνικά &amp; Τόνοι» για τα υπόλοιπα (${remCnt}).` : "🎉 Όλα τα ονόματα, οι εκδόσεις, οι τίτλοι και οι περιλήψεις του καταλόγου είναι σε άψογα Ελληνικά!"}</div>`;
            return;
          }

          const hasUnchecked = proposals.some(p => !p.checked);
          slot.innerHTML =
            `<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:9px 11px;border-radius:12px;background:var(--accent-soft);border:1.5px solid var(--accent);">` +
              `<span style="font-size:12.5px;font-weight:900;">🇬🇷 Προτάσεις Ελληνικών &amp; Τόνων (${proposals.length}) — Ελέγξτε ή διορθώστε πριν την αποθήκευση:</span>` +
              `<div style="display:flex;flex-wrap:wrap;gap:6px;">` +
                `<button type="button" class="dl-btn" id="grf-chk-all" style="padding:6px 10px;font-size:12px;">☑️ Όλα</button>` +
                `<button type="button" class="dl-btn green" id="grf-save-all" style="padding:6px 11px;font-size:12px;">💾 Αποθήκευση Επιλεγμένων</button>` +
                (hasUnchecked ? `<button type="button" class="dl-btn" id="grf-skip-unchk" title="Διατήρηση των μη επιλεγμένων όπως είναι (π.χ. διεθνή brands)" style="padding:6px 10px;font-size:12px;">⏭️ Κράτα τα μη επιλεγμένα</button>` : "") +
                `<button type="button" class="dl-btn" id="grf-close" style="padding:6px 10px;font-size:12px;">✕</button>` +
              `</div>` +
            `</div>` +
            proposals.map((p, idx) => {
              const sampleB = p.books[0];
              const bookHint = (p.kind === "pub" || p.kind === "author")
                ? `${p.books.length} ${p.books.length === 1 ? "βιβλίο" : "βιβλία"}${sampleB ? ` (π.χ. [${sampleB.code || "-"}] ${sampleB.t.slice(0, 32)})` : ""}`
                : (sampleB ? `[${sampleB.code || "-"}]${p.kind === "desc" ? " " + sampleB.t.slice(0, 38) : ""}` : "");
              return `<div class="dl-enrich-card" data-grf-idx="${idx}"${p.keepFlag ? ` style="border-color:#f59e0b;"` : ""}>` +
                `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">` +
                  `<label style="display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:900;cursor:pointer;min-width:0;">` +
                    `<input type="checkbox" class="grf-chk" ${p.checked ? "checked" : ""} style="width:17px;height:17px;">` +
                    `<span class="dl-pill" style="padding:2px 8px;font-size:11px;">${KIND_META[p.kind]?.ico || "📘"}</span>` +
                    `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(bookHint)}</span>` +
                  `</label>` +
                  `<div style="display:flex;align-items:center;gap:6px;">` +
                    `<span class="dl-pill${p.keepFlag ? " held" : ""}" style="font-size:10.5px;padding:2px 7px;">${esc(p.keepFlag ? "🏷️ Διεθνές / Ακρωνύμιο" : (REASON_LBL[p.reason] || "🇬🇷 Ελληνικά"))}</span>` +
                    `<button type="button" class="dl-btn green" data-grf-one="${idx}" style="padding:4px 9px;font-size:11.5px;">💾 Εφαρμογή</button>` +
                    `<button type="button" class="dl-btn" data-grf-skip="${idx}" title="Να παραμείνει όπως είναι χωρίς αλλαγή" style="padding:4px 8px;font-size:11.5px;">⏭️ Κράτα το</button>` +
                  `</div>` +
                `</div>` +
                `<div style="font-size:11.5px;color:var(--text-muted);font-weight:700;">Πριν: <strong>«${esc(p.kind === "desc" ? (p.raw.slice(0, 140) + (p.raw.length > 140 ? "…" : "")) : p.raw)}»</strong></div>` +
                (p.kind === "desc"
                  ? `<textarea class="dl-ta grf-val" style="min-height:60px;padding:7px 9px;font-size:12.5px;">${esc(p.suggested)}</textarea>`
                  : `<input type="text" class="dl-inp grf-val" value="${esc(p.suggested)}" style="padding:7px 10px;font-size:13px;font-weight:800;">`) +
                (p.foreignKwStr
                  ? `<label style="display:inline-flex;align-items:center;gap:7px;font-size:11.5px;font-weight:800;color:var(--text-muted);cursor:pointer;">` +
                      `<input type="checkbox" class="grf-kw-chk" ${p.keepForeignKw ? "checked" : ""} style="width:15px;height:15px;">` +
                      `<span>🔑 Κράτα και «${esc(p.foreignKwStr)}» στις αόρατες λέξεις-κλειδιά για αγγλική αναζήτηση</span>` +
                    `</label>`
                  : "") +
              `</div>`;
            }).join("");

          slot.querySelector("#grf-close")?.addEventListener("click", () => { slot.textContent = ""; });
          slot.querySelector("#grf-chk-all")?.addEventListener("click", () => {
            syncProposalInputsFromDom();
            const turnOn = proposals.some(p => !p.checked);
            proposals.forEach(p => { p.checked = turnOn; });
            paintGrFixUi();
          });
          slot.querySelector("#grf-skip-unchk")?.addEventListener("click", () => {
            syncProposalInputsFromDom();
            const kept = [];
            let skippedNow = 0;
            proposals.forEach(p => {
              if (!p.checked) {
                grFixSkipSet.add(p.skipKey);
                skippedNow++;
              } else {
                kept.push(p);
              }
            });
            if (skippedNow > 0) {
              saveGrFixSkip();
              proposals.length = 0;
              proposals.push(...kept);
              showToast(`⏭️ Εξαιρέθηκαν ${skippedNow} στοιχεία (θα παραμείνουν ως έχουν).`);
              paintGrFixUi();
            }
          });

          slot.querySelectorAll("[data-grf-skip]").forEach(bSkip => {
            bSkip.addEventListener("click", () => {
              syncProposalInputsFromDom();
              const idx = Number(bSkip.dataset.grfSkip);
              const item = proposals[idx];
              if (!item) return;
              grFixSkipSet.add(item.skipKey);
              saveGrFixSkip();
              proposals.splice(idx, 1);
              paintGrFixUi();
            });
          });

          slot.querySelectorAll("[data-grf-one]").forEach(bOne => {
            bOne.addEventListener("click", async () => {
              syncProposalInputsFromDom();
              const idx = Number(bOne.dataset.grfOne);
              const item = proposals[idx];
              if (!item || !item.suggested.trim()) return;
              bOne.disabled = true;
              const fbMulti = {}, loanPatch = {}, holdPatch = {};
              const touched = applyOneProposal(item, item.suggested, item.keepForeignKw, fbMulti, loanPatch, holdPatch);
              await commitGrFixUpdates(fbMulti, loanPatch, holdPatch, touched);
              proposals.splice(idx, 1);
              showToast(touched > 0 ? `✅ Ενημερώθηκαν ${touched} ${touched === 1 ? "εγγραφή" : "εγγραφές"}!` : "⏭️ Διατηρήθηκε ως έχει.");
              paintGrFixUi();
            });
          });

          slot.querySelector("#grf-save-all")?.addEventListener("click", async (bAllEv) => {
            syncProposalInputsFromDom();
            const selected = proposals.filter(p => p.checked && p.suggested.trim());
            if (!selected.length) {
              showToast("Τσεκάρετε πρώτα όσες προτάσεις εγκρίνετε (ή πατήστε ⏭️ Κράτα το)!", true);
              return;
            }
            bAllEv.currentTarget.disabled = true;
            const fbMulti = {}, loanPatch = {}, holdPatch = {};
            const kept = [];
            let touchedTotal = 0;
            proposals.forEach(p => {
              if (!p.checked || !p.suggested.trim()) {
                kept.push(p);
                return;
              }
              touchedTotal += applyOneProposal(p, p.suggested, p.keepForeignKw, fbMulti, loanPatch, holdPatch);
            });
            await commitGrFixUpdates(fbMulti, loanPatch, holdPatch, touchedTotal);
            proposals.length = 0;
            proposals.push(...kept);
            showToast(`🎉 Αποθηκεύτηκαν τα Ελληνικά σε ${touchedTotal} ${touchedTotal === 1 ? "εγγραφή" : "εγγραφές"}!`);
            paintGrFixUi();
          });
        };

        paintGrFixUi();
      } catch (err) {
        refreshEnrichBtnLbl();
        slot.innerHTML = `<div class="dl-hist-box is-warn">⚠️ Χρονικό όριο σύνδεσης με το AI — πατήστε ξανά.</div>`;
      }
    });
  };
  /* --- ΚΕΝΤΡΙΚΟΙ LISTENERS UI --- */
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

      searchInp.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          clearTimeout(deb);
          if (STATE.query !== searchInp.value) {
            STATE.query = searchInp.value;
            applyFilters();
          }
          searchInp.blur();
        }
      });

    clr.addEventListener("click", () => {
        searchInp.value = "";
        clr.hidden = true;
        STATE.query = "";
        applyFilters();
        searchInp.focus();
      });

      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SR) {
        const mic = document.createElement("button");
        mic.type = "button";
        mic.className = "dl-mic-btn";
        mic.textContent = "🎤";
        mic.title = "Φωνητική αναζήτηση βιβλίου";
        mic.setAttribute("aria-label", "Φωνητική αναζήτηση");
        clr.after(mic);

     let activeRec = null;
        stopSearchMic = () => {
          if (!activeRec) return;
          const r = activeRec;
          activeRec = null;
          mic.classList.remove("is-rec");
          mic.textContent = "🎤";
          try { r.abort(); } catch (e) {}
        };
        mic.addEventListener("click", () => {
          if (activeRec) {
            try { activeRec.stop(); } catch (e) {}
            return;
          }
          const rec = new SR();
          activeRec = rec;
          rec.lang = "el-GR";
          rec.interimResults = false;
          mic.classList.add("is-rec");
          mic.textContent = "🔴";
          rec.onresult = (ev) => {
            const spoken = (ev.results?.[0]?.[0]?.transcript || "").replace(/[.;!?]+$/g, "").trim();
            if (spoken) {
              searchInp.value = spoken;
              clr.hidden = false;
              STATE.query = spoken;
              applyFilters();
            }
          };
          const resetMic = () => {
            activeRec = null;
            mic.classList.remove("is-rec");
            mic.textContent = "🎤";
          };
          rec.onerror = resetMic;
          rec.onend = resetMic;
          try { rec.start(); } catch (e) { resetMic(); }
        });
      }
    }

const SORT_OPTS = [
      { v: "new", short: "Νεότερα", full: "Νεότερα πρώτα", tag: "✦" },
      { v: "pop", short: "Δημοφιλή", full: "Αγαπημένα του Σχολείου", tag: "🔥" },
      { v: "az", short: "Α–Ω", full: "Αλφαβητικά (Α–Ω)", tag: "ΑΩ" },
      { v: "short", short: "Μικρά", full: "Λιγότερες σελίδες", tag: "▤" }
    ];
    const subRow = document.querySelector(".dl-substatus-row");
    if (subRow && !document.getElementById("dl-sort-wrap")) {
      const wrap = document.createElement("div");
      wrap.id = "dl-sort-wrap";
      wrap.className = "dl-sort-wrap";
      wrap.innerHTML =
        `<button type="button" class="dl-sort-btn" id="dl-sort-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="Ταξινόμηση βιβλίων">` +
          `<span class="dl-sort-ico" aria-hidden="true">⇅</span>` +
          `<span id="dl-sort-lbl">Νεότερα</span>` +
          `<span class="dl-sort-caret" aria-hidden="true">▾</span>` +
        `</button>` +
        `<div class="dl-sort-menu" id="dl-sort-menu" role="listbox" hidden>` +
          SORT_OPTS.map(o =>
            `<button type="button" role="option" class="dl-sort-opt${o.v === STATE.sort ? " is-active" : ""}" data-sort="${o.v}">` +
              `<span style="display:inline-flex;align-items:center;gap:7px;"><span class="dl-sort-tag">${o.tag}</span><span>${o.full}</span></span>` +
              `<span class="dl-sort-chk" aria-hidden="true">✓</span>` +
            `</button>`
          ).join("") +
        `</div>`;
      subRow.appendChild(wrap);
    }

  /* Συμπαγή κουμπιά Θέματος & Διαχείρισης στην πάνω μπάρα κινητού για άμεση εμφάνιση βιβλίων */
    const brandBar = document.querySelector("#dl-rail .dl-brand");
    const blogLink = brandBar?.querySelector("a.dl-orb-btn");
    if (brandBar && blogLink && !brandBar.querySelector(".dl-brand-acts")) {
      const acts = document.createElement("div");
      acts.className = "dl-brand-acts";
      acts.innerHTML =
        `<button type="button" class="dl-orb-btn dl-mob-only" id="dl-mob-theme" title="Αλλαγή Θέματος">🎨</button>` +
        `<button type="button" class="dl-orb-btn dl-mob-only" data-open-admin="1" title="Διαχείριση">🔐</button>`;
      blogLink.before(acts);
      acts.appendChild(blogLink);
      document.getElementById("dl-mob-theme")?.addEventListener("click", () => {
        document.getElementById("dl-orb-theme")?.click();
      });
    }

   /* Πάνω Μπάρα Πλοήγησης Κινητού/Τάμπλετ (1 Βελάκι Δεξιά 0-CPU) */
    const rNav = document.getElementById("dl-rail-nav");
    let navWrap = document.getElementById("dl-nav-wrap") || rNav?.closest(".dl-nav-wrap") || null;
    if (!navWrap && rNav && rNav.parentElement) {
      navWrap = document.createElement("div");
      navWrap.id = "dl-nav-wrap";
      navWrap.className = "dl-nav-wrap";
      rNav.before(navWrap);
      navWrap.appendChild(rNav);
      navWrap.insertAdjacentHTML("beforeend",
        `<button type="button" class="dl-nav-arr" id="dl-nav-next" aria-label="Επόμενες επιλογές" title="Κύλιση δεξιά">` +
          `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>` +
        `</button>`
      );
    }
    if (rNav && navWrap && "IntersectionObserver" in window) {
      let nEnd = rNav.querySelector('[data-edge="end"]');
      if (!nEnd) {
        nEnd = document.createElement("span");
        nEnd.className = "dl-cat-edge";
        nEnd.dataset.edge = "end";
        nEnd.setAttribute("aria-hidden", "true");
        rNav.append(nEnd);
      }
      new IntersectionObserver((entries) => {
        const last = entries[entries.length - 1];
        if (last) navWrap.classList.toggle("is-end", last.isIntersecting);
      }, { root: rNav, rootMargin: "0px 4px 0px 0px", threshold: 0 }).observe(nEnd);
    }

    /* Sticky Μπάρα Αναζήτησης & Κατηγοριών + Βελάκια Κύλισης 0-CPU */
    const sRow = searchInp?.closest(".dl-search-row") || searchInp?.closest(".dl-search-box");
    const cTrack = document.getElementById("dl-cats-track");
    let catsWrap = document.getElementById("dl-cats-wrap") || cTrack?.closest(".dl-cats-wrap") || null;
    let stickyWrap = document.getElementById("dl-sticky-head") || sRow?.closest(".dl-sticky-head") || null;
    if (!stickyWrap && sRow && cTrack && sRow.parentElement) {
      stickyWrap = document.createElement("div");
      stickyWrap.id = "dl-sticky-head";
      stickyWrap.className = "dl-sticky-head";
      sRow.before(stickyWrap);
      stickyWrap.append(sRow, catsWrap || cTrack);
    }
    if (!catsWrap && cTrack && cTrack.parentElement) {
      catsWrap = document.createElement("div");
      catsWrap.id = "dl-cats-wrap";
      catsWrap.className = "dl-cats-wrap";
      cTrack.before(catsWrap);
      catsWrap.insertAdjacentHTML("beforeend",
        `<button type="button" class="dl-cat-arr is-prev is-off" id="dl-cats-prev" disabled aria-label="Προηγούμενα φίλτρα" title="Κύλιση αριστερά">` +
          `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>` +
        `</button>`
      );
      catsWrap.appendChild(cTrack);
      catsWrap.insertAdjacentHTML("beforeend",
        `<button type="button" class="dl-cat-arr is-next" id="dl-cats-next" aria-label="Επόμενα φίλτρα" title="Κύλιση δεξιά">` +
          `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>` +
        `</button>`
      );
    }
    if (catsWrap && !document.getElementById("dl-subtopics-track")) {
      catsWrap.insertAdjacentHTML("afterend", `<div id="dl-subtopics-track" class="dl-subtopics-track" hidden></div>`);
    }
    if (cTrack && !document.getElementById("dl-sticky-avail")) {
      cTrack.insertAdjacentHTML("afterbegin",
        `<button class="dl-cat-pill dl-avail-chip" id="dl-sticky-avail" type="button" aria-pressed="false">🟢 Στο ράφι</button>`
      );
    }
    const allPill = cTrack?.querySelector('[data-cat="all"]');
    if (allPill && !cTrack.querySelector('[data-cat="new"]')) {
      allPill.insertAdjacentHTML("afterend",
        `<button class="dl-cat-pill" data-cat="new" hidden type="button">✨ Νέα</button>` +
        `<button class="dl-cat-pill" data-cat="pop" hidden type="button">🔥 Αγαπημένα Σχολείου</button>`
      );
    }
    if (cTrack && !cTrack.querySelector('[data-cat="sea:xmas"]')) {
      const seaHtml =
        `<button class="dl-cat-pill" data-cat="sea:xmas" type="button">🎄 Χριστούγεννα</button>` +
        `<button class="dl-cat-pill" data-cat="sea:easter" type="button">🐣 Πάσχα</button>` +
        `<button class="dl-cat-pill" data-cat="sea:summer" type="button">☀️ Καλοκαίρι</button>`;
      const histPill = cTrack.querySelector('[data-cat="hist"]');
      if (histPill) histPill.insertAdjacentHTML("afterend", seaHtml);
      else cTrack.insertAdjacentHTML("beforeend", seaHtml);
    }
    if (cTrack && !cTrack.querySelector('[data-cat="fmt:first"]')) {
      cTrack.insertAdjacentHTML("beforeend",
        `<button class="dl-cat-pill" data-cat="fmt:first" type="button">🔤 1η Ανάγνωση</button>` +
        `<button class="dl-cat-pill" data-cat="fmt:comic" type="button">💬 Κόμικ</button>`
      );
    }
    if (cTrack && catsWrap && "IntersectionObserver" in window) {
      let sStart = cTrack.querySelector('[data-edge="start"]');
      let sEnd = cTrack.querySelector('[data-edge="end"]');
      if (!sStart) {
        sStart = document.createElement("span");
        sStart.className = "dl-cat-edge";
        sStart.dataset.edge = "start";
        sStart.setAttribute("aria-hidden", "true");
        cTrack.prepend(sStart);
      }
      if (!sEnd) {
        sEnd = document.createElement("span");
        sEnd.className = "dl-cat-edge";
        sEnd.dataset.edge = "end";
        sEnd.setAttribute("aria-hidden", "true");
        cTrack.append(sEnd);
      }
      const prevBtn = document.getElementById("dl-cats-prev");
      const nextBtn = document.getElementById("dl-cats-next");
      let atStart = true, atEnd = false;
      const edgeObs = new IntersectionObserver((entries) => {
        for (let i = 0; i < entries.length; i++) {
          const en = entries[i];
          if (en.target === sStart) atStart = en.isIntersecting;
          else if (en.target === sEnd) atEnd = en.isIntersecting;
        }
        const fit = atStart && atEnd;
        catsWrap.classList.toggle("is-fit", fit);
        catsWrap.classList.toggle("is-end", atEnd);
        if (prevBtn) {
          prevBtn.disabled = atStart;
          prevBtn.classList.toggle("is-off", atStart);
        }
        if (nextBtn) {
          nextBtn.disabled = atEnd;
          nextBtn.classList.toggle("is-off", atEnd);
        }
      }, { root: cTrack, rootMargin: "0px 4px 0px 4px", threshold: 0 });
      edgeObs.observe(sStart);
      edgeObs.observe(sEnd);
    }
    /* 0-CPU Κουμπί Επιστροφής στην Κορυφή μέσω IntersectionObserver (μηδέν scroll listeners) */
    let topFab = document.getElementById("dl-top-fab");
    if (!topFab) {
      topFab = document.createElement("button");
      topFab.type = "button";
      topFab.id = "dl-top-fab";
      topFab.className = "dl-top-fab";
      topFab.hidden = true;
      topFab.textContent = "↑";
      topFab.title = "Επιστροφή στην κορυφή";
      topFab.setAttribute("aria-label", "Επιστροφή στην κορυφή");
      topFab.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
      document.body.appendChild(topFab);
    }
    const featHero = document.getElementById("dl-featured");
    if (featHero && "IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        const heroVisible = Boolean(entries[0]?.isIntersecting);
        topFab.hidden = heroVisible;
        stickyWrap?.classList.toggle("is-stuck", !heroVisible);
      }, { threshold: 0 }).observe(featHero);
    }

    /* Αυτόματο κεντράρισμα πεδίων πάνω από το πληκτρολόγιο Android στα Modals / Διαχείριση */
    document.addEventListener("focusin", (ev) => {
      const t = ev.target;
      if (!t || !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (!t.closest("#dl-admin-root, #dl-modal-root")) return;
      if (!window.matchMedia?.("(pointer: coarse)").matches) return;
      setTimeout(() => {
        if (document.activeElement === t) {
          try { t.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) {}
        }
      }, 280);
    });

const centerPillInTrack = (btn) => {
      const tr = btn?.parentElement;
      if (!tr || tr.scrollWidth <= tr.clientWidth) return;
      const target = btn.offsetLeft - (tr.clientWidth - btn.offsetWidth) * 0.5;
      tr.scrollTo({ left: Math.max(0, Math.round(target)), behavior: "smooth" });
    };
    const syncAvailUI = () => {
      const orb = document.getElementById("dl-avail-toggle");
      orb?.classList.toggle("is-on", STATE.onlyAvail);
      orb?.setAttribute("aria-pressed", String(STATE.onlyAvail));
      const stAvail = document.getElementById("dl-sticky-avail");
      stAvail?.classList.toggle("is-on-avail", STATE.onlyAvail);
      stAvail?.setAttribute("aria-pressed", String(STATE.onlyAvail));
    };

  let sortMenuOpen = false;
    const closeSortMenu = () => {
      if (!sortMenuOpen) return false;
      sortMenuOpen = false;
      const m = document.getElementById("dl-sort-menu");
      if (m && !m.hidden) {
        m.hidden = true;
        document.getElementById("dl-sort-btn")?.setAttribute("aria-expanded", "false");
        return true;
      }
      return false;
    };

    document.addEventListener("click", (e) => {
      if (sortMenuOpen && !e.target.closest("#dl-sort-wrap")) closeSortMenu();

      const card = e.target.closest(".dl-card[data-bid]");
      if (card) {
        const cardAct = e.target.closest("[data-act]");
        if (cardAct) {
          e.stopPropagation();
          const bid = card.dataset.bid;
          if (cardAct.dataset.act === "fav") {
            toggleSetItem(STATE.favs, LS_KEYS.favs, bid);
            cardAct.classList.toggle("is-on-fav", STATE.favs.has(bid));
          } else {
            toggleSetItem(STATE.read, LS_KEYS.read, bid);
            const on = STATE.read.has(bid);
            cardAct.classList.toggle("is-on-read", on);
            card.classList.toggle("is-read-card", on);
          }
          syncCountersUI();
          if (STATE.view === "favs" || STATE.view === "read") applyFilters();
          return;
        }
        const book = getBook(card.dataset.bid);
        if (book) openBookModal(book);
        return;
      }

      if (e.target.closest("#dl-sort-btn")) {
        const m = document.getElementById("dl-sort-menu");
        if (m) {
          const nextOpen = m.hidden;
          m.hidden = !nextOpen;
          sortMenuOpen = nextOpen;
          document.getElementById("dl-sort-btn")?.setAttribute("aria-expanded", String(nextOpen));
        }
        return;
      }
      const sOpt = e.target.closest("#dl-sort-menu [data-sort]");
      if (sOpt) {
        const chosen = sOpt.dataset.sort;
        const meta = SORT_OPTS.find(o => o.v === chosen) || SORT_OPTS[0];
        STATE.sort = meta.v;
        const lbl = document.getElementById("dl-sort-lbl");
        if (lbl) lbl.textContent = meta.short;
        document.querySelectorAll("#dl-sort-menu [data-sort]").forEach(b => b.classList.toggle("is-active", b === sOpt));
        closeSortMenu();
        applyFilters();
        return;
      }

 const rstBtn = e.target.closest("[data-reset-filters]");
      if (rstBtn) {
        const clearQ = rstBtn.dataset.resetFilters === "all";
        STATE.view = "all";
        STATE.onlyAvail = false;
        STATE.ageFlt = "";
        STATE.cat = "all";
        STATE.subTopic = "";
        if (clearQ && searchInp) {
          searchInp.value = "";
          STATE.query = "";
          const clrBtn = searchInp.parentElement?.querySelector(".dl-clear-btn");
          if (clrBtn) clrBtn.hidden = true;
        }
        document.querySelectorAll("#dl-rail-nav [data-view]").forEach(b => b.classList.toggle("is-active", b.dataset.view === "all"));
        syncCatPillsUI();
        syncAvailUI();
        applyFilters();
        scrollCatalogToGridTop();
        return;
      }

      const navBtn = e.target.closest("#dl-rail-nav [data-view]");
      if (navBtn) {
        const v = navBtn.dataset.view;
        document.querySelectorAll("#dl-rail-nav [data-view]").forEach(b => b.classList.toggle("is-active", b === navBtn));
        if (v === "avail") {
          STATE.view = "all";
          STATE.onlyAvail = true;
        } else {
          STATE.view = v;
          STATE.onlyAvail = false;
        }
        syncAvailUI();
        applyFilters();
        scrollCatalogToGridTop();
        return;
      }

      if (e.target.closest("#dl-avail-toggle, #dl-sticky-avail")) {
        STATE.onlyAvail = !STATE.onlyAvail;
        syncAvailUI();
        document.querySelectorAll("#dl-rail-nav [data-view]").forEach(b => {
          b.classList.toggle("is-active", b.dataset.view === (STATE.onlyAvail && STATE.view === "all" ? "avail" : STATE.view));
        });
        applyFilters();
        scrollCatalogToGridTop();
        return;
      }

    const subBtn = e.target.closest("#dl-subtopics-track [data-subtopic]");
      if (subBtn) {
        const sk = subBtn.dataset.subtopic;
        STATE.subTopic = STATE.subTopic === sk ? "" : sk;
        applyFilters();
        const nextSub = STATE.subTopic ? document.querySelector(`#dl-subtopics-track [data-subtopic="${STATE.subTopic}"]`) : null;
        if (nextSub) centerPillInTrack(nextSub);
        scrollCatalogToGridTop();
        return;
      }

   const arrBtn = e.target.closest("#dl-cats-prev, #dl-cats-next, #dl-nav-next");
      if (arrBtn) {
        const tr = arrBtn.id === "dl-nav-next" ? rNav : cTrack;
        if (tr) {
          const dir = arrBtn.id === "dl-cats-prev" ? -1 : 1;
          tr.scrollBy({ left: dir * Math.max(160, Math.round(tr.clientWidth * 0.68)), behavior: "smooth" });
        }
        return;
      }
      const catBtn = e.target.closest("#dl-cats-track [data-cat]");
      if (catBtn) {
        const ck = catBtn.dataset.cat;
        if (ck === "all") {
          STATE.ageFlt = "";
          STATE.cat = "all";
        } else if (isAgeCatKey(ck)) {
          STATE.ageFlt = STATE.ageFlt === ck ? "" : ck;
        } else {
          STATE.cat = STATE.cat === ck ? "all" : ck;
        }
        STATE.subTopic = "";
        syncCatPillsUI();
        centerPillInTrack(catBtn);
        applyFilters();
        scrollCatalogToGridTop();
        return;
      }

      if (e.target.closest("[data-open-slip]")) { openShelfSlipModal(); return; }
      if (e.target.closest("#dl-btn-dice, #dl-orb-dice, #dl-search-dice")) { rollRandomBook(); return; }
      if (e.target.closest("#dl-btn-admin, #dl-orb-admin, [data-open-admin]")) { openAdminDrawer("add"); return; }

      if (e.target.closest("#dl-feat-open")) {
        if (STATE.featuredBook) openBookModal(STATE.featuredBook);
        else openAdminDrawer("add");
        return;
      }
     if (e.target.closest("#dl-feat-next")) { pickFeaturedBook(true); return; }
    });

  const sentinel = document.getElementById("dl-sentinel");
    if (sentinel && "IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        if (entries[0]?.isIntersecting) renderNextBatch();
      }, { rootMargin: "500px 0px" }).observe(sentinel);
    }

    let lastWinW = window.innerWidth || 0;
    let rszTimer = 0;
    window.addEventListener("resize", () => {
      const curW = window.innerWidth || 0;
      if (curW === lastWinW) return;
      lastWinW = curW;
      clearTimeout(rszTimer);
     rszTimer = setTimeout(() => {
        gridColsDirty = true;
        const grid = document.getElementById("dl-grid");
        if (!grid || !STATE.filtered.length) return;
        const nextCols = getGridCols(grid);
        gridColsDirty = false;
        if (nextCols !== gridCols) {
       gridCols = nextCols;
          rulesBreak = calcFirstBreak(nextCols, STATE.filtered.length);
          const rf = getRulesFoot();
          if (rf && rf.parentElement === grid) {
            while (STATE.renderCursor < rulesBreak && STATE.renderCursor < STATE.filtered.length) {
              renderNextBatch();
            }
            const cards = grid.querySelectorAll(".dl-card");
            if (cards.length >= rulesBreak) cards[rulesBreak - 1].after(rf);
            else grid.appendChild(rf);
          }
        }
        scheduleFillCheck();
      }, 120);
    }, { passive: true });
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        if (closeSortMenu()) return;
        if (document.getElementById("dl-reader-ov")) document.getElementById("dl-rdr-x")?.click();
        else if (document.getElementById("dl-crop-ov")) document.getElementById("dl-crp-x")?.click();
        else if (document.getElementById("dl-book-ov")) closeBookModal();
        else if (document.getElementById("dl-adm-ov")) closeAdminDrawer();
      }
    });

    if (new URL(location.href).searchParams.get("admin") === "1") {
      openAdminDrawer("add");
    }
  };

 bindShellEvents();
  loadCatalog(false);
 try {
    if (localStorage.getItem(LS_KEYS.admEm) && localStorage.getItem(LS_KEYS.admOff) !== "1") {
      scheduleIdle(async () => {
        try {
          await ensureFirebaseAdmin();
          if (!STATE.adminUser) return;
          await syncAdminPrivateNodes().catch(() => {});
          syncCountersUI();
          if (STATE.books.some(b => b.st === "hidden")) applyFilters(true);
          if (STATE.openModalBid && document.getElementById("dl-book-ov") && document.getElementById("dl-hold-box")?.hidden !== false) {
            const ob = getBook(STATE.openModalBid);
            if (ob) openBookModal(ob, lastModalFromDice, true);
          }
        } catch (e) {} finally {
          adminIdleDone = true;
          if (new URL(location.href).searchParams.has("book")) checkUrlDeepLink(true);
        }
      });
    } else {
      adminIdleDone = true;
    }
  } catch (e) { adminIdleDone = true; }
})();
