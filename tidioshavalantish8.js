(() => {
  "use strict";

  // 1. Ασπίδα Bots (0 DOM, 0 δίκτυο, 0 listeners)
  const isBot = navigator.webdriver || /bot|crawler|spider|lighthouse|pagespeed|gtmetrix|ptst|headless|chrome-lighthouse/i.test(navigator.userAgent);
  if (isBot) return;

  const TIDIO_SRC = "https://code.tidio.co/jzkkemwhpv5a8btipxkzmgxcdbc9auxt.js";
  const SESSION_ACTIVE_KEY = "tidio_active_session";
  const DISCLAIMER_KEY = "tidio_disclaimer_sent";
  const isCoarseDevice = Boolean(window.matchMedia?.("(pointer: coarse)").matches);

  const CHAT_PATH = "M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-3 11H7c-.55 0-1-.45-1-1s.45-1 1-1h10c.55 0 1 .45 1 1s-.45 1-1 1zm0-3H7c-.55 0-1-.45-1-1s.45-1 1-1h10c.55 0 1 .45 1 1s-.45 1-1 1zm0-3H7c-.55 0-1-.45-1-1s.45-1 1-1h10c.55 0 1 .45 1 1s-.45 1-1 1z";
  const SPINNER_PATH = "M12 2a10 10 0 1 0 10 10h-2.5a7.5 7.5 0 1 1-7.5-7.5V2z";

 let tidioLoading = false;
  let tidioReady = false;
  let openWhenReady = false;
  let wantChatOpen = false;
  let isTidioOpen = false;
  let firstOpenSettled = false;
  let bootRecoveryUsed = false;
  let closingFromBackGuard = false;
  let lastFinalizedAt = 0;
  let disclaimerSentMem = false;
  let sendingDisclaimer = false;
  let preconnected = false;
  let failTimer = null;
  let openRetryTimers = [];
  let expandRaf = null;
  let disclaimerTimer = null;

  const ensureStageStyle = () => {
    if (document.getElementById("tidio-stage-css")) return;
    const st = document.createElement("style");
    st.id = "tidio-stage-css";
    st.textContent =
      'html body.tidio-chat-staging:not(.tidio-chat-open) div#tidio-chat,' +
      'html body.tidio-chat-staging:not(.tidio-chat-open) iframe#tidio-chat-iframe,' +
      'html body.tidio-chat-staging:not(.tidio-chat-open) iframe[title="Tidio Chat"]{' +
      'opacity:0!important;visibility:visible!important;pointer-events:none!important;transform:translate3d(0,0,0)!important;}';
    document.head?.appendChild(st);
  };

  const setChatStaging = (staging) => {
    if (staging) ensureStageStyle();
    document.body?.classList.toggle("tidio-chat-staging", staging);
  };

  const clearOpenTimers = () => {
    openRetryTimers.forEach(clearTimeout);
    openRetryTimers = [];
    if (expandRaf) {
      cancelAnimationFrame(expandRaf);
      expandRaf = null;
    }
    clearTimeout(disclaimerTimer);
    disclaimerTimer = null;
  };

  const setChatVisible = (visible) => {
    isTidioOpen = visible;
    if (visible) setChatStaging(false);
    document.body?.classList.toggle("tidio-chat-open", visible);
  };

  const setBtnState = (state) => {
    const btn = document.getElementById("ai-fab-mob");
    const pathEl = document.querySelector("#ai-fab-icon path");
    const labelEl = document.getElementById("ai-fab-label");
    if (!btn) return;

    if (state === "loading") {
      btn.classList.add("is-loading");
      if (pathEl) pathEl.setAttribute("d", SPINNER_PATH);
      if (labelEl) labelEl.textContent = "Σύνδεση... ⏳";
    } else if (state === "error") {
      btn.classList.remove("is-loading");
      if (pathEl) pathEl.setAttribute("d", CHAT_PATH);
      if (labelEl) {
        labelEl.textContent = "Μη διαθέσιμο ⚠️";
        setTimeout(() => {
          if (!tidioLoading && labelEl) labelEl.textContent = "Βοηθός AI 🤖";
        }, 2500);
      }
    } else {
      btn.classList.remove("is-loading");
      if (pathEl) pathEl.setAttribute("d", CHAT_PATH);
      if (labelEl) labelEl.textContent = "Βοηθός AI 🤖";
    }
  };

 const isIframeExpanded = () => {
    const ifr =
      document.getElementById("tidio-chat-iframe") ||
      document.querySelector('#tidio-chat iframe, iframe[title="Tidio Chat"]');
    if (!ifr) return false;
    const r = ifr.getBoundingClientRect();
    const minH = Math.min(260, (window.innerHeight || 500) * 0.65);
    return r.width >= 260 && r.height >= minH;
  };

  const sendDisclaimerOnce = () => {
    if (!isTidioOpen) return;
    let alreadySent = disclaimerSentMem;
    try {
      if (sessionStorage.getItem(DISCLAIMER_KEY)) alreadySent = true;
    } catch (e) {}
    if (!alreadySent && window.tidioChatApi?.messageFromOperator) {
      disclaimerSentMem = true;
      sendingDisclaimer = true;
      try { sessionStorage.setItem(DISCLAIMER_KEY, "true"); } catch (e) {}
      try {
        window.tidioChatApi.messageFromOperator(
          "⚠️ ΠΡΟΣΟΧΗ: Ο παρών AI βοηθός απαντά μόνο σε γενικές πληροφορίες για το σχολείο. Μην πληκτρολογείτε προσωπικά δεδομένα (ονόματα, τηλέφωνα, βαθμούς, ιατρικά θέματα)."
        );
      } finally {
        setTimeout(() => {
          if (isTidioOpen && !isIframeExpanded()) {
            window.tidioChatApi?.open?.();
          }
        }, 80);
        setTimeout(() => { sendingDisclaimer = false; }, 250);
      }
    }
  };

  const scheduleDisclaimer = () => {
    clearTimeout(disclaimerTimer);
    disclaimerTimer = setTimeout(() => {
      disclaimerTimer = null;
      sendDisclaimerOnce();
    }, 320);
  };

  const finalizeChatOpen = () => {
    clearOpenTimers();
    wantChatOpen = false;
    lastFinalizedAt = performance.now();
    setBtnState("idle");
    window.toggleSpeedDial?.(true);
    setChatVisible(true);
    window._modalBackGuard?.open("tidio-chat", () => {
      closingFromBackGuard = true;
      wantChatOpen = false;
      clearOpenTimers();
      setChatStaging(false);
      setChatVisible(false);
      try { sessionStorage.removeItem(SESSION_ACTIVE_KEY); } catch (e) {}
      window.tidioChatApi?.close?.();
      setTimeout(() => { closingFromBackGuard = false; }, 250);
    });
    try { sessionStorage.setItem(SESSION_ACTIVE_KEY, "1"); } catch (e) {}
    if (!firstOpenSettled) {
      setTimeout(() => {
        if (isTidioOpen) firstOpenSettled = true;
      }, 450);
    }
    scheduleDisclaimer();
  };

  const waitExpandAndFinalize = () => {
    if (isTidioOpen) {
      scheduleDisclaimer();
      return;
    }
    if (isIframeExpanded()) {
      requestAnimationFrame(() => {
        if (wantChatOpen) finalizeChatOpen();
      });
      return;
    }
    if (expandRaf) cancelAnimationFrame(expandRaf);
    let frames = 0;
    const poll = () => {
      expandRaf = null;
      if (!wantChatOpen) return;
      if (isIframeExpanded()) {
        finalizeChatOpen();
        return;
      }
      if (++frames < 18) {
        expandRaf = requestAnimationFrame(poll);
      }
    };
    expandRaf = requestAnimationFrame(poll);
  };

  const requestOpenChat = (isInitialReady = false) => {
    clearOpenTimers();
    wantChatOpen = true;
    setChatStaging(true);

    const delays = isInitialReady
      ? (isCoarseDevice ? [60, 180, 320, 500, 750] : [30, 150, 350])
      : [16, 150, 350];

    delays.forEach((ms) => {
      const t = setTimeout(() => {
        if (!wantChatOpen || isTidioOpen) return;
        if (isIframeExpanded()) {
          finalizeChatOpen();
          return;
        }
        window.tidioChatApi?.open?.();
      }, ms);
      openRetryTimers.push(t);
    });

    const failSafe = setTimeout(() => {
      if (!wantChatOpen || isTidioOpen) return;
      window.tidioChatApi?.open?.();
      finalizeChatOpen();
    }, isInitialReady ? 1100 : 750);
    openRetryTimers.push(failSafe);
  };

  const cancelOpenAttempt = () => {
    openWhenReady = false;
    wantChatOpen = false;
    clearOpenTimers();
    setChatStaging(false);
    setChatVisible(false);
    try { sessionStorage.removeItem(SESSION_ACTIVE_KEY); } catch (e) {}
    setBtnState("idle");
    if (tidioReady) window.tidioChatApi?.close?.();
  };

  function onTidioChatApiReady() {
    clearTimeout(failTimer);
    tidioLoading = false;
    tidioReady = true;

    window.tidioChatApi.on("open", () => {
      if (!wantChatOpen && !isTidioOpen) {
        window.tidioChatApi?.close?.();
        return;
      }
      waitExpandAndFinalize();
    });

    window.tidioChatApi.on("close", () => {
      if (
        !closingFromBackGuard &&
        !firstOpenSettled &&
        !bootRecoveryUsed &&
        (wantChatOpen || performance.now() - lastFinalizedAt < 450)
      ) {
        bootRecoveryUsed = true;
        setChatVisible(false);
        requestOpenChat(false);
        return;
      }
      wantChatOpen = false;
      clearOpenTimers();
      setChatStaging(false);
      setChatVisible(false);
      try { sessionStorage.removeItem(SESSION_ACTIVE_KEY); } catch (e) {}
      if (!closingFromBackGuard) window._modalBackGuard?.close("tidio-chat");
    });

    window.tidioChatApi.on("messageFromOperator", () => {
      if (!sendingDisclaimer && !isTidioOpen && !wantChatOpen) {
        requestOpenChat(false);
      }
    });

    if (openWhenReady) {
      openWhenReady = false;
      requestOpenChat(true);
    } else {
      setBtnState("idle");
      setChatStaging(false);
      setChatVisible(false);
      window.tidioChatApi?.close?.();
    }
  }

  function loadTidio() {
    if (tidioReady || tidioLoading) return;
    if (document.body?.classList.contains("is-in-intro") && !openWhenReady) {
      setTimeout(loadTidio, 1500);
      return;
    }
    tidioLoading = true;

    if (window.tidioChatApi) {
      window.tidioChatApi.on("ready", onTidioChatApiReady);
    } else {
      document.addEventListener("tidioChat-ready", onTidioChatApiReady, { once: true });
    }

    const resetOnFail = () => {
      tidioLoading = false;
      openWhenReady = false;
      setBtnState("error");
    };

    clearTimeout(failTimer);
    failTimer = setTimeout(() => {
      document.removeEventListener("tidioChat-ready", onTidioChatApiReady);
      resetOnFail();
    }, 12000);

    const s = document.createElement("script");
    s.src = TIDIO_SRC;
    s.async = true;
    s.onerror = () => {
      clearTimeout(failTimer);
      document.removeEventListener("tidioChat-ready", onTidioChatApiReady);
      s.remove();
      resetOnFail();
    };
    document.body.appendChild(s);
  }

  const initAiSubFab = () => {
    const aiBtn = document.getElementById("ai-fab-mob");
    if (!aiBtn || aiBtn.dataset.tidioBound === "1") return;
    aiBtn.dataset.tidioBound = "1";

  const preconnectOnce = () => {
      if (preconnected) return;
      preconnected = true;
      ["https://code.tidio.co", "https://widget-v4.tidiochat.com"].forEach((href) => {
        const link = document.createElement("link");
        link.rel = "preconnect";
        link.href = href;
        document.head?.appendChild(link);
      });
    };

    const mainFab = document.getElementById("main-master-fab");
    const fabOverlay = document.getElementById("fab-overlay");
    const subMenu = document.getElementById("sub-fabs-menu");

    if (!isCoarseDevice) {
      mainFab?.addEventListener("pointerenter", preconnectOnce, { once: true, passive: true });
      aiBtn.addEventListener("pointerenter", preconnectOnce, { once: true, passive: true });
    }
    mainFab?.addEventListener("touchstart", preconnectOnce, { once: true, passive: true });

   const cancelPendingOpenIfClosed = () => {
      setTimeout(() => {
        if ((openWhenReady || wantChatOpen) && !subMenu?.classList.contains("is-open")) {
          cancelOpenAttempt();
        }
      }, 0);
    };
    mainFab?.addEventListener("click", cancelPendingOpenIfClosed);
    fabOverlay?.addEventListener("click", cancelPendingOpenIfClosed);

    aiBtn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (navigator.vibrate) navigator.vibrate(12);

      if (tidioLoading || wantChatOpen) {
        if (tidioReady) window.tidioChatApi?.open?.();
        return;
      }

      if (tidioReady) {
        if (isTidioOpen) {
          wantChatOpen = false;
          clearOpenTimers();
          setChatStaging(false);
          setChatVisible(false);
          try { sessionStorage.removeItem(SESSION_ACTIVE_KEY); } catch (err) {}
          window._modalBackGuard?.close("tidio-chat");
          window.tidioChatApi?.close?.();
          window.toggleSpeedDial?.(true);
        } else {
          setBtnState("loading");
          requestOpenChat(false);
        }
        return;
      }

      openWhenReady = true;
      setBtnState("loading");
      loadTidio();
    });

    // Φορτώνει αυτόματα μόνο αν η συνομιλία είχε μείνει ΑΝΟΙΧΤΗ πριν την αλλαγή σελίδας
    let hadOpenSession = false;
    try { hadOpenSession = sessionStorage.getItem(SESSION_ACTIVE_KEY) === "1"; } catch (e) {}
    if (hadOpenSession) {
      const bootAfterLoad = () => {
        const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 2500));
        idle(() => loadTidio(), { timeout: 3500 });
      };
      if (document.readyState === "complete") bootAfterLoad();
      else window.addEventListener("load", bootAfterLoad, { once: true });
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initAiSubFab, { once: true });
  } else {
    initAiSubFab();
  }
})();
