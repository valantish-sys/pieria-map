;(() => {
  "use strict";

  const CARDS_INITIAL = 6;
  const CARDS_LOAD_MORE = 10;

  const firebaseConfig = {
    apiKey: "AIzaSyCZdNDOmQr_IAFMHBP_fWsSUxutJ7uAB4k",
    authDomain: "quiz-12bf7.firebaseapp.com",
    projectId: "quiz-12bf7",
    databaseURL: "https://quiz-12bf7-default-rtdb.europe-west1.firebasedatabase.app"
  };

 const JSON_URL = "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/quiz.json";
  const REACTIONS_DB_URL = "https://blogreactions-67b67-default-rtdb.europe-west1.firebasedatabase.app";
  const QUIZ_CACHE_KEY = "dimper_stuquiz_v1";
const WALL_CACHE_KEY = "dimper_wall_ans_v2";
  const CLAPS_LOCAL_KEY = "dimper_wall_claps_v1";
  const DONE_PREFIX = "dimper_sq_done_";
  const MINE_PREFIX = "dimper_sq_mine_";

  let QUESTIONS_DB = [];
  let masterGroups = [];
  let currentList = [];
  let currentVisibleCount = CARDS_INITIAL;
  let currentSort = "recent";
  let activeSearchTerm = "";
  let activeNormTokens = [];
  let activeAgeFilter = "all";
  let todayMeta = null;
  let isRefreshingWall = false;
  let clapsRemoteAllowed = true;
  const clapsByGroup = {};

  const readLocalClaps = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(CLAPS_LOCAL_KEY) || "{}");
      return (parsed && typeof parsed === "object" && !Array.isArray(parsed)) ? parsed : {};
    } catch (e) { return {}; }
  };
  const writeLocalClap = (aid, active) => {
    try {
      const map = readLocalClaps();
      if (active) map[aid] = 1;
      else delete map[aid];
      const keys = Object.keys(map);
      if (keys.length > 400) delete map[keys[0]];
      localStorage.setItem(CLAPS_LOCAL_KEY, JSON.stringify(map));
    } catch (e) {}
  };

 const _entDec = document.createElement("textarea");
  function decodeEnt(str) {
    const s = String(str ?? "");
    if (!s.includes("&")) return s;
    _entDec.innerHTML = s;
    return _entDec.value;
  }

  function escapeHtml(unsafe) {
    return decodeEnt(unsafe)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function normGreek(str) {
    return decodeEnt(str).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ");
  }
 const LAST_AGE_KEY = "dimper_sq_last_age";
  const AGE_GROUPS_META = {
    "6-7":   { cat: "6-7",   icon: "🐣", label: "6–7 ετών",   cls: "age-jr",    speech: "Μαθητής 6 έως 7 ετών",   fallbackNum: "7" },
    "8-9":   { cat: "8-9",   icon: "🦊", label: "8–9 ετών",   cls: "age-mid",   speech: "Μαθητής 8 έως 9 ετών",   fallbackNum: "9" },
    "10-12": { cat: "10-12", icon: "🦉", label: "10–12 ετών", cls: "age-sr",    speech: "Μαθητής 10 έως 12 ετών", fallbackNum: "11" },
    "13+":   { cat: "13+",   icon: "👨‍👩‍👧", label: "13+ ετών",   cls: "age-adult", speech: "Έφηβος ή ενήλικας",      fallbackNum: "18" }
  };

  function classifyAge(rawAge) {
    const clean = String(rawAge ?? "").trim().replace(/–/g, "-");
    if (AGE_GROUPS_META[clean]) return AGE_GROUPS_META[clean];
    const n = parseInt(clean, 10);
    if (!isNaN(n) && n > 0) {
      if (n <= 7) return { cat: "6-7", icon: "🐣", label: `${n} ετών`, cls: "age-jr", speech: `Μαθητής ${n} ετών` };
      if (n <= 9) return { cat: "8-9", icon: "🦊", label: `${n} ετών`, cls: "age-mid", speech: `Μαθητής ${n} ετών` };
      if (n <= 12) return { cat: "10-12", icon: "🦉", label: `${n} ετών`, cls: "age-sr", speech: `Μαθητής ${n} ετών` };
      if (n <= 17) return { cat: "13+", icon: "🚀", label: `${n} ετών`, cls: "age-teen", speech: `Έφηβος ${n} ετών` };
      return { cat: "13+", icon: "👨‍👩‍👧", label: `Ενήλικας (${n})`, cls: "age-adult", speech: "Γονέας ή ενήλικας" };
    }
    return { cat: "6-7", icon: "👤", label: clean || "Μαθητής", cls: "age-jr", speech: "Μαθητής" };
  }

  function formatRelativeDay(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    if (isNaN(d.getTime())) return "";
    const now = new Date();
    const utcA = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    const utcB = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    const diff = Math.round((utcA - utcB) / 86400000);
    if (diff === 0) return "Σήμερα";
    if (diff === 1) return "Χθες";
    return d.toLocaleDateString("el-GR");
  }

function highlightText(text, tokens) {
    const raw = decodeEnt(text);
    if (!raw || !tokens || !tokens.length) return escapeHtml(raw);
    const chars = Array.from(raw);
    let normStr = "";
    const mapIdx = [];
    chars.forEach((ch, idx) => {
      const n = ch.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ");
      for (let k = 0; k < n.length; k++) { normStr += n[k]; mapIdx.push(idx); }
    });
    const hit = new Uint8Array(chars.length);
    tokens.forEach(tok => {
      if (!tok) return;
      let from = 0;
      while (from <= normStr.length - tok.length) {
        const pos = normStr.indexOf(tok, from);
        if (pos === -1) break;
        for (let p = pos; p < pos + tok.length; p++) hit[mapIdx[p]] = 1;
        from = pos + 1;
      }
    });
    let out = "", i = 0;
    while (i < chars.length) {
      const h = hit[i];
      let j = i + 1;
      while (j < chars.length && hit[j] === h) j++;
      const seg = escapeHtml(chars.slice(i, j).join(""));
      out += h ? `<mark class="wall-hl">${seg}</mark>` : seg;
      i = j;
    }
    return out;
  }

  const doFetch = (url, opts = {}, timeoutMs = 6500) => {
    if (typeof window._bgFetch === "function") return window._bgFetch(url, opts, timeoutMs);
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    return fetch(url, { ...opts, signal: ctrl.signal }).finally(() => clearTimeout(t));
  };

  const fetchQuestionsCached = async () => {
    try {
      const raw = sessionStorage.getItem(QUIZ_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (Date.now() - parsed.ts < 1800000) && Array.isArray(parsed.data) && parsed.data.length) {
          return parsed.data;
        }
      }
    } catch (e) {}
    const res = await doFetch(`${JSON_URL}?v=${Math.floor(Date.now() / 86400000)}`, {}, 6000);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (Array.isArray(data) && data.length) {
      try { sessionStorage.setItem(QUIZ_CACHE_KEY, JSON.stringify({ ts: Date.now(), data })); } catch (e) {}
      return data;
    }
    throw new Error("Empty quiz JSON");
  };

const hasAnyLocalPending = () => {
    try {
      const now = Date.now();
      return Object.keys(localStorage).some(k => {
        if (!k.startsWith(MINE_PREFIX)) return false;
        const arr = JSON.parse(localStorage.getItem(k) || "[]");
        return Array.isArray(arr) && arr.some(m => m && !m.approved && (now - (Number(m.timestamp) || 0) < 5 * 86400000));
      });
    } catch (e) { return false; }
  };

  const fetchAnswersLite = async () => {
    try {
      if (performance.getEntriesByType?.("navigation")?.[0]?.type === "reload" || hasAnyLocalPending()) {
        sessionStorage.removeItem(WALL_CACHE_KEY);
      } else {
        const raw = sessionStorage.getItem(WALL_CACHE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && (Date.now() - parsed.ts < 120000) && parsed.data && Object.keys(parsed.data).length > 0) {
            return parsed.data;
          }
        }
      }
    } catch (e) {}

    try { sessionStorage.removeItem("dimper_wall_ans_v1"); } catch (e) {}
    try {
      const res = await doFetch(`${firebaseConfig.databaseURL}/public_answers.json?_cb=${Date.now()}`, { cache: "no-store" }, 6500);
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === "object" && !data.error && Object.keys(data).length > 0) {
          try { sessionStorage.setItem(WALL_CACHE_KEY, JSON.stringify({ ts: Date.now(), data })); } catch (e) {}
        }
        return data || {};
      }
    } catch (e) {
      if (e?.name === "AbortError" && window._isNavLeaving?.()) throw e;
    }
    if (typeof window.ensureFirebaseLoaded === "function") {
      await window.ensureFirebaseLoaded();
      if (typeof firebase !== "undefined" && typeof firebase.database === "function") {
        const app = firebase.apps.find(a => a.name === "WallApp") || firebase.initializeApp(firebaseConfig, "WallApp");
        const snap = await app.database().ref("public_answers").once("value");
        return snap.val() || {};
      }
    }
    throw new Error("Αδυναμία ανάκτησης απαντήσεων");
  };

 const computeTodayMeta = () => {
    const today = new Date();
    const schoolYear = today.getMonth() >= 8 ? today.getFullYear() : today.getFullYear() - 1;
    const startOfSchoolYear = new Date(schoolYear, 8, 0);
    const dayOfSchoolYear = Math.floor((today - startOfSchoolYear + (startOfSchoolYear.getTimezoneOffset() - today.getTimezoneOffset()) * 60000) / 86400000);
    const safeIndex = QUESTIONS_DB.length > 0 ? (Math.max(0, dayOfSchoolYear - 1) % QUESTIONS_DB.length) : 0;
    const dayKey = `schoolYear_${schoolYear}_day_${dayOfSchoolYear}`;
    return {
      safeIndex,
      dayKey,
    doneKey: DONE_PREFIX + dayKey,
      mineKey: MINE_PREFIX + dayKey,
      subCntKey: `dimper_sq_subcnt_${dayKey}`,
      countKey: `dimper_sq_cnt3_${dayKey}`,
      qData: QUESTIONS_DB[safeIndex] || { text: "Ερώτηση της Ημέρας", emoji: "🌟" }
    };
  };

  const buildMasterGroups = (rawTree) => {
    const grouped = {};
    let totalApproved = 0;
    let globalLatestTs = 0;

    if (rawTree && typeof rawTree === "object") {
      Object.keys(rawTree).forEach(dayKey => {
        if (!dayKey.includes("day_")) return;
        const parts = dayKey.split("day_");
        const dayNum = parseInt(parts[1], 10);
        const safeDayNum = isNaN(dayNum) || dayNum < 0 ? 0 : dayNum;
        const fallbackQIndex = QUESTIONS_DB.length > 0 ? (Math.max(0, safeDayNum - 1) % QUESTIONS_DB.length) : 0;
        const dayData = rawTree[dayKey];
        if (!dayData || typeof dayData !== "object") return;

        Object.keys(dayData).forEach(uid => {
          const ans = dayData[uid];
          if (!ans || ans.status !== "approved") return;
          const actualIndex = ans.qIndex !== undefined ? ans.qIndex : fallbackQIndex;
          const ageInfo = classifyAge(ans.age);
          const cleanAns = String(ans.answer ?? "").trim();
          const ts = Number(ans.timestamp) || 0;
          if (ts > globalLatestTs) globalLatestTs = ts;
          totalApproved++;

       if (!grouped[actualIndex]) grouped[actualIndex] = [];
          const safeAid = `${dayKey}_${uid}`.replace(/[.#$[\]/]/g, "_");
          grouped[actualIndex].push({
            id: safeAid,
            age: ans.age,
            answer: cleanAns,
            timestamp: ts,
            _norm: normGreek(cleanAns),
            _ageInfo: ageInfo
          });
        });
      });
    }

 // Αναγνώριση δικών μου απαντήσεων (σε έλεγχο & ήδη εγκεκριμένων) αποκλειστικά στη συσκευή μου
    try {
      const nowTs = Date.now();
      const rawHasData = Boolean(rawTree && typeof rawTree === "object" && Object.keys(rawTree).length > 0);

      Object.keys(localStorage).forEach(lsKey => {
        if (!lsKey.startsWith(MINE_PREFIX)) return;
        const dKey = lsKey.slice(MINE_PREFIX.length);
        const rawMine = JSON.parse(localStorage.getItem(lsKey) || "[]");
        if (!Array.isArray(rawMine) || !rawMine.length) return;

        const dayNum = parseInt(dKey.split("day_")[1], 10);
        const fallbackQIdx = (QUESTIONS_DB.length > 0 && !isNaN(dayNum) && dayNum > 0)
          ? ((dayNum - 1) % QUESTIONS_DB.length)
          : 0;

        let dirty = false;
        const nextMine = [];

        rawMine.forEach((m, idx) => {
          if (!m || !m.answer) { dirty = true; return; }
          const cleanM = String(m.answer).trim();
          const qIdx = m.qIndex !== undefined ? Number(m.qIndex) : fallbackQIdx;
         const expectedAid = m.uid ? `${dKey}_${m.uid}`.replace(/[.#$[\]/]/g, "_") : "";
          const existingList = grouped[qIdx] || [];
          const subTs = Number(m.timestamp) || 0;
          const matched = (expectedAid && existingList.find(a => a.id === expectedAid))
            || existingList.find(a => !a._isMineApproved && a.answer === cleanM && (!a.timestamp || !subTs || a.timestamp >= subTs - 180000));

          if (matched) {
            matched._isMineApproved = true;
            if (!m.approved) { m.approved = 1; dirty = true; }
            if (nowTs - (Number(m.timestamp) || nowTs) < 120 * 86400000) nextMine.push(m);
            else dirty = true;
            return;
          }

          const ageMs = nowTs - (Number(m.timestamp) || 0);
          if ((m.approved && rawHasData) || (!m.approved && ageMs > 7 * 86400000)) {
            dirty = true;
            return;
          }

          nextMine.push(m);
          if (!m.approved && (dKey === todayMeta?.dayKey || ageMs < 3 * 86400000)) {
            if (!grouped[qIdx]) grouped[qIdx] = [];
            grouped[qIdx].unshift({
              id: expectedAid || `mine_${dKey}_${idx}`,
              age: m.age,
              answer: cleanM,
              timestamp: Number(m.timestamp) || nowTs,
              _norm: normGreek(cleanM),
              _ageInfo: classifyAge(m.age),
              _isMinePending: true
            });
          }
        });

        if (dirty) {
          if (nextMine.length) localStorage.setItem(lsKey, JSON.stringify(nextMine));
          else localStorage.removeItem(lsKey);
        }
      });
    } catch (e) {}

    const groups = [];
    Object.keys(grouped).forEach(qStrIndex => {
      const qIndex = parseInt(qStrIndex, 10);
      const answersArr = grouped[qIndex];
      if (!answersArr || !answersArr.length) return;
      answersArr.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
      const latestTime = answersArr[0].timestamp || 0;
      const safeQData = QUESTIONS_DB[qIndex] || (QUESTIONS_DB.length > 1 ? QUESTIONS_DB[0] : { text: "Απαντήσεις Μαθητών", emoji: "💬" });

      groups.push({
        id: String(qIndex),
        qData: safeQData,
        _normQ: normGreek(safeQData.text),
        answers: answersArr,
        latestTime,
        _hasMineApproved: answersArr.some(a => a._isMineApproved),
        _hasMinePending: answersArr.some(a => a._isMinePending)
      });
    });

  groups.sort((a, b) => b.latestTime - a.latestTime);
    return { groups, totalApproved, globalLatestTs };
  };

const refreshWallNow = async (opts = {}) => {
    if (isRefreshingWall) return;
    isRefreshingWall = true;
    const btn = document.getElementById("wall-refresh-btn");
    btn?.classList.add("is-loading");
    try { sessionStorage.removeItem(WALL_CACHE_KEY); } catch (e) {}

    try {
      const freshRaw = await fetchAnswersLite();
      const { groups, totalApproved, globalLatestTs } = buildMasterGroups(freshRaw);
      masterGroups = groups;
      renderStatsBar(totalApproved, masterGroups.length, globalLatestTs);
      const openDrawer = document.getElementById("wth-form-drawer");
      if (!opts?.keepDrawer && (!openDrawer || openDrawer.hidden)) {
        renderTodayHero();
      }
      applyWallSearch();
      if (window.activeQuestionId) {
        const activeGrp = masterGroups.find(g => g.id === window.activeQuestionId);
        if (activeGrp) renderActiveAnswersList(activeGrp);
      }
      if (navigator.vibrate) navigator.vibrate(10);
    } catch (e) {} finally {
      isRefreshingWall = false;
      document.getElementById("wall-refresh-btn")?.classList.remove("is-loading");
    }
  };

  function renderStatsBar(totalApproved, totalQuestions, latestTs) {
    const bar = document.getElementById("wall-stats-bar");
    if (!bar) return;
    const latestStr = latestTs ? formatRelativeDay(latestTs) : "—";
    bar.innerHTML =
      `<span class="wall-stat-pill">💬 <b>${totalApproved}</b> Σκέψεις Μαθητών</span>` +
      `<span class="wall-stat-pill">❓ <b>${totalQuestions}</b> Ερωτήσεις</span>` +
      `<span class="wall-stat-pill">✨ Τελευταία: <b>${escapeHtml(latestStr)}</b></span>` +
      `<button type="button" class="wall-stat-pill wall-refresh-btn" id="wall-refresh-btn" title="Έλεγχος για νέες εγκεκριμένες απαντήσεις"><span class="wr-ic">🔄</span> Ανανέωση</button>`;
    document.getElementById("wall-refresh-btn")?.addEventListener("click", refreshWallNow);
  }

  const getDailySubCount = () => {
    if (!todayMeta) return 0;
    try {
      const c = parseInt(localStorage.getItem(todayMeta.subCntKey) || "0", 10);
      if (c > 0) return c;
      return localStorage.getItem(todayMeta.doneKey) === "1" ? 1 : 0;
    } catch (e) { return 0; }
  };

  function renderTodayHero() {
    const hero = document.getElementById("wall-today-hero");
    if (!hero || !todayMeta || todayMeta.qData.emoji === "⚠️") return;

  const todayGroup = masterGroups.find(g => g.id === String(todayMeta.safeIndex));
    const ansCount = todayGroup ? todayGroup.answers.length : 0;
    const approvedCount = todayGroup ? todayGroup.answers.filter(a => !a._isMinePending).length : 0;
    const subCount = getDailySubCount();

    const statusTxt = approvedCount > 0
      ? `🔥 ${approvedCount} ${approvedCount === 1 ? "εγκεκριμένη απάντηση" : "εγκεκριμένες απαντήσεις"}`
      : "⏳ Οι πρώτες σημερινές απαντήσεις περιμένουν έγκριση!";

    const writeLabel = subCount >= 2
      ? "✅ Έστειλες 2 απαντήσεις σήμερα!"
      : (subCount === 1 ? "✅ Απάντησες σήμερα! · Γράψε 1 ακόμη" : "✍️ Γράψε κι εσύ απάντηση");
    const readBtnHtml = todayGroup
      ? `<button type="button" class="wth-btn wth-btn-read" id="wth-open-today-btn">👀 Δες τις απαντήσεις (${ansCount})</button>`
      : "";

    hero.hidden = false;
    hero.innerHTML = `
      <div class="wth-top">
        <span class="wth-badge">🌟 Η Ερώτηση της Ημέρας</span>
        <span class="wth-status">${statusTxt}</span>
      </div>
      <div class="wth-question-row">
        <span class="wth-emoji">${todayMeta.qData.emoji || "❓"}</span>
        <div class="wth-qtext">${escapeHtml(todayMeta.qData.text)}</div>
      </div>
      <div class="wth-actions">
        <button type="button" class="wth-btn wth-btn-write" id="wth-toggle-form-btn">${writeLabel}</button>
        ${readBtnHtml}
      </div>
     <div class="wth-drawer" id="wth-form-drawer" hidden>
        <div class="wth-age-header">
          <span class="wth-age-lbl">👤 Διάλεξε την ηλικία σου:</span>
          <button type="button" class="wth-close-drawer" id="wth-close-drawer-btn" title="Κλείσιμο">✕</button>
        </div>
        <div class="wth-age-pills" id="wth-age-pills" role="radiogroup" aria-label="Επιλογή ηλικιακής ομάδας">
          <button type="button" class="wth-age-chip" role="radio" aria-checked="false" data-age="6-7">🐣 6–7 ετών</button>
          <button type="button" class="wth-age-chip" role="radio" aria-checked="false" data-age="8-9">🦊 8–9 ετών</button>
          <button type="button" class="wth-age-chip" role="radio" aria-checked="false" data-age="10-12">🦉 10–12 ετών</button>
          <button type="button" class="wth-age-chip" role="radio" aria-checked="false" data-age="13+">👨‍👩‍👧 13+ ετών</button>
        </div>
        <div class="wth-txt-wrap">
          <textarea id="wth-ans-inp" class="wth-txt-inp" maxlength="500" placeholder="Γράψε εδώ τη σκέψη σου..."></textarea>
          <span class="wth-char" id="wth-char-cnt">0 / 500</span>
        </div>
        <div class="wth-privacy-note">🛡️ Γράφουμε μόνο τη σκέψη μας, χωρίς επίθετο ή προσωπικά στοιχεία.</div>
        <button type="button" class="wth-btn wth-btn-write" id="wth-submit-btn" style="width:100%;justify-content:center;">🚀 Αποστολή Απάντησης</button>
        <div class="wth-feedback" id="wth-feedback" hidden></div>
      </div>
    `;

    const drawer = document.getElementById("wth-form-drawer");
    const toggleBtn = document.getElementById("wth-toggle-form-btn");
    const closeBtn = document.getElementById("wth-close-drawer-btn");
    const readTodayBtn = document.getElementById("wth-open-today-btn");
    const agePillsWrap = document.getElementById("wth-age-pills");
    const ansInp = document.getElementById("wth-ans-inp");
    const charCnt = document.getElementById("wth-char-cnt");
    const subBtn = document.getElementById("wth-submit-btn");
    const fbBox = document.getElementById("wth-feedback");

    let selectedAge = "";
    try {
      const savedAge = localStorage.getItem(LAST_AGE_KEY) || "";
      if (AGE_GROUPS_META[savedAge]) selectedAge = savedAge;
    } catch (e) {}

    const syncAgeChips = () => {
      agePillsWrap?.querySelectorAll(".wth-age-chip").forEach(btn => {
        const on = btn.dataset.age === selectedAge;
        btn.classList.toggle("is-selected", on);
        btn.setAttribute("aria-checked", String(on));
      });
    };
    syncAgeChips();

    agePillsWrap?.addEventListener("click", (e) => {
      const chip = e.target.closest(".wth-age-chip");
      if (!chip) return;
      selectedAge = chip.dataset.age || "";
      agePillsWrap.classList.remove("needs-pick");
      fbBox.hidden = true;
      syncAgeChips();
      try { localStorage.setItem(LAST_AGE_KEY, selectedAge); } catch (err) {}
      if (navigator.vibrate) navigator.vibrate(8);
      ansInp?.focus({ preventScroll: true });
    });

    readTodayBtn?.addEventListener("click", () => window.openAnswersView(todayMeta.safeIndex));
    toggleBtn?.addEventListener("click", () => {
      const willOpen = drawer.hidden;
      drawer.hidden = !willOpen;
      fbBox.hidden = true;
      if (willOpen && !window.matchMedia?.("(pointer: coarse)").matches) {
        if (selectedAge) ansInp?.focus({ preventScroll: true });
        else agePillsWrap?.querySelector(".wth-age-chip")?.focus({ preventScroll: true });
      }
    });
    closeBtn?.addEventListener("click", () => { drawer.hidden = true; });
    ansInp?.addEventListener("input", () => { charCnt.textContent = `${ansInp.value.length} / 500`; }, { passive: true });

    subBtn?.addEventListener("click", async () => {
      if (subBtn.disabled) return;
      const txt = (ansInp.value || "").trim().slice(0, 500);

      const showFb = (msg, isErr) => {
        fbBox.textContent = decodeEnt(msg);
        fbBox.className = `wth-feedback ${isErr ? "is-err" : "is-ok"}`;
        fbBox.hidden = false;
      };

      if (getDailySubCount() >= 2) {
        showFb("🌟 Έχεις ήδη στείλει 2 υπέροχες σκέψεις σήμερα! Έλα πάλι αύριο για τη νέα ερώτηση!", false);
        return;
      }
      if (!selectedAge || !AGE_GROUPS_META[selectedAge]) {
        showFb("⚠️ Διάλεξε πρώτα την ηλικία σου πατώντας ένα από τα 4 κουμπιά!", true);
        agePillsWrap?.classList.add("needs-pick");
        agePillsWrap?.querySelector(".wth-age-chip")?.focus({ preventScroll: true });
        return;
      }
      if (!txt) {
        showFb("⚠️ Γράψε πρώτα την απάντησή σου!", true);
        ansInp.focus();
        return;
      }

      subBtn.disabled = true;
      subBtn.textContent = decodeEnt("Αποστολή... \u23F3");
      fbBox.hidden = true;

      let storedAgeVal = selectedAge;
      const fallbackAgeNum = AGE_GROUPS_META[selectedAge].fallbackNum;

      try {
        let sentOk = false;
        let createdKey = "";
        try {
          let r = await doFetch(`${firebaseConfig.databaseURL}/answers/${encodeURIComponent(todayMeta.dayKey)}.json`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              age: storedAgeVal,
              answer: txt,
              status: "pending",
              timestamp: { ".sv": "timestamp" },
              qIndex: todayMeta.safeIndex
            })
          }, 6000);
       if (!r.ok && (r.status === 400 || r.status === 401 || r.status === 403)) {
            storedAgeVal = fallbackAgeNum;
            r = await doFetch(`${firebaseConfig.databaseURL}/answers/${encodeURIComponent(todayMeta.dayKey)}.json`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                age: storedAgeVal,
                answer: txt,
                status: "pending",
                timestamp: { ".sv": "timestamp" },
                qIndex: todayMeta.safeIndex
              })
            }, 6000);
          }
          if (r.ok) {
            sentOk = true;
            const dJson = await r.json().catch(() => null);
            if (dJson?.name) createdKey = dJson.name;
          }
        } catch (e) {}

        if (!sentOk && typeof window.ensureFirebaseLoaded === "function") {
          await window.ensureFirebaseLoaded();
          const app = firebase.apps.find(a => a.name === "WallApp") || firebase.initializeApp(firebaseConfig, "WallApp");
          const pushedRef = app.database().ref(`answers/${todayMeta.dayKey}`).push();
          createdKey = pushedRef.key || "";
          try {
            await pushedRef.set({
              age: storedAgeVal,
              answer: txt,
              status: "pending",
              timestamp: firebase.database.ServerValue.TIMESTAMP,
              qIndex: todayMeta.safeIndex
            });
          } catch (permErr) {
            storedAgeVal = fallbackAgeNum;
            await pushedRef.set({
              age: storedAgeVal,
              answer: txt,
              status: "pending",
              timestamp: firebase.database.ServerValue.TIMESTAMP,
              qIndex: todayMeta.safeIndex
            });
          }
          sentOk = true;
        }
        if (!sentOk) throw new Error("Send failed");

        if (navigator.vibrate) navigator.vibrate(25);
        ansInp.value = "";
        charCnt.textContent = "0 / 500";
        const nextSubCnt = getDailySubCount() + 1;
        try {
          const prevMine = JSON.parse(localStorage.getItem(todayMeta.mineKey) || "[]");
          const nextMine = Array.isArray(prevMine) ? prevMine : [];
          nextMine.unshift({ uid: createdKey, age: storedAgeVal, answer: txt, timestamp: Date.now(), qIndex: todayMeta.safeIndex });
          localStorage.setItem(todayMeta.mineKey, JSON.stringify(nextMine.slice(0, 3)));
          localStorage.setItem(todayMeta.doneKey, "1");
          localStorage.setItem(todayMeta.subCntKey, String(nextSubCnt));
          sessionStorage.removeItem(todayMeta.countKey);
        } catch (e) {}

       refreshWallNow({ keepDrawer: true });

        toggleBtn.textContent = decodeEnt(nextSubCnt >= 2 ? "\u2705 Έστειλες 2 απαντήσεις σήμερα!" : "\u2705 Απάντησες σήμερα! \u00B7 Γράψε 1 ακόμη");
        showFb("\uD83C\uDF1F Μπράβο! Η απάντησή σου στάλθηκε και θα εμφανιστεί στον Τοίχο μόλις εγκριθεί!", false);
        setTimeout(() => {
          if (!drawer.isConnected) return;
          drawer.hidden = true;
          if (!ansInp.value.trim()) renderTodayHero();
        }, 2800);
      } catch (err) {
        showFb("\u26A0\uFE0F Υπήρξε πρόβλημα σύνδεσης. Δοκίμασε ξανά.", true);
      } finally {
        subBtn.disabled = false;
        subBtn.textContent = decodeEnt("\uD83D\uDE80 Αποστολή Απάντησης");
      }
    });
  }

  function renderGrid(groupsArray, isSearching) {
    currentList = groupsArray;
    const container = document.getElementById("q-grid-container");
    const loadMoreWrapper = document.getElementById("load-more-wrapper");
    if (!container) return;

    if (groupsArray.length === 0) {
      const emptyMsg = isSearching
        ? `😕 Δεν βρέθηκαν ερωτήσεις ή απαντήσεις για «${escapeHtml(activeSearchTerm)}».`
        : "Δεν υπάρχουν ακόμα εγκεκριμένες απαντήσεις.";
      container.innerHTML = `<p style="text-align:center;grid-column:1/-1;color:#64748b;font-weight:700;padding:18px;">${emptyMsg}</p>`;
      if (loadMoreWrapper) loadMoreWrapper.style.display = "none";
      return;
    }

    const limit = isSearching ? groupsArray.length : currentVisibleCount;
    const visibleGroups = groupsArray.slice(0, limit);
    const frag = document.createDocumentFragment();

   visibleGroups.forEach(group => {
      const isTodayQ = Boolean(todayMeta && group.id === String(todayMeta.safeIndex));
      const relDate = formatRelativeDay(group.latestTime);
      const timeDisplay = isTodayQ
        ? `<span class="q-today-tag">🌟 Σημερινή</span>`
        : (relDate ? `<span>🕒 ${relDate}</span>` : `<span>📜 Αρχείο</span>`);
    const myOwnAns = group.answers.find(a => a._isMineApproved || a._isMinePending);
      let peekAns = myOwnAns || group.answers[0];
      if (isSearching && activeNormTokens.length) {
        const matchedAns = group.answers.find(a => activeNormTokens.every(t => a._norm.includes(t)));
        if (matchedAns) peekAns = matchedAns;
      }
      const rawPeek = peekAns ? decodeEnt(peekAns.answer).replace(/\s+/g, " ").trim() : "";
      const shortPeek = rawPeek.length > 95 ? rawPeek.slice(0, 94) + "…" : rawPeek;
      const peekHtml = shortPeek
        ? `<div class="q-card-peek">${peekAns._ageInfo.icon} «${isSearching ? highlightText(shortPeek, activeNormTokens) : escapeHtml(shortPeek)}»</div>`
        : "";

      const titleHtml = isSearching
        ? highlightText(group.qData.text, activeNormTokens)
        : escapeHtml(group.qData.text);

      const mineCardPill = group._hasMineApproved
        ? `<span class="q-mine-pill">🌟 Δική σου</span>`
        : (group._hasMinePending ? `<span class="q-mine-pill is-pending">⏳ Σε έλεγχο</span>` : "");

      const card = document.createElement("div");
      card.className = `q-card${isTodayQ ? " is-today-card" : ""}${group._hasMineApproved ? " has-mine-ans" : ""}`;
      card.setAttribute("role", "button");
      card.setAttribute("tabindex", "0");
      card.onclick = () => window.openAnswersView(group.id);
      card.onkeydown = (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); window.openAnswersView(group.id); } };

      card.innerHTML = `
        <div class="q-card-top">
          <div class="q-card-emoji">${group.qData.emoji || "💬"}</div>
          <div class="q-card-badges">${mineCardPill}<div class="q-badge">💬 ${group.answers.length}</div></div>
        </div>
        <div class="q-card-title">${titleHtml}</div>
        ${peekHtml}
        <div class="q-card-time">
          ${timeDisplay}
          <span class="q-card-open-hint">Άνοιγμα ❯</span>
        </div>
      `;
      frag.appendChild(card);
    });

    container.replaceChildren(frag);

    if (!isSearching && groupsArray.length > currentVisibleCount && loadMoreWrapper) {
      loadMoreWrapper.style.display = "block";
    } else if (loadMoreWrapper) {
      loadMoreWrapper.style.display = "none";
    }
  }

 const getSortedGroups = (list) => {
    const copy = [...list];
    if (currentSort === "popular") {
      copy.sort((a, b) => (b.answers.length - a.answers.length) || (b.latestTime - a.latestTime));
    } else {
      copy.sort((a, b) => b.latestTime - a.latestTime);
    }
    return copy;
  };

  const applyWallSearch = () => {
    const searchInput = document.getElementById("search-input");
    const clearBtn = document.getElementById("wall-search-clear");
    const rawVal = searchInput ? searchInput.value : "";
    if (clearBtn) clearBtn.hidden = rawVal.length === 0;

    activeSearchTerm = rawVal.trim();
    const normQ = normGreek(activeSearchTerm);
    activeNormTokens = normQ ? normQ.split(/\s+/).filter(Boolean) : [];

    const orderedBase = getSortedGroups(masterGroups);
    if (!activeNormTokens.length) {
      renderGrid(orderedBase, false);
      return;
    }

    const filtered = orderedBase.filter(g =>
      activeNormTokens.every(tok => g._normQ.includes(tok) || g.answers.some(a => a._norm.includes(tok)))
    );
    renderGrid(filtered, true);
  };

  const bindGridControls = () => {
    const loadMoreBtn = document.getElementById("load-more-btn");
    const searchInput = document.getElementById("search-input");
    const clearBtn = document.getElementById("wall-search-clear");
    const sortBar = document.getElementById("wall-sort-bar");

    loadMoreBtn?.addEventListener("click", () => {
      currentVisibleCount += CARDS_LOAD_MORE;
      renderGrid(getSortedGroups(masterGroups), false);
    });

    sortBar?.addEventListener("click", (e) => {
      const btn = e.target.closest(".wall-sort-pill");
      if (!btn || btn.dataset.sort === currentSort) return;
      currentSort = btn.dataset.sort || "recent";
      currentVisibleCount = CARDS_INITIAL;
      sortBar.querySelectorAll(".wall-sort-pill").forEach(b => b.classList.toggle("is-active", b === btn));
      applyWallSearch();
    });

    let searchTimer = null;
    searchInput?.addEventListener("input", () => {
      if (clearBtn) clearBtn.hidden = searchInput.value.length === 0;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(applyWallSearch, 80);
    }, { passive: true });

    searchInput?.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && searchInput.value) {
        searchInput.value = "";
        applyWallSearch();
        searchInput.blur();
      } else if (e.key === "Enter" && window.matchMedia?.("(pointer: coarse)").matches) {
        searchInput.blur();
      }
    });

    clearBtn?.addEventListener("click", () => {
      if (!searchInput) return;
      searchInput.value = "";
      applyWallSearch();
      if (!window.matchMedia?.("(pointer: coarse)").matches) searchInput.focus({ preventScroll: true });
    });
  };

const isWallTtsSupported = Boolean(
    window.speechSynthesis &&
    typeof window.speechSynthesis.speak === "function" &&
    typeof window.SpeechSynthesisUtterance === "function" &&
    !/FBAN|FBAV|Instagram|Viber/i.test(navigator.userAgent)
  );
  const isDesktopChromium = /Chrome/.test(navigator.userAgent) && /Google Inc/.test(navigator.vendor) && !/Android|Mobile/i.test(navigator.userAgent);

  let ttsActive = false;
  let ttsSessionId = 0;
  let wallTtsKeepAlive = null;
  let currentFilteredAnswers = [];

  const startTtsKeepAlive = () => {
    clearInterval(wallTtsKeepAlive);
    if (!isDesktopChromium) return;
    wallTtsKeepAlive = setInterval(() => {
      if (window.speechSynthesis?.speaking) {
        if (!window.speechSynthesis.paused) {
          window.speechSynthesis.pause();
          window.speechSynthesis.resume();
        }
      } else {
        clearInterval(wallTtsKeepAlive);
      }
    }, 14000);
  };

  const stopWallTts = () => {
    ttsSessionId++;
    ttsActive = false;
    clearInterval(wallTtsKeepAlive);
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  const ttsBtn = document.getElementById("wall-tts-btn");
    if (ttsBtn) {
      ttsBtn.classList.remove("is-speaking");
      ttsBtn.textContent = decodeEnt("\uD83D\uDD0A Άκου");
    }
    document.querySelectorAll(".public-card.is-speaking-card").forEach(el => el.classList.remove("is-speaking-card"));
  };

  const pauseSchoolRadioIfPlaying = () => {
    const juke = document.getElementById("main-juke-player");
    if (juke && !juke.paused) { try { juke.pause(); } catch (e) {} }
  };

  const toggleWallTts = () => {
    if (!isWallTtsSupported) return;
    if (ttsActive) {
      stopWallTts();
      return;
    }
    const group = masterGroups.find(g => g.id === window.activeQuestionId);
    if (!group) return;

    stopWallTts();
    pauseSchoolRadioIfPlaying();
    ttsActive = true;
    const mySession = ++ttsSessionId;
  const ttsBtn = document.getElementById("wall-tts-btn");
    if (ttsBtn) {
      ttsBtn.classList.add("is-speaking");
      ttsBtn.textContent = decodeEnt("\u23F9\uFE0F Διακοπή");
    }

    const cards = Array.from(document.querySelectorAll("#active-answers-container .public-card"));
    const queue = [{ text: `Ερώτηση: ${group.qData.text}`, card: null }];
    currentFilteredAnswers.slice(0, 20).forEach((ans, idx) => {
      queue.push({ text: `${ans._ageInfo.speech} λέει: ${ans.answer}`, card: cards[idx] || null });
    });

    let step = 0;
    const speakStep = () => {
      if (!ttsActive || mySession !== ttsSessionId || step >= queue.length) {
        stopWallTts();
        return;
      }
      const item = queue[step++];
      document.querySelectorAll(".public-card.is-speaking-card").forEach(el => el.classList.remove("is-speaking-card"));
      if (item.card) {
        item.card.classList.add("is-speaking-card");
        item.card.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      const ut = new SpeechSynthesisUtterance(item.text);
      window._wallUtterance = ut;
      ut.lang = "el-GR";
      ut.onend = speakStep;
      ut.onerror = () => stopWallTts();
      window.speechSynthesis.speak(ut);
      startTtsKeepAlive();
    };
    speakStep();
  };

  const loadQuestionClaps = async (groupId) => {
    if (clapsByGroup[groupId] || !clapsRemoteAllowed) return clapsByGroup[groupId] || {};
    try {
      const r = await doFetch(`${REACTIONS_DB_URL}/reactions/wall_q_${encodeURIComponent(groupId)}.json`, {}, 3500);
      if (r.ok) {
        const data = await r.json();
        clapsByGroup[groupId] = (data && typeof data === "object" && !data.error) ? data : {};
      } else {
        clapsByGroup[groupId] = {};
      }
    } catch (e) {
      clapsByGroup[groupId] = {};
    }
    return clapsByGroup[groupId];
  };

  const renderActiveAnswersList = (group) => {
    const ansContainer = document.getElementById("active-answers-container");
    const filterWrap = document.getElementById("wall-age-filters");
    if (!ansContainer) return;

    stopWallTts();

   const mineRank = (x) => (x._isMinePending ? 2 : (x._isMineApproved ? 1 : 0));
    let ordered = [...group.answers];
    ordered.sort((a, b) => {
      if (activeNormTokens.length) {
        const aHit = activeNormTokens.every(t => a._norm.includes(t)) ? 1 : 0;
        const bHit = activeNormTokens.every(t => b._norm.includes(t)) ? 1 : 0;
        if (bHit !== aHit) return bHit - aHit;
      }
      const mDiff = mineRank(b) - mineRank(a);
      if (mDiff !== 0) return mDiff;
      return (b.timestamp || 0) - (a.timestamp || 0);
    });

    const counts = { all: ordered.length, "6-7": 0, "8-9": 0, "10-12": 0, "13+": 0 };
    ordered.forEach(a => { counts[a._ageInfo.cat] = (counts[a._ageInfo.cat] || 0) + 1; });

    if (activeAgeFilter !== "all" && !counts[activeAgeFilter]) activeAgeFilter = "all";

    if (filterWrap) {
      const pills = [
        { k: "all", lbl: `✨ Όλες (${counts.all})` },
        { k: "6-7", lbl: `🐣 6–7 ετών (${counts["6-7"]})` },
        { k: "8-9", lbl: `🦊 8–9 ετών (${counts["8-9"]})` },
        { k: "10-12", lbl: `🦉 10–12 ετών (${counts["10-12"]})` }
      ];
      if (counts["13+"] > 0) pills.push({ k: "13+", lbl: `👨‍👩‍👧 13+ (${counts["13+"]})` });

      filterWrap.innerHTML = pills
        .filter(p => p.k === "all" || counts[p.k] > 0)
        .map(p => `<button type="button" class="wall-age-pill${activeAgeFilter === p.k ? " is-active" : ""}" data-acat="${p.k}">${p.lbl}</button>`)
        .join("");
    }

    currentFilteredAnswers = activeAgeFilter === "all"
      ? ordered
      : ordered.filter(a => a._ageInfo.cat === activeAgeFilter);

 const localClaps = readLocalClaps();
    const remoteMap = clapsByGroup[group.id] || {};

    const formatClapBtnInner = (cnt) => `👏 <span>Μπράβο!</span>${cnt > 0 ? ` <b class="clap-num">${cnt}</b>` : ""}`;

 const frag = document.createDocumentFragment();
    currentFilteredAnswers.forEach(ans => {
      const div = document.createElement("div");
      div.className = `public-card ${ans._ageInfo.cls}${ans._isMinePending ? " is-mine-pending" : ""}${ans._isMineApproved ? " is-mine-approved" : ""}`;
      const bodyHtml = activeNormTokens.length
        ? highlightText(ans.answer, activeNormTokens)
        : escapeHtml(ans.answer);

      const isClapped = Boolean(localClaps[ans.id]);
      const remoteCnt = Math.max(0, Number(remoteMap[ans.id]) || 0);
      const displayCnt = Math.max(remoteCnt, isClapped ? 1 : 0);
      const clapBtnHtml = `<button type="button" class="public-clap-btn${isClapped ? " is-clapped" : ""}" data-aid="${escapeHtml(ans.id)}" aria-pressed="${isClapped}">${formatClapBtnInner(displayCnt)}</button>`;
      const rightHeadHtml = ans._isMinePending
        ? `<span class="mine-pending-pill" title="Ορατή μόνο σε εσένα μέχρι να την εγκρίνουν οι δάσκαλοι">⏳ Η δική σου · Σε έλεγχο</span>`
        : (ans._isMineApproved
            ? `<div class="public-head-actions"><span class="mine-approved-pill" title="Ορατό μόνο στη δική σου συσκευή">🌟 Η δική σου απάντηση!</span>${clapBtnHtml}</div>`
            : clapBtnHtml);

      div.innerHTML = `
        <div class="public-card-head">
          <span class="public-age">${ans._ageInfo.icon} ${escapeHtml(ans._ageInfo.label)}</span>
          ${rightHeadHtml}
        </div>
        <div class="public-text">${bodyHtml}</div>
      `;
      frag.appendChild(div);
    });
    ansContainer.replaceChildren(frag);

    if (!clapsByGroup[group.id]) {
      const requestedId = group.id;
      loadQuestionClaps(requestedId).then((fetchedMap) => {
        if (window.activeQuestionId !== requestedId || !fetchedMap) return;
        const freshLocal = readLocalClaps();
        ansContainer.querySelectorAll(".public-clap-btn[data-aid]").forEach(btn => {
          const aid = btn.dataset.aid;
          const cnt = Math.max(Number(fetchedMap[aid]) || 0, freshLocal[aid] ? 1 : 0);
          btn.innerHTML = formatClapBtnInner(cnt);
        });
      });
    }
  };

 let boardOverlay = null;
  let boardIdx = 0;
  let wallIgnorePop = 0;

  const closeBoardMode = (fromPop = false) => {
    if (!boardOverlay || !boardOverlay.classList.contains("is-open")) return;
    stopWallTts();
    boardOverlay.classList.remove("is-open");
    document.body.style.removeProperty("overflow");
    if (fromPop !== true && window.history.state?._wallStep === "board") {
      wallIgnorePop++;
      try { window.history.back(); } catch (e) { wallIgnorePop = Math.max(0, wallIgnorePop - 1); }
    }
  };

  const openBoardMode = () => {
    const group = masterGroups.find(g => g.id === window.activeQuestionId);
    if (!group || !currentFilteredAnswers.length) return;
    stopWallTts();

    if (!boardOverlay) {
      boardOverlay = document.createElement("div");
      boardOverlay.id = "wall-board-overlay";
      boardOverlay.innerHTML = `
        <div class="wb-card" role="dialog" aria-modal="true" aria-label="Προβολή Πίνακα Τάξης">
          <button type="button" class="wb-close" aria-label="Κλείσιμο">&times;</button>
          <div class="wb-q" id="wb-q"></div>
          <div class="wb-meta" id="wb-meta"></div>
          <div class="wb-ans" id="wb-ans"></div>
          <div class="wb-controls">
            <button type="button" class="wb-btn" id="wb-prev">❮ Προηγούμενη</button>
            <button type="button" class="wb-btn wb-speak" id="wb-speak">🔊 Εκφώνηση</button>
            <button type="button" class="wb-btn" id="wb-next">Επόμενη ❯</button>
          </div>
        </div>
      `;
      boardOverlay.addEventListener("click", (e) => {
        if (e.target === boardOverlay || e.target.closest(".wb-close")) closeBoardMode();
      });
      boardOverlay.querySelector("#wb-prev").addEventListener("click", () => {
        if (boardIdx > 0) { boardIdx--; syncBoardSlide(); }
      });
      boardOverlay.querySelector("#wb-next").addEventListener("click", () => {
        if (boardIdx < currentFilteredAnswers.length - 1) { boardIdx++; syncBoardSlide(); }
      });
   const wbSpeakBtn = boardOverlay.querySelector("#wb-speak");
      if (!isWallTtsSupported) wbSpeakBtn.hidden = true;
      wbSpeakBtn.addEventListener("click", () => {
        if (!isWallTtsSupported) return;
        stopWallTts();
        pauseSchoolRadioIfPlaying();
        const item = currentFilteredAnswers[boardIdx];
        if (!item) return;
        const ut = new SpeechSynthesisUtterance(`${item._ageInfo.speech} λέει: ${item.answer}`);
        window._wallUtterance = ut;
        ut.lang = "el-GR";
        ut.onend = () => clearInterval(wallTtsKeepAlive);
        ut.onerror = () => clearInterval(wallTtsKeepAlive);
        window.speechSynthesis.speak(ut);
        startTtsKeepAlive();
      });
      document.addEventListener("keydown", (e) => {
        if (!boardOverlay?.classList.contains("is-open")) return;
        if (e.key === "Escape") closeBoardMode();
        else if (e.key === "ArrowLeft" && boardIdx > 0) { boardIdx--; syncBoardSlide(); }
        else if (e.key === "ArrowRight" && boardIdx < currentFilteredAnswers.length - 1) { boardIdx++; syncBoardSlide(); }
      });
      document.body.appendChild(boardOverlay);
    }

    boardIdx = 0;
    syncBoardSlide();
    boardOverlay.classList.add("is-open");
    document.body.style.setProperty("overflow", "hidden", "important");
    try { window.history.pushState({ ...(window.history.state || {}), _wallStep: "board" }, ""); } catch (e) {}
  };

 function syncBoardSlide() {
    const group = masterGroups.find(g => g.id === window.activeQuestionId);
    const ans = currentFilteredAnswers[boardIdx];
    if (!boardOverlay || !group || !ans) return;
    stopWallTts();
    boardOverlay.querySelector("#wb-q").textContent = decodeEnt(`${group.qData.emoji || "\uD83C\uDF1F"} ${group.qData.text}`);
    boardOverlay.querySelector("#wb-meta").textContent = decodeEnt(`${ans._ageInfo.icon} ${ans._ageInfo.label}  \u00B7  Απάντηση ${boardIdx + 1} από ${currentFilteredAnswers.length}`);
    boardOverlay.querySelector("#wb-ans").textContent = decodeEnt(`\u00AB${ans.answer}\u00BB`);
    boardOverlay.querySelector("#wb-prev").disabled = boardIdx <= 0;
    boardOverlay.querySelector("#wb-next").disabled = boardIdx >= currentFilteredAnswers.length - 1;
  }

  const stepActiveQuestion = (dir) => {
    const navPool = currentList.length ? currentList : masterGroups;
    if (navPool.length <= 1) return;
    const idx = navPool.findIndex(g => g.id === window.activeQuestionId);
    if (idx === -1) return;
    const nextGroup = navPool[(idx + dir + navPool.length) % navPool.length];
    if (nextGroup) window.openAnswersView(nextGroup.id, true);
  };

window.openAnswersView = (qIndex, isInternalStep = false) => {
    const targetId = String(qIndex);
    const group = masterGroups.find(g => g.id === targetId);
    if (!group) return;

    const viewGrid = document.getElementById("view-grid");
    const viewAnswers = document.getElementById("view-answers");
    const wasInGrid = viewGrid && viewGrid.style.display !== "none";

    if (wasInGrid) {
      window.savedScrollY = window.scrollY || document.documentElement.scrollTop;
    }

    window.activeQuestionId = targetId;
    activeAgeFilter = "all";

    if (viewGrid) viewGrid.style.display = "none";
    if (viewAnswers) {
      viewAnswers.style.display = "block";
      const rTop = viewAnswers.getBoundingClientRect().top;
      if (!isInternalStep || rTop < -20 || rTop > window.innerHeight * 0.6) {
        viewAnswers.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }

    if (wasInGrid) {
      try { window.history.pushState({ ...(window.history.state || {}), _wallStep: "ans" }, ""); } catch (e) {}
    }

  document.getElementById("active-q-emoji").textContent = decodeEnt(group.qData.emoji || "\uD83D\uDCAC");
    document.getElementById("active-q-text").textContent = decodeEnt(group.qData.text);

    const navPool = currentList.length ? currentList : masterGroups;
    const posIdx = navPool.findIndex(g => g.id === targetId);
    const posEl = document.getElementById("wall-q-pos");
    const prevBtn = document.getElementById("wall-prev-q");
    const nextBtn = document.getElementById("wall-next-q");
    if (posEl) posEl.textContent = posIdx !== -1 ? `${posIdx + 1} / ${navPool.length}` : "";
    if (prevBtn) prevBtn.disabled = navPool.length <= 1;
    if (nextBtn) nextBtn.disabled = navPool.length <= 1;

    renderActiveAnswersList(group);
  };

  window.goBack = (fromPop = false) => {
    stopWallTts();
    if (boardOverlay?.classList.contains("is-open")) closeBoardMode(true);
    if (!window.activeQuestionId) return;
    window.activeQuestionId = null;

    if (fromPop !== true && window.history.state?._wallStep === "ans") {
      wallIgnorePop++;
      try { window.history.back(); } catch (e) { wallIgnorePop = Math.max(0, wallIgnorePop - 1); }
    }

    const viewAnswers = document.getElementById("view-answers");
    const viewGrid = document.getElementById("view-grid");
    if (viewAnswers) viewAnswers.style.display = "none";
    if (viewGrid) viewGrid.style.display = "";

    if (window.savedScrollY !== undefined) {
      setTimeout(() => {
        window.scrollTo({ top: window.savedScrollY, behavior: "instant" });
      }, 10);
    }
  };

  const bindAnswersControls = () => {
    const ttsBtn = document.getElementById("wall-tts-btn");
    if (ttsBtn && !isWallTtsSupported) ttsBtn.hidden = true;

    document.getElementById("wall-prev-q")?.addEventListener("click", () => stepActiveQuestion(-1));
    document.getElementById("wall-next-q")?.addEventListener("click", () => stepActiveQuestion(1));
    ttsBtn?.addEventListener("click", toggleWallTts);
    document.getElementById("wall-board-btn")?.addEventListener("click", openBoardMode);

    document.getElementById("wall-age-filters")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".wall-age-pill");
      if (!btn) return;
      activeAgeFilter = btn.dataset.acat || "all";
      const group = masterGroups.find(g => g.id === window.activeQuestionId);
      if (group) renderActiveAnswersList(group);
    });

    // 1 κοινός ακροατής (Event Delegation) για όλα τα κουμπιά «👏 Μπράβο!»
    document.getElementById("active-answers-container")?.addEventListener("click", (e) => {
      const btn = e.target.closest(".public-clap-btn[data-aid]");
      if (!btn || !window.activeQuestionId) return;
      const aid = btn.dataset.aid;
      const grpId = window.activeQuestionId;
      if (!clapsByGroup[grpId]) clapsByGroup[grpId] = {};

      const wasClapped = btn.classList.contains("is-clapped");
      const nextClapped = !wasClapped;
      const prevCnt = Math.max(0, Number(clapsByGroup[grpId][aid]) || (wasClapped ? 1 : 0));
      const nextCnt = Math.max(0, prevCnt + (nextClapped ? 1 : -1));

      clapsByGroup[grpId][aid] = nextCnt;
      writeLocalClap(aid, nextClapped);
      btn.classList.toggle("is-clapped", nextClapped);
      btn.setAttribute("aria-pressed", String(nextClapped));
      btn.innerHTML = `👏 <span>Μπράβο!</span>${nextCnt > 0 ? ` <b class="clap-num">${nextCnt}</b>` : ""}`;
      btn.classList.remove("just-popped");
      void btn.offsetWidth;
      if (nextClapped) {
        btn.classList.add("just-popped");
        if (navigator.vibrate) navigator.vibrate(10);
      }

      if (clapsRemoteAllowed) {
        fetch(`${REACTIONS_DB_URL}/reactions/wall_q_${encodeURIComponent(grpId)}/${encodeURIComponent(aid)}.json`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nextCnt)
        }).then(r => { if (!r.ok) clapsRemoteAllowed = false; }).catch(() => {});
      }
    });

    const viewAnswers = document.getElementById("view-answers");
    let sx = 0, sy = 0;
    viewAnswers?.addEventListener("touchstart", (e) => {
      if (
        e.touches.length !== 1 ||
        (window.visualViewport && window.visualViewport.scale > 1.01) ||
        e.target.closest(".wall-age-filters, button, input, textarea")
      ) {
        sx = 0;
        return;
      }
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    }, { passive: true });
    viewAnswers?.addEventListener("touchmove", (e) => {
      if (e.touches.length > 1) sx = 0;
    }, { passive: true });
    viewAnswers?.addEventListener("touchend", (e) => {
      if (!sx || e.changedTouches.length !== 1) return;
      if (
        (window.visualViewport && window.visualViewport.scale > 1.01) ||
        (window.getSelection && window.getSelection().toString().trim().length > 0)
      ) {
        sx = 0;
        return;
      }
      const dx = sx - e.changedTouches[0].clientX;
      const dy = sy - e.changedTouches[0].clientY;
      sx = 0;
      if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 2) {
        stepActiveQuestion(dx > 0 ? 1 : -1);
      }
    }, { passive: true });

    window.addEventListener("popstate", () => {
      if (wallIgnorePop > 0) {
        wallIgnorePop--;
        return;
      }
      if (boardOverlay?.classList.contains("is-open")) {
        closeBoardMode(true);
        return;
      }
      if (window.activeQuestionId) {
        window.goBack(true);
      }
    });
    window.addEventListener("pagehide", stopWallTts);
    document.addEventListener("visibilitychange", () => { if (document.hidden) stopWallTts(); });
  };

const injectWallUxStyles = () => {
    if (document.getElementById("wall-ux-upgrade-css")) return;
    const st = document.createElement("style");
    st.id = "wall-ux-upgrade-css";
    st.textContent = `
      .wth-age-header { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px; }
      .wth-age-lbl { font-size:0.86rem; font-weight:800; color:#1e293b; }
      .wth-age-pills { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:8px; margin-bottom:10px; padding:3px; border-radius:14px; }
      @media (min-width:600px) { .wth-age-pills { grid-template-columns:repeat(4,minmax(0,1fr)); } }
      .wth-age-pills.needs-pick { outline:2px dashed #ef4444; outline-offset:2px; }
      #wall-today-hero .wth-age-chip {
        appearance:none; min-height:44px; padding:8px 10px; border-radius:12px;
        border:1.5px solid #cbd5e1; background:#ffffff; color:#1e293b;
        font-family:inherit; font-size:0.86rem; font-weight:800; cursor:pointer;
        display:inline-flex; align-items:center; justify-content:center; gap:5px;
        touch-action:manipulation; -webkit-tap-highlight-color:transparent;
      }
      #wall-today-hero .wth-age-chip.is-selected {
        background:#0284c7; border-color:#0369a1; color:#ffffff;
      }
      .q-card-badges { display:inline-flex; align-items:center; gap:6px; flex-wrap:wrap; justify-content:flex-end; }
      #q-grid-container .q-card.has-mine-ans { border-color:#f59e0b; }
      .q-mine-pill {
        display:inline-flex; align-items:center; gap:3px; padding:3px 9px; border-radius:999px;
        background:#fef3c7; border:1px solid #f59e0b; color:#92400e; font-size:0.74rem; font-weight:800;
      }
      .q-mine-pill.is-pending { background:#f1f5f9; border-color:#94a3b8; color:#475569; }
      #active-answers-container .public-card.is-mine-approved { background:#fffdf5; border-color:#f59e0b; }
      #active-answers-container .public-card.is-mine-approved .public-card-head { flex-wrap:wrap; gap:6px; }
      .public-head-actions { display:inline-flex; align-items:center; flex-wrap:wrap; gap:6px; margin-left:auto; }
      .mine-approved-pill {
        display:inline-flex; align-items:center; gap:4px; padding:4px 10px; border-radius:999px;
        background:#fef3c7; border:1.5px solid #f59e0b; color:#92400e; font-size:0.76rem; font-weight:800;
      }
      html.a11y-contrast .wth-age-chip { background:#0f172a !important; border-color:#facc15 !important; color:#facc15 !important; }
      html.a11y-contrast .wth-age-chip.is-selected,
      html.a11y-contrast .mine-approved-pill,
      html.a11y-contrast .q-mine-pill { background:#facc15 !important; border-color:#facc15 !important; color:#0f172a !important; }
    `;
    document.head.appendChild(st);
  };

  const bootWall = async () => {
    if (!document.getElementById("q-grid-container")) return;
    injectWallUxStyles();
    bindGridControls();
    bindAnswersControls();
    try {
      const [qRes, ansRes] = await Promise.allSettled([fetchQuestionsCached(), fetchAnswersLite()]);

      QUESTIONS_DB = qRes.status === "fulfilled"
        ? qRes.value
        : [{ text: "Σφάλμα φόρτωσης ερωτήσεων. Ανανεώστε.", emoji: "⚠️" }];

      todayMeta = computeTodayMeta();

      if (ansRes.status !== "fulfilled") throw ansRes.reason || new Error("Σφάλμα δικτύου");

      const { groups, totalApproved, globalLatestTs } = buildMasterGroups(ansRes.value);
      masterGroups = groups;

      renderStatsBar(totalApproved, masterGroups.length, globalLatestTs);
      renderTodayHero();
      applyWallSearch();
    } catch (error) {
      if (error?.name === "AbortError" && window._isNavLeaving?.()) return;
      console.error("Σφάλμα Τοίχου:", error);
      const container = document.getElementById("q-grid-container");
      if (container) {
        container.innerHTML = `<p style="color:#b91c1c;text-align:center;padding:20px;font-weight:800;grid-column:1/-1;">⚠️ Αδυναμία φόρτωσης του Τοίχου. Ελέγξτε τη σύνδεσή σας και ανανεώστε τη σελίδα.</p>`;
      }
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootWall, { once: true });
  } else {
    bootWall();
  }
})();
