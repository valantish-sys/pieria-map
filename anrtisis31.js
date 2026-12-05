(() => {
  "use strict";

  const studio = document.getElementById("quantum-post-studio");
  if (!studio || studio.dataset.bound === "1") return;
  studio.dataset.bound = "1";

  const authorEl = document.getElementById("p-author");
  const titleEl = document.getElementById("p-title");
  const contentEl = document.getElementById("p-content");
  const ytInputEl = document.getElementById("p-youtube");
  const fileInputEl = document.getElementById("p-image");
  const dropZone = document.getElementById("p-drop-zone");
  const dropLabel = document.getElementById("p-drop-label");
  const photoStage = document.getElementById("p-photo-stage");
  const imgPrev = document.getElementById("p-img-preview");
  const ytStage = document.getElementById("p-yt-stage");
  const ytThumb = document.getElementById("p-yt-thumb");
  const saveStatusEl = document.getElementById("p-save-status");
  const submitBtn = document.getElementById("p-submit-btn");
  const previewModal = document.getElementById("p-preview-modal");
  const emojiPopover = document.getElementById("p-emoji-popover");
  const emojiToggleBtn = document.getElementById("btn-emoji-toggle");
  const emojiGrid = document.getElementById("p-emoji-grid");
  const emojiTargetLbl = document.getElementById("p-emoji-target-lbl");

  if (previewModal && previewModal.parentNode !== document.body) {
    document.body.appendChild(previewModal);
  }

  let selectedFile = null;
  let activeBlobUrl = "";
  let isSubmitting = false;
  let currentRotation = 0;
  let activeYouTubeId = null;
  let selectedRole = "";
  let activeMediaTab = "photo";
  let lastInsertTarget = "content";
  let savedContentRange = null;
  let draftTimer = null;
  let saveBadgeTimer = null;

  const LIMITS = { author: 40, title: 100, content: 1500 };
  const DRAFT_KEY = "post_draft";
  const YT_REGEX = /(?:https?:\/\/)?(?:(?:www|m|music)\.)?(?:youtube(?:-nocookie)?\.com\/(?:shorts\/|live\/|embed\/|v\/|watch\?(?:.*&)?v=)|youtu\.be\/)([A-Za-z0-9_-]{11})/i;

  const EMOJI_CATS = {
    school: ["📚", "📖", "✏️", "🖊️", "🎒", "🏫", "💡", "🏆", "🧩", "🎓", "📝", "🔍"],
    art:    ["🎨", "🎭", "🎵", "🎶", "📸", "🎬", "✨", "🌈", "🖌️", "🧶", "🎪", "⭐"],
    nature: ["🌍", "🌿", "🌻", "🔬", "🚀", "🐾", "🦋", "⚽", "🏀", "🏊", "🚲", "🧪"],
    smile:  ["😊", "😄", "🌟", "❤️", "👏", "🙌", "🤔", "🎉", "🤩", "👍", "💪", "🕊️"]
  };

  /* --- 1. ΑΣΦΑΛΗΣ ΚΑΘΑΡΙΣΜΟΣ HTML (0 XSS & 0 Διπλά <ul> στην Αρχική) --- */
  const escText = (s) => String(s || "")
    .replace(/\u00A0/g, " ")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

  const sanitizeNodeList = (parent, insideLi = false) => {
    let out = "";
    parent.childNodes.forEach((node) => {
      if (node.nodeType === 3) {
        const raw = node.nodeValue || "";
        out += insideLi
          ? escText(raw.replace(/[\r\n]+/g, " "))
          : escText(raw).replace(/\r?\n/g, "<br>");
        return;
      }
      if (node.nodeType !== 1) return;
      const tag = node.tagName.toUpperCase();
      if (tag === "SCRIPT" || tag === "STYLE") return;
      if (tag === "BR") {
        out += insideLi ? " " : "<br>";
        return;
      }
      if (tag === "B" || tag === "STRONG") {
        const inner = sanitizeNodeList(node, insideLi);
        if (inner.trim()) out += `<b>${inner}</b>`;
        return;
      }
      if (tag === "I" || tag === "EM") {
        const inner = sanitizeNodeList(node, insideLi);
        if (inner.trim()) out += `<i>${inner}</i>`;
        return;
      }
      if (tag === "U") {
        const inner = sanitizeNodeList(node, insideLi);
        if (inner.trim()) out += `<u>${inner}</u>`;
        return;
      }
      if (tag === "LI") {
        const inner = sanitizeNodeList(node, true).replace(/(?:<br>\s*)+/gi, " ").trim();
        if (inner) out += `<li>${inner}</li>`;
        return;
      }
      if (tag === "UL" || tag === "OL") {
        out += sanitizeNodeList(node, false);
        return;
      }
      const blockInner = sanitizeNodeList(node, insideLi);
      if (!insideLi && out && !/(?:<br>|<\/li>)$/i.test(out) && blockInner) {
        out += "<br>";
      }
      out += blockInner;
    });
    return out;
  };

  window.escapeHTML = (rawHtml) => {
    if (!rawHtml) return "";
    const tpl = document.createElement("template");
    tpl.innerHTML = String(rawHtml);
    let clean = sanitizeNodeList(tpl.content, false);
    clean = clean
      .split(/<br>/i)
      .map((line) => {
        const trimmed = line.trim();
        return /^•\s+(.+)$/.test(trimmed) ? trimmed.replace(/^•\s+(.+)$/, "<li>$1</li>") : line;
      })
      .join("<br>")
      .replace(/<\/li>\s*<br>\s*<li>/gi, "</li><li>")
      .replace(/(?:<br>\s*){3,}/gi, "<br><br>")
      .replace(/^(?:<br>\s*)+|(?:<br>\s*)+$/gi, "");
    return clean;
  };

  /* Αυτόματο [READ_MORE] σε μεγάλα κείμενα για να μη ξεχειλώνει η Αρχική */
  const applySmartReadMore = (safeHtml, plainLen) => {
    if (!safeHtml || plainLen <= 520 || safeHtml.includes("[READ_MORE]")) return safeHtml;
    const parts = safeHtml.split(/(<br>|<\/li>)/i);
    let accPlain = 0;
    let splitAt = -1;
    for (let i = 0; i < parts.length; i++) {
      accPlain += parts[i].replace(/<[^>]+>/g, "").length;
      const isBreak = /^(?:<br>|<\/li>)$/i.test(parts[i]);
      if (isBreak && accPlain >= 340 && (plainLen - accPlain) >= 140) {
        splitAt = i + 1;
        break;
      }
    }
    if (splitAt > 0 && splitAt < parts.length) {
      return parts.slice(0, splitAt).join("") + "[READ_MORE]" + parts.slice(splitAt).join("");
    }
    return safeHtml;
  };

  const getPlainContent = () => (contentEl.textContent || "").replace(/\u00A0/g, " ");

  const buildDisplayAuthor = () => {
    const base = authorEl.value.trim();
    if (!base && !selectedRole) return "Ανώνυμος";
    if (!base) return selectedRole;
    if (!selectedRole || base.toLowerCase().includes(selectedRole.split("/")[0].toLowerCase())) return base;
    return `${base} · ${selectedRole}`;
  };

  /* --- 2. ΜΕΤΡΗΤΕΣ ΧΑΡΑΚΤΗΡΩΝ (0ms Reflow) & DEBOUNCED AUTO-SAVE --- */
/* --- 2. ΜΕΤΡΗΤΕΣ ΧΑΡΑΚΤΗΡΩΝ (Cached DOM + rAF) & IDLE AUTO-SAVE --- */
  const cntAuthorEl = document.getElementById("cnt-author");
  const cntTitleEl = document.getElementById("cnt-title");
  const cntContentEl = document.getElementById("cnt-content");
  let contentCntRaf = null;
  let lastContentEmpty = -1;

  const paintCounterEl = (pill, len, max) => {
    if (!pill) return;
    const txt = `${len} / ${max}`;
    if (pill.textContent !== txt) pill.textContent = txt;
    pill.classList.toggle("is-limit", len >= max);
    pill.classList.toggle("is-warn", len < max && len >= max * 0.88);
  };

  const syncContentCounterNow = () => {
    contentCntRaf = null;
    const len = getPlainContent().trim().length;
    const isEmptyNow = len === 0 ? 1 : 0;
    if (isEmptyNow !== lastContentEmpty) {
      lastContentEmpty = isEmptyNow;
      contentEl.classList.toggle("is-empty", isEmptyNow === 1);
    }
    paintCounterEl(cntContentEl, len, LIMITS.content);
  };

  const scheduleContentCounter = () => {
    if (!contentCntRaf) contentCntRaf = window.requestAnimationFrame(syncContentCounterNow);
  };

  const syncAllCounters = () => {
    paintCounterEl(cntAuthorEl, authorEl.value.length, LIMITS.author);
    paintCounterEl(cntTitleEl, titleEl.value.length, LIMITS.title);
    syncContentCounterNow();
  };

  const persistDraftNow = (showIndicator = false) => {
    if (isSubmitting) return;
    const draft = {
      author: authorEl.value,
      role: selectedRole,
      title: titleEl.value,
      content: contentEl.innerHTML,
      yt: ytInputEl.value
    };
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      if (showIndicator && saveStatusEl) {
        saveStatusEl.classList.add("is-visible");
        clearTimeout(saveBadgeTimer);
        saveBadgeTimer = setTimeout(() => saveStatusEl.classList.remove("is-visible"), 2000);
      }
    } catch (e) {}
  };

  const schedIdleSave = window.requestIdleCallback
    ? (cb) => window.requestIdleCallback(cb, { timeout: 1200 })
    : (cb) => setTimeout(cb, 0);

  window.saveDraft = () => {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      draftTimer = null;
      schedIdleSave(() => persistDraftNow(true));
    }, 550);
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && draftTimer) {
      clearTimeout(draftTimer);
      draftTimer = null;
      persistDraftNow(false);
    }
  });

 /* --- 3. ΜΝΗΜΗ ΔΡΟΜΕΑ, ΜΟΡΦΟΠΟΙΗΣΗ & ΠΑΛΕΤΑ EMOJIS (0ms overhead στην πληκτρολόγηση) --- */
  const fmtBoldBtn = document.getElementById("btn-fmt-bold");
  const fmtItalicBtn = document.getElementById("btn-fmt-italic");
  const fmtListBtn = document.getElementById("btn-fmt-list");
  let selSyncTimer = null;
  let selListenerBound = false;

  const setTargetIndicator = (target) => {
    if (lastInsertTarget === target) return;
    lastInsertTarget = target;
    if (emojiTargetLbl) emojiTargetLbl.textContent = target === "title" ? "Στον τίτλο" : "Στο κείμενο";
  };

  const saveContentSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0 && contentEl.contains(sel.anchorNode)) {
      savedContentRange = sel.getRangeAt(0).cloneRange();
      setTargetIndicator("content");
    }
  };

  const syncFormatButtons = () => {
    if (document.activeElement !== contentEl) return;
    try {
      fmtBoldBtn?.classList.toggle("is-active", document.queryCommandState("bold"));
      fmtItalicBtn?.classList.toggle("is-active", document.queryCommandState("italic"));
      fmtListBtn?.classList.toggle("is-active", document.queryCommandState("insertUnorderedList"));
    } catch (e) {}
  };

  const onEditorSelectionChange = () => {
    clearTimeout(selSyncTimer);
    selSyncTimer = setTimeout(() => {
      if (document.activeElement === contentEl) {
        saveContentSelection();
        syncFormatButtons();
      }
    }, 150);
  };

  titleEl.addEventListener("focus", () => setTargetIndicator("title"), { passive: true });

  contentEl.addEventListener("focus", () => {
    setTargetIndicator("content");
    if (!selListenerBound) {
      selListenerBound = true;
      document.addEventListener("selectionchange", onEditorSelectionChange, { passive: true });
    }
  }, { passive: true });

  contentEl.addEventListener("blur", () => {
    clearTimeout(selSyncTimer);
    saveContentSelection();
    if (selListenerBound) {
      selListenerBound = false;
      document.removeEventListener("selectionchange", onEditorSelectionChange);
    }
  }, { passive: true });

  window.applyTextFormat = (type) => {
    contentEl.focus({ preventScroll: true });
    if (savedContentRange) {
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(savedContentRange);
    }
    const cmd = type === "bold" ? "bold" : (type === "italic" ? "italic" : "insertUnorderedList");
    document.execCommand(cmd, false, null);
    saveContentSelection();
    syncFormatButtons();
    syncAllCounters();
    window.saveDraft();
  };

  window.insertTextAtCursor = (emojiStr) => {
    if (lastInsertTarget === "title") {
      const start = typeof titleEl.selectionStart === "number" ? titleEl.selectionStart : titleEl.value.length;
      const end = typeof titleEl.selectionEnd === "number" ? titleEl.selectionEnd : titleEl.value.length;
      const nextVal = titleEl.value.slice(0, start) + emojiStr + titleEl.value.slice(end);
      if (nextVal.length <= LIMITS.title) {
        titleEl.value = nextVal;
        const caret = start + emojiStr.length;
        titleEl.focus({ preventScroll: true });
        try { titleEl.setSelectionRange(caret, caret); } catch (e) {}
        syncAllCounters();
        window.saveDraft();
      }
      return;
    }

    if (getPlainContent().trim().length + emojiStr.length > LIMITS.content) return;
    contentEl.focus({ preventScroll: true });
    const sel = window.getSelection();
    let range = savedContentRange;
    if (!range || !contentEl.contains(range.commonAncestorContainer)) {
      range = document.createRange();
      range.selectNodeContents(contentEl);
      range.collapse(false);
    }
    range.deleteContents();
    const txtNode = document.createTextNode(emojiStr);
    range.insertNode(txtNode);
    range.setStartAfter(txtNode);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
    savedContentRange = range.cloneRange();
    syncAllCounters();
    window.saveDraft();
  };

  let activeEmojiCat = "school";
  const renderEmojiCategory = (cat) => {
    activeEmojiCat = cat;
    const list = EMOJI_CATS[cat] || EMOJI_CATS.school;
    emojiGrid.innerHTML = list.map((em) => `<button type="button" class="q-ep-item" data-em="${em}">${em}</button>`).join("");
    document.querySelectorAll("#p-emoji-tabs .q-ep-tab").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.cat === cat);
    });
  };

  const closeEmojiPopover = () => {
    emojiPopover.classList.remove("is-open");
    emojiToggleBtn.classList.remove("is-active");
    emojiToggleBtn.setAttribute("aria-expanded", "false");
  };

studio.querySelector(".q-toolbar").addEventListener("pointerdown", () => {
    if (document.activeElement === contentEl) saveContentSelection();
  }, { passive: true });

  studio.querySelector(".q-toolbar").addEventListener("mousedown", (e) => {
    if (e.target.closest("button")) e.preventDefault();
  });

  studio.querySelectorAll("[data-fmt]").forEach((btn) => {
    btn.addEventListener("click", () => window.applyTextFormat(btn.dataset.fmt));
  });

  emojiToggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const opening = !emojiPopover.classList.contains("is-open");
    if (opening && !emojiGrid.children.length) renderEmojiCategory(activeEmojiCat);
    emojiPopover.classList.toggle("is-open", opening);
    emojiToggleBtn.classList.toggle("is-active", opening);
    emojiToggleBtn.setAttribute("aria-expanded", String(opening));
  });

  emojiPopover.addEventListener("mousedown", (e) => e.preventDefault());
  emojiPopover.addEventListener("click", (e) => {
    const tab = e.target.closest(".q-ep-tab");
    if (tab) {
      renderEmojiCategory(tab.dataset.cat);
      return;
    }
    const item = e.target.closest(".q-ep-item");
    if (item?.dataset.em) {
      window.insertTextAtCursor(item.dataset.em);
    }
  });

  document.addEventListener("pointerdown", (e) => {
    if (emojiPopover.classList.contains("is-open") && !emojiPopover.contains(e.target) && !emojiToggleBtn.contains(e.target)) {
      closeEmojiPopover();
    }
  }, { passive: true });

  /* Χαπάκια Ιδιότητας */
  studio.querySelectorAll(".q-role-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const r = chip.dataset.role || "";
      selectedRole = (selectedRole === r) ? "" : r;
      studio.querySelectorAll(".q-role-chip").forEach((c) => c.classList.toggle("is-active", c.dataset.role === selectedRole));
      window.saveDraft();
    });
  });

  /* --- 4. ΦΩΝΗΤΙΚΗ ΥΠΑΓΟΡΕΥΣΗ (Χωρίς διπλές λέξεις σε Android) --- */
  let recognition = null;
  let isRecording = false;
  const micBtn = document.getElementById("p-mic-btn");
  const micText = document.getElementById("p-mic-text");

  const stopDictation = () => {
    isRecording = false;
    micBtn.classList.remove("is-recording");
    micText.textContent = "Υπαγόρευση";
    try { recognition?.stop(); } catch (e) {}
  };

  window.toggleDictation = () => {
    if (!recognition) {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        window.ensureSwalLoaded?.().then((Swal) => {
          if (Swal) Swal.fire("Λυπούμαστε", "Ο περιηγητής σας δεν υποστηρίζει φωνητική υπαγόρευση. Δοκιμάστε Google Chrome.", "info");
          else alert("Ο περιηγητής σας δεν υποστηρίζει φωνητική υπαγόρευση.");
        });
        return;
      }
      recognition = new SR();
      recognition.lang = "el-GR";
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        isRecording = true;
        micBtn.classList.add("is-recording");
        micText.textContent = "Ακούει...";
      };
      recognition.onresult = (ev) => {
        let chunk = "";
        for (let i = ev.resultIndex; i < ev.results.length; i++) {
          if (ev.results[i].isFinal) chunk += ev.results[i][0].transcript + " ";
        }
        if (chunk.trim()) {
          lastInsertTarget = "content";
          window.insertTextAtCursor(chunk.trim() + " ");
        }
      };
      recognition.onerror = () => stopDictation();
      recognition.onend = () => {
        if (isRecording && !document.hidden) {
          setTimeout(() => { try { recognition.start(); } catch (e) { stopDictation(); } }, 180);
        } else {
          stopDictation();
        }
      };
    }

    if (isRecording) stopDictation();
    else { try { recognition.start(); } catch (e) {} }
  };

  micBtn.addEventListener("click", window.toggleDictation);
  document.addEventListener("visibilitychange", () => { if (document.hidden && isRecording) stopDictation(); });

  /* --- 5. ΕΝΙΑΙΟΣ ΔΙΑΚΟΠΤΗΣ ΠΟΛΥΜΕΣΩΝ (ΦΩΤΟΓΡΑΦΙΑ | YOUTUBE) --- */
  const revokeActiveBlob = () => {
    if (activeBlobUrl) {
      URL.revokeObjectURL(activeBlobUrl);
      activeBlobUrl = "";
    }
  };

  const setMediaTab = (tab) => {
    activeMediaTab = tab === "yt" ? "yt" : "photo";
    document.getElementById("tab-media-photo").classList.toggle("is-active", activeMediaTab === "photo");
    document.getElementById("tab-media-yt").classList.toggle("is-active", activeMediaTab === "yt");
    document.getElementById("p-panel-photo").style.display = activeMediaTab === "photo" ? "block" : "none";
    document.getElementById("p-panel-yt").style.display = activeMediaTab === "yt" ? "block" : "none";
  };

  studio.querySelectorAll(".q-media-tab").forEach((btn) => {
    btn.addEventListener("click", () => setMediaTab(btn.dataset.media));
  });

  const applyRotationVisuals = () => {
    imgPrev.style.transform = `rotate(${currentRotation}deg)`;
    imgPrev.classList.toggle("is-sideways", currentRotation % 180 !== 0);
  };

  window.rotatePreviewImage = (e) => {
    e?.stopPropagation();
    currentRotation = (currentRotation + 90) % 360;
    applyRotationVisuals();
  };

  window.removePreviewData = (e) => {
    e?.stopPropagation();
    revokeActiveBlob();
    selectedFile = null;
    activeYouTubeId = null;
    currentRotation = 0;
    fileInputEl.value = "";
    ytInputEl.value = "";
    imgPrev.removeAttribute("src");
    imgPrev.style.transform = "";
    imgPrev.classList.remove("is-sideways");
    ytThumb.removeAttribute("src");
    photoStage.classList.remove("has-media");
    ytStage.classList.remove("has-media");
    dropLabel.innerHTML = '📸 Επιλογή Φωτογραφίας <span class="quantum-desktop-txt">(ή σύρετε / επικολλήστε εικόνα εδώ)</span>';
    window.saveDraft();
  };

  window.handleYouTubeInput = () => {
    const url = ytInputEl.value.trim();
    const match = url.match(YT_REGEX);
    if (match && match[1]) {
      activeYouTubeId = match[1];
      revokeActiveBlob();
      selectedFile = null;
      currentRotation = 0;
      fileInputEl.value = "";
      photoStage.classList.remove("has-media");
      dropLabel.innerHTML = '📸 Επιλογή Φωτογραφίας <span class="quantum-desktop-txt">(ή σύρετε / επικολλήστε εικόνα εδώ)</span>';
      ytThumb.src = `https://i.ytimg.com/vi/${activeYouTubeId}/hqdefault.jpg`;
      ytStage.classList.add("has-media");
      setMediaTab("yt");
    } else {
      activeYouTubeId = null;
      ytThumb.removeAttribute("src");
      ytStage.classList.remove("has-media");
    }
    window.saveDraft();
  };

let previewJobId = 0;
  const buildLightweightPreviewUrl = (file) => new Promise((resolve) => {
    if (file.size <= 350000 || typeof window.createImageBitmap !== "function") {
      resolve(URL.createObjectURL(file));
      return;
    }
    window.createImageBitmap(file).then((bmp) => {
      const MAX_PRV = 600;
      let w = bmp.width, h = bmp.height;
      if (w > MAX_PRV || h > MAX_PRV) {
        if (w >= h) { h = Math.max(1, Math.round(h * (MAX_PRV / w))); w = MAX_PRV; }
        else { w = Math.max(1, Math.round(w * (MAX_PRV / h))); h = MAX_PRV; }
      }
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      c.getContext("2d").drawImage(bmp, 0, 0, w, h);
      if (typeof bmp.close === "function") bmp.close();
      c.toBlob((blob) => {
        c.width = 0;
        c.height = 0;
        resolve(URL.createObjectURL(blob || file));
      }, "image/jpeg", 0.82);
    }).catch(() => resolve(URL.createObjectURL(file)));
  });

  window.previewParentImage = async (ev) => {
    const file = ev?.target?.files?.[0];
    if (!file) return;
    const isImg = file.type.startsWith("image/") || /\.(jpg|jpeg|png|webp|heic|heif)$/i.test(file.name);
    if (!isImg) {
      window.ensureSwalLoaded?.().then((Swal) => {
        if (Swal) Swal.fire({ icon: "warning", title: "Λάθος Αρχείο", text: "Επιτρέπονται μόνο εικόνες (jpg, png, webp, heic)." });
        else alert("Επιτρέπονται μόνο εικόνες.");
      });
      fileInputEl.value = "";
      return;
    }

    const jobId = ++previewJobId;
    selectedFile = file;
    activeYouTubeId = null;
    ytInputEl.value = "";
    ytStage.classList.remove("has-media");
    currentRotation = 0;
    revokeActiveBlob();

    const nextPreviewUrl = await buildLightweightPreviewUrl(file);
    if (jobId !== previewJobId || selectedFile !== file) {
      URL.revokeObjectURL(nextPreviewUrl);
      return;
    }

    activeBlobUrl = nextPreviewUrl;
    imgPrev.decoding = "async";
    imgPrev.src = activeBlobUrl;
    applyRotationVisuals();
    photoStage.classList.add("has-media");
    dropLabel.innerHTML = "📸 Επιλέχθηκε Φωτογραφία <span>(πατήστε για αλλαγή)</span>";
    setMediaTab("photo");
    window.saveDraft();
  };
  dropZone.addEventListener("click", (e) => {
    if (e.target.closest("button")) return;
    fileInputEl.click();
  });
  fileInputEl.addEventListener("change", window.previewParentImage);
  document.getElementById("p-rotate-img-btn").addEventListener("click", window.rotatePreviewImage);
  document.getElementById("p-remove-img-btn").addEventListener("click", window.removePreviewData);
  document.getElementById("p-remove-yt-btn").addEventListener("click", window.removePreviewData);
  ytInputEl.addEventListener("input", window.handleYouTubeInput);

  /* Drag & Drop */
  let dragCnt = 0;
  ["dragenter", "dragover", "dragleave", "drop"].forEach((evName) => {
    dropZone.addEventListener(evName, (e) => { e.preventDefault(); e.stopPropagation(); });
  });
  dropZone.addEventListener("dragenter", () => { dragCnt++; dropZone.classList.add("is-dragover"); });
  dropZone.addEventListener("dragleave", () => { if (--dragCnt <= 0) { dragCnt = 0; dropZone.classList.remove("is-dragover"); } });
  dropZone.addEventListener("drop", (e) => {
    dragCnt = 0;
    dropZone.classList.remove("is-dragover");
    if (isSubmitting) return;
    const f = e.dataTransfer?.files?.[0];
    if (f) window.previewParentImage({ target: { files: [f] } });
  });

  /* Έξυπνη Επικόλληση (Κείμενο με όριο, YouTube link ή Εικόνα) */
  studio.addEventListener("paste", (e) => {
    if (isSubmitting) return;
    const cb = e.clipboardData || window.clipboardData;
    if (!cb) return;

    const items = cb.items || [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf("image") !== -1) {
        const f = items[i].getAsFile();
        if (f) {
          e.preventDefault();
          window.previewParentImage({ target: { files: [f] } });
          return;
        }
      }
    }

    const pastedText = (cb.getData("text") || "").trim();
    if (!pastedText) return;

    if (e.target !== contentEl && e.target !== titleEl && e.target !== authorEl && YT_REGEX.test(pastedText)) {
      e.preventDefault();
      ytInputEl.value = pastedText;
      window.handleYouTubeInput();
      return;
    }

    if (contentEl.contains(e.target)) {
      e.preventDefault();
      const curLen = getPlainContent().trim().length;
      const selLen = window.getSelection()?.toString().length || 0;
      const allowed = LIMITS.content - (curLen - selLen);
      if (allowed > 0) {
        const slice = cb.getData("text").slice(0, allowed);
        document.execCommand("insertText", false, slice);
        if (cb.getData("text").length > allowed) {
          window.ensureSwalLoaded?.().then((Swal) => Swal?.fire({ toast: true, position: "top-end", icon: "warning", title: "Το κείμενο περικόπηκε στους 1500 χαρακτήρες!", showConfirmButton: false, timer: 3200 }));
        }
      }
    }
  });

/* --- 6. ΖΩΝΤΑΝΗ ΠΡΟΕΠΙΣΚΟΠΗΣΗ 1:1 ΜΕ BACK-GUARD --- */
  const closePreviewModal = (fromPop) => {
    if (!previewModal.classList.contains("is-open")) return;
    if (fromPop !== true) window._modalBackGuard?.close("parent-preview");
    previewModal.classList.remove("is-open");
    document.body.style.overflow = "";
    document.getElementById("modal-img")?.removeAttribute("src");
    const mc = document.getElementById("modal-content");
    if (mc) mc.textContent = "";
  };

  const formatForHomepagePreview = (safeHtml) => {
    let h = safeHtml;
    if (h.includes("<li>")) {
      h = h.replace(/(<li>.*?<\/li>)/gi, '<ul style="margin: 8px 0 8px 22px; padding: 0; list-style: disc;">$1</ul>');
      h = h.replace(/<\/ul>\s*(?:<br>\s*)*<ul[^>]*>/gi, "");
    }
    h = h.replace(/(^|[^"'])(https?:\/\/[^\s<]+)/gi, '$1<a href="$2" target="_blank" rel="noopener noreferrer" style="color:#1e6cff;text-decoration:underline;">$2</a>');
    return h;
  };

  window.showLivePreview = () => {
    document.getElementById("modal-date").textContent = "📅 " + new Date().toLocaleDateString("el-GR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    document.getElementById("modal-author").textContent = "Από: " + buildDisplayAuthor();
    document.getElementById("modal-title").textContent = "👨‍👩‍👧‍👦 " + (titleEl.value.trim() || "[Χωρίς Τίτλο]");

    const plainLen = getPlainContent().trim().length;
    const rawClean = window.escapeHTML(contentEl.innerHTML);
    const withMore = applySmartReadMore(rawClean, plainLen);
    const modalContent = document.getElementById("modal-content");

    if (!withMore) {
      modalContent.innerHTML = '<span style="color:#94a3b8;">[Κενό Κείμενο]</span>';
    } else if (withMore.includes("[READ_MORE]")) {
      const [p1, ...rest] = withMore.split("[READ_MORE]");
      modalContent.innerHTML =
        `<div>${formatForHomepagePreview(p1.trim())}</div>` +
        `<div id="prv-more-box" style="display:none;margin-top:12px;padding-top:12px;border-top:1px dashed #cbd5e1;">${formatForHomepagePreview(rest.join("").trim())}</div>` +
        `<button type="button" id="prv-more-btn" style="margin:12px auto 0 auto;display:flex;align-items:center;gap:6px;background:#0056b3;color:#fff;border:none;padding:9px 20px;border-radius:999px;font-weight:800;font-size:12.5px;cursor:pointer;">🔍 ΔΙΑΒΑΣΤΕ ΠΕΡΙΣΣΟΤΕΡΑ</button>`;
      const mBtn = document.getElementById("prv-more-btn");
      const mBox = document.getElementById("prv-more-box");
      mBtn?.addEventListener("click", () => {
        const open = mBox.style.display === "none";
        mBox.style.display = open ? "block" : "none";
        mBtn.textContent = open ? "✖ ΚΛΕΙΣΙΜΟ" : "🔍 ΔΙΑΒΑΣΤΕ ΠΕΡΙΣΣΟΤΕΡΑ";
      });
    } else {
      modalContent.innerHTML = formatForHomepagePreview(withMore);
    }

    const mediaWrap = document.getElementById("modal-media-container");
    const modalImg = document.getElementById("modal-img");
    const ytIcon = document.getElementById("modal-yt-icon");

    if (selectedFile && activeBlobUrl) {
      mediaWrap.style.display = "flex";
      modalImg.src = activeBlobUrl;
      modalImg.style.transform = `rotate(${currentRotation}deg)`;
      modalImg.classList.toggle("is-sideways", currentRotation % 180 !== 0);
      ytIcon.style.display = "none";
    } else if (activeYouTubeId) {
      mediaWrap.style.display = "flex";
      modalImg.src = `https://i.ytimg.com/vi/${activeYouTubeId}/hqdefault.jpg`;
      modalImg.style.transform = "";
      modalImg.classList.remove("is-sideways");
      ytIcon.style.display = "flex";
    } else {
      mediaWrap.style.display = "none";
      modalImg.removeAttribute("src");
    }

    document.body.style.overflow = "hidden";
    previewModal.classList.add("is-open");
    window._modalBackGuard?.open("parent-preview", () => closePreviewModal(true), previewModal);
  };

  document.getElementById("p-preview-btn").addEventListener("click", window.showLivePreview);
  document.getElementById("p-preview-close").addEventListener("click", () => closePreviewModal(false));
  previewModal.addEventListener("click", (e) => { if (e.target === previewModal) closePreviewModal(false); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (previewModal.classList.contains("is-open")) closePreviewModal(false);
      else if (emojiPopover.classList.contains("is-open")) closeEmojiPopover();
    }
  });

  /* --- 7. ΚΑΘΑΡΙΣΜΟΣ, ΣΥΜΠΙΕΣΗ ΜΕ ΜΗΔΕΝΙΣΜΟ RAM & ΑΠΟΣΤΟΛΗ --- */
  const performFullReset = () => {
    if (isRecording) stopDictation();
    clearTimeout(draftTimer);
    authorEl.value = "";
    titleEl.value = "";
    contentEl.innerHTML = "";
    selectedRole = "";
    studio.querySelectorAll(".q-role-chip").forEach((c) => c.classList.remove("is-active"));
    window.removePreviewData();
    syncAllCounters();
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
  };

  window.clearAllData = async () => {
    const Swal = await window.ensureSwalLoaded?.();
    if (Swal) {
      const res = await Swal.fire({
        title: "Καθαρισμός φόρμας;",
        text: "Θα διαγραφούν τα πεδία και το αποθηκευμένο προσχέδιο.",
        icon: "warning",
        showCancelButton: true,
        confirmButtonColor: "#e74c3c",
        cancelButtonColor: "#64748b",
        confirmButtonText: "Ναι, καθαρισμός",
        cancelButtonText: "Ακύρωση"
      });
      if (res.isConfirmed) {
        performFullReset();
        Swal.fire({ title: "Καθαρίστηκε!", icon: "success", timer: 1300, showConfirmButton: false });
      }
    } else if (confirm("Θέλετε να καθαρίσετε όλα τα πεδία;")) {
      performFullReset();
    }
  };
  document.getElementById("p-clear-btn").addEventListener("click", window.clearAllData);

  const compressImageLocally = (file, rotation = 0) => new Promise((resolve, reject) => {
    if (typeof window.createImageBitmap !== "function") return resolve(file);
    window.createImageBitmap(file).then((img) => {
      const canvas = document.createElement("canvas");
      const MAX_DIM = 1200;
      let w = img.width, h = img.height;
      if (w > h && w > MAX_DIM) { h = Math.round(h * (MAX_DIM / w)); w = MAX_DIM; }
      else if (h >= w && h > MAX_DIM) { w = Math.round(w * (MAX_DIM / h)); h = MAX_DIM; }

      canvas.width = (rotation === 90 || rotation === 270) ? h : w;
      canvas.height = (rotation === 90 || rotation === 270) ? w : h;

      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
      if (typeof img.close === "function") img.close();

      canvas.toBlob((blob) => {
        canvas.width = 0;
        canvas.height = 0;
        if (!blob) return reject(new Error("memory_fail"));
        resolve(blob);
      }, "image/jpeg", 0.85);
    }).catch(() => {
      if (/\.(heic|heif)$/i.test(file.name) && rotation === 0) resolve(file);
      else reject(new Error("old_device"));
    });
  });

  const ensureAnartiseisDb = async () => {
    if (window.dbAnartiseis) return window.dbAnartiseis;
    await window.ensureFirebaseLoaded?.();
    if (typeof firebase === "undefined" || typeof firebase.database !== "function") return null;
    const cfg = {
      apiKey: "AIzaSyBYFxqAvOo0T91L2bFrJ6kA_MnI4uR-sAA",
      authDomain: "anartiseis-7cad1.firebaseapp.com",
      databaseURL: "https://anartiseis-7cad1-default-rtdb.europe-west1.firebasedatabase.app",
      projectId: "anartiseis-7cad1"
    };
    const app = firebase.apps.find((a) => a.name === "AnartiseisApp") || firebase.initializeApp(cfg, "AnartiseisApp");
    window.dbAnartiseis = app.database();
    return window.dbAnartiseis;
  };

  const setFormLocked = (locked) => {
    fileInputEl.disabled = locked;
    authorEl.readOnly = locked;
    titleEl.readOnly = locked;
    ytInputEl.readOnly = locked;
    contentEl.setAttribute("contenteditable", String(!locked));
    submitBtn.disabled = locked;
    submitBtn.style.pointerEvents = locked ? "none" : "auto";
    submitBtn.style.opacity = locked ? "0.7" : "1";
    submitBtn.textContent = locked ? "Επεξεργασία... ⏳" : "🚀 Αποστολή";
  };

  window.submitParentPost = async () => {
    if (isSubmitting) return;
    if (isRecording) stopDictation();
    closeEmojiPopover();

    if (navigator.vibrate && window.matchMedia("(pointer: coarse)").matches) navigator.vibrate(35);

    const Swal = await window.ensureSwalLoaded?.();
    const rawTitle = titleEl.value.trim();
    const plainText = getPlainContent().trim();

    if (!rawTitle || !plainText) {
      if (Swal) Swal.fire({ icon: "warning", title: "Ελλιπή στοιχεία", text: "Ο Τίτλος και το Κείμενο είναι υποχρεωτικά!" });
      else alert("Ο Τίτλος και το Κείμενο είναι υποχρεωτικά!");
      return;
    }
    if (plainText.length > LIMITS.content) {
      if (Swal) Swal.fire({ icon: "error", title: "Υπέρβαση Ορίου", text: "Το κείμενό σας ξεπερνά τους 1500 χαρακτήρες!" });
      else alert("Το κείμενό σας ξεπερνά τους 1500 χαρακτήρες!");
      return;
    }
    if (!navigator.onLine) {
      if (Swal) Swal.fire({ icon: "error", title: "Εκτός Σύνδεσης", text: "Ελέγξτε τη σύνδεσή σας στο διαδίκτυο." });
      else alert("Εκτός Σύνδεσης!");
      return;
    }

    const ONE_DAY = 86400000;
    const now = Date.now();
    let postTimestamps = [];
    try {
      const stored = JSON.parse(localStorage.getItem("parent_posts_timestamps") || "[]");
      if (Array.isArray(stored)) postTimestamps = stored.filter((t) => now - t < ONE_DAY);
      localStorage.setItem("parent_posts_timestamps", JSON.stringify(postTimestamps));
    } catch (e) {}

    if (postTimestamps.length >= 2) {
      const unlockTime = Math.min(...postTimestamps) + ONE_DAY;
      if (Swal) {
        let timerInterval;
        Swal.fire({
          icon: "info",
          title: "Τα λέμε αργότερα! ⏳",
          html: 'Έχετε ήδη στείλει 2 αναρτήσεις σήμερα.<br>Μπορείτε να στείλετε ξανά σε:<br><div id="swal-countdown" style="font-size:24px;font-weight:800;color:#1e6cff;margin-top:15px;">Υπολογισμός...</div>',
          confirmButtonColor: "#1e6cff",
          didOpen: () => {
            timerInterval = setInterval(() => {
              const left = unlockTime - Date.now();
              if (left <= 0) { clearInterval(timerInterval); Swal.close(); return; }
              const cd = document.getElementById("swal-countdown");
              if (cd) cd.textContent = `${Math.floor((left / 3600000) % 24)}ώ ${Math.floor((left / 60000) % 60)}λ ${Math.floor((left / 1000) % 60)}δ`;
            }, 1000);
          },
          willClose: () => clearInterval(timerInterval)
        });
      } else {
        alert("Έχετε στείλει ήδη 2 αναρτήσεις σήμερα!");
      }
      return;
    }

    isSubmitting = true;
    setFormLocked(true);
    let slowUploadTimer = null;

    try {
      const db = await ensureAnartiseisDb();
      if (!db) throw new Error("firebase_timeout");

      const displayAuthor = buildDisplayAuthor();
      const safeAuthor = escText(displayAuthor);
      const safeTitle = escText(rawTitle);
      const safeContent = applySmartReadMore(window.escapeHTML(contentEl.innerHTML), plainText.length);

      let imageUrl = null;
      if (selectedFile) {
        if (Swal) {
          Swal.fire({ title: "Επεξεργασία & Ανέβασμα...", allowOutsideClick: false, allowEscapeKey: false, showConfirmButton: false, didOpen: () => Swal.showLoading() });
          slowUploadTimer = setTimeout(() => {
            if (isSubmitting) Swal.update({ title: "Αργό Ίντερνετ ⏳", html: "Το αρχείο ανεβαίνει με ασφάλεια..." });
          }, 8000);
        }
        const compressedBlob = await compressImageLocally(selectedFile, currentRotation);
        const formData = new FormData();
        formData.append("file", compressedBlob, "post_image.jpg");
        formData.append("upload_preset", "anartisis");

        const uploadAbort = new AbortController();
        const uploadTimeout = setTimeout(() => uploadAbort.abort(), 45000);
        const cloudRes = await fetch("https://api.cloudinary.com/v1_1/h5dkbv63/image/upload", {
          method: "POST", body: formData, signal: uploadAbort.signal
        });
        clearTimeout(uploadTimeout);
        const cloudData = await cloudRes.json();
        if (cloudData.secure_url) {
          imageUrl = cloudData.secure_url.replace("/upload/", "/upload/c_limit,w_1600,f_auto,q_auto/");
        } else {
          throw new Error(cloudData.error?.message || "upload_fail");
        }
      } else if (Swal) {
        Swal.fire({ title: "Αποστολή...", allowOutsideClick: false, showConfirmButton: false, didOpen: () => Swal.showLoading() });
      }

      const postData = {
        author: safeAuthor,
        title: safeTitle,
        content: safeContent,
        status: "pending",
        timestamp: firebase.database.ServerValue.TIMESTAMP
      };
      if (imageUrl) postData.imageUrl = imageUrl;
      if (activeYouTubeId) postData.youtubeUrl = `https://www.youtube.com/watch?v=${activeYouTubeId}`;

      let fbTimer;
      await Promise.race([
        db.ref("parent_posts").push().set(postData),
        new Promise((_, rej) => { fbTimer = setTimeout(() => rej(new Error("firebase_timeout")), 15000); })
      ]);
      clearTimeout(fbTimer);
      clearTimeout(slowUploadTimer);

      postTimestamps.push(Date.now());
      try { localStorage.setItem("parent_posts_timestamps", JSON.stringify(postTimestamps)); } catch (e) {}

      const emailKey = "web3forms_post_emails_sent";
      const todayStr = new Date().toDateString();
      let emailData = { date: todayStr, count: 0 };
      try {
        const stEm = JSON.parse(localStorage.getItem(emailKey));
        if (stEm && stEm.date === todayStr) emailData.count = stEm.count;
      } catch (e) {}

      if (emailData.count < 3) {
        emailData.count++;
        try { localStorage.setItem(emailKey, JSON.stringify(emailData)); } catch (e) {}
        const mediaText = imageUrl || (activeYouTubeId ? `https://www.youtube.com/watch?v=${activeYouTubeId}` : "Χωρίς πολυμέσα");
        fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({
            access_key: "50fa03f9-" + "5c1e-4e99-" + "867e-fdb1b1886565",
            subject: "📝 Νέα Ανάρτηση προς Έγκριση",
            from_name: "Φόρμα Ανάρτησης",
            message: `Αποστολέας: "${displayAuthor}"\n\nΤίτλος: ${rawTitle}\nΚείμενο: ${plainText}\n\nΠολυμέσα: ${mediaText}`,
            botcheck: false
          })
        }).catch(() => {});
      }

      isSubmitting = false;
      setFormLocked(false);
      performFullReset();

      if (Swal) Swal.fire({ icon: "success", title: "Η ανάρτηση στάλθηκε! 🎉", text: "Μόλις εγκριθεί θα εμφανιστεί στην αρχική σελίδα!", confirmButtonColor: "#1e6cff" });
      else alert("Η ανάρτηση στάλθηκε!");
    } catch (error) {
      clearTimeout(slowUploadTimer);
      isSubmitting = false;
      setFormLocked(false);
      let msg = "Υπήρξε πρόβλημα κατά την αποστολή. Δοκιμάστε ξανά.";
      if (error.name === "AbortError") msg = "Αργή σύνδεση! Το ανέβασμα ακυρώθηκε.";
      else if (error.message === "old_device") msg = "Η συσκευή σας είναι πολύ παλιά για επεξεργασία αυτής της εικόνας.";
      else if (error.message === "memory_fail") msg = "Η εικόνα είναι πολύ βαριά για τη μνήμη της συσκευής.";
      else if (error.message === "firebase_timeout") msg = "Αποτυχία σύνδεσης με τη βάση. Ελέγξτε το δίκτυό σας και δοκιμάστε ξανά!";
      if (Swal) Swal.fire({ icon: "error", title: "Σφάλμα", text: msg });
      else alert(msg);
    }
  };

  submitBtn.addEventListener("click", window.submitParentPost);
  window.addEventListener("beforeunload", (e) => {
    if (isSubmitting) { e.preventDefault(); e.returnValue = ""; }
  });
  window.addEventListener("pagehide", revokeActiveBlob);

/* --- 8. ΦΟΡΤΩΣΗ ΠΡΟΣΧΕΔΙΟΥ & ΕΚΚΙΝΗΣΗ (0 ανοιχτά WebSockets κατά τη συγγραφή) --- */
  imgPrev.decoding = "async";
  ytThumb.decoding = "async";

  authorEl.addEventListener("input", () => {
    paintCounterEl(cntAuthorEl, authorEl.value.length, LIMITS.author);
    window.saveDraft();
  });
  titleEl.addEventListener("input", () => {
    paintCounterEl(cntTitleEl, titleEl.value.length, LIMITS.title);
    window.saveDraft();
  });
  contentEl.addEventListener("input", () => {
    scheduleContentCounter();
    window.saveDraft();
  });

  window.addEventListener("pageshow", (ev) => {
    if (ev.persisted && !previewModal.classList.contains("is-open")) {
      document.body.style.overflow = "";
    }
  });

  try {
    const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
    if (draft) {
      if (draft.author) authorEl.value = draft.author;
      if (draft.role) {
        selectedRole = draft.role;
        studio.querySelectorAll(".q-role-chip").forEach((c) => c.classList.toggle("is-active", c.dataset.role === selectedRole));
      }
      if (draft.title) titleEl.value = draft.title;
      if (draft.content) contentEl.innerHTML = draft.content;
      if (draft.yt) {
        ytInputEl.value = draft.yt;
        window.handleYouTubeInput();
      }
    }
  } catch (e) {}

  syncAllCounters();

  ["pointerenter", "touchstart", "focus"].forEach((ev) => {
    submitBtn.addEventListener(ev, () => ensureAnartiseisDb(), { once: true, passive: true });
  });
  schedIdleSave(() => window.ensureFirebaseLoaded?.());
})();
