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
;(() => {
  "use strict";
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

    const LIB_JSON_URL = "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/vivliothiki3.json";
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

 // Αυτόματη μετατροπή βαριών εικόνων Blogger/Google σε ελαφριές WebP μικρογραφίες (π.χ. w400-rw)
    const toBloggerThumb = (rawUrl, width = 400) => {
      if (!rawUrl) return '';
      try {
        const u = new URL(rawUrl, window.location.origin);
        if (window.location.protocol === 'https:' && u.protocol === 'http:') {
          u.protocol = 'https:';
        }
        if (/(^|\.)(ytimg\.com|youtube\.com)$/i.test(u.hostname)) {
          u.pathname = u.pathname.replace(/\/default\.jpg$/i, '/hqdefault.jpg');
          return u.toString();
        }
        if (!/(^|\.)(blogspot\.com|blogger\.googleusercontent\.com|googleusercontent\.com|ggpht\.com)$/i.test(u.hostname)) {
          return u.toString();
        }
        if (/=([swh]\d+[^/]*|d)$/i.test(u.pathname)) {
          u.pathname = u.pathname.replace(/=([swh]\d+[^/]*|d)$/i, `=w${width}-rw`);
          return u.toString();
        }
        if (/\/img\/a\/[^/=]+$/i.test(u.pathname)) {
          u.pathname = `${u.pathname}=w${width}-rw`;
          return u.toString();
        }
        if (/\/([swh]\d+(?:-[A-Za-z0-9_]+)*)\/([^/]+)$/i.test(u.pathname)) {
          u.pathname = u.pathname.replace(/\/([swh]\d+(?:-[A-Za-z0-9_]+)*)\/([^/]+)$/i, `/w${width}-rw/$2`);
          return u.toString();
        }
        return u.toString();
      } catch (e) {
        return rawUrl;
      }
    };

    const parseFragmentPreview = (rawHtml, rawTitle) => {
      const fragDoc = new DOMParser().parseFromString(`<div class="post-body">${rawHtml || ''}</div>`, 'text/html');
      const customMeta = fragDoc.querySelector('[data-smart-preview]');
      if (customMeta) {
        return {
          title: customMeta.getAttribute('data-title') || rawTitle || 'Προεπισκόπηση',
          image: customMeta.getAttribute('data-image') || '',
          badge: customMeta.getAttribute('data-badge') || '✨ Διαδραστική Εφαρμογή',
          excerpt: customMeta.getAttribute('data-desc') || 'Πατήστε για να ανοίξετε τη διαδραστική εφαρμογή.'
        };
      }
      const postBody = fragDoc.body.firstElementChild;
      let image = '';
      if (postBody) {
        const validImg = Array.from(postBody.querySelectorAll('img')).find(img => {
          const src = img.getAttribute('data-src') || img.getAttribute('src') || '';
          if (!src || src.startsWith('data:') || /emoji|icon|1x1|pixel|tracker|feedburner/i.test(src)) return false;
          const w = parseInt(img.getAttribute('width') || '999', 10);
          const h = parseInt(img.getAttribute('height') || '999', 10);
          return w > 60 && h > 60;
        });
        if (validImg) {
          image = validImg.getAttribute('data-src') || validImg.getAttribute('src') || '';
        } else {
          const yt = postBody.querySelector('iframe[src*="youtube.com/embed/"], iframe[src*="youtube-nocookie.com/embed/"], [data-ytid]');
          const yid = yt?.dataset?.ytid || yt?.src?.match(/\/embed\/([a-zA-Z0-9_-]{11})/)?.[1];
          if (yid) image = `https://i.ytimg.com/vi/${yid}/hqdefault.jpg`;
        }
        postBody.querySelectorAll('script, style, noscript, iframe, button, input, select, nav, aside, form, svg, canvas, .post-footer, [hidden], [style*="display: none"], [style*="display:none"]').forEach(n => n.remove());
      }
      let excerpt = (postBody?.textContent || '').replace(/\s+/g, ' ').trim();
      if (excerpt.length > 165) excerpt = excerpt.slice(0, 165).replace(/\s+\S*$/, '') + '…';
      if (!excerpt) {
        if (/drive\.google\.com|\.pdf\b|<embed\b|<object\b/i.test(rawHtml || '')) {
          excerpt = '📄 Περιέχει ενσωματωμένο έγγραφο ή ανακοίνωση.';
        } else if (!image) {
          excerpt = 'Πατήστε για προβολή της ανακοίνωσης.';
        }
      }
      return { title: (rawTitle || '').trim() || 'Προεπισκόπηση', image, excerpt };
    };

 const resolveSyncMemoryPreview = (lUrl) => {
      const p = lUrl.pathname;
      if (p === '/p/pschcampusroot-pschcampusroot-box.html') {
        const h = (lUrl.hash || '').toLowerCase();
        if (h === '#protakia') {
          return {
            title: 'Ξενάγηση Πρωτακίων — Γνωρίζω το Σχολείο μου',
            image: '',
            badge: '🎒 Ομαλή Μετάβαση Α\' Τάξης',
            excerpt: 'Εξερευνήστε διαδραστικά την Υπόγεια Διάβαση, την Αυλόπορτα, τις Βρύσες/WC και τη Ζώνη Πρωτακίων πριν την πρώτη μέρα.'
          };
        }
        if (h === '#seismos') {
          return {
            title: 'Άσκηση Σεισμού & Χώρος Συγκέντρωσης Αυλής',
            image: '',
            badge: '🛡️ Σχολική Ασφάλεια',
            excerpt: 'Δείτε ζωντανά πάνω στην κάτοψη τη διαδρομή διαφυγής (~120 παιδικά βήματα) προς το κεντρικό γαλάζιο γήπεδο βόλεϊ.'
          };
        }
      if (h === '#detective') {
          return {
            title: 'Ντετέκτιβ Σχολείου — Ανακάλυψε τα 15 Σημεία!',
            image: '',
            badge: '🕵️ Παιχνίδι Εξερεύνησης',
            excerpt: 'Μπορείς να εντοπίσεις και τα 15 σημεία της αυλής, τα 3 γήπεδα και τη δεντροστοιχία στον διαδραστικό χάρτη;'
          };
        }
        if (h === '#kipos') {
          return {
            title: 'Πράσινο & Σχολικός Κήπος — Κάτοψη Αυλής',
            image: '',
            badge: '🌱 Φύση & Προαύλιο',
            excerpt: 'Δείτε πού βρίσκονται τα δέντρα και η πράσινη ζώνη της αυλής μας πάνω στον διαδραστικό χάρτη του σχολείου.'
          };
        }
        return {
          title: 'Γνωρίζω το Σχολείο μου — Διαδραστική Κάτοψη Αυλής',
          image: '',
          badge: '🗺️ 15 Σημεία · 3 Λειτουργίες',
          excerpt: 'Περιηγηθείτε στην αυλή και τους χώρους του σχολείου μας με Ξενάγηση Πρωτακίων, Άσκηση Σεισμού και παιχνίδι Ντετέκτιβ.'
        };
      }
      if (lUrl.hash && lUrl.hash.length > 1) return null;

      if (p === '/p/body-margin-0-background-color-000.html') {
        return {
          title: '3D Αίθουσα Σχολικής Βιβλιοθήκης',
          image: 'https://drive.google.com/thumbnail?id=1Wfzo-g0OVB5uM8BWsSuJ-Opm0os_CK5I&sz=w640',
          imageFallback: 'https://lh3.googleusercontent.com/d/1Wfzo-g0OVB5uM8BWsSuJ-Opm0os_CK5I=w640',
          badge: '🥽 Εικονική Περιήγηση 3D',
          excerpt: 'Περιηγηθείτε εικονικά στα ράφια της βιβλιοθήκης μας και ξεφυλλίστε ενδεικτικά βιβλία ανά τάξη.'
        };
      }

      if (p.includes('/search/label/')) {
        const cached = SharedBlogData.peekCachedPostsSummary();
        if (!cached?.length) return null;
        let labelName = '';
        try { labelName = decodeURIComponent(p.split('/search/label/')[1] || '').replace(/\+/g, ' ').trim(); } catch (e) {}
        if (!labelName) return null;
        const matched = cached.filter(t => t[4] && t[4].split('|').includes(labelName));
        if (!matched.length) return null;
        const postTitles = matched.slice(0, 3).map(t => t[1]).filter(Boolean);
        return {
          title: `Κατηγορία: ${labelName}`,
          badge: '🏷️ Ενότητα Άρθρων',
          image: matched.find(t => t[3])?.[3] || '',
          excerpt: postTitles.length ? `Περιλαμβάνει: • ${postTitles.join(' • ')}` : 'Πατήστε για να δείτε όλες τις αναρτήσεις αυτής της ενότητας.'
        };
      }

      if (!/^\/\d{4}\/\d{2}\/[^/]+\.html$/i.test(p)) return null;

      const fastHit = window._dimperFastBodyMap?.[p];
      if (fastHit?.html) return parseFragmentPreview(fastHit.html, fastHit.title);

      const cached = SharedBlogData.peekCachedPostsSummary();
      if (cached?.length) {
        const tup = cached.find(t => {
          if (!t[2] || t[2] === '#') return false;
          try { return new URL(t[2], window.location.origin).pathname === p; } catch (e) { return false; }
        });
        if (tup && tup[3]) {
          return {
            title: tup[1] || 'Προεπισκόπηση',
            image: tup[3],
            excerpt: tup[5] || 'Πατήστε για προβολή της ανακοίνωσης.'
          };
        }
      }
      return null;
    };

    const resolveAsyncLitePreview = async (lUrl, signal) => {
      const p = lUrl.pathname;

      if (p === '/p/blog-page_22.html') {
        const books = await getLibraryBooks();
        const bookSlug = lUrl.searchParams.get('book');
        if (bookSlug && books?.length) {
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
        if (books?.length) {
          const pool = books.filter(b => b.image_url && /^https?:\/\//i.test(b.image_url));
          const shelfCovers = [];
          const pickCount = Math.min(4, pool.length);
          for (let i = 0; i < pickCount; i++) {
            const j = i + Math.floor(Math.random() * (pool.length - i));
            [pool[i], pool[j]] = [pool[j], pool[i]];
            shelfCovers.push(pool[i].image_url);
          }
          return {
            title: 'Γωνιά Ανάγνωσης — Ψηφιακή Βιβλιοθήκη',
            shelfCovers,
            badge: `📚 ${books.length} Παιδικά Βιβλία`,
            excerpt: 'Εξερευνήστε τη συλλογή παραμυθιών του σχολείου μας σε 5 μαγικά περιβάλλοντα ανάγνωσης.'
          };
        }
      }

      if (p.includes('/search/label/')) {
        let labelName = '';
        try { labelName = decodeURIComponent(p.split('/search/label/')[1] || '').replace(/\+/g, ' ').trim(); } catch (e) {}
        if (labelName) {
          const p1 = await SharedBlogData.getFirstPostsPage().catch(() => null);
          const matched = (p1?.items || []).filter(t => t[4] && t[4].split('|').includes(labelName));
          if (matched.length) {
            const postTitles = matched.slice(0, 3).map(t => t[1]).filter(Boolean);
            return {
              title: `Κατηγορία: ${labelName}`,
              badge: '🏷️ Ενότητα Άρθρων',
              image: matched.find(t => t[3])?.[3] || '',
              excerpt: postTitles.length ? `Περιλαμβάνει: • ${postTitles.join(' • ')}` : 'Πατήστε για να δείτε όλες τις αναρτήσεις αυτής της ενότητας.'
            };
          }
        }
      }

      if (!lUrl.hash && /^\/\d{4}\/\d{2}\/[^/]+\.html$/i.test(p)) {
        let decPath = p;
        try { decPath = decodeURIComponent(p); } catch (e) {}
        const jRes = await fetch(`/feeds/posts/default?alt=json&path=${encodeURIComponent(decPath)}`, { signal });
        if (jRes.ok) {
          const jData = await jRes.json();
          const cand = jData?.feed?.entry?.[0];
          const candHref = cand?.link?.find(l => l.rel === 'alternate')?.href;
          if (cand && candHref && new URL(candHref, window.location.origin).pathname === p) {
            const rawBody = cand.content?.$t || cand.summary?.$t || '';
            const rawTitle = cand.title?.$t || '';
            if (cand.content?.$t) {
              const bMap = window._dimperFastBodyMap || (window._dimperFastBodyMap = Object.create(null));
              const bKeys = Object.keys(bMap);
              if (bKeys.length >= 40 && !(p in bMap)) delete bMap[bKeys[0]];
              bMap[p] = { html: cand.content.$t, title: rawTitle };
            }
            const parsed = parseFragmentPreview(rawBody, rawTitle);
            if (!parsed.image && cand.media$thumbnail?.url) parsed.image = cand.media$thumbnail.url;
            return parsed;
          }
        }
      }
      return null;
    };

  const buildImgTag = (origUrl, width, customFb = '') => {
      const thumbUrl = toBloggerThumb(origUrl, width);
      const fbUrl = customFb || (thumbUrl !== origUrl ? origUrl : '');
      const fbAttr = fbUrl ? ` data-fallback="${escapeHtml(fbUrl)}"` : '';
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
        topVisualHtml = `<div class="slp-media">${buildImgTag(data.image, 400, data.imageFallback)}</div>`;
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

        const fetchUrl = new URL(url, window.location.origin);
        if (window.location.protocol === 'https:' && fetchUrl.protocol === 'http:') {
          fetchUrl.protocol = 'https:';
        }

        const syncData = resolveSyncMemoryPreview(fetchUrl);
        if (syncData) {
          previewCache.set(url, syncData);
          renderCard(syncData, link);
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

          let data = await resolveAsyncLitePreview(fetchUrl, activeController.signal);
          if (currentLink !== link) return;

          if (!data) {
            const res = await fetch(fetchUrl.toString(), { signal: activeController.signal });
            if (!res.ok) throw new Error('Fetch failed');
            const htmlText = await res.text();
            if (currentLink !== link) return;
            data = await extractPreviewData(htmlText, url, activeController.signal);
            if (currentLink !== link) return;
          }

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
                    const shared = SharedBlogData.peekCachedPostsSummary()
                        || (await SharedBlogData.getFirstPostsPage().catch(() => null))?.items;
                    if (shared && shared.length) {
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

  yearDropdown.hidden = true;
    yearDropdown.style.display = 'none';
    var selectWrap = yearDisplay.parentElement;
    var yearPop = null;

    function closeYearPop() {
      if (!yearPop || !yearPop.classList.contains('is-open')) return;
      yearPop.classList.remove('is-open');
      selectWrap.classList.remove('is-open');
    }

    function populateYearDropdown() {
      if (!yearPop && selectWrap) {
        selectWrap.style.cursor = 'pointer';
        selectWrap.setAttribute('role', 'button');
        selectWrap.setAttribute('tabindex', '0');
        yearPop = document.createElement('div');
        yearPop.className = 'cal-year-popover';
        selectWrap.appendChild(yearPop);

        selectWrap.addEventListener('click', function(e) {
          var pick = e.target.closest('.cyp-item');
          if (pick) {
            e.stopPropagation();
            var y = parseInt(pick.dataset.yr, 10);
            closeYearPop();
            if (!isNaN(y) && y !== activeYear) selectYear(y);
            return;
          }
          e.stopPropagation();
          var opening = !yearPop.classList.contains('is-open');
          yearPop.classList.toggle('is-open', opening);
          selectWrap.classList.toggle('is-open', opening);
        });
        selectWrap.addEventListener('keydown', function(e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectWrap.click(); }
          else if (e.key === 'Escape') closeYearPop();
        });
        document.addEventListener('pointerdown', function(e) {
          if (yearPop && yearPop.classList.contains('is-open') && !selectWrap.contains(e.target)) closeYearPop();
        }, { passive: true });
      }
      if (!yearPop) return;

      var frag = document.createDocumentFragment();
      sortedYears.forEach(function(yr) {
        var totalInYear = 0;
        for (var mo = 0; mo < 12; mo++) {
          if (archiveTree[yr][mo]) totalInYear += archiveTree[yr][mo].length;
        }
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'cyp-item' + (yr === activeYear ? ' is-active' : '');
        b.dataset.yr = String(yr);
        b.innerHTML = '<span>' + yr + '</span><span class="cyp-cnt">' + totalInYear + '</span>';
        frag.appendChild(b);
      });
      yearPop.replaceChildren(frag);
    }

    function renderGrid() {
      if (!sortedYears.length) {
        postsList.innerHTML = '<div class="cal-status-msg">Δεν βρέθηκαν αναρτήσεις.</div>';
        return;
      }

    var yrIdx = sortedYears.indexOf(activeYear);
      yearDisplay.textContent = activeYear;
      if (yearPop) {
        yearPop.querySelectorAll('.cyp-item').forEach(function(b) {
          b.classList.toggle('is-active', parseInt(b.dataset.yr, 10) === activeYear);
        });
      }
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
