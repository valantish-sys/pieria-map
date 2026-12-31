;(() => {
  "use strict";
  if (!("currentLightboxIndex" in window)) {
    Object.defineProperty(window, "currentLightboxIndex", {
      get: () => window._albCtx?.getLbIdx?.() ?? 0,
      set: (v) => window._albCtx?.setLbIdx?.(v),
      configurable: true
    });
  }
  const ALBUM_SNAP_KEY = window._albCtx?.ALBUM_SNAP_KEY || "dimper_album_snap_v2";
 const getMergedAlbumViewPhotos = (...a) => window._albCtx.getMergedAlbumViewPhotos(...a);
  const dropPendingAlbumPhoto = (...a) => window._albCtx.dropPendingAlbumPhoto(...a);
  const savePendingAlbumPhoto = (...a) => window._albCtx.savePendingAlbumPhoto(...a);
  const getBaseAlbumLimit = () => window._albCtx?.getBaseAlbumLimit?.() ?? (window.innerWidth <= 768 ? 1 : (window.innerWidth <= 992 ? 2 : 3));
  const calcNextAlbumLimit = (c, t) => window._albCtx?.calcNextAlbumLimit?.(c, t) ?? (c + (window.innerWidth <= 768 ? 4 : 9));
const syncAlbumPagerButtons = (s, t) => window._albCtx?.syncAlbumPagerButtons?.(s, t);
  const scrollAlbumIntoPlaceAfterCollapse = () => window._albCtx?.scrollAlbumIntoPlaceAfterCollapse?.();
  const isAlbumHiddenBySwitch = () => Boolean(window._albCtx?.isAlbumHiddenBySwitch?.());
let liteActiveThemeId = "", liteCurrentViewId = "", liteDbLimit = getBaseAlbumLimit(), liteUserExpanded = false, liteUserPickedTheme = false;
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
  const Swal = {
      fire: (opts = {}) => {
        if (window.Swal?.fire) return window.Swal.fire(opts);
        if (opts.didOpen && !opts.icon && opts.showConfirmButton === false) return Promise.resolve({ isConfirmed: false });
        if (opts.showCancelButton) {
          window._showSchoolToast?.(
            "<strong>⚠️ Η προεπισκόπηση δεν φόρτωσε</strong><br>Ελέγξτε τη σύνδεσή σας ή τυχόν Adblock και δοκιμάστε ξανά. Το ανέβασμα ακυρώθηκε.",
            "warn",
            5500
          );
          return Promise.resolve({ isConfirmed: false, value: "" });
        }
        const tone = opts.icon === "error" || opts.icon === "warning" ? "warn" : (opts.icon === "success" ? "ok" : "neutral");
        const cleanBody = String(opts.text || opts.html || "").replace(/<div[\s\S]*?<\/div>/gi, "").replace(/<br\s*\/?>/gi, " ");
        window._showSchoolToast?.(`<strong>${opts.title || "Σχολικό Άλμπουμ"}</strong>${cleanBody ? "<br>" + cleanBody : ""}`, tone, 5000);
        return Promise.resolve({ isConfirmed: true });
      },
      close: () => window.Swal?.close?.(),
      showLoading: () => window.Swal?.showLoading?.(),
      clickConfirm: () => window.Swal?.clickConfirm?.()
    };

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
let userPickedTheme = Boolean(liteUserPickedTheme);
let activeAlbumVer = 0;
let userExpandedFull = Boolean(liteUserExpanded || window._pendingAlbumMore);
let currentDbLimit = userExpandedFull
  ? Math.max(liteDbLimit, getBaseAlbumLimit() + (window._pendingAlbumMore ? (window.innerWidth <= 768 ? 4 : 9) : 0))
  : getBaseAlbumLimit();
delete window._pendingAlbumMore;
let activeQuery = null;
let newPhotoListener = null;
let authReady = false;
let fbPausedBySwitch = false;
let fbSocketOffline = false;
let fbNeedsRenderOnShow = false;
let fbWakeSeq = 0;
let pendingFbWrites = 0;

const ensureFbOnline = () => {
  if (fbSocketOffline) {
    fbSocketOffline = false;
    try { dbPub.goOnline(); } catch (e) {}
  }
};

const finishUploadFlag = () => {
  window.isUploadingPhoto = false;
  if (fbPausedBySwitch && pendingFbWrites === 0 && !fbSocketOffline) {
    fbSocketOffline = true;
    try { dbPub.goOffline(); } catch (e) {}
  }
};

const suspendAlbumFirebase = () => {
  fbPausedBySwitch = true;
  fbWakeSeq++;
  window.stopWatchdog?.();
  try { dbPub.ref("album_settings").off("value"); } catch (e) {}
  if (activeQuery) { try { activeQuery.off(); } catch (e) {} activeQuery = null; }
  if (newPhotoListener) { try { newPhotoListener.off(); } catch (e) {} newPhotoListener = null; }
  if (!window.isUploadingPhoto && pendingFbWrites === 0 && !fbSocketOffline) {
    fbSocketOffline = true;
    try { dbPub.goOffline(); } catch (e) {}
  }
};

const resumeAlbumFirebase = () => {
  if (fbNeedsRenderOnShow || !document.getElementById("masonry-grid")?.children.length) {
    fbNeedsRenderOnShow = false;
    if (typeof window.renderPhotos === "function") window.renderPhotos(false);
  }
  if (!fbPausedBySwitch) return;
  const seq = ++fbWakeSeq;
  const albumEl = document.getElementById("school-album");
  const wakeNow = () => {
    if (seq !== fbWakeSeq || isAlbumHiddenBySwitch()) return;
    if (authReady && typeof initAlbumSettings === "function") {
      ensureFbOnline();
      initAlbumSettings();
    }
  };
  if (albumEl && typeof observeNearStable === "function") observeNearStable(albumEl, wakeNow, "350px");
  else wakeNow();
};

if (window._albCtx) {
  window._albCtx.onFullSwitchChange = (hidden) => {
    if (hidden) suspendAlbumFirebase();
    else resumeAlbumFirebase();
  };
}

window._onPageExit?.((isFinal) => {
  if (isFinal && !window.isUploadingPhoto && pendingFbWrites === 0 && !fbSocketOffline) {
    window.stopWatchdog?.();
    fbSocketOffline = true;
    try { dbPub.goOffline(); } catch (e) {}
  }
});
// --- 🛡️ ΑΝΑΒΑΘΜΙΣΜΕΝΟΣ ΜΗΧΑΝΙΣΜΟΣ ΑΣΦΑΛΕΙΑΣ ΦΟΡΤΩΣΗΣ (WATCHDOG 2.0) ---
let loadingWatchdog = null;
let stuckWatchdog = null; // Νέο χρονόμετρο για ολικό κόλλημα

window.startWatchdog = function() {
  clearTimeout(loadingWatchdog);
  clearTimeout(stuckWatchdog);
  
  loadingWatchdog = setTimeout(() => {
    console.warn("Η σύνδεση καθυστερεί ή κόπηκε. Ενεργοποίηση Watchdog 2.0...");
    
if (dbPub) {
        if (fbPausedBySwitch || isAlbumHiddenBySwitch()) return;
        fbSocketOffline = true;
        dbPub.goOffline(); // Κόβουμε τη νεκρή γραμμή 🔌
        
        // Δίνουμε στο PC μισό δευτερόλεπτο να πάρει "ανάσα"
        setTimeout(() => {
            if (fbPausedBySwitch || isAlbumHiddenBySwitch()) return;
            fbSocketOffline = false;
            dbPub.goOnline(); // Ανοίγουμε μια ολοκαίνουρια γραμμή! ⚡
            
            // Ξανακαλούμε τη βάση από το 0!
            if (typeof initAlbumSettings === "function") {
                initAlbumSettings();
            }
        }, 500);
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
    syncAlbumPagerButtons(0, 0);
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
        if (fbPausedBySwitch || isAlbumHiddenBySwitch()) return;
        fbSocketOffline = true;
        dbPub.goOffline(); // Κόβουμε τη νεκρή γραμμή 🔌
        
        // Δίνουμε στο PC μισό δευτερόλεπτο να πάρει "ανάσα"
        setTimeout(() => {
            if (fbPausedBySwitch || isAlbumHiddenBySwitch()) return;
            fbSocketOffline = false;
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

const initAlbumSettings = () => {
  if (isAlbumHiddenBySwitch()) {
    suspendAlbumFirebase();
    return;
  }
  fbPausedBySwitch = false;
  fbWakeSeq++;
  ensureFbOnline();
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
    
 activeAlbumVer = Number(data.ver) || 0;
  activeThemeId = data.current_theme ? data.current_theme.id : null;
    
    let initialViewId = activeThemeId; 
    if (!initialViewId) {
      const available = Object.keys(data.themes).sort((a,b) => data.themes[b].timestamp - data.themes[a].timestamp);
      if(available.length > 0) initialViewId = available[0];
      else { window.stopWatchdog(); return; }
    }
    
    if (!currentViewId || !userPickedTheme || !data.themes[currentViewId]) {
      currentViewId = initialViewId;
      userPickedTheme = false;
    }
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

const startAppSafely = async () => {
  await authPromise; // <-- ΠΡΟΣΘΗΚΗ: Το script "φρενάρει" εδώ μέχρι να τελειώσει το Auth!
  authReady = true;
  if (isAlbumHiddenBySwitch()) {
    suspendAlbumFirebase();
    return;
  }
  initAlbumSettings();
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startAppSafely);
} else {
  startAppSafely();
}
window.changeTheme = function() {
  const selector = document.getElementById("theme-selector");
  if (!selector) return;
  ensureFbOnline();

currentViewId = selector.value;
  userPickedTheme = Boolean(activeThemeId && currentViewId !== activeThemeId);
  userExpandedFull = false;
  currentDbLimit = getBaseAlbumLimit();
  window.allFetchedAlbumPhotos = []; 
  
  const grid = document.getElementById("masonry-grid");
  if (grid) grid.innerHTML = "";
  
  const emptyState = document.getElementById("empty-state");
  if (emptyState) {
      if (!emptyState.dataset.originalHtml) emptyState.dataset.originalHtml = emptyState.innerHTML;
      emptyState.innerHTML = `<div style="text-align: center; padding: 40px; color: #666;"><span style="font-size: 40px; animation: pulseWatchdog 1.5s infinite ease-in-out;">⏳</span><br><br>Οι αναμνήσεις φορτώνουν...</div>`;
      emptyState.style.display = "block";
  }
  
  syncAlbumPagerButtons(0, 0);

  // Κρύβουμε το κουμπί ανέβασματος αν βλέπουμε παλιό (αρχειοθετημένο) άλμπουμ
// Κρύβουμε το κουμπί ανέβασματος αν βλέπουμε παλιό (αρχειοθετημένο) άλμπουμ
  const btn = document.getElementById("btn-upload");
  if (btn) {
    if (currentViewId === activeThemeId) {
        btn.style.display = "flex";
    } else {
        btn.style.display = "none";
    }
  }
  window._syncAlbumThemeUI?.();
  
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

window._albCtx?.verifyPendingAlbumLite?.(currentViewId)?.then(dropped => {
    if (dropped) window.renderPhotos(false);
  });

// 🚀 Το απόλυτο Query: Φέρνει ΜΟΝΟ όσες ανήκουν στο άλμπουμ ΚΑΙ είναι εγκεκριμένες (90% οικονομία δεδομένων)!
  activeQuery = dbPub.ref("album_photos").orderByChild("theme_status").equalTo(currentViewId + "_approved");
  activeQuery.on("value", snap => {
      let allFetched = [];
      snap.forEach(child => {
          let photoData = child.val(); photoData.id = child.key;
          allFetched.push(photoData); // Έφυγε το if, γιατί το Firebase μας έφερε ΗΔΗ τα σωστά!
      });
      
    let newFetched = allFetched.reverse();
      if (Array.isArray(window.allFetchedAlbumPhotos) && window.allFetchedAlbumPhotos.length > 0) {
          const prevAr = new Map();
          window.allFetchedAlbumPhotos.forEach(p => { if (p?.id && p.ar) prevAr.set(`${p.id}_${p.angle || 0}`, p.ar); });
          newFetched.forEach(p => {
              if (!p.ar) {
                  const sAr = prevAr.get(`${p.id}_${p.angle || 0}`);
                  if (sAr) p.ar = sAr;
              }
          });
      }
   if (userExpandedFull && activeQuery._hydratedOnce && window.allFetchedAlbumPhotos && window.allFetchedAlbumPhotos.length > 0) {
          let diff = newFetched.length - window.allFetchedAlbumPhotos.length;
          if (diff > 0) currentDbLimit += diff;
      }
      activeQuery._hydratedOnce = true;

      window.allFetchedAlbumPhotos = newFetched;
      window.renderPhotos(false);
  }, (error) => {
      // ⚠️ ΠΡΟΣΘΗΚΗ: Πιάνουμε το σφάλμα και κλείνουμε αμέσως το Watchdog!
      console.warn("Αναμονή ταυτοποίησης για τις φωτογραφίες...");
      window.stopWatchdog();
  });
}

window.renderPhotos = function(isLoadMore) {
  window.stopWatchdog();
  if (isAlbumHiddenBySwitch()) {
    fbNeedsRenderOnShow = true;
    return;
  }
  fbNeedsRenderOnShow = false;
  const grid = document.getElementById("masonry-grid");
  if (!grid) return;
  const emptyState = document.getElementById("empty-state");
  const btnLoadMore = document.getElementById("btn-load-more");

const uploadBtn = document.getElementById("btn-upload");
  if (uploadBtn) {
    uploadBtn.style.display = (Boolean(activeThemeId) && currentViewId === activeThemeId) ? "flex" : "none";
  }
  window._syncAlbumThemeUI?.();
let allFetched = window.allFetchedAlbumPhotos || [];
 const mergedView = getMergedAlbumViewPhotos(currentViewId, allFetched, currentDbLimit);
 let hasMore = mergedView.hasMore;
 let photos = mergedView.photos;
 let fullAlbumList = mergedView.allPhotos;
 if (photos.length > 0) grid.dataset.cachedPainted = "1";
 
 // 🛡️ Αποτροπή Αποσυγχρονισμού. Αν ανέβει νέα φώτο Live όσο το Lightbox είναι ανοιχτό,
 // διορθώνουμε τον δείκτη αλλιώς ο χρήστης θα κάνει swipe σε λάθος φωτογραφίες!
let lb = document.getElementById('album-dynamic-lightbox');
 if (lb && lb.style.display === 'flex' && window.albumPhotosList && window.albumPhotosList[currentLightboxIndex]) {
     let currentViewingId = window.albumPhotosList[currentLightboxIndex].id;
     window.albumPhotosList = fullAlbumList;
     let newIndex = window.albumPhotosList.findIndex(p => p.id === currentViewingId);
     if (newIndex !== -1) {
        currentLightboxIndex = newIndex;
        window.updateLightboxContent(); 
     } else {
        window.closeAlbumLightbox();
     }
 } else {
     window.albumPhotosList = fullAlbumList;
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
      if (existingImg) {
        delete existingImg.dataset.albParkedSrc;
        if (existingImg.getAttribute("src") !== optimizedUrl) {
          existingImg.src = optimizedUrl;
        }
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
      const arVal = Number(photo.ar) > 0.2 ? Number(photo.ar) : (4 / 3);
      const dimH = Math.max(300, Math.round(1200 / arVal));
      const lazyAttr = (!isLoadMore && index < getBaseAlbumLimit()) ? "" : ' loading="lazy"';
      newDiv.innerHTML = `${isPend ? `<div class="polaroid-pending-badge">⏳ Σε αναμονή έγκρισης</div>` : ""}<img src="${optimizedUrl}" width="1200" height="${dimH}"${lazyAttr} decoding="async" alt="Σχολική Ανάμνηση">${safeCaption ? `<div class="polaroid-caption">${safeCaption}</div>` : ""}`;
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
    syncAlbumPagerButtons(photos.length, fullAlbumList.length);
  } else {
    if (grid) grid.style.display = "none";
    if (emptyState) {
        if (emptyState.dataset.originalHtml) emptyState.innerHTML = emptyState.dataset.originalHtml;
        emptyState.style.display = "block";
    }
    syncAlbumPagerButtons(0, 0);
  }

if (!isLoadMore && currentViewId && currentViewId === activeThemeId) {
    const snapPayload = JSON.stringify({
      ts: Date.now(),
      ver: activeAlbumVer,
      activeId: activeThemeId,
      viewId: currentViewId,
      themeName: document.getElementById("display-theme")?.innerText || "",
      selectorHtml: document.getElementById("theme-selector")?.innerHTML || "",
      total: allFetched.length,
      photos: allFetched.slice(0, 15).map(p => ({ id: p.id, url: p.url, caption: p.caption || "", angle: p.angle || 0, ...(p.ar ? { ar: p.ar } : {}) }))
    });
    try {
      localStorage.setItem(ALBUM_SNAP_KEY, snapPayload);
    } catch (e) {}
  }
if (btnLoadMore && btnLoadMore.style.pointerEvents === "none") {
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
  if (!btnLoadMore || btnLoadMore.style.pointerEvents === "none") return;
  userExpandedFull = true;
  const totalCount = (window.albumPhotosList || window.allFetchedAlbumPhotos || []).length;
  currentDbLimit = calcNextAlbumLimit(currentDbLimit, totalCount);
  window.loadPhotos(true);
};

window.collapseAlbumPhotos = function() {
  userExpandedFull = false;
  currentDbLimit = getBaseAlbumLimit();
  window.renderPhotos(false);
  scrollAlbumIntoPlaceAfterCollapse();
};

observeBodyResize?.(() => {
  if (!userExpandedFull) {
    const nextBase = getBaseAlbumLimit();
    if (currentDbLimit !== nextBase) {
      currentDbLimit = nextBase;
      window.renderPhotos(false);
    }
  }
});

window.canUserUpload = async function() {
  ensureFbOnline();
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
  if(!file) { finishUploadFlag(); return; }
  ensureFbOnline();
  
// Μεταφορά του ελέγχου εδώ! (Ο έλεγχος γίνεται αφού ανοίξει η συλλογή και διαλέξει αρχείο)
  const isAllowed = await window.canUserUpload();
  if (!isAllowed) {
    document.getElementById('file-upload').value = '';
    finishUploadFlag(); // Ξεκλείδωμα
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
    finishUploadFlag();
    return;
  }
  
// Έλεγχος αρχείου ΠΡΙΝ το pop-up!
  if (!file.type.startsWith('image/')) {
    Swal.fire({ icon: 'warning', title: 'Λάθος Αρχείο', text: 'Παρακαλώ επιλέξτε μόνο εικόνες (jpg, png κλπ).', confirmButtonColor: '#1e6cff' });
    document.getElementById('file-upload').value = '';
    finishUploadFlag();
    return;
  }
  if (file.size > 50 * 1024 * 1024) {
    Swal.fire({ icon: 'warning', title: 'Πολύ Μεγάλο Αρχείο', text: 'Επιλέξτε φωτογραφία έως 50MB.', confirmButtonColor: '#1e6cff' });
    document.getElementById('file-upload').value = '';
    finishUploadFlag();
    return;
  }

  // Υποδειγματοληψία OOM-Safe (~96% λιγότερη RAM σε κάμερες 48MP/64MP/108MP) ΠΡΙΝ ανοίξει το πληκτρολόγιο
  const downscaleAlbumPhoto = async (srcFile) => {
    let source = null;
    if (typeof window.createImageBitmap === "function") {
      if (srcFile.size > 600 * 1024) {
        try {
          source = await window.createImageBitmap(srcFile, { resizeWidth: 1280, resizeQuality: "high" });
        } catch (e) {}
      }
      if (!source) {
        try { source = await window.createImageBitmap(srcFile); } catch (e) {}
      }
    }
    if (!source) {
      source = await new Promise((resolve, reject) => {
        const tmpUrl = URL.createObjectURL(srcFile);
        const im = new Image();
        im.decoding = "async";
        im.onload = () => { URL.revokeObjectURL(tmpUrl); resolve(im); };
        im.onerror = (err) => { URL.revokeObjectURL(tmpUrl); reject(err); };
        im.src = tmpUrl;
      });
    }

    const canvas = document.createElement("canvas");
    try {
      const MAX_DIM = 1200;
      let width = source.width || source.naturalWidth || 0;
      let height = source.height || source.naturalHeight || 0;
      if (!width || !height) throw new Error("BAD_DIM");
      if (width > height && width > MAX_DIM) {
        height = Math.round(height * (MAX_DIM / width));
        width = MAX_DIM;
      } else if (height >= width && height > MAX_DIM) {
        width = Math.round(width * (MAX_DIM / height));
        height = MAX_DIM;
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("NO_CTX");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(source, 0, 0, width, height);
      if (typeof source.close === "function") source.close();
      source = null;

      const outBlob = await new Promise(res => canvas.toBlob(res, "image/jpeg", 0.85));
      if (!outBlob) throw new Error("BLOB_FAIL");
      return outBlob;
    } finally {
      if (source && typeof source.close === "function") source.close();
      canvas.width = 0;
      canvas.height = 0;
    }
  };

  let blob = null;
  try {
    blob = await downscaleAlbumPhoto(file);
} catch (err) {
    console.error("Σφάλμα ανάγνωσης εικόνας:", err);
    Swal.fire({ icon: 'error', title: 'Σφάλμα Εικόνας', text: 'Το αρχείο δεν μπορεί να διαβαστεί. Δοκιμάστε άλλη φωτογραφία.', confirmButtonColor: '#e74c3c' });
    finishUploadFlag();
    return;
  } finally {
    const fInp = document.getElementById('file-upload');
    if (fInp) fInp.value = '';
  }

  // Προεπισκόπηση από το ήδη ελαφρύ blob (~150KB αντί για 15MB)
  const previewUrl = URL.createObjectURL(blob);

  const { value: userCaption, isConfirmed } = await Swal.fire({
    title: 'Η Polaroid σου! ✨',
    html: `
      <div style="background: #fff; padding: 12px 12px 35px 12px; border-radius: 4px; box-shadow: 0 8px 20px rgba(0,0,0,0.15); max-width: 260px; margin: 10px auto 20px auto; transform: rotate(-2deg); position: relative;">
        <div style="position: absolute; top: -15px; left: 50%; transform: translateX(-50%); font-size: 26px; z-index: 3; filter: drop-shadow(0 3px 3px rgba(0,0,0,0.3));">📌</div>
        <img src="${previewUrl}" style="width: 100%; height: 200px; object-fit: cover; border-radius: 2px; display: block; background: #f4f4f4;">
       <div id="live-caption" style="font-family: 'Playpen Sans', cursive; font-size: 16px; font-weight: 700; color: #333; text-align: center; margin-top: 10px; min-height: 28px; line-height: 1.3; word-wrap: break-word;"></div>
      </div>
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
    blob = null;
    finishUploadFlag();
    return;
  }

  Swal.fire({
    title: 'Ανεβαίνει...',
    html: 'Παρακαλώ περιμένετε ⏳',
    allowOutsideClick: false,
    allowEscapeKey: false,
    showConfirmButton: false,
    didOpen: () => { Swal.showLoading(); }
  });

  const formData = new FormData();
  formData.append("file", blob, "photo.jpg");
  blob = null;
  
        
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
    
   ensureFbOnline();
         pendingFbWrites++;
         const firebasePushPromise = dbPub.ref("album_photos").push({
              url: data.secure_url,
              caption: userCaption || "",
              theme_id: activeThemeId,
              status: "pending",
              theme_status: activeThemeId + "_pending", // <--- ΝΕΟ ΠΕΔΙΟ
              timestamp: firebase.database.ServerValue.TIMESTAMP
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
            const logUploadProm = (currentUserUid && !currentUserUid.startsWith("guest_"))
                ? dbPub.ref(`user_uploads/${currentUserUid}`).push(firebase.database.ServerValue.TIMESTAMP).catch(() => {})
                : Promise.resolve();
            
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
            logUploadProm.finally(() => {
              pendingFbWrites = Math.max(0, pendingFbWrites - 1);
              finishUploadFlag();
            });
            
            }).catch(err => {
                clearTimeout(slowUploadTimer);
                pendingFbWrites = Math.max(0, pendingFbWrites - 1);
                Swal.fire({ icon: 'error', title: 'Σφάλμα Αποθήκευσης', text: 'Χάθηκε η σύνδεση με τη βάση δεδομένων. Δοκιμάστε ξανά!', confirmButtonColor: '#e74c3c' });
                finishUploadFlag();
            });
          } else {
            Swal.fire({ icon: 'error', title: 'Σφάλμα', text: 'Αποτυχία ανεβάσματος (Cloudflare). Δοκιμάστε ξανά.', confirmButtonColor: '#e74c3c' });
            finishUploadFlag();
          }
        })
       .catch(err => {
          clearTimeout(uploadTimeout);
          let errorMsg = err.name === 'AbortError' ? 'Αργή σύνδεση! Το ανέβασμα ακυρώθηκε.' : 'Υπήρξε πρόβλημα δικτύου. Δοκιμάστε ξανά.';
          Swal.fire({ icon: 'error', title: 'Σφάλμα', text: errorMsg, confirmButtonColor: '#e74c3c' });
          finishUploadFlag();
        });
};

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
  }; 

window._initSchoolAlbumApp = () => {
    ({ liteActiveThemeId = "", liteCurrentViewId = "", liteDbLimit = getBaseAlbumLimit(), liteUserExpanded = false, liteUserPickedTheme = false } = window._albCtx?.getLiteState?.() || {});
    return initSchoolAlbumApp();
  };
})();

;(() => {
  "use strict";
  const sPop = document.getElementById("search-pop");
  const DOM = { html: document.documentElement, body: document.body, sPop };
  const closeAllMenus = (ex) => window._closeAllMenus?.(ex);
  const rawTargets = window._sisTargets || [];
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
        #sis-modal-overlay .sis-parents-cta-bar {
          display: flex !important;
          align-items: center !important;
          justify-content: space-between !important;
          flex-wrap: wrap !important;
          gap: 8px !important;
          margin: 2px 2px 8px !important;
          padding: 9px 12px !important;
          border-radius: 11px !important;
          background: #eff6ff !important;
          border: 1px solid #bfdbfe !important;
          font-size: 12.5px !important;
          font-weight: 700 !important;
          color: #1e3a8a !important;
        }
        #sis-modal-overlay .sis-parents-cta-bar a {
          color: #1d4ed8 !important;
          font-weight: 800 !important;
          text-decoration: none !important;
          white-space: nowrap !important;
        }
        #sis-modal-overlay a.sis-empty-cta {
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          margin-top: 12px !important;
          padding: 9px 16px !important;
          border-radius: 999px !important;
          background: #2563eb !important;
          color: #ffffff !important;
          font-size: 13px !important;
          font-weight: 800 !important;
          text-decoration: none !important;
        }
        html.a11y-contrast #sis-modal-overlay .sis-parents-cta-bar {
          background: #0f172a !important;
          border-color: #facc15 !important;
          color: #f8fafc !important;
        }
        html.a11y-contrast #sis-modal-overlay .sis-parents-cta-bar a { color: #facc15 !important; }
        html.a11y-contrast #sis-modal-overlay a.sis-empty-cta { background: #facc15 !important; color: #0f172a !important; }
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
      html.a11y-contrast .sis-results-box a.sis-item:hover,
        html.a11y-contrast .sis-results-box a.sis-item.is-active,
        html.a11y-contrast #sis-modal-overlay a.sis-modal-item:hover,
        html.a11y-contrast #sis-modal-overlay a.sis-modal-item.is-active {
          background: #0f172a !important;
          outline: 1px solid #facc15 !important;
        }
        html.a11y-contrast #sis-modal-overlay button.sis-tab:not(.is-active),
        html.a11y-contrast #sis-modal-overlay button.sis-modal-close {
          background: #0f172a !important;
          border-color: rgba(148, 163, 184, 0.4) !important;
          color: #f8fafc !important;
        }
        html.a11y-contrast #sis-modal-overlay button.sis-tab.is-active,
        html.a11y-contrast #sis-modal-overlay button.sis-modal-loadmore {
          background: #facc15 !important;
          border-color: #facc15 !important;
          color: #0f172a !important;
        }
        html.a11y-contrast .sis-results-box button.sis-more {
          color: #facc15 !important;
          border-top-color: rgba(250, 204, 21, 0.35) !important;
        }
        html.a11y-contrast .sis-results-box button.sis-more:hover,
        html.a11y-contrast .sis-results-box button.sis-more.is-active {
          background: #0f172a !important;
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

const CACHE_KEY = 'smart_blog_search_v8';
    try {
      localStorage.removeItem('smart_blog_search_v1');
      localStorage.removeItem('smart_blog_search_v2');
      localStorage.removeItem('smart_blog_search_v3');
      localStorage.removeItem('smart_blog_search_v4');
      localStorage.removeItem('smart_blog_search_v5');
      localStorage.removeItem('smart_blog_search_v6');
      localStorage.removeItem('smart_blog_search_v7');
    } catch (e) {}
   const LIB_JSON_URL = 'https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/vivliothiki3.json';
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

    const EN_TO_EL_KEY = {
      a: 'α', b: 'β', c: 'ψ', d: 'δ', e: 'ε', f: 'φ', g: 'γ', h: 'η',
      i: 'ι', j: 'ξ', k: 'κ', l: 'λ', m: 'μ', n: 'ν', o: 'ο', p: 'π',
      r: 'ρ', s: 'σ', t: 'τ', u: 'θ', v: 'ω', w: 'σ', x: 'χ', y: 'υ', z: 'ζ'
    };
    const latinToGreekKey = (s) => (
      /^[a-z]+[0-9]*$/.test(s) && !s.includes('q')
        ? s.replace(/[a-z]/g, ch => EN_TO_EL_KEY[ch] || ch)
        : ''
    );

    // ΒΕΛΤΙΣΤΟΠΟΙΗΣΗ: Άμεση έξοδος σε κενά πεδία & ένωση ακρωνυμίων με τελείες (Ε.Δ.Υ. -> εδυ) ή παύλα/απόστροφο
    const buildSearchable = (str) => {
      if (!str) return '';
      const g = normGreek(str);
      const fused = /[-.'’ʼ‐‑‒–—]/.test(g)
        ? g.match(/[\p{L}\p{N}]+(?:[-.'’ʼ‐‑‒–—][\p{L}\p{N}]+)+/gu)
        : null;
      const spaced = g.replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim();
      if (!fused) return spaced;
      const compactExtra = fused.map(w => w.replace(/[-.'’ʼ‐‑‒–—]+/g, '')).join(' ');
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
      const keys = Object.keys(parentMap).sort((a, b) => (Number(parentMap[b]?.timestamp) || 0) - (Number(parentMap[a]?.timestamp) || 0));
      for (let i = 0; i < keys.length; i++) {
        const key = keys[i];
        const p = parentMap[key];
        if (!p || typeof p !== 'object') continue;
        const cleanTitle = stripHtml(p.title || '').trim() || 'Άρθρο Γονέα';
        const href = `${homePrefix}#fb-post-${key}`;
        const ts = Number(p.timestamp) || 0;
        const { badge: dBadge, day } = ts > 0 ? formatPostDate(ts) : { badge: '', day: 0 };
        const badgeLbl = dBadge && dBadge !== 'Άρθρο' ? `👨‍👩‍👧‍👦 ${dBadge}` : '👨‍👩‍👧‍👦 Φωνή σου';
        const nTitle = buildSearchable(cleanTitle);
        const nLabels = buildSearchable(`η φωνη σου γονεισ ${stripHtml(p.author || '')}`);
        const cleanBody = stripHtml(String(p.content || '').replace(/\[READ_MORE\]/g, ' ')).slice(0, 800);
        const nBody = compactBodyWords(cleanBody, nTitle, nLabels);
        out.push([4, cleanTitle, href, badgeLbl, nTitle, nLabels, nBody, day]);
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
          const pagesTask = fetch(`/feeds/pages/default?alt=json&max-results=150`)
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
              if (!linkObj?.href) continue;
            const href = toRelativeHref(linkObj.href);
              if (href.includes('/p/body-margin-0-background-color-000.html') || href.includes('/p/pschcampusroot-pschcampusroot-box.html')) continue;
              const title = (entry?.title?.$t || '').trim();
              if (!title) continue;
              const rawHtml = entry.content?.$t || entry.summary?.$t || '';
              if (!detectedLibPath && (href.includes('/p/blog-page_22.html') || rawHtml.includes('premium-lib-container') || rawHtml.includes('vivliothiki3.json'))) {
                detectedLibPath = href.split('?')[0].split('#')[0];
              }
              const nTitle = buildSearchable(title);
              const nBody = compactBodyWords(stripHtml(rawHtml).slice(0, 16000), nTitle, '');
              pageTuples.push([1, title, href, '📌 Σελίδα', nTitle, '', nBody, 0]);
              if ((i & 7) === 7) await maybeYield();
            }
        } else {
            pageTuples = fallbackStored.filter(t => t[0] === 1 && !String(t[2] || '').includes('/p/body-margin-0-background-color-000.html') && !String(t[2] || '').includes('/p/pschcampusroot-pschcampusroot-box.html'));
          }
       pageTuples.unshift(
            [
              1,
              '🗺️ Γνωρίζω το Σχολείο μου (Αυλή, Πρωτάκια & Άσκηση Σεισμού)',
              '/p/pschcampusroot-pschcampusroot-box.html',
              '🗺️ Κάτοψη Αυλής',
              buildSearchable('Γνωρίζω το Σχολείο μου Αυλή Κάτοψη Ξενάγηση Πρωτακίων Άσκηση Σεισμού'),
              buildSearchable('πρωτακια α ταξη υπογεια διαβαση αυλοπορτα βρυσεσ wc τουαλετεσ γηπεδα μπασκετ ποδοσφαιρο βολει γραφεια εισοδοσ ντετεκτιβ δεντρα χωροι'),
              '',
              0
            ],
            [
              1,
              '🥽 3D Αίθουσα Σχολικής Βιβλιοθήκης',
              '/p/body-margin-0-background-color-000.html',
              '🥽 3D Αίθουσα',
              buildSearchable('3D Αίθουσα Σχολικής Βιβλιοθήκης Εικονική Περιήγηση'),
              buildSearchable('ξεναγηση ραφια βιβλια ταξεισ vr 3d'),
              '',
              0
            ]
          );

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

   // Συμπυκνωμένος χάρτης για φωτισμό όρων όπως "e-class" ή "Ε.Δ.Υ." ακόμα κι αν ο χρήστης γράψει "eclass" / "εδυ"
      let compactStr = '';
      const compactToOrig = [];
      for (let i = 0; i < normStr.length; i++) {
        const c = normStr[i];
        const isJoiner = /[-.'’ʼ‐‑‒–—]/.test(c);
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

  const matchAltGreek = (haystack, alt) => (
      alt.length <= 3 ? hasWordStart(haystack, alt) : haystack.includes(alt)
    );

    // Κοινή μηχανή ταύτισης & βαθμολόγησης (Στατικές Σελίδες πρώτες + Ε.Δ.Υ./ΕΔΥ + A1/Α1 & e-class/eclass)
    const computeSearchMatches = (rawVal) => {
      const trimmed = String(rawVal || '').trim();
      const normRaw = normGreek(trimmed);
      const cleanQ = normRaw.replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim();
      const compactQ = normRaw.replace(/[-.'’ʼ‐‑‒–—]+/g, '').replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim();

      const rawChunks = normRaw
        .replace(/[^\p{L}\p{N}\s.'’ʼ‐‑‒–—-]+/gu, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean);

      const groups = [];
      const tokens = [];

      for (let c = 0; c < rawChunks.length; c++) {
        const parts = rawChunks[c].split(/[-.'’ʼ‐‑‒–—]+/).filter(Boolean);
        if (!parts.length) continue;
        const fused = parts.join('');
        const alt = latinToGreekKey(fused);
        groups.push({ fused, parts: parts.length > 1 ? parts : null, alt });
        tokens.push(fused);
        if (alt) tokens.push(alt);
        if (parts.length > 1) {
          parts.forEach(p => { if (p.length >= 2) tokens.push(p); });
        }
      }

    if (!groups.length) {
        return { trimmed, tokens: [], all: [], pages: [], books: [], posts: [], parents: [] };
      }

      const todayDays = Math.floor(Date.now() / 86400000);
      const matches = [];

      for (let i = 0; i < indexItems.length; i++) {
        const it = indexItems[i];
        let allMatched = true;
        for (let gIdx = 0; gIdx < groups.length; gIdx++) {
          const g = groups[gIdx];
          const ok = (g.parts
            ? (matchToken(it.nAll, g.fused) || g.parts.every(p => matchToken(it.nAll, p)))
            : matchToken(it.nAll, g.fused)) || (Boolean(g.alt) && matchAltGreek(it.nAll, g.alt));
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
          const alt = groups[gIdx].alt;
          const parts = groups[gIdx].parts;
          if (hasWordStart(it.nTitle, tok) || (alt && hasWordStart(it.nTitle, alt)) || (parts && parts.every(p => hasWordStart(it.nTitle, p)))) {
            score += 50;
            titleHit = true;
          } else if (it.nTitle.includes(tok) || (alt && matchAltGreek(it.nTitle, alt)) || (parts && parts.every(p => matchToken(it.nTitle, p)))) {
            score += 30;
            titleHit = true;
          } else if (it.nLabels.includes(tok) || (alt && matchAltGreek(it.nLabels, alt)) || (parts && parts.every(p => matchToken(it.nLabels, p)))) {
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
      const parents = [];

      for (let i = 0; i < matches.length; i++) {
        const m = matches[i];
        if (m.item.type === 1) {
          if (m.titleHit) titlePages.push(m);
          else if (bodyPagesLead.length < 2) bodyPagesLead.push(m);
          else bodyPagesRest.push(m);
        } else {
          otherItems.push(m);
          if (m.item.type === 2) books.push(m);
          else if (m.item.type === 4) parents.push(m);
          else posts.push(m);
        }
      }

      return {
        trimmed,
        tokens,
        all: [...titlePages, ...bodyPagesLead, ...otherItems, ...bodyPagesRest],
        pages: [...titlePages, ...bodyPagesLead, ...bodyPagesRest],
        books,
        posts,
        parents
      };
    };

    // --- ΑΝΑΔΥΟΜΕΝΟ ΠΑΡΑΘΥΡΟ ΟΛΩΝ ΤΩΝ ΑΠΟΤΕΛΕΣΜΑΤΩΝ ΜΕ ΦΙΛΤΡΑ (5η Καρτέλα Γονέων) ---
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
          <button type="button" class="sis-tab" data-tab="parents">👨‍👩‍👧‍👦 Γονείς (0)</button>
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

    const getTabLabelBase = (t) => (
      t === 'all' ? 'Όλα' : (t === 'pages' ? '📌 Σελίδες' : (t === 'books' ? '📖 Βιβλία' : (t === 'parents' ? '👨‍👩‍👧‍👦 Γονείς' : '📰 Άρθρα')))
    );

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

    modalOverlay.addEventListener('touchmove', (e) => {
      if (!e.target.closest('.sis-modal-body, .sis-modal-tabs')) {
        if (e.cancelable) e.preventDefault();
      }
    }, { passive: false });

    const resetModalTabCounts = (parentTotal = 0) => {
      modalTabs.forEach(btn => {
        const t = btn.dataset.tab;
        const cnt = t === 'parents' ? parentTotal : 0;
        btn.textContent = `${getTabLabelBase(t)} (${cnt})`;
        btn.classList.toggle('is-active', t === activeTab);
      });
    };

    const emptyParentsHtml = () => (
      `<div class="sis-modal-empty">` +
        `👨‍👩‍👧‍👦 Δεν υπάρχουν ακόμη δημοσιευμένες αναρτήσεις γονέων.<br>` +
        `<a class="sis-empty-cta" href="/p/blog-page_01.html">✍️ Κάντε την 1η ανάρτηση στη «Φωνή σου!» &rarr;</a>` +
      `</div>`
    );

    const parentsTopBannerHtml = `<div class="sis-parents-cta-bar"><span>👨‍👩‍👧‍👦 Η Φωνή σου! · Δημοσιεύσεις Γονέων</span><a href="/p/blog-page_01.html">✍️ Νέα ανάρτηση &rarr;</a></div>`;

    const renderModalResults = (resetScroll = true) => {
      const trimmed = String(modalInput.value || '').trim();
      modalActiveIdx = -1;

      if (indexItems.length === 0 && isIndexing) {
        modalBody.innerHTML = `<div class="sis-modal-empty">⏳ Προετοιμασία πλήρους καταλόγου...</div>`;
        return;
      }

      const allParentItems = indexItems.filter(it => it.type === 4);

      if (trimmed.length < 2) {
        resetModalTabCounts(allParentItems.length);
        if (activeTab === 'parents') {
          if (isIndexing && allParentItems.length === 0) {
            modalBody.innerHTML = `<div class="sis-modal-empty">⏳ Φόρτωση αναρτήσεων γονέων...</div>`;
            return;
          }
          if (allParentItems.length === 0) {
            modalBody.innerHTML = emptyParentsHtml();
            return;
          }
          const sliceP = allParentItems.slice(0, visibleLimit);
          const rowsP = sliceP.map(item => `
            <a class="sis-modal-item" href="${escapeHtml(item.href)}">
              <span class="sis-title">${escapeHtml(item.title)}</span>
              <span class="sis-badge ${getBadgeCls(item.type)}">${escapeHtml(item.badge)}</span>
            </a>
          `).join('');
          const remP = allParentItems.length - sliceP.length;
          const moreP = remP > 0
            ? `<button type="button" class="sis-modal-loadmore">Εμφάνιση υπολοίπων (${remP}) &darr;</button>`
            : '';
          modalBody.innerHTML = parentsTopBannerHtml + rowsP + moreP;
          if (resetScroll) modalBody.scrollTop = 0;
          return;
        }
        const promptMsg = trimmed.length === 1
          ? 'Πληκτρολογήστε τουλάχιστον 2 χαρακτήρες (ή πατήστε «👨‍👩‍👧‍👦 Γονείς» για όλες τις αναρτήσεις γονέων).'
          : 'Πληκτρολογήστε μια λέξη ή πατήστε «👨‍👩‍👧‍👦 Γονείς» για όλες τις αναρτήσεις γονέων.';
        modalBody.innerHTML = `<div class="sis-modal-empty">${promptMsg}</div>`;
        return;
      }

      const res = computeSearchMatches(trimmed);
      if (!res.tokens.length) {
        resetModalTabCounts(allParentItems.length);
        modalBody.innerHTML = `<div class="sis-modal-empty">Πληκτρολογήστε μια λέξη για αναζήτηση.</div>`;
        return;
      }

      const counts = {
        all: res.all.length,
        pages: res.pages.length,
        books: res.books.length,
        posts: res.posts.length,
        parents: res.parents.length
      };

      modalTabs.forEach(btn => {
        const t = btn.dataset.tab;
        btn.textContent = `${getTabLabelBase(t)} (${counts[t] || 0})`;
        btn.classList.toggle('is-active', t === activeTab);
      });

      const currentList = res[activeTab] || res.all;

      if (currentList.length === 0) {
        if (activeTab === 'parents' && allParentItems.length === 0) {
          modalBody.innerHTML = emptyParentsHtml();
          return;
        }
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

      modalBody.innerHTML = (activeTab === 'parents' ? parentsTopBannerHtml : '') + rowsHtml + loadMoreHtml;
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

    const openResultsModal = (initialQuery, srcInput = null, initialTab = 'all') => {
      const q = String(initialQuery ?? '').trim();
      lastSourceInput = srcInput;
      srcInput?.blur();
      searchInstances.forEach(inst => inst.close());
      if (sPop) sPop.classList.remove('is-open');

      DOM.html.classList.add('sis-modal-lock');
      DOM.body.classList.add('sis-modal-lock');

      activeTab = initialTab || 'all';
      visibleLimit = MODAL_CHUNK;
      modalInput.value = q;
      modalOverlay.classList.add('is-open');
      window._modalBackGuard?.open('sis-modal', () => closeResultsModal(true), modalOverlay);
      bindModalVp(true);
      syncModalViewport();
      const p = ensureIndexLoaded();
      renderModalResults(true);
      window.requestAnimationFrame(() => {
        modalTabs.find(b => b.dataset.tab === activeTab)?.scrollIntoView({ block: 'nearest', inline: 'center' });
      });
      p.then(() => {
        if (modalOverlay.classList.contains('is-open')) renderModalResults(false);
      });

      if (activeTab !== 'parents' && !window.matchMedia('(pointer: coarse)').matches) {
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
        if (window._interceptVtourUrl?.(modalLink.href) || window._interceptCampusUrl?.(modalLink.href)) {
          e.preventDefault();
          return;
        }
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
            window._showSchoolToast?.('✍️ Γράψτε μια λέξη για αναζήτηση στη <strong>Wikipedia</strong>.', 'neutral', 2800);
            inputEl.focus({ preventScroll: true });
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
          window._showSchoolToast?.('🔍 Πληκτρολογήστε τουλάχιστον <strong>2 γράμματα</strong> για αναζήτηση.', 'neutral', 2800);
          inputEl.focus({ preventScroll: true });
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
            } else if (window._interceptVtourUrl?.(navEls[localActiveIdx].href) || window._interceptCampusUrl?.(navEls[localActiveIdx].href)) {
              if (isPopup) rootEl.classList.remove('is-open');
              closeInstance();
              inputEl.blur();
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
          if (window._interceptVtourUrl?.(clickedLink.href) || window._interceptCampusUrl?.(clickedLink.href)) {
            e.preventDefault();
            return;
          }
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

  window._bootInstantSearchCore = () => {
    bootInstantSearchCore();
    window._sisBooted = true;
    window._openSisModal = openModalApi;
    rawTargets.forEach(({ rootEl, inputEl, isPopup }) => {
      if (inputEl.value.trim().length >= 1 && (isPopup ? rootEl.classList.contains("is-open") : document.activeElement === inputEl)) {
        inputEl.dispatchEvent(new Event("input"));
      }
    });
  };
})();
