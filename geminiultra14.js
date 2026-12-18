(() => {
  'use strict';

  // 1. Ασπίδα Crawlers / PageSpeed (χωρίς navigator.webdriver ώστε να δουλεύει σε τοπικές δοκιμές IDE)
  const isBot = /bot|crawler|spider|lighthouse|pagespeed|gtmetrix|ptst|headless|chrome-lighthouse/i.test(navigator.userAgent);
  if (isBot || window.__schoolChatInitialized) return;
  window.__schoolChatInitialized = true;

  const CONFIG = {
    WORKER_URL: 'https://school-chat-bot.valantish.workers.dev/',
    WORKER_ORIGIN: 'https://school-chat-bot.valantish.workers.dev',
    SESSION_KEY: 'school_chat_history',
    MAX_INPUT_CHARS: 500,
    MAX_HISTORY_CHARS: 7000
  };

  const DOM = {
    widget: null,
    window: null,
    closeBtn: null,
    clearBtn: null,
    input: null,
    micBtn: null,
    sendBtn: null,
    messagesBox: null,
    testFab: null
  };

  let conversationHistory = [];
  let isWaitingForResponse = false;
  let isChatOpen = false;
  let domMounted = false;
  let preconnected = false;
  let activeRequest = null;
  let stopMicRecording = null;
  let isPageUnloading = false;
  let vvBound = false;
  let vvRaf = 0;
  let wasKeyboardOpen = false;
 let localHistoryArmed = false;
  let ignoreLocalPop = false;
  let lastTriggerEl = null;
 let openFocusTimer = 0;
  let interruptedTurn = null;
  let lastMsgBoxH = 0;
  let baseViewportH = Math.max(window.innerHeight || 0, window.visualViewport?.height || 0);
  const SUPPORTS_FIELD_SIZING = typeof CSS !== 'undefined' && Boolean(CSS.supports?.('field-sizing', 'content'));

  const apiListeners = { ready: [], open: [], close: [] };
  const fireApiEvent = (evt) => {
    (apiListeners[evt] || []).forEach((fn) => {
      try { fn(); } catch (e) {}
    });
    document.dispatchEvent(new CustomEvent(`tidioChat-${evt}`));
  };

function recoverInterruptedTurn() {
    if (!interruptedTurn || isPageUnloading) return;
    if (window._isNavLeaving?.()) {
      setTimeout(recoverInterruptedTurn, 350);
      return;
    }
    const { userMsgEl, rawText } = interruptedTurn;
    interruptedTurn = null;
    document.getElementById('typing-indicator')?.remove();
    if (userMsgEl?.parentNode) userMsgEl.remove();
    if (conversationHistory.length > 0 && conversationHistory[conversationHistory.length - 1].role === 'user') {
      conversationHistory.pop();
      saveSession();
    }
    if (DOM.input && !DOM.input.value.trim()) {
      DOM.input.value = rawText;
      adjustInputHeight(DOM.input);
    }
  }

  let unloadResetTimer = null;
  window.addEventListener('beforeunload', () => {
    isPageUnloading = true;
    clearTimeout(unloadResetTimer);
    unloadResetTimer = setTimeout(() => {
      isPageUnloading = false;
      recoverInterruptedTurn();
    }, 2500);
  });
  window.addEventListener('focus', () => {
    clearTimeout(unloadResetTimer);
    isPageUnloading = false;
    setTimeout(recoverInterruptedTurn, 80);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (stopMicRecording) stopMicRecording();
    } else {
      clearTimeout(unloadResetTimer);
      isPageUnloading = false;
      setTimeout(recoverInterruptedTurn, 80);
    }
  });
  window.addEventListener('pagehide', () => {
    isPageUnloading = true;
    if (stopMicRecording) stopMicRecording();
  });
 window.addEventListener('pageshow', (e) => {
    clearTimeout(unloadResetTimer);
    isPageUnloading = false;
    if (e.persisted) {
      if (activeRequest) {
        try { activeRequest.abort(); } catch (err) {}
        activeRequest = null;
      }
      isWaitingForResponse = false;
      interruptedTurn = null;
      if (DOM.input) DOM.input.readOnly = false;
      if (DOM.sendBtn) DOM.sendBtn.disabled = false;
      if (DOM.micBtn) DOM.micBtn.disabled = false;
      document.getElementById('typing-indicator')?.remove();
      if (domMounted) loadInitialMessages();
      if (isChatOpen && (isTouchDevice() || !window._modalBackGuard)) {
        localHistoryArmed = false;
        closeChat(true);
      }
    }
  });
  window._onPageExit?.((isFinal) => {
    if (isFinal) {
      isPageUnloading = true;
      if (stopMicRecording) stopMicRecording();
    }
  });

  function isTouchDevice() {
    if (window.matchMedia) {
      if (window.matchMedia('(pointer: fine)').matches) return false;
      if (window.matchMedia('(pointer: coarse)').matches) return true;
    }
    return navigator.maxTouchPoints > 0;
  }

  function preconnectWorkerOnce() {
    if (preconnected) return;
    preconnected = true;
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = CONFIG.WORKER_ORIGIN;
    link.crossOrigin = 'anonymous';
    document.head?.appendChild(link);
  }

  // --- 2. ΕΝΣΩΜΑΤΩΜΕΝΟΣ SAFE MARKDOWN PARSER (Αντικαθιστά marked + DOMPurify) ---
  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const escapeHtml = (s) => String(s || '').replace(/[&<>"']/g, (c) => ESC_MAP[c]);

function buildSafeAnchor(rawHref, rawLabel) {
    let hrefStr = String(rawHref || '').trim();
    if (/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(hrefStr)) {
      hrefStr = `mailto:${hrefStr}`;
    } else if (/^(?:\+30[\s.-]?)?23510[\s.-]?\d{5}$/.test(hrefStr)) {
      const digits = hrefStr.replace(/[^\d+]/g, '');
      hrefStr = digits.startsWith('+') ? `tel:${digits}` : `tel:+30${digits}`;
    } else if (!/^(?:https?:|mailto:|tel:|\/|#)/i.test(hrefStr)) {
      hrefStr = `https://${hrefStr}`;
    }

    let displayLabel = String(rawLabel || '').replace(/\*\*/g, '').trim() || hrefStr;
    if (displayLabel === rawHref && displayLabel.includes('%')) {
      try { displayLabel = decodeURIComponent(displayLabel); } catch (e) {}
    }

    try {
      const u = new URL(hrefStr, window.location.origin);
      if (!/^(https?:|mailto:|tel:)$/i.test(u.protocol)) return escapeHtml(displayLabel);
      const isHttp = u.protocol === 'http:' || u.protocol === 'https:';
      const isInternal = isHttp && (
        u.hostname === window.location.hostname ||
        u.hostname === 'dimperist.blogspot.com'
      );

      if (isInternal && u.protocol === 'http:' && (u.hostname === 'dimperist.blogspot.com' || window.location.protocol === 'https:')) {
        u.protocol = 'https:';
      }
      if (isInternal && /(?:^|[?&])m=1(?:&|$)/.test(window.location.search) && !u.searchParams.has('m')) {
        u.searchParams.set('m', '1');
      }

      const attrs = isInternal
        ? ' class="chat-md-link is-internal"'
        : (isHttp ? ' target="_blank" rel="noopener noreferrer" class="chat-md-link"' : ' class="chat-md-link"');
      return `<a href="${escapeHtml(u.href)}"${attrs}>${escapeHtml(displayLabel)}</a>`;
    } catch (e) {
      return escapeHtml(displayLabel);
    }
  }

  function renderSafeMarkdown(rawText) {
    if (!rawText) return '';
    const tokens = [];
    const putToken = (html) => {
      const id = tokens.length;
      tokens.push(html);
      return `\uE000${id}\uE001`;
    };

    let text = String(rawText).replace(/\r\n?/g, '\n');

    // 1. Προστασία inline code
    text = text.replace(/`([^`\n]+)`/g, (_, code) => putToken(`<code>${escapeHtml(code)}</code>`));

// 2. Markdown links [κείμενο](url) & <https://...>
    text = text.replace(
      /\[([^\]]+)\]\(((?:https?:\/\/|www\.|mailto:|tel:|\/|#|[a-z0-9._%+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}|(?:\+30[\s.-]?)?23510[\s.-]?\d{5}\b|(?:[a-z0-9-]+\.)+(?:gr|com|org|eu|net|edu)\b)(?:[^\s()]|\([^\s()]*\))*)\)/gi,
      (_, lbl, url) => putToken(buildSafeAnchor(url, lbl))
    );
    text = text.replace(/<(https?:\/\/[^\s<>]+)>/gi, (_, url) => putToken(buildSafeAnchor(url, url)));

    // 3. Γυμνά URLs (https://, http://, www., *.sch/gov/edu.gr, *.blogspot.com & sites.google.com)
    const tokenizeRawUrl = (rawUrl) => {
      let url = rawUrl;
      let tail = '';
      while (/[.,;:!?·*)]$/.test(url)) {
        const lastCh = url.slice(-1);
        if (lastCh === ')') {
          const opens = (url.match(/\(/g) || []).length;
          const closes = (url.match(/\)/g) || []).length;
          if (closes <= opens) break;
        }
        tail = lastCh + tail;
        url = url.slice(0, -1);
      }
      return putToken(buildSafeAnchor(url, url)) + tail;
    };
    text = text.replace(/https?:\/\/[^\s<>"'«»[\]]+/gi, tokenizeRawUrl);
    text = text.replace(
      /(^|[\s(«"':*])((?:www\.(?:[a-z0-9-]+\.)+[a-z]{2,}|(?:[a-z0-9-]+\.)+(?:sch|gov|edu)\.gr|[a-z0-9-]+\.blogspot\.com|sites\.google\.com\/view\/[a-z0-9_-]+)[^\s<>"'«»[\]]*)/gi,
      (_, pre, wUrl) => pre + tokenizeRawUrl(wUrl)
    );
    // 4. Emails & τηλέφωνο σχολείου (23510...)
    text = text.replace(
      /\b([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g,
      (_, mail) => putToken(buildSafeAnchor(`mailto:${mail}`, mail))
    );
    text = text.replace(
      /(?:^|[^\d])((?:\+30\s?)?23510[\s.-]?\d{5})\b/g,
      (full, phone) => {
        const lead = full.slice(0, full.length - phone.length);
        const digits = phone.replace(/[^\d+]/g, '');
        const telHref = digits.startsWith('+') ? `tel:${digits}` : `tel:+30${digits}`;
        return lead + putToken(buildSafeAnchor(telHref, phone));
      }
    );

    // 5. Strict HTML Escape σε όλο το υπόλοιπο κείμενο
    text = escapeHtml(text);

  const formatInline = (lineStr) => lineStr
      .replace(/\*\*\*(?=\S)([^\n]*?\S)\*\*\*/g, '<strong><em>$1</em></strong>')
      .replace(/\*\*(?=\S)([^\n]*?\S)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[\s(«"'])__([^\s_][^\n_]*?)__(?=$|[\s.,;:!?)»"'])/g, '$1<strong>$2</strong>')
      .replace(/(^|[\s(«"'])\*([^\s*][^\n*]*?)\*(?=$|[\s.,;:!?)»"'])/g, '$1<em>$2</em>');

    // 6. Δόμηση παραγράφων και λιστών
    const lines = text.split('\n');
    const out = [];
    let paraLines = [];
    let listType = null;

    const flushPara = () => {
      if (paraLines.length) {
        out.push(`<p>${paraLines.join('<br>')}</p>`);
        paraLines = [];
      }
    };
    const closeList = () => {
      if (listType) {
        out.push(`</${listType}>`);
        listType = null;
      }
    };

   for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (!trimmed) {
        flushPara();
        if (listType) {
          let nextNonEmpty = '';
          for (let j = i + 1; j < lines.length; j++) {
            nextNonEmpty = lines[j].trim();
            if (nextNonEmpty) break;
          }
          const continuesSameList = listType === 'ol'
            ? /^\d+[.)]\s+/.test(nextNonEmpty)
            : /^(?:[*•+\-]|–|—)\s+/.test(nextNonEmpty);
          if (!continuesSameList) closeList();
        }
        continue;
      }

      const hMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
      if (hMatch) {
        flushPara();
        closeList();
        out.push(`<p><strong>${formatInline(hMatch[1])}</strong></p>`);
        continue;
      }

      const ulMatch = trimmed.match(/^(?:[*•+\-]|–|—)\s+(.+)$/);
      if (ulMatch) {
        flushPara();
        if (listType !== 'ul') {
          closeList();
          out.push('<ul>');
          listType = 'ul';
        }
        out.push(`<li>${formatInline(ulMatch[1])}</li>`);
        continue;
      }

      const olMatch = trimmed.match(/^(\d+)[.)]\s+(.+)$/);
      if (olMatch) {
        flushPara();
        if (listType !== 'ol') {
          closeList();
          const startNum = parseInt(olMatch[1], 10);
          out.push(startNum > 1 ? `<ol start="${startNum}">` : '<ol>');
          listType = 'ol';
        }
        out.push(`<li>${formatInline(olMatch[2])}</li>`);
        continue;
      }

      closeList();
      paraLines.push(formatInline(trimmed));
    }

    flushPara();
    closeList();

    return out.join('').replace(/\uE000(\d+)\uE001/g, (_, idx) => tokens[Number(idx)] || '');
  }

  // --- 3. KEYBOARD VIEWPORT SYNC (Κινητά ΚΑΙ Tablets με viewport width=1100) ---
// --- 3. KEYBOARD VIEWPORT SYNC (Android Chrome, iOS Safari & Tablets width=1100) ---
  function refreshViewportBase() {
    setTimeout(() => {
      baseViewportH = Math.max(window.innerHeight || 0, window.visualViewport?.height || 0);
      scheduleViewportSync();
    }, 220);
  }

  function syncVisualViewport() {
    vvRaf = 0;
    if (!isChatOpen || !DOM.window || !window.visualViewport) return;

    const vv = window.visualViewport;
    const curH = vv.height;
    const inputFocused = document.activeElement === DOM.input;
    if (!inputFocused && !document.body.classList.contains('kb-open') && curH > baseViewportH) {
      baseViewportH = curH;
    }

    const layoutDiff = window.innerHeight - curH;
    const isKbOpen = layoutDiff > 85 || (
      isTouchDevice() && (
        document.body.classList.contains('kb-open') ||
        (inputFocused && (baseViewportH - curH) > 105)
      )
    );

    if (window.innerWidth <= 768) {
      if (isKbOpen && (layoutDiff > 60 || vv.offsetTop > 2)) {
        const topPx = Math.max(6, Math.round(vv.offsetTop + 6));
        const hPx = Math.max(210, Math.round(curH - 12));
        DOM.window.style.top = `${topPx}px`;
        DOM.window.style.bottom = 'auto';
        DOM.window.style.height = `${hPx}px`;
        DOM.window.style.maxHeight = `${hPx}px`;
      } else {
        DOM.window.style.top = '';
        DOM.window.style.bottom = '';
        DOM.window.style.height = '';
        DOM.window.style.maxHeight = '';
      }
    } else if (isKbOpen) {
      const availH = Math.max(140, Math.round(curH - 16));
      if (curH < 360) {
        const topPx = Math.max(4, Math.round(vv.offsetTop + 6));
        DOM.window.style.top = `${topPx}px`;
        DOM.window.style.bottom = 'auto';
        DOM.window.style.height = `${availH}px`;
        DOM.window.style.maxHeight = `${availH}px`;
      } else {
        const kbOffset = Math.max(0, Math.round(window.innerHeight - (curH + vv.offsetTop)));
        DOM.window.style.bottom = `${kbOffset + 10}px`;
        DOM.window.style.top = 'auto';
        DOM.window.style.height = '';
        DOM.window.style.maxHeight = `${availH}px`;
      }
    } else {
      DOM.window.style.top = '';
      DOM.window.style.bottom = '';
      DOM.window.style.height = '';
      DOM.window.style.maxHeight = '';
    }

 if (DOM.messagesBox) {
      const boxH = DOM.messagesBox.clientHeight;
      if (isKbOpen && !wasKeyboardOpen) {
        DOM.messagesBox.scrollTop = DOM.messagesBox.scrollHeight;
      } else if (lastMsgBoxH > 0 && boxH > 0 && boxH < lastMsgBoxH) {
        const shrinkDelta = lastMsgBoxH - boxH;
        const distFromBottom = DOM.messagesBox.scrollHeight - (DOM.messagesBox.scrollTop + lastMsgBoxH);
        if (distFromBottom <= 56) {
          DOM.messagesBox.scrollTop += shrinkDelta;
        }
      }
      if (boxH > 0) lastMsgBoxH = boxH;
    }
    wasKeyboardOpen = isKbOpen;
  }

  function scheduleViewportSync() {
    if (!isChatOpen || vvRaf) return;
    vvRaf = window.requestAnimationFrame(syncVisualViewport);
  }

  function bindViewportListeners(bind) {
    if (!window.visualViewport || bind === vvBound) return;
    vvBound = bind;
    if (!bind && vvRaf) {
      cancelAnimationFrame(vvRaf);
      vvRaf = 0;
    }
    if (bind) {
      baseViewportH = Math.max(baseViewportH, window.innerHeight || 0, window.visualViewport.height || 0);
    }
    const method = bind ? 'addEventListener' : 'removeEventListener';
    const opts = bind ? { passive: true } : undefined;
    window.visualViewport[method]('resize', scheduleViewportSync, opts);
    window.visualViewport[method]('scroll', scheduleViewportSync, opts);
    window[method]('resize', scheduleViewportSync, opts);
    window[method]('orientationchange', refreshViewportBase, opts);
  }

  // --- 4. STANDALONE BACK-BUTTON GUARD (Μόνο για Test Site χωρίς core12._modalBackGuard) ---
  window.addEventListener('popstate', () => {
    if (window._modalBackGuard) return;
    if (ignoreLocalPop) {
      ignoreLocalPop = false;
      return;
    }
    if (localHistoryArmed && isChatOpen) {
      localHistoryArmed = false;
      closeChat(true);
    }
  });

  function armStandaloneBackGuard() {
    if (window._modalBackGuard || localHistoryArmed || !isTouchDevice()) return;
    localHistoryArmed = true;
    try {
      const prev = (window.history.state && typeof window.history.state === 'object') ? window.history.state : {};
      window.history.pushState({ ...prev, _scChat: 1 }, '');
    } catch (e) {
      localHistoryArmed = false;
    }
  }

  function disarmStandaloneBackGuard() {
    if (window._modalBackGuard || !localHistoryArmed) return;
    localHistoryArmed = false;
    if (window.history.state && window.history.state._scChat === 1) {
      ignoreLocalPop = true;
      try { window.history.back(); } catch (e) { ignoreLocalPop = false; }
      setTimeout(() => { ignoreLocalPop = false; }, 320);
    }
  }

function adjustInputHeight(el) {
    if (!el || SUPPORTS_FIELD_SIZING) return;
    const prevScroll = el.scrollTop;
    const atEnd = el.selectionStart === el.value.length;
    el.style.height = 'auto';
    if (el.scrollHeight > 0) {
      el.style.height = `${el.scrollHeight}px`;
    }
    el.scrollTop = atEnd ? el.scrollHeight : prevScroll;
  }
  function resetInput() {
    if (!DOM.input) return;
    DOM.input.value = '';
    if (!SUPPORTS_FIELD_SIZING) DOM.input.style.height = '';
  }

  function saveSession() {
    try { sessionStorage.setItem(CONFIG.SESSION_KEY, JSON.stringify(conversationHistory)); } catch (e) {}
  }

 function getQuickChipsForPage() {
    const p = window.location.pathname || '/';
    if (p.includes('blog-page_27')) {
      return [
        ['📋 Δικαιολογητικά Α\' τάξης', 'Ποια δικαιολογητικά χρειάζονται για την εγγραφή στην Α\' Δημοτικού;'],
        ['📅 Ημερομηνίες εγγραφών', 'Πότε γίνονται οι εγγραφές για την Α\' Δημοτικού;'],
        ['🏥 Τι είναι το ΑΔΥΜ;', 'Τι είναι το ΑΔΥΜ και πότε πρέπει να το προσκομίσουμε;'],
        ['🔄 Μετεγγραφή μαθητή', 'Πώς γίνεται η μετεγγραφή μαθητή αν αλλάξουμε κατοικία;']
      ];
    }
    if (p.includes('blog-page_80')) {
      return [
        ['🕗 Προσέλευση & Σχόλασμα', 'Τι ώρα προσέρχονται το πρωί και τι ώρα σχολάνε οι μαθητές;'],
        ['🍽️ Ωράριο Ολοήμερου', 'Πώς λειτουργεί το Ολοήμερο και ποιες είναι οι ώρες αποχώρησης;'],
        ['🌅 Πρωινή Ζώνη (07:00)', 'Λειτουργεί Πρωινή Ζώνη 07:00-08:00 και ποιοι μαθητές δικαιούνται εγγραφή;'],
        ['🚪 Πρόωρη αποχώρηση', 'Ποια είναι η διαδικασία αν χρειαστεί να πάρω το παιδί μου νωρίτερα;']
      ];
    }
    if (p.includes('blog-page_42')) {
      return [
        ['📄 Βεβαίωση φοίτησης', 'Πώς μπορώ να εκδώσω βεβαίωση φοίτησης για το παιδί μου;'],
        ['🏥 Έντυπο ΑΔΥΜ', 'Τι είναι το ΑΔΥΜ και σε ποιες τάξεις κατατίθεται;'],
        ['👵 Δήλωση παραλαβής', 'Πώς δηλώνω ποια πρόσωπα επιτρέπεται να παραλαμβάνουν το παιδί μου;'],
        ['🤸 Απαλλαγή Γυμναστικής', 'Τι χρειάζεται για απαλλαγή από το μάθημα της Φυσικής Αγωγής;']
      ];
    }
    if (p.includes('blog-page_25')) {
      return [
        ['🔒 Κλειστές θύρες', 'Τι ισχύει με το κλείδωμα της εξώπορτας και την είσοδο επισκεπτών;'],
        ['🤒 Απουσίες & Ιώσεις', 'Τι πρέπει να κάνω αν το παιδί αρρωστήσει και πότε επιστρέφει στο σχολείο;'],
        ['🎂 Γενέθλια & Παιχνίδια', 'Επιτρέπονται προσωπικά παιχνίδια ή προσκλήσεις γενεθλίων στο σχολείο;'],
        ['🚲 Ποδήλατο / Πατίνι', 'Μπορεί το παιδί να έρχεται στο σχολείο με ποδήλατο ή πατίνι;']
      ];
    }
    if (p.includes('blog-page_81')) {
      return [
        ['📅 Ημέρα & Ραντεβού Ε.Δ.Υ.', 'Ποια ημέρα βρίσκεται η Ε.Δ.Υ. στο σχολείο και πώς κλείνουμε ραντεβού;'],
        ['🤝 Πώς βοηθά η Ε.Δ.Υ.;', 'Ποιος είναι ο ρόλος της Ε.Δ.Υ. και πώς υποστηρίζει μαθητές και γονείς;'],
        ['👩‍🏫 Παράλληλη Στήριξη', 'Πώς λειτουργεί η Παράλληλη Στήριξη και η συνεργασία με το ΚΕΔΑΣΥ;']
      ];
    }
    if (p.includes('blog-page_90')) {
      return [
        ['📞 Τηλέφωνο & Email', 'Ποιο είναι το τηλέφωνο, το email και η διεύθυνση του σχολείου;'],
        ['👨‍🏫 Συνάντηση με δάσκαλο', 'Πότε και πώς μπορώ να συναντήσω τον δάσκαλο του παιδιού μου;'],
        ['🔔 Ειδοποιήσεις κινητού', 'Πώς μπορώ να λαμβάνω ειδοποίηση στο κινητό για κάθε νέα ανακοίνωση;'],
        ['🕒 Ωράριο & Ολοήμερο', 'Ποιο είναι το ωράριο λειτουργίας του πρωινού και του ολοήμερου προγράμματος;']
      ];
    }
  if (p.includes('blog-page_22')) {
      return [
        ['📖 Δωρεάν e-Books', 'Τι περιλαμβάνει η Ψηφιακή Βιβλιοθήκη και πώς διαβάζουμε βιβλία online;'],
        ['🏫 Κατάλογος Δανειστικής', 'Πώς λειτουργεί η Δανειστική Βιβλιοθήκη του σχολείου και πού βλέπω τα βιβλία;'],
        ['⏱️ Χρόνος σε οθόνη', 'Πόση ώρα προτείνεται να διαβάζουν τα παιδιά ψηφιακά βιβλία σε οθόνη;']
      ];
    }
    if (p.includes('blog-page_26')) {
      return [
        ['🚨 Παραλαβή σε σεισμό', 'Τι πρέπει να κάνουν οι γονείς σε περίπτωση πραγματικού σεισμού για την παραλαβή των παιδιών;'],
        ['🌧️ Κακοκαιρία / Πλημμύρα', 'Τι ισχύει για την ασφάλεια και αποχώρηση των μαθητών σε χιόνι ή πλημμύρα;'],
        ['💻 Τηλεκπαίδευση Webex', 'Πώς λειτουργούν τα μαθήματα μέσω Webex όταν κλείνει έκτακτα το σχολείο;']
      ];
    }
  if (p.includes('blog-post_15')) {
      return [
        ['🏊 Κανόνες κολύμβησης', 'Ποιοι είναι οι κανόνες ασφαλείας για τα μαθήματα κολύμβησης στην πισίνα;'],
        ['🏥 Απαλλαγή / ΑΔΥΜ', 'Τι ισχύει με το ΑΔΥΜ και την απαλλαγή για λόγους υγείας;']
      ];
    }
    return [
      ['🕒 Ωράριο & Ολοήμερο', 'Ποιο είναι το ωράριο του πρωινού προγράμματος και του Ολοήμερου;'],
      ['📝 Εγγραφές & Έντυπα', 'Πότε γίνονται οι εγγραφές στην Α\' Δημοτικού και ποια δικαιολογητικά χρειάζονται;'],
      ['🛡️ Ε.Δ.Υ. (Ψυχολόγος)', 'Πότε βρίσκεται η Ε.Δ.Υ. στο σχολείο και πώς κλείνουμε ραντεβού;'],
      ['📚 Βιβλιοθήκη & Υλικό', 'Πού βρίσκω την Ψηφιακή Βιβλιοθήκη, τον κατάλογο της Δανειστικής και το υλικό των τάξεων;']
    ];
  }

  function renderWelcomeMessage(showChips = true) {
    if (!DOM.messagesBox) return;
    const chipsHtml = showChips
      ? '<div class="sc-quick-chips" id="sc-quick-chips">' +
          getQuickChipsForPage().map(([lbl, q]) =>
            `<button type="button" class="sc-chip" data-q="${escapeHtml(q)}">${escapeHtml(lbl)}</button>`
          ).join('') +
        '</div>'
      : '';
    DOM.messagesBox.innerHTML =
      '<div class="chat-msg msg-bot">' +
        'Καλώς ήρθες! 👋 Είμαι ο ψηφιακός βοηθός του Δημοτικού Σχολείου Περίστασης! 🏫<br><br>' +
        'Πώς μπορώ να σε βοηθήσω σήμερα; 🤔' +
      '</div>' +
      '<div class="chat-disclaimer">' +
        '⚠️ <b>ΠΡΟΣΟΧΗ:</b> Απαντώ μόνο σε γενικές πληροφορίες. Μην πληκτρολογείτε προσωπικά δεδομένα.' +
      '</div>' +
      chipsHtml;
  }

  function addMessageToUI(content, senderClass, isMarkdown = false, forceScrollBottom = false) {
    if (!DOM.messagesBox) return null;
    const msgDiv = document.createElement('div');
    msgDiv.className = `chat-msg ${senderClass}${isMarkdown ? ' is-md' : ''}`;

    if (isMarkdown) {
      msgDiv.innerHTML = renderSafeMarkdown(content);
    } else {
      msgDiv.textContent = content;
    }

    DOM.messagesBox.appendChild(msgDiv);

    const isBotAnswer = senderClass.includes('msg-bot') && !senderClass.includes('msg-error');
    if (isBotAnswer && !forceScrollBottom) {
      DOM.messagesBox.scrollTop = Math.max(0, msgDiv.offsetTop - 12);
    } else {
      DOM.messagesBox.scrollTop = DOM.messagesBox.scrollHeight;
    }
    return msgDiv;
  }

  function loadInitialMessages() {
    let savedSession = null;
    try { savedSession = sessionStorage.getItem(CONFIG.SESSION_KEY); } catch (e) {}
    if (!savedSession) {
      conversationHistory = [];
      renderWelcomeMessage(true);
      return;
    }

    try {
      const rawParsed = JSON.parse(savedSession);
      if (!Array.isArray(rawParsed)) throw new Error('INVALID_HISTORY');

      const filtered = rawParsed.filter((msg) =>
        msg &&
        (msg.role === 'user' || msg.role === 'model') &&
        Array.isArray(msg.parts) &&
        msg.parts[0] &&
        typeof msg.parts[0].text === 'string' &&
        msg.parts[0].text.trim() !== ''
      );

      const parsedHistory = [];
      for (const msg of filtered) {
        if (parsedHistory.length === 0) {
          if (msg.role === 'user') parsedHistory.push(msg);
          continue;
        }
        const prev = parsedHistory[parsedHistory.length - 1];
        if (prev.role === msg.role) {
          if (msg.role === 'user') parsedHistory[parsedHistory.length - 1] = msg;
        } else {
          parsedHistory.push(msg);
        }
      }

      if (parsedHistory.length > 0 && parsedHistory[parsedHistory.length - 1].role === 'user') {
        const unsent = parsedHistory.pop();
        try { sessionStorage.setItem(CONFIG.SESSION_KEY, JSON.stringify(parsedHistory)); } catch (e) {}
        if (DOM.input && unsent.parts?.[0]) {
          DOM.input.value = unsent.parts[0].text.slice(0, CONFIG.MAX_INPUT_CHARS);
          adjustInputHeight(DOM.input);
        }
      }

   conversationHistory = parsedHistory;
      renderWelcomeMessage(conversationHistory.length === 0);
      conversationHistory.forEach((msg) => {
        const isUser = msg.role === 'user';
        addMessageToUI(msg.parts[0].text, isUser ? 'msg-user' : 'msg-bot', !isUser, true);
      });
  } catch (e) {
      conversationHistory = [];
      try { sessionStorage.removeItem(CONFIG.SESSION_KEY); } catch (err) {}
      renderWelcomeMessage(true);
    }
  }

  function optimizeGreekText(text) {
    let cleaned = text.normalize ? text.normalize('NFC') : text;
    cleaned = cleaned
      .replace(/\r\n?/g, '\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    cleaned = cleaned.replace(/[^\p{L}\p{M}\p{N}\p{Emoji}\p{P}\p{S}\s\u200D\uFE0F]/gu, '');
    return cleaned.slice(0, CONFIG.MAX_INPUT_CHARS);
  }

  function getOptimizedHistory(history, maxChars = CONFIG.MAX_HISTORY_CHARS) {
    if (!Array.isArray(history) || history.length === 0) return [];
    let currentChars = 0;
    const optimized = [];
    let i = history.length - 1;

    if (history[i].role === 'user') {
      const latestText = history[i].parts[0].text.slice(0, maxChars);
      optimized.unshift({ role: 'user', parts: [{ text: latestText }] });
      currentChars += latestText.length;
      i--;
    }

    while (i >= 1) {
      const modelMsg = history[i];
      const userMsg = history[i - 1];
      if (userMsg.role !== 'user' || modelMsg.role !== 'model') {
        i--;
        continue;
      }
      const uTxt = userMsg.parts[0].text;
      const mTxt = modelMsg.parts[0].text;
      const pairLen = uTxt.length + mTxt.length;

      if (currentChars + pairLen <= maxChars) {
        optimized.unshift(userMsg, modelMsg);
        currentChars += pairLen;
        i -= 2;
      } else {
        const rem = maxChars - currentChars;
        if (optimized.length <= 1 && rem > uTxt.length + 100) {
          optimized.unshift(
            userMsg,
            { role: 'model', parts: [{ text: mTxt.slice(0, rem - uTxt.length - 1) + '…' }] }
          );
        }
        break;
      }
    }

    while (optimized.length > 0 && optimized[0].role !== 'user') {
      optimized.shift();
    }
    return optimized;
  }

function getCurrentPageContext() {
    if (document.querySelector('.school-404-card')) return 'Σελίδα 404';
    const expandedTitle = document.querySelector('#Blog1 .is-expanded :is(.post-title, .mobile-index-title, .entry-title)')?.textContent;
    let rawTitle = expandedTitle || '';
    if (!rawTitle) {
      const p = window.location.pathname || '/';
      if (p === '/' || p === '') return '';
      const isSingle = document.body?.classList.contains('is-single-item') || /\.html$/i.test(p);
      if (isSingle) {
        rawTitle =
          document.querySelector('#Blog1 :is(h1.post-title, .post-title, .entry-title)')?.textContent ||
          (document.title || '').split(/\s*[—–|]\s*12\/Θ/)[0] ||
          '';
      } else if (p.startsWith('/search/label/')) {
        const lbl = document.querySelector('.status-msg-label-txt strong')?.textContent || '';
        rawTitle = lbl ? `Κατηγορία ${lbl}` : '';
      }
    }
    const clean = optimizeGreekText(rawTitle).replace(/[\[\]\n]+/g, ' ').trim().slice(0, 75);
    return clean && clean !== '12/Θ Δημοτικό Σχολείο Περίστασης' ? clean : '';
  }

  function detectPersonalData(text) {
    const findings = [];
    const textWithoutUrls = text.replace(/https?:\/\/\S+/gi, ' ');
    const textWithoutOfficialEmails = textWithoutUrls.replace(
      /\b[a-zA-Z0-9._%+-]+@(?:[a-zA-Z0-9-]+\.)+(?:sch|gov|edu)\.gr\b/gi,
      ' '
    );
    const sanitizedForNumbers = textWithoutOfficialEmails
      .replace(/\b23510[\s.-]*24911\b/g, ' ')
      .replace(/\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b/g, ' ')
      .replace(/\b\d{1,2}:\d{2}(?::\d{2})?\b/g, ' ')
      .replace(/\b(?:19|20)\d{2}\s*[-–/]\s*(?:19|20)?\d{2,4}\b/g, ' ');

    if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(textWithoutOfficialEmails)) {
      findings.push('διεύθυνση email');
    }
    if (/(?:^|[^\d])(?:(?:\+|00)30[ .-]?)?(?:69|2[1-8])\d(?:[ .-]?\d){7}(?!\d)/.test(sanitizedForNumbers)) {
      findings.push('αριθμός τηλεφώνου');
    }
    if (/(?:^|[^\d])\d{6}[ -]?\d{5}(?!\d)/.test(sanitizedForNumbers)) {
      findings.push('ΑΜΚΑ');
    }
    if (/(?:^|[^\d])\d{9}(?!\d)/.test(sanitizedForNumbers)) {
      findings.push('ΑΦΜ');
    }
    if (/(?:^|[^Α-Ωα-ωA-Za-z0-9])[Α-ΩA-Z]{1,2}[\s-]?\d{6}(?!\d)/.test(textWithoutOfficialEmails)) {
      findings.push('αριθμός ταυτότητας');
    }
    if (/(?:^|[^A-Za-z0-9])GR\d{2}(?:[\s-]?\d{4}){5}[\s-]?\d{3}(?!\d)/i.test(text)) {
      findings.push('τραπεζικό IBAN');
    }
    return findings;
  }

  async function handleSend() {
    if (isWaitingForResponse || !DOM.input) return;
    if (stopMicRecording) stopMicRecording();
    interruptedTurn = null;

const rawText = DOM.input.value.trim();
    if (!rawText) return;

    DOM.messagesBox.querySelectorAll('.msg-error').forEach((err) => err.remove());

    if (rawText.length > CONFIG.MAX_INPUT_CHARS) {
      addMessageToUI(`⚠️ Το μήνυμα είναι πολύ μεγάλο (μέγιστο όριο ${CONFIG.MAX_INPUT_CHARS} χαρακτήρες).`, 'msg-bot msg-error', false);
      return;
    }

    const detectedPII = detectPersonalData(rawText);
    if (detectedPII.length > 0) {
      addMessageToUI(
        `🛡️ Για την προστασία σας, το μήνυμα δεν στάλθηκε επειδή εντοπίστηκε προσωπικό στοιχείο (${detectedPII.join(', ')}). Παρακαλούμε αφαιρέστε το και δοκιμάστε ξανά.`,
        'msg-bot msg-error',
        false
      );
      return;
    }

    document.getElementById('sc-quick-chips')?.remove();
    isWaitingForResponse = true;
    resetInput();
    DOM.input.readOnly = true;
    DOM.sendBtn.disabled = true;
    if (DOM.micBtn) DOM.micBtn.disabled = true;

    const userMsgEl = addMessageToUI(rawText, 'msg-user', false, true);
    conversationHistory.push({ role: 'user', parts: [{ text: rawText }] });
    saveSession();

    const indicator = document.createElement('div');
    indicator.className = 'typing-indicator';
    indicator.id = 'typing-indicator';
    indicator.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
    DOM.messagesBox.appendChild(indicator);
    DOM.messagesBox.scrollTop = DOM.messagesBox.scrollHeight;

    activeRequest = new AbortController();
    window._trackBgCtrl?.(activeRequest);
    const currentRequest = activeRequest;
    const timeoutId = setTimeout(() => { if (currentRequest) currentRequest.abort(); }, 30000);

    try {
      if (!navigator.onLine) throw new Error('OFFLINE');

      const pageCtx = getCurrentPageContext();
      const ctxPrefix = pageCtx ? `[Σελίδα: ${pageCtx}] ` : '';
      const optimizedHistory = getOptimizedHistory(conversationHistory, CONFIG.MAX_HISTORY_CHARS);
      const lastIdx = optimizedHistory.length - 1;
      const payloadHistory = optimizedHistory.map((msg, idx) => {
        if (msg.role === 'user') {
          const baseText = optimizeGreekText(msg.parts[0].text) || msg.parts[0].text.slice(0, CONFIG.MAX_INPUT_CHARS);
       const withCtx = (idx === lastIdx && ctxPrefix && (ctxPrefix.length + baseText.length <= 640))
            ? (ctxPrefix + baseText)
            : baseText;
          return { role: 'user', parts: [{ text: withCtx }] };
        }
        return msg;
      });

      const response = await fetch(CONFIG.WORKER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: currentRequest.signal,
        body: JSON.stringify({ contents: payloadHistory })
      });

      if (!response.ok) {
        if (response.status === 429) throw new Error('RATE_LIMIT');
        if (response.status >= 500) throw new Error('SERVER_ERROR');
        throw new Error('API_ERROR');
      }

      const data = await response.json();
      if (activeRequest !== currentRequest) return;

      if (!data.candidates || data.candidates.length === 0) {
        if (data.promptFeedback?.blockReason) throw new Error('SAFETY_BLOCK');
        throw new Error('EMPTY_RESPONSE');
      }

      const candidate = data.candidates[0];
      if (['SAFETY', 'BLOCKLIST', 'PROHIBITED_CONTENT', 'SPII'].includes(candidate.finishReason)) {
        throw new Error('SAFETY_BLOCK');
      }
      if (candidate.finishReason === 'RECITATION') {
        throw new Error('RECITATION_BLOCK');
      }

      const parts = Array.isArray(candidate.content?.parts) ? candidate.content.parts : [];
      const botReply = parts
        .filter((part) => !part.thought && typeof part.text === 'string')
        .map((part) => part.text)
        .join('')
        .trim();

      if (!botReply) throw new Error('EMPTY_RESPONSE');

      document.getElementById('typing-indicator')?.remove();
      conversationHistory.push({ role: 'model', parts: [{ text: botReply }] });
      saveSession();
      addMessageToUI(botReply, 'msg-bot', true);

  } catch (error) {
      if (isPageUnloading || window._isNavLeaving?.()) {
        interruptedTurn = { userMsgEl, rawText };
        setTimeout(recoverInterruptedTurn, 2650);
        return;
      }
      if (activeRequest !== currentRequest || activeRequest === null) return;

      document.getElementById('typing-indicator')?.remove();
      if (userMsgEl?.parentNode) userMsgEl.remove();

      let errorMessage = '⚠️ Προέκυψε σφάλμα επικοινωνίας. Δοκιμάστε ξανά.';
      let renderErrAsMd = false;

      if (error.name === 'AbortError') {
        errorMessage = '⏳ Η απάντηση άργησε πολύ και διακόπηκε. Δοκιμάστε ξανά.';
      } else if (error.message === 'OFFLINE' || !navigator.onLine) {
        errorMessage = '🌐 Φαίνεται πως δεν έχετε σύνδεση στο διαδίκτυο.';
      } else if (error.name === 'TypeError') {
        errorMessage = '🔌 Αδυναμία σύνδεσης με τον βοηθό (πιθανό φίλτρο DNS/Adblock). Μπορείτε να καλέσετε στο 2351024911 ή να στείλετε στο mail@dim-perist.pie.sch.gr.';
        renderErrAsMd = true;
      } else if (error.message === 'RATE_LIMIT') {
        errorMessage = '⏳ Δέχομαι πάρα πολλά μηνύματα αυτή τη στιγμή! Δοκιμάστε ξανά σε 1 λεπτό.';
      } else if (error.message === 'SERVER_ERROR') {
        errorMessage = '🔌 Προσωρινό τεχνικό πρόβλημα στον διακομιστή. Δοκιμάστε σε λίγο ή καλέστε στο 2351024911.';
        renderErrAsMd = true;
      } else if (error.message === 'SAFETY_BLOCK') {
        errorMessage = '🛡️ Το μήνυμα δεν μπόρεσε να απαντηθεί λόγω πολιτικής ασφαλείας.';
      } else if (error.message === 'RECITATION_BLOCK' || error.message === 'EMPTY_RESPONSE') {
        errorMessage = '🤔 Δεν μπόρεσα να διαμορφώσω απάντηση γι\' αυτό. Δοκιμάστε να διατυπώσετε αλλιώς την ερώτηση.';
      }

      addMessageToUI(errorMessage, 'msg-bot msg-error', renderErrAsMd);
      conversationHistory.pop();
      saveSession();

      DOM.input.value = rawText;
      adjustInputHeight(DOM.input);
    } finally {
      clearTimeout(timeoutId);
      if (activeRequest === currentRequest) {
        activeRequest = null;
        isWaitingForResponse = false;
        DOM.input.readOnly = false;
        DOM.sendBtn.disabled = false;
        if (DOM.micBtn) DOM.micBtn.disabled = false;
        if (!isTouchDevice() && isChatOpen) DOM.input.focus({ preventScroll: true });
      }
    }
  }

  function setupSpeechRecognition() {
    const micBtn = DOM.micBtn;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const DEFAULT_PLACEHOLDER = 'Γράψτε εδώ...';

    if (!SpeechRecognition || !micBtn) {
      if (micBtn) micBtn.style.display = 'none';
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'el-GR';
    recognition.interimResults = true;
    let isRecording = false;
    let isStartingMic = false;
    let baseTextBeforeMic = '';

  const pauseSiteAudioForMic = () => {
      window._stopSchoolTts?.();
      const juke = document.getElementById('main-juke-player');
      if (juke && !juke.paused) { try { juke.pause(); } catch (e) {} }
      if (typeof window.pauseYtIframe === 'function') {
        document.querySelectorAll(
          '.yt-lite-box.is-playing iframe, #yt-player, #yt-player-mobile, .post-body iframe[src*="youtube"], .scrollable-article-area iframe[src*="youtube"]'
        ).forEach(window.pauseYtIframe);
      }
    };

    stopMicRecording = () => {
      if (!isRecording && !isStartingMic) return;
      isRecording = false;
      isStartingMic = false;
      micBtn.classList.remove('is-recording');
      if (DOM.input) DOM.input.placeholder = DEFAULT_PLACEHOLDER;
      try { recognition.abort(); } catch (e) {}
    };

    recognition.onstart = () => {
      isStartingMic = false;
      isRecording = true;
      baseTextBeforeMic = DOM.input.value.trim();
      micBtn.classList.add('is-recording');
      DOM.input.placeholder = 'Ακούω...';
    };

  recognition.onresult = (event) => {
      if (!isRecording || isWaitingForResponse) return;
      let sessionTranscript = '';
      for (let i = 0; i < event.results.length; i++) {
        const chunk = String(event.results[i][0]?.transcript || '').trim();
        if (!chunk) continue;
        if (sessionTranscript && chunk.toLowerCase().startsWith(sessionTranscript.toLowerCase())) {
          sessionTranscript = chunk;
        } else {
          sessionTranscript += (sessionTranscript && !/^[,.;:!?·)]/.test(chunk) ? ' ' : '') + chunk;
        }
      }
      const combined = (baseTextBeforeMic ? baseTextBeforeMic + ' ' : '') + sessionTranscript;
      DOM.input.value = combined.slice(0, CONFIG.MAX_INPUT_CHARS);
      adjustInputHeight(DOM.input);
    };

    recognition.onend = () => {
      isStartingMic = false;
      isRecording = false;
      micBtn.classList.remove('is-recording');
      if (DOM.input) DOM.input.placeholder = DEFAULT_PLACEHOLDER;
    };

    recognition.onerror = (event) => {
      isStartingMic = false;
      isRecording = false;
      micBtn.classList.remove('is-recording');
      if (DOM.input) DOM.input.placeholder = DEFAULT_PLACEHOLDER;

    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        DOM.messagesBox.querySelectorAll('.msg-error').forEach((err) => err.remove());
        addMessageToUI('🎤 Δεν επιτράπηκε η πρόσβαση στη φωνητική υπαγόρευση από τον φυλλομετρητή ή τις ρυθμίσεις σας.', 'msg-bot msg-error', false);
      } else if (event.error === 'audio-capture') {
        DOM.messagesBox.querySelectorAll('.msg-error').forEach((err) => err.remove());
        addMessageToUI('🎤 Δεν εντοπίστηκε ενεργό μικρόφωνο στη συσκευή σας.', 'msg-bot msg-error', false);
      } else if (event.error === 'network') {
        DOM.messagesBox.querySelectorAll('.msg-error').forEach((err) => err.remove());
        addMessageToUI('🎤 Η φωνητική υπαγόρευση δεν υποστηρίζεται σε αυτό το πρόγραμμα περιήγησης. Μπορείτε να πληκτρολογήσετε την ερώτησή σας.', 'msg-bot msg-error', false);
      }
    };

    micBtn.addEventListener('click', () => {
      if (isWaitingForResponse || isStartingMic) return;
      if (isRecording) {
        try { recognition.stop(); } catch (e) { stopMicRecording(); }
      } else {
        pauseSiteAudioForMic();
        isStartingMic = true;
        try {
          recognition.start();
        } catch (e) {
          isStartingMic = false;
          isRecording = false;
        }
      }
    });
  }

  function ensureChatDOM() {
    if (domMounted) return;
    domMounted = true;

    const aside = document.createElement('aside');
    aside.id = 'school-chat-widget';
    aside.setAttribute('aria-label', 'Ψηφιακός Βοηθός Σχολείου');
    aside.setAttribute('data-no-preview', 'true');
    aside.innerHTML =
      '<div id="school-chat-window" role="dialog" aria-modal="false" aria-label="Βοηθός Σχολείου" aria-hidden="true">' +
        '<div id="school-chat-header">' +
          '<div class="sc-head-title-wrap">' +
            '<span class="sc-head-dot" aria-hidden="true"></span>' +
            '<span class="sc-head-title">Βοηθός Σχολείου 🏫</span>' +
          '</div>' +
          '<div class="sc-head-actions">' +
            '<button type="button" id="school-chat-clear" title="Καθαρισμός Μνήμης (Νέα Συζήτηση)" aria-label="Καθαρισμός Μνήμης">' +
              '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>' +
            '</button>' +
          '<button type="button" id="school-chat-close" class="notranslate" translate="no" title="Κλείσιμο" aria-label="Κλείσιμο">&times;</button>' +
          '</div>' +
        '</div>' +
        '<div id="school-chat-messages" role="log" aria-live="polite" aria-relevant="additions"></div>' +
        '<div id="school-chat-input-area">' +
          '<textarea id="school-chat-input" rows="1" maxlength="500" placeholder="Γράψτε εδώ..." autocomplete="off"></textarea>' +
          '<button type="button" id="school-chat-mic" title="Φωνητική Πληκτρολόγηση" aria-label="Φωνητική Πληκτρολόγηση">' +
            '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>' +
          '</button>' +
          '<button type="button" id="school-chat-send" title="Αποστολή" aria-label="Αποστολή">' +
            '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>' +
          '</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(aside);

    DOM.widget = aside;
    DOM.window = document.getElementById('school-chat-window');
    DOM.closeBtn = document.getElementById('school-chat-close');
    DOM.clearBtn = document.getElementById('school-chat-clear');
    DOM.input = document.getElementById('school-chat-input');
    DOM.micBtn = document.getElementById('school-chat-mic');
    DOM.sendBtn = document.getElementById('school-chat-send');
    DOM.messagesBox = document.getElementById('school-chat-messages');

  DOM.window.inert = true;

    // Απομόνωση clicks του παραθύρου ώστε να μην επηρεάζουν ανοιχτά άρθρα / widgets της σελίδας από πίσω
    DOM.window.addEventListener('click', (e) => {
      if (!e.target.closest('a[href]')) e.stopPropagation();
    });

    // Πλήρες κλείδωμα background scroll στο iOS Safari (ακόμα κι όταν τα μηνύματα είναι λίγα ή στα άκρα)
    let touchLastX = 0;
    let touchLastY = 0;
    DOM.window.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        touchLastX = e.touches[0].clientX;
        touchLastY = e.touches[0].clientY;
      }
    }, { passive: true });
    DOM.window.addEventListener('touchmove', (e) => {
      if (e.touches.length !== 1) return;
      const curX = e.touches[0].clientX;
      const curY = e.touches[0].clientY;
      const dx = curX - touchLastX;
      const dy = curY - touchLastY;
      touchLastX = curX;
      touchLastY = curY;

      const scroller = e.target.closest('#school-chat-messages, #school-chat-input');
      if (!scroller) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (Math.abs(dx) > Math.abs(dy)) {
        if (scroller !== DOM.input && e.cancelable) e.preventDefault();
        return;
      }
      if (scroller.scrollHeight <= scroller.clientHeight + 1) {
        if (e.cancelable) e.preventDefault();
        return;
      }
      if ((dy > 0 && scroller.scrollTop <= 0) || (dy < 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1)) {
        if (e.cancelable) e.preventDefault();
      }
    }, { passive: false });

    DOM.closeBtn.addEventListener('click', () => closeChat(false));
    DOM.sendBtn.addEventListener('click', handleSend);

    if (!SUPPORTS_FIELD_SIZING) {
      DOM.input.addEventListener('input', function() {
        adjustInputHeight(this);
      });
    }
    DOM.input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !isTouchDevice()) {
        e.preventDefault();
        handleSend();
      }
    });

    DOM.clearBtn.addEventListener('click', () => {
      if (activeRequest) { activeRequest.abort(); activeRequest = null; }
      if (stopMicRecording) stopMicRecording();
      interruptedTurn = null;

      isWaitingForResponse = false;
      DOM.input.readOnly = false;
      DOM.sendBtn.disabled = false;
      if (DOM.micBtn) DOM.micBtn.disabled = false;

      document.getElementById('typing-indicator')?.remove();
      resetInput();
      conversationHistory = [];
      try { sessionStorage.removeItem(CONFIG.SESSION_KEY); } catch (e) {}
      renderWelcomeMessage();
    });

 DOM.messagesBox.addEventListener('click', (e) => {
      const chip = e.target.closest('button.sc-chip[data-q]');
      if (chip) {
        e.preventDefault();
        if (isWaitingForResponse || !DOM.input) return;
        if (navigator.vibrate) navigator.vibrate(10);
        DOM.input.value = chip.dataset.q;
        handleSend();
        return;
      }
      const link = e.target.closest('a.chat-md-link.is-internal[href]');
      if (!link || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      try {
        const dest = new URL(link.href, window.location.origin);
        const mbgActive = Boolean(window._modalBackGuard?.navigateTo && window.history.state?._mbg === 'tidio-ai');
        const normPath = (p) => (p || '/').replace(/\/+$/, '') || '/';
        const isSameHost = dest.hostname === window.location.hostname || (dest.hostname === 'dimperist.blogspot.com' && window._isHomeFeedDoc !== undefined);

     const stripTransientParams = (searchStr) => {
          const sp = new URLSearchParams(searchStr || '');
          ['m', 'fbclid', 'gclid', 'utm_source', 'utm_medium', 'utm_campaign'].forEach((k) => sp.delete(k));
          sp.sort();
          return sp.toString();
        };
        const sameQuery = stripTransientParams(dest.search) === stripTransientParams(window.location.search);

        if (isSameHost && normPath(dest.pathname) === '/' && window._isHomeFeedDoc && sameQuery) {
          if (dest.hash.startsWith('#fb-post-') && window._navigateToParentHash) {
            e.preventDefault();
            if (mbgActive) {
              window._modalBackGuard.navigateTo('tidio-ai', dest.href);
            } else {
              closeChat(false);
              setTimeout(() => window._navigateToParentHash(dest.href), 80);
            }
            return;
          }
          if (dest.hash === '#school-album' && document.getElementById('school-album')) {
            e.preventDefault();
            closeChat(false);
            setTimeout(() => {
              const albumBox = document.getElementById('school-album');
              if (!albumBox) return;
              window._DP?.load?.('articles');
              if (window._closeExpandedForParentNav?.()) {
                try { window.history.replaceState(null, '', (window._initDocPath || '/') + (window._initDocSearch || '') + '#school-album'); } catch (err) {}
              }
              if (albumBox.offsetParent === null && document.body.classList.contains('mob-gadgets-hidden')) {
                document.getElementById('mob-gadgets-switch-btn')?.click();
              }
              const y = Math.max(0, albumBox.getBoundingClientRect().top + window.scrollY - 72);
              window.scrollTo({ top: y, behavior: 'smooth' });
            }, 120);
            return;
          }
        }

        if (isSameHost && normPath(dest.pathname) === normPath(window.location.pathname) && sameQuery) {
          e.preventDefault();
          closeChat(false);
          setTimeout(() => {
            if (dest.hash) {
              const targetId = decodeURIComponent(dest.hash.slice(1));
              const target = document.getElementById(targetId);
              if (!target) return;
              if (target.offsetParent === null && document.body.classList.contains('mob-gadgets-hidden')) {
                document.getElementById('mob-gadgets-switch-btn')?.click();
              }
              const y = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 72);
              window.scrollTo({ top: y, behavior: 'smooth' });
            } else {
              const mainBox = document.getElementById('Blog1');
              const y = mainBox ? Math.max(0, mainBox.getBoundingClientRect().top + window.scrollY - 72) : 0;
              window.scrollTo({ top: y, behavior: 'smooth' });
            }
          }, 120);
          return;
        }

        if (mbgActive) {
          e.preventDefault();
          window._modalBackGuard.navigateTo('tidio-ai', dest.href);
        } else if (!window._modalBackGuard && localHistoryArmed && window.history.state?._scChat === 1) {
          e.preventDefault();
          localHistoryArmed = false;
          closeChat(true);
          window.location.replace(dest.href);
        }
      } catch (err) {}
    });

const pillNav = document.getElementById('main-pill-nav');
    if (pillNav) {
      let yieldDocBound = false;
      const onOutsideNavTap = (ev) => {
        yieldDocBound = false;
        if (!pillNav.contains(ev.target)) DOM.window.classList.remove('is-nav-yield');
      };
      const syncNavYield = () => {
        if (!isChatOpen || window.innerWidth <= 768) {
          DOM.window.classList.remove('is-nav-yield');
          return;
        }
        const hasOpenDd = Boolean(pillNav.querySelector('.dropdown.is-open, .dropdown:not(.force-closed):hover'));
        DOM.window.classList.toggle('is-nav-yield', hasOpenDd);
        if (hasOpenDd && !yieldDocBound) {
          yieldDocBound = true;
          document.addEventListener('pointerdown', onOutsideNavTap, { once: true, passive: true });
        }
      };
      pillNav.addEventListener('pointerenter', syncNavYield, { passive: true });
      pillNav.addEventListener('pointerleave', () => {
        if (!pillNav.querySelector('.dropdown.is-open')) DOM.window.classList.remove('is-nav-yield');
      }, { passive: true });
      pillNav.addEventListener('click', () => setTimeout(syncNavYield, 0), { passive: true });
      DOM.window.addEventListener('pointerdown', () => DOM.window.classList.remove('is-nav-yield'), { passive: true });
    }

    setupSpeechRecognition();
    loadInitialMessages();
  }

  function hasTopOverlayOpen() {
    if (document.body.classList.contains('lb-active') || document.documentElement.classList.contains('sis-modal-lock')) return true;
    const calOv = document.getElementById('calendar-overlay');
    if (calOv && calOv.style.display === 'block') return true;
    return Boolean(document.querySelector(
      '#glassModal.active, #alb-picker-overlay.is-open, .lib-modal.show, .swal2-container, #a11y-menu.is-open, #search-pop.is-open, #contact-options.show, #lib-options.show, #share-options.show, #main-pill-nav .dropdown.is-open, #smart-toc-panel.is-open, .sub-fabs-list.is-open, #smart-glossary-tooltip.is-visible'
    ));
  }

  function onDocKeydown(e) {
    if (e.key === 'Escape' && isChatOpen && !hasTopOverlayOpen()) {
      e.preventDefault();
      closeChat(false);
    }
  }

  // --- 6. OPEN / CLOSE CONTROLLERS & TIDIO API BRIDGE ---
  function syncFabLabel(openState) {
    const aiLbl = document.getElementById('ai-fab-label');
    if (aiLbl) aiLbl.textContent = openState ? 'Κλείσιμο AI ✕' : 'Ρωτήστε το AI 🤖';
  }

  function openChat() {
    if (document.activeElement && document.activeElement !== document.body) {
      lastTriggerEl = document.activeElement;
    }
    preconnectWorkerOnce();
    ensureChatDOM();

    document.querySelectorAll('#main-pill-nav .dropdown.is-open').forEach((d) => {
      d.classList.remove('is-open');
      d.querySelector(':scope > button')?.setAttribute('aria-expanded', 'false');
    });
    window._closeAllMenus?.();
    window.toggleSpeedDial?.(true);

    if (isChatOpen) {
      if (DOM.messagesBox) DOM.messagesBox.scrollTop = DOM.messagesBox.scrollHeight;
      if (!isTouchDevice()) DOM.input?.focus({ preventScroll: true });
      return;
    }

 if (conversationHistory.length === 0 && !isWaitingForResponse && !DOM.input?.value.trim()) {
      renderWelcomeMessage(true);
    }

  isChatOpen = true;
    wasKeyboardOpen = false;
    lastMsgBoxH = 0;
    DOM.window.classList.remove('is-nav-yield');
    document.addEventListener('keydown', onDocKeydown, true);
    DOM.window.inert = false;
    DOM.window.setAttribute('aria-hidden', 'false');
    DOM.window.classList.add('is-open');
    document.body.classList.add('tidio-chat-open');
    window.SliderManager?.pause?.();
    DOM.testFab?.setAttribute('aria-expanded', 'true');
    syncFabLabel(true);

    bindViewportListeners(true);
    syncVisualViewport();
    window.requestAnimationFrame(() => {
      if (DOM.messagesBox) DOM.messagesBox.scrollTop = DOM.messagesBox.scrollHeight;
      if (DOM.input?.value) adjustInputHeight(DOM.input);
    });
    armStandaloneBackGuard();
    fireApiEvent('open');
    clearTimeout(openFocusTimer);
    openFocusTimer = setTimeout(() => {
      openFocusTimer = 0;
      if (!isChatOpen) return;
      if (!isTouchDevice()) DOM.input?.focus({ preventScroll: true });
      if (DOM.messagesBox) DOM.messagesBox.scrollTop = DOM.messagesBox.scrollHeight;
      if (DOM.input?.value) adjustInputHeight(DOM.input);
    }, 180);
  }

function closeChat(fromBackGuard = false) {
    if (!isChatOpen) return;
    clearTimeout(openFocusTimer);
    openFocusTimer = 0;
    document.removeEventListener('keydown', onDocKeydown, true);
    if (stopMicRecording) stopMicRecording();

    // Καθαρισμός focus ΠΡΙΝ το aria-hidden="true" ώστε να μη βγάζει προειδοποίηση ο Chrome
    if (DOM.window?.contains(document.activeElement)) {
      try { document.activeElement.blur(); } catch (e) {}
    }

  isChatOpen = false;
    wasKeyboardOpen = false;
    lastMsgBoxH = 0;
    bindViewportListeners(false);
    if (DOM.window) {
      DOM.window.classList.remove('is-open', 'is-nav-yield');
      DOM.window.style.top = '';
      DOM.window.style.bottom = '';
      DOM.window.style.height = '';
      DOM.window.style.maxHeight = '';
      DOM.window.setAttribute('aria-hidden', 'true');
      DOM.window.inert = true;
    }
    fireApiEvent('close');
    document.body.classList.remove('tidio-chat-open');
    window.SliderManager?.resume?.();
    DOM.testFab?.setAttribute('aria-expanded', 'false');
    syncFabLabel(false);
    window.toggleSpeedDial?.(true);

    if (!fromBackGuard) {
      disarmStandaloneBackGuard();
      if (!isTouchDevice() && lastTriggerEl?.isConnected) {
        const focusCand = lastTriggerEl.id === 'ai-fab-mob'
          ? document.getElementById('main-master-fab')
          : lastTriggerEl;
        if (focusCand && focusCand.getClientRects().length > 0 && window.getComputedStyle(focusCand).visibility !== 'hidden') {
          try { focusCand.focus({ preventScroll: true }); } catch (e) {}
        }
      }
    }
    lastTriggerEl = null;
  }

  function toggleChat() {
    if (isChatOpen) closeChat(false);
    else openChat();
  }

  // Γέφυρα συμβατότητας για το core12.min.js (.ai-page-helper, #ai-fab-mob & _modalBackGuard)
  window.tidioChatApi = {
    open: openChat,
    close: () => closeChat(false),
    show: () => {},
    hide: () => closeChat(false),
    display: (flag) => (flag ? openChat() : closeChat(false)),
    on: (evt, cb) => {
      if (typeof cb !== 'function') return;
      if (evt === 'ready') cb();
      else if (apiListeners[evt]) apiListeners[evt].push(cb);
    }
  };

  function initLaunchers() {
    const aiBtn = document.getElementById('ai-fab-mob');
    const mainFab = document.getElementById('main-master-fab');

    if (aiBtn) {
      if (aiBtn.dataset.schoolAiBound !== '1') {
        aiBtn.dataset.schoolAiBound = '1';
        if (!isTouchDevice()) {
          mainFab?.addEventListener('pointerenter', preconnectWorkerOnce, { once: true, passive: true });
          aiBtn.addEventListener('pointerenter', preconnectWorkerOnce, { once: true, passive: true });
        }
        mainFab?.addEventListener('touchstart', preconnectWorkerOnce, { once: true, passive: true });

        aiBtn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (navigator.vibrate) navigator.vibrate(12);
          toggleChat();
        });
      }
    } else if (!document.getElementById('school-chat-test-fab')) {
      // Δοκιμαστικό site (χωρίς Speed Dial): Αυτόματο κουμπί κάτω δεξιά
      const fab = document.createElement('button');
      fab.type = 'button';
      fab.id = 'school-chat-test-fab';
      fab.title = 'Βοηθός AI Σχολείου';
      fab.setAttribute('aria-label', 'Άνοιγμα ψηφιακού βοηθού');
      fab.setAttribute('aria-expanded', 'false');
      fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-3 11H7c-.55 0-1-.45-1-1s.45-1 1-1h10c.55 0 1 .45 1 1s-.45 1-1 1zm0-3H7c-.55 0-1-.45-1-1s.45-1 1-1h10c.55 0 1 .45 1 1s-.45 1-1 1zm0-3H7c-.55 0-1-.45-1-1s.45-1 1-1h10c.55 0 1 .45 1 1s-.45 1-1 1z"></path></svg>';
      fab.addEventListener('pointerenter', preconnectWorkerOnce, { once: true, passive: true });
      fab.addEventListener('touchstart', preconnectWorkerOnce, { once: true, passive: true });
      fab.addEventListener('click', () => {
        if (navigator.vibrate) navigator.vibrate(12);
        openChat();
      });
      document.body.appendChild(fab);
      DOM.testFab = fab;
    }

const hadPendingClick = Boolean(
      document.querySelector('.ai-page-helper.is-loading') ||
      document.activeElement?.id === 'ai-fab-mob'
    );
    fireApiEvent('ready');
    if (hadPendingClick) openChat();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initLaunchers, { once: true });
  } else {
    initLaunchers();
  }
})();
