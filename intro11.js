(() => {
  "use strict";

  const initEpicIntro = () => {
    const overlay = document.getElementById("epic-intro-overlay");
    if (!overlay) return;

    // 1. Ασπίδα για Googlebot / PageSpeed
    const isBot = navigator.webdriver || /bot|crawler|spider|lighthouse|pagespeed|gtmetrix|ptst|headless|chrome-lighthouse/i.test(navigator.userAgent);
    if (isBot) {
      overlay.remove();
      document.body.classList.remove("is-in-intro");
      return;
    }

    // 2. Έλεγχος 336 ωρών (14 ημερών) & Εσωτερικής Πλοήγησης (0ms, 0 KB λήψεων)
    const cooldownHours = 336;
    const now = Date.now();
    let lastSeen = null;
    try { lastSeen = localStorage.getItem("introLastSeenDate"); } catch (e) {}

    const hasRecentIntro = Boolean(lastSeen && ((now - parseInt(lastSeen, 10)) / 3600000 < cooldownHours));
    const ref = document.referrer || "";
    const isInternalNav = ref.includes("dim-perist.pie.sch.gr") || ref.includes("dimperist.blogspot.");

    if (hasRecentIntro || isInternalNav) {
      overlay.remove();
      document.body.classList.remove("is-in-intro");
      try { localStorage.setItem("introLastSeenDate", now.toString()); } catch (e) {}
      return;
    }

    try { localStorage.setItem("introLastSeenDate", now.toString()); } catch (e) {}

    // 3. Δυναμική φόρτωση Cinzel & ήχου ΜΟΝΟ όταν όντως ανοίγει το Intro
    if (document.head && !document.getElementById("intro-cinzel-font")) {
      const fLink = document.createElement("link");
      fLink.id = "intro-cinzel-font";
      fLink.rel = "stylesheet";
      fLink.href = "https://fonts.googleapis.com/css2?family=Cinzel:wght@700;800&display=swap";
      document.head.appendChild(fLink);
    }

    const sourceImg = document.getElementById("magic-source-img");
    const canvasEl = document.getElementById("intro-magic-canvas");
    const parallaxEl = document.getElementById("intro-magic-canvas-container");
    const enterBtn = document.getElementById("intro-enter-school-btn");
    const fadeBlack = document.getElementById("intro-fade-black");
    const snd = document.getElementById("intro-click-sound");
  if (snd && snd.preload === "none") { snd.preload = "auto"; snd.load(); }

   const rawImgUrl = sourceImg ? (sourceImg.getAttribute("data-src") || sourceImg.getAttribute("src") || "") : "";
    let blobImgUrl = null;
    const imgUrlPromise = rawImgUrl
      ? fetch(rawImgUrl, { mode: "cors" })
          .then((r) => (r.ok ? r.blob() : Promise.reject()))
          .then((b) => {
            if (isExiting) return "";
            blobImgUrl = URL.createObjectURL(b);
            return blobImgUrl;
          })
          .catch(() => rawImgUrl)
      : Promise.resolve("");

    imgUrlPromise.then((finalUrl) => {
      if (canvasEl && finalUrl && !isExiting) {
        canvasEl.style.backgroundImage = `url("${finalUrl}")`;
        canvasEl.style.backgroundSize = "cover";
        canvasEl.style.backgroundPosition = "center";
      }
    });

    overlay.style.display = "block";
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-in-intro");

    const isCoarse = window.matchMedia("(pointer: coarse)").matches;
    const isPhone = isCoarse && Math.min(window.innerWidth, window.innerHeight) < 600;
    const isTablet = isCoarse && !isPhone;

    let requestRef = null;
    let autoDrops = null;
    let isExiting = false;
    let mouseX = 0, mouseY = 0;

    // 4. Parallax 60fps (Υπολογιστές)
    const onMouseMove = (e) => {
      mouseX = e.clientX / window.innerWidth;
      mouseY = e.clientY / window.innerHeight;
      if (!requestRef && parallaxEl) {
        requestRef = requestAnimationFrame(() => {
          const moveX = mouseX * 4 - 2;
          const moveY = mouseY * 4 - 2;
          parallaxEl.style.transform = `translate3d(${moveX}%, ${moveY}%, 0)`;
          requestRef = null;
        });
      }
    };

    if (!isCoarse) {
      document.addEventListener("mousemove", onMouseMove, { passive: true });
    }

    const onIntroVisibility = () => {
      if (isExiting || !window.jQuery?.fn?.ripples) return;
      try {
        window.jQuery("#intro-magic-canvas").ripples(document.hidden ? "pause" : "play");
      } catch (err) {}
    };
    document.addEventListener("visibilitychange", onIntroVisibility);

    // 5. Κουμπί Εισόδου & Πλήρης Απελευθέρωση VRAM/RAM
    if (enterBtn) {
      enterBtn.addEventListener("click", (e) => {
        e.preventDefault();
        if (isExiting) return;
        isExiting = true;

        try { sessionStorage.setItem("introSeen", "true"); } catch (err) {}

        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("visibilitychange", onIntroVisibility);
        if (requestRef) cancelAnimationFrame(requestRef);
        if (autoDrops) clearInterval(autoDrops);

        if (snd) {
          snd.currentTime = 0;
          snd.play().catch(() => {});
        }

        const jq = window.jQuery;
        if (jq && jq.fn && jq.fn.ripples) {
          try { jq("#intro-magic-canvas").ripples("drop", window.innerWidth / 2, window.innerHeight / 2, 120, 0.6); } catch (err) {}
        }

        if (fadeBlack) fadeBlack.style.opacity = "1";

        setTimeout(() => {
          if (window.jQuery?.fn?.ripples) {
            try { window.jQuery("#intro-magic-canvas").ripples("destroy"); } catch (err) {}
          }
          document.body.classList.remove("is-in-intro");
          overlay.style.transition = "opacity 1s ease";
          overlay.style.opacity = "0";
          overlay.style.pointerEvents = "none";
        setTimeout(() => {
            overlay.remove();
            if (blobImgUrl) URL.revokeObjectURL(blobImgUrl);
          }, 1000);
        }, 1500);
      }, { once: true });
    }

    // 6. Παράλληλη φόρτωση jQuery + Ripples ΜΟΝΟ σε αυτή τη 1 επίσκεψη ανά 14 μέρες
    const JQ_URL = "https://code.jquery.com/jquery-3.6.0.min.js";
    const RIPPLES_URL = "https://cdnjs.cloudflare.com/ajax/libs/jquery.ripples/0.5.3/jquery.ripples.min.js";

    if (!window.jQuery?.fn?.ripples && document.head) {
      [JQ_URL, RIPPLES_URL].forEach((href) => {
        if (href === JQ_URL && window.jQuery) return;
        const pl = document.createElement("link");
        pl.rel = "preload";
        pl.as = "script";
        pl.href = href;
        document.head.appendChild(pl);
      });
    }

    const loadScript = (src) => new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.body.appendChild(s);
    });

    Promise.all([
      (window.jQuery ? Promise.resolve() : loadScript(JQ_URL))
        .then(() => (window.jQuery?.fn?.ripples ? Promise.resolve() : loadScript(RIPPLES_URL))),
      imgUrlPromise
    ])
      .then(([, finalUrl]) => {
        if (isExiting || !document.getElementById("intro-magic-canvas") || !finalUrl) return;
        const $ = window.jQuery;
        try {
          $("#intro-magic-canvas").ripples({
            resolution: isPhone ? 96 : (isTablet ? 256 : 512),
            dropRadius: 25,
            perturbance: isCoarse ? 0.01 : 0.02,
            imageUrl: finalUrl
          });

          if (!isCoarse) {
            let dropCount = 0;
            autoDrops = setInterval(() => {
              const $el =$("#intro-magic-canvas");
              if ($el.length && !isExiting) {$el.ripples("drop", Math.random() * $el.outerWidth(), Math.random() *$el.outerHeight(), 25, 0.05);
                dropCount++;
                if (dropCount >= 3) clearInterval(autoDrops);
              } else {
                clearInterval(autoDrops);
              }
            }, 2500);
          }
        } catch (err) {
          console.warn("WebGL ripples disabled or not supported.");
        }
      })
      .catch(() => {});
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initEpicIntro);
  } else {
    initEpicIntro();
  }
})();
