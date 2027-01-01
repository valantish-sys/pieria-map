;(() => {
  "use strict";
  const ScratchTreasureEngine = (() => {
        const URLS = {
            facts: "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/kidsFactsMob.json",
            myth: "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/questionsDbpc2.json",
            lang: "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/paroimies2.json",
            riddle: "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/grifakivasi.json",
            hist: "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/historyFactsMobile6.json",
          libPage: "https://dimperist.blogspot.com/p/blog-page_22.html",
            mapPage: "https://dimperist.blogspot.com/p/blog-page_93.html",
            campusPage: "https://dimperist.blogspot.com/p/pschcampusroot-pschcampusroot-box.html"
        };
        const CAMPUS_GEMS = [
            { s: "🕵️ ΝΤΕΤΕΚΤΙΒ ΣΧΟΛΕΙΟΥ", p: "🗺️ Γνωρίζω το Σχολείο μου", h: "🕵️ Ντετέκτιβ στην Αυλή μας!", t: "Μπορείς να ανακαλύψεις και τα 15 σημεία του σχολείου μας πάνω στον διαδραστικό χάρτη;", c: "Ξεκίνα την Αποστολή ➔", m: "#detective" },
            { s: "🛡️ ΑΣΚΗΣΗ ΣΕΙΣΜΟΥ", p: "🛡️ Ασφάλεια στην Αυλή", h: "🛡️ Πού πάμε σε σεισμό (~120 βήματα);", t: "Δες ζωντανά στην κάτοψη τη διαδρομή διαφυγής προς το γαλάζιο γήπεδο βόλεϊ!", c: "Δες τη Διαδρομή ➔", m: "#seismos" },
            { s: "🎒 ΞΕΝΑΓΗΣΗ ΑΥΛΗΣ", p: "🏫 Αυλή & Γήπεδα Σχολείου", h: "🎒 Γνωρίζω κάθε γωνιά της αυλής!", t: "Από την Υπόγεια Διάβαση και τις Βρύσες μέχρι τα 3 γήπεδα και τη Βιβλιοθήκη μας!", c: "Άνοιγμα Χάρτη ➔", m: "#protakia" }
        ];
        const MONTHS_SHORT = ["Ιαν", "Φεβ", "Μάρ", "Απρ", "Μάι", "Ιούν", "Ιούλ", "Αύγ", "Σεπ", "Οκτ", "Νοέ", "Δεκ"];
        const DAILY_RING = ["action", "book", "heritage", "fact", "gold", "community", "history"];
        const REROLL_RING = ["book", "fact", "action", "heritage", "community", "history"];

        const LOCAL_GEMS = [
            { h: "🚂 Το Τρενάκι της Πιερίας", t: "Γνώριζες ότι στην Πιερία λειτουργούσε ιστορικός στενός σιδηρόδρομος πλάτους μόλις 60 εκατοστών; Ανακάλυψε τη διαδρομή του στον χάρτη!" },
            { h: "🚢 Η Ιστορία της Περίστασης", t: "Πώς έφτασαν οι πρώτες οικογένειες το 1922 και έχτισαν το χωριό και το σχολείο μας; Περιηγήσου στα ιστορικά σημεία στον χάρτη!" },
            { h: "⛰️ Όλυμπος & Πιέρια Όρη", t: "Ο Μύτικας υψώνεται στα 2.918 μέτρα ακριβώς δίπλα μας! Εξερεύνησε τις κορυφές, τα δάση και τη φύση της Πιερίας στον σχολικό χάρτη." },
            { h: "⛪ Τοπόσημα της Γειτονιάς μας", t: "Κάθε εκκλησία, πλατεία και παλιό κτίριο της Περίστασης κρύβει μνήμες ενός αιώνα. Βρες τα όλα στον διαδραστικό χάρτη!" },
            { h: "🏺 Αρχαίο Δίον & Πύδνα", t: "Δίπλα στην Περίσταση βρίσκονται δύο από τις σημαντικότερες αρχαίες πόλεις της Μακεδονίας. Εντόπισέ τες πάνω στον χάρτη μας!" },
            { h: "🌊 Από τα Βουνά ως τις Ακτές", t: "Σε λίγα χιλιόμετρα η Πιερία ενώνει βουνά, ποτάμια, κάστρα και θάλασσα. Ξεκίνα μια εικονική εκδρομή από τον χάρτη του σχολείου!" }
        ];

        const jsonMem = new Map();
        const jsonInflight = new Map();
        const decTa = document.createElement("textarea");
        let domGuidesCache = null;

        const stripClean = (raw) => {
            if (!raw) return "";
            const noTags = String(raw).replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " ");
            const dec = noTags.includes("&") ? ((decTa.innerHTML = noTags), decTa.value) : noTags;
            return dec.replace(/\s+/g, " ").trim();
        };

        const makeSlug = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}0-9]+/gu, "-").replace(/(^-|-$)+/g, "");

        const getClock = () => {
            const now = new Date();
            const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
            return { y, m, d, daySeed: Math.floor(Date.UTC(y, m, d) / 86400000), dateKey: `${m}-${d}` };
        };

        const pickFrom = (arr, seenSet, keyFn, detSalt = null) => {
            if (!arr || !arr.length) return null;
            if (detSalt !== null) {
                const idx = (((getClock().daySeed + detSalt) * 2654435761) >>> 0) % arr.length;
                return arr[idx];
            }
            const fresh = arr.filter(x => {
                const k = keyFn(x);
                return k && !seenSet.has(k);
            });
            const pool = fresh.length ? fresh : arr;
            const pick = pool[Math.floor(Math.random() * pool.length)];
            const pk = keyFn(pick);
            if (pk) {
                if (seenSet.size > 90) seenSet.clear();
                seenSet.add(pk);
            }
            return pick;
        };

      const getJsonCached = (url, transformFn) => {
            if (jsonMem.has(url)) return Promise.resolve(jsonMem.get(url));
            if (jsonInflight.has(url)) return jsonInflight.get(url);
            const p = window._bgFetch(url, {}, 6000)
                .then(r => { if (!r.ok) throw new Error("HTTP"); return r.json(); })
                .then(d => {
                    const val = typeof transformFn === "function" ? transformFn(d) : d;
                    jsonMem.set(url, val);
                    return val;
                })
                .finally(() => { jsonInflight.delete(url); });
            jsonInflight.set(url, p);
            return p;
        };

        const readUnreadBooksFilter = () => {
            const readSet = new Set();
            const keys = ["lib-read", "lib_read", "pieria_lib_read"];
            for (let i = 0; i < keys.length; i++) {
                try {
                    const raw = localStorage.getItem(keys[i]);
                    if (!raw) continue;
                    const parsed = JSON.parse(raw);
                    if (Array.isArray(parsed)) {
                        parsed.forEach(it => {
                            const v = typeof it === "object" ? (it?.slug || it?.title || it?.book_url || it?.url) : it;
                            if (v) { readSet.add(String(v)); readSet.add(makeSlug(v)); }
                        });
                    } else if (parsed && typeof parsed === "object") {
                        Object.keys(parsed).forEach(k => { if (parsed[k]) { readSet.add(k); readSet.add(makeSlug(k)); } });
                    }
                } catch (e) {}
            }
            return readSet;
        };

      const getDomGuides = () => {
            if (domGuidesCache && domGuidesCache.length) return domGuidesCache;
            const isDesk = window.innerWidth > 768 && !document.body?.classList.contains("mobile");
            const out = [];
            const seen = new Set();
            document.querySelectorAll("#dynamic-posts-container-mobile a[href], #dynamic-posts-container a[href]").forEach(a => {
                if (isDesk && a.closest("li.mobile-only")) return;
              const rawHref = a.href;
                if (!rawHref || rawHref.includes("blog-page_22") || rawHref.includes("blog-page_93") || rawHref.includes("pschcampusroot-pschcampusroot-box")) return;
                const href = rawHref.replace(/([?&])authuser=0(&|$)/i, (_, p1, p2) => (p2 ? p1 : "")).replace(/[?&]$/, "");
                if (seen.has(href)) return;
                seen.add(href);
                const ic = a.querySelector(".hub-ic")?.textContent?.trim() || "💡";
                const tx = a.querySelector(".hub-tx")?.textContent?.trim() || a.textContent.trim();
                if (tx) out.push({ ic, tx, u: href });
            });
            if (out.length) domGuidesCache = out;
            return out;
        };

        const readAlbumSnapPhotos = () => {
            if (Array.isArray(window.allFetchedAlbumPhotos) && window.allFetchedAlbumPhotos.length) {
                const th = document.getElementById("display-theme")?.textContent?.trim() || "";
                return { themeName: th, photos: window.allFetchedAlbumPhotos };
            }
            try {
                const raw = localStorage.getItem("dimper_album_snap_v2");
                if (raw) {
                    const p = JSON.parse(raw);
                    if (p && Array.isArray(p.photos) && p.photos.length) {
                        return { themeName: p.themeName || "", photos: p.photos };
                    }
                }
            } catch (e) {}
            return null;
        };

        const toOptBloggerImg = (rawUrl, sizeSpec = "s400-rw") => {
            if (!rawUrl) return "";
            return String(rawUrl)
                .replace(/^http:\/\//i, "https://")
                .replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, `/${sizeSpec}/`)
                .replace(/=(?:[swh]\d+[^/?#]*|d)$/i, `=${sizeSpec}`)
                .replace(/(\/img\/a\/[A-Za-z0-9_-]+)$/i, `$1=${sizeSpec}`)
                .replace("/default.jpg", "/hqdefault.jpg");
        };

        const buildOfflineFallback = (seenSet, detSalt) => {
            const guides = getDomGuides();
            if (guides.length && Math.random() > 0.45) {
                const g = pickFrom(guides, seenSet, x => x.u, detSalt);
                return {
                    mode: "card", theme: "sc-th-indigo", pill: "💡 Έξυπνος Οδηγός Σχολείου",
                    head: `${g.ic} ${g.tx}`, txt: "Χρήσιμος πρακτικός οδηγός από τη συλλογή του σχολείου μας για γονείς & μαθητές.",
                    cta: "Άνοιγμα Οδηγού ➔", navType: "link", url: g.u,
                    tease: "👀 Χρήσιμος οδηγός σχολείου! Συνέχισε!", hintDone: "🎉 Πάτα για τον οδηγό"
                };
            }
            const gem = pickFrom(LOCAL_GEMS, seenSet, x => x.h, detSalt);
            return {
                mode: "card", theme: "sc-th-indigo", pill: "🗺️ Τόπος & Ιστορία · Περίσταση",
                head: gem.h, txt: gem.t, cta: "Δες στον Χάρτη ➔",
                navType: "link", url: URLS.mapPage,
                tease: "👀 Μυστικό του τόπου μας! Συνέχισε!", hintDone: "🎉 Πάτα για τον χάρτη"
            };
        };

       const buildActionCard = async (isGold, seenSet, detSalt) => {
            const clk = getClock();
            if (isGold) {
                try {
                    const rawDim = sessionStorage.getItem("dimper_dimofi_v3");
                    if (rawDim) {
                        const parsedD = JSON.parse(rawDim);
                        const posts = (parsedD?.posts || []).filter(p => p && p.image && p.link && !p.link.startsWith("javascript:"));
                        if (posts.length) {
                            const pick = pickFrom(posts, seenSet, x => x.link, detSalt);
                            return {
                                mode: "photo", isGold: true,
                                topPill: pick.isWeekly ? "⭐ Πρόταση Εβδομάδας" : `🏆 Δημοφιλές${pick.date ? " · " + pick.date : ""}`,
                                title: stripClean(pick.title) || "Δημοφιλής Ανάρτηση",
                                img: toOptBloggerImg(pick.image, "s400-rw"),
                                navType: "link", url: pick.link,
                                tease: "👀 Χρυσή κάρτα σχολείου! Ποια να είναι;", hintDone: "🎉 Πάτα στη φωτό"
                            };
                        }
                    }
                } catch (e) {}
                const shared = SharedBlogData.peekCachedPostsSummary?.() || (await SharedBlogData.getFirstPostsPage().catch(() => null))?.items;
                if (Array.isArray(shared) && shared.length) {
                    const pop = shared.filter(t => t[3] && t[2] && t[2] !== "#" && (t[4] || "").split("|").includes("δημοφιλή"));
                    if (pop.length) {
                        const pick = pickFrom(pop, seenSet, x => x[2], detSalt);
                        const yr = parseInt(String(pick[0] || "").slice(0, 4), 10);
                        const mo = Math.max(0, Math.min(11, (parseInt(String(pick[0] || "").slice(5, 7), 10) || 1) - 1));
                        return {
                            mode: "photo", isGold: true,
                            topPill: `🏆 Δημοφιλές${yr ? " · " + MONTHS_SHORT[mo] + " " + yr : ""}`,
                            title: stripClean(pick[1]) || "Δημοφιλής Ανάρτηση",
                            img: toOptBloggerImg(pick[3], "s400-rw"),
                            navType: "link", url: pick[2],
                            tease: "👀 Χρυσή κάρτα σχολείου! Ποια να είναι;", hintDone: "🎉 Πάτα στη φωτό"
                        };
                    }
                }
            }
            const list = await SharedBlogData.getActionsPool();
            const withImg = (list || []).filter(x => x && x.i && x.u && x.u !== "#");
            if (!withImg.length) return buildOfflineFallback(seenSet, detSalt);

            const sameMonth = withImg.filter(x => (parseInt(String(x.d || "").slice(5, 7), 10) - 1) === clk.m);
            const useSeasonal = sameMonth.length > 0 && (isGold || detSalt !== null || Math.random() < 0.45);
            const pick = pickFrom(useSeasonal ? sameMonth : withImg, seenSet, x => x.u, detSalt);
            const yr = parseInt(String(pick.d || "").slice(0, 4), 10);
            const mo = Math.max(0, Math.min(11, (parseInt(String(pick.d || "").slice(5, 7), 10) || 1) - 1));
            const dateTag = yr ? `${MONTHS_SHORT[mo]} ${yr}` : "Ανάμνηση";

            return {
                mode: "photo", isGold,
                topPill: isGold ? `🏆 Χρυσή Επιλογή · ${dateTag}` : `📸 Δράση · ${dateTag}`,
                title: stripClean(pick.t) || "Σχολική Δράση",
                img: toOptBloggerImg(pick.i, "s400-rw"),
                navType: "link", url: pick.u,
                tease: "👀 Αναγνωρίζεις ποια δράση είναι; Συνέχισε!", hintDone: "🎉 Πάτα στη φωτό"
            };
        };

        const buildBookCard = async (seenSet, detSalt) => {
            const books = await SharedBlogData.getBooksJson();
            const valid = (books || []).filter(b => b && b.title && b.book_url && b.image_url);
            if (!valid.length) return buildActionCard(false, seenSet, detSalt);

            const clk = getClock();
            const m1 = clk.m + 1, d = clk.d;
            let seasStems = null, seasTag = "";
            if ((m1 === 11 && d >= 18) || m1 === 12 || (m1 === 1 && d <= 7)) {
                seasTag = "🎄 Γιορτινό Παραμύθι";
                seasStems = ["χριστουγενν", "βασιλη", "πρωτοχρον", "χιον", "καλαντ", "ελατ", "καλικαντζαρ", "χειμων"];
            } else if ((m1 === 3 && d >= 26) || m1 === 4 || (m1 === 5 && d <= 12)) {
                seasTag = "🐣 Ανοιξιάτικο Παραμύθι";
                seasStems = ["πασχ", "λαμπρ", "ανοιξ", "λουλουδ", "χελιδον", "πεταλουδ", "λαγο"];
            } else if (m1 >= 6 && m1 <= 8) {
                seasTag = "☀️ Καλοκαιρινό Παραμύθι";
                seasStems = ["καλοκαιρ", "θαλασσ", "νησι", "διακοπ", "πειρατ", "δελφιν", "ψαρακ"];
            }

            let pool = valid;
            if (detSalt === null) {
                const readSet = readUnreadBooksFilter();
                if (readSet.size) {
                    const unread = valid.filter(b => !readSet.has(b.book_url) && !readSet.has(b.title) && !readSet.has(makeSlug(b.title)));
                    if (unread.length) pool = unread;
                }
            }

            let isSeasPick = false;
            if (seasStems && (detSalt !== null || Math.random() < 0.45)) {
                const sPool = pool.filter(b => {
                    const norm = String(b.title).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                    return seasStems.some(st => norm.includes(st));
                });
                if (sPool.length) { pool = sPool; isSeasPick = true; }
            }

            const pick = pickFrom(pool, seenSet, x => x.book_url || x.title, detSalt);
            const slug = makeSlug(pick.title);
            const rawCover = String(pick.image_url);
            return {
                mode: "book", theme: "sc-th-indigo",
                pill: isSeasPick ? seasTag : (detSalt === null ? "📖 Αδιάβαστο Παραμύθι" : "📖 Πρόταση Βιβλιοθήκης"),
                title: stripClean(pick.title),
                cover: toOptBloggerImg(rawCover, "s260-rw"),
                rawCover,
                cta: "Διάβασέ το ➔",
                navType: "link", url: `${URLS.libPage}?book=${slug}`,
                tease: "👀 Μαντεύεις ποιο παραμύθι κρύβεται;", hintDone: "🎉 Πάτα για ανάγνωση"
            };
        };

     const buildCommunityCard = async (seenSet, detSalt) => {
            const alb = readAlbumSnapPhotos();
            const tryParentsFirst = !alb || (detSalt !== null ? (getClock().daySeed % 2 === 0) : (Math.random() < 0.42));

            const tryBuildParent = async () => {
                const pMap = await SharedBlogData.getApprovedParentPosts();
                const keys = pMap && typeof pMap === "object" ? Object.keys(pMap).filter(k => pMap[k] && typeof pMap[k] === "object") : [];
                if (!keys.length) return null;
                const items = keys.map(k => ({ id: k, ...pMap[k] }));
                const pick = pickFrom(items, seenSet, x => "pp_" + x.id, detSalt);
                const hasM1 = /(?:^|[?&])m=1(?:&|$)/.test(window.location.search);
                const dest = `${hasM1 ? "/?m=1" : "/"}#fb-post-${pick.id}`;
                const cleanT = stripClean(pick.title) || "Άρθρο Γονέα";
                const auth = stripClean(pick.author);
                let img = "";
                if (pick.imageUrl) {
                    const ri = String(pick.imageUrl).trim();
                    img = (ri.includes("res.cloudinary.com") && ri.includes("/upload/"))
                        ? ri.replace(/\/upload\/(?:c_(?:limit|fill),(?:w_\d+,)?(?:h_\d+,)?f_auto,q_auto\/)?/, "/upload/c_limit,w_420,f_auto,q_auto/")
                        : toOptBloggerImg(ri, "s400-rw");
                }
                if (img) {
                    return {
                        mode: "photo", stamp: "👨‍👩‍👧‍👦 Η ΦΩΝΗ ΤΩΝ ΓΟΝΕΩΝ",
                        topPill: `👨‍👩‍👧‍👦 Η Φωνή σου!${auth ? " · " + auth : ""}`,
                        title: cleanT, img,
                        navType: "parent", url: dest,
                        tease: "👀 Ανάρτηση από τη «Φωνή σου!»", hintDone: "🎉 Πάτα για ανάγνωση"
                    };
                }
                const bodySnip = stripClean(String(pick.content || "").replace(/\[READ_MORE\]/g, " ")).slice(0, 140);
                return {
                    mode: "card", theme: "sc-th-violet", stamp: "👨‍👩‍👧‍👦 Η ΦΩΝΗ ΤΩΝ ΓΟΝΕΩΝ",
                    pill: `👨‍👩‍👧‍👦 Η Φωνή σου!${auth ? " · " + auth : ""}`,
                    head: cleanT, txt: bodySnip || "Διαβάστε την ανάρτηση στη ροή του σχολείου μας.",
                    cta: "Δες την ανάρτηση ➔", navType: "parent", url: dest,
                    tease: "👀 Ανάρτηση γονέα! Συνέχισε!", hintDone: "🎉 Πάτα για ανάγνωση"
                };
            };

            if (tryParentsFirst) {
                const pCard = await tryBuildParent().catch(() => null);
                if (pCard) return pCard;
            }
            if (alb && alb.photos.length) {
                const pick = pickFrom(alb.photos, seenSet, x => "alb_" + (x.id || x.url), detSalt);
                const img = window._buildAlbumImgUrl ? window._buildAlbumImgUrl(pick.url, pick.angle, false) : pick.url;
                const cap = stripClean(pick.caption);
                const th = stripClean(alb.themeName);
                return {
                    mode: "photo", stamp: "🎨 ΑΠΟ ΤΟ ΑΛΜΠΟΥΜ ΜΑΣ",
                    topPill: `🎨 Άλμπουμ${th ? " · " + th : ""}`,
                    title: cap ? `«${cap}»` : (th || "Παιδική Δημιουργία Μαθητών"),
                    img, navType: "album", albumId: pick.id || "", url: "/#school-album",
                    tease: "👀 Παιδική δημιουργία από το Άλμπουμ μας!", hintDone: "🎉 Πάτα στη φωτό"
                };
            }
        if (!tryParentsFirst) {
                const pFallback = await tryBuildParent().catch(() => null);
                if (pFallback) return pFallback;
            }
            return buildActionCard(false, seenSet, detSalt);
        };
       const getMythPool = () => getJsonCached(URLS.myth, (d) => {
            const raw = Array.isArray(d?.questionsDb) ? d.questionsDb : [];
            const all = [];
            const short = [];
            for (let i = 0; i < raw.length; i++) {
                const q = raw[i];
                if (!q || !q.text) continue;
                const item = {
                    ic: q.icon || "🦉",
                    t: stripClean(q.text),
                    e: stripClean(q.exp),
                    ok: String(q.type || "").trim().toLowerCase() === "truth"
                };
                if (!item.t) continue;
                all.push(item);
                if (item.t.length + item.e.length <= 195) short.push(item);
            }
            return short.length ? short : all;
        });

        const getFactsPool = () => getJsonCached(URLS.facts, (d) => {
            const raw = Array.isArray(d?.kidsFactsMob) ? d.kidsFactsMob : [];
            const all = [];
            const short = [];
            for (let i = 0; i < raw.length; i++) {
                const t = stripClean(raw[i]);
                if (!t) continue;
                all.push(t);
                if (t.length <= 215) short.push(t);
            }
            return short.length ? short : all;
        });

        const getRiddlesPool = () => getJsonCached(URLS.riddle, (d) => {
            const raw = Array.isArray(d?.riddlesDb) ? d.riddlesDb : [];
            const out = [];
            for (let i = 0; i < raw.length; i++) {
                const r = raw[i];
                if (!r || !r.q || !r.a) continue;
                out.push({ q: stripClean(r.q), a: stripClean(r.a) });
            }
            return out;
        });

        const getLangPool = () => getJsonCached(URLS.lang, (d) => ({
            words: (Array.isArray(d?.words) ? d.words : []).filter(w => w && w.word).map(w => ({
                em: w.emoji || "🏺",
                w: stripClean(w.word),
                m: stripClean(w.correct || w.meaning)
            })),
            proverbs: (Array.isArray(d?.proverbs) ? d.proverbs : []).filter(p => p && p.text && p.meaning).map(p => ({
                em: p.emoji || "🗣️",
                t: stripClean(p.text),
                m: stripClean(p.meaning),
                mo: Array.isArray(p.months) ? p.months : null
            }))
        }));

        const buildFactOrMythCard = async (seenSet, detSalt) => {
            const useMyth = detSalt !== null ? (getClock().daySeed % 2 === 1) : (Math.random() < 0.5);
            if (useMyth) {
                const pool = await getMythPool();
                if (pool.length) {
                    const q = pickFrom(pool, seenSet, x => x.t, detSalt);
                    return {
                        mode: "card", theme: "sc-th-emerald",
                        pill: `${q.ic} Μύθος ή Αλήθεια;`,
                        head: q.t,
                        txt: q.e,
                        secret: q.ok ? "✅ ΑΛΗΘΕΙΑ!" : "❌ ΜΥΘΟΣ!",
                        secretMyth: !q.ok,
                        cta: "Παίξε το Κουίζ ➔", navType: "widget", widgetKey: "myth", url: "/",
                        tease: "👀 Μύθος ή Αλήθεια; Μάντεψε πριν φανεί!", hintDone: "🎉 Πάτα για το Κουίζ"
                    };
                }
            }
            const pool = await getFactsPool();
            if (!pool.length) return buildOfflineFallback(seenSet, detSalt);
            const pick = pickFrom(pool, seenSet, x => x.slice(0, 40), detSalt);
            return {
                mode: "card", theme: "sc-th-emerald",
                pill: "💡 Ήξερες ότι...",
                head: "", txt: pick,
                cta: "Κι άλλες γνώσεις ➔", navType: "widget", widgetKey: "kf", url: "/",
                tease: "👀 Εντυπωσιακή γνώση! Συνέχισε!", hintDone: "🎉 Πάτα για περισσότερα"
            };
        };

        const buildHeritageCard = async (seenSet, detSalt) => {
            const clk = getClock();
            const roll = detSalt !== null ? (clk.daySeed % 3) : Math.floor(Math.random() * 3);
            if (roll === 2) {
                const list = await getRiddlesPool();
                if (list.length) {
                    const r = pickFrom(list, seenSet, x => x.q, detSalt);
                    return {
                        mode: "card", theme: "sc-th-violet",
                        pill: "🧩 Σπαζοκεφαλιά",
                        head: `❓ ${r.q}`,
                        txt: "Μπορείς να βρεις τη λύση πριν καθαρίσει το ξυστό;",
                        secret: `✨ Λύση: ${r.a}`,
                        cta: "Κι άλλοι γρίφοι ➔", navType: "widget", widgetKey: "riddle", riddleTab: "riddle", url: "/",
                        tease: "👀 Βρήκες τον γρίφο; Ξύσε για τη λύση!", hintDone: "🎉 Πάτα για τους Γρίφους"
                    };
                }
            }
            const d = await getLangPool();
            if (roll === 1 && d.words.length) {
                const w = pickFrom(d.words, seenSet, x => x.w, detSalt);
                return {
                    mode: "card", theme: "sc-th-amber",
                    pill: "🏡 Από το Σεντούκι των Παππούδων",
                    head: `${w.em} «${w.w}»`,
                    txt: w.m,
                    cta: "Δες κι άλλες λέξεις ➔", navType: "widget", widgetKey: "riddle", riddleTab: "word", url: "/",
                    tease: "👀 Ξέρεις τι σημαίνει αυτή η παλιά λέξη;", hintDone: "🎉 Πάτα για το Σεντούκι"
                };
            }
            const provs = d.proverbs;
            if (!provs.length) return buildOfflineFallback(seenSet, detSalt);
            const m1 = clk.m + 1;
            const seasonal = provs.filter(p => p.mo && p.mo.includes(m1));
            const basePool = (seasonal.length && (detSalt !== null || Math.random() < 0.5)) ? seasonal : provs;
            const concise = basePool.filter(p => (p.t.length + p.m.length) <= 195);
            const p = pickFrom(concise.length ? concise : basePool, seenSet, x => x.t, detSalt);
            return {
                mode: "card", theme: "sc-th-amber",
                pill: "🗣️ Παροιμία & Λαϊκή Σοφία",
                head: `${p.em} «${p.t}»`,
                txt: `💡 ${p.m}`,
                cta: "Δες κι άλλες παροιμίες ➔", navType: "widget", widgetKey: "riddle", riddleTab: "proverb", url: "/",
                tease: "👀 Γνωρίζεις αυτή την παροιμία;", hintDone: "🎉 Πάτα για τις Παροιμίες"
            };
        };

       const buildHistoryOrLocalCard = async (seenSet, detSalt) => {
            const clk = getClock();
            const roll = detSalt !== null ? (clk.daySeed % 4) : Math.floor(Math.random() * 4);

            if (roll === 3) {
                const cg = pickFrom(CAMPUS_GEMS, seenSet, x => x.h, detSalt);
                return {
                    mode: "card", theme: "sc-th-emerald", stamp: cg.s,
                    pill: cg.p, head: cg.h, txt: cg.t,
                    cta: cg.c, navType: "link", url: URLS.campusPage + cg.m,
                    tease: "👀 Μυστική αποστολή στην αυλή του σχολείου!", hintDone: "🎉 Πάτα για τον χάρτη"
                };
            }

            if (roll === 0 && !seenSet.has("hist_" + clk.dateKey)) {
                let rawFact = "";
              try {
                    const rawHist = localStorage.getItem("dimper_sansimera_day_v2") || sessionStorage.getItem("dimper_sansimera_day_v2");
                    const cached = rawHist ? JSON.parse(rawHist) : null;
                    if (cached && cached.dk === clk.dateKey && cached.fact) rawFact = cached.fact;
                } catch (e) {}

                if (!rawFact && !navigator.connection?.saveData) {
                    seenSet.add("hist_" + clk.dateKey);
                    const d = await window._bgFetch(URLS.hist, {}, 6000).then(r => (r.ok ? r.json() : null)).catch(() => null);
                    rawFact = d?.historyFactsMobile?.[clk.dateKey] || "";
                    if (rawFact && d) {
                        let cat = "default";
                        const low = rawFact.toLowerCase();
                        if (d.keywordsMap) {
                            for (const [k, kws] of Object.entries(d.keywordsMap)) {
                                if (Array.isArray(kws) && kws.some(kw => low.includes(String(kw).toLowerCase()))) { cat = k; break; }
                            }
                        }
                        const mList = d.missions?.[cat]?.length ? d.missions[cat] : (d.missions?.default || []);
                        const mission = mList.length ? mList[Math.floor(Math.random() * mList.length)] : "";
                      if (mission) {
                            const histPayload = JSON.stringify({ dk: clk.dateKey, fact: rawFact, mission });
                            try { localStorage.setItem("daily_mission_" + clk.dateKey, mission); } catch (e) {}
                            try { localStorage.setItem("dimper_sansimera_day_v2", histPayload); }
                            catch (e) { try { sessionStorage.setItem("dimper_sansimera_day_v2", histPayload); } catch (e2) {} }
                        }
                    }
                }

                if (rawFact) {
                    seenSet.add("hist_" + clk.dateKey);
                    let clean = stripClean(rawFact);
                    let dateLbl = `${clk.d} ${MONTHS_SHORT[clk.m]}`;
                    const dm = clean.match(/^(\d{1,2}(?:η)?\s+[Α-Ωα-ωάέήίόύώϊϋΐΰ]+)\s*[:\-–—]\s*([\s\S]+)$/);
                    if (dm) { dateLbl = dm[1]; clean = dm[2].trim(); }
                    const firstEv = clean.split(/(?:[.!;])\s+(?:Επίσης|Ακόμη|Ακόμα|Παράλληλα|Την ίδια (?:η)?μέρα)\b/i)[0].trim();
                    const yrM = firstEv.match(/\b(\d{3,4}(?:\s*π\.Χ\.)?)\b/);
                    return {
                        mode: "card", theme: "sc-th-amber", stamp: "📜 ΣΑΝ ΣΗΜΕΡΑ",
                        pill: `📜 Σαν Σήμερα · ${dateLbl}${yrM ? " (" + yrM[1] + ")" : ""}`,
                        head: "", txt: firstEv.length > 215 ? firstEv.slice(0, 212) + "…" : firstEv,
                        cta: "Δες όλο το Χρονολόγιο ➔", navType: "widget", widgetKey: "hist", url: "/",
                        tease: "👀 Τι συνέβη σαν σήμερα στην Ιστορία;", hintDone: "🎉 Πάτα για την Αποστολή"
                    };
                }
            }

          if (roll === 1) {
                const guides = getDomGuides();
                if (guides.length) {
                    const g = pickFrom(guides, seenSet, x => x.u, detSalt);
                    if (g.u.includes("body-margin-0-background-color-000.html")) {
                        return {
                            mode: "card", theme: "sc-th-amber", stamp: "🥽 3D ΑΙΘΟΥΣΑ",
                            pill: "🥽 Εικονική Περιήγηση 3D",
                            head: `${g.ic} ${g.tx}`,
                            txt: "Περιηγήσου εικονικά στα ράφια της Βιβλιοθήκης μας και ξεφύλλισε βιβλία ανά τάξη!",
                            cta: "Είσοδος στην 3D Αίθουσα ➔", navType: "link", url: g.u,
                            tease: "👀 Η 3D Αίθουσα της Βιβλιοθήκης μας!", hintDone: "🎉 Πάτα για 3D περιήγηση"
                        };
                    }
                    return {
                        mode: "card", theme: "sc-th-indigo", stamp: "💡 ΕΞΥΠΝΟΣ ΟΔΗΓΟΣ",
                        pill: "💡 Χρήσιμος Οδηγός Σχολείου",
                        head: `${g.ic} ${g.tx}`,
                        txt: "Επιλεγμένο άρθρο από τις «Έξυπνες Σελίδες» για γονείς & παιδιά.",
                        cta: "Άνοιγμα Οδηγού ➔", navType: "link", url: g.u,
                        tease: "👀 Χρήσιμος οδηγός σχολείου! Συνέχισε!", hintDone: "🎉 Πάτα για τον οδηγό"
                    };
                }
            }

            const gem = pickFrom(LOCAL_GEMS, seenSet, x => x.h, detSalt);
            return {
                mode: "card", theme: "sc-th-indigo", stamp: "🗺️ ΜΥΣΤΙΚΟ ΤΟΥ ΤΟΠΟΥ ΜΑΣ",
                pill: "🗺️ Τόπος & Ιστορία · Περίσταση",
                head: gem.h, txt: gem.t,
                cta: "Εξερεύνησε τον Χάρτη ➔", navType: "link", url: URLS.mapPage,
                tease: "👀 Μυστικό της Περίστασης & της Πιερίας!", hintDone: "🎉 Πάτα για τον χάρτη"
            };
        };

        const hasSsKey = (k) => {
            try { return Boolean(sessionStorage.getItem(k)); } catch (e) { return false; }
        };

        const isCategoryWarmInMem = (cat) => {
            if (cat === "action" || cat === "gold") return Boolean(SharedBlogData.peekCachedPostsSummary?.() || hasSsKey("dimper_stc_pool_v1"));
            if (cat === "book") return Boolean(SharedBlogData._memBooks);
            if (cat === "community") return Boolean(readAlbumSnapPhotos() || SharedBlogData.peekCachedParentTuples?.());
            if (cat === "fact") return jsonMem.has(URLS.facts) && jsonMem.has(URLS.myth);
            if (cat === "heritage") return jsonMem.has(URLS.lang) && jsonMem.has(URLS.riddle);
            if (cat === "history") return true;
            return false;
        };

        return {
            getDailyCategory: () => DAILY_RING[getClock().daySeed % DAILY_RING.length],
            getNextCategory: (stepIdx) => {
                if (stepIdx > 0 && stepIdx % 5 === 0) return "gold";
                const clk = getClock();
                return REROLL_RING[(clk.daySeed + stepIdx) % REROLL_RING.length];
            },
            isWarm: isCategoryWarmInMem,
            resolveCard: async (cat, seenSet, isDaily) => {
                const salt = isDaily ? 17 : null;
                try {
                    if (navigator.connection?.saveData && !isDaily && !isCategoryWarmInMem(cat)) {
                        return buildOfflineFallback(seenSet, null);
                    }
                    if (cat === "gold") return await buildActionCard(true, seenSet, salt);
                    if (cat === "action") return await buildActionCard(false, seenSet, salt);
                    if (cat === "book") return await buildBookCard(seenSet, salt);
                    if (cat === "community") return await buildCommunityCard(seenSet, salt);
                    if (cat === "fact") return await buildFactOrMythCard(seenSet, salt);
                    if (cat === "heritage") return await buildHeritageCard(seenSet, salt);
                    return await buildHistoryOrLocalCard(seenSet, salt);
                } catch (e) {
                    return buildOfflineFallback(seenSet, salt);
                }
            }
        };
    })();
  window._ScratchTreasureEngine = ScratchTreasureEngine;
})();

;(() => {
  "use strict";
 // RADIO
    const radioFirebaseConfig = {
    apiKey: "AIzaSyBgMaOIrweK1TEbftuqRxe4MR5vnQ8YSwE",
    authDomain: "radio-a01e3.firebaseapp.com",
    projectId: "radio-a01e3",
    storageBucket: "radio-a01e3.firebasestorage.app",
    messagingSenderId: "60074075391",
    appId: "1:60074075391:web:c3da8f4de9e770022618ca",
    measurementId: "G-SVR0SLHGWJ",
    databaseURL: "https://radio-a01e3-default-rtdb.europe-west1.firebasedatabase.app"
  };


  let radioApp;
  let radioDb;

const RADIO_JSON_CDN1 = 'https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/radio4.json';
  const RADIO_JSON_CDN2 = 'https://fastly.jsdelivr.net/gh/valantish-sys/pieria-map@main/radio4.json';
  const RADIO_TRACKS_SS_KEY = 'dimper_radio_tracks_v5';
  const RADIO_TRACKS_LS_KEY = 'dimper_radio_tracks_ls_v1';

  const DEFAULT_PRESETS = Object.freeze([
    {
      id: 'bobos',
      label: '🎈 Bobos',
      title: '🎈 Bobos Family Radio',
      freq: 'BOBOS',
      tag: 'ΖΩΝΤΑΝΗ ΡΟΗ',
      needle: 0.22,
      url: 'https://stream.radiojar.com/3h7ncy1y9vzuv'
    },
    {
      id: 'arion',
      label: '🎶 Arion Kids',
      title: '🎶 Arion Kids',
      freq: 'ARION',
      tag: 'ΖΩΝΤΑΝΗ ΡΟΗ',
      needle: 0.72,
      url: 'https://ice2.onestreaming.com/arionkids'
    },
    {
      id: 'paidaki',
      label: '🧸 Παιδάκι 97.5',
      title: '🧸 Παιδάκι 97.5',
      freq: '97.5 FM',
      tag: 'ΖΩΝΤΑΝΗ ΡΟΗ',
      needle: 0.475,
      url: 'https://ice.radio.fm/station/paidaki-975/live.mp3'
    }
  ]);

  const FALLBACK_TRACKS = Object.freeze([
    { title: '🏖️ Πριν το μεγάλο κύμα', url: 'https://grafis.sch.gr/index.php/s/SGmmD3fwYgAcXf5/download' },
    { title: '👋 Αποχαιρετιστήριο', url: 'https://grafis.sch.gr/index.php/s/9YzX9yFFgxTNgNN/download' },
    { title: '☀️ Το καλοκαίρι στην καρδιά', url: 'https://grafis.sch.gr/index.php/s/AwQTfM6XbCrgWmT/download' },
    { title: '🔔 Το τελευταίο κουδούνι', url: 'https://grafis.sch.gr/index.php/s/QRJgQJDbq96D7fw/download' }
  ]);

 const normalizeTrackUrl = (raw) => {
    const s = String(raw || '').trim();
    if (!s || s === '#' || s.includes('LINK_') || s.includes('XXXX') || !/^https?:\/\//i.test(s)) return '';
    const ghBlob = s.match(/^https?:\/\/github\.com\/([a-z0-9-]+)\/([^/]+)\/(?:blob|raw)\/(?:refs\/heads\/)?([^/?#]+)\/([^?#]+)/i);
    if (ghBlob) {
      if (ghBlob[1].toLowerCase() === 'valantish-sys' && ghBlob[2].toLowerCase() === 'school-radio' && ghBlob[3] === 'main') {
        return `https://valantish-sys.github.io/school-radio/${ghBlob[4]}`;
      }
      return `https://raw.githubusercontent.com/${ghBlob[1]}/${ghBlob[2]}/${ghBlob[3]}/${ghBlob[4]}`;
    }
  const base = s.split('?')[0].replace(/\/+$/, '');
    if ((/\.sch\.gr\//i.test(s) || /\/index\.php\/s\//i.test(base)) && /\/(?:index\.php\/)?s\/[A-Za-z0-9]+$/i.test(base)) {
      return `${base}/download`;
    }
    return s;
  };

 let _radioCtxCache = null;
  let _radioCtxTs = 0;
  const getRadioContextNow = () => {
    const nowMs = Date.now();
    if (_radioCtxCache && (nowMs - _radioCtxTs < 300000)) return _radioCtxCache;
    _radioCtxTs = nowMs;
    const now = new Date(nowMs);
    const y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate(), hr = now.getHours();
    const a = y % 19, b = y % 4, c = y % 7;
    const ed = (19 * a + 15) % 30;
    const ee = (2 * b + 4 * c + 6 * ed + 6) % 7;
    const easterUtc = Date.UTC(y, 2, 22 + ed + ee + 13);
    const diffE = Math.round((Date.UTC(y, m - 1, d) - easterUtc) / 86400000);

    let holiday = '';
    if ((m === 11 && d >= 20) || m === 12 || (m === 1 && d <= 8)) holiday = 'xmas';
    else if (diffE >= -14 && diffE <= 7) holiday = 'easter';

    let season = 'autumn';
    if (m === 12 || m === 1 || m === 2 || holiday === 'xmas') season = 'winter';
    else if ((m >= 3 && m <= 5) || holiday === 'easter') season = 'spring';
    else if ((m >= 6 && m <= 8) || (m === 9 && d <= 10)) season = 'summer';

    const slot = (hr >= 7 && hr < 14) ? 'morning' : ((hr >= 14 && hr < 20) ? 'afternoon' : 'night');
    _radioCtxCache = { holiday, season, slot };
    return _radioCtxCache;
  };

  const scoreLiveTrack = (tr, ctx, ignoreZone = false) => {
    const s = tr.season || 'any';
    if (s === 'xmas' && ctx.holiday !== 'xmas') return 0;
    if (s === 'easter' && ctx.holiday !== 'easter') return 0;

    const z = tr.zone || 'any';
    if (!ignoreZone) {
      if (ctx.slot === 'night') {
        if (z !== 'night' && z !== 'any') return 0;
      } else if (ctx.slot === 'morning') {
        if (z !== 'morning' && z !== 'day' && z !== 'any') return 0;
      } else if (z !== 'afternoon' && z !== 'day' && z !== 'any') {
        return 0;
      }
    }

    let w = 1;
    if (ctx.holiday) {
      if (s === ctx.holiday) w = 14;
      else if (s === ctx.season) w = 8;
      else if (s === 'any' || (s === 'school' && ctx.season !== 'summer')) w = 4;
      else w = 1;
    } else {
      if (s === ctx.season) w = 12;
      else if (s === 'any' || (s === 'school' && ctx.season !== 'summer')) w = 5;
      else w = 1;
    }

    if (w > 1 && !ignoreZone) {
      if (ctx.slot === 'morning' && z === 'morning') w += 3;
      else if (ctx.slot === 'afternoon' && z === 'afternoon') w += 3;
      else if (ctx.slot === 'night' && z === 'night') w += 4;
    }
    return w * (tr.weight || 1);
  };
  const isSeasonMatch = (trSeason, curSeason) => {
    if (!trSeason || trSeason === 'any') return true;
    if (trSeason === 'school') return curSeason !== 'summer';
    return trSeason === curSeason;
  };

  const LOOP_SVG_HTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
    '<span class="jcb-loop-one" aria-hidden="true">1</span>';

  const CONFIG = Object.freeze({
    loopModes: ['Κλειστή', 'Όλη η λίστα', 'Ένα τραγούδι'],
    loopClasses: ['jcb-loop', 'jcb-loop is-loop-all', 'jcb-loop is-loop-one'],
    icons: ['➡️', '🔁', '🔂'],
    visualizerClass: 'is-playing'
  });

 const STATE = {
    loopModeIndex: 1,
    fadeInterval: null,
    targetVolume: 1,
    volumeWritable: true,
    mediaHandlersBound: false,
    isFading: false,
    isPlaying: false,
    isConnecting: false,
    isScrubbing: false,
    connectTs: 0,
    connectWatchTimer: null,
    loopToastTimer: null,
    isSwitchingTrack: false,
    hasLoadedSrc: false,
    loadedUrl: '',
    pillHold: false,
    inView: true,
 mode: 'podcast',
    liveIndex: -1,
    extIndex: -1,
    liveDeck: [],
    liveHistory: [],
  podcastResume: null,
    pendingSeekTime: 0,
    tracksPromise: null,
    extIdleTimer: null,
    extRetryTimer: null,
    pausedAtTs: 0,
    errRetries: 0,
    triedUrls: [],
  isSeedData: false,
    stationLabel: '🏫 Σχολείο 98.5',
    stationTitle: '📻 Ράδιο Περίστασης',
    stationFreq: '98.5 FM',
    stationTag: 'ΖΩΝΤΑΝΑ',
    stationNeedle: 0.525,
    activeIndex: 0,
    prevDrawerIdx: -1,
    currentTrackName: '',
    slideTimer: null,
    playToken: 0,
    suppressClick: false,
    suppressTimer: null
  };
  // --- JUKEBOX MANAGER ---
const JukeboxManager = {
    dom: {},
    tracks: [],
    streamTracks: [],
    presets: [],
    presetBtns: [],
    schoolPresetBtn: null,
    liveDrawerBtn: null,
    drawerBtns: [],
    drawerRendered: false,

  toggleLoop: () => {
      if (STATE.mode !== 'podcast') return;
      if (navigator.vibrate) navigator.vibrate(10);
      STATE.loopModeIndex = (STATE.loopModeIndex + 1) % 3;
      const idx = STATE.loopModeIndex;
      const els = JukeboxManager.dom;
      const lbl = `Επανάληψη: ${CONFIG.loopModes[idx]}`;

      if (els.loopBtn) {
        els.loopBtn.className = CONFIG.loopClasses[idx];
        els.loopBtn.title = lbl;
        els.loopBtn.setAttribute('aria-label', lbl);
      }
      if (els.player) els.player.loop = (idx === 2);

      clearTimeout(STATE.loopToastTimer);
      if (els.textTarget) {
        els.textTarget.textContent = `${CONFIG.icons[idx]} ${lbl}`;
        STATE.loopToastTimer = setTimeout(() => {
          if (!els.textTarget || !STATE.currentTrackName) return;
          els.textTarget.textContent = STATE.isConnecting
            ? `⏳ Σύνδεση... · ${STATE.currentTrackName}`
            : STATE.currentTrackName;
        }, 1300);
      }
    },

    fadeAudio: (targetVolume, duration) => {
      return new Promise((resolve) => {
        const player = JukeboxManager.dom.player;
        if (!player) return resolve();

        clearInterval(STATE.fadeInterval);

        if (document.hidden || !STATE.volumeWritable || Math.abs(targetVolume - player.volume) < 0.02) {
          STATE.isFading = false;
          try { player.volume = targetVolume; } catch (e) {}
          return resolve();
        }

        STATE.isFading = true;
        const steps = 8;
        const stepTime = Math.max(40, Math.round(duration / steps));
        const volumeStep = (targetVolume - player.volume) / steps;
        let currentStep = 0;

        STATE.fadeInterval = setInterval(() => {
          if (document.hidden) {
            clearInterval(STATE.fadeInterval);
            try { player.volume = targetVolume; } catch (e) {}
            STATE.isFading = false;
            return resolve();
          }

          currentStep++;
          const newVol = Math.max(0, Math.min(1, player.volume + volumeStep));
          try { player.volume = newVol; } catch (e) {
            clearInterval(STATE.fadeInterval);
            STATE.volumeWritable = false;
            STATE.isFading = false;
            return resolve();
          }

          if (currentStep >= steps || (volumeStep > 0 && newVol >= targetVolume) || (volumeStep < 0 && newVol <= targetVolume)) {
            clearInterval(STATE.fadeInterval);
            try { player.volume = targetVolume; } catch (e) {}
            STATE.isFading = false;
            resolve();
          }
        }, stepTime);
      });
    },

// --- 2. ΟΘΟΝΗ ΚΛΕΙΔΩΜΑΤΟΣ (MEDIA SESSION — Επίσημο Έμβλημα Σχολείου) ---
    setupMediaSession: (title) => {
      if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
      const SCHOOL_LOGO = 'https://blogger.googleusercontent.com/img/a/AVvXsEjjkJQPSkaSVczGeXVbUZd47RlujAcyWzJjCVEz4Tmb9sqIOmox8Dt7b5ND6bEC3DbgAon3-tOuSkmnVxwRrr-FyFtkVtLZDGLqxl4c08s2WyMLrD9qvTud7GKs8JpYiG2vkilZkgldlPoLjFDpU1kduLYvvSLY3gjx95DQwvN2OUaCJFNovqTe0jZ4U-w';
      navigator.mediaSession.metadata = new MediaMetadata({
        title: title || 'Radio Δ.Σ. Περίστασης',
        artist: '12/Θ Δ.Σ. Περίστασης',
        album: 'Radio & Podcast',
        artwork: [
          { src: `${SCHOOL_LOGO}=s192`, sizes: '192x192', type: 'image/png' },
          { src: `${SCHOOL_LOGO}=s512`, sizes: '512x512', type: 'image/png' }
        ]
      });
      if (STATE.mediaHandlersBound) return;
      STATE.mediaHandlersBound = true;
     [
        ['play', () => { if (JukeboxManager.dom.player?.paused) JukeboxManager.togglePlayPause(); }],
        ['pause', () => JukeboxManager._pauseAudioNow()],
        ['nexttrack', () => JukeboxManager.playNextOrPrev(1)],
        ['previoustrack', () => JukeboxManager.playNextOrPrev(-1)]
      ].forEach(([act, fn]) => {
        try { navigator.mediaSession.setActionHandler(act, fn); } catch (e) {}
      });
    },
// --- 3. ΜΑΓΝΗΤΙΚΑ ΚΟΥΜΠΙΑ (Αυστηρά μόνο Desktop ποντίκι με rAF & 0 dataset writes) ---
    setupSensors: () => {
      if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
      const buttons = [JukeboxManager.dom.prevBtn, JukeboxManager.dom.moreBtn, JukeboxManager.dom.nextBtn].filter(b => b && !b.hidden);

      buttons.forEach(btn => {
        let magnetTimeout = null;
        let rafId = null;
        let centerX = 0, centerY = 0;

        btn.addEventListener('pointerenter', (e) => {
          if (e.pointerType === 'touch') return;
          clearTimeout(magnetTimeout);
          const prev = btn.style.transform;
          btn.style.transform = 'none';
          const rect = btn.getBoundingClientRect();
          centerX = rect.left + window.scrollX + rect.width / 2;
          centerY = rect.top + window.scrollY + rect.height / 2;
          btn.style.transform = prev;
        }, { passive: true });

        btn.addEventListener('pointermove', (e) => {
          if (e.pointerType === 'touch' || !centerX) return;
          const tx = (e.pageX - centerX) * 0.25;
          const ty = (e.pageY - centerY) * 0.25;
          if (rafId) cancelAnimationFrame(rafId);
          rafId = window.requestAnimationFrame(() => {
            rafId = null;
            btn.style.transition = 'transform 0.1s ease-out';
            btn.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
          });
        }, { passive: true });

        btn.addEventListener('pointerleave', (e) => {
          if (e.pointerType === 'touch') return;
          if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
          btn.style.transition = 'transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
          btn.style.transform = 'translate3d(0, 0, 0)';
          magnetTimeout = setTimeout(() => {
            btn.style.transition = '';
            btn.style.transform = '';
          }, 420);
        }, { passive: true });
      });
    },

    // --- 4. ΕΞΥΠΝΗ ΕΝΔΕΙΞΗ ΑΚΡΟΑΤΩΝ (Με sessionStorage cache 2 λεπτών) ---
   // --- 4. ΕΞΥΠΝΗ ΕΝΔΕΙΞΗ ΑΚΡΟΑΤΩΝ (Με sessionStorage cache 2 λεπτών & 0 CLS) ---
    setupPulse: () => {
      const header = JukeboxManager.dom.container?.querySelector('.juke-header');
      if (!header) return;

      let pulseDiv = document.getElementById('juke-status-pill') || JukeboxManager.dom.container.querySelector('.juke-status-pill');
      if (!pulseDiv) {
        pulseDiv = document.createElement('div');
        pulseDiv.id = 'juke-status-pill';
        pulseDiv.className = 'juke-status-pill';
        header.appendChild(pulseDiv);
      }

      const RADIO_CNT_KEY = 'dimper_radio_cnt_v1';
      let latestCount = 0;
      let lastRenderedSig = '';

      const renderListenerStatus = (count) => {
        latestCount = Math.max(0, Number(count) || 0);
        const sig = `${latestCount}:${STATE.isPlaying ? 1 : 0}`;
        if (sig === lastRenderedSig) return;
        lastRenderedSig = sig;

        if (latestCount > 0) {
          const word = latestCount === 1 ? 'ακούει' : 'ακούνε';
          pulseDiv.classList.add('is-live');
          pulseDiv.innerHTML = `<span class="juke-live-dot" aria-hidden="true"></span><span>ON AIR · ${latestCount} ${word}</span>`;
        } else if (STATE.isPlaying) {
          pulseDiv.classList.add('is-live');
          pulseDiv.innerHTML = '<span class="juke-live-dot" aria-hidden="true"></span><span>ON AIR</span>';
        } else {
          pulseDiv.classList.remove('is-live');
          pulseDiv.textContent = '📡 Σχολική Συχνότητα';
        }
      };
      JukeboxManager._refreshPulseUI = () => renderListenerStatus(latestCount);

      renderListenerStatus(0);

      const isBot = navigator.webdriver || /bot|crawler|spider|lighthouse|pagespeed|gtmetrix|ptst|headless|chrome-lighthouse/i.test(navigator.userAgent);
      if (isBot) return;

      const playerEl = JukeboxManager.dom.player;

      const connectFirebase = () => {
        try {
          radioApp = !firebase.apps.find(app => app.name === 'radioApp')
            ? firebase.initializeApp(radioFirebaseConfig, 'radioApp')
            : firebase.app('radioApp');

          radioDb = firebase.database(radioApp);
          const db = radioDb;
          const listenersRef = db.ref('jukebox_active_listeners');
          const connectedRef = db.ref('.info/connected');

        let isConnectedToFb = false;
          let isOfflineIdle = false;
          let myConnectionRef = null;
          let pauseLeaveTimer = null;
          let idleSocketTimer = null;

          const forceDisconnect = () => {
            if (myConnectionRef) {
              try { myConnectionRef.remove(); } catch (e) {}
              myConnectionRef = null;
            }
          };
          const goIdleOffline = () => {
            clearTimeout(pauseLeaveTimer);
            clearTimeout(idleSocketTimer);
            forceDisconnect();
            if (!isOfflineIdle) {
              isOfflineIdle = true;
              try { db.goOffline(); } catch (e) {}
            }
          };
          const wakeSocketOnline = () => {
            clearTimeout(idleSocketTimer);
            if (isOfflineIdle) {
              isOfflineIdle = false;
              try { db.goOnline(); } catch (e) {}
            }
          };
          const onPageHide = (ev) => { if (!ev.persisted) goIdleOffline(); };
          window._onPageExit?.((isFinal) => { if (isFinal) goIdleOffline(); });

          const syncMyPresence = (isPlaying) => {
            clearTimeout(pauseLeaveTimer);
            clearTimeout(idleSocketTimer);
            if (isPlaying) {
              wakeSocketOnline();
              if (isConnectedToFb && !myConnectionRef) {
                myConnectionRef = listenersRef.push();
                myConnectionRef.onDisconnect().remove();
                myConnectionRef.set(true);
              }
            } else {
              if (myConnectionRef) {
                pauseLeaveTimer = setTimeout(() => {
                  if (playerEl && playerEl.paused && !STATE.isSwitchingTrack) forceDisconnect();
                }, 2500);
              }
              idleSocketTimer = setTimeout(() => {
                if (playerEl && playerEl.paused && !STATE.isSwitchingTrack && !STATE.isConnecting) {
                  goIdleOffline();
                }
              }, 25000);
            }
          };

          connectedRef.on('value', (snap) => {
            isConnectedToFb = (snap.val() === true);
            if (isConnectedToFb) {
              forceDisconnect();
              if (playerEl && !playerEl.paused) syncMyPresence(true);
              window.removeEventListener('beforeunload', forceDisconnect);
              window.addEventListener('beforeunload', forceDisconnect);
              window.removeEventListener('pagehide', onPageHide);
              window.addEventListener('pagehide', onPageHide);
            } else {
              myConnectionRef = null;
            }
          });

          playerEl?.addEventListener('play', wakeSocketOnline);
          playerEl?.addEventListener('playing', () => syncMyPresence(true));
         playerEl?.addEventListener('pause', () => { if (!STATE.isSwitchingTrack) syncMyPresence(false); });
        playerEl?.addEventListener('ended', () => {
            if (STATE.mode === 'podcast' && STATE.loopModeIndex === 0) syncMyPresence(false);
          });
          listenersRef.on('value', (snapshot) => {
            const total = snapshot.numChildren() || 0;
            renderListenerStatus(total);
            try { sessionStorage.setItem(RADIO_CNT_KEY, JSON.stringify({ ts: Date.now(), c: total })); } catch (e) {}
          });
        } catch (e) {
          renderListenerStatus(0);
        }
      };

      let attempts = 0;
      let liveConnected = false;
      const checkAndConnect = () => {
        if (typeof firebase !== 'undefined' && typeof firebase.database === 'function') {
          connectFirebase();
        } else if (attempts < 20) {
          attempts++;
          setTimeout(checkAndConnect, 500);
        }
      };

      const startLivePresence = () => {
        if (liveConnected) return;
        liveConnected = true;
        window.ensureFirebaseLoaded().then(checkAndConnect);
      };

      if (playerEl && !playerEl.paused) {
        startLivePresence();
        return;
      }
      playerEl?.addEventListener('play', startLivePresence, { once: true });

      try {
        const cachedRaw = sessionStorage.getItem(RADIO_CNT_KEY);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw);
          if (parsed && (Date.now() - parsed.ts < 120000)) {
            renderListenerStatus(parsed.c);
            return;
          }
        }
      } catch (e) {}

     window._bgFetch(`${radioFirebaseConfig.databaseURL}/jukebox_active_listeners.json?shallow=true`, {}, 3500)
        .then(r => (r.ok ? r.json() : null))
        .then(data => {
          if (liveConnected) return;
          const total = (data && typeof data === 'object' && !data.error) ? Object.keys(data).length : 0;
          renderListenerStatus(total);
          try { sessionStorage.setItem(RADIO_CNT_KEY, JSON.stringify({ ts: Date.now(), c: total })); } catch (e) {}
        })
        .catch(() => {});
    },

  // --- 5. ΑΙΩΡΟΥΜΕΝΟ ΧΑΠΙ ΑΚΡΟΑΣΗΣ (Lazy DOM: 0 KB RAM μέχρι το 1ο Play) ---
    ensureFloatingPill: () => {
      if (JukeboxManager.dom.pill) return JukeboxManager.dom.pill;
      const pill = document.createElement('div');
      pill.id = 'juke-floating-pill';
      pill.setAttribute('role', 'region');
      pill.setAttribute('aria-label', 'Μίνι χειριστήριο ραδιοφώνου');
      pill.innerHTML =
        '<button type="button" class="jfp-jump" title="Μετάβαση στο Ραδιόφωνο">' +
          '<span class="jfp-dot" aria-hidden="true"></span>' +
          '<span class="jfp-title"></span>' +
        '</button>' +
        '<button type="button" class="jfp-btn jfp-pause" aria-label="Παύση" title="Παύση">⏸</button>' +
        '<button type="button" class="jfp-btn jfp-next" aria-label="Επόμενο κομμάτι" title="Επόμενο">⏭</button>' +
        '<button type="button" class="jfp-btn jfp-close" aria-label="Κλείσιμο χειριστηρίου" title="Κλείσιμο">✕</button>';

      const titleEl = pill.querySelector('.jfp-title');
      const pauseBtn = pill.querySelector('.jfp-pause');
      if (titleEl && STATE.currentTrackName) {
        titleEl.textContent = STATE.currentTrackName;
      }

    pill.querySelector('.jfp-jump')?.addEventListener('click', () => {
        if (navigator.vibrate) navigator.vibrate(10);
        const box = JukeboxManager.dom.container;
        if (!box) return;
        if (box.offsetParent === null && document.body.classList.contains('mob-gadgets-hidden')) {
          document.getElementById('mob-gadgets-switch-btn')?.click();
          setTimeout(() => box.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
          return;
        }
        box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });

 pauseBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (navigator.vibrate) navigator.vibrate(12);
        if (STATE.isPlaying || STATE.isConnecting) {
          STATE.pillHold = true;
          JukeboxManager._pauseAudioNow();
          JukeboxManager.syncFloatingPill();
        } else {
          JukeboxManager.togglePlayPause();
        }
      });

      pill.querySelector('.jfp-next')?.addEventListener('click', (e) => {
        e.stopPropagation();
        JukeboxManager.playNextOrPrev(1);
      });

   pill.querySelector('.jfp-close')?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (navigator.vibrate) navigator.vibrate(10);
        STATE.pillHold = false;
        JukeboxManager._pauseAudioNow(true);
        JukeboxManager.syncFloatingPill();
      });

      document.body.appendChild(pill);
      JukeboxManager.dom.pill = pill;
      JukeboxManager.dom.pillTitle = titleEl;
      JukeboxManager.dom.pillPauseBtn = pauseBtn;
      return pill;
    },

    syncFloatingPill: () => {
      if (STATE.inView && !STATE.isPlaying && !STATE.isConnecting) {
        STATE.pillHold = false;
      }
      const shouldShow = (STATE.isPlaying || STATE.pillHold) && !STATE.inView;
      if (!shouldShow && !JukeboxManager.dom.pill) return;
      const pill = JukeboxManager.ensureFloatingPill();
      const activeNow = STATE.isPlaying || STATE.isConnecting;
      pill.classList.toggle('is-paused-pill', !activeNow);
      const pBtn = JukeboxManager.dom.pillPauseBtn;
      if (pBtn) {
        pBtn.textContent = STATE.isConnecting ? '⏳' : (STATE.isPlaying ? '⏸' : '▶');
        const lbl = activeNow ? 'Παύση' : 'Αναπαραγωγή';
        pBtn.title = lbl;
        pBtn.setAttribute('aria-label', lbl);
      }
      pill.classList.toggle('is-visible', shouldShow);
    },

  setupViewportWatcher: () => {
      const container = JukeboxManager.dom.container;
      if (!container || !('IntersectionObserver' in window)) return;
      new IntersectionObserver((entries) => {
        STATE.inView = Boolean(entries[0]?.isIntersecting);
        JukeboxManager._syncTimeupdate?.();
        if (STATE.inView) JukeboxManager._syncProgressNow?.();
        JukeboxManager.syncFloatingPill();
      }, { threshold: 0.08 }).observe(container);
      document.addEventListener('visibilitychange', () => {
        JukeboxManager._syncTimeupdate?.();
        if (!document.hidden && STATE.inView) JukeboxManager._syncProgressNow?.();
      });
    },

    // --- 6. ΑΜΕΣΗ ΕΝΑΛΛΑΓΗ ΚΟΜΜΑΤΙΟΥ (0ms gesture για iOS Safari + 120fps ολίσθηση τίτλου) ---
    animateTrackSlide: (direction) => {
      JukeboxManager.playNextOrPrev(direction);
      const disp = JukeboxManager.dom.display;
      if (!disp || document.documentElement.classList.contains('a11y-no-animations')) return;
      clearTimeout(STATE.slideTimer);
      const inX = direction > 0 ? 28 : -28;
      disp.style.transition = 'none';
      disp.style.transform = `translate3d(${inX}px, 0, 0)`;
      disp.style.opacity = '0.2';
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          disp.style.transition = 'transform 0.18s cubic-bezier(0.2, 0.9, 0.3, 1), opacity 0.18s ease-out';
          disp.style.transform = 'translate3d(0, 0, 0)';
          disp.style.opacity = '1';
          STATE.slideTimer = setTimeout(() => {
            disp.style.transition = '';
            disp.style.transform = '';
            disp.style.opacity = '';
          }, 200);
        });
      });
    },

    setupSwipeSupport: () => {
      const container = JukeboxManager.dom.container;
      const disp = JukeboxManager.dom.display;
      if (!container || !disp) return;

      container.style.touchAction = 'pan-y';

      let startX = 0, startY = 0, currentX = 0;
      let isDragging = false, isVerticalScrolling = false, isHorizontalSwiping = false;
      let swipeRaf = null;
      const SWIPE_THRESHOLD = 65;

      const resetPillTransform = () => {
        disp.style.transition = 'transform 0.2s ease-out, opacity 0.2s ease-out';
        disp.style.transform = 'translate3d(0, 0, 0)';
        disp.style.opacity = '1';
        clearTimeout(STATE.slideTimer);
        STATE.slideTimer = setTimeout(() => {
          disp.style.transition = '';
          disp.style.transform = '';
          disp.style.opacity = '';
        }, 210);
      };

const handleDragStart = (e) => {
        if (!e.touches && e.button !== 0) return;
        STATE.suppressClick = false;
        clearTimeout(STATE.suppressTimer);
   if ((e.touches && e.touches.length > 1) || e.target.closest('.juke-presets, .jcb-mid, .juke-left-grille, .juke-right-deck, .jcb-loop, .juke-station-nav, #toggle-more-btn, audio, .juke-custom-bar, .extra-tracks-wrapper, button, input')) return;
  clearTimeout(STATE.slideTimer);
        startX = e.touches ? e.touches[0].clientX : e.clientX;
        startY = e.touches ? e.touches[0].clientY : e.clientY;
        currentX = 0;
        isDragging = true;
        isVerticalScrolling = false;
        isHorizontalSwiping = false;
        if (!e.touches) bindMouseDrag(true);
        disp.style.transition = 'none';
      };

      const handleDragMove = (e) => {
        if (!isDragging || isVerticalScrolling) return;

        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        currentX = clientX - startX;
        const currentY = clientY - startY;

        if (Math.abs(currentX) < 10 && Math.abs(currentY) < 10) return;

        if (!isHorizontalSwiping && !isVerticalScrolling) {
          if (Math.abs(currentY) > Math.abs(currentX)) {
            cancelAnimationFrame(swipeRaf);
            swipeRaf = null;
            isVerticalScrolling = true;
            disp.style.transition = '';
            disp.style.transform = '';
            disp.style.opacity = '';
            return;
          }
          isHorizontalSwiping = true;
        }

        if (!swipeRaf) {
          swipeRaf = window.requestAnimationFrame(() => {
            swipeRaf = null;
            if (!isDragging || isVerticalScrolling) return;
            const shift = Math.max(-50, Math.min(50, currentX * 0.38));
            disp.style.transform = `translate3d(${shift.toFixed(1)}px, 0, 0)`;
            disp.style.opacity = (1 - Math.abs(shift) / 115).toFixed(2);
          });
        }
      };

      const handleDragEnd = () => {
        bindMouseDrag(false);
        cancelAnimationFrame(swipeRaf);
        swipeRaf = null;
        if (!isDragging) return;
        isDragging = false;

      if (isVerticalScrolling || !isHorizontalSwiping) {
          currentX = 0;
          return;
        }

        STATE.suppressClick = true;
        clearTimeout(STATE.suppressTimer);
        STATE.suppressTimer = setTimeout(() => { STATE.suppressClick = false; }, 350);

        if (currentX < -SWIPE_THRESHOLD) {
          JukeboxManager.animateTrackSlide(1);
        } else if (currentX > SWIPE_THRESHOLD) {
          JukeboxManager.animateTrackSlide(-1);
        } else {
          resetPillTransform();
        }
        currentX = 0;
      };

      container.addEventListener('touchstart', handleDragStart, { passive: true });
      container.addEventListener('touchmove', handleDragMove, { passive: true });
      container.addEventListener('touchend', handleDragEnd, { passive: true });
      container.addEventListener('touchcancel', handleDragEnd, { passive: true });

      let mouseDragBound = false;
      function bindMouseDrag(active) {
        if (active === mouseDragBound) return;
        mouseDragBound = active;
        const fn = active ? 'addEventListener' : 'removeEventListener';
        window[fn]('mousemove', handleDragMove);
        window[fn]('mouseup', handleDragEnd);
        window[fn]('mouseleave', handleDragEnd);
      }

    if (window.matchMedia?.('(pointer: fine)').matches) {
        container.addEventListener('dragstart', (e) => e.preventDefault());
        container.addEventListener('mousedown', handleDragStart);
      }
    },

// --- 7. ΥΒΡΙΔΙΚΗ ΜΗΧΑΝΗ ΖΩΝΤΑΝΗΣ ΡΟΗΣ, ΜΝΗΜΩΝ FM & ΕΚΠΟΜΠΩΝ (O(1) · 0 DOM QUERIES) ---
 _syncNavButtons: () => {
      const els = JukeboxManager.dom;
      const poolLen = STATE.mode === 'live'
        ? JukeboxManager.streamTracks.length
        : (STATE.mode === 'ext' ? JukeboxManager.presets.length : JukeboxManager.tracks.length);
      const singleOnly = poolLen <= 1;
      const prevLbl = STATE.mode === 'ext' ? 'Προηγούμενος σταθμός' : (STATE.mode === 'live' ? 'Προηγούμενη μελωδία' : 'Προηγούμενη εκπομπή');
      const nextLbl = STATE.mode === 'ext' ? 'Επόμενος σταθμός' : (STATE.mode === 'live' ? 'Επόμενη μελωδία' : 'Επόμενη εκπομπή');
      if (els.prevBtn) {
        els.prevBtn.disabled = singleOnly;
        els.prevBtn.title = prevLbl;
        els.prevBtn.setAttribute('aria-label', prevLbl);
      }
      if (els.nextBtn) {
        els.nextBtn.disabled = singleOnly;
        els.nextBtn.title = nextLbl;
        els.nextBtn.setAttribute('aria-label', nextLbl);
      }
    },

    _savePodcastPos: () => {
      const pl = JukeboxManager.dom.player;
      if (STATE.mode === 'podcast' && STATE.loadedUrl && pl && isFinite(pl.duration) && pl.currentTime > 3 && pl.currentTime < pl.duration - 5) {
        STATE.podcastResume = { url: STATE.loadedUrl, time: pl.currentTime };
      }
    },

    renderPresetsUI: () => {
      const bar = JukeboxManager.dom.presetsBar;
      if (!bar) return;
      const list = JukeboxManager.presets;
      bar.hidden = list.length === 0;
      if (!list.length) {
        JukeboxManager.schoolPresetBtn = null;
        JukeboxManager.presetBtns = [];
        return;
      }
      const existing = bar.querySelectorAll('.juke-preset-btn');
      let canAdopt = existing.length === list.length + 1 && existing[0].dataset.preset === 'school';
      if (canAdopt) {
        for (let i = 0; i < list.length; i++) {
          if (existing[i + 1].dataset.preset !== String(i)) { canAdopt = false; break; }
        }
      }
      if (canAdopt) {
        JukeboxManager.schoolPresetBtn = existing[0];
        if (existing[0].textContent !== STATE.stationLabel) existing[0].textContent = STATE.stationLabel;
        JukeboxManager.presetBtns = [];
        for (let i = 0; i < list.length; i++) {
          const btn = existing[i + 1];
          if (btn.textContent !== list[i].label) btn.textContent = list[i].label;
          btn.title = list[i].title;
          JukeboxManager.presetBtns.push(btn);
        }
        JukeboxManager.syncPresetsActiveUI();
        return;
      }
      const frag = document.createDocumentFragment();
      const sBtn = document.createElement('button');
      sBtn.type = 'button';
      sBtn.className = 'juke-preset-btn is-school';
      sBtn.dataset.preset = 'school';
      sBtn.textContent = STATE.stationLabel;
      JukeboxManager.schoolPresetBtn = sBtn;
      frag.appendChild(sBtn);

      JukeboxManager.presetBtns = [];
      for (let i = 0; i < list.length; i++) {
        const pr = list[i];
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'juke-preset-btn';
        b.dataset.preset = String(i);
        b.textContent = pr.label;
        b.title = pr.title;
        JukeboxManager.presetBtns.push(b);
        frag.appendChild(b);
      }
      bar.replaceChildren(frag);
      JukeboxManager.syncPresetsActiveUI();
    },

    syncPresetsActiveUI: () => {
      const sBtn = JukeboxManager.schoolPresetBtn;
      if (sBtn) {
        const onSchoolLive = (STATE.mode === 'live');
        const onSchoolPod = (STATE.mode === 'podcast');
        sBtn.classList.toggle('is-active', onSchoolLive);
        sBtn.classList.toggle('is-podcast-mode', onSchoolPod);
        sBtn.setAttribute('aria-pressed', String(onSchoolLive));
        sBtn.title = onSchoolPod ? 'Επιστροφή στη ζωντανή ροή 98.5 FM' : STATE.stationTitle;
      }
      for (let i = 0; i < JukeboxManager.presetBtns.length; i++) {
        const b = JukeboxManager.presetBtns[i];
        const on = (STATE.mode === 'ext' && STATE.extIndex === i);
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      }
    },

    playExtByIndex: (idx, isRetry = false) => {
      const pr = JukeboxManager.presets[idx];
      if (!pr) return;
      clearTimeout(STATE.extIdleTimer);
      clearTimeout(STATE.extRetryTimer);
      JukeboxManager._savePodcastPos();
      STATE.extIndex = idx;
      if (STATE.mode !== 'ext') {
        STATE.mode = 'ext';
        JukeboxManager._syncNavButtons();
      }
      JukeboxManager._syncTunerModeUI?.();
      JukeboxManager.syncPresetsActiveUI();
      STATE.triedUrls = [];
      if (!isRetry) STATE.errRetries = 0;
      JukeboxManager._startAudioUrl(pr.url, pr.title);
    },

  pickNextLiveIdx: (direction = 1) => {
      const list = JukeboxManager.streamTracks;
      const len = list.length;
      if (len <= 1) return 0;

      if (direction < 0 && STATE.liveHistory.length > 0) {
        return STATE.liveHistory.pop();
      }

      if (direction >= 0 && STATE.liveIndex >= 0 && STATE.liveIndex < len) {
        if (STATE.liveHistory[STATE.liveHistory.length - 1] !== STATE.liveIndex) {
          STATE.liveHistory.push(STATE.liveIndex);
          if (STATE.liveHistory.length > 12) STATE.liveHistory.shift();
        }
      }

      const ctx = getRadioContextNow();
      const weights = new Array(len);
      let eligibleCnt = 0;

      for (let i = 0; i < len; i++) {
        const w = scoreLiveTrack(list[i], ctx, false);
        weights[i] = w;
        if (w > 0) eligibleCnt++;
      }
      if (!eligibleCnt) {
        for (let i = 0; i < len; i++) {
          const w = scoreLiveTrack(list[i], ctx, true);
          weights[i] = w;
          if (w > 0) eligibleCnt++;
        }
      }
      if (!eligibleCnt) {
        for (let i = 0; i < len; i++) weights[i] = 1;
        eligibleCnt = len;
      }

      if (eligibleCnt > 1) {
        const maxBlock = Math.min(4, Math.floor(eligibleCnt / 2));
        let blocked = 0;
        if (STATE.liveIndex >= 0 && STATE.liveIndex < len && weights[STATE.liveIndex] > 0) {
          weights[STATE.liveIndex] = 0;
          blocked++;
        }
        for (let h = STATE.liveHistory.length - 1; h >= 0 && blocked < maxBlock; h--) {
          const hIdx = STATE.liveHistory[h];
          if (hIdx >= 0 && hIdx < len && weights[hIdx] > 0) {
            weights[hIdx] = 0;
            blocked++;
          }
        }
      }

      let totalW = 0;
      for (let i = 0; i < len; i++) totalW += weights[i];
      if (totalW <= 0) return (STATE.liveIndex + 1) % len;

      let r = Math.random() * totalW;
      let lastValid = 0;
      for (let i = 0; i < len; i++) {
        const w = weights[i];
        if (w <= 0) continue;
        lastValid = i;
        r -= w;
        if (r <= 0) return i;
      }
      return lastValid;
    },

  playLiveStep: (direction = 1) => {
      clearTimeout(STATE.extIdleTimer);
      clearTimeout(STATE.extRetryTimer);
      if (!JukeboxManager.streamTracks.length) {
        STATE.mode = 'podcast';
        JukeboxManager._syncNavButtons();
        JukeboxManager._syncTunerModeUI?.();
        JukeboxManager.syncPresetsActiveUI();
        JukeboxManager.playNextOrPrev(direction || 1);
        return;
      }
      if (STATE.mode !== 'live') {
        STATE.mode = 'live';
        JukeboxManager._syncNavButtons();
        JukeboxManager._syncTunerModeUI?.();
        JukeboxManager.syncPresetsActiveUI();
      }
      const nextIdx = JukeboxManager.pickNextLiveIdx(direction);
      const tr = JukeboxManager.streamTracks[nextIdx];
      if (!tr) return;
      if (JukeboxManager.streamTracks.length === 1 && STATE.hasLoadedSrc && STATE.loadedUrl === tr.url && !JukeboxManager.dom.player?.error) {
        try { JukeboxManager.dom.player.currentTime = 0; } catch (e) {}
        JukeboxManager._resumeCurrentAudio();
        return;
      }
   STATE.liveIndex = nextIdx;
      STATE.triedUrls = [];
      JukeboxManager._startAudioUrl(tr.url, tr.title);
    },
  switchToLive: (autoPlay = true) => {
      JukeboxManager._savePodcastPos();
      if (!JukeboxManager.streamTracks.length) {
        if (JukeboxManager.tracks.length) {
          STATE.mode = 'podcast';
          JukeboxManager._syncNavButtons();
          JukeboxManager._syncTunerModeUI?.();
          JukeboxManager.syncPresetsActiveUI();
          if (autoPlay) JukeboxManager.playTrackByIndex(Math.max(0, STATE.activeIndex), true);
        }
        return;
      }
      STATE.mode = 'live';
      JukeboxManager._syncNavButtons();
      JukeboxManager._syncTunerModeUI?.();
      JukeboxManager.syncPresetsActiveUI();
      if (autoPlay) {
        JukeboxManager.playLiveStep(0);
      } else {
        STATE.currentTrackName = STATE.stationTitle;
        if (JukeboxManager.dom.textTarget) JukeboxManager.dom.textTarget.textContent = STATE.stationTitle;
        JukeboxManager.syncDrawerActiveUI();
      }
    },

 togglePlayPause: () => {
      const els = JukeboxManager.dom;
      if (!els.player) return;
      if (!JukeboxManager.tracks.length && !JukeboxManager.streamTracks.length) {
        JukeboxManager.applyTracks(FALLBACK_TRACKS);
      }
      if (STATE.isConnecting || !els.player.paused) {
        if (navigator.vibrate) navigator.vibrate(12);
        JukeboxManager._pauseAudioNow();
        return;
      }
      if (STATE.mode === 'ext' && JukeboxManager.presets.length > 0) {
        const idx = (STATE.extIndex >= 0 && STATE.extIndex < JukeboxManager.presets.length) ? STATE.extIndex : 0;
        const pr = JukeboxManager.presets[idx];
        const pausedSec = STATE.pausedAtTs > 0 ? (Date.now() - STATE.pausedAtTs) / 1000 : 999;
        STATE.pausedAtTs = 0;
        if (pr && STATE.hasLoadedSrc && STATE.loadedUrl === pr.url && !els.player.error && !els.player.ended && pausedSec < 12) {
          JukeboxManager._resumeCurrentAudio();
        } else {
          JukeboxManager.playExtByIndex(idx, false);
        }
        return;
      }
      if (STATE.mode === 'live' && !JukeboxManager.streamTracks.length && STATE.tracksPromise) {
        JukeboxManager.setConnectingUI?.(true);
        const waitTok = ++STATE.playToken;
        STATE.tracksPromise.finally(() => {
          if (waitTok !== STATE.playToken) return;
          if (JukeboxManager.streamTracks.length > 0) JukeboxManager.playLiveStep(0);
          else JukeboxManager.playTrackByIndex(0, true);
        });
        return;
      }
      if (STATE.mode === 'live' && JukeboxManager.streamTracks.length > 0) {
        if (!STATE.hasLoadedSrc || els.player.error || els.player.ended) {
          JukeboxManager.playLiveStep(0);
          return;
        }
        const pausedSec = STATE.pausedAtTs > 0 ? (Date.now() - STATE.pausedAtTs) / 1000 : 0;
        STATE.pausedAtTs = 0;
        if (pausedSec >= 20) {
          const dur = els.player.duration;
          if (pausedSec < 180 && isFinite(dur) && dur > 0 && (els.player.currentTime + pausedSec) < (dur - 12)) {
            try { els.player.currentTime += pausedSec; } catch (e) {}
            JukeboxManager._resumeCurrentAudio();
          } else {
            JukeboxManager.playLiveStep(1);
          }
          return;
        }
        JukeboxManager._resumeCurrentAudio();
        return;
      }
      JukeboxManager.playTrackByIndex(Math.max(0, STATE.activeIndex), false);
    },

    playNextOrPrev: (direction) => {
      if (STATE.mode === 'ext' && JukeboxManager.presets.length > 0) {
        const len = JukeboxManager.presets.length;
        const base = STATE.extIndex >= 0 ? STATE.extIndex : 0;
        JukeboxManager.playExtByIndex((base + (direction >= 0 ? 1 : -1) + len) % len);
        return;
      }
      if (STATE.mode === 'live' && JukeboxManager.streamTracks.length > 0) {
        JukeboxManager.playLiveStep(direction >= 0 ? 1 : -1);
        return;
      }
      if (!JukeboxManager.tracks.length) JukeboxManager.applyTracks(FALLBACK_TRACKS);
      const len = JukeboxManager.tracks.length;
      if (!len) return;
      const nextIdx = (STATE.activeIndex + direction + len) % len;
      if (len === 1 && STATE.hasLoadedSrc && !JukeboxManager.dom.player?.ended) {
        JukeboxManager.dom.player.currentTime = 0;
        if (JukeboxManager.dom.player.paused) JukeboxManager.playTrackByIndex(0);
        return;
      }
      JukeboxManager.playTrackByIndex(nextIdx, true);
    },

   setDrawerOpen: (open) => {
      const els = JukeboxManager.dom;
      if (!els.wrapper || !els.moreBtn) return;
      if (open) JukeboxManager.ensureDrawerRendered();
      els.wrapper.classList.toggle('open', open);
      els.moreBtn.classList.toggle('is-open', open);
      els.moreBtn.setAttribute('aria-expanded', String(open));
      JukeboxManager._bindDrawerOutside?.(open);
      if (open && els.listEl) {
        const activeRow = STATE.mode === 'live'
          ? JukeboxManager.liveDrawerBtn
          : (STATE.mode === 'podcast' ? JukeboxManager.drawerBtns[STATE.activeIndex] : null);
        if (activeRow) {
          window.requestAnimationFrame(() => {
            const top = activeRow.offsetTop - els.listEl.offsetTop;
            const bot = top + activeRow.offsetHeight;
            if (top < els.listEl.scrollTop) els.listEl.scrollTop = Math.max(0, top - 6);
            else if (bot > els.listEl.scrollTop + els.listEl.clientHeight) {
              els.listEl.scrollTop = bot - els.listEl.clientHeight + 6;
            }
          });
        }
      }
    },

    ensureDrawerRendered: () => {
      if (JukeboxManager.drawerRendered) return;
      const listEl = JukeboxManager.dom.listEl;
      if (!listEl || (!JukeboxManager.tracks.length && !JukeboxManager.streamTracks.length)) return;
      JukeboxManager.drawerRendered = true;
      JukeboxManager.drawerBtns = [];
      JukeboxManager.liveDrawerBtn = null;
      STATE.prevDrawerIdx = -1;

      const frag = document.createDocumentFragment();
      if (JukeboxManager.streamTracks.length > 0) {
        const lBtn = document.createElement('button');
        lBtn.type = 'button';
        lBtn.className = 'extra-track-btn';
        lBtn.dataset.live = '1';

        const lNum = document.createElement('span');
        lNum.className = 'etb-num';
        lNum.textContent = 'FM';

        const lTtl = document.createElement('span');
        lTtl.className = 'etb-ttl';
        lTtl.textContent = `${STATE.stationTitle} (${STATE.stationFreq} · Ζωντανή Ροή)`;

        lBtn.append(lNum, lTtl);
        JukeboxManager.liveDrawerBtn = lBtn;
        frag.appendChild(lBtn);
      }

      for (let i = 0; i < JukeboxManager.tracks.length; i++) {
        const tr = JukeboxManager.tracks[i];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'extra-track-btn';
        btn.dataset.idx = String(i);

        const num = document.createElement('span');
        num.className = 'etb-num';
        num.textContent = String(i + 1);

        const ttl = document.createElement('span');
        ttl.className = 'etb-ttl';
        ttl.textContent = tr.title;

        btn.append(num, ttl);
        JukeboxManager.drawerBtns.push(btn);
        frag.appendChild(btn);
      }
      listEl.replaceChildren(frag);
      JukeboxManager.syncDrawerActiveUI();
    },

  syncDrawerActiveUI: () => {
      JukeboxManager.syncPresetsActiveUI();
      if (!JukeboxManager.drawerRendered) return;
      const liveBtn = JukeboxManager.liveDrawerBtn;
      if (liveBtn) {
        const onLive = (STATE.mode === 'live');
        liveBtn.classList.toggle('track-active', onLive);
        if (liveBtn.firstElementChild) {
          liveBtn.firstElementChild.textContent = onLive
            ? (STATE.isConnecting ? '⏳' : (STATE.isPlaying ? '⏸' : '▶'))
            : 'FM';
        }
      }

      const prevIdx = STATE.prevDrawerIdx;
      if (prevIdx >= 0 && JukeboxManager.drawerBtns[prevIdx] && (STATE.mode !== 'podcast' || prevIdx !== STATE.activeIndex)) {
        const oldBtn = JukeboxManager.drawerBtns[prevIdx];
        oldBtn.classList.remove('track-active');
        if (oldBtn.firstElementChild) oldBtn.firstElementChild.textContent = String(prevIdx + 1);
        STATE.prevDrawerIdx = -1;
      }

      if (STATE.mode === 'podcast') {
        const curIdx = STATE.activeIndex;
        const curBtn = JukeboxManager.drawerBtns[curIdx];
        if (curBtn) {
          curBtn.classList.add('track-active');
          if (curBtn.firstElementChild) {
            curBtn.firstElementChild.textContent = STATE.isConnecting ? '⏳' : (STATE.isPlaying ? '⏸' : '▶');
          }
          STATE.prevDrawerIdx = curIdx;
        }
      }
    },

  applyRadioData: (payload) => {
      const rawTracks = Array.isArray(payload) ? payload : payload?.tracks;
      const rawStream = (!Array.isArray(payload) && Array.isArray(payload?.stream)) ? payload.stream : [];
      const hasPresetsKey = Boolean(payload && !Array.isArray(payload) && Array.isArray(payload.presets));
      const rawPresets = hasPresetsKey ? payload.presets : DEFAULT_PRESETS;
      const st = (!Array.isArray(payload) && payload?.station && typeof payload.station === 'object') ? payload.station : null;
      const isSeed = Boolean(payload && !Array.isArray(payload) && payload._seedOnly);

      const nextStLabel = (st && st.label) ? String(st.label).trim() : STATE.stationLabel;
      const nextStTitle = (st && st.title) ? String(st.title).trim() : STATE.stationTitle;
      const nextStFreq = (st && st.freq) ? String(st.freq).trim() : STATE.stationFreq;
      const nextStTag = (st && st.tag) ? String(st.tag).trim() : STATE.stationTag;
      const nextStNeedle = (st && typeof st.needle === 'number' && st.needle >= 0.05 && st.needle <= 0.95) ? st.needle : STATE.stationNeedle;

      const validPresets = [];
      const seenPresetUrls = new Set();
      for (let i = 0; i < rawPresets.length; i++) {
        const p = rawPresets[i];
        if (!p || p.active === false) continue;
        const url = normalizeTrackUrl(p.url);
        const label = String(p.label || p.title || p.name || '').replace(/\s+/g, ' ').trim();
        if (!url || !label || seenPresetUrls.has(url)) continue;
        seenPresetUrls.add(url);
        validPresets.push({
          id: String(p.id || `st_${i}`),
          label,
          title: String(p.title || label).replace(/\s+/g, ' ').trim(),
          freq: String(p.freq || 'WEB FM').trim(),
          tag: String(p.tag || 'ΖΩΝΤΑΝΗ ΡΟΗ').trim(),
          needle: (typeof p.needle === 'number' && p.needle >= 0.04 && p.needle <= 0.96) ? p.needle : Math.min(0.9, 0.2 + i * 0.22),
          url
        });
      }

      const parseList = (arr, withMeta) => {
        const seen = new Set();
        const out = [];
        if (!Array.isArray(arr)) return out;
        for (let i = 0; i < arr.length; i++) {
          const it = arr[i];
          if (!it || it.active === false) continue;
          const title = String(it.title || it.name || '').replace(/\s+/g, ' ').trim();
          const url = normalizeTrackUrl(it.url);
          if (!title || !url || seen.has(url)) continue;
          seen.add(url);
          out.push(withMeta
            ? {
                title,
                url,
                zone: String(it.zone || 'any').toLowerCase(),
                season: String(it.season || 'any').toLowerCase(),
                weight: (typeof it.weight === 'number' && it.weight > 0) ? it.weight : 1
              }
            : { title, url }
          );
        }
        return out;
      };

      const validStream = parseList(rawStream, true);
      const validTracks = parseList(rawTracks, false);
      const finalTracks = validTracks.length ? validTracks : FALLBACK_TRACKS.slice();

      const prevSig = `${STATE.isSeedData ? 1 : 0}\t${STATE.stationLabel}\t${STATE.stationTitle}\t${STATE.stationFreq}\t${STATE.stationTag}\t${STATE.stationNeedle}::${JukeboxManager.presets.map(p => `${p.label}\t${p.title}\t${p.freq}\t${p.tag}\t${p.url}\t${p.needle}`).join('|')}::${JukeboxManager.streamTracks.map(t => `${t.title}\t${t.url}\t${t.zone}\t${t.season}\t${t.weight}`).join('|')}::${JukeboxManager.tracks.map(t => `${t.title}\t${t.url}`).join('|')}`;
      const nextSig = `${isSeed ? 1 : 0}\t${nextStLabel}\t${nextStTitle}\t${nextStFreq}\t${nextStTag}\t${nextStNeedle}::${validPresets.map(p => `${p.label}\t${p.title}\t${p.freq}\t${p.tag}\t${p.url}\t${p.needle}`).join('|')}::${validStream.map(t => `${t.title}\t${t.url}\t${t.zone}\t${t.season}\t${t.weight}`).join('|')}::${finalTracks.map(t => `${t.title}\t${t.url}`).join('|')}`;
      if (JukeboxManager.tracks.length > 0 && prevSig === nextSig) return;

      STATE.isSeedData = isSeed;
      STATE.stationLabel = nextStLabel;
      STATE.stationTitle = nextStTitle;
      STATE.stationFreq = nextStFreq;
      STATE.stationTag = nextStTag;
      STATE.stationNeedle = nextStNeedle;

      const els = JukeboxManager.dom;
      const busyNow = Boolean(STATE.hasLoadedSrc && (STATE.isPlaying || STATE.isConnecting || (els.player && !els.player.paused)));
      const prevExtUrl = (STATE.mode === 'ext' && JukeboxManager.presets[STATE.extIndex]) ? JukeboxManager.presets[STATE.extIndex].url : STATE.loadedUrl;

      JukeboxManager.presets = validPresets;
      JukeboxManager.streamTracks = validStream;
      JukeboxManager.tracks = finalTracks;
      JukeboxManager.drawerRendered = false;
      JukeboxManager.drawerBtns = [];
      JukeboxManager.liveDrawerBtn = null;
      STATE.prevDrawerIdx = -1;
      STATE.liveDeck = [];
      STATE.liveHistory = [];

      if (STATE.mode === 'ext' && validPresets.length > 0) {
        const pIdx = prevExtUrl ? validPresets.findIndex(p => p.url === prevExtUrl) : -1;
        STATE.extIndex = pIdx >= 0 ? pIdx : Math.min(Math.max(0, STATE.extIndex), validPresets.length - 1);
      } else if (busyNow && STATE.loadedUrl) {
        if (STATE.mode === 'live') {
          STATE.liveIndex = validStream.findIndex(t => t.url === STATE.loadedUrl);
        } else {
          const foundIdx = finalTracks.findIndex(t => t.url === STATE.loadedUrl);
          STATE.activeIndex = Math.max(0, foundIdx);
          if (foundIdx >= 0) {
            STATE.currentTrackName = finalTracks[foundIdx].title;
            if (els.textTarget && !STATE.isConnecting) els.textTarget.textContent = STATE.currentTrackName;
            if (els.pillTitle) els.pillTitle.textContent = STATE.currentTrackName;
          }
        }
      } else {
        STATE.hasLoadedSrc = false;
        STATE.loadedUrl = '';
        STATE.activeIndex = 0;
        STATE.liveIndex = -1;
        STATE.extIndex = -1;
        const keepSchoolLive = Boolean(validStream.length > 0 || isSeed);
        STATE.mode = keepSchoolLive ? 'live' : 'podcast';
        STATE.currentTrackName = keepSchoolLive ? STATE.stationTitle : finalTracks[0].title;
        if (els.textTarget) els.textTarget.textContent = STATE.currentTrackName;
      }

      if (els.countBadge) els.countBadge.textContent = String(finalTracks.length);
      JukeboxManager.renderPresetsUI();
      JukeboxManager._syncNavButtons();
      JukeboxManager._syncTunerModeUI?.();

      if (els.wrapper?.classList.contains('open')) {
        JukeboxManager.ensureDrawerRendered();
      }
    },

    applyTracks: (rawList) => JukeboxManager.applyRadioData({ tracks: rawList }),

    loadTracks: async (legacyTracks = []) => {
      const seedTracks = legacyTracks.length ? legacyTracks : FALLBACK_TRACKS;
      try {
        sessionStorage.removeItem('dimper_radio_tracks_v1');
        sessionStorage.removeItem('dimper_radio_tracks_v2');
        sessionStorage.removeItem('dimper_radio_tracks_v3');
        sessionStorage.removeItem('dimper_radio_tracks_v4');
      } catch (e) {}
      const isReload = performance.getEntriesByType?.('navigation')?.[0]?.type === 'reload';
      let warmApplied = false;
      if (isReload) {
        try {
          sessionStorage.removeItem(RADIO_TRACKS_SS_KEY);
          localStorage.removeItem(RADIO_TRACKS_LS_KEY);
        } catch (e) {}
      } else {
        try {
          const rawCache = sessionStorage.getItem(RADIO_TRACKS_SS_KEY) || localStorage.getItem(RADIO_TRACKS_LS_KEY);
          const cached = rawCache ? JSON.parse(rawCache) : null;
          if (cached && cached.payload) {
            JukeboxManager.applyRadioData(cached.payload);
            warmApplied = true;
            if (Date.now() - (cached.ts || 0) < 600000) return;
          }
        } catch (e) {}
      }

      if (!warmApplied) {
        JukeboxManager.applyRadioData({ tracks: seedTracks, _seedOnly: true });
      }

      const fetchJson = (u) => window._bgFetch(u, {}, 4500).then(r => {
        if (!r.ok) throw new Error('HTTP');
        return r.json();
      });

      const netTask = (async () => {
        try {
          const data = await fetchJson(RADIO_JSON_CDN1).catch(() => fetchJson(RADIO_JSON_CDN2));
          const normalizedPayload = Array.isArray(data) ? { tracks: data } : data;
          if (!normalizedPayload || typeof normalizedPayload !== 'object') throw new Error('EMPTY');
          JukeboxManager.applyRadioData(normalizedPayload);
          const serialized = JSON.stringify({ ts: Date.now(), payload: normalizedPayload });
          try { sessionStorage.setItem(RADIO_TRACKS_SS_KEY, serialized); } catch (e) {}
          try { localStorage.setItem(RADIO_TRACKS_LS_KEY, serialized); } catch (e) {}
        } catch (err) {
          if (!warmApplied) JukeboxManager.applyRadioData({ tracks: seedTracks });
        } finally {
          if (STATE.tracksPromise === netTask) STATE.tracksPromise = null;
        }
      })();
      STATE.tracksPromise = netTask;
      return netTask;
    },

    init: () => {
      const container = document.querySelector('.jukebox-container');
      const player = document.getElementById('main-juke-player');
      if (!container || !player) return;

      // Συμβατότητα αν υπάρχει παλιό HTML πριν την αντικατάσταση του #HTML38
      const legacyTracks = [];
      container.querySelectorAll('.playlist-btn[data-url], .extra-track-btn[data-url]').forEach(b => {
        const u = normalizeTrackUrl(b.dataset.url);
        const t = (b.dataset.name || b.textContent || '').trim();
        if (u && t) legacyTracks.push({ title: t, url: u });
      });
      container.querySelector('.juke-playlist')?.remove();
   const oldLoop = document.getElementById('loop-btn');
      if (oldLoop && !oldLoop.closest('.juke-custom-bar, .juke-radio-body')) {
        const oldWrap = oldLoop.parentElement;
        oldLoop.remove();
        if (oldWrap && oldWrap !== container && !oldWrap.children.length) oldWrap.remove();
      }

    player.removeAttribute('controls');
      player.removeAttribute('crossorigin');
      player.removeAttribute('src');
      player.hidden = true;
      document.getElementById('juke-audio-source')?.remove();

    let radioBody = container.querySelector('.juke-radio-body');
      if (!radioBody) {
        container.querySelector('.juke-hint')?.remove();
        container.querySelector('.juke-custom-bar')?.remove();
        container.querySelector('.juke-station-nav')?.remove();
        const oldDisp = document.getElementById('juke-track-display');
        radioBody = document.createElement('div');
        radioBody.className = 'juke-radio-body';
        radioBody.innerHTML =
          '<div class="juke-left-grille">' +
            '<div class="juke-speaker-dots" aria-hidden="true"></div>' +
            '<button type="button" class="jcb-mute" aria-label="Σίγαση" title="Ήχος / Σίγαση">' +
              '<span class="jcb-knob-dial" aria-hidden="true"><span class="jcb-knob-mark"></span></span>' +
              '<span class="jcb-knob-lbl" aria-hidden="true">VOL</span>' +
            '</button>' +
          '</div>' +
          '<div class="juke-tuner-screen">' +
            '<div class="jcb-mid">' +
              '<div class="juke-fm-nums" aria-hidden="true"><span>88</span><span>92</span><span>96</span><span>100</span><span>104</span><span>108<em>FM</em></span></div>' +
              '<div class="juke-fm-ticks" aria-hidden="true"></div>' +
              '<div class="jcb-rail" role="slider" aria-label="Πρόοδος κομματιού" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">' +
                '<span class="jcb-rail-clip" aria-hidden="true"><span class="jcb-fill"></span></span>' +
                '<span class="jcb-needle-carrier" aria-hidden="true"><span class="jcb-needle"></span></span>' +
              '</div>' +
            '</div>' +
            '<div class="jcb-times"><span class="jcb-cur">0:00</span><span class="jcb-sep" aria-hidden="true">/</span><span class="jcb-dur">--:--</span></div>' +
          '</div>' +
          '<div class="juke-right-deck">' +
            '<button type="button" class="jcb-play" aria-label="Αναπαραγωγή" title="Αναπαραγωγή">' +
              '<svg class="jcb-ic-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6L19.2 12z" fill="currentColor"/></svg>' +
              '<svg class="jcb-ic-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.5h3.6v13H7zm6.4 0H17v13h-3.6z" fill="currentColor"/></svg>' +
              '<span class="jcb-ic-wait" aria-hidden="true"></span>' +
            '</button>' +
            '<div class="juke-mini-transport">' +
              '<button type="button" id="juke-prev-btn" class="juke-step-btn" aria-label="Προηγούμενη εκπομπή" title="Προηγούμενο"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6v12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M18 6l-8.5 6 8.5 6V6z" fill="currentColor"/></svg></button>' +
              '<button type="button" id="juke-next-btn" class="juke-step-btn" aria-label="Επόμενη εκπομπή" title="Επόμενο"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6v12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M6 6l8.5 6-8.5 6V6z" fill="currentColor"/></svg></button>' +
              `<button type="button" id="loop-btn" class="jcb-loop is-loop-all" aria-label="Επανάληψη: Όλη η λίστα" title="Επανάληψη: Όλη η λίστα">${LOOP_SVG_HTML}</button>` +
            '</div>' +
            '<button type="button" id="toggle-more-btn" class="juke-drawer-btn" aria-expanded="false">' +
              '<span class="jdb-ic" aria-hidden="true">🎵</span><span class="jdb-txt">Εκπομπές</span><span class="jdb-cnt" id="juke-tracks-cnt">4</span><span class="jdb-arr" aria-hidden="true">▾</span>' +
            '</button>' +
          '</div>';
        const screenEl = radioBody.querySelector('.juke-tuner-screen');
        if (oldDisp && screenEl) screenEl.insertBefore(oldDisp, screenEl.firstChild);
        player.after(radioBody);
      }

     let presetsBar = document.getElementById('juke-presets') || container.querySelector('.juke-presets');
      if (!presetsBar) {
        presetsBar = document.createElement('div');
        presetsBar.id = 'juke-presets';
        presetsBar.className = 'juke-presets';
        presetsBar.setAttribute('role', 'group');
        presetsBar.setAttribute('aria-label', 'Μνήμες Σταθμών FM');
        container.insertBefore(presetsBar, player);
      }

      let wrapper = document.getElementById('extra-tracks-wrapper');
      if (!wrapper) {
        wrapper = document.createElement('div');
        wrapper.id = 'extra-tracks-wrapper';
        wrapper.className = 'extra-tracks-wrapper';
        wrapper.innerHTML = '<div id="extra-tracks-list" class="extra-tracks-list"></div>';
        radioBody.after(wrapper);
      }
      let listEl = wrapper.querySelector('.extra-tracks-list');
      if (listEl) listEl.textContent = '';

      JukeboxManager.dom = {
        container,
        player,
        presetsBar,
        display: document.getElementById('juke-track-display'),
        textTarget: document.getElementById('juke-text-target'),
        visualizer: document.getElementById('juke-visualizer'),
        wrapper,
        listEl,
        loopBtn: document.getElementById('loop-btn'),
        prevBtn: document.getElementById('juke-prev-btn'),
        moreBtn: document.getElementById('toggle-more-btn'),
        nextBtn: document.getElementById('juke-next-btn'),
        countBadge: document.getElementById('juke-tracks-cnt'),
        pill: null,
        pillTitle: null
      };

      const els = JukeboxManager.dom;
      const uiPlayBtn = container.querySelector('.jcb-play');
      const uiMid = container.querySelector('.jcb-mid');
      const uiFill = container.querySelector('.jcb-fill');
      const uiNeedle = container.querySelector('.jcb-needle-carrier');
    const uiCur = container.querySelector('.jcb-cur');
      const uiSep = container.querySelector('.jcb-sep');
      const uiDur = container.querySelector('.jcb-dur');
      const uiMuteBtn = container.querySelector('.jcb-mute');
      const uiKnobLbl = uiMuteBtn?.querySelector('.jcb-knob-lbl');
      const rail = container.querySelector('.jcb-rail');
      if (rail && !rail.hasAttribute('aria-valuemin')) {
        rail.setAttribute('aria-valuemin', '0');
        rail.setAttribute('aria-valuemax', '100');
        rail.setAttribute('aria-valuenow', '0');
      }

      const fmtSec = (s) => {
        if (!isFinite(s) || s < 0) return '--:--';
        const m = Math.floor(s / 60);
        const sec = Math.floor(s % 60);
        return `${m}:${sec < 10 ? '0' : ''}${sec}`;
      };

     let lastPermille = -1;
      const setNeedleAndFill = (r, force = false) => {
        const clamped = Math.min(1, Math.max(0, r));
        const pm = Math.round(clamped * 500);
        if (!force && pm === lastPermille) return;
        lastPermille = pm;
        if (uiFill) uiFill.style.transform = `scaleX(${clamped.toFixed(4)})`;
        if (uiNeedle) uiNeedle.style.transform = `translate3d(${(clamped * 100).toFixed(2)}%, 0, 0)`;
      };

      let lastSecPainted = -1;
      let timeUpdateBound = false;
      const isDialMode = () => STATE.mode === 'live' || STATE.mode === 'ext';
      const onTimeUpdate = () => {
        if (!STATE.isScrubbing) syncProgressNow(false);
      };
      const syncTimeupdateBinding = () => {
        const shouldBind = (STATE.mode === 'podcast' && STATE.isPlaying && STATE.inView && !document.hidden);
        if (shouldBind === timeUpdateBound) return;
        timeUpdateBound = shouldBind;
        if (shouldBind) els.player.addEventListener('timeupdate', onTimeUpdate);
        else els.player.removeEventListener('timeupdate', onTimeUpdate);
      };
      JukeboxManager._syncTimeupdate = syncTimeupdateBinding;

      const syncTunerModeUI = () => {
        const extObj = (STATE.mode === 'ext' && JukeboxManager.presets[STATE.extIndex]) ? JukeboxManager.presets[STATE.extIndex] : null;
        const isLive = Boolean(extObj || STATE.mode === 'live');
        container.classList.toggle('is-tuner-dial', isLive);
        els.player.loop = (!isLive && STATE.loopModeIndex === 2);
        if (els.loopBtn) els.loopBtn.disabled = isLive;
        syncTimeupdateBinding();
        if (isLive) {
          lastPermille = -1;
          const ndl = extObj ? extObj.needle : STATE.stationNeedle;
          const frq = extObj ? extObj.freq : STATE.stationFreq;
          const tg = extObj ? extObj.tag : STATE.stationTag;
          if (uiFill) uiFill.style.transform = 'scaleX(0)';
          if (uiNeedle) uiNeedle.style.transform = `translate3d(${(ndl * 100).toFixed(1)}%, 0, 0)`;
          if (uiCur) uiCur.textContent = frq;
          if (uiSep) uiSep.textContent = '·';
          if (uiDur) uiDur.textContent = tg;
          if (rail) rail.setAttribute('aria-valuenow', String(Math.round(ndl * 100)));
        } else {
          if (uiSep) uiSep.textContent = '/';
          lastSecPainted = -1;
          const dur = els.player.duration;
          if (uiDur) uiDur.textContent = (STATE.hasLoadedSrc && isFinite(dur) && dur > 0) ? fmtSec(dur) : '--:--';
          const cur = els.player.currentTime || 0;
          if (uiCur) uiCur.textContent = STATE.hasLoadedSrc ? fmtSec(cur) : '0:00';
          const ratio = (STATE.hasLoadedSrc && isFinite(dur) && dur > 0) ? (cur / dur) : 0;
          setNeedleAndFill(ratio, true);
        }
      };
      JukeboxManager._syncTunerModeUI = syncTunerModeUI;

      const syncProgressNow = (forcePaint = false) => {
        if (isDialMode()) {
          if (forcePaint) syncTunerModeUI();
          return;
        }
        if (STATE.isScrubbing) return;
        const cur = els.player.currentTime || 0;
        const dur = els.player.duration;
        const whole = Math.floor(cur);
        if (forcePaint || whole !== lastSecPainted) {
          lastSecPainted = whole;
          if (uiCur) uiCur.textContent = fmtSec(cur);
          if (rail && isFinite(dur) && dur > 0) {
            rail.setAttribute('aria-valuenow', String(Math.round((cur / dur) * 100)));
          }
        }
        const ratio = (isFinite(dur) && dur > 0) ? (cur / dur) : 0;
        setNeedleAndFill(ratio);
        if (forcePaint && uiDur && isFinite(dur) && dur > 0) {
          uiDur.textContent = fmtSec(dur);
        }
      };
      JukeboxManager._syncProgressNow = () => syncProgressNow(true);

      uiPlayBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!JukeboxManager.tracks.length && !JukeboxManager.streamTracks.length) {
          JukeboxManager.applyTracks(legacyTracks.length ? legacyTracks : FALLBACK_TRACKS);
        }
        JukeboxManager.togglePlayPause();
      });

    const syncMuteIcon = () => {
        if (!uiMuteBtn) return;
        const vol = STATE.isFading ? STATE.targetVolume : (STATE.volumeWritable ? els.player.volume : 1);
        const muted = Boolean(els.player.muted || vol <= 0.01);
        uiMuteBtn.classList.toggle('is-muted', muted);
        uiMuteBtn.setAttribute('aria-label', muted ? 'Ενεργοποίηση ήχου' : 'Σίγαση');
        uiMuteBtn.style.setProperty('--knob-deg', `${muted ? -125 : Math.round(-100 + vol * 145)}deg`);
        if (uiKnobLbl) uiKnobLbl.textContent = muted ? 'MUTE' : 'VOL';
        else uiMuteBtn.textContent = muted ? '🔇' : '🔊';
      };
      syncMuteIcon();
      uiMuteBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (navigator.vibrate) navigator.vibrate(8);
        els.player.muted = !els.player.muted;
        syncMuteIcon();
      });
      uiMuteBtn?.addEventListener('wheel', (e) => {
        if (!STATE.volumeWritable) return;
        e.preventDefault();
        const step = e.deltaY < 0 ? 0.08 : -0.08;
        const baseVol = els.player.muted ? 0 : els.player.volume;
        const nextVol = Math.max(0, Math.min(1, Math.round((baseVol + step) * 100) / 100));
        clearInterval(STATE.fadeInterval);
        STATE.isFading = false;
        if (nextVol > 0) STATE.targetVolume = nextVol;
        els.player.muted = (nextVol === 0);
        try { els.player.volume = nextVol > 0 ? nextVol : STATE.targetVolume; } catch (err) {}
        syncMuteIcon();
      }, { passive: false });

      const seekTarget = uiMid || rail;
      if (seekTarget && rail) {
        let scrubRaf = 0;
        let lastRatio = 0;
        const calcRatio = (clientX) => {
          const r = rail.getBoundingClientRect();
          return Math.max(0, Math.min(1, (clientX - r.left) / (r.width || 1)));
        };
        const previewScrub = (ratio) => {
          const dur = els.player.duration;
          if (!isFinite(dur) || dur <= 0) return;
          setNeedleAndFill(ratio);
          if (uiCur) uiCur.textContent = fmtSec(ratio * dur);
        };

  seekTarget.addEventListener('pointerdown', (e) => {
          if (isDialMode() || (e.pointerType === 'mouse' && e.button !== 0)) return;
          const dur = els.player.duration;
          if (!isFinite(dur) || dur <= 0) return;
          e.stopPropagation();
          STATE.isScrubbing = true;
          lastRatio = calcRatio(e.clientX);
          previewScrub(lastRatio);
          try { seekTarget.setPointerCapture(e.pointerId); } catch (err) {}

          const onMove = (ev) => {
            if (!STATE.isScrubbing) return;
            lastRatio = calcRatio(ev.clientX);
            if (!scrubRaf) {
              scrubRaf = window.requestAnimationFrame(() => {
                scrubRaf = 0;
                if (STATE.isScrubbing) previewScrub(lastRatio);
              });
            }
          };
         const onEnd = (ev) => {
            seekTarget.removeEventListener('pointermove', onMove);
            seekTarget.removeEventListener('pointerup', onEnd);
            seekTarget.removeEventListener('pointercancel', onEnd);
            if (scrubRaf) { cancelAnimationFrame(scrubRaf); scrubRaf = 0; }
            if (!STATE.isScrubbing) return;
            STATE.isScrubbing = false;
            if (ev.type !== 'pointerup') {
              syncProgressNow(true);
              return;
            }
            lastRatio = calcRatio(ev.clientX);
            const finalDur = els.player.duration;
            if (isFinite(finalDur) && finalDur > 0) {
              els.player.currentTime = lastRatio * finalDur;
              syncProgressNow(true);
            }
          };
          seekTarget.addEventListener('pointermove', onMove, { passive: true });
          seekTarget.addEventListener('pointerup', onEnd, { passive: true });
          seekTarget.addEventListener('pointercancel', onEnd, { passive: true });
        });

    rail.addEventListener('keydown', (e) => {
          if (isDialMode()) return;
          const dur = els.player.duration;
          if (!isFinite(dur) || dur <= 0) return;
          let nextTime = null;
          if (e.key === 'ArrowRight') nextTime = Math.min(dur, (els.player.currentTime || 0) + 5);
          else if (e.key === 'ArrowLeft') nextTime = Math.max(0, (els.player.currentTime || 0) - 5);
          else if (e.key === 'Home') nextTime = 0;
          else if (e.key === 'End') nextTime = dur;
          if (nextTime !== null) {
            e.preventDefault();
            e.stopPropagation();
            els.player.currentTime = nextTime;
            syncProgressNow(true);
          }
        });
      }

    els.player.addEventListener('loadedmetadata', () => {
        if (isDialMode()) return;
        const dur = els.player.duration;
        if (STATE.pendingSeekTime > 0 && isFinite(dur) && STATE.pendingSeekTime < dur - 5) {
          try { els.player.currentTime = STATE.pendingSeekTime; } catch (e) {}
          if (STATE.podcastResume && STATE.podcastResume.url === STATE.loadedUrl) {
            STATE.podcastResume = null;
          }
        }
        STATE.pendingSeekTime = 0;
        if (uiDur) uiDur.textContent = fmtSec(dur);
        syncProgressNow(true);
      });
      els.player.addEventListener('durationchange', () => {
        if (isDialMode()) return;
        if (uiDur) uiDur.textContent = fmtSec(els.player.duration);
      });
     els.player.addEventListener('emptied', () => {
        lastSecPainted = -1;
        if (isDialMode()) {
          syncTunerModeUI();
          return;
        }
        if (uiCur) uiCur.textContent = '0:00';
        if (uiDur) uiDur.textContent = '--:--';
        setNeedleAndFill(0, true);
        if (rail) rail.setAttribute('aria-valuenow', '0');
      });

      const hasSvgPlay = Boolean(uiPlayBtn?.querySelector('svg'));
      JukeboxManager._syncCustomBar = (playing, connecting) => {
        if (!uiPlayBtn) return;
        uiPlayBtn.classList.toggle('is-playing', Boolean(playing));
        uiPlayBtn.classList.toggle('is-wait', Boolean(connecting));
        if (!hasSvgPlay) uiPlayBtn.textContent = connecting ? '⏳' : (playing ? '⏸' : '▶');
        const lbl = playing ? 'Παύση' : 'Αναπαραγωγή';
        uiPlayBtn.setAttribute('aria-label', lbl);
        uiPlayBtn.title = lbl;
      };

      if (els.player.volume > 0.05 && els.player.volume <= 1) {
        STATE.targetVolume = els.player.volume;
      } else {
        STATE.targetVolume = 1;
        try { els.player.volume = 1; } catch (e) {}
      }

      els.player.loop = (STATE.loopModeIndex === 2);

      const setConnectingUI = (connecting) => {
        clearTimeout(STATE.connectWatchTimer);
        clearTimeout(STATE.loopToastTimer);
        STATE.isConnecting = connecting;
        STATE.connectTs = connecting ? Date.now() : 0;
  if (connecting) {
          els.visualizer?.classList.remove(CONFIG.visualizerClass);
          const timeoutMs = STATE.mode === 'ext'
            ? 8500
            : ((STATE.mode === 'live' && JukeboxManager.streamTracks.length > 1) ? 8000 : 14000);
          STATE.connectWatchTimer = setTimeout(() => {
            if (!STATE.isConnecting || els.player.readyState >= 3) return;
            if (STATE.mode === 'ext' && navigator.onLine !== false && STATE.extIndex >= 0) {
              if (STATE.errRetries < 1) {
                STATE.errRetries++;
                const retryIdx = STATE.extIndex;
                const retryTok = ++STATE.playToken;
                STATE.isSwitchingTrack = true;
                STATE.hasLoadedSrc = false;
                try { if (!els.player.paused) els.player.pause(); els.player.removeAttribute('src'); els.player.load(); } catch (e) {}
                clearTimeout(STATE.extRetryTimer);
                STATE.extRetryTimer = setTimeout(() => {
                  if (retryTok !== STATE.playToken || STATE.mode !== 'ext') return;
                  JukeboxManager.playExtByIndex(retryIdx, true);
                }, 450);
                return;
              }
              if (JukeboxManager.streamTracks.length > 0) {
                window._showSchoolToast?.('📡 Ο σταθμός δεν αποκρίνεται τώρα — Συντονισμός στο <strong>Ράδιο Περίστασης 98.5</strong>', 'warn', 3800);
                STATE.errRetries = 0;
                JukeboxManager.switchToLive(true);
                return;
              }
            }
            if (STATE.mode === 'live' && JukeboxManager.streamTracks.length > 1 && STATE.errRetries < 2) {
              STATE.errRetries++;
              JukeboxManager.playLiveStep(1);
              return;
            }
            STATE.playToken++;
            STATE.isPlaying = false;
            STATE.isConnecting = false;
            STATE.isSwitchingTrack = false;
            STATE.hasLoadedSrc = false;
            try { els.player.pause(); els.player.removeAttribute('src'); els.player.load(); } catch (e) {}
            els.container?.classList.remove('is-connecting', 'is-on-air');
            els.visualizer?.classList.remove(CONFIG.visualizerClass);
            if (els.textTarget) els.textTarget.textContent = '⚠️ Καθυστέρηση διακομιστή · Πατήστε ▶';
            syncTimeupdateBinding();
            JukeboxManager._syncCustomBar?.(false, false);
            JukeboxManager._refreshPulseUI?.();
            JukeboxManager.syncDrawerActiveUI();
            JukeboxManager.syncFloatingPill();
          }, timeoutMs);
        }
        els.container?.classList.toggle('is-connecting', connecting);
        if (els.textTarget && STATE.currentTrackName) {
          els.textTarget.textContent = connecting
            ? `⏳ Σύνδεση... · ${STATE.currentTrackName}`
            : STATE.currentTrackName;
        }
        JukeboxManager._syncCustomBar?.(STATE.isPlaying, connecting);
        JukeboxManager.syncDrawerActiveUI();
      };
      JukeboxManager.setConnectingUI = setConnectingUI;

const releaseExtStreamNow = () => {
        clearTimeout(STATE.extIdleTimer);
        if (STATE.mode !== 'ext' || !STATE.hasLoadedSrc) return;
        STATE.hasLoadedSrc = false;
        STATE.loadedUrl = '';
        const prevSw = STATE.isSwitchingTrack;
        STATE.isSwitchingTrack = true;
        try { els.player.removeAttribute('src'); els.player.load(); } catch (e) {}
        setTimeout(() => { STATE.isSwitchingTrack = prevSw; }, 0);
      };
      JukeboxManager._releaseExtStreamNow = releaseExtStreamNow;

      const setOnAirUI = (playing) => {
        STATE.isPlaying = playing;
        if (playing) {
          clearTimeout(STATE.extIdleTimer);
          STATE.pillHold = !STATE.inView;
        } else if (STATE.inView) {
          STATE.pillHold = false;
        }
        syncTimeupdateBinding();
        els.visualizer?.classList.toggle(CONFIG.visualizerClass, playing);
        els.container?.classList.toggle('is-on-air', playing);
        JukeboxManager._syncCustomBar?.(playing, STATE.isConnecting);
        JukeboxManager._refreshPulseUI?.();
        JukeboxManager.syncDrawerActiveUI();
        JukeboxManager.syncFloatingPill();
      };

      els.player.addEventListener('play', () => {
        clearTimeout(STATE.extIdleTimer);
        document.querySelectorAll('.yt-lite-box.is-playing iframe, #yt-player, #yt-player-mobile').forEach(pauseYtIframe);
        if (window._stopSchoolTts) window._stopSchoolTts();
        if (els.player.readyState < 3) setConnectingUI(true);
      });

      els.player.addEventListener('ended', () => {
        setConnectingUI(false);
        JukeboxManager.handleTrackEnd();
      });

const getNextFallbackUrl = (u) => {
        const cands = [];
        const cleanGh = u.replace('/school-radio/audio/', '/school-radio/');
        if (cleanGh !== u) cands.push(cleanGh);
        const ghPagesMatch = cleanGh.match(/^https:\/\/([a-z0-9-]+)\.github\.io\/([^/]+)\/(.+)$/i);
        if (ghPagesMatch) {
          const rawExact = `https://raw.githubusercontent.com/${ghPagesMatch[1]}/${ghPagesMatch[2]}/main/${ghPagesMatch[3]}`;
          cands.push(rawExact);
          if (cleanGh.includes('%20%20')) {
            cands.push(cleanGh.replace(/%20%20+/g, '%20'));
            cands.push(rawExact.replace(/%20%20+/g, '%20'));
          }
        } else if (u.includes('%20%20')) {
          cands.push(u.replace(/%20%20+/g, '%20'));
        }
        if (u.includes('cdn.jsdelivr.net/gh/')) {
          cands.push(u.replace('cdn.jsdelivr.net/gh/', 'fastly.jsdelivr.net/gh/'));
        }
        for (let i = 0; i < cands.length; i++) {
          if (cands[i] && !STATE.triedUrls.includes(cands[i])) return cands[i];
        }
        return '';
      };
  const handleMediaLoadFailure = () => {
        if (!STATE.hasLoadedSrc) return;
        const fbUrl = getNextFallbackUrl(STATE.loadedUrl);
        if (fbUrl) {
          JukeboxManager._startAudioUrl(fbUrl, STATE.currentTrackName);
          return;
        }
        if (STATE.mode === 'ext' && navigator.onLine !== false && STATE.extIndex >= 0) {
          if (STATE.errRetries < 1) {
            STATE.errRetries++;
            const retryIdx = STATE.extIndex;
            const retryTok = ++STATE.playToken;
            STATE.isSwitchingTrack = true;
            STATE.hasLoadedSrc = false;
            try { if (!els.player.paused) els.player.pause(); els.player.removeAttribute('src'); els.player.load(); } catch (e) {}
            JukeboxManager.setConnectingUI?.(true);
            clearTimeout(STATE.extRetryTimer);
            STATE.extRetryTimer = setTimeout(() => {
              if (retryTok !== STATE.playToken || STATE.mode !== 'ext') return;
              JukeboxManager.playExtByIndex(retryIdx, true);
            }, 450);
            return;
          }
          if (JukeboxManager.streamTracks.length > 0) {
            window._showSchoolToast?.('📡 Ο σταθμός δεν είναι διαθέσιμος τώρα — Συντονισμός στο <strong>Ράδιο Περίστασης 98.5</strong>', 'warn', 3800);
            STATE.errRetries = 0;
            JukeboxManager.switchToLive(true);
            return;
          }
        }
        if (STATE.mode === 'live' && JukeboxManager.streamTracks.length > 1 && STATE.errRetries < 3) {
          STATE.errRetries++;
          JukeboxManager.playLiveStep(1);
          return;
        }
        STATE.playToken++;
        clearTimeout(STATE.connectWatchTimer);
        clearTimeout(STATE.extRetryTimer);
        clearInterval(STATE.fadeInterval);
        STATE.isConnecting = false;
        STATE.hasLoadedSrc = false;
        STATE.loadedUrl = '';
        els.container?.classList.remove('is-connecting');
        if (els.textTarget) {
          els.textTarget.textContent = navigator.onLine === false
            ? '⚠️ Εκτός σύνδεσης · Πατήστε ▶'
            : '⚠️ Σφάλμα Δικτύου · Πατήστε ▶';
        }
        STATE.isSwitchingTrack = false;
        setOnAirUI(false);
        STATE.isFading = false;
      };
      JukeboxManager._handleMediaLoadFailure = handleMediaLoadFailure;

      els.player.addEventListener('error', () => {
        if (!els.player.error) return;
        handleMediaLoadFailure();
      });

      els.player.addEventListener('playing', () => {
        clearTimeout(STATE.extIdleTimer);
        clearTimeout(STATE.extRetryTimer);
        STATE.errRetries = 0;
        STATE.pausedAtTs = 0;
        STATE.isSwitchingTrack = false;
        setConnectingUI(false);
        const curTitle = STATE.currentTrackName || els.textTarget?.textContent || '';
        if (els.pillTitle && curTitle) els.pillTitle.textContent = curTitle;
        JukeboxManager.setupMediaSession(curTitle);
        setOnAirUI(true);
      });

      els.player.addEventListener('pause', () => {
        if (!STATE.isSwitchingTrack) {
          JukeboxManager._savePodcastPos();
          STATE.playToken++;
          STATE.pausedAtTs = Date.now();
          clearTimeout(STATE.extRetryTimer);
          clearInterval(STATE.fadeInterval);
          STATE.isFading = false;
          setConnectingUI(false);
          setOnAirUI(false);
          clearTimeout(STATE.extIdleTimer);
          if (STATE.mode === 'ext' && STATE.hasLoadedSrc) {
            STATE.extIdleTimer = setTimeout(() => {
              if (STATE.mode === 'ext' && els.player.paused && !STATE.isConnecting && !STATE.isSwitchingTrack) {
                releaseExtStreamNow();
              }
            }, 25000);
          }
        }
      });

      window.addEventListener('pageshow', (ev) => {
        if (ev.persisted && els.player.paused && (STATE.isPlaying || STATE.isConnecting)) {
          JukeboxManager._pauseAudioNow(true);
        }
      });

      window._onPageExit?.((isFinal) => {
        if (isFinal && els.player) {
          clearTimeout(STATE.extIdleTimer);
          clearTimeout(STATE.extRetryTimer);
          try { els.player.pause(); els.player.removeAttribute('src'); els.player.load(); } catch (e) {}
        }
      });

      els.player.addEventListener('waiting', () => {
        els.visualizer?.classList.remove(CONFIG.visualizerClass);
        if (!els.player.paused) setConnectingUI(true);
      });

     let drawerOutsideBound = false;
      const onDrawerOutside = (e) => {
        if (!els.wrapper?.classList.contains('open')) {
          JukeboxManager._bindDrawerOutside?.(false);
          return;
        }
        if (!els.wrapper.contains(e.target) && (!els.moreBtn || !els.moreBtn.contains(e.target))) {
          JukeboxManager.setDrawerOpen(false);
        }
      };
      JukeboxManager._bindDrawerOutside = (bind) => {
        const next = Boolean(bind);
        if (next === drawerOutsideBound) return;
        drawerOutsideBound = next;
        if (next) document.addEventListener('pointerdown', onDrawerOutside, { passive: true });
        else document.removeEventListener('pointerdown', onDrawerOutside);
      };
      els.loopBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        JukeboxManager.toggleLoop();
      });

      els.prevBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (navigator.vibrate) navigator.vibrate(10);
        JukeboxManager.animateTrackSlide(-1);
      });

      els.nextBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (navigator.vibrate) navigator.vibrate(10);
        JukeboxManager.animateTrackSlide(1);
      });

      els.moreBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (navigator.vibrate) navigator.vibrate(8);
        JukeboxManager.setDrawerOpen(!els.wrapper.classList.contains('open'));
      });

      els.container.addEventListener('click', JukeboxManager.handleGlobalClick);

els.player.addEventListener('volumechange', () => {
        if (STATE.isFading) return;
        syncMuteIcon();
        if (els.player.volume > 0.02 && els.player.volume <= 1) {
          STATE.targetVolume = els.player.volume;
        }
      });

      JukeboxManager.loadTracks(legacyTracks);
      JukeboxManager.setupSensors();
      JukeboxManager.setupViewportWatcher();
      JukeboxManager.setupSwipeSupport();
      JukeboxManager.setupPulse();
    },

_pauseAudioNow: (immediateRelease = false) => {
      const els = JukeboxManager.dom;
      JukeboxManager._savePodcastPos();
      STATE.pausedAtTs = Date.now();
      STATE.playToken++;
      STATE.isSwitchingTrack = false;
      clearTimeout(STATE.extRetryTimer);
      clearInterval(STATE.fadeInterval);
      STATE.isFading = false;
      try { els.player.volume = STATE.targetVolume; } catch (e) {}
      JukeboxManager.setConnectingUI?.(false);
      if (!els.player.paused) {
        els.player.pause();
      }
      if (STATE.mode === 'ext') {
        if (immediateRelease) {
          JukeboxManager._releaseExtStreamNow?.();
        } else if (STATE.hasLoadedSrc) {
          clearTimeout(STATE.extIdleTimer);
          STATE.extIdleTimer = setTimeout(() => {
            if (STATE.mode === 'ext' && els.player.paused && !STATE.isConnecting && !STATE.isSwitchingTrack) {
              JukeboxManager._releaseExtStreamNow?.();
            }
          }, 25000);
        }
      }
      if (els.player.paused) {
        STATE.isPlaying = false;
        if (STATE.inView) STATE.pillHold = false;
        JukeboxManager._syncTimeupdate?.();
        els.visualizer?.classList.remove(CONFIG.visualizerClass);
        els.container?.classList.remove('is-on-air');
        JukeboxManager._syncCustomBar?.(false, false);
        JukeboxManager._refreshPulseUI?.();
        JukeboxManager.syncDrawerActiveUI();
        JukeboxManager.syncFloatingPill();
      }
    },

  _resumeCurrentAudio: () => {
      const els = JukeboxManager.dom;
      if (navigator.vibrate) navigator.vibrate(15);
      clearTimeout(STATE.extIdleTimer);
      clearTimeout(STATE.extRetryTimer);
      clearTimeout(STATE.loopToastTimer);
      document.querySelectorAll('.yt-lite-box.is-playing iframe, #yt-player, #yt-player-mobile').forEach(pauseYtIframe);
      if (window._stopSchoolTts) window._stopSchoolTts();

      if (els.player.ended) els.player.currentTime = 0;
      else if (els.player.readyState === 0) els.player.load();
      if (els.player.readyState < 3) JukeboxManager.setConnectingUI?.(true);
      else if (els.textTarget && STATE.currentTrackName) els.textTarget.textContent = STATE.currentTrackName;

      clearInterval(STATE.fadeInterval);
      STATE.playToken++;
      const currentToken = STATE.playToken;
      const shouldFade = !document.hidden && STATE.volumeWritable;
      STATE.isFading = shouldFade;

      if (shouldFade) {
        try {
          els.player.volume = 0;
          if (els.player.volume > 0.01) { STATE.volumeWritable = false; STATE.isFading = false; }
        } catch (e) {
          STATE.volumeWritable = false;
          STATE.isFading = false;
        }
      } else {
        try { els.player.volume = STATE.targetVolume; } catch (e) {}
      }

      els.player.play().then(() => {
        if (currentToken !== STATE.playToken) return;
        if (STATE.isFading) JukeboxManager.fadeAudio(STATE.targetVolume, 550);
      }).catch((err) => {
        if (currentToken !== STATE.playToken) return;
        STATE.isFading = false;
        try { els.player.volume = STATE.targetVolume; } catch (e) {}
        if (STATE.mode === 'ext' && err?.name !== 'AbortError' && err?.name !== 'NotAllowedError' && STATE.extIndex >= 0) {
          JukeboxManager.playExtByIndex(STATE.extIndex, false);
          return;
        }
        JukeboxManager.setConnectingUI?.(false);
      });
    },

 _startAudioUrl: (url, title) => {
      const els = JukeboxManager.dom;
      if (navigator.vibrate) navigator.vibrate(15);
      clearTimeout(STATE.loopToastTimer);
      document.querySelectorAll('.yt-lite-box.is-playing iframe, #yt-player, #yt-player-mobile').forEach(pauseYtIframe);
      if (window._stopSchoolTts) window._stopSchoolTts();

      if (!STATE.triedUrls.includes(url)) STATE.triedUrls.push(url);
      STATE.hasLoadedSrc = true;
      STATE.loadedUrl = url;
      STATE.isSwitchingTrack = true;
      if (!els.player.paused) els.player.pause();
      els.player.src = url;
      els.player.load();

      STATE.currentTrackName = title;
      JukeboxManager.setConnectingUI?.(true);
      if (els.pillTitle) els.pillTitle.textContent = title;
      JukeboxManager.setupMediaSession?.(title);
      JukeboxManager.syncDrawerActiveUI();

      clearInterval(STATE.fadeInterval);
      STATE.playToken++;
      const currentToken = STATE.playToken;
      setTimeout(() => {
        if (currentToken === STATE.playToken) STATE.isSwitchingTrack = false;
      }, 60);

      const shouldFade = !document.hidden && STATE.volumeWritable;
      STATE.isFading = shouldFade;
      if (shouldFade) {
        try {
          els.player.volume = 0;
          if (els.player.volume > 0.01) { STATE.volumeWritable = false; STATE.isFading = false; }
        } catch (e) {
          STATE.volumeWritable = false;
          STATE.isFading = false;
        }
      } else {
        try { els.player.volume = STATE.targetVolume; } catch (e) {}
      }

      els.player.play().then(() => {
        if (currentToken !== STATE.playToken) return;
        STATE.isSwitchingTrack = false;
        if (STATE.isFading) JukeboxManager.fadeAudio(STATE.targetVolume, 550);
      }).catch(err => {
        if (currentToken !== STATE.playToken) return;
        STATE.isSwitchingTrack = false;
        STATE.isFading = false;
        try { els.player.volume = STATE.targetVolume; } catch (e) {}

        if (err?.name === 'AbortError') {
          if (els.player.paused) {
            JukeboxManager.setConnectingUI?.(false);
            STATE.isPlaying = false;
            els.visualizer?.classList.remove(CONFIG.visualizerClass);
            els.container?.classList.remove('is-on-air');
            JukeboxManager.syncDrawerActiveUI();
            JukeboxManager.syncFloatingPill();
          }
          return;
        }

        if (err?.name === 'NotAllowedError') {
          JukeboxManager.setConnectingUI?.(false);
          STATE.isPlaying = false;
          els.visualizer?.classList.remove(CONFIG.visualizerClass);
          els.container?.classList.remove('is-on-air');
          JukeboxManager.syncDrawerActiveUI();
          JukeboxManager.syncFloatingPill();
          return;
        }

        setTimeout(() => {
          if (currentToken === STATE.playToken) JukeboxManager._handleMediaLoadFailure?.();
        }, 40);
      });
    },

playTrackByIndex: (idx, forceSwitch = false) => {
      const track = JukeboxManager.tracks[idx];
      if (!track) return;
      clearTimeout(STATE.extIdleTimer);
      clearTimeout(STATE.extRetryTimer);
      const els = JukeboxManager.dom;
      if (STATE.mode === 'podcast' && idx !== STATE.activeIndex) {
        JukeboxManager._savePodcastPos();
      }
      if (STATE.mode !== 'podcast') {
        STATE.mode = 'podcast';
        forceSwitch = true;
        JukeboxManager._syncNavButtons();
        JukeboxManager._syncTunerModeUI?.();
      }
      const isSameLoaded = Boolean(!forceSwitch && idx === STATE.activeIndex && STATE.hasLoadedSrc && !els.player.error);
      if (isSameLoaded) {
        if (STATE.isConnecting || !els.player.paused) JukeboxManager._pauseAudioNow();
        else JukeboxManager._resumeCurrentAudio();
        return;
      }
      STATE.activeIndex = idx;
      STATE.pendingSeekTime = (STATE.podcastResume && STATE.podcastResume.url === track.url) ? STATE.podcastResume.time : 0;
      STATE.triedUrls = [];
      JukeboxManager.syncPresetsActiveUI();
      JukeboxManager._startAudioUrl(track.url, track.title);
    },
    handleTrackEnd: () => {
      const els = JukeboxManager.dom;
      if (STATE.mode === 'ext') {
        if (navigator.onLine !== false && STATE.extIndex >= 0) {
          if (STATE.errRetries < 1) {
            STATE.errRetries++;
            const retryIdx = STATE.extIndex;
            const retryTok = ++STATE.playToken;
            JukeboxManager.setConnectingUI?.(true);
            clearTimeout(STATE.extRetryTimer);
            STATE.extRetryTimer = setTimeout(() => {
              if (retryTok !== STATE.playToken || STATE.mode !== 'ext') return;
              JukeboxManager.playExtByIndex(retryIdx, true);
            }, 600);
            return;
          }
          if (JukeboxManager.streamTracks.length > 0) {
            window._showSchoolToast?.('📡 Η ροή διακόπηκε — Συντονισμός στο <strong>Ράδιο Περίστασης 98.5</strong>', 'warn', 3800);
            STATE.errRetries = 0;
            JukeboxManager.switchToLive(true);
            return;
          }
        }
        STATE.isPlaying = false;
        JukeboxManager._syncTimeupdate?.();
        els.visualizer?.classList.remove(CONFIG.visualizerClass);
        els.container?.classList.remove('is-on-air');
        JukeboxManager._syncCustomBar?.(false, false);
        JukeboxManager._refreshPulseUI?.();
        JukeboxManager.syncDrawerActiveUI();
        JukeboxManager.syncFloatingPill();
        return;
      }
      if (STATE.mode === 'live' && JukeboxManager.streamTracks.length > 0) {
        JukeboxManager.playLiveStep(1);
        return;
      }
      STATE.podcastResume = null;
      if (STATE.loopModeIndex === 1) {
        JukeboxManager.playNextOrPrev(1);
      } else if (STATE.loopModeIndex === 0) {
        STATE.pillHold = false;
        STATE.isSwitchingTrack = false;
        STATE.isPlaying = false;
        els.visualizer?.classList.remove(CONFIG.visualizerClass);
        els.container?.classList.remove('is-on-air');
        JukeboxManager._syncCustomBar?.(false, false);
        JukeboxManager._refreshPulseUI?.();
        JukeboxManager.syncDrawerActiveUI();
        JukeboxManager.syncFloatingPill();
      }
    },

    handleGlobalClick: (e) => {
      const els = JukeboxManager.dom;
      if (STATE.suppressClick) {
        STATE.suppressClick = false;
        clearTimeout(STATE.suppressTimer);
        if (e.detail !== 0 && els.container?.contains(e.target)) {
          e.preventDefault();
          return;
        }
      }

      const presetBtn = e.target.closest('.juke-preset-btn[data-preset]');
      if (presetBtn) {
        if (navigator.vibrate) navigator.vibrate(10);
        const pVal = presetBtn.dataset.preset;
        if (pVal === 'school') {
          if (STATE.mode === 'live') JukeboxManager.togglePlayPause();
          else JukeboxManager.switchToLive(true);
        } else {
          const pIdx = parseInt(pVal, 10);
          if (!isNaN(pIdx)) {
            if (STATE.mode === 'ext' && STATE.extIndex === pIdx) JukeboxManager.togglePlayPause();
            else JukeboxManager.playExtByIndex(pIdx);
          }
        }
        return;
      }

      const liveBtn = e.target.closest('.extra-track-btn[data-live="1"]');
      if (liveBtn) {
        if (STATE.mode === 'live') JukeboxManager.togglePlayPause();
        else JukeboxManager.switchToLive(true);
        JukeboxManager.setDrawerOpen(false);
        return;
      }

  const trackBtn = e.target.closest('.extra-track-btn[data-idx]');
      if (trackBtn) {
        const idx = parseInt(trackBtn.dataset.idx, 10);
        if (!isNaN(idx)) {
          JukeboxManager.playTrackByIndex(idx, STATE.mode !== 'podcast');
        }
        JukeboxManager.setDrawerOpen(false);
        return;
      }

      if (els.wrapper?.classList.contains('open') && !els.wrapper.contains(e.target) && (!els.moreBtn || !els.moreBtn.contains(e.target))) {
        JukeboxManager.setDrawerOpen(false);
      }
    }
  };

  // Bulletproof Φόρτωση
const bootJukebox = () => {
    const jukeBox = document.querySelector('.jukebox-container');
    if (!jukeBox) return;
    observeNearStable(jukeBox, JukeboxManager.init, "400px");
  };

scheduleBelowFold(bootJukebox);

})();

;(() => {
  "use strict";

  // LIVE
  const CONFIG = {
    schedule: [
      { start: "08:15", end: "09:00", name: "1η Διδακτική", type: "class", nextIsBreak: false },
      { start: "09:00", end: "09:40", name: "2η Διδακτική", type: "class", nextIsBreak: true },
      { start: "09:40", end: "10:00", name: "1ο Διάλειμμα", type: "break" },
      { start: "10:00", end: "10:45", name: "3η Διδακτική", type: "class", nextIsBreak: false },
      { start: "10:45", end: "11:30", name: "4η Διδακτική", type: "class", nextIsBreak: true },
      { start: "11:30", end: "11:45", name: "2ο Διάλειμμα", type: "break" },
      { start: "11:45", end: "12:25", name: "5η Διδακτική", type: "class", nextIsBreak: true },
      { start: "12:25", end: "12:35", name: "3ο Διάλειμμα", type: "break" },
      { start: "12:35", end: "13:15", name: "6η Διδακτική", type: "class", nextIsBreak: false }
    ],
    schoolStartSecs: 0,
    schoolEndSecs: 0,
    schoolEndMins: 0,
    timeThresholds: {
      afternoon: 13 * 60 + 15,
      evening: 17 * 60,
      nightStart: 21,
      nightEnd: 8
    },
    radarMessages: {}
  };

  const STATE = {
    isShowingRadar: false,
    isScanning: false,
    radarTimeout: null,
    radarScanTimeout: null,
    usedMessages: {},
    lastMessageIndex: {},
    isHovering: false,
    touchTimeout: null,
    typewriterInterval: null,
    gyroEnabled: false,
    gyroListening: false,
    gyroTicking: false,
    inView: true,
    progVisible: false,
    minimapVisible: false,
    skyPhase: "sky-morning",
    lastMainColor: "",
    lastSubRender: "",
    lastScale: "",
    inspectedIndex: -1,
    isTouchInspect: false,
    inspectTimeout: null
  };

  const DOM = {
    mainEl: null, subEl: null, progBg: null, progFill: null,
    liveDot: null, trackerTitle: null, trackerBox: null, minimap: null
  };

const _holidayMap = new Map();
  let _elSegmenter = null;
  let _skyRawRef = null;
  let _skyCheckedSs = false;
  let _skyHourKey = -1;
  let _skyCachedRaw = null;
  let _skyCachedVal = null;
  const PERISTASI_SUN_STD = [
    [468, 1048], [442, 1084], [399, 1116], [349, 1149],
    [309, 1181], [295, 1203], [309, 1199], [339, 1166],
    [370, 1117], [401, 1067], [437, 1029], [465, 1023]
  ];

  const Utils = {
    timeToMins: (timeStr) => {
      const [hours, minutes] = timeStr.split(/[:.]/);
      return parseInt(hours, 10) * 60 + parseInt(minutes, 10);
    },

    getSkyEnv: (now) => {
      if (window._peristasiWeatherRaw) {
        _skyRawRef = window._peristasiWeatherRaw;
      } else if (!_skyCheckedSs) {
        _skyCheckedSs = true;
        try {
          const rawW = sessionStorage.getItem("dimper_weather_v3");
          if (rawW) {
            const pW = JSON.parse(rawW);
            if (pW && (Date.now() - pW.ts < 3600000) && pW.data) _skyRawRef = pW.data;
          }
        } catch (e) {}
      }

      const hKey = ((now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate()) * 100) + now.getHours();
      if (hKey === _skyHourKey && _skyRawRef === _skyCachedRaw && _skyCachedVal) {
        return _skyCachedVal;
      }

      const dst = now.getTimezoneOffset() < -120 ? 60 : 0;
      const fb = PERISTASI_SUN_STD[now.getMonth()];
      let rise = fb[0] + dst;
      let set = fb[1] + dst;
      let code = -1;

      if (_skyRawRef) {
        const ymd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
        const srList = _skyRawRef.daily?.sunrise;
        const ssList = _skyRawRef.daily?.sunset;
        let dIdx = 0;
        if (Array.isArray(srList)) {
          dIdx = srList.findIndex(s => typeof s === "string" && s.startsWith(ymd));
        }
        if (dIdx >= 0) {
          const sr = srList?.[dIdx], ss = ssList?.[dIdx];
          if (sr?.includes("T") && ss?.includes("T")) {
            const srP = sr.split("T")[1].split(":");
            const ssP = ss.split("T")[1].split(":");
            rise = (+srP[0]) * 60 + (+srP[1]);
            set = (+ssP[0]) * 60 + (+ssP[1]);
          }
          const hCode = _skyRawRef.hourly?.weather_code?.[dIdx * 24 + now.getHours()];
          if (typeof hCode === "number") code = hCode;
        }
      }

      _skyHourKey = hKey;
      _skyCachedRaw = _skyRawRef;
      _skyCachedVal = { rise, set, code };
      return _skyCachedVal;
    },

    getHolidayStatus: (now) => {
      const year = now.getFullYear(), month = now.getMonth(), date = now.getDate();
      const dayKey = year * 10000 + month * 100 + date;
      if (_holidayMap.has(dayKey)) return _holidayMap.get(dayKey);

      let res = null;
      if (month === 0 && date === 30) res = { main: "Τριών Ιεραρχών 📖", sub: "Εορτή των Γραμμάτων · Το σχολείο είναι κλειστό." };
      else if (month === 9 && date === 28) res = { main: "28η Οκτωβρίου 🇬🇷", sub: "Ζήτω η 28η Οκτωβρίου! Το σχολείο είναι κλειστό." };
      else if (month === 10 && date === 17) res = { main: "17η Νοεμβρίου 🎗️", sub: "Επέτειος Πολυτεχνείου · Ημέρα μνήμης." };
      else if (month === 10 && date === 25) res = { main: "Αγίας Αικατερίνης 🙏", sub: "Πολιούχος Κατερίνης · Το σχολείο είναι κλειστό." };
      else if (month === 11 && date === 18) res = { main: "Αγίου Μοδέστου 🐾", sub: "Πολιούχος Περίστασης · Το σχολείο είναι κλειστό σήμερα." };
      else if (month === 2 && date === 25) res = { main: "25η Μαρτίου 🇬🇷", sub: "Ζήτω η 25η Μαρτίου! Χρόνια Πολλά!" };
      else if (month === 4 && date === 1) res = { main: "Πρωτομαγιά 🌺", sub: "Καλό μήνα! Το σχολείο είναι κλειστό σήμερα." };
      else if ((month === 11 && date >= 24) || (month === 0 && date <= 7)) res = { main: "Καλά Χριστούγεννα! 🎄✨", sub: "Καλές γιορτές και ευτυχισμένο το νέο έτος!" };
      else if ((month === 5 && date >= 16) || month === 6 || month === 7 || (month === 8 && date <= 10)) res = { main: "Καλό Καλοκαίρι! ☀️⛱️", sub: "Ραντεβού τον Σεπτέμβριο! Καλές βουτιές!" };
      else {
        const a = year % 19, b = year % 4, c = year % 7;
        const d = (19 * a + 15) % 30, e = (2 * b + 4 * c + 6 * d + 6) % 7;
        let pDay = 22 + d + e + 13, pMonth = 3;
        if (pDay > 31) { pDay -= 31; pMonth = 4; if (pDay > 30) { pDay -= 30; pMonth = 5; } }

        const easterStart = new Date(year, pMonth - 1, pDay - 8);
        const easterEnd = new Date(year, pMonth - 1, pDay + 7, 23, 59, 59);

        if (now >= easterStart && now <= easterEnd) {
          res = { main: "Καλό Πάσχα! 🐣🌷", sub: "Το σχολείο είναι κλειστό για τις διακοπές του Πάσχα." };
        } else {
          const cleanMonday = new Date(year, pMonth - 1, pDay - 48);
          if (date === cleanMonday.getDate() && month === cleanMonday.getMonth()) {
            res = { main: "Καθαρά Δευτέρα 🪁", sub: "Καλά Κούλουμα! Το σχολείο είναι κλειστό." };
          } else {
            const holySpirit = new Date(year, pMonth - 1, pDay + 50);
            if (date === holySpirit.getDate() && month === holySpirit.getMonth()) {
              res = { main: "Αγίου Πνεύματος 🙏", sub: "Τριήμερο Αγίου Πνεύματος. Το σχολείο είναι κλειστό." };
            }
          }
        }
      }

    if (_holidayMap.size > 4) _holidayMap.clear();
      _holidayMap.set(dayKey, res);
      return res;
    }
  };
let _radarLoadPromise = null;
  const ensureRadarMessages = () => {
    if (Object.keys(CONFIG.radarMessages).length > 0) return Promise.resolve();
    if (window._dimperRadarMsgs) {
      CONFIG.radarMessages = window._dimperRadarMsgs;
      return Promise.resolve();
    }
    if (_radarLoadPromise) return _radarLoadPromise;

   _radarLoadPromise = fetch("https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/live1.json")
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (data?.radarMessages) {
          CONFIG.radarMessages = data.radarMessages;
          window._dimperRadarMsgs = data.radarMessages;
        }
      })
      .catch(() => {})
      .finally(() => { _radarLoadPromise = null; });

    return _radarLoadPromise;
  };

  const AppManager = {
    init: () => {
      DOM.mainEl = document.getElementById("bell-main");
      if (!DOM.mainEl) return;

      CONFIG.schedule.forEach(slot => {
        slot.startMins = Utils.timeToMins(slot.start);
        slot.endMins = Utils.timeToMins(slot.end);
        slot.durationMins = slot.endMins - slot.startMins;
        slot.startSecs = slot.startMins * 60;
        slot.endSecs = slot.endMins * 60;
      });
      CONFIG.schoolStartSecs = CONFIG.schedule[0].startSecs;
      CONFIG.schoolEndSecs = CONFIG.schedule[CONFIG.schedule.length - 1].endSecs;
      CONFIG.schoolEndMins = CONFIG.schedule[CONFIG.schedule.length - 1].endMins;

      DOM.subEl = document.getElementById("bell-sub");
      DOM.progBg = document.getElementById("bell-progress-bg");
      DOM.progFill = document.getElementById("bell-progress-fill");
      DOM.liveDot = document.getElementById("liveDot");
      DOM.trackerTitle = document.getElementById("trackerTitle");
      DOM.trackerBox = document.getElementById("bellTracker");
      DOM.minimap = document.getElementById("dayMinimap");

      if (DOM.minimap) {
        AppManager.buildMiniMap();
        // Event Delegation: 1 ακροατής για όλο τον χρονοχάρακα, απομονωμένος από το Ραντάρ
        DOM.minimap.addEventListener("pointerover", (e) => {
          if (e.pointerType !== "mouse") return;
          const seg = e.target.closest(".minimap-segment");
          if (seg) AppManager.inspectSlot(Number(seg.dataset.idx), false);
        });
        DOM.minimap.addEventListener("pointerleave", (e) => {
          if (e.pointerType !== "mouse") return;
          AppManager.clearInspection(false);
        });
     DOM.minimap.addEventListener("click", (e) => {
          const seg = e.target.closest(".minimap-segment");
          if (!seg) return;
          const idx = Number(seg.dataset.idx);
          if (STATE.inspectedIndex === idx && STATE.isTouchInspect) {
            AppManager.clearInspection(false);
          } else {
            AppManager.inspectSlot(idx, true);
          }
        });
      }

      AppManager.startClockSync();

    if (DOM.trackerBox) {
        DOM.trackerBox.addEventListener("click", AppManager.handleRadarTrigger);

        if (window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) {
          DOM.trackerBox.addEventListener("mouseenter", () => {
            STATE.isHovering = true;
            ensureRadarMessages();
          }, { passive: true });
          DOM.trackerBox.addEventListener("mouseleave", () => { STATE.isHovering = false; }, { passive: true });
        } else {
          DOM.trackerBox.addEventListener("touchstart", () => {
            if (!STATE.isShowingRadar) return;
            if (STATE.touchTimeout) clearTimeout(STATE.touchTimeout);
            STATE.isHovering = true;
          }, { passive: true });
          DOM.trackerBox.addEventListener("touchend", () => {
            if (!STATE.isShowingRadar) return;
            if (STATE.touchTimeout) clearTimeout(STATE.touchTimeout);
            STATE.touchTimeout = setTimeout(() => { STATE.isHovering = false; }, 1800);
          }, { passive: true });
          DOM.trackerBox.addEventListener("touchcancel", () => {
            if (STATE.touchTimeout) clearTimeout(STATE.touchTimeout);
            STATE.isHovering = false;
          }, { passive: true });
        }
      }

      window.addEventListener("dimperWeatherSync", () => {
        if (!STATE.isShowingRadar && STATE.inView && !document.hidden) AppManager.updateTracker();
      });
    },

    syncOutsideClick: () => {
      const need = STATE.inspectedIndex !== -1 || STATE.isShowingRadar;
      if (need === Boolean(STATE.outsideBound)) return;
      STATE.outsideBound = need;
      if (need) document.addEventListener("click", AppManager.handleGlobalClick, { passive: true });
      else document.removeEventListener("click", AppManager.handleGlobalClick);
    },

    setSkyPhase: (nextPhase) => {
      if (!DOM.trackerBox || STATE.skyPhase === nextPhase) return;
      if (STATE.skyPhase) DOM.trackerBox.classList.remove(STATE.skyPhase);
      DOM.trackerBox.classList.add(nextPhase);
      STATE.skyPhase = nextPhase;
    },

    setSubContent: (content, isHtml) => {
      const key = (isHtml ? "H:" : "T:") + content;
      if (STATE.lastSubRender === key) return;
      STATE.lastSubRender = key;
      if (isHtml) DOM.subEl.innerHTML = content;
      else DOM.subEl.textContent = content;
    },

    formatSlotPreview: (idx, now) => {
      const slot = CONFIG.schedule[idx];
      if (!slot) return "";
      const icon = slot.type === "break" ? "🧃" : "📘";
      const base = `${icon} ${slot.name}: ${slot.start}–${slot.end} (${slot.durationMins}')`;
      const day = now.getDay();
      if (day === 0 || day === 6 || Utils.getHolidayStatus(now)) return base;

      const totalSecs = (now.getHours() * 60 + now.getMinutes()) * 60 + now.getSeconds();
      if (totalSecs >= slot.endSecs) return `${base} · ολοκληρώθηκε`;
      if (totalSecs >= slot.startSecs) {
        return `${base} · τώρα (${Math.ceil((slot.endSecs - totalSecs) / 60)}' ακόμη)`;
      }
      const minsUntil = Math.ceil((slot.startSecs - totalSecs) / 60);
      if (minsUntil >= 60) {
        const h = Math.floor(minsUntil / 60);
        const m = minsUntil % 60;
        return `${base} · σε ${h}ώ${m > 0 ? " " + m + "λ" : ""}`;
      }
      return `${base} · σε ${minsUntil} λεπτά`;
    },

    inspectSlot: (idx, autoHide) => {
      if (!DOM.minimap || idx < 0 || idx >= CONFIG.schedule.length) return;
      if (STATE.isShowingRadar) AppManager.cancelRadar(true);

      clearTimeout(STATE.inspectTimeout);
      if (STATE.inspectedIndex !== -1 && DOM.minimap.children[STATE.inspectedIndex]) {
        DOM.minimap.children[STATE.inspectedIndex].classList.remove("is-inspected");
      }

    STATE.inspectedIndex = idx;
      STATE.lastMmSig = -9999;
      STATE.isTouchInspect = Boolean(autoHide);
      const seg = STATE.mmSegs?.[idx] || DOM.minimap.children[idx];
      if (seg) seg.classList.add("is-inspected");

      DOM.subEl.style.color = "";
      DOM.subEl.classList.add("is-slot-preview");
      AppManager.setSubContent(AppManager.formatSlotPreview(idx, new Date()), false);
      AppManager.syncOutsideClick();

      if (autoHide) {
        STATE.inspectTimeout = setTimeout(() => AppManager.clearInspection(false), 3800);
      }
    },

    clearInspection: (silent) => {
      clearTimeout(STATE.inspectTimeout);
      const prevSeg = STATE.inspectedIndex !== -1 ? (STATE.mmSegs?.[STATE.inspectedIndex] || DOM.minimap?.children[STATE.inspectedIndex]) : null;
      if (prevSeg) prevSeg.classList.remove("is-inspected");
      const wasActive = STATE.inspectedIndex !== -1;
      STATE.inspectedIndex = -1;
      STATE.lastMmSig = -9999;
      STATE.isTouchInspect = false;
      AppManager.syncOutsideClick();
      if (DOM.subEl) DOM.subEl.classList.remove("is-slot-preview");
      if (wasActive && !silent && !STATE.isShowingRadar) {
        STATE.lastSubRender = "";
        AppManager.updateTracker();
      }
    },

    syncGyroListener: () => {
      const shouldListen = STATE.gyroEnabled && STATE.inView && !document.hidden && STATE.progVisible;
      if (shouldListen && !STATE.gyroListening) {
        window.addEventListener("deviceorientation", AppManager.handleGyro, { passive: true });
        STATE.gyroListening = true;
      } else if (!shouldListen && STATE.gyroListening) {
        window.removeEventListener("deviceorientation", AppManager.handleGyro);
        STATE.gyroListening = false;
      }
    },

    startClockSync: () => {
      let clockTimer = null;

      const getNextTickDelay = () => {
        const now = new Date();
        const day = now.getDay();
        if (day === 0 || day === 6 || Utils.getHolidayStatus(now)) {
          return (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 50;
        }
        const totalSecs = (now.getHours() * 60 + now.getMinutes()) * 60 + now.getSeconds();

        if (totalSecs >= CONFIG.schoolEndSecs || totalSecs < CONFIG.schoolStartSecs - 90) {
          return (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 50;
        }

        let secsToNext = CONFIG.schoolStartSecs - totalSecs;
        if (totalSecs >= CONFIG.schoolStartSecs) {
          secsToNext = 999;
          for (let i = 0; i < CONFIG.schedule.length; i++) {
            const slot = CONFIG.schedule[i];
            if (totalSecs >= slot.startSecs && totalSecs < slot.endSecs) {
              secsToNext = slot.endSecs - totalSecs;
              break;
            }
          }
        }

    if (secsToNext <= 65) {
          return 1000 - now.getMilliseconds() + 15;
        }
        return Math.min((60 - now.getSeconds()) * 1000 + 25, (secsToNext - 60) * 1000);
      };

      const runTick = () => {
        clearTimeout(clockTimer);
        if (document.hidden || !STATE.inView) return;
        AppManager.updateTracker();
        clockTimer = setTimeout(runTick, Math.max(200, getNextTickDelay()));
      };

      document.addEventListener("visibilitychange", () => {
        AppManager.syncGyroListener();
        if (document.hidden) clearTimeout(clockTimer);
        else if (STATE.inView) runTick();
      });

  const targetEl = DOM.trackerBox || DOM.mainEl;
      if ("IntersectionObserver" in window && targetEl) {
        STATE.inView = false;
        let lastSyncPaintTs = 0;
        if (targetEl.offsetParent !== null) {
          AppManager.updateTracker();
          lastSyncPaintTs = Date.now();
        }
        new IntersectionObserver((entries) => {
          const vis = Boolean(entries[0]?.isIntersecting);
          if (vis === STATE.inView) return;
          STATE.inView = vis;
          AppManager.syncGyroListener();
          if (!vis) {
            clearTimeout(clockTimer);
          } else if (Date.now() - lastSyncPaintTs < 1000) {
            lastSyncPaintTs = 0;
            clockTimer = setTimeout(runTick, Math.max(200, getNextTickDelay()));
          } else {
            runTick();
          }
        }, { rootMargin: "150px 0px" }).observe(targetEl);
      } else {
        runTick();
      }
    },

    setMainColor: (color) => {
      if (STATE.lastMainColor === color) return;
      STATE.lastMainColor = color;
      DOM.mainEl.style.color = color;
    },

    setProgVisible: (show) => {
      if (STATE.progVisible === show) return;
      STATE.progVisible = show;
      DOM.progBg.style.display = show ? "block" : "none";
      AppManager.syncGyroListener();
    },

   updateTracker: () => {
      if (STATE.isShowingRadar) return;

      const now = new Date();
      const hour = now.getHours();
      const nowMins = hour * 60 + now.getMinutes();
      const totalCurrentSecs = nowMins * 60 + now.getSeconds();
      const day = now.getDay();
      const isWeekend = (day === 0 || day === 6);
      const holiday = Utils.getHolidayStatus(now);

      let activeSlot = null;
      let activeIdx = -1;
      if (!holiday && !isWeekend && totalCurrentSecs >= CONFIG.schoolStartSecs && totalCurrentSecs < CONFIG.schoolEndSecs) {
        for (let i = 0; i < CONFIG.schedule.length; i++) {
          if (totalCurrentSecs >= CONFIG.schedule[i].startSecs && totalCurrentSecs < CONFIG.schedule[i].endSecs) {
            activeSlot = CONFIG.schedule[i];
            activeIdx = i;
            break;
          }
        }
      }

      const sky = Utils.getSkyEnv(now);
      const isNight = (nowMins >= sky.set || nowMins < sky.rise);
      const isOvercast = sky.code >= 3;
      const isGolden = !isOvercast && (Math.abs(nowMins - sky.rise) <= 30 || Math.abs(nowMins - sky.set) <= 30);

      let nextPhase = "sky-morning";
      if (isGolden) nextPhase = "sky-golden";
      else if (isNight) nextPhase = sky.code >= 2 ? "sky-night-cloud" : "sky-night";
      else if (isOvercast) nextPhase = "sky-cloud";
      else if (holiday || isWeekend) nextPhase = "sky-holiday";
      else if (activeSlot && activeSlot.type === "break") nextPhase = "sky-break";
      else if (totalCurrentSecs >= 10 * 3600) nextPhase = "sky-midday";
      AppManager.setSkyPhase(nextPhase);

      if (DOM.subEl.style.color !== "") DOM.subEl.style.color = "";
      if (DOM.minimap && !STATE.minimapVisible) {
        DOM.minimap.style.display = "flex";
        STATE.minimapVisible = true;
      }

      if (holiday) {
        AppManager.updateMiniMap(totalCurrentSecs, true);
        if (DOM.trackerTitle.textContent !== "Σχολική Αργία") DOM.trackerTitle.textContent = "Σχολική Αργία";
        if (DOM.mainEl.textContent !== holiday.main) DOM.mainEl.textContent = holiday.main;
        AppManager.setMainColor("#a90e0e");
        if (STATE.inspectedIndex === -1) AppManager.setSubContent(holiday.sub, false);
        else AppManager.setSubContent(AppManager.formatSlotPreview(STATE.inspectedIndex, now), false);
        if (!DOM.liveDot.classList.contains("paused")) DOM.liveDot.classList.add("paused");
        AppManager.setProgVisible(false);
        return;
      }

      if (DOM.trackerTitle.textContent !== "Live Ωράριο") DOM.trackerTitle.textContent = "Live Ωράριο";

      const isTomorrowOpen = () => {
        const tom = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        const td = tom.getDay();
        return td !== 0 && td !== 6 && !Utils.getHolidayStatus(tom);
      };

      if (isWeekend) {
        AppManager.updateMiniMap(totalCurrentSecs, true);
        const sunEve = (day === 0 && hour >= 19 && isTomorrowOpen());
        const wkMain = sunEve ? "Καλό βράδυ Κυριακής!" : "Καλό Σαββατοκύριακο!";
        if (DOM.mainEl.textContent !== wkMain) DOM.mainEl.textContent = wkMain;
        AppManager.setMainColor("#a90e0e");
        if (STATE.inspectedIndex === -1) {
          AppManager.setSubContent(
            sunEve
              ? "Το σχολείο ανοίγει αύριο στις 08:15 · Πατήστε τη μπάρα για το ωράριο."
              : "Το σχολείο είναι κλειστό · Πατήστε τη μπάρα για το ωράριο.",
            false
          );
        } else {
          AppManager.setSubContent(AppManager.formatSlotPreview(STATE.inspectedIndex, now), false);
        }
        if (!DOM.liveDot.classList.contains("paused")) DOM.liveDot.classList.add("paused");
        AppManager.setProgVisible(false);
        return;
      }

      AppManager.updateMiniMap(totalCurrentSecs, false);

      if (totalCurrentSecs < CONFIG.schoolStartSecs) {
        AppManager.setMainColor("#1e293b");
        AppManager.setProgVisible(false);
        const diffSecs = CONFIG.schoolStartSecs - totalCurrentSecs;
        DOM.liveDot.classList.toggle("paused", diffSecs > 3600);

        if (hour < 6) {
          if (DOM.mainEl.textContent !== "Καλό βράδυ!") DOM.mainEl.textContent = "Καλό βράδυ!";
          if (STATE.inspectedIndex !== -1) {
            AppManager.setSubContent(AppManager.formatSlotPreview(STATE.inspectedIndex, now), false);
          } else {
            AppManager.setSubContent("Το σχολείο ανοίγει σήμερα στις 08:15.", false);
          }
          return;
        }

        if (DOM.mainEl.textContent !== "Καλημέρα!") DOM.mainEl.textContent = "Καλημέρα!";
        if (STATE.inspectedIndex !== -1) {
          AppManager.setSubContent(AppManager.formatSlotPreview(STATE.inspectedIndex, now), false);
        } else if (diffSecs <= 60) {
          const secWord = diffSecs === 1 ? "δευτερόλεπτο" : "δευτερόλεπτα";
          AppManager.setSubContent(`Το κουδούνι χτυπάει σε <span class="bell-urgent-secs">${diffSecs} ${secWord}!</span>`, true);
        } else {
          const mins = Math.ceil(diffSecs / 60);
          if (mins > 60) {
            const h = Math.floor(mins / 60), m = mins % 60;
            AppManager.setSubContent(`Το κουδούνι χτυπάει στις 08:15 (σε ${h}ώ${m ? " " + m + "λ" : ""}).`, false);
          } else {
            AppManager.setSubContent(`Το κουδούνι χτυπάει σε ${mins} λεπτά.`, false);
          }
        }
        return;
      }

      if (totalCurrentSecs >= CONFIG.schoolEndSecs || !activeSlot) {
        AppManager.setMainColor("#1e293b");
        if (!DOM.liveDot.classList.contains("paused")) DOM.liveDot.classList.add("paused");
        AppManager.setProgVisible(false);

        let afterMain = "Σχόλασμα!";
        let afterSub = "Το πρωινό πρόγραμμα ολοκληρώθηκε · Ολοήμερο έως 16:00.";
        if (hour >= 20) {
          afterMain = "Καλό βράδυ!";
          afterSub = isTomorrowOpen()
            ? "Το σχολείο ανοίγει πάλι αύριο στις 08:15."
            : "Τα μαθήματα ολοκληρώθηκαν · Αύριο το σχολείο είναι κλειστό.";
        } else if (hour >= 16) {
          afterMain = "Καλό απόγευμα!";
          afterSub = isTomorrowOpen()
            ? "Τα μαθήματα ολοκληρώθηκαν · Ραντεβού αύριο στις 08:15."
            : (day === 5 ? "Τα μαθήματα ολοκληρώθηκαν · Καλό Σαββατοκύριακο!" : "Τα μαθήματα ολοκληρώθηκαν · Αύριο το σχολείο είναι κλειστό.");
        }

        if (DOM.mainEl.textContent !== afterMain) DOM.mainEl.textContent = afterMain;
        if (STATE.inspectedIndex !== -1) {
          AppManager.setSubContent(AppManager.formatSlotPreview(STATE.inspectedIndex, now), false);
        } else {
          AppManager.setSubContent(afterSub, false);
        }
        return;
      }

      if (DOM.liveDot.classList.contains("paused")) DOM.liveDot.classList.remove("paused");
      const nextMain = `Τρέχουσα: ${activeSlot.name}`;
      if (DOM.mainEl.textContent !== nextMain) DOM.mainEl.textContent = nextMain;
      AppManager.setMainColor("#1e293b");

      const secsLeft = activeSlot.endSecs - totalCurrentSecs;
      const minsLeft = Math.ceil(secsLeft / 60);

      if (STATE.inspectedIndex !== -1) {
        AppManager.setSubContent(AppManager.formatSlotPreview(STATE.inspectedIndex, now), false);
      } else {
        const isUrgent = secsLeft <= 60;
        const secWord = secsLeft === 1 ? "δευτερόλεπτο" : "δευτερόλεπτα";
        const timeMsg = isUrgent
          ? `σε <span class="bell-urgent-secs">${secsLeft} ${secWord}!</span>`
          : `σε ${minsLeft} λεπτά`;

        let prefix = "Μπαίνουμε στις τάξεις ";
        if (activeSlot.type === "class") {
          if (activeIdx === CONFIG.schedule.length - 1) prefix = "Σχόλασμα ";
          else if (activeSlot.nextIsBreak) prefix = "Το διάλειμμα ξεκινά ";
          else prefix = "Η επόμενη ώρα ξεκινά ";
        }
        AppManager.setSubContent(prefix + timeMsg, isUrgent);
      }

      const ratio = (totalCurrentSecs - activeSlot.startSecs) / (activeSlot.endSecs - activeSlot.startSecs);
      AppManager.setProgVisible(true);

      const toneCls = secsLeft <= 300 ? "danger" : (ratio >= 0.5 ? "warning" : "safe");
      const nextFillClass = `bell-progress-fill ${toneCls}`;
      if (DOM.progFill.className !== nextFillClass) DOM.progFill.className = nextFillClass;

      const scaleStr = ratio.toFixed(3);
      if (STATE.lastScale !== scaleStr) {
        STATE.lastScale = scaleStr;
        DOM.progFill.style.setProperty("--prog-scale", scaleStr);
      }
    },

  buildMiniMap: () => {
      if (!DOM.minimap) return;
      const frag = document.createDocumentFragment();
      STATE.mmSegs = [];
      STATE.lastMmSig = -9999;
      CONFIG.schedule.forEach((slot, index) => {
        const seg = document.createElement("div");
        seg.className = `minimap-segment ${slot.type === "break" ? "break " : ""}future`;
        seg.dataset.idx = String(index);
        seg.style.flexGrow = String(slot.durationMins);
        STATE.mmSegs.push(seg);
        frag.appendChild(seg);
      });
      DOM.minimap.textContent = "";
      DOM.minimap.appendChild(frag);
    },

    updateMiniMap: (totalCurrentSecs, isOffDay) => {
      const segs = STATE.mmSegs;
      if (!segs || !segs.length) return;

      let phase = -1;
      if (!isOffDay && totalCurrentSecs >= CONFIG.schoolStartSecs) {
        if (totalCurrentSecs >= CONFIG.schoolEndSecs) {
          phase = 99;
        } else {
          for (let k = 0; k < CONFIG.schedule.length; k++) {
            if (totalCurrentSecs >= CONFIG.schedule[k].startSecs && totalCurrentSecs < CONFIG.schedule[k].endSecs) {
              phase = k;
              break;
            }
          }
        }
      }
      const sig = (phase + 2) * 100 + (STATE.inspectedIndex + 1);
      if (STATE.lastMmSig === sig) return;
      STATE.lastMmSig = sig;

      for (let index = 0; index < segs.length; index++) {
        const seg = segs[index];
        const slot = CONFIG.schedule[index];
        const stateCls = phase < 0 ? "future" : (index < phase ? "past" : (index === phase ? "current" : "future"));
        const inspectCls = STATE.inspectedIndex === index ? " is-inspected" : "";
        const nextClass = `minimap-segment ${slot.type === "break" ? "break " : ""}${stateCls}${inspectCls}`;
        if (seg.className !== nextClass) seg.className = nextClass;
      }
    },

    initGyro: async () => {
      if (STATE.gyroEnabled || !window.DeviceOrientationEvent) return;

      const enable = () => {
        STATE.gyroEnabled = true;
        AppManager.syncGyroListener();
      };

      if (typeof window.DeviceOrientationEvent !== "undefined" && typeof window.DeviceOrientationEvent.requestPermission === "function") {
        try {
          const permission = await DeviceOrientationEvent.requestPermission();
          if (permission === "granted") enable();
        } catch (e) {}
      } else {
        enable();
      }
    },

  handleGyro: (event) => {
      if (!DOM.progFill || !STATE.progVisible || !STATE.inView || document.hidden) return;
      let gamma = event.gamma;
      if (gamma === null) return;

      gamma = Math.max(-30, Math.min(30, gamma));
      const tiltNum = Math.round(gamma * -6) / 10;
      if (STATE.lastTilt !== undefined && Math.abs(tiltNum - STATE.lastTilt) < 0.8) return;
      STATE.lastTilt = tiltNum;

      if (!STATE.gyroTicking) {
        STATE.gyroTicking = true;
        window.requestAnimationFrame(() => {
          DOM.progFill.style.setProperty("--gyro-tilt", `${STATE.lastTilt.toFixed(1)}deg`);
          STATE.gyroTicking = false;
        });
      }
    },

cancelRadar: (silent) => {
      clearTimeout(STATE.radarTimeout);
      clearTimeout(STATE.radarScanTimeout);
      clearInterval(STATE.typewriterInterval);
      if (DOM.subEl) {
        DOM.subEl.classList.remove("notranslate");
        DOM.subEl.removeAttribute("translate");
      }
      const sweep = DOM.trackerBox ? DOM.trackerBox.querySelector(".radar-sweep-line") : null;
      if (sweep) sweep.remove();
      STATE.isScanning = false;
      STATE.isShowingRadar = false;
      STATE.gyroEnabled = false;
      STATE.lastTilt = undefined;
      AppManager.syncGyroListener();
      AppManager.syncOutsideClick();
      DOM.progFill?.style.setProperty("--gyro-tilt", "0deg");
      STATE.lastSubRender = "";
      STATE.lastMainColor = "";
      if (!silent) AppManager.updateTracker();
    },

   handleRadarTrigger: (e) => {
      if (e.target.closest("#dayMinimap") || STATE.isScanning) return;
      STATE.isScanning = true;

      AppManager.clearInspection(true);
      clearTimeout(STATE.radarTimeout);
      clearTimeout(STATE.radarScanTimeout);
      clearInterval(STATE.typewriterInterval);

      if (navigator.vibrate) navigator.vibrate(15);
      AppManager.initGyro();
      const radarReady = ensureRadarMessages();

      STATE.isShowingRadar = true;
      AppManager.syncOutsideClick();
      STATE.lastSubRender = "";
      STATE.lastMainColor = "";

      const sweepLine = document.createElement("div");
      sweepLine.className = "radar-sweep-line";
      if (DOM.trackerBox) DOM.trackerBox.appendChild(sweepLine);

      DOM.mainEl.textContent = "📡 Ανίχνευση...";
      DOM.mainEl.style.color = "#047857";
      DOM.subEl.textContent = "Συντονισμός...";
      DOM.subEl.style.color = "#334155";

      STATE.radarScanTimeout = setTimeout(async () => {
        await radarReady;
        if (sweepLine.parentNode) sweepLine.remove();
        STATE.isScanning = false;
        if (!STATE.isShowingRadar) return;

        const now = new Date();
        const currentMins = now.getHours() * 60 + now.getMinutes();
        const hour = now.getHours();
        const day = now.getDay();

        let catName = "class";
        if (Utils.getHolidayStatus(now)) catName = "holiday";
        else if (day === 0 || day === 6) catName = "weekend";
        else if (hour >= CONFIG.timeThresholds.nightStart || hour < CONFIG.timeThresholds.nightEnd) catName = "night";
        else if (currentMins >= CONFIG.timeThresholds.evening) catName = "evening";
        else if (currentMins >= Math.max(CONFIG.timeThresholds.afternoon, CONFIG.schoolEndMins)) catName = "afternoon";
        else {
          let currentType = "break";
          for (let i = 0; i < CONFIG.schedule.length; i++) {
            if (currentMins >= CONFIG.schedule[i].startMins && currentMins < CONFIG.schedule[i].endMins) {
              currentType = CONFIG.schedule[i].type;
              break;
            }
          }
          catName = (currentType === "break") ? "break" : "class";
        }

        const activeArray = CONFIG.radarMessages[catName] || ["Σσσς! Το ραντάρ ξεκουράζεται."];
        if (activeArray.length === 0) activeArray.push("Σσσς! Το ραντάρ ξεκουράζεται.");

        if (!STATE.usedMessages[catName]) STATE.usedMessages[catName] = [];
        if (STATE.usedMessages[catName].length >= activeArray.length) {
          STATE.usedMessages[catName] = (activeArray.length > 1 && STATE.lastMessageIndex[catName] !== undefined)
            ? [STATE.lastMessageIndex[catName]]
            : [];
        }

        const availableIndexes = activeArray.map((_, i) => i).filter(i => !STATE.usedMessages[catName].includes(i));
        const randomIndex = availableIndexes.length > 0 ? availableIndexes[Math.floor(Math.random() * availableIndexes.length)] : 0;

        STATE.usedMessages[catName].push(randomIndex);
        STATE.lastMessageIndex[catName] = randomIndex;
        const targetMessage = activeArray[randomIndex];

        DOM.mainEl.textContent = "🎯 Στόχος εντοπίστηκε!";
        DOM.mainEl.style.color = "#a90e0e";
        DOM.subEl.style.color = "#1e6cff";

    DOM.subEl.classList.add("notranslate");
        DOM.subEl.setAttribute("translate", "no");
        DOM.subEl.textContent = "";
        const txtNode = document.createTextNode("");
        const cursorEl = document.createElement("span");
        cursorEl.className = "typewriter-cursor";
        DOM.subEl.append(txtNode, cursorEl);

        let msgChars;
        if (window.Intl && typeof Intl.Segmenter === "function") {
          if (!_elSegmenter) _elSegmenter = new Intl.Segmenter("el", { granularity: "grapheme" });
          msgChars = Array.from(_elSegmenter.segment(targetMessage), s => s.segment);
        } else {
          msgChars = Array.from(targetMessage);
        }

        let charIndex = 0;
        STATE.typewriterInterval = setInterval(() => {
          if (charIndex < msgChars.length) {
            txtNode.nodeValue += msgChars[charIndex++];
          } else {
            clearInterval(STATE.typewriterInterval);
            cursorEl.remove();
            DOM.subEl.classList.remove("notranslate");
            DOM.subEl.removeAttribute("translate");

          const checkHoverAndClose = () => {
              if (STATE.isHovering) {
                STATE.radarTimeout = setTimeout(checkHoverAndClose, 1000);
             } else {
                STATE.isShowingRadar = false;
                STATE.gyroEnabled = false;
                STATE.lastTilt = undefined;
                AppManager.syncGyroListener();
                AppManager.syncOutsideClick();
                DOM.progFill?.style.setProperty("--gyro-tilt", "0deg");
                STATE.lastSubRender = "";
                STATE.lastMainColor = "";
                AppManager.updateTracker();
              }
            };

            STATE.radarTimeout = setTimeout(checkHoverAndClose, 7000);
          }
        }, 35);
      }, 1150);
    },

    handleGlobalClick: (e) => {
      if (!DOM.trackerBox || !DOM.trackerBox.contains(e.target)) {
        if (STATE.inspectedIndex !== -1) AppManager.clearInspection(false);
        if (STATE.isShowingRadar) AppManager.cancelRadar(false);
      }
    }
  };

  scheduleBelowFold(() => {
    const bellEl = document.getElementById("bellTracker") || document.getElementById("bell-main");
    if (bellEl) observeNearStable(bellEl, AppManager.init, "300px");
  });
})();

;(() => {
    "use strict";
 // eortologio
  const CONFIG = Object.freeze({
        weather: {
            lat: 40.2711,
            lon: 22.5044,
            url: "https://api.open-meteo.com/v1/forecast?latitude=40.2711&longitude=22.5044&current=temperature_2m&hourly=temperature_2m,apparent_temperature,weather_code&daily=sunrise,sunset&timezone=auto&forecast_days=3"
        },
        jsonUrl: 'https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/eortvasi5.json'
    });
const DataEngine = {
        loaded: false,
        dictionaries: { fixedNames: {}, fixedHolidays: {}, worldDays: {} },
        fetchData: async () => {
            if (DataEngine.loaded) return;
            try {
               const response = await window._bgFetch(CONFIG.jsonUrl, {}, 7000);
                if (!response.ok) throw new Error("Σφάλμα HTTP");
                const data = await response.json();
                DataEngine.dictionaries = {
                    fixedNames: data.fixedNames || {},
                    fixedHolidays: data.fixedHolidays || {},
                    worldDays: data.worldDays || {}
                };
                DataEngine.loaded = true;
            } catch (e) {
                if (e?.name !== "AbortError") console.warn("Το JSON με το Εορτολόγιο δεν φόρτωσε σωστά:", e);
            }
        }
    };
    const Utils = {
        getNthDayOfMonth: (year, month, dayOfWeek, n) => {
            const firstDay = new Date(year, month - 1, 1).getDay();
            const offset = (dayOfWeek - firstDay + 7) % 7;
            return 1 + offset + (n - 1) * 7;
        },
        getLastDayOfMonth: (year, month, dayOfWeek) => {
            const d = new Date(year, month, 0); 
            const offset = (d.getDay() - dayOfWeek + 7) % 7;
            return d.getDate() - offset;
        },
        getOrthodoxEaster: (year) => {
            const a = year % 19, b = year % 4, c = year % 7;
            const d = (19 * a + 15) % 30;
            const e = (2 * b + 4 * c + 6 * d + 6) % 7;
            const easterDate = new Date(year, 2, 22);
            easterDate.setDate(easterDate.getDate() + (d + e + 13));
            return easterDate;
        },
        getDaysDiff: (date1, date2) => {
            const utc1 = Date.UTC(date1.getFullYear(), date1.getMonth(), date1.getDate());
            const utc2 = Date.UTC(date2.getFullYear(), date2.getMonth(), date2.getDate());
            return Math.round((utc1 - utc2) / (1000 * 60 * 60 * 24));
        }
    };

  const MobileDateEngine = {
        today: new Date(),
        viewDate: new Date(),
        _yearCache: {},

        getYearMeta: function(y) {
            if (this._yearCache[y]) return this._yearCache[y];
            const easter = Utils.getOrthodoxEaster(y);
            const isLeapYear = (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0);
            const isGeorgeMoved = (easter >= new Date(y, 3, 23));
            const isMarkMoved = (easter >= new Date(y, 3, 24));

            const eq = new Date(y, 2, 20);
            const sleepDate = new Date(y, 2, 20 - (((eq.getDay() + 1) % 7) + 1));
            const firstSunOct = Utils.getNthDayOfMonth(y, 10, 0, 1);
            const birdSun = new Date(y, 9, firstSunOct);
            const birdSat = new Date(y, 9, firstSunOct - 1);

            let macKey = "";
            for (let dd = 13; dd <= 19; dd++) {
                if (new Date(y, 9, dd).getDay() === 0) { macKey = `10-${dd}`; break; }
            }

            const meta = {
                easter,
                isLeapYear,
                isGeorgeMoved,
                isMarkMoved,
                sleepKey: `${sleepDate.getMonth() + 1}-${sleepDate.getDate()}`,
                storyKey: `3-${Math.floor(20.25 - (y - 2000) * 0.0025)}`,
                motherKey: `5-${Utils.getNthDayOfMonth(y, 5, 0, 2)}`,
                fatherKey: `6-${Utils.getNthDayOfMonth(y, 6, 0, 3)}`,
                saferNetKey: `2-${Utils.getNthDayOfMonth(y, 2, 2, 2)}`,
                smileKey: `10-${Utils.getNthDayOfMonth(y, 10, 5, 1)}`,
                trafficKey: `11-${Utils.getNthDayOfMonth(y, 11, 0, 3)}`,
                vetKey: `4-${Utils.getLastDayOfMonth(y, 4, 6)}`,
                progKey: `9-${isLeapYear ? 12 : 13}`,
                coastKey: `9-${Utils.getNthDayOfMonth(y, 9, 6, 3)}`,
                resNightKey: `9-${Utils.getLastDayOfMonth(y, 9, 5)}`,
                birdKey1: `${birdSun.getMonth() + 1}-${birdSun.getDate()}`,
                birdKey2: `${birdSat.getMonth() + 1}-${birdSat.getDate()}`,
                habKey: `10-${Utils.getNthDayOfMonth(y, 10, 1, 1)}`,
                sightKey: `10-${Utils.getNthDayOfMonth(y, 10, 4, 2)}`,
                philKey: `11-${Utils.getNthDayOfMonth(y, 11, 4, 3)}`,
                buyNoKey: `11-${Utils.getNthDayOfMonth(y, 11, 4, 4) + 1}`,
                maritimeKey: `9-${Utils.getLastDayOfMonth(y, 9, 4)}`,
                lightKey: `8-${Utils.getNthDayOfMonth(y, 8, 0, 3)}`,
                hospiceKey: `10-${Utils.getNthDayOfMonth(y, 10, 6, 2)}`,
                noiseKey: `4-${Utils.getLastDayOfMonth(y, 4, 3)}`,
                marriageKey: `2-${Utils.getNthDayOfMonth(y, 2, 0, 2)}`,
                migKey1: `5-${Utils.getNthDayOfMonth(y, 5, 6, 2)}`,
                migKey2: `10-${Utils.getNthDayOfMonth(y, 10, 6, 2)}`,
                macKey,
                sumTimeKey: `3-${Utils.getLastDayOfMonth(y, 3, 0)}`,
                winTimeKey: `10-${Utils.getLastDayOfMonth(y, 10, 0)}`
            };
            this._yearCache[y] = meta;
            return meta;
        },

        init: function(skipTodayRefresh = false) {
            if (!skipTodayRefresh) this.today = new Date();
            this.y = this.viewDate.getFullYear();
            this.m = this.viewDate.getMonth() + 1;
            this.d = this.viewDate.getDate();
            this.dateKey = `${this.m}-${this.d}`;

            const ym = this.getYearMeta(this.y);
            this.easter = ym.easter;
            this.diffFromEaster = Utils.getDaysDiff(this.viewDate, ym.easter);
            this.isLeapYear = ym.isLeapYear;
            this.isGeorgeMoved = ym.isGeorgeMoved;
            this.isMarkMoved = ym.isMarkMoved;

            const k = this.dateKey;
            this.movableDays = {
                isSleepDay: k === ym.sleepKey,
                isStorytellingDay: k === ym.storyKey,
                isMotherDay: k === ym.motherKey,
                isFatherDay: k === ym.fatherKey,
                isSaferInternetDay: k === ym.saferNetKey,
                isSmileDay: k === ym.smileKey,
                isTrafficVictimsDay: k === ym.trafficKey,
                isVetDay: k === ym.vetKey,
                isProgrammerDay: k === ym.progKey,
                isCoastalCleanup: k === ym.coastKey,
                isResearchersNight: k === ym.resNightKey,
                isBirdwatch: k === ym.birdKey1 || k === ym.birdKey2,
                isHabitatArchDay: k === ym.habKey,
                isSightDay: k === ym.sightKey,
                isPhilosophyDay: k === ym.philKey,
                isBuyNothingDay: k === ym.buyNoKey,
                isMaritimeDay: k === ym.maritimeKey,
                isLighthouseDay: k === ym.lightKey,
                isHospiceDay: k === ym.hospiceKey,
                isNoiseDay: k === ym.noiseKey,
                isMarriageDay: k === ym.marriageKey,
                isMigratoryBirdDay: k === ym.migKey1 || k === ym.migKey2,
                isMacedonianStruggle: k === ym.macKey,
                isSummerTime: k === ym.sumTimeKey,
                isWinterTime: k === ym.winTimeKey
            };
        },

        changeDay: function(offset) {
            this.viewDate.setDate(this.viewDate.getDate() + offset);
            this.init(); 
        }
    };

    const MobileHolidayEngine = {
        getWorldDays: () => {
            let days = [];
            if (DataEngine.dictionaries.worldDays[MobileDateEngine.dateKey]) {
                days.push(DataEngine.dictionaries.worldDays[MobileDateEngine.dateKey]);
            }
            const mov = MobileDateEngine.movableDays;
            
            if (mov.isSleepDay) days.push("💤 Παγκόσμια Ημέρα Ύπνου");
            if (mov.isStorytellingDay) days.push("📖 Παγκόσμια Ημέρα Αφήγησης");
            if (mov.isMotherDay) days.push("🌸 Γιορτή της Μητέρας");
            if (mov.isFatherDay) days.push("👔 Γιορτή του Πατέρα");
            if (mov.isSaferInternetDay) days.push("🔒 Ημέρα Ασφαλούς Διαδικτύου");
            if (mov.isSmileDay) days.push("😁 Παγκόσμια Ημέρα Χαμόγελου");
            if (mov.isTrafficVictimsDay) days.push("🚗 Παγκόσμια Ημέρα Μνήμης Θυμάτων Τροχαίων Ατυχημάτων");
            if (mov.isVetDay) days.push("⚕️ Παγκόσμια Ημέρα Κτηνιατρικής");
            if (mov.isProgrammerDay) days.push("💻 Παγκόσμια Ημέρα Προγραμματιστή");
            if (mov.isCoastalCleanup) days.push("🏖️ Παγκόσμια Ημέρα Εθελοντικού Καθαρισμού των Ακτών / 🐧 Παγκόσμια Ημέρα Ελεύθερου Λογισμικού");
            if (mov.isResearchersNight) days.push("🔬 Βραδιά του Ερευνητή");
            if (mov.isBirdwatch) days.push("🐦 Πανευρωπαϊκή Γιορτή των Πουλιών");
            if (mov.isHabitatArchDay) days.push("🏘️ Παγκόσμια Ημέρα Κατοικίας / 🏛️ Παγκόσμια Ημέρα Αρχιτεκτονικής");
            if (mov.isSightDay) days.push("👁️ Παγκόσμια Ημέρα Όρασης - Κατά της Τύφλωσης");
            if (mov.isPhilosophyDay) days.push("🤔 Παγκόσμια Ημέρα Φιλοσοφίας");
          if (mov.isBuyNothingDay) days.push("🛍️ Παγκόσμια Ημέρα Αγοραστικής Αποχής"); // Διαχωρισμός
            if (mov.isMaritimeDay) days.push("⚓ Παγκόσμια Ναυτική Ημέρα");
            if (mov.isLighthouseDay) days.push("🗼 Παγκόσμια Ημέρα Φάρων");
            if (mov.isHospiceDay) days.push("🏥 Παγκόσμια Ημέρα Ξενώνων και Παρηγορητικής Φροντίδας");
            if (mov.isNoiseDay) days.push("🤫 Διεθνής Ημέρα κατά του Θορύβου");
            if (mov.isMarriageDay) days.push("💍 Παγκόσμια Ημέρα του Γάμου");
            if (mov.isMigratoryBirdDay) days.push("🦅 Παγκόσμια Ημέρα Αποδημητικών Πτηνών");
            if (mov.isSummerTime) days.push("⏰ Έναρξη Θερινής Ώρας (+1 ώρα)");
            if (mov.isWinterTime) days.push("⏰ Έναρξη Χειμερινής Ώρας (-1 ώρα)");
    if (mov.isBuyNothingDay) days.push("🛒 Black Friday"); 
            return days;
        },

        getHolidays: () => {
            let holidays = [];
            const diff = MobileDateEngine.diffFromEaster;
            
            if (diff === -70) holidays.push("📖 Κυριακή Τελώνου και Φαρισαίου (Αρχή Τριωδίου)");
            else if (diff === -59) holidays.push("🍖 Τσικνοπέμπτη!");
            else if (diff === -57) holidays.push("🕯️ Α' Ψυχοσάββατο");
            else if (diff === -49) holidays.push("🎭 Κυριακή της Αποκριάς (Τυρινής)");
            else if (diff === -48) holidays.push("🪁 Καθαρά Δευτέρα (Αργία)");
            else if (diff === -42) holidays.push("⛪ Κυριακή της Ορθοδοξίας");
            else if (diff === -28) holidays.push("✝️ Κυριακή της Σταυροπροσκυνήσεως");
            else if (diff === -16) holidays.push("⛪ Παρασκευή του Ακαθίστου Ύμνου");
            else if (diff === -8) holidays.push("🌿 Σάββατο του Λαζάρου");
            else if (diff === -7) holidays.push("🌿 Κυριακή των Βαΐων");
            else if (diff === -2) holidays.push("⛪ Μεγάλη Παρασκευή (Ημιαργία)");
            else if (diff === 0) holidays.push("🕯️ Κυριακή του Πάσχα");
            else if (diff === 1) holidays.push("🥚 Δευτέρα του Πάσχα (Αργία)");
            else if (diff === 5) holidays.push("💧 Ζωοδόχου Πηγής");
            else if (diff === 39) holidays.push("⛪ Ανάληψη του Κυρίου");
            else if (diff === 48) holidays.push("🕯️ Β' Ψυχοσάββατο (προ Πεντηκοστής)");
            else if (diff === 49) holidays.push("🔥 Πεντηκοστή");
            else if (diff === 50) holidays.push("🕊️ Αγίου Πνεύματος (Αργία)");
            else if (diff === 56) holidays.push("⛪ Κυριακή των Αγίων Πάντων");

            if (MobileDateEngine.movableDays.isMacedonianStruggle) {
                holidays.push("🇬🇷 Ημέρα Μακεδονικού Αγώνα");
            }

            if (DataEngine.dictionaries.fixedHolidays[MobileDateEngine.dateKey]) {
                holidays.push(DataEngine.dictionaries.fixedHolidays[MobileDateEngine.dateKey]);
            }
            return holidays;
        },

     getNames: () => {
            let namesArr = []; 

            const diff = MobileDateEngine.diffFromEaster;
            const isGeorgeMoved = MobileDateEngine.isGeorgeMoved; 
            const isMarkMoved = MobileDateEngine.isMarkMoved;

            if (diff === -43) namesArr.push("Θεόδωρος, Θεοδώρα (Αγ. Θεοδώρων)");
            if (diff === -8) namesArr.push("Λάζαρος, Λάζος (Του Λαζάρου)");
            if (diff === -7) namesArr.push("Βάιος, Βαΐα, Δάφνη (Των Βαΐων)");
            if (diff === 0) namesArr.push("Αναστάσιος, Αναστασία, Λάμπρος, Πασχάλης");
            
            if (diff === 1 && isGeorgeMoved) namesArr.push("Γιώργος, Γεωργία, Ελισάβετ");
            if (diff === 2) {
                let tuesdayNames = "Ραφαήλ, Νικόλαος, Ειρήνη (Λέσβου)";
                if (isMarkMoved) tuesdayNames += ", Μάρκος"; 
                namesArr.push(tuesdayNames);
            }
            if (diff === 5) namesArr.push("Ζωή, Πηγή, Ζωοδόχος (Ζωοδόχου Πηγής)");
            if (diff === 7) namesArr.push("Θωμάς (Του Θωμά)");
            if (diff === 50) namesArr.push("Τριάδα, Τριαντάφυλλος, Τριανταφυλλιά");
            if (diff === 56) namesArr.push("Πανταζής, Πάντος (Αγίων Πάντων)");

            if (MobileDateEngine.dateKey === "4-23" && !isGeorgeMoved) namesArr.push("Γιώργος, Γεωργία");
            if (MobileDateEngine.dateKey === "4-24" && !isGeorgeMoved) namesArr.push("Ελισάβετ");
            if (MobileDateEngine.dateKey === "4-25") namesArr.push(isMarkMoved ? "Νίκη" : "Μάρκος, Νίκη"); 

            const fixedNames = DataEngine.dictionaries.fixedNames[MobileDateEngine.dateKey];
            if (fixedNames) namesArr.push(fixedNames);

            return namesArr.filter(Boolean).join(", ");
        },
      
      getSchoolHolidays: () => {
            const m = MobileDateEngine.m;
            const d = MobileDateEngine.d;
            const diff = MobileDateEngine.diffFromEaster;
            if ((m === 12 && d >= 24) || (m === 1 && d <= 7)) return " \u26C4\uFE0F Σχολικές Διακοπές Χριστουγέννων";
            if (diff >= -8 && diff <= 7) return " \uD83D\uDC30\uFE0F Σχολικές Διακοπές Πάσχα";
            if ((m === 6 && d >= 16) || m === 7 || m === 8 || (m === 9 && d <= 10)) return " \u2600\uFE0F Θερινές Σχολικές Διακοπές";
            return "";
        },
};
const MobileWeatherEngine = {
        cachedData: null,
        lastFetch: 0,
        inflight: null,
        fetchWithRetry: (window._ensurePeristasiWeather = (retries = 3) => {
            if (MobileWeatherEngine.cachedData && (Date.now() - MobileWeatherEngine.lastFetch < 1800000)) {
                return Promise.resolve(MobileWeatherEngine.cachedData);
            }
         const WEATHER_CACHE_KEY = 'dimper_weather_v3';
            try {
                const rawW = sessionStorage.getItem(WEATHER_CACHE_KEY);
                if (rawW) {
                    const parsedW = JSON.parse(rawW);
                    if (parsedW && (Date.now() - parsedW.ts < 1800000) && parsedW.data) {
                        MobileWeatherEngine.cachedData = parsedW.data;
                        MobileWeatherEngine.lastFetch = parsedW.ts;
                        window._peristasiWeatherRaw = parsedW.data;
                        return Promise.resolve(parsedW.data);
                    }
                }
            } catch (e) {}
         if (window._peristasiWeatherInflight) return window._peristasiWeatherInflight;
            if (MobileWeatherEngine.inflight) return MobileWeatherEngine.inflight;

            const attempt = async (left) => {
                try {
                    const response = await window._bgFetch(CONFIG.weather.url, {}, 7000);
                    if (!response.ok) throw new Error("HTTP error");
                    MobileWeatherEngine.cachedData = await response.json();
                    MobileWeatherEngine.lastFetch = Date.now();
                    window._peristasiWeatherRaw = MobileWeatherEngine.cachedData;
                    try { sessionStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ ts: MobileWeatherEngine.lastFetch, data: MobileWeatherEngine.cachedData })); } catch (e) {}
                    window.dispatchEvent(new Event("dimperWeatherSync"));
                    return MobileWeatherEngine.cachedData;
                } catch (error) {
                    if (error?.name === "AbortError" || window._isNavLeaving?.()) throw error;
                    if (left > 0) {
                        await new Promise(resolve => setTimeout(resolve, 2000));
                        return attempt(left - 1);
                    }
                    throw error;
                }
            };

          window._peristasiWeatherInflight = MobileWeatherEngine.inflight = attempt(retries).finally(() => {
                MobileWeatherEngine.inflight = null;
                window._peristasiWeatherInflight = null;
            });
            return MobileWeatherEngine.inflight;
        }),
      hourlyBars: ['', '', ''],
        weatherCodes: {
            0:"☀️", 1:"🌤️", 2:"⛅", 3:"☁️", 45:"🌫️", 48:"🌫️", 51:"🌦️", 53:"🌦️", 55:"🌧️",
            56:"🌧️", 57:"🌧️", 61:"🌧️", 63:"🌧️", 65:"🌧️", 66:"🌧️", 67:"🌧️", 71:"❄️",
            73:"❄️", 75:"❄️", 77:"❄️", 80:"🌦️", 81:"🌧️", 82:"🌧️", 85:"❄️", 86:"❄️",
            95:"⛈️", 96:"⛈️", 99:"⛈️"
        },
        isNonSchoolDay: (dDate) => {
            const dow = dDate.getDay();
            if (dow === 0 || dow === 6) return true;
            const m = dDate.getMonth() + 1, d = dDate.getDate();
            if ((m === 12 && d >= 24) || (m === 1 && d <= 7)) return true;
            if ((m === 6 && d >= 16) || m === 7 || m === 8 || (m === 9 && d <= 10)) return true;
            if (["1-30", "3-25", "5-1", "10-28", "11-17", "11-25"].includes(`${m}-${d}`)) return true;
            const easter = MobileDateEngine.getYearMeta(dDate.getFullYear()).easter;
            const diff = Utils.getDaysDiff(dDate, easter);
            return (diff >= -8 && diff <= 7) || diff === -48 || diff === 50;
        },
        getSmartDayIcon: (data, dayOffset, isOffDay) => {
            const codes = MobileWeatherEngine.weatherCodes;
            const baseIndex = dayOffset * 24;
            const nowHour = new Date().getHours();

            let startH = isOffDay ? 9 : 8;
            let endH = isOffDay ? 20 : 15;

            if (dayOffset === 0) {
                if (nowHour >= 15) {
                    startH = nowHour;
                    endH = Math.max(nowHour, 22);
                } else if (nowHour > startH) {
                    startH = nowHour;
                }
            }

            const snowSet = [71, 73, 75, 77, 85, 86];
            const stormSet = [95, 96, 99];
            const rainSet = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82];

            let hasSnow = false, hasStorm = false, heavyRain = 0, lightRain = 0;
            const dryCounts = {};

            for (let h = startH; h <= endH; h++) {
                const c = data.hourly.weather_code[baseIndex + h];
                if (c === undefined) continue;
                if (snowSet.includes(c)) hasSnow = true;
                else if (stormSet.includes(c)) hasStorm = true;
                else if (rainSet.includes(c)) {
                    if (codes[c] === "🌧️") heavyRain++; else lightRain++;
                } else {
                    const ic = codes[c] || "🌤️";
                    dryCounts[ic] = (dryCounts[ic] || 0) + 1;
                }
            }

            if (hasSnow) return "❄️";
            if (hasStorm) return "⛈️";
            if (heavyRain > 0 || lightRain > 0) return heavyRain >= lightRain ? "🌧️" : "🌦️";

            let bestIcon = "", bestCount = -1;
            for (const ic in dryCounts) {
                if (dryCounts[ic] >= bestCount) { bestCount = dryCounts[ic]; bestIcon = ic; }
            }
            return bestIcon || codes[data.hourly.weather_code[baseIndex + 12]] || "🌤️";
        },
      getHourlyBarHtml: (data, dayOffset, isOffDay) => {
            const codes = MobileWeatherEngine.weatherCodes;
            const baseIndex = dayOffset * 24;
            const now = new Date();
            const nowHour = now.getHours();
            const nowTotalMin = nowHour * 60 + now.getMinutes();
            const rainSet = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];
            const snowSet = [71, 73, 75, 77, 85, 86];

            let slots;
            if (dayOffset === 0 && ((!isOffDay && nowTotalMin >= 795) || (isOffDay && nowHour >= 15))) {
                slots = nowHour < 15
                    ? [[14, "14:00"], [16, "16:00"], [18, "18:00"], [20, "20:00"]]
                    : (nowHour < 17
                        ? [[15, "15:00"], [17, "17:00"], [19, "19:00"], [21, "21:00"]]
                        : [[17, "17:00"], [19, "19:00"], [21, "21:00"], [23, "23:00"]]);
          } else if (isOffDay) {
                slots = [[9, "09:00"], [13, "13:00"], [17, "17:00"], [21, "21:00"]];
            } else {
                slots = [[8, "08:00"], [10, "09:40"], [11, "11:30"], [13, "13:15", true]];
            }

            const sun = MobileWeatherEngine.getSunMinutes(data, dayOffset);

            return slots.map(([h, label, isEnd]) => {
                const code = data.hourly.weather_code[baseIndex + h];
                const temp = Math.round(data.hourly.temperature_2m[baseIndex + h]);
                const slotMin = h * 60;
                const isNightSlot = (slotMin + 15 >= sun.set || slotMin < sun.rise);
                let icon = codes[code] || "🌤️";
                if (isNightSlot) {
                    if (code === 0 || code === 1) icon = "🌙";
                    else if (code === 2) icon = "☁️";
                }
                let stateCls = "";
                if (snowSet.includes(code)) stateCls = " is-snow";
                else if (rainSet.includes(code)) stateCls = " is-rain";

                const timeHtml = isEnd ? `${label}<span class="eh-bag" aria-hidden="true">🎒</span>` : label;

                return `<div class="eort-hour-col${stateCls}">` +
                       `<span class="eh-time">${timeHtml}</span>` +
                       `<span class="eh-val"><span>${icon}</span><span>${temp}°</span></span>` +
                       `</div>`;
            }).join("");
        },
        getSunMinutes: (data, dayOffset) => {
            const sr = data.daily && data.daily.sunrise && data.daily.sunrise[dayOffset];
            const ss = data.daily && data.daily.sunset && data.daily.sunset[dayOffset];
            if (sr && ss && sr.includes('T') && ss.includes('T')) {
                const srP = sr.split('T')[1].split(':');
                const ssP = ss.split('T')[1].split(':');
                return { rise: (+srP[0]) * 60 + (+srP[1]), set: (+ssP[0]) * 60 + (+ssP[1]) };
            }
            const m = new Date().getMonth();
            const fbSet = [10, 11, 0, 1].includes(m) ? 18 : ([2, 9].includes(m) ? 19 : ([3, 8].includes(m) ? 20 : 21));
            return { rise: 360, set: fbSet * 60 };
        }
    };

const MobileUIEngine = {
        renderHeader: (suffix) => {
            const monthsShort = ['ΙΑΝ','ΦΕΒ','ΜΑΡ','ΑΠΡ','ΜΑΪ','ΙΟΥΝ','ΙΟΥΛ','ΑΥΓ','ΣΕΠ','ΟΚΤ','ΝΟΕ','ΔΕΚ'];
            const mainIcon = document.getElementById(`main-icon${suffix}`);
            const hMonth = mainIcon ? mainIcon.querySelector('.eort-icon-header') : null;
            const hIcon = document.getElementById(`dynamic-day-icon${suffix}`);
            const hDate = document.getElementById(`eort-date${suffix}`);
            const diffDays = Utils.getDaysDiff(MobileDateEngine.viewDate, MobileDateEngine.today);

            if(hMonth) hMonth.innerText = monthsShort[MobileDateEngine.m - 1];
            if(hIcon) hIcon.innerText = MobileDateEngine.d;
            if(mainIcon) {
                mainIcon.classList.toggle('is-returnable', diffDays !== 0);
                mainIcon.title = diffDays !== 0 ? "Επιστροφή στο Σήμερα" : "";
            }
            if(hDate) {
                let prefix = "";
                
                if (diffDays === 0) prefix = "Σήμερα, ";
                else if (diffDays === 1) prefix = "Αύριο, ";
                else if (diffDays === -1) prefix = "Χθες, ";
                else if (diffDays > 1) prefix = `Σε ${diffDays} μέρες, `;
                else if (diffDays < -1) prefix = `Πριν ${Math.abs(diffDays)} μέρες, `;
                
                const baseDateStr = MobileDateEngine.viewDate.toLocaleDateString('el-GR', { weekday: 'long', day: 'numeric', month: 'long' });
                
                if (Math.abs(diffDays) >= 5) {
                    hDate.innerHTML = `${prefix}${baseDateStr} <span class="return-to-today-badge">(↺)</span>`;
                    hDate.classList.add('is-returnable');
                    hDate.title = "Επιστροφή στο Σήμερα";
                } else {
                    hDate.innerHTML = prefix + baseDateStr; 
                    hDate.classList.remove('is-returnable');
                    hDate.title = "";
                }
            }
        },
        renderHolidays: (suffix) => {
            const worldDays = MobileHolidayEngine.getWorldDays();
            const wdDiv = document.getElementById(`eort-world-day${suffix}`);
            if(wdDiv) { wdDiv.innerHTML = worldDays.join(" / "); wdDiv.style.display = worldDays.length ? "block" : "none"; }

            const holidays = MobileHolidayEngine.getHolidays();
            const hDiv = document.getElementById(`eort-holiday${suffix}`);
            if(hDiv) { hDiv.innerHTML = holidays.join("<br>"); hDiv.style.display = holidays.length ? "block" : "none"; }

            const names = MobileHolidayEngine.getNames();
            const nDiv = document.getElementById(`eort-names${suffix}`);
            if(nDiv) {
                if (names) { nDiv.innerHTML = "<b>Γιορτάζουν:</b><br>" + names; nDiv.style.display = "block"; } 
                else { nDiv.style.display = "none"; }
            }

            const schoolStr = MobileHolidayEngine.getSchoolHolidays();
            const sDiv = document.getElementById(`eort-school${suffix}`);
            if(sDiv) { sDiv.innerText = schoolStr; sDiv.style.display = schoolStr ? "block" : "none"; }
        },
      renderWeather: async () => {
            try {
                const data = await MobileWeatherEngine.fetchWithRetry();
                const daysArr = ['Κυρ','Δευ','Τρι','Τετ','Πεμ','Παρ','Σαβ'];
                let wHtml = '';
                
                let bgClass = '', advisorHtml = '', advBorder = '', advBg = '', advDisplay = 'none';

                for(let i=0; i<3; i++) {
                    const dDate = new Date(MobileDateEngine.today);
                    dDate.setDate(dDate.getDate() + i);
                    const dName = (i===0) ? "Σήμερα" : (i===1 ? "Αύριο" : daysArr[dDate.getDay()]);
                    const baseIndex = i * 24;
                    const dayTemps = data.hourly.temperature_2m.slice(baseIndex, baseIndex + 24);
                    const maxTemp = Math.round(Math.max(...dayTemps));
                    const minTemp = Math.round(Math.min(...dayTemps));
                    
                  const isOffDay = MobileWeatherEngine.isNonSchoolDay(dDate);
                    let feelsLikeHour = isOffDay ? 13 : 8;
                    let feelsLikeText = isOffDay ? "Αίσθηση 1μμ" : "Αίσθηση 8πμ";

                    if (i === 0) {
                        feelsLikeHour = new Date().getHours();
                        feelsLikeText = "Αίσθηση";
                    }
                    const currentFeelsLike = Math.round(data.hourly.apparent_temperature[baseIndex + feelsLikeHour]); 
                    
                    const mainCode = MobileWeatherEngine.getSmartDayIcon(data, i, isOffDay);
                    MobileWeatherEngine.hourlyBars[i] = MobileWeatherEngine.getHourlyBarHtml(data, i, isOffDay);

                    if (i === 0) {
                        const now = new Date();
                        const currentHour = now.getHours();
                        const nowMin = currentHour * 60 + now.getMinutes();
                        const sunToday = MobileWeatherEngine.getSunMinutes(data, 0);
                        const isNight = (nowMin >= sunToday.set || nowMin < sunToday.rise);
                        const isGolden = Math.abs(nowMin - sunToday.rise) <= 30 || Math.abs(nowMin - sunToday.set) <= 30;
                        const currentCode = data.hourly.weather_code[currentHour];
                        const isSnowNow = [71,73,75,77,85,86].includes(currentCode);
                        const isRainNow = [51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(currentCode);
                        const isCloudNow = [3, 45, 48].includes(currentCode);

                        if (isSnowNow) bgClass = isNight ? 'bg-weather-night-snow' : 'bg-weather-snow';
                        else if (isRainNow) bgClass = isNight ? 'bg-weather-night-rain' : 'bg-weather-rain';
                        else if (isGolden && !isCloudNow) bgClass = 'bg-weather-dusk';
                        else if (isNight) bgClass = (isCloudNow || currentCode === 2) ? 'bg-weather-night-cloud' : 'bg-weather-night';
                        else if (isCloudNow) bgClass = 'bg-weather-cloud';
                        else bgClass = 'bg-weather-sun';

                        if (currentHour >= 2 && currentHour < 6) {
                            advDisplay = 'none';
                        } else {
                            let hasRain = false, hasSnow = false, checkTemp = 0;
                            let msg = "", icon = "";
                            
                            if (currentHour >= 6 && currentHour < 16) {
                                for (let h = 6; h <= 14; h++) {
                                    const code = data.hourly.weather_code[baseIndex + h];
                                    if ([51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(code)) hasRain = true;
                                    if ([71,73,75,77,85,86].includes(code)) hasSnow = true;
                                }
                                checkTemp = data.hourly.apparent_temperature[baseIndex + currentHour];

                                if (hasSnow) { icon = "⛄"; msg = "Προσοχή για χιόνι! Ντύσου σαν κρεμμύδι 🧅!"; advBorder = "#1e6cff"; advBg = "rgba(30, 108, 255, 0.1)"; } 
                                else if (hasRain) { icon = "☔"; msg = "Προσοχή για βροχή! Μην ξεχάσεις την ομπρέλα σου!"; advBorder = "#3b82f6"; advBg = "rgba(59, 130, 246, 0.1)"; } 
                                else if (checkTemp < 1) { icon = "🧣"; msg = "Έχει παγωνιά έξω! Σκούφος και γάντια απαραίτητα!"; advBorder = "#0ea5e9"; advBg = "rgba(14, 165, 233, 0.1)"; } 
                                else if (checkTemp > 26) { icon = "☀️"; msg = "Ζεστούλα έξω! Μην ξεχάσεις το παγούρι με το νερό σου!"; advBorder = "#f59e0b"; advBg = "rgba(245, 158, 11, 0.1)"; } 
                                else { icon = "🌤️"; msg = "Ιδανικός καιρός αυτή τη στιγμή για παιχνίδι!"; advBorder = "#10b981"; advBg = "rgba(16, 185, 129, 0.1)"; }
                           } else {
                                const tomorrowIndex = (currentHour >= 16) ? baseIndex + 24 : baseIndex;
                                const textDay = (currentHour < 6) ? "Το πρωί" : "Αύριο";

                                for (let h = 6; h <= 14; h++) {
                                    const code = data.hourly.weather_code[tomorrowIndex + h];
                                    if ([51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(code)) hasRain = true;
                                    if ([71,73,75,77,85,86].includes(code)) hasSnow = true;
                                }

                                // ΝΕΟ: Έλεγχος αν από τις 8:00 μέχρι τις 15:00 η θερμοκρασία ξεπεράσει τους 25
                                let willBeHot = false;
                                for (let h = 8; h <= 15; h++) {
                                    if (data.hourly.apparent_temperature[tomorrowIndex + h] > 26) {
                                        willBeHot = true;
                                        break; // Μόλις βρει ότι περνάει τους 25, σταματάει το ψάξιμο
                                    }
                                }

                                checkTemp = data.hourly.apparent_temperature[tomorrowIndex + 8]; // Το κρατάμε για τον έλεγχο του κρύου στις 08:00

                                if (hasSnow) { icon = "⛄"; msg = `${textDay} περιμένουμε χιόνι! Ετοίμασε ζεστά ρούχα 🧅!`; advBorder = "#1e6cff"; advBg = "rgba(30, 108, 255, 0.1)"; } 
                                else if (hasRain) { icon = "☔"; msg = `${textDay} δίνει βροχή! Μην ξεχάσεις την ομπρέλα σου!`; advBorder = "#3b82f6"; advBg = "rgba(59, 130, 246, 0.1)"; } 
                                else if (checkTemp < 1) { icon = "🧣"; msg = `${textDay === "Το πρωί" ? "Σήμερα" : "Αύριο"} το πρωί θα έχει παγωνιά! Ετοίμασε σκούφο/γάντια!`; advBorder = "#0ea5e9"; advBg = "rgba(14, 165, 233, 0.1)"; } 
                                else if (willBeHot) { icon = "☀️"; msg = `${textDay} θα κάνει ζέστη! Μην ξεχάσεις το παγούρι σου!`; advBorder = "#f59e0b"; advBg = "rgba(245, 158, 11, 0.1)"; } 
                                else { icon = "🌤️"; msg = `${textDay} φαίνεται ιδανικός καιρός για παιχνίδι!`; advBorder = "#10b981"; advBg = "rgba(16, 185, 129, 0.1)"; }
                            }
                            
                            advisorHtml = `<span class="smart-advisor-icon">${icon}</span> <div class="smart-advisor-text">${msg}</div>`;
                            advDisplay = 'flex';
                        }
                    }

                  wHtml += `
                        <div class="c-day-card ${i===0 ? 'is-selected' : ''}" data-day-idx="${i}">
                            <span class="c-day-name">${dName}</span>
                            <span class="c-day-icon">${mainCode}</span>
                            <div class="c-day-temps"><span class="c-max">${maxTemp}°</span> <span>${minTemp}°</span></div>
                            <div class="c-day-feels">${feelsLikeText}: <span>${currentFeelsLike}°</span></div>
                        </div>`;
                }

               const liveTempRaw = (data.current && typeof data.current.temperature_2m === 'number')
                    ? data.current.temperature_2m
                    : data.hourly.temperature_2m[new Date().getHours()];
                const liveTemp = Math.round(liveTempRaw);

                ['', '-mobile'].forEach(suffix => {
                    const tagEl = document.getElementById(`hub-weather-tag${suffix}`);
                    if (tagEl && !isNaN(liveTemp)) {
                        tagEl.innerHTML = `<span>📍</span><span>Περίσταση</span><span class="hub-live-dot" aria-hidden="true"></span><span class="hub-live-temp">${liveTemp}°</span>`;
                    }

                    const container = document.getElementById(`hub-weather-container${suffix}`);
                    if(container) container.innerHTML = wHtml;

                  const hourlyBar = document.getElementById(`hub-hourly-bar${suffix}`);
                    if (hourlyBar) {
                        hourlyBar.innerHTML = MobileWeatherEngine.hourlyBars[0] || '';
                        hourlyBar.setAttribute('data-day', '0');
                        hourlyBar.style.display = 'grid';
                    }

                    const widgetBox = document.getElementById(`eortologio-widget-box${suffix}`);
                    if (widgetBox && bgClass) {
                        widgetBox.classList.remove(
                            'bg-weather-sun', 'bg-weather-dusk', 'bg-weather-cloud',
                            'bg-weather-rain', 'bg-weather-snow', 'bg-weather-night',
                            'bg-weather-night-cloud', 'bg-weather-night-rain', 'bg-weather-night-snow'
                        );
                        widgetBox.classList.add(bgClass);
                    }

                    const advisorBox = document.getElementById(suffix === '-mobile' ? 'smart-weather-advisor-mobile' : 'smart-weather-advisor');
                    if (advisorBox) {
                        advisorBox.innerHTML = advisorHtml;
                        advisorBox.style.borderLeftColor = advBorder;
                        advisorBox.style.background = advBg;
                        advisorBox.style.display = advDisplay;
                    }
                });

         } catch (error) {
                if (error?.name === "AbortError" || window._isNavLeaving?.()) return;
                ['', '-mobile'].forEach(suffix => {
                    const container = document.getElementById(`hub-weather-container${suffix}`);
                    if (container) container.innerHTML = "<div style='font-size:10px;color:#888;width:100%;text-align:center;'>Η υπηρεσία καιρού είναι προσωρινά μη διαθέσιμη.</div>";
                    const hourlyBar = document.getElementById(`hub-hourly-bar${suffix}`);
                    if (hourlyBar) hourlyBar.style.display = 'none';
                });
            }
        },
        renderAll: () => {
            ['', '-mobile'].forEach(suffix => {
                if (document.getElementById(`eortologio-widget-box${suffix}`)) {
                    MobileUIEngine.renderHeader(suffix);
                    MobileUIEngine.renderHolidays(suffix);
                }
            });
          
        }
    };
// --- ΝΕΟ: ΜΗΧΑΝΗ ΑΝΑΖΗΤΗΣΗΣ (MOBILE) ---
  // --- ΝΕΟ: ΜΗΧΑΝΗ ΑΝΑΖΗΤΗΣΗΣ (<2.5ms Build, 1 Date Object, 0 Intl Calls) ---
    const EORT_MONTHS_GEN = ["Ιανουαρίου", "Φεβρουαρίου", "Μαρτίου", "Απριλίου", "Μαΐου", "Ιουνίου", "Ιουλίου", "Αυγούστου", "Σεπτεμβρίου", "Οκτωβρίου", "Νοεμβρίου", "Δεκεμβρίου"];
    const EORT_MONTHS_NORM = ["ιανουαριου", "φεβρουαριου", "μαρτιου", "απριλιου", "μαιου", "ιουνιου", "ιουλιου", "αυγουστου", "σεπτεμβριου", "οκτωβριου", "νοεμβριου", "δεκεμβριου"];

    const MobileSearchEngine = {
        index: [],
        isBuiltForYear: null,
        normalize: (str) => str ? str.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ") : "",
        buildIndex: () => {
            const today = MobileDateEngine.today;
            const startY = today.getFullYear(), startM = today.getMonth(), startD = today.getDate();
            const todayKey = `${startY}-${startM + 1}-${startD}`;
            if (MobileSearchEngine.isBuiltForYear === todayKey) return;

            const savedViewMs = MobileDateEngine.viewDate.getTime();
            const totalDays = Utils.getDaysDiff(new Date(startY + 1, startM, startD), new Date(startY, startM, startD));
            const out = new Array(totalDays);
            const cursor = new Date(startY, startM, startD, 12, 0, 0, 0);

            let activeY = -1;
            let ym = null;
            let diffEaster = 0;

            for (let i = 0; i < totalDays; i++) {
                if (i > 0) cursor.setDate(cursor.getDate() + 1);
                const y = cursor.getFullYear();
                const mIdx = cursor.getMonth();
                const m = mIdx + 1;
                const d = cursor.getDate();
                const k = `${m}-${d}`;

                if (y !== activeY) {
                    activeY = y;
                    ym = MobileDateEngine.getYearMeta(y);
                    diffEaster = Utils.getDaysDiff(cursor, ym.easter);
                } else {
                    diffEaster++;
                }

                MobileDateEngine.y = y;
                MobileDateEngine.m = m;
                MobileDateEngine.d = d;
                MobileDateEngine.dateKey = k;
                MobileDateEngine.easter = ym.easter;
                MobileDateEngine.diffFromEaster = diffEaster;
                MobileDateEngine.isLeapYear = ym.isLeapYear;
                MobileDateEngine.isGeorgeMoved = ym.isGeorgeMoved;
                MobileDateEngine.isMarkMoved = ym.isMarkMoved;
                MobileDateEngine.movableDays = {
                    isSleepDay: k === ym.sleepKey,
                    isStorytellingDay: k === ym.storyKey,
                    isMotherDay: k === ym.motherKey,
                    isFatherDay: k === ym.fatherKey,
                    isSaferInternetDay: k === ym.saferNetKey,
                    isSmileDay: k === ym.smileKey,
                    isTrafficVictimsDay: k === ym.trafficKey,
                    isVetDay: k === ym.vetKey,
                    isProgrammerDay: k === ym.progKey,
                    isCoastalCleanup: k === ym.coastKey,
                    isResearchersNight: k === ym.resNightKey,
                    isBirdwatch: k === ym.birdKey1 || k === ym.birdKey2,
                    isHabitatArchDay: k === ym.habKey,
                    isSightDay: k === ym.sightKey,
                    isPhilosophyDay: k === ym.philKey,
                    isBuyNothingDay: k === ym.buyNoKey,
                    isMaritimeDay: k === ym.maritimeKey,
                    isLighthouseDay: k === ym.lightKey,
                    isHospiceDay: k === ym.hospiceKey,
                    isNoiseDay: k === ym.noiseKey,
                    isMarriageDay: k === ym.marriageKey,
                    isMigratoryBirdDay: k === ym.migKey1 || k === ym.migKey2,
                    isMacedonianStruggle: k === ym.macKey,
                    isSummerTime: k === ym.sumTimeKey,
                    isWinterTime: k === ym.winTimeKey
                };

                const terms = [];
                const names = MobileHolidayEngine.getNames(); if (names) terms.push(names);
                const hols = MobileHolidayEngine.getHolidays(); if (hols.length) terms.push(...hols);
                const wds = MobileHolidayEngine.getWorldDays(); if (wds.length) terms.push(...wds);

                let rawText = terms.join(" | ");
                if (rawText.includes("<")) rawText = rawText.replace(/<[^>]+>/g, "");
                rawText = rawText.trim();

                const yearSuffix = y !== startY ? ` ${y}` : "";
                const displayDateStr = `${d} ${EORT_MONTHS_GEN[mIdx]}${yearSuffix}`;

                out[i] = {
                    ts: cursor.getTime(),
                    displayDate: displayDateStr,
                    rawText: rawText || "Χωρίς ιδιαίτερες εορτές",
                    searchKey: `${d} ${EORT_MONTHS_NORM[mIdx]}${yearSuffix} ${rawText ? MobileSearchEngine.normalize(rawText) : ""}`
                };
            }

            MobileSearchEngine.index = out;
            MobileDateEngine.viewDate = new Date(savedViewMs);
            MobileDateEngine.init(true);
            MobileSearchEngine.isBuiltForYear = DataEngine.loaded ? todayKey : null;
        },
     _seg: (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function")
            ? new Intl.Segmenter("el", { granularity: "grapheme" })
            : null,
      _escHtml: (s) => String(s || "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])),
      splitGraphemes: (str) => {
            const s = String(str || "");
            if (!s) return [];
            if (MobileSearchEngine._seg) return Array.from(MobileSearchEngine._seg.segment(s), x => x.segment);
            return s.match(/[\u{1F1E6}-\u{1F1FF}]{2}|[\p{Extended_Pictographic}\p{Emoji_Presentation}](?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D[\p{Extended_Pictographic}\p{Emoji_Presentation}](?:\uFE0F|\p{Emoji_Modifier})?)*|.[\u0300-\u036f\uFE0E\uFE0F\u20E3]*/gsu) || [];
      },
      formatSnippet: (rawText, rawQuery) => {
            const graphemes = MobileSearchEngine.splitGraphemes(rawText);
            const MAX_G = 52;
            if (!graphemes.length) return "";

            let normFull = "";
            const normToGraph = [];
            for (let i = 0; i < graphemes.length; i++) {
                const ng = MobileSearchEngine.normalize(graphemes[i]);
                for (let c = 0; c < ng.length; c++) {
                    normFull += ng[c];
                    normToGraph.push(i);
                }
            }

            const words = MobileSearchEngine.normalize(rawQuery)
                .split(/\s+/)
                .filter(Boolean)
                .sort((a, b) => b.length - a.length);

            let gHitStart = -1, gHitEnd = -1;
            for (let w = 0; w < words.length; w++) {
                const pos = normFull.indexOf(words[w]);
                if (pos !== -1) {
                    gHitStart = normToGraph[pos];
                    gHitEnd = normToGraph[pos + words[w].length - 1] + 1;
                    break;
                }
            }

            let winStart = 0;
            let winEnd = graphemes.length;

            if (graphemes.length > MAX_G) {
                if (gHitStart === -1 || gHitEnd <= MAX_G - 3) {
                    winStart = 0;
                    winEnd = MAX_G;
                } else {
                    winStart = Math.max(0, gHitStart - 14);
                    for (let k = winStart; k < gHitStart; k++) {
                        if (/[,|·]/.test(graphemes[k])) {
                            winStart = k + 1;
                            while (winStart < gHitStart && graphemes[winStart] === " ") winStart++;
                            break;
                        }
                    }
                    winEnd = Math.min(graphemes.length, winStart + MAX_G);
                    if (winEnd < gHitEnd) winEnd = Math.min(graphemes.length, gHitEnd + 6);
                    if (winEnd === graphemes.length) winStart = Math.max(0, winEnd - MAX_G);
                }

                if (winEnd < graphemes.length) {
                    const minEnd = gHitEnd > 0 ? Math.max(gHitEnd, winEnd - 10) : winEnd - 10;
                    for (let k = winEnd; k >= minEnd; k--) {
                        if (/[\s,|·]/.test(graphemes[k])) {
                            winEnd = k;
                            while (winEnd > minEnd && /[\s,|·]/.test(graphemes[winEnd - 1])) winEnd--;
                            break;
                        }
                    }
                }
            }

            const esc = MobileSearchEngine._escHtml;
            const prefix = winStart > 0 ? "…" : "";
            const suffix = winEnd < graphemes.length ? "…" : "";

            if (gHitStart >= winStart && gHitEnd <= winEnd && gHitStart < gHitEnd) {
                const before = esc(graphemes.slice(winStart, gHitStart).join(""));
                const match = esc(graphemes.slice(gHitStart, gHitEnd).join(""));
                const after = esc(graphemes.slice(gHitEnd, winEnd).join(""));
                return `${prefix}${before}<strong class="eort-res-hl">${match}</strong>${after}${suffix}`;
            }
            return `${prefix}${esc(graphemes.slice(winStart, winEnd).join(""))}${suffix}`;
      },
      search: (query) => {
            const q = MobileSearchEngine.normalize(query);
            if (!q || q.length < 2) return [];
            
            const words = q.split(/\s+/).filter(word => word.length > 0);
            if (words.length === 0) return [];
            
            MobileSearchEngine.buildIndex();
            return MobileSearchEngine.index.filter(item => 
                words.every(w => item.searchKey.includes(w))
            ).slice(0, 8);
        }
    };
   const MobileAppController = {
        init: async () => {
            const hasMobile = document.getElementById("eortologio-widget-box-mobile");
            const hasPC = document.getElementById("eortologio-widget-box");
            if (!hasMobile && !hasPC) return;

            MobileDateEngine.init();
            ['', '-mobile'].forEach(suffix => {
                if (document.getElementById(`eortologio-widget-box${suffix}`)) {
                    MobileUIEngine.renderHeader(suffix);
                }
            });
            MobileUIEngine.renderWeather();

          await DataEngine.fetchData();
            ['', '-mobile'].forEach(suffix => {
                if (document.getElementById(`eortologio-widget-box${suffix}`)) {
                    MobileUIEngine.renderHolidays(suffix);
                }
            });
            let isAnimating = false;
            const animateToDate = (targetDate) => {
                if (isAnimating) return;
                const diff = Utils.getDaysDiff(targetDate, MobileDateEngine.viewDate);
                if (diff === 0) return;
                isAnimating = true;

                const outClass = diff > 0 ? 'anim-slide-out-left' : 'anim-slide-out-right';
                const inClass = diff > 0 ? 'anim-slide-in-right' : 'anim-slide-in-left';

                ['', '-mobile'].forEach(suffix => {
                    const eortBox = document.getElementById(`eortologio-widget-box${suffix}`);
                    if (!eortBox) return;
                    const elements = eortBox.querySelectorAll(`#eort-date${suffix}, .info-box`);
                    elements.forEach(el => {
                        el.classList.remove('anim-slide-in-right', 'anim-slide-in-left', 'anim-slide-out-left', 'anim-slide-out-right');
                        if (el.style.display !== 'none' || el.id === `eort-date${suffix}`) el.classList.add(outClass);
                    });
                });

              setTimeout(() => {
                    const prevRealDay = MobileDateEngine.today.getDate();
                    MobileDateEngine.viewDate = new Date(targetDate);
                    MobileDateEngine.init();
                    if (MobileSearchEngine.isBuiltForYear !== null) MobileSearchEngine.buildIndex();
                    MobileUIEngine.renderAll();
                    if (MobileDateEngine.today.getDate() !== prevRealDay) MobileUIEngine.renderWeather();

                    ['', '-mobile'].forEach(suffix => {
                        const eortBox = document.getElementById(`eortologio-widget-box${suffix}`);
                        if (!eortBox) return;
                        const elements = eortBox.querySelectorAll(`#eort-date${suffix}, .info-box`);
                        elements.forEach(el => {
                            el.classList.remove(outClass);
                            if (el.style.display !== 'none' || el.id === `eort-date${suffix}`) el.classList.add(inClass);
                        });
                    });
                    isAnimating = false;
                }, 250); 
            };

            const animateAndChangeDay = (offset) => {
                const target = new Date(MobileDateEngine.viewDate);
                target.setDate(target.getDate() + offset);
                animateToDate(target);
            };

            ['', '-mobile'].forEach(suffix => {
                const eortBox = document.getElementById(`eortologio-widget-box${suffix}`);
                if (!eortBox) return;
                
                const searchPrefix = suffix === '-mobile' ? 'mob' : 'pc';
                const searchBox = document.getElementById(`${searchPrefix}-eort-search-box`);
                const searchIcon = document.getElementById(`${searchPrefix}-eort-search-icon`);
                const searchInput = document.getElementById(`${searchPrefix}-eort-search-input`);
                const searchResults = document.getElementById(`${searchPrefix}-eort-search-results`);
                const groupWrap = eortBox.querySelector('.eort-date-search-group');

                const revealSearch = () => {
                    if (searchBox && searchBox.style.display !== 'flex') {
                        searchBox.style.display = 'flex';
                    }
                };

                const prevBtn = document.getElementById(`eort-prev-day${suffix}`);
                const nextBtn = document.getElementById(`eort-next-day${suffix}`);
                if (prevBtn) prevBtn.addEventListener('click', () => { revealSearch(); animateAndChangeDay(-1); });
                if (nextBtn) nextBtn.addEventListener('click', () => { revealSearch(); animateAndChangeDay(1); });

              const mainIconEl = document.getElementById(`main-icon${suffix}`);
                if (mainIconEl) {
                    mainIconEl.addEventListener('click', () => {
                        if (mainIconEl.classList.contains('is-returnable')) animateToDate(MobileDateEngine.today);
                    });
                }

                const dateEl = document.getElementById(`eort-date${suffix}`);
                if (dateEl) {
                    dateEl.addEventListener('click', () => {
                        if (dateEl.classList.contains('is-returnable')) animateToDate(MobileDateEngine.today);
                    });
                }

             // Swipes (Με προστασία pinch-zoom & πεδίου αναζήτησης)
                let touchStartX = null, touchStartY = 0;
                eortBox.addEventListener('touchstart', (e) => {
                    if ((e.touches && e.touches.length > 1) || e.target.closest('.eort-search-box')) {
                        touchStartX = null;
                        return;
                    }
                    touchStartX = e.changedTouches[0].screenX;
                    touchStartY = e.changedTouches[0].screenY;
                }, { passive: true });
                
               eortBox.addEventListener('touchend', (e) => {
                    if (touchStartX === null || (e.touches && e.touches.length > 0) || e.target.closest('.eort-search-box')) return;
                    const diffX = touchStartX - e.changedTouches[0].screenX;
                    const diffY = touchStartY - e.changedTouches[0].screenY;
                    touchStartX = null;
                    if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY) * 1.5) {
                        revealSearch();
                        if (diffX > 0) animateAndChangeDay(1); else animateAndChangeDay(-1); 
                    }
                }, { passive: true });

                // Search
            // Search
                if (searchIcon && searchInput && searchResults) {
                  searchIcon.addEventListener('click', (e) => {
                        e.stopPropagation();
                        searchBox.classList.toggle('active');
                        if (searchBox.classList.contains('active')) {
                            if (groupWrap) groupWrap.classList.add('searching');
                            searchInput.focus();
                            setTimeout(() => {
                                if (!searchBox.classList.contains('active')) return;
                                const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 50));
                                idle(() => MobileSearchEngine.buildIndex());
                            }, 320);
                        } else {
                            searchInput.value = ''; searchInput.blur();
                            searchResults.classList.remove('show');
                            if (groupWrap) groupWrap.classList.remove('searching');
                        }
                    });

                searchInput.addEventListener('input', (e) => {
                        const qVal = e.target.value;
                        const res = MobileSearchEngine.search(qVal);
                        if (qVal.length >= 2) {
                            if (res.length > 0) {
                              searchResults.innerHTML = res.map(r => 
                                    `<div class="search-res-item" data-time="${r.ts}">
                                        <span class="search-res-date">${r.displayDate}</span>
                                        ${MobileSearchEngine.formatSnippet(r.rawText, qVal)}
                                    </div>`
                                ).join('');
                            } else {
                                searchResults.innerHTML = '<div class="search-res-item" style="color:#888; pointer-events:none;">Δεν βρέθηκε κάτι...</div>';
                            }
                            searchResults.classList.add('show');
                        } else {
                            searchResults.classList.remove('show');
                        }
                    });

                    searchResults.addEventListener('click', (e) => {
                        const item = e.target.closest('.search-res-item');
                        if (item && item.getAttribute('data-time')) {
                            const targetDate = new Date(parseInt(item.getAttribute('data-time')));
                            searchBox.classList.remove('active');
                            searchInput.value = ''; searchInput.blur();
                            searchResults.classList.remove('show');
                            if (groupWrap) groupWrap.classList.remove('searching');
                            animateToDate(targetDate); 
                        }
                    });

                 } // Κλείσιμο if (searchIcon && searchInput && searchResults)

              const wContainer = document.getElementById(`hub-weather-container${suffix}`);
                const wHourlyBar = document.getElementById(`hub-hourly-bar${suffix}`);
                if (wContainer && wHourlyBar) {
                    wContainer.addEventListener('click', (e) => {
                        const card = e.target.closest('.c-day-card');
                        if (!card) return;
                        const idx = parseInt(card.getAttribute('data-day-idx'), 10);
                        if (isNaN(idx) || !MobileWeatherEngine.hourlyBars[idx]) return;
                        wContainer.querySelectorAll('.c-day-card').forEach(c => c.classList.remove('is-selected'));
                        card.classList.add('is-selected');
                        wHourlyBar.setAttribute('data-day', String(idx));
                        wHourlyBar.innerHTML = MobileWeatherEngine.hourlyBars[idx];
                    });
                }
            }); // <-- Εδώ κλείνει οριστικά η λούπα forEach!

            // --- ΚΑΘΟΛΙΚΟ ΚΛΕΙΣΙΜΟ ΑΝΑΖΗΤΗΣΗΣ (Τρέχει μόνο 1 Φορά για όλα) ---
            const closeAllSearches = () => {
                ['mob', 'pc'].forEach(pref => {
                    const sBox = document.getElementById(`${pref}-eort-search-box`);
                    const sInput = document.getElementById(`${pref}-eort-search-input`);
                    const sResults = document.getElementById(`${pref}-eort-search-results`);
                    if (sBox && sBox.classList.contains('active')) {
                        sBox.classList.remove('active');
                        if (sInput) { sInput.value = ''; sInput.blur(); }
                        if (sResults) sResults.classList.remove('show');
                    }
                });
                document.querySelectorAll('.eort-date-search-group').forEach(g => g.classList.remove('searching'));
            };

           const mobSearchBoxRef = document.getElementById('mob-eort-search-box');
            const pcSearchBoxRef = document.getElementById('pc-eort-search-box');
            const hasOpenEortSearch = () => Boolean(
                mobSearchBoxRef?.classList.contains('active') || pcSearchBoxRef?.classList.contains('active')
            );

            // Κλείνει την αναζήτηση όταν πατήσεις εκτός (0 κόστος όταν είναι κλειστή)
            document.addEventListener('click', (e) => {
                if (!hasOpenEortSearch()) return;
                const isInside = e.target.closest('#mob-eort-search-box') || e.target.closest('#pc-eort-search-box');
                const isIcon = e.target.closest('#mob-eort-search-icon') || e.target.closest('#pc-eort-search-icon');
                if (!isInside && !isIcon) closeAllSearches();
            }, { passive: true });

            // Κλείνει την αναζήτηση αν πατήσεις ESC (Προσθήκη για το PC)
            document.addEventListener('keydown', (e) => {
                if (e.key === "Escape" && hasOpenEortSearch()) closeAllSearches();
            });
        }
    };

const bootEortologio = () => runAfterLibCss(() => {
        const mobBox = document.getElementById("eortologio-widget-box-mobile");
        const pcBox = document.getElementById("eortologio-widget-box");
        if (!mobBox && !pcBox) return;
        if (document.getElementById("premium-lib-container")) {
            const target = pcBox || mobBox;
            if (target && target.offsetParent === null) {
                if ("ResizeObserver" in window) {
                    const ro = new ResizeObserver(() => {
                        if (target.offsetParent !== null) {
                            ro.disconnect();
                            MobileAppController.init();
                        }
                    });
                    ro.observe(target);
                }
                return;
            }
        }
        if (pcBox && window.innerWidth > 768) {
            MobileAppController.init();
        } else {
            observeNearStable([mobBox, pcBox].filter(Boolean), MobileAppController.init, "300px");
        }
    });

   if (window.innerWidth <= 768) {
        scheduleBelowFold(bootEortologio);
    } else if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bootEortologio, { once: true });
    } else {
        bootEortologio();
    }
})();


;(() => {
    "use strict";
// HMEROLO
   const CONFIG = Object.freeze({
       feedUrl: 'https://dimperist.blogspot.com/feeds/posts/summary?alt=json&max-results=500',
       quotesJsonUrl: 'https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/hmeroquotes1.json',
       tooltipDelay: 200 
    });

  const Utils = {
        cleanTitle: (rawStr) => {
            if (!rawStr) return 'Χωρίς τίτλο';
            return rawStr.replace(/&laquo;|&#171;|\u00C2\u00AB|\u00A4\u00C3/g, '«').replace(/&raquo;|&#187;|\u00C2\u00BB|\u00A5\u00C3/g, '»').replace(/&ldquo;|&rdquo;|&#8220;|&#8221;|&quot;/g, '"').replace(/&lsquo;|&rsquo;|&#8216;|&#8217;|&#39;/g, "'").replace(/&#183;|&middot;/g, '·').replace(/&ndash;|&#8211;/g, '-').replace(/&mdash;|&#8212;/g, '—').replace(/&amp;/g, '&').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/&nbsp;/g, ' ').trim();
        },
        getQuote: () => {
            if (!DataEngine.quotesArray || DataEngine.quotesArray.length === 0) return "Μια υπέροχη μέρα σε περιμένει!";
            let used = [];
            try { used = JSON.parse(localStorage.getItem('usedQuotes')) || []; } catch(e) {}
            if (!Array.isArray(used)) used = [];
            if (used.length >= DataEngine.quotesArray.length) used = [];
            const usedSet = new Set(used);
            const available = [];
            for (let i = 0; i < DataEngine.quotesArray.length; i++) {
                if (!usedSet.has(i)) available.push(i);
            }
            if (available.length === 0) {
                used = [];
                for (let i = 0; i < DataEngine.quotesArray.length; i++) available.push(i);
            }
            const randomIndex = available[Math.floor(Math.random() * available.length)];
            used.push(randomIndex);
            try { localStorage.setItem('usedQuotes', JSON.stringify(used)); } catch(e) {}
            return DataEngine.quotesArray[randomIndex];
        },
      _todayVal: '',
        _todayTs: 0,
        getTodayStr: () => {
            const now = Date.now();
            if (now - Utils._todayTs < 10000 && Utils._todayVal) return Utils._todayVal;
            Utils._todayTs = now;
            const d = new Date(now);
            Utils._todayVal = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            return Utils._todayVal;
        },

     _easterCache: {},
        getOrthodoxEaster: (year) => {
            if (Utils._easterCache[year]) return Utils._easterCache[year];
            const a = year % 4;
            const b = year % 7;
            const c = year % 19;
            const d = (19 * c + 15) % 30;
            const e = (2 * a + 4 * b - d + 34) % 7;
            const month = Math.floor((d + e + 114) / 31);
            const day = ((d + e + 114) % 31) + 1;
            const easter = new Date(year, month - 1, day);
            easter.setDate(easter.getDate() + 13);
            Utils._easterCache[year] = easter;
            return easter;
        },

_landmarkCache: {},
        getLandmarkIcon: (date) => {
            const y = date.getFullYear();
            const m = date.getMonth() + 1;
            const d = date.getDate();
            const ck = `${y}-${m}-${d}`;
            if (ck in Utils._landmarkCache) return Utils._landmarkCache[ck];
            
            let events = []; 

           // Σταθερές Εορτές 
           if (m === 1 && d === 1) events.push({ icon: '🎆', name: 'Πρωτοχρονιά' });
            if (m === 1 && d === 6) events.push({ icon: '💧', name: 'Άγια Θεοφάνια' });
            if (m === 1 && d === 7) events.push({ icon: '🪔', name: 'Αγίου Ιωάννου Προδρόμου' });
            if (m === 1 && d === 30) events.push({ icon: '📖', name: 'Τριών Ιεραρχών' });
            if (m === 3 && d === 25) events.push({ icon: '🇬🇷', name: '25η Μαρτίου' });
            if (m === 5 && d === 1) events.push({ icon: '🌸', name: 'Εργατική Πρωτομαγιά' });
            if (m === 6 && d === 29) events.push({ icon: '🔑', name: 'Αποστόλων Πέτρου και Παύλου' });
          if (m === 6 && d === 30) events.push({ icon: '📜', name: 'Σύναξις Αγίων 12 Αποστόλων' });
            if (m === 7 && d === 1) events.push({ icon: '⚕️', name: 'Αγίων Αναργύρων (Κοσμά & Δαμιανού)' });
            if (m === 7 && d === 20) events.push({ icon: '⚡', name: 'Προφήτου Ηλιού' });
           if (m === 7 && d === 26) events.push({ icon: '👁️', name: 'Αγίας Παρασκευής' });
           if (m === 7 && d === 28) events.push({ icon: '🍎', name: 'Αγίας Ειρήνης Χρυσοβαλάντου' });
            if (m === 8 && d === 6) events.push({ icon: '☀️', name: 'Μεταμόρφωση του Σωτήρος' });
            if (m === 8 && d === 15) events.push({ icon: '⛪', name: 'Δεκαπενταύγουστος' });
            if (m === 9 && d === 8) events.push({ icon: '🌸', name: 'Γενέθλιον της Θεοτόκου' });
            if (m === 10 && d === 28) events.push({ icon: '🇬🇷', name: '28η Οκτωβρίου' });
            if (m === 11 && d === 17) events.push({ icon: '🕊️', name: '17η Νοεμβρίου' });
            if (m === 12 && d === 18) events.push({ icon: '🐾', name: 'Άγιος Μόδεστος' });
            if (m === 12 && d === 25) events.push({ icon: '🎄', name: 'Χριστούγεννα' });

            // Κινητές Εορτές
           const easter = Utils.getOrthodoxEaster(y);
const utcDate = Date.UTC(y, m - 1, d);
const utcEaster = Date.UTC(easter.getFullYear(), easter.getMonth(), easter.getDate());
const daysDiff = Math.round((utcDate - utcEaster) / (1000 * 60 * 60 * 24));

if (daysDiff === -59) events.push({ icon: '🥩', name: 'Τσικνοπέμπτη' });
if (daysDiff === -48) events.push({ icon: '🪁', name: 'Καθαρά Δευτέρα' });
if (daysDiff === -8)  events.push({ icon: '🌱', name: 'Σάββατο του Λαζάρου' });
 if (daysDiff === -7) events.push({ icon: '🌿', name: 'Κυριακή των Βαΐων' });
if (daysDiff === 0)   events.push({ icon: '🕯️', name: 'Κυριακή του Πάσχα' });
if (daysDiff === 5)   events.push({ icon: '⛪', name: 'Ζωοδόχου Πηγής' });
if (daysDiff === 7)   events.push({ icon: '☝️', name: 'Κυριακή του Θωμά' });
if (daysDiff === 50)  events.push({ icon: '🌿', name: 'Αγίου Πνεύματος' });

          
       const res = events.length > 0
                ? { icon: events.map(e => e.icon).join(''), name: events.map(e => e.name).join(' & ') }
                : null;
            Utils._landmarkCache[ck] = res;
            return res;
        },

        _holidayCache: {},
        getHolidayInfo: (date) => {
            const y = date.getFullYear();
            const m = date.getMonth() + 1;
            const d = date.getDate();
            const ck = `${y}-${m}-${d}`;
            if (ck in Utils._holidayCache) return Utils._holidayCache[ck];
            const dayOfWeek = date.getDay();

          // --- Βοηθητική συνάρτηση: Υπολογίζει αν πέφτει Σ/Κ και επιστρέφει την Παρασκευή ---
            const getCelebDay = (month, targetDay) => {
                const wd = new Date(y, month - 1, targetDay).getDay();
                if (wd === 6) return targetDay - 1; // Αν Σάββατο, πάει Παρασκευή (-1 μέρα)
                if (wd === 0) return targetDay - 2; // Αν Κυριακή, πάει Παρασκευή (-2 μέρες)
                return targetDay; // Αλλιώς (Καθημερινή) μένει στην κανονική της μέρα!
            };

          const computeHol = () => {
                if (m === 10 && d === 28) return '28η Οκτωβρίου (Εθνική Εορτή)';
                if (m === 12 && d === 18) return 'Εορτασμός Αγίου Μοδέστου';
                if (m === 3 && d === 25) return '25η Μαρτίου (Εθνική Εορτή)';
                if (m === 5 && d === 1)  return 'Εργατική Πρωτομαγιά';

                if (m === 3 && d === getCelebDay(3, 24)) return 'Σχολική Γιορτή 25ης Μαρτίου';
                if (m === 10 && d === getCelebDay(10, 27)) return 'Σχολική Γιορτή 28ης Οκτωβρίου';
                if (m === 11 && d === getCelebDay(11, 17)) return '17η Νοεμβρίου (Σχολική Γιορτή)';

                if ((m === 12 && d >= 24) || (m === 1 && d <= 7)) return 'Διακοπές Χριστουγέννων';

                const easter = Utils.getOrthodoxEaster(y);
                const utcDate = Date.UTC(y, m - 1, d);
                const utcEaster = Date.UTC(easter.getFullYear(), easter.getMonth(), easter.getDate());
                const daysDiff = Math.round((utcDate - utcEaster) / (1000 * 60 * 60 * 24));

                if (daysDiff === -48) return 'Καθαρά Δευτέρα';
                if (daysDiff === 50) return 'Αγίου Πνεύματος';
                if (daysDiff >= -8 && daysDiff <= 7) return 'Διακοπές Πάσχα';
                if ((m === 6 && d >= 16) || m === 7 || m === 8 || (m === 9 && d <= 10)) return 'Καλοκαιρινές Διακοπές';
                if (dayOfWeek === 0 || dayOfWeek === 6) return 'Σαββατοκύριακο';
                return null;
            };
            return (Utils._holidayCache[ck] = computeHol());
        }
    };

const DataEngine = {
        postsByDate: {},
        bloggerItems: [],
        parentItems: [],
        parentsSynced: false,
        parentsPromise: null,
        quotesArray: [],
        initialLoaded: false,
        initialPromise: null,
        oldestLoadedDate: '',
        allLoaded: false,
        fullLoadFailed: false,
        fullLoadPromise: null,
        onFullLoadCbs: [],
        _rebuildMap: () => {
            const nextMap = {};
            let minDate = '';
            const pushTuple = ([dateStr, rawTitle, url, thumb], trackMin) => {
                if (!dateStr) return;
                if (trackMin && (!minDate || dateStr < minDate)) minDate = dateStr;
                if (!nextMap[dateStr]) nextMap[dateStr] = [];
                nextMap[dateStr].push({
                    title: Utils.cleanTitle(rawTitle),
                    url,
                    thumbnail: thumb || null
                });
            };
            DataEngine.parentItems.forEach(t => pushTuple(t, false));
            DataEngine.bloggerItems.forEach(t => pushTuple(t, true));
            DataEngine.postsByDate = nextMap;
            DataEngine.oldestLoadedDate = minDate;
            DataEngine.fullLoadFailed = false;
        },
        _mergeParentsIncremental: (pTuples) => {
            let changed = false;
            for (let i = 0; i < pTuples.length; i++) {
                const [dateStr, rawTitle, url, thumb] = pTuples[i];
                if (!dateStr) continue;
                const bucket = DataEngine.postsByDate[dateStr] || (DataEngine.postsByDate[dateStr] = []);
                if (bucket.some(it => it.url === url)) continue;
                bucket.unshift({ title: Utils.cleanTitle(rawTitle), url, thumbnail: thumb || null });
                changed = true;
            }
            return changed;
        },
        syncParentPosts: () => {
            if (DataEngine.parentsSynced) return Promise.resolve();
            const cachedP = SharedBlogData.peekCachedParentTuples?.();
            if (Array.isArray(cachedP)) {
                DataEngine.parentsSynced = true;
                DataEngine.parentItems = cachedP;
                if (DataEngine.initialLoaded && cachedP.length && DataEngine._mergeParentsIncremental(cachedP)) {
                    DataEngine.onFullLoadCbs.forEach(fn => fn());
                }
                return Promise.resolve();
            }
            if (DataEngine.parentsPromise) return DataEngine.parentsPromise;
            DataEngine.parentsPromise = SharedBlogData.getApprovedParentTuples()
                .then(pTuples => {
                    DataEngine.parentsSynced = true;
                    if (Array.isArray(pTuples) && pTuples.length) {
                        DataEngine.parentItems = pTuples;
                        if (DataEngine.initialLoaded && DataEngine._mergeParentsIncremental(pTuples)) {
                            DataEngine.onFullLoadCbs.forEach(fn => fn());
                        }
                    }
                })
                .catch(() => {})
                .finally(() => { DataEngine.parentsPromise = null; });
            return DataEngine.parentsPromise;
        },
        fetchData: () => {
            DataEngine.syncParentPosts();
            if (DataEngine.initialLoaded) return Promise.resolve();
            if (DataEngine.initialPromise) return DataEngine.initialPromise;
            DataEngine.initialPromise = SharedBlogData.getFirstPostsPage()
                .then(p1 => {
                    if (p1 && p1.items.length) {
                        DataEngine.bloggerItems = p1.items;
                        DataEngine._rebuildMap();
                        if (p1.complete) DataEngine.allLoaded = true;
                    } else if (p1?.complete) {
                        DataEngine.allLoaded = true;
                    }
                })
                .catch(e => { console.warn("Σφάλμα φόρτωσης:", e); })
                .finally(() => {
                    DataEngine.initialLoaded = true;
                    DataEngine.initialPromise = null;
                });
            return DataEngine.initialPromise;
        },
        ensureAllLoaded: (forceRetry = false) => {
            if (DataEngine.allLoaded && DataEngine.parentsSynced) return Promise.resolve();
            if (forceRetry) DataEngine.fullLoadFailed = false;
            if (DataEngine.fullLoadFailed && DataEngine.parentsSynced) return Promise.resolve();
            if (DataEngine.fullLoadPromise) return DataEngine.fullLoadPromise;
            DataEngine.fullLoadPromise = Promise.all([
                DataEngine.allLoaded ? Promise.resolve(DataEngine.bloggerItems) : SharedBlogData.getAllPostsSummary(),
                DataEngine.syncParentPosts()
            ])
                .then(([items]) => {
                    if (items && items.length) DataEngine.bloggerItems = items;
                    DataEngine._rebuildMap();
                    DataEngine.allLoaded = true;
                    DataEngine.onFullLoadCbs.forEach(fn => fn());
                })
                .catch(() => {
                    DataEngine.fullLoadFailed = true;
                    DataEngine.onFullLoadCbs.forEach(fn => fn());
                })
                .finally(() => { DataEngine.fullLoadPromise = null; });
            return DataEngine.fullLoadPromise;
        },
  quotesPromise: null,
      fetchQuotes: () => {
            if (DataEngine.quotesArray.length > 0) return Promise.resolve();
            if (DataEngine.quotesPromise) return DataEngine.quotesPromise;

          DataEngine.quotesPromise = fetch(CONFIG.quotesJsonUrl)
                .then(r => (r.ok ? r.json() : null))
                .then(data => {
                    DataEngine.quotesArray = data?.quotes || [];
                })
                .catch(() => { DataEngine.quotesArray = []; })
                .finally(() => { DataEngine.quotesPromise = null; });
            return DataEngine.quotesPromise;
        }
    };

  window.addEventListener('sharedPostsUpdated', (e) => {
        if (Array.isArray(e.detail) && e.detail.length) {
            DataEngine.bloggerItems = e.detail;
            DataEngine._rebuildMap();
            DataEngine.initialLoaded = true;
            DataEngine.allLoaded = true;
            DataEngine.onFullLoadCbs.forEach(fn => fn());
        }
    });

    // =========================================================
    // Έξυπνη Μηχανή (Κοινό Tooltip UI)
    // =========================================================
    const UIEngine = {
        overlay: null,
        tooltip: null,
        hideTimeout: null,
        fadeTimeout: null,
        isModalActive: false,
        currentHoveredFrame: null,

      init: () => {
   
            const oldOverlay = document.getElementById('calendar-overlay');
            const oldTooltip = document.getElementById('calendar-tooltip');
            if (oldOverlay) oldOverlay.remove();
            if (oldTooltip) oldTooltip.remove();
            
            UIEngine.overlay = document.createElement('div');
            UIEngine.overlay.id = 'calendar-overlay';
            UIEngine.overlay.className = 'calendar-overlay-class';
            
          UIEngine.overlay.addEventListener('touchmove', (e) => {
            
                if (UIEngine.isModalActive) {
                    e.preventDefault();
                }
            }, { passive: false });
            document.body.appendChild(UIEngine.overlay);

          UIEngine.tooltip = document.createElement('div');
            UIEngine.tooltip.id = 'calendar-tooltip';
            UIEngine.tooltip.className = 'calendar-tooltip-class';
            document.body.appendChild(UIEngine.tooltip);

            let tipTouchY = 0;
            UIEngine.tooltip.addEventListener('touchstart', (e) => {
                if (e.touches.length === 1) tipTouchY = e.touches[0].clientY;
            }, { passive: true });
            UIEngine.tooltip.addEventListener('touchmove', (e) => {
                if (!UIEngine.isModalActive) return;
                const scroller = e.target.closest('.cal-tooltip-list');
                if (!scroller || scroller.scrollHeight <= scroller.clientHeight) {
                    if (e.cancelable) e.preventDefault();
                    return;
                }
                const curY = e.touches[0].clientY;
                const dy = curY - tipTouchY;
                tipTouchY = curY;
                if ((dy > 0 && scroller.scrollTop <= 0) || (dy < 0 && scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1)) {
                    if (e.cancelable) e.preventDefault();
                }
            }, { passive: false });

            UIEngine.overlay.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                UIEngine.closeTooltip();
            });
            
            UIEngine.tooltip.addEventListener('mouseenter', () => clearTimeout(UIEngine.hideTimeout));
            UIEngine.tooltip.addEventListener('mouseleave', () => { 
                if (UIEngine.isModalActive) return;
                UIEngine.hideTimeout = setTimeout(UIEngine.closeTooltip, CONFIG.tooltipDelay);
            });

            if (window.calKeydownFn) document.removeEventListener('keydown', window.calKeydownFn);
            if (window.calResizeFn) window.removeEventListener('resize', window.calResizeFn);
            if (window.calPageshowFn) window.removeEventListener('pageshow', window.calPageshowFn);

            window.calKeydownFn = (e) => {
                if (e.key === 'Escape' && UIEngine.isModalActive) UIEngine.closeTooltip();
            };
            document.addEventListener('keydown', window.calKeydownFn);

          window.calResizeFn = () => {
          
                if (UIEngine.tooltip && UIEngine.tooltip.style.opacity === '1' && !UIEngine.isModalActive) {
                    UIEngine.closeTooltip();
                }
            };
            window.addEventListener('resize', window.calResizeFn, { passive: true });

            window.calPageshowFn = (e) => {
                if (e.persisted && UIEngine.isModalActive) UIEngine.closeTooltip();
            };
            window.addEventListener('pageshow', window.calPageshowFn);
        },

    showTooltip: (cellFrame, posts, isModal, isPC) => {
            UIEngine.isModalActive = Boolean(isModal || !isPC);
            clearTimeout(UIEngine.hideTimeout);
            clearTimeout(UIEngine.fadeTimeout);
            UIEngine.tooltip.innerHTML = '';

            const dateStr = cellFrame && cellFrame.closest ? cellFrame.closest('.fc-daygrid-day')?.dataset?.date : '';
            if (dateStr) {
                const [dy, dm, dd] = dateStr.split('-').map(Number);
                const dObj = new Date(dy, dm - 1, dd);
                const daysFullGR = ['Κυριακή', 'Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή', 'Σάββατο'];
                const monthsGenGR = ['Ιανουαρίου', 'Φεβρουαρίου', 'Μαρτίου', 'Απριλίου', 'Μαΐου', 'Ιουνίου', 'Ιουλίου', 'Αυγούστου', 'Σεπτεμβρίου', 'Οκτωβρίου', 'Νοεμβρίου', 'Δεκεμβρίου'];
                const landmarkInfo = Utils.getLandmarkIcon(dObj);
                const holidayInfo = Utils.getHolidayInfo(dObj);
                const badgeText = landmarkInfo
                    ? `${landmarkInfo.icon} ${landmarkInfo.name}`
                    : ((holidayInfo && holidayInfo !== 'Σαββατοκύριακο' && holidayInfo !== 'Καλοκαιρινές Διακοπές') ? `📌 ${holidayInfo}` : '');
                const isTabP = window.matchMedia('(min-width: 900px) and (max-width: 1500px) and (pointer: coarse) and (orientation: portrait)').matches;

                const headerWrap = document.createElement('div');
                headerWrap.className = 'cal-tooltip-header';
                headerWrap.style.cssText = 'display: flex; flex-direction: column; gap: 6px; padding: 4px 6px 8px; margin-bottom: 4px; border-bottom: 1px solid rgba(0,0,0,0.08);';

                const topRow = document.createElement('div');
                topRow.style.cssText = 'display: flex; align-items: center; justify-content: space-between; gap: 8px;';

                const dateTitle = document.createElement('span');
                dateTitle.style.cssText = `font-size: ${isTabP ? '18px' : '13px'}; font-weight: 800; color: #1e293b; line-height: 1.25;`;
                dateTitle.textContent = `${daysFullGR[dObj.getDay()]}, ${dd} ${monthsGenGR[dm - 1]} ${dy}`;
                topRow.appendChild(dateTitle);

                if (UIEngine.isModalActive) {
                    const closeBtn = document.createElement('button');
                    closeBtn.type = 'button';
                    closeBtn.setAttribute('aria-label', 'Κλείσιμο');
                    closeBtn.style.cssText = `border: none; background: rgba(0,0,0,0.06); color: #475569; width: ${isTabP ? '32px' : '24px'}; height: ${isTabP ? '32px' : '24px'}; border-radius: 50%; font-size: ${isTabP ? '20px' : '16px'}; font-weight: 700; line-height: 1; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; flex-shrink: 0; padding: 0;`;
                    closeBtn.textContent = '×';
                    closeBtn.addEventListener('click', (ev) => {
                        ev.preventDefault();
                        ev.stopPropagation();
                        UIEngine.closeTooltip();
                    });
                    topRow.appendChild(closeBtn);
                }

                headerWrap.appendChild(topRow);

                if (badgeText) {
                    const badgeEl = document.createElement('div');
                    badgeEl.style.cssText = `display: inline-flex; align-items: center; align-self: flex-start; background: rgba(74, 144, 226, 0.12); color: #1d6fa5; font-size: ${isTabP ? '15px' : '12px'}; font-weight: 700; line-height: 1.3; padding: 4px 10px; border-radius: 999px;`;
                    badgeEl.textContent = badgeText;
                    headerWrap.appendChild(badgeEl);
                }

                UIEngine.tooltip.appendChild(headerWrap);
            }

            const listContainer = document.createElement('div');
            listContainer.className = 'cal-tooltip-list';
            listContainer.style.cssText = 'display: flex; flex-direction: column; gap: 10px; max-height: 55vh; overflow-y: auto; padding: 5px; overscroll-behavior: contain;';

            posts.forEach(p => {
                let a = document.createElement('a');
                a.href = p.url;
                a.className = 'tooltip-title-link';

                const isQuote = (p.url === 'javascript:void(0);');
                const pointerCSS = isQuote ? 'pointer-events: none;' : '';

                a.style.cssText = `display: flex; align-items: center; gap: 12px; text-decoration: none; padding: 8px; border-radius: 8px; background: rgba(0,0,0,0.02); color: #333; transition: background 0.2s, transform 0.2s; ${pointerCSS}`;

                if (isPC && !isQuote) {
                    a.onmouseover = function() {
                        this.style.background = 'rgba(0,0,0,0.06)';
                        this.style.transform = 'translateY(-2px)';
                    };
                    a.onmouseout = function() {
                        this.style.background = 'rgba(0,0,0,0.02)';
                        this.style.transform = 'translateY(0)';
                    };
                }

                let iconHtml = '';
                if (p.thumbnail) {
                    const safeThumb = p.thumbnail.replace(/"/g, '&quot;');
                    iconHtml = `<img src="${safeThumb}" loading="lazy" decoding="async" alt="" style="width: 50px; height: 50px; object-fit: cover; border-radius: 8px; flex-shrink: 0; box-shadow: 0 2px 5px rgba(0,0,0,0.1);">`;
                } else if (isQuote) {
                    iconHtml = `<div style="width: 50px; height: 50px; display: flex; align-items: center; justify-content: center; background: #fff3cd; border-radius: 8px; font-size: 24px; flex-shrink: 0;">✨</div>`;
                } else {
                    iconHtml = `<div style="width: 50px; height: 50px; display: flex; align-items: center; justify-content: center; background: #e9ecef; border-radius: 8px; font-size: 20px; flex-shrink: 0;">📝</div>`;
                }

              a.innerHTML = `${iconHtml}<span style="font-size: 14px; font-weight: 600; line-height: 1.3;">${p.title}</span>`;
                if (p.url && p.url.includes('#fb-post-')) {
                    a.addEventListener('click', (ev) => {
                        if (ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
                        if (window._navigateToParentHash?.(p.url)) {
                            ev.preventDefault();
                            UIEngine.closeTooltip();
                        }
                    });
                }
                const thumbImg = a.querySelector('img');
                if (thumbImg) {
                    thumbImg.addEventListener('error', function onThumbErr() {
                        if (this.src.includes('-rw')) {
                            this.src = this.src.replace(/-rw(\/|$)/, '$1');
                            return;
                        }
                        this.removeEventListener('error', onThumbErr);
                        const fb = document.createElement('div');
                        fb.style.cssText = 'width: 50px; height: 50px; display: flex; align-items: center; justify-content: center; background: #e9ecef; border-radius: 8px; font-size: 20px; flex-shrink: 0;';
                        fb.textContent = '📝';
                        this.replaceWith(fb);
                    });
                }
                listContainer.appendChild(a);
            });

            UIEngine.tooltip.appendChild(listContainer);
            UIEngine.tooltip.style.display = 'block';
            UIEngine.tooltip.style.visibility = 'hidden';

            const isTabletPortrait = window.matchMedia('(min-width: 900px) and (max-width: 1500px) and (pointer: coarse) and (orientation: portrait)').matches;
            const tooltipStyle = isTabletPortrait
                ? `width: min(90vw, 460px); max-width: 500px; background: #fff; border-radius: 12px; padding: 12px; box-shadow: 0 10px 30px rgba(0,0,0,0.2);`
                : (isPC
                    ? `width: 320px; background: #fff; border-radius: 12px; padding: 10px; box-shadow: 0 10px 30px rgba(0,0,0,0.15);`
                    : `width: 90vw; max-width: 320px; background: #fff; border-radius: 12px; padding: 10px; box-shadow: 0 10px 30px rgba(0,0,0,0.2);`);

          if (isModal || !isPC) {
                UIEngine.overlay.style.display = 'block';
                UIEngine.tooltip.style.cssText = `display: block; visibility: visible; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%) scale(0.9); opacity: 0; z-index: 10000; ${tooltipStyle}`;
                window._modalBackGuard?.open('cal-tip', () => UIEngine.closeTooltip(true), UIEngine.tooltip);
                requestAnimationFrame(() => requestAnimationFrame(() => {
                    UIEngine.overlay.style.opacity = '1';
                    UIEngine.tooltip.style.opacity = '1';
                    UIEngine.tooltip.style.transform = 'translate(-50%, -50%) scale(1)';
                }));
           } else {
               UIEngine.overlay.style.display = 'none'; 
                UIEngine.tooltip.style.cssText = `display: block; visibility: hidden; position: absolute; z-index: 9999; ${tooltipStyle}`;
                const rect = cellFrame.getBoundingClientRect();
                
                let topPos = rect.top + window.scrollY - UIEngine.tooltip.offsetHeight + 10;
                let leftPos = rect.left + window.scrollX + (rect.width / 2) - (UIEngine.tooltip.offsetWidth / 2);
       
                const maxLeft = document.body.clientWidth - UIEngine.tooltip.offsetWidth - 10;
                if (leftPos > maxLeft) leftPos = maxLeft;
                if (leftPos < 10) leftPos = 10; 
                
                if (topPos < window.scrollY + 10) topPos = rect.bottom + window.scrollY + 10; // Αν κόβεται πάνω
       
                const maxTop = window.scrollY + window.innerHeight - UIEngine.tooltip.offsetHeight - 10;
                if (topPos > maxTop) topPos = maxTop;
                
                UIEngine.tooltip.style.cssText = `display: block; visibility: visible; position: absolute; transform: none; opacity: 0; z-index: 9999; top: ${topPos}px; left: ${leftPos}px; ${tooltipStyle}`;
       
                requestAnimationFrame(() => requestAnimationFrame(() => {
                    UIEngine.tooltip.style.opacity = '1';
                }));
            }
        },

      closeTooltip: (fromPop) => {
            const wasModal = UIEngine.isModalActive;
            UIEngine.isModalActive = false;
            UIEngine.currentHoveredFrame = null;
            if (wasModal && fromPop !== true) window._modalBackGuard?.close('cal-tip');
            if(!UIEngine.overlay || !UIEngine.tooltip) return;
            
           UIEngine.overlay.style.opacity = '0';
            UIEngine.tooltip.style.opacity = '0';
            
            clearTimeout(UIEngine.fadeTimeout); 
            UIEngine.fadeTimeout = setTimeout(() => {
                UIEngine.overlay.style.display = 'none';
                UIEngine.tooltip.style.display = 'none';
            }, 300);
        }
    };

    // ==========================================
    // 4. ΕΡΓΟΣΤΑΣΙΟ ΗΜΕΡΟΛΟΓΙΩΝ (Factory Pattern)
    // ==========================================

    const CalendarWidget = (suffix) => {
        const isPC = suffix === '';
        
    const self = {
            isTouchMode: !window.matchMedia('(hover: hover) and (pointer: fine)').matches,
            calendar: null,
            renderedTodayStr: '',
            isYearView: false,
            isYearLoading: false,
            yearLoadSeq: 0,
            currentYearView: new Date().getFullYear(),
            isSpinning: false,
            isAnimating: false,
            els: {
                calendarEl: document.getElementById(`calendar${suffix}`),
                container: document.getElementById(`calendar-container${suffix}`),
                monthLabel: document.getElementById(`monthLabel${suffix}`),
                prevBtn: document.getElementById(`prevBtn${suffix}`),
                nextBtn: document.getElementById(`nextBtn${suffix}`),
                yearOverlay: null,
                diceBtn: null,
                todayBtn: null
            },

            setSeasonByMonth: (mo) => {
                if (!self.els.skyHeader) return;
                const s = mo === 11 ? 'dec' : (mo <= 1 ? 'winter' : (mo <= 4 ? 'spring' : (mo <= 7 ? 'summer' : 'autumn')));
                if (self.els.skyHeader.dataset.season !== s) self.els.skyHeader.dataset.season = s;
            },

            init: () => {
                if (!self.els.calendarEl) return false;

                self.els.diceBtn = document.createElement('button');
                self.els.diceBtn.type = 'button';
                self.els.diceBtn.innerHTML = '🎲';
                self.els.diceBtn.className = 'advanced-btn dice-btn';
                self.els.diceBtn.title = 'Τυχαίο Άρθρο (Ρουλέτα)';

                self.els.todayBtn = document.createElement('button');
                self.els.todayBtn.type = 'button';
                self.els.todayBtn.innerHTML = isPC ? '↺ Σήμερα' : '↺';
                self.els.todayBtn.setAttribute('aria-label', 'Επιστροφή στον τρέχοντα μήνα');
                self.els.todayBtn.className = 'advanced-btn today-anchor-btn';
                self.els.todayBtn.title = 'Επιστροφή στον τρέχοντα μήνα';

                self.els.monthLabel.classList.add('month-zoom-label');
                if (isPC) self.els.monthLabel.title = 'Προβολή Έτους';

                const titleWrapper = document.createElement('div');
                titleWrapper.className = 'cal-title-wrap';
                self.els.monthLabel.parentNode.insertBefore(titleWrapper, self.els.monthLabel);
                titleWrapper.appendChild(self.els.monthLabel);
                titleWrapper.appendChild(self.els.diceBtn);
                titleWrapper.appendChild(self.els.todayBtn);

                const wrapperEl = document.getElementById(`calendar-widget-wrapper${suffix}`);
                const headerFlex = self.els.container.querySelector('.calendar-header-flex');
                if (wrapperEl && headerFlex && !self.els.skyHeader) {
                    wrapperEl.querySelector('.mobile-only-title')?.remove();
                    const skyHeader = document.createElement('div');
                    skyHeader.className = 'cal-sky-header';
                    skyHeader.innerHTML = `<svg class="cal-sky-svg" viewBox="0 0 400 115" preserveAspectRatio="xMidYMin slice" aria-hidden="true">` +
                        `<g class="cal-s-clouds"><path d="M16 38a9 9 0 0 1 0-18 15 15 0 0 1 28-8 11 11 0 0 1 20 6 9.5 9.5 0 0 1 0 20Z" fill="#fff" fill-opacity=".78"/><path d="M16 38a9 9 0 0 1 0-18 15 15 0 0 1 28-8 11 11 0 0 1 20 6 9.5 9.5 0 0 1 0 20Z" transform="translate(278,6) scale(.72)" fill="#fff" fill-opacity=".52"/></g>` +
                        `<g class="cal-s-snow" fill="#fff" fill-opacity=".88"><circle cx="26" cy="50" r="2.2"/><circle cx="62" cy="44" r="1.8"/><circle cx="96" cy="12" r="2"/><circle cx="308" cy="14" r="2.1"/><circle cx="336" cy="46" r="1.9"/><path d="M76 14v8M72 18h8M322 24v8M318 28h8" stroke="#fff" stroke-width="1.4" stroke-linecap="round" stroke-opacity=".75"/></g>` +
                        `<g class="cal-s-holly"><path d="M372 18c-10-8-24-6-31 3 9 2 15 7 18 15 5-5 10-11 13-18Z" fill="#15803d"/><path d="M378 20c4 11 0 23-10 30-2-9-6-15-14-19 7-4 14-8 24-11Z" fill="#16a34a"/><circle cx="371" cy="18" r="4.6" fill="#dc2626"/><circle cx="379" cy="22" r="4.2" fill="#b91c1c"/><circle cx="374" cy="27" r="4" fill="#ef4444"/></g>` +
                        `<g class="cal-s-spring"><path d="M402 8Q368 16 342 36" fill="none" stroke="#78350f" stroke-width="2.2" stroke-linecap="round"/><g transform="translate(376,18)"><circle cx="0" cy="-5.5" r="4.5" fill="#fbcfe8"/><circle cx="5.2" cy="-1.7" r="4.5" fill="#f9a8d4"/><circle cx="3.2" cy="4.4" r="4.5" fill="#fbcfe8"/><circle cx="-3.2" cy="4.4" r="4.5" fill="#f9a8d4"/><circle cx="-5.2" cy="-1.7" r="4.5" fill="#fbcfe8"/><circle cx="0" cy="0" r="2.5" fill="#fde047"/></g><g transform="translate(350,30) scale(.8)"><circle cx="0" cy="-5.5" r="4.5" fill="#fbcfe8"/><circle cx="5.2" cy="-1.7" r="4.5" fill="#f9a8d4"/><circle cx="3.2" cy="4.4" r="4.5" fill="#fbcfe8"/><circle cx="-3.2" cy="4.4" r="4.5" fill="#f9a8d4"/><circle cx="-5.2" cy="-1.7" r="4.5" fill="#fbcfe8"/><circle cx="0" cy="0" r="2.5" fill="#fde047"/></g><circle cx="328" cy="20" r="2.5" fill="#f9a8d4" fill-opacity=".85"/></g>` +
                        `<g class="cal-s-summer"><circle cx="368" cy="24" r="36" fill="#fde047" fill-opacity=".24"/><circle cx="368" cy="24" r="25" fill="#fde047" fill-opacity=".45"/><circle cx="368" cy="24" r="16" fill="#facc15"/><path d="M0 96Q50 87 100 96T200 96T300 96T400 96L400 115L0 115Z" fill="#38bdf8" fill-opacity=".15"/><path d="M0 103Q50 95 100 103T200 103T300 103T400 103L400 115L0 115Z" fill="#fff" fill-opacity=".7"/></g>` +
                        `<g class="cal-s-autumn"><path d="M370 12c9 0 16 7 14 16-8 2-16-3-14-16Z" fill="#ea580c" fill-opacity=".86"/><path d="M348 24c8-3 16 2 17 11-7 4-15 1-17-11Z" fill="#d97706" fill-opacity=".85"/><path d="M382 32c7-2 13 2 14 8-5 4-12 1-14-8Z" fill="#f59e0b" fill-opacity=".85"/><path d="M26 42c6-2 11 1 12 7-5 3-10 1-12-7Z" fill="#d97706" fill-opacity=".65"/></g>` +
                        `</svg><h3 class="cal-sky-title">🗓️ Ημερολόγιο Αναρτήσεων</h3>`;
                    skyHeader.appendChild(headerFlex);
                    wrapperEl.insertBefore(skyHeader, wrapperEl.firstChild);
                    self.els.skyHeader = skyHeader;
                }

                self.els.container.style.position = 'relative';

                self.els.yearOverlay = document.createElement('div');
                self.els.yearOverlay.id = `year-view-overlay${suffix}`;
                self.els.container.appendChild(self.els.yearOverlay);

                let viewDate = new Date();
                viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
                const monthsGR = ["Ιανουάριος", "Φεβρουάριος", "Μάρτιος", "Απρίλιος", "Μάιος", "Ιούνιος", "Ιούλιος", "Αύγουστος", "Σεπτέμβριος", "Οκτώβριος", "Νοέμβριος", "Δεκέμβριος"];
                const daysShortGR = ["Δευ", "Τρι", "Τετ", "Πεμ", "Παρ", "Σαβ", "Κυρ"];
                const dowClasses = ["fc-day-mon", "fc-day-tue", "fc-day-wed", "fc-day-thu", "fc-day-fri", "fc-day-sat", "fc-day-sun"];
                const theadHtml = daysShortGR.map((d, idx) =>
                    `<th role="columnheader" class="fc-col-header-cell fc-day ${dowClasses[idx]}"><div class="fc-scrollgrid-sync-inner"><span class="fc-col-header-cell-cushion">${d}</span></div></th>`
                ).join('');

                const renderMonthGrid = () => {
                    const yr = viewDate.getFullYear();
                    const mo = viewDate.getMonth();
                    self.setSeasonByMonth(mo);
                    if (self.els.monthLabel && !self.isYearView) {
                        self.els.monthLabel.textContent = monthsGR[mo] + ' ' + yr;
                    }
                    self.updateTimeAnchor(viewDate);

                   const todayStr = Utils.getTodayStr();
                    const firstDow = (new Date(yr, mo, 1).getDay() + 6) % 7;
                    const daysInMonth = new Date(yr, mo + 1, 0).getDate();
                    const totalRows = Math.ceil((firstDow + daysInMonth) / 7);
                    let rowsHtml = '';

                    for (let r = 0; r < totalRows; r++) {
                        let cellsHtml = '';
                        for (let c = 0; c < 7; c++) {
                            const cellDate = new Date(yr, mo, 1 - firstDow + (r * 7 + c));
                            const cy = cellDate.getFullYear();
                            const cm = cellDate.getMonth();
                            const cd = cellDate.getDate();
                            const dateStr = `${cy}-${String(cm + 1).padStart(2, '0')}-${String(cd).padStart(2, '0')}`;
                            const holidayName = Utils.getHolidayInfo(cellDate);
                            const landmarkData = Utils.getLandmarkIcon(cellDate);

                           let cls = `fc-daygrid-day fc-day ${dowClasses[c]}`;
                            if (cm !== mo) cls += ' fc-day-other';
                            if (dateStr === todayStr) cls += ' fc-day-today';
                            else cls += (dateStr < todayStr ? ' fc-day-past' : ' fc-day-future');
                            if (holidayName) cls += ' school-holiday-cell';

                           const safeHol = holidayName ? ` title="${holidayName.replace(/"/g, '&quot;')}"` : '';
                            const isDualLm = Boolean(landmarkData && landmarkData.name.includes(' & '));
                            const lmHtml = landmarkData
                                ? `<div class="landmark-icon${isDualLm ? ' is-dual' : ''}" title="${landmarkData.name.replace(/"/g, '&quot;')}">${landmarkData.icon}</div>`
                                : '';

                            cellsHtml += `<td class="${cls}" data-date="${dateStr}"><div class="fc-daygrid-day-frame fc-scrollgrid-sync-inner"${safeHol}><div class="fc-daygrid-day-top"><span class="fc-daygrid-day-number">${cd}</span></div>${lmHtml}</div></td>`;
                        }
                        rowsHtml += `<tr role="row">${cellsHtml}</tr>`;
                    }

                    self.els.calendarEl.innerHTML = `<div class="fc-view-harness fc-view-harness-active"><div class="fc-dayGridMonth-view fc-view fc-daygrid fc-daygrid-body"><div class="fc-scrollgrid fc-theme-standard"><table role="grid" class="fc-scrollgrid-sync-table fc-col-header"><thead><tr role="row">${theadHtml}</tr></thead><tbody>${rowsHtml}</tbody></table></div></div></div>`;
                  self.syncMountedCells();
                };

                self.calendar = {
                    render: () => {
                        self.els.calendarEl.classList.add('fc', 'fc-media-screen', 'fc-direction-ltr', 'fc-theme-standard');
                        renderMonthGrid();
                    },
                    getDate: () => new Date(viewDate.getFullYear(), viewDate.getMonth(), 1),
                    gotoDate: (d) => { viewDate = new Date(d.getFullYear(), d.getMonth(), 1); renderMonthGrid(); },
                    today: () => { const n = new Date(); viewDate = new Date(n.getFullYear(), n.getMonth(), 1); renderMonthGrid(); },
                    next: () => { viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1); renderMonthGrid(); },
                    prev: () => { viewDate = new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1); renderMonthGrid(); }
                };

              DataEngine.onFullLoadCbs.push(() => {
                    self.syncMountedCells();
                    if (self.isYearView && !self.isYearLoading) self.renderYearView(self.currentYearView);
                });
                self.calendar.render();
                self.setupEvents();
                return true;
            },

         paintCellPosts: (cellEl) => {
                const cellDateStr = cellEl?.dataset?.date;
                const frame = cellEl?.querySelector('.fc-daygrid-day-frame');
                if (!frame || !cellDateStr) return;
                const isOtherMonth = cellEl.classList.contains('fc-day-other');

                let nextState = 'n';
                if (DataEngine.postsByDate[cellDateStr]) {
                    nextState = 'p';
                } else if (DataEngine.initialLoaded) {
                    if (!DataEngine.allLoaded && !DataEngine.fullLoadFailed && DataEngine.oldestLoadedDate && cellDateStr < DataEngine.oldestLoadedDate) {
                        DataEngine.ensureAllLoaded();
                        return;
                    }
                    if (!isOtherMonth) {
                        const realToday = Utils.getTodayStr();
                        if (cellDateStr < realToday) nextState = 'z';
                        else if (cellDateStr === realToday) nextState = 's';
                    }
                }

                if (frame.dataset.calState === nextState) return;
                frame.dataset.calState = nextState;

                frame.classList.toggle('has-posts', nextState === 'p');
                frame.querySelector('.post-dot')?.remove();
                frame.querySelector('.day-indicator-emoji')?.remove();

                if (nextState === 'p') {
                    const dot = document.createElement('div');
                    dot.className = 'post-dot';
                    dot.style.pointerEvents = 'none';
                    frame.appendChild(dot);
                } else if (nextState === 'z' || nextState === 's') {
                    const indicator = document.createElement('div');
                    indicator.className = 'day-indicator-emoji';
                    indicator.textContent = nextState === 'z' ? '💤' : '✨';
                    indicator.style.cssText = 'position: absolute; bottom: 8px; left: 50%; transform: translateX(-50%); opacity: 0.25; font-size: 20px; pointer-events: none;';
                    frame.appendChild(indicator);
                }
            },

            syncMountedCells: () => {
                self.renderedTodayStr = Utils.getTodayStr();
                self.els.calendarEl?.querySelectorAll('.fc-day[data-date]').forEach(self.paintCellPosts);
            },

            refreshTodayIfChanged: () => {
                Utils._todayTs = 0;
                const nowToday = Utils.getTodayStr();
                if (!self.renderedTodayStr || nowToday === self.renderedTodayStr || !self.calendar) return;
                const prevYm = self.renderedTodayStr.slice(0, 7);
                const vd = self.calendar.getDate();
                const curViewYm = `${vd.getFullYear()}-${String(vd.getMonth() + 1).padStart(2, '0')}`;
                if (curViewYm === prevYm) {
                    self.calendar.today();
                } else {
                    self.calendar.gotoDate(vd);
                }
                if (self.isYearView && !self.isYearLoading) {
                    self.renderYearView(self.calendar.getDate().getFullYear());
                }
            },

            updateTimeAnchor: (date) => {
                const now = new Date();
                const isCurrentMonth = (date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear());
                if (!isCurrentMonth && !self.isYearView) self.els.todayBtn.classList.add('visible');
                else self.els.todayBtn.classList.remove('visible');
            },

          toggleYearView: async () => {
                if (self.isSpinning) return;
                self.isYearView = !self.isYearView;
                const seq = ++self.yearLoadSeq;

                if (self.isYearView) {
                    UIEngine.closeTooltip();
                    self.currentYearView = self.calendar.getDate().getFullYear();
                    self.els.monthLabel.textContent = `Έτος ${self.currentYearView}`;
                    self.els.yearOverlay.classList.add('active');
                    self.els.todayBtn.classList.remove('visible');
                    if (!DataEngine.allLoaded) {
                        self.isYearLoading = true;
                        self.els.yearOverlay.innerHTML = '<div style="margin:auto;font-weight:bold;color:#555;">⏳ Φόρτωση έτους...</div>';
                        await DataEngine.ensureAllLoaded(true);
                        if (seq !== self.yearLoadSeq || !self.isYearView) return;
                        self.isYearLoading = false;
                    }
                    self.renderYearView(self.currentYearView);
                } else {
                    self.isYearLoading = false;
                    self.els.yearOverlay.classList.remove('active');
                    const d = self.calendar.getDate();
                    const monthsGR = ["Ιανουάριος", "Φεβρουάριος", "Μάρτιος", "Απρίλιος", "Μάιος", "Ιούνιος", "Ιούλιος", "Αύγουστος", "Σεπτέμβριος", "Οκτώβριος", "Νοέμβριος", "Δεκέμβριος"];
                    self.els.monthLabel.textContent = monthsGR[d.getMonth()] + ' ' + d.getFullYear();
                    self.updateTimeAnchor(d);
                }
            },

            renderYearView: (year) => {
                self.currentYearView = year;
                self.els.monthLabel.textContent = `Έτος ${year}`;
                
                let html = `
                    <div class="year-header">
                        <button id="prevYearBtn${suffix}" class="year-nav-btn">&#10094;</button>
                        <span>${year}</span>
                        <button id="nextYearBtn${suffix}" class="year-nav-btn">&#10095;</button>
                    </div>
                    <div class="year-grid">
                `;
                const months = ["Ιαν", "Φεβ", "Μαρ", "Απρ", "Μαι", "Ιουν", "Ιουλ", "Αυγ", "Σεπ", "Οκτ", "Νοε", "Δεκ"];
                let maxPosts = 1;
                const postCounts = new Array(12).fill(0);
                
                Object.keys(DataEngine.postsByDate).forEach(d => {
                    if (d.startsWith(year.toString())) {
                        const m = parseInt(d.split('-')[1]) - 1;
                        postCounts[m] += DataEngine.postsByDate[d].length;
                        if (postCounts[m] > maxPosts) maxPosts = postCounts[m];
                    }
                });

                months.forEach((name, index) => {
                    const count = postCounts[index];
                    let intensityClass = '';
                    if (count > 0) {
                        const ratio = count / maxPosts;
                        if (ratio > 0.6) intensityClass = 'high';
                        else if (ratio > 0.2) intensityClass = 'med';
                    }
                    html += `<div class="year-month-box ${count > 0 ? 'has-data ' + intensityClass : ''}" data-month="${index}">
                                <span class="ym-name">${name}</span>
                                ${count > 0 ? `<span class="ym-count">${count} άρθρ.</span>` : ''}
                             </div>`;
                });
                html += `</div>`;
                self.els.yearOverlay.innerHTML = html;

                document.getElementById(`prevYearBtn${suffix}`).addEventListener('click', (e) => {
                    e.stopPropagation(); 
                    if (!isPC && navigator.vibrate) navigator.vibrate(10);
                    self.renderYearView(year - 1);
                });
                document.getElementById(`nextYearBtn${suffix}`).addEventListener('click', (e) => {
                    e.stopPropagation(); 
                    if (!isPC && navigator.vibrate) navigator.vibrate(10);
                    self.renderYearView(year + 1);
                });

                self.els.yearOverlay.querySelectorAll('.year-month-box').forEach(box => {
                    box.addEventListener('click', () => {
                        if (!isPC && navigator.vibrate) navigator.vibrate(15);
                        const m = box.dataset.month;
                        self.calendar.gotoDate(new Date(year, m, 1));
                        self.toggleYearView();
                    });
                });
            },

    playRoulette: async () => {
                if (self.isSpinning || self.isAnimating) return;
                UIEngine.closeTooltip();
                if (!DataEngine.allLoaded) {
                    self.isSpinning = true;
                    self.els.diceBtn.classList.add('spinning');
                    await DataEngine.ensureAllLoaded(true);
                    self.els.diceBtn.classList.remove('spinning');
                    self.isSpinning = false;
                }
                const dates = Object.keys(DataEngine.postsByDate);
                if (dates.length === 0) return;
                
                if (self.isYearView) self.toggleYearView();

                self.isSpinning = true;
                self.els.diceBtn.classList.add('spinning');
                self.els.calendarEl.classList.add('roulette-blur');

              const targetDateStr = dates[Math.floor(Math.random() * dates.length)];
       
                const [ty, tm, td] = targetDateStr.split('-');
                const targetDate = new Date(ty, tm - 1, td);

               let spins = 0;
                const maxSpins = 10;
                const monthNames = ["Ιανουάριος", "Φεβρουάριος", "Μάρτιος", "Απρίλιος", "Μάιος", "Ιούνιος", "Ιούλιος", "Αύγουστος", "Σεπτέμβριος", "Οκτώβριος", "Νοέμβριος", "Δεκέμβριος"];
                
                const spinInterval = setInterval(() => {
                    spins++;
                    const randomYear = targetDate.getFullYear() - Math.floor(Math.random() * 3);
                    const randomMonth = Math.floor(Math.random() * 12);
        
                    if (self.els.monthLabel) self.els.monthLabel.textContent = `${monthNames[randomMonth]} ${randomYear}`;
                    
                    if (!isPC && navigator.vibrate) navigator.vibrate(5); 

                    if (spins >= maxSpins) {
                        clearInterval(spinInterval);
                        self.calendar.gotoDate(targetDate); 
                       self.els.calendarEl.classList.remove('roulette-blur');
                        self.els.diceBtn.classList.remove('spinning');
              
                        if (self.els.monthLabel) {
                            const finalDate = self.calendar.getDate();
                            self.els.monthLabel.textContent = `${monthNames[finalDate.getMonth()]} ${finalDate.getFullYear()}`;
                        }
                        
                        if (!isPC && navigator.vibrate) navigator.vibrate([20, 40, 20]);
                        
                      setTimeout(() => {
                            self.isSpinning = false;
                            const cell = self.els.calendarEl.querySelector(`.fc-day[data-date="${targetDateStr}"] .fc-daygrid-day-frame`);
                 
                            UIEngine.showTooltip(cell || document.body, DataEngine.postsByDate[targetDateStr], true, isPC);
                        }, 400);
                    }
                }, 120);
            },

        changeMonthAnimated: (direction) => {
                if (self.isAnimating || !self.els.calendarEl || self.isSpinning || self.isYearLoading) return;
                UIEngine.closeTooltip();

                if (!isPC && navigator.vibrate) navigator.vibrate(10);

                if (self.isYearView) {
                    const newYear = self.currentYearView + (direction === 'next' ? 1 : -1);
                    self.renderYearView(newYear);
                    return;
                }

                if (!DataEngine.allLoaded) DataEngine.ensureAllLoaded(true);
                self.isAnimating = true;
                const outClass = direction === 'next' ? 'cal-out-left' : 'cal-out-right';
                const inClass = direction === 'next' ? 'cal-in-right' : 'cal-in-left';

                self.els.calendarEl.classList.add(outClass);

                setTimeout(() => {
                    if (direction === 'next') self.calendar.next();
                    else self.calendar.prev();
                    
                    self.els.calendarEl.classList.remove(outClass);
                    self.els.calendarEl.classList.add(inClass);

                    setTimeout(() => {
                        self.els.calendarEl.classList.remove(inClass);
                        self.isAnimating = false;
                    }, 200);
                }, 150); 
            },

            setupEvents: () => {
            
                self.els.diceBtn.addEventListener('click', () => {
                    if (!isPC && navigator.vibrate) navigator.vibrate(15);
                    self.playRoulette();
                });
              self.els.monthLabel.addEventListener('click', () => {
                 
                    if (!self.isSpinning && !self.isAnimating) {
                        if (!isPC && navigator.vibrate) navigator.vibrate(10);
                        self.toggleYearView();
                    }
                });
               self.els.todayBtn.addEventListener('click', () => {
                    if (self.isSpinning || self.isAnimating) return;
                    UIEngine.closeTooltip();
                    if (!isPC && navigator.vibrate) navigator.vibrate(15);
                    self.calendar.today();
                    if (self.isYearView) self.toggleYearView();
                });
                if (self.els.prevBtn) self.els.prevBtn.addEventListener('click', () => self.changeMonthAnimated('prev'));
                if (self.els.nextBtn) self.els.nextBtn.addEventListener('click', () => self.changeMonthAnimated('next'));

                let touchstartX = 0, startY = 0, isSwiping = false, swipeTimeout = null, lastTouchTs = 0;
                let activeMagnetDot = null;
                const clearMagnetDot = () => {
                    if (activeMagnetDot) {
                        activeMagnetDot.style.transform = '';
                        activeMagnetDot.style.background = '';
                        activeMagnetDot.style.boxShadow = '';
                        activeMagnetDot = null;
                    }
                };

                self.els.container.addEventListener('pointerdown', (e) => {
                    if (e.pointerType && e.pointerType !== 'mouse') {
                        self.isTouchMode = true;
                        lastTouchTs = Date.now();
                    }
                }, { passive: true });

                self.els.container.addEventListener('pointermove', (e) => {
                    if (e.pointerType === 'mouse' && Date.now() - lastTouchTs > 1000) {
                        self.isTouchMode = false;
                    }
                }, { passive: true });

              self.els.container.addEventListener('touchstart', (e) => {
                    self.isTouchMode = true;
                    lastTouchTs = Date.now();
                    isSwiping = false;
                    touchstartX = e.changedTouches[0].clientX;
                    startY = e.changedTouches[0].clientY;
                }, { passive: true });

                self.els.container.addEventListener('touchend', (e) => {
                    const diffX = e.changedTouches[0].clientX - touchstartX;
                    const diffY = e.changedTouches[0].clientY - startY;
                    if (Math.abs(diffX) > 30 || Math.abs(diffY) > 30) {
                        isSwiping = true;
                        clearTimeout(swipeTimeout);
                        swipeTimeout = setTimeout(() => isSwiping = false, 350);
                    }

                    if (self.isSpinning || self.isAnimating || UIEngine.isModalActive) return;

                    if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY)) {
                        if (diffX < -40) self.changeMonthAnimated('next');
                        else if (diffX > 40) self.changeMonthAnimated('prev');
                    }
                }, { passive: true });

                self.els.container.addEventListener('click', (e) => {
                    if (isSwiping) {
                        e.preventDefault();
                        e.stopPropagation();
                    }
                }, true);

            if (isPC && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
                    self.els.container.addEventListener('mouseenter', () => DataEngine.fetchQuotes(), { once: true, passive: true });
                }

              const handleCellInteraction = async (frame, type, e = null) => {
                    if (self.isSpinning || self.isYearView) return;
                    const cell = frame.closest('.fc-daygrid-day');
                    if (!cell) return;
                    const dateStr = cell.dataset.date;
                    const hoverAborted = () => type === 'hover' && (!frame.isConnected || UIEngine.isModalActive || UIEngine.currentHoveredFrame !== frame);

                    if (!DataEngine.initialLoaded) {
                        await DataEngine.fetchData();
                        if (self.isSpinning || self.isYearView || hoverAborted()) return;
                    }
                    if (!DataEngine.allLoaded && DataEngine.oldestLoadedDate && dateStr < DataEngine.oldestLoadedDate) {
                        await DataEngine.ensureAllLoaded(type === 'click');
                        if (self.isSpinning || self.isYearView || hoverAborted()) return;
                    }

                    const todayStr = Utils.getTodayStr();
                    const posts = DataEngine.postsByDate[dateStr];

                    const cellDateParts = dateStr.split('-');
                    const cellDateObj = new Date(cellDateParts[0], cellDateParts[1] - 1, cellDateParts[2]);
                    const landmarkInfo = Utils.getLandmarkIcon(cellDateObj);
                    const holidayInfo = Utils.getHolidayInfo(cellDateObj);
                    const isImportant = landmarkInfo || (holidayInfo && holidayInfo !== 'Σαββατοκύριακο' && holidayInfo !== 'Καλοκαιρινές Διακοπές');

                    if (!posts && dateStr > todayStr && !isImportant) {
                        if (type === 'hover' && !UIEngine.isModalActive) UIEngine.closeTooltip();
                        return;
                    }

                    let content = posts;
                    if (!posts) {
                        if (DataEngine.quotesArray.length === 0) {
                            await DataEngine.fetchQuotes();
                            if (self.isSpinning || self.isYearView || hoverAborted()) return;
                        }
                      if (!DataEngine.quotesByDate) DataEngine.quotesByDate = {};
                        if (!DataEngine.quotesByDate[dateStr]) {
                            const fullQuote = Utils.getQuote();
                            if (DataEngine.quotesArray.length > 0) DataEngine.quotesByDate[dateStr] = fullQuote;
                            content = [{ title: fullQuote, url: 'javascript:void(0);' }];
                        } else {
                            content = [{ title: DataEngine.quotesByDate[dateStr], url: 'javascript:void(0);' }];
                        }
                    }

                    if (type === 'click') {
                        clearMagnetDot();
                        if (!isPC && navigator.vibrate) navigator.vibrate(10);

                      if (posts && posts.length === 1 && !self.isTouchMode && isPC && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
                            if (e && (e.ctrlKey || e.metaKey)) {
                                window.open(posts[0].url, '_blank');
                            } else if (window._navigateToParentHash?.(posts[0].url)) {
                                UIEngine.closeTooltip();
                            } else {
                                window.open(posts[0].url, '_self');
                            }
                        } else {
                            UIEngine.showTooltip(frame, content, true, isPC);
                        }
                    } else if (type === 'hover' && isPC && !hoverAborted()) {
                        UIEngine.showTooltip(frame, content, false, isPC);
                    }
                };

               let hoverOpenTimer = null;

                self.els.container.addEventListener('click', (e) => {
                    clearTimeout(hoverOpenTimer);
                    if (isSwiping) { e.preventDefault(); return; }
                    const frame = e.target.closest('.fc-daygrid-day-frame');
                    if (frame) { e.preventDefault(); handleCellInteraction(frame, 'click', e); }
                });

                if (isPC) {
                    self.els.container.addEventListener('mouseover', (e) => {
                        if (self.isTouchMode || UIEngine.isModalActive) return;
                        const frame = e.target.closest('.fc-daygrid-day-frame');
                        if (frame) {
                            clearTimeout(UIEngine.hideTimeout);
                            if (frame !== UIEngine.currentHoveredFrame) {
                                clearTimeout(hoverOpenTimer);
                                UIEngine.currentHoveredFrame = frame;
                                const delay = frame.classList.contains('has-posts') ? 85 : 180;
                                hoverOpenTimer = setTimeout(() => {
                                    if (!self.isTouchMode && !UIEngine.isModalActive && frame.isConnected && UIEngine.currentHoveredFrame === frame) {
                                        handleCellInteraction(frame, 'hover');
                                    }
                                }, delay);
                            }
                        }
                    });

                    self.els.container.addEventListener('mouseout', (e) => {
                        if (self.isTouchMode || UIEngine.isModalActive) return;
                        const frame = e.target.closest('.fc-daygrid-day-frame');
                        const toTooltip = UIEngine.tooltip && UIEngine.tooltip.contains(e.relatedTarget);
                        if (frame && !frame.contains(e.relatedTarget) && !toTooltip) {
                            clearTimeout(hoverOpenTimer);
                            if (UIEngine.currentHoveredFrame === frame) UIEngine.currentHoveredFrame = null;
                            UIEngine.hideTimeout = setTimeout(UIEngine.closeTooltip, CONFIG.tooltipDelay);
                        }
                    });
                    self.els.container.addEventListener('mousemove', (e) => {
                        if (UIEngine.isModalActive || self.isSpinning || self.isYearView || self.isTouchMode) return;
                        const frame = e.target.closest('.fc-daygrid-day-frame.has-posts');
                        const dot = frame ? frame.querySelector('.post-dot') : null;

                        if (activeMagnetDot && activeMagnetDot !== dot) clearMagnetDot();
                        activeMagnetDot = dot;

                        if (dot && frame) {
                            const rect = frame.getBoundingClientRect();
                            const dx = e.clientX - (rect.left + rect.width / 2);
                            const dy = e.clientY - (rect.top + rect.height / 2);
                            dot.style.transform = `translate(${dx * 0.3}px, ${dy * 0.3}px) scale(1.4)`;
                            dot.style.background = '#4A90E2';
                            dot.style.boxShadow = '0 0 10px 3px rgba(74, 144, 226, 0.6)';
                        }
                    });

                    self.els.container.addEventListener('mouseleave', (e) => {
                        clearTimeout(hoverOpenTimer);
                        clearMagnetDot();
                        const toTooltip = UIEngine.tooltip && UIEngine.tooltip.contains(e.relatedTarget);
                        if (!UIEngine.isModalActive && !toTooltip) {
                            UIEngine.currentHoveredFrame = null;
                            UIEngine.hideTimeout = setTimeout(UIEngine.closeTooltip, CONFIG.tooltipDelay);
                        }
                    });
                }
            }
        };

        return self;
    };

    // ==========================================
    // 5. ΕΚΚΙΝΗΣΗ (MAIN CONTROLLER)
    // ==========================================
 const AppController = {
       init: () => {
            const suffixes = ['-mobile', ''];
            const activeWidgets = [];
          suffixes.forEach(suffix => {
                const container = document.getElementById(`calendar-container${suffix}`);
                const calEl = document.getElementById(`calendar${suffix}`);
             
                if (container && calEl && !calEl.classList.contains('fc')) {
                    activeWidgets.push(CalendarWidget(suffix));
                }
            });

         if (activeWidgets.length === 0) return;

    let bootStarted = false;
          const bootCalendars = async () => {
               if (bootStarted) return;
               bootStarted = true;
               try {
                   UIEngine.init();
                   activeWidgets.forEach(widget => widget.init());

                   const syncDayRollover = () => {
                       if (!document.hidden && !document.body.classList.contains('mob-gadgets-hidden')) {
                           activeWidgets.forEach(w => w.refreshTodayIfChanged?.());
                       }
                   };
                   document.addEventListener('visibilitychange', syncDayRollover);
                   window.addEventListener('pageshow', syncDayRollover);
                   window.addEventListener('mobGadgetsVisibility', (e) => { if (!e.detail?.hidden) syncDayRollover(); });
                   setInterval(syncDayRollover, 60000);

                   if (!DataEngine.initialLoaded) {
                       await DataEngine.fetchData();
                       activeWidgets.forEach(w => w.syncMountedCells());
                   }
               } catch (e) {
                   console.warn("Σφάλμα εκκίνησης Ημερολογίου:", e);
               }
           };

         observeNearStable(activeWidgets.map(w => w.els.container), bootCalendars, "250px");
        }
    };

 scheduleBelowFold(AppController.init);
})();

;(() => {
  "use strict";
     // DIMOFI
const CONFIG = Object.freeze({
    maxBasePosts: 15,
    targetDate: new Date("2021-09-11T00:00:00Z"),
    autoSlideIntervalMs: 3000, 
    animLockMs: 500,
    
  feedPopularUrl: "/feeds/posts/summary/-/" + encodeURIComponent("δημοφιλή") + "?alt=json&max-results=15",
    feedLabelsUrl: "/feeds/posts/summary?alt=json&q=" + encodeURIComponent("Διαπαιδαγώγηση|Ψυχολογία|Σχολείο|Υγεία|Παιχνίδι|Γενικά".split("|").map(l => `label:"${l}"`).join("|")) + "&max-results=50",
    
 safeImage: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgdYTGP-KF_2ZHc7ykgjO533JVSDXYPsg36Oi3XC0Z6UN-yEKAhpbsK5PME3r9Q_WeAXn-c20sWAmLR65slEVQSaYaDVKLuYQtaqbjuGyH71VxJxgZqWx5vG1JSCOFlqWswSphTn6Zup1d8Uz9Ie2Tq9CQeHmWBPusLJ7rc_bPJkiau4W47iSy6cSp60N4/s420-rw/Gemini_Generated_Image_1itzx51itzx51itz.png"
  
  });

  const DATA = Object.freeze({
    candidatePostsFor16: [
      { title: "Τα όρια δεν είναι φράχτες", link: "https://dimperist.blogspot.com/p/blog-page_8.html", image: "" },
    { title: "Αόρατος γονιός", link: "https://dimperist.blogspot.com/p/blog-page_1.html", image: "" },
    { title: "Πώς θα μεγαλώσουμε αυτόνομα και ανεξάρτητα παιδιά", link: "https://dimperist.blogspot.com/p/blog-page_13.html", image: "" },
    { title: "Τρόποι μείωσης της χρήσης οθονών από τα παιδιά", link: "https://dimperist.blogspot.com/p/blog-page.html", image: "" },
    { title: "10 τρόποι για να εκτιμά το παιδί τον εαυτό του", link: "https://dimperist.blogspot.com/p/10.html", image: "" },
    { title: "Τι κάνω όταν το παιδί μου θυμώνει;", link: "https://dimperist.blogspot.com/p/blog-page_86.html", image: "" },
    { title: "Παιδικές φοβίες: Αιτίες και Τρόποι Αντιμετώπισης", link: "https://dimperist.blogspot.com/p/blog-page_32.html", image: "" },
    { title: "Συναισθηματική ανάπτυξη & \"αρνητικά\" συναισθήματα", link: "https://dimperist.blogspot.com/p/blog-page_43.html", image: "" },
    { title: "Γράμμα παιδιού", link: "https://dimperist.blogspot.com/p/blog-page_71.html", image: "" },
    { title: "Το παιδί μου αντιμιλά, τι να κάνω;", link: "https://dimperist.blogspot.com/p/blog-page_98.html", image: "" },
    { title: "10 Συμβουλές για να αγαπήσουν τα «πρωτάκια» το σχολείο", link: "https://dimperist.blogspot.com/p/10_19.html", image: "" },
    { title: "Συμβουλές για καλύτερη επιστροφή στο σχολείο", link: "https://dimperist.blogspot.com/p/blog-page_19.html", image: "" },
    { title: "Οργάνωση μελέτης του παιδιού", link: "https://dimperist.blogspot.com/p/blog-page_20.html", image: "" },
    { title: "Πώς να κάνουμε τα παιδιά να αγαπήσουν τα βιβλία", link: "https://dimperist.blogspot.com/p/blog-page_29.html", image: "" },
    { title: "Τι ΝΑ κάνετε και τι να ΜΗΝ κάνετε με το διάβασμα", link: "https://dimperist.blogspot.com/p/blog-page_64.html", image: "" },
    { title: "Bullying - Σχολικός Εκφοβισμός", link: "https://dimperist.blogspot.com/p/bullying.html", image: "" },
    { title: "Παιδική παχυσαρκία: Πρόληψη και σωστές διατροφικές συνήθειες", link: "https://dimperist.blogspot.com/p/blog-page_85.html", image: "" },
{ title: "Η άσκηση ως τρόπος ζωής", link: "https://dimperist.blogspot.com/2026/01/blog-post_14.html", image: "" },
{ title: "Ανακαλύψτε το σωστό άθλημα για το παιδί σας", link: "https://dimperist.blogspot.com/2026/02/blog-post_5.html", image: "" },
{ title: "Προστατεύομαι από τους σεισμούς", link: "https://dimperist.blogspot.com/p/blog-page_59.html", image: "" },
    { title: "Ενθαρρύνουμε τη δημιουργικότητα των παιδιών", link: "https://dimperist.blogspot.com/p/blog-page_41.html", image: "" },
    { title: "Η σημασία του παιχνιδιού στην ανάπτυξη", link: "https://dimperist.blogspot.com/p/blog-page_83.html", image: "" },
    { title: "Δραστηριότητες που αναπτύσσουν τις μαθησιακές δεξιότητες", link: "https://dimperist.blogspot.com/p/blog-page_56.html", image: "" }
    ]
  });

 const STATE = {
    sliderPosts: []
  };

  // ==========================================
  // 3. UTILITIES (Εργαλεία)
  // ==========================================
  const Utils = {
    extractMedia: (entry) => {
     let imageUrl = "";
      let isVideo = false;
      // Έλεγχος και στο summary για συμβατότητα με ιστολόγια που χρησιμοποιούν "Σύντομη Ροή"
      const content = (entry.content && entry.content.$t) ? entry.content.$t : (entry.summary && entry.summary.$t ? entry.summary.$t : "");

      try {
  // Προσθήκη υποστήριξης για το youtube-nocookie.com (που χρησιμοποιούν τα σχολεία λόγω GDPR)
       const ytRegex = /(?:https?:)?\/\/(?:www\.)?(?:youtube(?:-nocookie)?\.com\/(?:shorts\/|[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i;
        const ytMatch = content.match(ytRegex);
        if (ytMatch && ytMatch[1]) {
          return { imageUrl: `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`, isVideo: true };
        }

    const imgRegex = /<img[^>]+src=["']([^"']+)["']/i;
        const imgMatch = content.match(imgRegex);
        if (imgMatch && imgMatch[1]) {
          imageUrl = imgMatch[1];
          if (imageUrl.includes("blogger.googleusercontent.com") || imageUrl.includes("bp.blogspot.com")) {
            imageUrl = imageUrl
              .replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, '/s420-rw/')
              .replace(/=(?:[swh]\d+[^/?#]*|d)$/i, '=s420-rw');
          }
          return { imageUrl, isVideo: false };
        }

        if (entry.media$thumbnail && entry.media$thumbnail.url) {
          const rawThumb = entry.media$thumbnail.url;
          const ytThumbMatch = rawThumb.match(/(?:youtube\.com|ytimg\.com)\/vi(?:_webp)?\/([a-zA-Z0-9_-]{11})/i);
          if (ytThumbMatch && ytThumbMatch[1]) {
            return { imageUrl: `https://img.youtube.com/vi/${ytThumbMatch[1]}/hqdefault.jpg`, isVideo: true };
          }
          imageUrl = rawThumb
            .replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, '/s420-rw/')
            .replace(/=(?:[swh]\d+[^/?#]*|d)$/i, '=s420-rw');
          return { imageUrl, isVideo: false };
        }
      } catch (err) {}

      return { imageUrl: CONFIG.safeImage, isVideo: false };
    },

    getLink: (entry) => {
      const linkObj = entry.link.find(l => l.rel === "alternate");
      return linkObj ? linkObj.href : "javascript:void(0)";
    }
  };

const ApiManager = {
    fetchData: async () => {
      if (!document.getElementById('slider-content-desktop') && !document.getElementById('slider-content-mobile')) return;

      try {
        const DIMOFI_CACHE_KEY = 'dimper_dimofi_v3';
        let loadedFromCache = false;
        try {
          sessionStorage.removeItem('dimper_dimofi_v2');
          const cachedRaw = sessionStorage.getItem(DIMOFI_CACHE_KEY);
          if (cachedRaw) {
            const parsed = JSON.parse(cachedRaw);
            if (parsed && (Date.now() - parsed.ts < 900000) && Array.isArray(parsed.posts) && parsed.posts.length) {
              STATE.sliderPosts = parsed.posts;
              loadedFromCache = true;
            }
          }
        } catch (e) {}

    if (!loadedFromCache) {
          const p1Shared = await SharedBlogData.getFirstPostsPage().catch(() => null);
          const shared = p1Shared?.items || SharedBlogData.peekCachedPostsSummary();
          const isFullShared = Boolean(p1Shared?.complete);
          if (shared && shared.length) {
            const pickSet = new Set(["Διαπαιδαγώγηση", "Ψυχολογία", "Σχολείο", "Υγεία", "Παιχνίδι", "Γενικά"]);
            for (let i = 0; i < shared.length && STATE.sliderPosts.length < CONFIG.maxBasePosts; i++) {
              const tup = shared[i];
              const cats = tup[4] ? tup[4].split("|") : [];
              if (!cats.includes("δημοφιλή")) continue;
              const pubDate = new Date(tup[0]);
              if (pubDate < CONFIG.targetDate) continue;
              const rawTh = tup[3] || "";
              const isVid = /(?:youtube\.com|ytimg\.com)\/vi/i.test(rawTh);
              const imgUrl = rawTh
                ? (isVid
                    ? rawTh.replace(/\/default\.jpg$/i, "/hqdefault.jpg")
                    : rawTh.replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, "/s420-rw/").replace(/=(?:[swh]\d+[^/?#]*|d)$/i, "=s420-rw"))
                : CONFIG.safeImage;
              STATE.sliderPosts.push({
                title: tup[1],
                link: tup[2] || "javascript:void(0)",
                image: imgUrl,
                isVideo: isVid,
                date: pubDate.toLocaleDateString("el-GR", { day: "2-digit", month: "2-digit", year: "numeric" })
              });
            }
            const candidates = [...DATA.candidatePostsFor16];
            let lblCnt = 0;
            for (let i = 0; i < shared.length && lblCnt < 50; i++) {
              const tup = shared[i];
              const cats = tup[4] ? tup[4].split("|") : [];
              if (!cats.some(c => pickSet.has(c))) continue;
              lblCnt++;
              const rawTh = tup[3] || "";
              const isVid = /(?:youtube\.com|ytimg\.com)\/vi/i.test(rawTh);
              const imgUrl = rawTh
                ? (isVid
                    ? rawTh.replace(/\/default\.jpg$/i, "/hqdefault.jpg")
                    : rawTh.replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, "/s420-rw/").replace(/=(?:[swh]\d+[^/?#]*|d)$/i, "=s420-rw"))
                : CONFIG.safeImage;
              candidates.push({
                title: tup[1],
                link: tup[2] || "javascript:void(0)",
                image: imgUrl,
                isVideo: isVid,
                date: tup[0] ? new Date(tup[0]).toLocaleDateString("el-GR", { day: "2-digit", month: "2-digit", year: "numeric" }) : ""
              });
            }
            const weekNum = Math.floor(Date.now() / (1000 * 60 * 60 * 24 * 7));
            const weeklyPick = candidates[weekNum % candidates.length];
            const targetIndex = Math.min(1, STATE.sliderPosts.length);
            STATE.sliderPosts.splice(targetIndex, 0, {
              title: weeklyPick.title,
              link: weeklyPick.link,
              image: weeklyPick.image || CONFIG.safeImage,
              isVideo: weeklyPick.isVideo || false,
              isWeekly: true,
              date: weeklyPick.date || ""
            });
            if (STATE.sliderPosts.length > CONFIG.maxBasePosts + 1) {
              STATE.sliderPosts = STATE.sliderPosts.slice(0, CONFIG.maxBasePosts + 1);
            }
            if (isFullShared ? STATE.sliderPosts.length > 1 : STATE.sliderPosts.length >= 6) {
              loadedFromCache = true;
              try { sessionStorage.setItem(DIMOFI_CACHE_KEY, JSON.stringify({ ts: Date.now(), posts: STATE.sliderPosts })); } catch (e) {}
            } else {
              STATE.sliderPosts = [];
            }
          }
        }

        if (!loadedFromCache) {
          const [popularRes, labelsRes] = await Promise.all([
            fetch(CONFIG.feedPopularUrl).then(r => r.ok ? r.json() : null).catch(() => null),
            fetch(CONFIG.feedLabelsUrl).then(r => r.ok ? r.json() : null).catch(() => null)
          ]);

          if (popularRes?.feed?.entry) {
            await Promise.all(popularRes.feed.entry.map(async (ent) => {
              if (ent.media$thumbnail?.url || new Date(ent.published?.$t || 0) < CONFIG.targetDate) return;
              const alt = ent.link?.find(l => l.rel === "alternate")?.href;
              if (!alt) return;
              try {
                const p = new URL(alt, window.location.origin).pathname;
                const r = await fetch(`/feeds/posts/default?alt=json&path=${encodeURIComponent(p)}`);
                if (r.ok) {
                  const d = await r.json();
                  if (d?.feed?.entry?.[0]?.content) ent.content = d.feed.entry[0].content;
                }
              } catch (e) {}
            }));
            ApiManager.processPopularPosts(popularRes);
          }
          ApiManager.processWeeklyPick(labelsRes);

          if (STATE.sliderPosts.length) {
            try {
              sessionStorage.setItem(DIMOFI_CACHE_KEY, JSON.stringify({ ts: Date.now(), posts: STATE.sliderPosts }));
            } catch (e) {}
          }
        }

        // Η Έξυπνη Λούπα: Βρίσκει ταυτόχρονα το Desktop και το Mobile HTML!
        ["-desktop", "-mobile"].forEach(suffix => SliderManager.buildWidget(suffix));
        
    } catch (error) {
        ["-desktop", "-mobile"].forEach(suffix => {
          const container = document.getElementById(`slider-content${suffix}`);
          if (!container) return;
          container.innerHTML =
            '<div class="sl-err-card is-compact">' +
              '<span class="sl-err-ic">📡</span>' +
              '<div class="sl-err-ttl">Προσωρινή αδυναμία φόρτωσης</div>' +
              '<button type="button" class="sl-err-btn">Δοκιμή ξανά ↻</button>' +
            '</div>';
          container.querySelector('.sl-err-btn')?.addEventListener('click', () => {
            container.innerHTML = '<div class="sl-err-card is-compact"><span class="sl-err-ic">⏳</span><div class="sl-err-ttl">Φόρτωση...</div></div>';
            ApiManager.fetchData();
          }, { once: true });
        });
      }
    },

   processPopularPosts: (json) => {
      // Ασφαλής ανάγνωση για να μην κρασάρει αν το json ή το feed λείπουν
      const entries = (json && json.feed && json.feed.entry) ? json.feed.entry : [];
      for (const entry of entries) {
        if (STATE.sliderPosts.length >= CONFIG.maxBasePosts) break;
        
        const publishedDate = new Date(entry.published.$t);
       if (publishedDate >= CONFIG.targetDate) {
          const media = Utils.extractMedia(entry);
          
          // ΝΕΟ: Μορφοποίηση ημερομηνίας (Ημέρα/Μήνας/Έτος)
          const formattedDate = publishedDate.toLocaleDateString('el-GR', { day: '2-digit', month: '2-digit', year: 'numeric' });

          STATE.sliderPosts.push({
            title: entry.title.$t,
            link: Utils.getLink(entry),
            image: media.imageUrl,
            isVideo: media.isVideo,
            date: formattedDate // <-- ΝΕΟ: Αποθηκεύουμε την ημερομηνία
          });
        }
      }
    },

processWeeklyPick: (json) => {
      let candidates = [...DATA.candidatePostsFor16];
      // Ασφαλής ανάγνωση αν το API αποτύχει
      const entries = (json && json.feed && json.feed.entry) ? json.feed.entry : [];
     entries.forEach(entry => {
        const media = Utils.extractMedia(entry);
        
        // ΝΕΟ: Ελέγχει αν υπάρχει ημερομηνία (για να μην βγάλει σφάλμα στις χειροκίνητες αναρτήσεις)
        const formattedDate = entry.published ? new Date(entry.published.$t).toLocaleDateString('el-GR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : "";

        candidates.push({
          title: entry.title.$t,
          link: Utils.getLink(entry),
          image: media.imageUrl,
          isVideo: media.isVideo,
          date: formattedDate // <-- ΝΕΟ
        });
      });

   const weekNum = Math.floor(Date.now() / (1000 * 60 * 60 * 24 * 7));
      const weeklyPick = candidates[weekNum % candidates.length];

    const weeklyPostObj = {
        title: weeklyPick.title,
        link: weeklyPick.link,
        image: weeklyPick.image || CONFIG.safeImage,
        isVideo: weeklyPick.isVideo || false,
        isWeekly: true,
        date: weeklyPick.date || ""
      };

      const targetIndex = Math.min(1, STATE.sliderPosts.length);
      STATE.sliderPosts.splice(targetIndex, 0, weeklyPostObj);

      if (STATE.sliderPosts.length > CONFIG.maxBasePosts + 1) {
        STATE.sliderPosts = STATE.sliderPosts.slice(0, CONFIG.maxBasePosts + 1);
      }
    }
  };

 // ==========================================
  // 5. SLIDER MANAGER (UI & DOM - Universal)
  // ==========================================
  const SliderManager = {
    buildWidget: (suffix) => {
      // Στοχεύει δυναμικά το -desktop ή το -mobile
      const container = document.getElementById(`slider-content${suffix}`);
      const wrapper = document.getElementById(`custom-post-slider${suffix}`);
      if (!container || !wrapper) return; // Αν δεν το βρει, πάει στο επόμενο!

      const arrowPrev = wrapper.querySelector('.arrow-prev');
      const arrowNext = wrapper.querySelector('.arrow-next');

      if (STATE.sliderPosts.length === 0) {
        container.innerHTML = "<p style='text-align:center; padding:20px; color:#a90e0e;'>Δεν βρέθηκαν δημοφιλείς αναρτήσεις.</p>";
        if (arrowPrev) arrowPrev.classList.add('hidden-arrow');
        if (arrowNext) arrowNext.classList.add('hidden-arrow');
        return;
      }

    const fragment = document.createDocumentFragment();
      const slideEls = [];

    STATE.sliderPosts.forEach((post, index) => {
        const slide = document.createElement('div');
        slide.className = `slide-item${index === 0 ? " active" : ""}${post.isWeekly ? " is-weekly-pick" : ""}`;

        const weeklyBadge = post.isWeekly ? `<div class="weekly-pick-badge">⭐ Πρόταση Εβδομάδας</div>` : "";
        const videoBadge = post.isVideo ? `<div class="video-badge">&#9654;</div>` : "";

        const safeTitle = String(post.title || "")
          .replace(/^⭐\s*/, '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');

        const counterDate = post.date ? `${index + 1} / ${STATE.sliderPosts.length} <span style="opacity: 0.65; margin-left: 5px; padding-left: 5px; border-left: 1px solid rgba(255,255,255,0.3); font-weight: normal;">${post.date}</span>` : `${index + 1} / ${STATE.sliderPosts.length}`;
        const imgAttrs = index === 0
          ? `src="${post.image}" loading="lazy" decoding="async"`
          : `data-src="${post.image}" decoding="async"`;

        slide.innerHTML = `
          <a href="${post.link}" class="slide-link">
            ${weeklyBadge}
            ${videoBadge}
            <div class="slide-counter">${counterDate}</div>
            <img ${imgAttrs} alt="${safeTitle}" onerror="this.onerror=null; this.src='${CONFIG.safeImage}';">
            <div class="slide-title-wrapper">
              <div class="slide-title">${safeTitle}</div>
            </div>
          </a>
        `;
        slideEls.push(slide);
        fragment.appendChild(slide);
      });

    container.innerHTML = "";
      container.appendChild(fragment);

      const PARK_GIF = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
      const imgEls = slideEls.map(s => s.querySelector("img"));

      const hydrateSlideImg = (idx) => {
        const img = imgEls[idx];
        if (img?.dataset.src) {
          img.src = img.dataset.src;
          img.removeAttribute("data-src");
        }
      };

      const parkFarSlides = (cur) => {
        const len = imgEls.length;
        if (len <= 4) return;
        const next = (cur + 1) % len;
        const prev = (cur - 1 + len) % len;
        for (let k = 0; k < len; k++) {
          if (k === cur || k === next || k === prev) continue;
          const im = imgEls[k];
          const s = im?.getAttribute("src");
          if (s && !s.startsWith("data:")) {
            im.dataset.src = s;
            im.src = PARK_GIF;
          }
        }
      };

      if (slideEls.length > 1) {
        setTimeout(() => hydrateSlideImg(1), 600);
        const warmPrevOnce = () => hydrateSlideImg(slideEls.length - 1);
        wrapper.addEventListener("touchstart", warmPrevOnce, { once: true, passive: true });
        wrapper.addEventListener("pointerenter", warmPrevOnce, { once: true, passive: true });
      }

      const localState = {
        currentIndex: 0,
        autoSlideTimer: null,
        isAnimating: false,
        touchStartX: 0,
        touchStartY: 0,
        isSwiping: false,
        isHovered: false,
        leavingEl: null
      };

      const showSlide = (index) => {
        if (slideEls.length === 0) return;

        const prevEl = slideEls[localState.currentIndex];
        if (prevEl) {
          prevEl.classList.remove("active");
          prevEl.classList.add("is-leaving");
          localState.leavingEl = prevEl;
        }

        if (index >= STATE.sliderPosts.length) localState.currentIndex = 0;
        else if (index < 0) localState.currentIndex = STATE.sliderPosts.length - 1;
        else localState.currentIndex = index;

        const cur = localState.currentIndex;
        hydrateSlideImg(cur);
        hydrateSlideImg((cur + 1) % slideEls.length);
        hydrateSlideImg((cur - 1 + slideEls.length) % slideEls.length);

        slideEls[cur].classList.remove("is-leaving");
        slideEls[cur].classList.add("active");
      };

      const moveSlide = (step) => {
        if (localState.isAnimating) return;
        localState.isAnimating = true;

        showSlide(localState.currentIndex + step);
        resetAutoSlide();

        setTimeout(() => {
          if (localState.leavingEl) {
            localState.leavingEl.classList.remove("is-leaving");
            localState.leavingEl = null;
          }
          parkFarSlides(localState.currentIndex);
          localState.isAnimating = false;
        }, CONFIG.animLockMs);
      };

      localState.isVisible = !("IntersectionObserver" in window);

 const startAutoSlide = () => {
        clearInterval(localState.autoSlideTimer);
        if (document.documentElement.classList.contains('a11y-no-animations') || !localState.isVisible || document.hidden) return;
        localState.autoSlideTimer = setInterval(() => {
          if (_isPageScrollingNow || performance.now() < _fastScrollingUntil) return;
          moveSlide(1);
        }, CONFIG.autoSlideIntervalMs);
      };
      wrapper.addEventListener('a11y-anim-sync', () => {
        if (document.documentElement.classList.contains('a11y-no-animations')) {
          clearInterval(localState.autoSlideTimer);
        } else {
          resetAutoSlide();
        }
      });

      if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
          localState.isVisible = Boolean(entries[0]?.isIntersecting);
          if (!localState.isVisible) clearInterval(localState.autoSlideTimer);
          else resetAutoSlide();
        }, { threshold: 0.05 }).observe(wrapper);
      }

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) clearInterval(localState.autoSlideTimer);
        else resetAutoSlide();
      });

    const resetAutoSlide = () => {
        clearInterval(localState.autoSlideTimer);
        // Ξεκινάει ΞΑΝΑ το auto-slide ΜΟΝΟ αν το ποντίκι ΔΕΝ είναι πάνω στο slider
        if (STATE.sliderPosts.length > 1 && !localState.isHovered) startAutoSlide();
      };

    if (STATE.sliderPosts.length > 1) {
        // Κλειδώνει την περιοχή για να αποτρέψει το "Go Back" gesture των κινητών κατά το swipe του slider
        wrapper.style.touchAction = "pan-y";
        
        if (arrowPrev) {
          arrowPrev.classList.remove('hidden-arrow');
          arrowPrev.onclick = (e) => { e.preventDefault(); moveSlide(-1); }; // Αντικατάσταση event listener με onclick
        }
        if (arrowNext) {
          arrowNext.classList.remove('hidden-arrow');
          arrowNext.onclick = (e) => { e.preventDefault(); moveSlide(1); };  // Αντικατάσταση event listener με onclick
        }
        
        startAutoSlide();

      // Εκτέλεση των συμβάντων hover ΜΟΝΟ σε συσκευές με ποντίκι, αποτρέποντας το πάγωμα σε οθόνες αφής
        if (window.matchMedia("(hover: hover)").matches) {
          wrapper.addEventListener("mouseenter", () => {
            localState.isHovered = true;
            clearInterval(localState.autoSlideTimer);
          }, { passive: true });
          
          wrapper.addEventListener("mouseleave", () => {
            localState.isHovered = false;
            resetAutoSlide();
          }, { passive: true });
        }
        
       wrapper.addEventListener("touchstart", (e) => {
          clearInterval(localState.autoSlideTimer);
          localState.touchStartX = e.changedTouches[0].screenX;
          localState.touchStartY = e.changedTouches[0].screenY;
          localState.isSwiping = false; // Μηδενισμός σε κάθε άγγιγμα
        }, { passive: true });

       wrapper.addEventListener("touchend", (e) => {
          const diffX = localState.touchStartX - e.changedTouches[0].screenX;
          const diffY = localState.touchStartY - e.changedTouches[0].screenY;
          
        // Αποτροπή ακούσιας αλλαγής διαφάνειας κατά το λοξό/πλάγιο κάθετο σκρολάρισμα της σελίδας
          if (Math.abs(diffX) > Math.abs(diffY) * 2 && Math.abs(diffX) > 40) {
            localState.isSwiping = true;
            
        // ΝΕΟ: Αυξημένος χρόνος (400ms) για να καλύψει σίγουρα την καθυστέρηση εικονικού κλικ (ghost click) των κινητών
            setTimeout(() => { localState.isSwiping = false; }, 400);
            if (diffX > 0) moveSlide(1);    
            else moveSlide(-1); 
          }
      resetAutoSlide();
        }, { passive: true });

        // ΝΕΟ FIX: Ξεπαγώνει την αυτόματη εναλλαγή όταν ο browser ακυρώνει την αφή (π.χ. κάθετο σκρολάρισμα)
        wrapper.addEventListener("touchcancel", () => {
          localState.isSwiping = false;
          resetAutoSlide();
        }, { passive: true });

        // FIX Bug 2: Ακύρωση του link (κλικ) αν ο χρήστης μόλις έκανε swipe
        wrapper.addEventListener("click", (e) => {
          if (localState.isSwiping) {
            e.preventDefault();
            localState.isSwiping = false;
          }
        });
      } else {
        if (arrowPrev) arrowPrev.classList.add('hidden-arrow');
        if (arrowNext) arrowNext.classList.add('hidden-arrow');
      }
    }
  };

 // ==========================================
  // 6. ΕΚΚΙΝΗΣΗ (Μόνο όταν πλησιάσει στην οθόνη)
  // ==========================================
const bootDimofi = () => {
    const targets = ['custom-post-slider-desktop', 'custom-post-slider-mobile']
      .map(id => document.getElementById(id))
      .filter(Boolean);
    if (!targets.length) return;
    observeNearStable(targets, ApiManager.fetchData, "350px");
  };

 scheduleBelowFold(bootDimofi);

})();


;(() => {
    "use strict";
 //DIAKOPEK
   const CONFIG = Object.freeze({
        messageDelay: 7000,
        storageKey: "holidayShownMsgs", // Κοινό κλειδί αποθήκευσης και για τα 2!
        jsonUrl: 'https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/diakopeka.json'
    });

    // Το DOM πλέον έχει δύο θήκες για να βρει και το κινητό και το PC
    const DOM = { mobile: null, pc: null };
const DataEngine = {
        hasFetched: false,
        fetchPromise: null,
        messagesArray: ["Μείνε προσηλωμένος στον στόχο σου. Οι διακοπές είναι η ανταμοιβή σου! 🏖️"],
      fetchMessages: () => {
          if (DataEngine.hasFetched) return Promise.resolve();
          if (DataEngine.fetchPromise) return DataEngine.fetchPromise;
          DataEngine.fetchPromise = (async () => {
            try {
               const response = await fetch(CONFIG.jsonUrl);
                if (!response.ok) throw new Error("Bad response");
                const data = await response.json();
                if (data && Array.isArray(data.messages) && data.messages.length > 0) {
                    DataEngine.messagesArray = data.messages;
                }
            } catch (e) {
                console.warn("Το JSON με τα μηνύματα δεν φόρτωσε.");
                DataEngine.messagesArray = ["Μείνε προσηλωμένος στον στόχο σου. Οι διακοπές είναι η ανταμοιβή σου! 🏖️"];
            } finally {
                DataEngine.hasFetched = true;
                DataEngine.fetchPromise = null;
            }
          })();
          return DataEngine.fetchPromise;
        }
    };
    const Utils = {
        getOrthodoxEaster: (year) => {
            const a = year % 19, b = year % 4, c = year % 7;
            const d = (19 * a + 15) % 30;
            const e = (2 * b + 4 * c + 6 * d + 6) % 7;
            const date = new Date(year, 2, 22);
            date.setDate(date.getDate() + (d + e + 13));
            return date;
        },
        getDayOfYear: (dateObj) => {
            const start = new Date(dateObj.getFullYear(), 0, 0);
            const diff = dateObj - start + (start.getTimezoneOffset() - dateObj.getTimezoneOffset()) * 60000;
            return Math.floor(diff / (1000 * 60 * 60 * 24));
        },
        safeStorageGet: (key) => {
            try { return JSON.parse(sessionStorage.getItem(key)) || []; } 
            catch (e) { return []; }
        },
        safeStorageSet: (key, val) => {
            try { sessionStorage.setItem(key, JSON.stringify(val)); } 
            catch (e) {}
        },
      // --- ΝΕΟ 1: Εκθετική Καμπύλη Κούρασης (Bezier) ---
        getBurnoutCurve: (currentDay, startDay, totalDays, startLevel, endLevel) => {
            // Υπολογίζουμε πόσο % της σχολικής περιόδου έχει περάσει (από 0.0 έως 1.0)
            let progress = Math.max(0, Math.min(1, (currentDay - startDay) / totalDays));
            
            // Εδώ γίνεται η μαγεία: Υψώνουμε την πρόοδο στη δύναμη του 2.5
            // Έτσι, στην αρχή της περιόδου δεν καταλαβαίνουν τίποτα, και στο τέλος... καταρρέουν!
            let curve = Math.pow(progress, 2.5);
            
            return startLevel - ((startLevel - endLevel) * curve);
        }
    };

  const CoreEngine = {
        lastSig: "",
        update: () => {
            const now = new Date();
            const year = now.getFullYear();

            // Υπολογισμοί Ημερομηνιών (ΜΟΝΟ ΜΙΑ ΦΟΡΑ)
            const easterDate = Utils.getOrthodoxEaster(year);
            const easterStart = new Date(easterDate.getTime());
            easterStart.setDate(easterStart.getDate() - 8);
            easterStart.setHours(0, 0, 0, 0);
            
            const easterEnd = new Date(easterStart.getTime());
            easterEnd.setDate(easterStart.getDate() + 15);
            easterEnd.setHours(23, 59, 59, 999);

            const summerStart = new Date(year, 5, 16, 0, 0, 0);
            const summerEnd = new Date(year, 8, 10, 23, 59, 59);

            let xmasStart = new Date(year, 11, 24, 0, 0, 0);
            const xmasEnd = new Date(year + (now.getMonth() === 0 ? 0 : 1), 0, 7, 23, 59, 59);
            if (now.getMonth() === 0 && now.getDate() <= 7) {
                xmasStart = new Date(year - 1, 11, 24, 0, 0, 0);
            }

        const isHoliday = ((now >= summerStart && now <= summerEnd) ||
                               (now >= xmasStart && now <= xmasEnd) ||
                               (now >= easterStart && now <= easterEnd));

            let nextIcon = "&#10024;";
            let nextText = '<span class="holiday-days">Καλές διακοπές!</span>';
            let holidaySeason = (now >= summerStart && now <= summerEnd)
                ? "summer"
                : ((now >= easterStart && now <= easterEnd) ? "spring" : "festive");

            if (!isHoliday) {
                const targets = [
                    { name: "για τις διακοπές του Πάσχα", date: easterStart, icon: "🐣", season: "spring" },
                    { name: "για το Καλοκαίρι", date: summerStart, icon: "🏝️", season: "summer" },
                    { name: "για τα Χριστούγεννα", date: xmasStart, icon: "🎄", season: "festive" }
                ].sort((a, b) => a.date - b.date);

                let next = targets.find(t => t.date > now);
                if (!next) {
                    const nextEaster = Utils.getOrthodoxEaster(year + 1);
                    nextEaster.setDate(nextEaster.getDate() - 8);
                    next = { name: "για το Πάσχα", date: nextEaster, icon: "🐣", season: "spring" };
                }

                const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                const targetDate = new Date(next.date.getFullYear(), next.date.getMonth(), next.date.getDate());
                const diffDays = Math.round((targetDate - today) / (1000 * 60 * 60 * 24));

                nextIcon = next.icon;
                holidaySeason = next.season;
                const daysText = diffDays === 1 ? "Μένει 1 ημέρα" : `Μένουν ${diffDays} ημέρες`;
                nextText = `<span class="holiday-days">${daysText}</span> ${next.name}`;
            }

            // Υπολογισμοί Μπαταρίας (ΜΟΝΟ ΜΙΑ ΦΟΡΑ)
            const dayOfYear = Utils.getDayOfYear(now);
            const easterStartDay = Utils.getDayOfYear(easterStart);
            let batLevel = 50;
            const m = now.getMonth() + 1, d = now.getDate();
            const isEaster = (now >= easterStart && now <= easterEnd);
            const isSummer = (m === 6 && d >= 16) || (m === 7) || (m === 8) || (m === 9 && d <= 10);
            const isXmas = (m === 12 && d >= 24) || (m === 1 && d <= 7);

            if (isSummer) {
                const summerStartDay = Utils.getDayOfYear(new Date(now.getFullYear(), 5, 16));
                batLevel = 5 + ((dayOfYear - summerStartDay) * 1.31); 
            } else if (isXmas) {
                const xmasStartCalc = new Date(now.getFullYear() - (m === 1 ? 1 : 0), 11, 22);
                const xmasDay = Math.floor((now - xmasStartCalc) / 86400000);
                batLevel = 50 + (xmasDay * 1.87); 
            } else if (isEaster) {
                batLevel = 40 + ((dayOfYear - easterStartDay + 1) * 1.87);
            } else {
    const schoolStartDay = Utils.getDayOfYear(new Date(year, 8, 11));
    const xmasStartDay = Utils.getDayOfYear(xmasStart);
    const autumnDays = xmasStartDay - schoolStartDay;

    if (dayOfYear >= schoolStartDay) {
        batLevel = Utils.getBurnoutCurve(dayOfYear, schoolStartDay, autumnDays, 100, 47); 
    } else if (dayOfYear >= 8 && dayOfYear < easterStartDay) {
                    const daysToEaster = easterStartDay - 8;
                    batLevel = Utils.getBurnoutCurve(dayOfYear, 8, daysToEaster, 80, 40); 
                } else {
                    const summerStartDay = Utils.getDayOfYear(new Date(now.getFullYear(), 5, 16));
                    const daysToSummer = Math.max(1, summerStartDay - (easterStartDay + 15));
                    batLevel = Utils.getBurnoutCurve(dayOfYear, easterStartDay + 15, daysToSummer, 70, 5); 
                }
            }

        batLevel = Math.max(5, Math.min(100, Math.round(batLevel)));
            const batTextHTML = `Μπαταρία Δασκάλων: ${batLevel}% ${isHoliday ? '<span class="charging-icon">⚡</span>' : ''}`;
            const batStateCls = isHoliday ? "bat-charging" : (batLevel <= 20 ? "bat-low" : (batLevel <= 50 ? "bat-mid" : "bat-high"));

            const stateSig = `${nextIcon}|${nextText}|${batLevel}|${holidaySeason}|${batStateCls}`;
            if (CoreEngine.lastSig === stateSig) return;
            CoreEngine.lastSig = stateSig;

            Object.values(DOM).forEach(widget => {
                if (!widget) return;
                if (widget.widgetBox.dataset.holidaySeason !== holidaySeason) {
                    widget.widgetBox.dataset.holidaySeason = holidaySeason;
                }
                widget.icon.innerHTML = nextIcon;
                widget.display.innerHTML = nextText;
                widget.batFill.style.width = batLevel + '%';
                widget.batFill.className = `battery-fill ${batStateCls}`;
                widget.batText.innerHTML = batTextHTML;
            });
        }
    };

const MessageManager = {
        isShowing: { mobile: false, pc: false },
        isLoading: { mobile: false, pc: false },
        timeout: { mobile: null, pc: null },

        show: async (e, platform) => {
            e.stopPropagation();

            const widget = DOM[platform];
            if (!widget) return;

            if (e.target && e.target.closest && (e.target.closest('#holiday-secret-message-mobile') || e.target.closest('#holiday-secret-message'))) return;

            const isTouch = window.matchMedia("(pointer: coarse)").matches || window.innerWidth <= 768;
            if (isTouch && platform === 'mobile' && navigator.vibrate) {
                navigator.vibrate(50);
            }

            if (MessageManager.isShowing[platform]) {
                MessageManager.hide(null, platform);
                return;
            }
            if (MessageManager.isLoading[platform]) return;

            if (!DataEngine.hasFetched) {
                MessageManager.isLoading[platform] = true;
                await DataEngine.fetchMessages();
                MessageManager.isLoading[platform] = false;
            }
            if (DataEngine.messagesArray.length === 0) return;
            
            MessageManager.isShowing[platform] = true;
            widget.mainContent.style.display = 'none';
            widget.secretBox.style.display = 'block';
            
            let shown = Utils.safeStorageGet(CONFIG.storageKey);
            if (shown.length >= DataEngine.messagesArray.length) shown = []; 
            
            const available = DataEngine.messagesArray.map((_, i) => i).filter(i => !shown.includes(i));
            const randomIdx = available[Math.floor(Math.random() * available.length)];
            
            shown.push(randomIdx);
            Utils.safeStorageSet(CONFIG.storageKey, shown);
            
            widget.secretBox.innerHTML = DataEngine.messagesArray[randomIdx];

           if (!MessageManager.outsideBound) {
                MessageManager.outsideBound = true;
                document.addEventListener('click', MessageManager.hide, { passive: true });
            }
            clearTimeout(MessageManager.timeout[platform]);
            MessageManager.timeout[platform] = setTimeout(() => MessageManager.hide(null, platform), CONFIG.messageDelay);
        },
        
       hide: (e, specificPlatform) => {
            if (e && e.target && e.target.closest && (e.target.closest('#holiday-secret-message-mobile') || e.target.closest('#holiday-secret-message'))) return;
            
            const platforms = specificPlatform ? [specificPlatform] : ['mobile', 'pc'];

            platforms.forEach(platform => {
                if (!MessageManager.isShowing[platform]) return;
                const widget = DOM[platform];
                if (widget) {
                    clearTimeout(MessageManager.timeout[platform]);
                    widget.secretBox.style.display = 'none';
                    widget.mainContent.style.display = '';
                    MessageManager.isShowing[platform] = false;
                }
            });
            if (MessageManager.outsideBound && !MessageManager.isShowing.mobile && !MessageManager.isShowing.pc) {
                MessageManager.outsideBound = false;
                document.removeEventListener('click', MessageManager.hide);
            }
        }
    };

    const App = {
        init: () => {
            const canHover = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
            const setups = [
                { platform: 'mobile', suffix: '-mobile' },
                { platform: 'pc', suffix: '' }
            ];

            setups.forEach(({ platform, suffix }) => {
                const widgetBox = document.getElementById(`holiday-widget-box${suffix}`);
                if (widgetBox) {
                    DOM[platform] = {
                        widgetBox: widgetBox,
                        mainContent: document.getElementById(`holiday-main-content${suffix}`),
                        secretBox: document.getElementById(`holiday-secret-message${suffix}`),
                        display: document.getElementById(`h-countdown${suffix}`),
                        icon: document.getElementById(`h-icon${suffix}`),
                        batFill: document.getElementById(`bat-fill${suffix}`),
                        batText: document.getElementById(`bat-text${suffix}`)
                    };
                    if (canHover) {
                        widgetBox.addEventListener('mouseenter', DataEngine.fetchMessages, { once: true, passive: true });
                    }
                    widgetBox.addEventListener('click', (e) => MessageManager.show(e, platform));
                }
            });

            if (!DOM.mobile && !DOM.pc) return;

          CoreEngine.update();
            const syncHolidayClock = () => {
                if (!document.hidden && !document.body.classList.contains('mob-gadgets-hidden')) CoreEngine.update();
            };
            setInterval(syncHolidayClock, 300000);
            document.addEventListener('visibilitychange', syncHolidayClock);
            window.addEventListener('mobGadgetsVisibility', (e) => { if (!e.detail?.hidden) syncHolidayClock(); });
        }
    };

  const bootDiakopek = () => {
        const boxes = [document.getElementById("holiday-widget-box-mobile"), document.getElementById("holiday-widget-box")].filter(Boolean);
        if (!boxes.length) return;
        observeNearStable(boxes, App.init, "300px");
    };

  scheduleBelowFold(bootDiakopek);
})();

;(() => {
  "use strict";

  // GRIF + ΠΑΡΟΙΜΙΑ ΗΜΕΡΑΣ + ΞΕΧΑΣΜΕΝΗ ΛΕΞΗ ΕΒΔΟΜΑΔΑΣ (0 KB Lazy On-Demand JSON)
  const CONFIG = Object.freeze({
    jsonUrl: "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/grifakivasi.json",
    langJsonUrl: "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/paroimies2.json"
  });

  const WIDGETS_CONFIG = [
    { boxId: "daily-riddle-box-mobile", qId: "daily-riddle-question-mobile", aId: "daily-riddle-answer-mobile" },
    { boxId: "daily-riddle-box", qId: "daily-riddle-question", aId: "daily-riddle-answer" }
  ];

const FALLBACK_PROVERBS = [{
    emoji: "🧺",
    text: "Φασούλι το φασούλι γεμίζει το σακούλι.",
    meaning: "Με μικρά, σταθερά βήματα και υπομονή κάθε μέρα πετυχαίνουμε κάτι μεγάλο.",
    example: "Διαβάζοντας λίγες σελίδες κάθε μέρα τελείωσα όλο το βιβλίο!",
    origin: "Παλιά μάζευαν τα όσπρια ένα-ένα μέχρι να γεμίσει ο σάκος.",
    mission: "Πες αυτή την παροιμία σήμερα στο σπίτι!"
  }];

  const FALLBACK_WORDS = [{
    emoji: "🏡",
    word: "το χαγιάτι",
    correct: "Σκεπαστή ξύλινη βεράντα στα παλιά παραδοσιακά σπίτια",
    wrong: "Μικρό μάλλινο καπέλο που φορούσαν στη βροχή",
    meaning: "Είναι το σκεπαστό μπαλκόνι μπροστά από τα παλιά σπίτια, όπου καθόταν η οικογένεια στη δροσιά.",
    example: "Το καλοκαίρι καθόμασταν στο χαγιάτι της γιαγιάς και λέγαμε ιστορίες.",
    origin: "Στα παλιά σπίτια της Μακεδονίας προστάτευε από τη βροχή και τον ήλιο.",
    mission: "Ρώτα σήμερα τον παππού ή τη γιαγιά αν το παλιό τους σπίτι είχε χαγιάτι!"
  }];

  const ESC_MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
  const escHtml = (s) => String(s || "").replace(/[&<>"]/g, ch => ESC_MAP[ch]);

  let _clkCache = null;
  let _clkTs = 0;
  const getCalendarClock = () => {
    const nowMs = Date.now();
    if (_clkCache && nowMs - _clkTs < 30000) return _clkCache;
    _clkTs = nowMs;
    const now = new Date(nowMs);
    const daysPassed = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    _clkCache = {
      daysPassed,
      weekIndex: Math.floor((daysPassed + 3) / 7),
      month: now.getMonth() + 1
    };
    return _clkCache;
  };

 // --- Ελαφρύ TTS Μικρών Τάξεων (GC-Safe, Android Queue-Safe & Πλήρης Συγχρονισμός) ---
  const canSpeak = "SpeechSynthesisUtterance" in window && "speechSynthesis" in window;
  let activeTtsBtn = null;
  let activeMiniUtt = null;
  let miniSpeakTimer = null;
  let ttsToken = 0;

  const resetTtsBtnUI = () => {
    activeMiniUtt = null;
    if (activeTtsBtn) {
      activeTtsBtn.classList.remove("is-speaking");
      activeTtsBtn.textContent = "🔊";
      activeTtsBtn.setAttribute("aria-label", "Ακρόαση");
      activeTtsBtn = null;
    }
  };

 const stopMiniTts = (cancelEngine = true) => {
    ttsToken++;
    clearTimeout(miniSpeakTimer);
    miniSpeakTimer = null;
    const hadActive = Boolean(activeTtsBtn || activeMiniUtt);
    resetTtsBtnUI();
    window._syncTtsWakeLock?.(false);
    if (cancelEngine && hadActive && canSpeak) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  };

  window._stopMiniTts = () => stopMiniTts(true);
  window._isMiniTtsPlaying = () => Boolean(activeTtsBtn);

  if (canSpeak) {
    window.addEventListener("pagehide", () => stopMiniTts(true));
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && activeTtsBtn && !window.speechSynthesis.speaking && !window.speechSynthesis.pending) {
        stopMiniTts(false);
      }
    });
    window.addEventListener("mobGadgetsVisibility", (e) => { if (e?.detail?.hidden) stopMiniTts(true); });
  }

  const SPEECH_CLEAN_RE = /[\p{Extended_Pictographic}\p{Emoji_Presentation}\u200D\uFE0F«»"]/gu;
  const cleanSpeechText = (s) => String(s || "").replace(SPEECH_CLEAN_RE, " ").replace(/\s+/g, " ").trim();

  const speakMiniText = (btn, rawText) => {
    if (!canSpeak) {
      window._showSchoolToast?.("🔇 Η φωνητική ανάγνωση δεν υποστηρίζεται σε αυτή την εφαρμογή.", "warn", 3500);
      return;
    }
    if (activeTtsBtn === btn) {
      stopMiniTts(true);
      return;
    }

    const engineBusy = Boolean(window.speechSynthesis.speaking || window.speechSynthesis.pending);
    if (window._stopSchoolTts) window._stopSchoolTts();
    else stopMiniTts(true);
    if (engineBusy) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }

    const juke = document.getElementById("main-juke-player");
    if (juke && !juke.paused) { try { juke.pause(); } catch (e) {} }
    const ytMob = document.getElementById("yt-player-mobile");
    if (ytMob?.tagName === "IFRAME") pauseYtIframe(ytMob);
    const ytPc = document.getElementById("yt-player");
    if (ytPc?.tagName === "IFRAME") pauseYtIframe(ytPc);
    if (document.getElementsByClassName("is-playing").length > 0) {
      document.querySelectorAll(".yt-lite-box.is-playing iframe").forEach(pauseYtIframe);
    }

    const text = cleanSpeechText(rawText);
    if (!text) return;

   const myTok = ++ttsToken;
    activeTtsBtn = btn;
    window._syncTtsWakeLock?.(true);
    btn.classList.add("is-speaking");
    btn.textContent = "⏹️";
    btn.setAttribute("aria-label", "Διακοπή ακρόασης");

   const fireUtterance = () => {
      miniSpeakTimer = null;
      if (myTok !== ttsToken) return;
      const launchNow = () => {
        if (myTok !== ttsToken) return;
        const utt = new SpeechSynthesisUtterance(text);
        activeMiniUtt = utt;
        const reqLang = document.querySelector("select.goog-te-combo")?.value || "el-GR";
        const matchedV = window._pickSchoolTtsVoice?.(reqLang);
        if (matchedV) {
          utt.voice = matchedV;
          utt.lang = matchedV.lang || reqLang;
        } else {
          utt.lang = reqLang;
        }
        utt.rate = 0.95;
        utt.onend = () => { if (myTok === ttsToken) resetTtsBtnUI(); };
        utt.onerror = () => { if (myTok === ttsToken) resetTtsBtnUI(); };
        try { window.speechSynthesis.speak(utt); } catch (e) { resetTtsBtnUI(); }
      };

      if ((window.speechSynthesis.getVoices?.() || []).length > 0) {
        launchNow();
      } else {
        let fired = false;
        const onVoices = () => {
          if (fired) return;
          fired = true;
          window.speechSynthesis.removeEventListener?.("voiceschanged", onVoices);
          launchNow();
        };
        window.speechSynthesis.addEventListener?.("voiceschanged", onVoices, { once: true });
        setTimeout(onVoices, 350);
      }
    };
    if (engineBusy) miniSpeakTimer = setTimeout(fireUtterance, 45);
    else fireUtterance();
  };

  // --- DATA ENGINE (0 KB για Παροιμίες/Λέξεις μέχρι να πατηθεί η καρτέλα) ---
  const DataEngine = {
    riddles: [],
    proverbs: [],
    words: [],
    riddlesLoaded: false,
    langLoaded: false,
    langPromise: null,

  fetchRiddles: async () => {
      if (DataEngine.riddlesLoaded) return;
      try {
        const res = await window._bgFetch(CONFIG.jsonUrl, {}, 6000);
        if (!res.ok) throw new Error("HTTP");
        const data = await res.json();
        if (!Array.isArray(data?.riddlesDb) || !data.riddlesDb.length) throw new Error("Empty");
        DataEngine.riddles = data.riddlesDb;
        DataEngine.riddlesLoaded = true;
      } catch (e) {
        if (e?.name !== "AbortError") console.warn("Το JSON με τους γρίφους δεν φόρτωσε.");
        if (!DataEngine.riddles.length) {
          DataEngine.riddles = [{ q: "Έχει δόντια, αλλά δε δαγκώνει. Τι είναι;", a: "Η χτένα!" }];
        }
      }
    },

    ensureLangLoaded: () => {
      if (DataEngine.langLoaded) return Promise.resolve();
      if (DataEngine.langPromise) return DataEngine.langPromise;

      DataEngine.langPromise = (async () => {
        try {
          const res = await window._bgFetch(CONFIG.langJsonUrl, {}, 6000);
          if (!res.ok) throw new Error("HTTP");
          const data = await res.json();
          DataEngine.proverbs = (Array.isArray(data?.proverbs) && data.proverbs.length) ? data.proverbs : FALLBACK_PROVERBS;
          DataEngine.words = (Array.isArray(data?.words) && data.words.length) ? data.words : FALLBACK_WORDS;
          DataEngine.langLoaded = true;
        } catch (e) {
          if (!DataEngine.proverbs.length) DataEngine.proverbs = FALLBACK_PROVERBS;
          if (!DataEngine.words.length) DataEngine.words = FALLBACK_WORDS;
        } finally {
          DataEngine.langPromise = null;
        }
      })();
      return DataEngine.langPromise;
    },

  _poolMonth: -1,
    _poolCache: null,
    getDailyProverbPool: (month) => {
      const all = DataEngine.proverbs;
      if (!all.length) return FALLBACK_PROVERBS;
      if (DataEngine.langLoaded && DataEngine._poolMonth === month && DataEngine._poolCache) {
        return DataEngine._poolCache;
      }
      const seasonal = [];
      const general = [];
      for (let i = 0; i < all.length; i++) {
        const p = all[i];
        if (Array.isArray(p.months) && p.months.length > 0) {
          if (p.months.includes(month)) seasonal.push(p);
        } else {
          general.push(p);
        }
      }
      const combined = seasonal.length ? seasonal.concat(general) : (general.length ? general : all);
      if (DataEngine.langLoaded) {
        DataEngine._poolMonth = month;
        DataEngine._poolCache = combined;
      }
      return combined;
    }
  };

 const findHeaderTextSlot = (box, qEl, stageEl) => {
    let topHead = null;
    for (let i = 0; i < box.children.length; i++) {
      const el = box.children[i];
      if (el !== qEl && el !== stageEl && !el.contains(qEl) && !el.contains(stageEl) && /^(H[2-5]|DIV|HEADER)$/i.test(el.tagName)) {
        topHead = el;
        break;
      }
    }
    if (!topHead) return null;
    const walker = document.createTreeWalker(topHead, NodeFilter.SHOW_TEXT);
    let tNode;
    while ((tNode = walker.nextNode())) {
      if (/γρίφ|γριφ/i.test(tNode.nodeValue)) {
        const raw = tNode.nodeValue;
        const leadMatch = raw.match(/^\s*(?:[\p{Extended_Pictographic}\p{Emoji_Presentation}\u200D\uFE0F]+\s*)?/u);
        return { node: tNode, orig: raw, lead: leadMatch ? leadMatch[0] : "" };
      }
    }
    return null;
  };

  const buildShuffledDeck = (len, skipItem, pool) => {
    const out = [];
    for (let i = 0; i < len; i++) {
      if (pool[i] !== skipItem) out.push(pool[i]);
    }
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  };

  const mountCardInstance = (widget, isCoarse) => {
    const { box, question, answer } = widget;

    let stage = answer.parentElement?.classList.contains("riddle-stage") ? answer.parentElement : null;
    let cloud = stage?.querySelector(".riddle-cloud-cover");
    if (!stage) {
      stage = document.createElement("div");
      stage.className = "riddle-stage";
      cloud = document.createElement("div");
      cloud.className = "riddle-cloud-cover";
      cloud.setAttribute("aria-hidden", "true");
      cloud.innerHTML = `<span class="rc-icon">☁️</span><span class="rc-txt"></span>`;
      answer.parentNode.insertBefore(stage, answer);
      stage.append(answer, cloud);
    }
    const cloudTxtEl = cloud.querySelector(".rc-txt") || cloud.lastElementChild;
    stage.setAttribute("tabindex", "0");
    stage.setAttribute("role", "button");

const headSlot = findHeaderTextSlot(box, question, stage);

    const tabsBar = document.createElement("div");
    tabsBar.className = "rl-tabs-bar";
    tabsBar.setAttribute("role", "tablist");
    tabsBar.innerHTML =
      '<button type="button" class="rl-tab-btn is-active" role="tab" aria-selected="true" data-rmode="riddle">🧩 Γρίφος</button>' +
      '<button type="button" class="rl-tab-btn" role="tab" aria-selected="false" data-rmode="proverb">🗣️ Παροιμία</button>' +
      '<button type="button" class="rl-tab-btn" role="tab" aria-selected="false" data-rmode="word">🏺 Λέξη</button>';

    const metaRow = document.createElement("div");
    metaRow.className = "rl-meta-row";
    metaRow.innerHTML =
      '<span class="rl-origin-pill">🧠 Σπαζοκεφαλιά Ημέρας</span>' +
      '<button type="button" class="rl-tts-btn" title="Ακρόαση" aria-label="Ακρόαση">🔊</button>';
    const originPill = metaRow.firstElementChild;
    const ttsBtn = metaRow.lastElementChild;

  const tabBtns = tabsBar.querySelectorAll(".rl-tab-btn");
    question.parentNode.insertBefore(tabsBar, question);
    question.parentNode.insertBefore(metaRow, question);

    // Προθέρμανση δικτύου στο pointerdown (~100ms πριν το click, 0 KB αν δεν αγγιχτεί ποτέ)
    tabsBar.addEventListener("pointerdown", (e) => {
      const btn = e.target.closest(".rl-tab-btn");
      if (btn && btn.dataset.rmode !== "riddle" && !DataEngine.langLoaded) {
        DataEngine.ensureLangLoaded();
      }
    }, { passive: true });

    const state = {
      mode: "riddle",
      seq: 0,
      curItem: null,
      isCustomPick: false,
      wordAnswered: false,
      wordOptions: [],
      decks: { riddle: [], proverb: [], word: [] }
    };

    // Lazy DOM: 0 κόμβοι για Δίλημμα & Κάτω Μπάρα μέχρι να χρειαστούν πραγματικά
    let dilemmaBox = null;
    let choiceTxtEls = null;
    const ensureDilemmaBox = () => {
      if (dilemmaBox) return dilemmaBox;
      dilemmaBox = document.createElement("div");
      dilemmaBox.className = "rl-dilemma-box";
      dilemmaBox.innerHTML =
        '<div class="rl-dilemma-hint">🤔 Μάντεψε τι σημαίνει:</div>' +
        '<button type="button" class="rl-choice-btn" data-cidx="0"><span class="rl-opt-key">Α</span><span class="rl-opt-txt"></span></button>' +
        '<button type="button" class="rl-choice-btn" data-cidx="1"><span class="rl-opt-key">Β</span><span class="rl-opt-txt"></span></button>';
      choiceTxtEls = dilemmaBox.querySelectorAll(".rl-opt-txt");
      stage.parentNode.insertBefore(dilemmaBox, stage);
      return dilemmaBox;
    };

    let footBar = null;
    let nextBtn = null;
    let resetBtn = null;
    const syncFootLabels = () => {
      if (!footBar) return;
      const m = state.mode;
      nextBtn.textContent = m === "riddle" ? "🎲 Άλλος γρίφος" : "🎲 Δες κι άλλη";
      resetBtn.textContent = m === "riddle" ? "↺ Σημερινός" : (m === "proverb" ? "↺ Σημερινή" : "↺ Εβδομάδας");
      resetBtn.hidden = !state.isCustomPick;
    };
    const ensureFootBar = () => {
      if (footBar) return footBar;
      footBar = document.createElement("div");
      footBar.className = "rl-foot-bar";
      footBar.hidden = !box.classList.contains("is-clear");
      footBar.innerHTML =
        '<button type="button" class="rl-next-btn"></button>' +
        '<button type="button" class="rl-reset-btn" hidden></button>';
      nextBtn = footBar.firstElementChild;
      resetBtn = footBar.lastElementChild;
      syncFootLabels();
      stage.after(footBar);
      return footBar;
    };
   let stageHoverTimer = null;
    let hoverOpenedAt = 0;

    const setRevealed = (clear) => {
      clearTimeout(stageHoverTimer);
      if (!clear) hoverOpenedAt = 0;
      if (clear) ensureFootBar();
      box.classList.toggle("is-clear", clear);
      stage.classList.toggle("is-open", clear);
      answer.classList.toggle("is-hide-paint", !clear && state.mode !== "word");
      stage.setAttribute("aria-expanded", String(clear));
      if (footBar) {
        footBar.hidden = !clear;
        resetBtn.hidden = !state.isCustomPick;
      }
    };

    if (!isCoarse) {
      box.addEventListener("pointerenter", ensureFootBar, { once: true, passive: true });
      stage.addEventListener("pointerenter", (e) => {
        if (e.pointerType && e.pointerType !== "mouse") return;
        if (state.mode === "word" || box.classList.contains("is-clear")) return;
        clearTimeout(stageHoverTimer);
        stageHoverTimer = setTimeout(() => {
          if (state.mode !== "word" && !box.classList.contains("is-clear")) {
            hoverOpenedAt = Date.now();
            setRevealed(true);
          }
        }, 110);
      }, { passive: true });
      stage.addEventListener("pointerleave", () => {
        clearTimeout(stageHoverTimer);
      }, { passive: true });
    }

    const getCloudLabel = (mode) => {
      if (mode === "proverb") {
        return isCoarse ? "Μάντεψε τι σημαίνει & άγγιξε!" : "Πέρασε το ποντίκι ή πάτα για εξήγηση";
      }
      return isCoarse ? "Άγγιξε για να διαλυθεί η ομίχλη" : "Πέρασε το ποντίκι ή πάτα για τη λύση";
    };

    const getProverbHtml = (p) => p._pHtml || (p._pHtml =
      `<div class="rl-exp-wrap">` +
        `<p class="rl-exp-row">💡 <strong>Τι σημαίνει:</strong> ${escHtml(p.meaning)}</p>` +
        (p.example ? `<div class="rl-exp-example">📌 <strong>Σήμερα τη λέμε:</strong> «${escHtml(p.example)}»</div>` : "") +
        (p.origin ? `<p class="rl-exp-row rl-exp-origin">🏺 <strong>Από πού βγήκε:</strong> ${escHtml(p.origin)}</p>` : "") +
        (p.mission ? `<div class="rl-exp-mission">💬 ${escHtml(p.mission)}</div>` : "") +
      `</div>`
    );

    const getWordHtml = (w, isCorrect) => {
      const key = isCorrect ? "_wOkHtml" : "_wNoHtml";
      return w[key] || (w[key] =
        `<div class="rl-exp-wrap">` +
          `<span class="rl-verdict ${isCorrect ? "is-ok" : "is-learn"}">${isCorrect ? "🎉 Μπράβο! Το βρήκες!" : "💡 Ωραία προσπάθεια! Δες τι σημαίνει:"}</span>` +
          `<p class="rl-exp-row">📖 <strong>Σημασία:</strong> ${escHtml(w.meaning)}</p>` +
          (w.example ? `<div class="rl-exp-example">📌 <strong>Παράδειγμα:</strong> «${escHtml(w.example)}»</div>` : "") +
          (w.origin ? `<p class="rl-exp-row rl-exp-origin">🏡 <strong>Παράδοση:</strong> ${escHtml(w.origin)}</p>` : "") +
          (w.mission ? `<div class="rl-exp-mission">💬 ${escHtml(w.mission)}</div>` : "") +
        `</div>`
      );
    };

    const getDefaultItem = (mode, clk = getCalendarClock()) => {
      if (mode === "riddle") {
        const pool = DataEngine.riddles;
        return pool[clk.daysPassed % pool.length];
      }
      if (mode === "proverb") {
        const pool = DataEngine.getDailyProverbPool(clk.month);
        return pool[clk.daysPassed % pool.length];
      }
      const pool = DataEngine.words.length ? DataEngine.words : FALLBACK_WORDS;
      return pool[clk.weekIndex % pool.length];
    };

    const pickRandomItem = (mode) => {
      const pool = mode === "riddle"
        ? DataEngine.riddles
        : (mode === "proverb" ? DataEngine.proverbs : DataEngine.words);
      if (pool.length <= 1) return pool[0];
      if (!state.decks[mode].length) {
        state.decks[mode] = buildShuffledDeck(pool.length, state.curItem, pool);
      }
      return state.decks[mode].pop() || pool[0];
    };

    const renderCurrent = () => {
      stopMiniTts(true);
      const mode = state.mode;
      const item = state.curItem;
      if (!item) return;

      const clk = getCalendarClock();
      box.classList.toggle("is-word-mode", mode === "word");
      stage.classList.toggle("is-proverb", mode === "proverb");
      stage.classList.toggle("is-word", mode === "word");
      answer.classList.toggle("is-rich-ans", mode !== "riddle");
      syncFootLabels();

   if (headSlot) {
        headSlot.node.nodeValue = mode === "riddle"
          ? headSlot.orig
          : headSlot.lead + (mode === "proverb" ? "Παροιμία της Ημέρας" : "Λέξη της Εβδομάδας");
      }

      if (mode === "riddle") {
        originPill.className = "rl-origin-pill";
        originPill.textContent = state.isCustomPick ? "🎲 Τυχαίος Γρίφος" : "🧠 Σπαζοκεφαλιά Ημέρας";
        if (cloudTxtEl) cloudTxtEl.textContent = getCloudLabel("riddle");

        if (dilemmaBox) dilemmaBox.hidden = true;
        stage.hidden = false;
        question.textContent = item.q;
        answer.textContent = item.a;
        setRevealed(false);
        return;
      }

      if (mode === "proverb") {
        const isSeasonal = Array.isArray(item.months) && item.months.includes(clk.month);
        originPill.className = isSeasonal ? "rl-origin-pill is-seasonal" : "rl-origin-pill";
        originPill.textContent = state.isCustomPick
          ? "🎲 Λαϊκή Σοφία"
          : (isSeasonal ? `${item.emoji || "❄️"} Εποχιακή Παροιμία` : "🗣️ Παροιμία Ημέρας");
        if (cloudTxtEl) cloudTxtEl.textContent = getCloudLabel("proverb");

        if (dilemmaBox) dilemmaBox.hidden = true;
        stage.hidden = false;
        question.textContent = `${item.emoji ? item.emoji + " " : ""}«${item.text}»`;
        answer.innerHTML = getProverbHtml(item);
        setRevealed(false);
        return;
      }

      // Mode: Ξεχασμένη Λέξη («Από το Σεντούκι των Παππούδων μας»)
      state.wordAnswered = false;
      originPill.className = "rl-origin-pill is-heritage";
      originPill.textContent = "🏡 Από το Σεντούκι των Παππούδων";
      question.textContent = `${item.emoji || "🏺"} Τι σημαίνει: «${item.word}»;`;

      const swap = (clk.weekIndex + item.word.length + (state.isCustomPick ? (Math.random() < 0.5 ? 0 : 1) : 0)) % 2 === 1;
      state.wordOptions = swap
        ? [{ txt: item.wrong, ok: false }, { txt: item.correct, ok: true }]
        : [{ txt: item.correct, ok: true }, { txt: item.wrong, ok: false }];

      ensureDilemmaBox();
      choiceTxtEls[0].textContent = state.wordOptions[0].txt;
      choiceTxtEls[1].textContent = state.wordOptions[1].txt;

      stage.hidden = true;
      dilemmaBox.hidden = false;
      setRevealed(false);
    };

    const switchMode = async (nextMode) => {
      if (!nextMode) return;
      if (navigator.vibrate && isCoarse) navigator.vibrate(10);
      state.mode = nextMode;
      state.isCustomPick = false;
      const reqSeq = ++state.seq;

      for (let i = 0; i < tabBtns.length; i++) {
        const b = tabBtns[i];
        const active = b.dataset.rmode === nextMode;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      }

      if (nextMode !== "riddle" && !DataEngine.langLoaded) {
        stopMiniTts(true);
        box.classList.toggle("is-word-mode", nextMode === "word");
        if (dilemmaBox) dilemmaBox.hidden = true;
        stage.hidden = true;
        if (footBar) footBar.hidden = true;
        question.textContent = "⏳ Ανοίγει το σεντούκι της γλώσσας...";
        await DataEngine.ensureLangLoaded();
        if (reqSeq !== state.seq) return;
      }

      state.curItem = getDefaultItem(nextMode);
      renderCurrent();
    };

    const buildSpeechPayload = () => {
      const it = state.curItem;
      if (!it) return "";
      const revealed = box.classList.contains("is-clear");
      if (state.mode === "riddle") {
        return revealed ? `${it.q}. ${it.a}` : it.q;
      }
      if (state.mode === "proverb") {
        return revealed
          ? `Παροιμία: ${it.text}. Τι σημαίνει: ${it.meaning}. Παράδειγμα: ${it.example || ""}`
          : `Παροιμία: ${it.text}`;
      }
      if (!state.wordAnswered) {
        return `Τι σημαίνει η λέξη ${it.word}; Επιλογή Α: ${state.wordOptions[0]?.txt || ""}. Επιλογή Β: ${state.wordOptions[1]?.txt || ""}.`;
      }
      return `${it.word}. ${it.meaning}. Παράδειγμα: ${it.example || ""}`;
    };

    box.addEventListener("click", (e) => {
      const tabBtn = e.target.closest(".rl-tab-btn");
      if (tabBtn) {
        e.stopPropagation();
        if (tabBtn.dataset.rmode !== state.mode) switchMode(tabBtn.dataset.rmode);
        return;
      }

      if (e.target.closest(".rl-tts-btn")) {
        e.stopPropagation();
        if (navigator.vibrate && isCoarse) navigator.vibrate(10);
        speakMiniText(ttsBtn, buildSpeechPayload());
        return;
      }

      const choiceBtn = e.target.closest(".rl-choice-btn");
      if (choiceBtn && state.mode === "word" && !state.wordAnswered) {
        e.stopPropagation();
        if (navigator.vibrate && isCoarse) navigator.vibrate(14);
        const idx = Number(choiceBtn.dataset.cidx) || 0;
        const pickedOk = Boolean(state.wordOptions[idx]?.ok);
        state.wordAnswered = true;
        answer.innerHTML = getWordHtml(state.curItem, pickedOk);
        if (dilemmaBox) dilemmaBox.hidden = true;
        stage.hidden = false;
        setRevealed(true);
        return;
      }

      if (e.target.closest(".rl-next-btn")) {
        e.stopPropagation();
        if (navigator.vibrate && isCoarse) navigator.vibrate(12);
        state.isCustomPick = true;
        state.curItem = pickRandomItem(state.mode);
        renderCurrent();
        return;
      }

      if (e.target.closest(".rl-reset-btn")) {
        e.stopPropagation();
        if (navigator.vibrate && isCoarse) navigator.vibrate(10);
        state.isCustomPick = false;
        state.curItem = getDefaultItem(state.mode);
        renderCurrent();
        return;
      }

 if (state.mode === "word") return;
      if (!stage.contains(e.target) && !question.contains(e.target)) return;
      const sel = window.getSelection?.();
      if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) return;
      if (state.mode === "proverb" && box.classList.contains("is-clear") && e.target.closest(".rl-exp-wrap")) return;
      if (box.classList.contains("is-clear") && (Date.now() - hoverOpenedAt < 550)) return;

      if (navigator.vibrate && isCoarse) navigator.vibrate(12);
      setRevealed(!box.classList.contains("is-clear"));
    });

    stage.addEventListener("keydown", (e) => {
      if (state.mode === "word") return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setRevealed(!box.classList.contains("is-clear"));
      } else if (e.key === "Escape" && box.classList.contains("is-clear")) {
        setRevealed(false);
      }
    });

    state.curItem = getDefaultItem("riddle");
    renderCurrent();
  };

  let hiddenBoxRo = null;
  const RiddleManager = {
    init: async () => {
      const pending = WIDGETS_CONFIG.map(conf => ({
        box: document.getElementById(conf.boxId),
        question: document.getElementById(conf.qId),
        answer: document.getElementById(conf.aId)
      })).filter(w => w.box && w.question && w.answer && !w.box.dataset.rlMounted);

      if (!pending.length) return;
      const visibleNow = pending.filter(w => w.box.getClientRects().length > 0);
      const targets = visibleNow.length ? visibleNow : [pending[0]];
      targets.forEach(w => { w.box.dataset.rlMounted = "1"; });

      await DataEngine.fetchRiddles();
      if (!DataEngine.riddles.length) {
        targets.forEach(w => { delete w.box.dataset.rlMounted; });
        return;
      }

      const isCoarse = Boolean(window.matchMedia?.("(pointer: coarse), (hover: none)").matches);
      targets.forEach(w => mountCardInstance(w, isCoarse));

      const stillHidden = pending.filter(w => !w.box.dataset.rlMounted);
      if (stillHidden.length && "ResizeObserver" in window && !hiddenBoxRo) {
        hiddenBoxRo = new ResizeObserver(() => {
          if (stillHidden.some(w => !w.box.dataset.rlMounted && w.box.getClientRects().length > 0)) {
            hiddenBoxRo.disconnect();
            hiddenBoxRo = null;
            RiddleManager.init();
          }
        });
        stillHidden.forEach(w => hiddenBoxRo.observe(w.box));
      }
    }
  };

  const bootRiddle = () => {
    const boxes = WIDGETS_CONFIG.map(c => document.getElementById(c.boxId)).filter(Boolean);
    if (!boxes.length) return;
    observeNearStable(boxes, RiddleManager.init, "350px");
  };
  scheduleBelowFold(bootRiddle);
})();

;(() => {
  "use strict";

  // hkserES
  const JSON_URL = "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/kidsFactsMob.json";
  let globalFacts = [];

  // Εργαλείο: Ανακάτεμα του πίνακα
  const shuffleArray = (array) => {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };

  // Ενεργοποιεί κάθε κάρτα αυτόνομα
  const setupWidget = (suffix) => {
    const inner = document.getElementById(`kf-inner-${suffix}`);
    const textEl = document.getElementById(`kf-fact-${suffix}`);
    const wrapper = document.getElementById(`kf-wrapper-${suffix}`);

  if (!inner || !textEl || !wrapper) return;

    const instrEl = wrapper.querySelector(".kf-instruction");
    if (instrEl) instrEl.textContent = "✨ Άγγιξε για αποκάλυψη";

    inner.setAttribute("tabindex", "0");
    inner.setAttribute("role", "button");

 // Τοπική μνήμη για την κάθε κάρτα
    let shuffled = shuffleArray(globalFacts);
    let index = 0;
    let updateTimer = null;
    let flipCleanTimer = null;

    const updateText = () => {
      if (index >= shuffled.length) {
        shuffled = shuffleArray(globalFacts);
        index = 0;
      }
      textEl.innerHTML = shuffled[index];
      if (textEl.parentElement) textEl.parentElement.scrollTop = 0;
      index++;
    };

    updateText();

   let outsideBound = false;
    const onOutsideClick = (e) => {
      if (!inner.classList.contains("kf-is-flipped")) {
        bindOutside(false);
        return;
      }
      if (wrapper.contains(e.target) || e.target.closest?.("#smart-glossary-tooltip")) return;
      const r = wrapper.getBoundingClientRect();
      const inViewport = (r.width > 0 || r.height > 0) && r.bottom > 0 && r.top < (window.innerHeight || document.documentElement.clientHeight);
      if (!inViewport) {
        bindOutside(false);
        if (updateTimer) clearTimeout(updateTimer);
        if (flipCleanTimer) clearTimeout(flipCleanTimer);
        wrapper.classList.remove("kf-3d-anim");
        inner.classList.remove("kf-is-flipped");
        inner.setAttribute("aria-pressed", "false");
        updateText();
        return;
      }
      toggleFlip(true);
    };
    const bindOutside = (bind) => {
      if (bind === outsideBound) return;
      outsideBound = bind;
      document[bind ? "addEventListener" : "removeEventListener"]("click", onOutsideClick, true);
    };

    const toggleFlip = (silent = false) => {
      const isFlipped = inner.classList.contains("kf-is-flipped");
      const willBeFlipped = !isFlipped;

      if (!silent && navigator.vibrate && window.matchMedia?.("(pointer: coarse)").matches) navigator.vibrate(10);

      if (!wrapper.classList.contains("kf-3d-anim")) {
        inner.style.transition = "none";
        wrapper.classList.add("kf-3d-anim");
        void inner.offsetWidth;
        inner.style.transition = "";
      }

      inner.classList.toggle("kf-is-flipped", willBeFlipped);
      inner.setAttribute("aria-pressed", String(willBeFlipped));
      bindOutside(willBeFlipped);

      if (updateTimer) clearTimeout(updateTimer);
      if (flipCleanTimer) clearTimeout(flipCleanTimer);

      if (!willBeFlipped) {
        updateTimer = setTimeout(updateText, 350);
      }
      flipCleanTimer = setTimeout(() => {
        wrapper.classList.remove("kf-3d-anim");
      }, 680);
    };

  // Κλικ με το ποντίκι / δάχτυλο
    inner.addEventListener("click", () => {
      // Αν ο χρήστης έχει επιλέξει (μαρκάρει) κείμενο, αγνοούμε το κλικ για να μη γυρίσει η κάρτα απότομα
      if (window.getSelection().toString().trim().length > 0) return;
      
      toggleFlip();
    });

   // Κλικ με το πληκτρολόγιο (Προσβασιμότητα)
    inner.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleFlip();
      } else if (e.key === "Escape") {
        if (inner.classList.contains("kf-is-flipped")) {
          toggleFlip(); // Χρησιμοποιούμε τη σωστή συνάρτηση για να κλείσει και να ανανεωθεί σωστά
        }
      }
    });

 
  };

const init = async () => {
    if (!globalFacts.length) {
      try {
      const response = await window._bgFetch(JSON_URL, {}, 6000);
        if (response.ok) {
          const data = await response.json();
          globalFacts = data.kidsFactsMob || [];
        }
      } catch (e) {
        if (e?.name !== "AbortError") console.error("Σφάλμα φόρτωσης δεδομένων:", e);
      }
    }

    if (globalFacts.length === 0) {
      globalFacts = ["Δε βρέθηκαν πληροφορίες αυτή τη στιγμή. Δοκιμάστε ξανά αργότερα!"];
    }

    setupWidget("mob");
    setupWidget("desk");
  };

 const bootKf = () => {
    const boxes = [document.getElementById("kf-wrapper-mob"), document.getElementById("kf-wrapper-desk")].filter(Boolean);
    if (!boxes.length) return;
    observeNearStable(boxes, init, "350px");
  };

 scheduleBelowFold(bootKf);
})();

;(() => {
  // mythakikinola3
    "use strict";
const CONFIG = Object.freeze({
        jsonUrl: 'https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/questionsDbpc2.json' // <-- Πρόσθεσε εδώ το link σου!
    });

   
const DataEngine = {
        questionsArray: [],
        fetchQuestions: async () => {
            if (DataEngine.questionsArray.length > 0 && !DataEngine.questionsArray[0]?.isError) return;
            try {
               const response = await window._bgFetch(CONFIG.jsonUrl, {}, 6000);
                if (!response.ok) throw new Error("Αποτυχία λήψης δεδομένων.");
                const data = await response.json();
                DataEngine.questionsArray = data.questionsDb || [];
                if (DataEngine.questionsArray.length === 0) {
                    throw new Error("Το JSON είναι άδειο ή δομικά μη έγκυρο.");
                }
            } catch (error) {
                console.error("Το API (Quiz) απέτυχε. Φόρτωση Fallback:", error);
             DataEngine.questionsArray = [
                    { 
                        text: "Προσωρινή αδυναμία σύνδεσης με τις ερωτήσεις.", 
                        type: "error",
                        icon: "📡", 
                        exp: "Ελέγξτε το δίκτυό σας και πατήστε παρακάτω για νέα προσπάθεια.",
                        isError: true
                    }
                ];
            }
        }
    };
    const Utils = {
        shuffleArray: (array) => {
            const newArr = [...array];
            for (let i = newArr.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
            }
            return newArr;
        }
    };

   // 2. Η Έξυπνη Μηχανή (Δημιουργεί ανεξάρτητο Quiz για PC και Κινητό)
   const getMythRank = (score) => {
        if (score >= 10) return "🏆 Κυνηγός Μύθων";
        if (score >= 6) return "🦉 Σοφός Ντετέκτιβ";
        if (score >= 3) return "🧭 Έξυπνος Ανιχνευτής";
        return "🔍 Μικρός Ερευνητής";
    };

    // 2. Η Έξυπνη Μηχανή (Κάρτα Τηλεπαιχνιδιού χωρίς Forced Reflow ή Κλώτσημα Σελίδας)
    const initQuizWidget = (suffix) => {
        const localDOM = {
            display: document.getElementById(`question-display${suffix}`),
            feedback: document.getElementById(`quiz-feedback${suffix}`),
            iconSpan: document.getElementById(`q-icon${suffix}`),
            expBox: document.getElementById(`explanation-box${suffix}`),
            expText: document.getElementById(`explanation-text${suffix}`),
            btnRow: document.getElementById(`action-buttons${suffix}`),
            stats: document.getElementById(`quiz-stats${suffix}`),
            qContainer: document.getElementById(`question-container${suffix}`)
        };

        if (Object.values(localDOM).some(el => el === null)) return;

        const cardEl = localDOM.qContainer.closest(".quiz-card");
      let rankEl = null, scoreEl = null, streakEl = null, frontPaneEl = null;

        if (cardEl && !cardEl.querySelector(".myth-hud-bar")) {
            const hud = document.createElement("div");
            hud.className = "myth-hud-bar";
            hud.innerHTML =
                '<span class="myth-rank-pill">🔍 Μικρός Ερευνητής</span>' +
                '<div class="myth-hud-metrics">' +
                    '<span class="myth-score-pill" title="Σωστές απαντήσεις">⭐ 0</span>' +
                    '<span class="myth-streak-pill" title="Σερί σωστών απαντήσεων">🔥 x0</span>' +
                '</div>';
            cardEl.insertBefore(hud, cardEl.firstChild);
            rankEl = hud.querySelector(".myth-rank-pill");
            scoreEl = hud.querySelector(".myth-score-pill");
            streakEl = hud.querySelector(".myth-streak-pill");
        }

        if (!localDOM.btnRow.closest(".myth-stage")) {
            const stage = document.createElement("div");
            stage.className = "myth-stage";
            frontPaneEl = document.createElement("div");
            frontPaneEl.className = "myth-front-pane";
            const promptHintEl = document.createElement("div");
            promptHintEl.className = "myth-prompt-hint";
            promptHintEl.textContent = "✨ Διάλεξε Αλήθεια ή Μύθος & χτίσε σερί!";
            localDOM.btnRow.parentNode.insertBefore(stage, localDOM.btnRow);
            frontPaneEl.append(localDOM.btnRow, promptHintEl);
            localDOM.expBox.insertBefore(localDOM.feedback, localDOM.expBox.firstChild);
            localDOM.expBox.style.display = "flex";
            stage.append(frontPaneEl, localDOM.expBox);
        } else {
            frontPaneEl = localDOM.btnRow.closest(".myth-front-pane");
        }

        const trueBtn = localDOM.btnRow.querySelector(".btn-true");
        const falseBtn = localDOM.btnRow.querySelector(".btn-false");
        if (trueBtn) trueBtn.innerHTML = "<span>✅</span><span>Αλήθεια</span>";
        if (falseBtn) falseBtn.innerHTML = "<span>❌</span><span>Μύθος</span>";

        const state = { questions: [], index: 0, score: 0, streak: 0, animToggle: false, current: null };

        const syncHud = () => {
            if (rankEl) rankEl.textContent = getMythRank(state.score);
            if (scoreEl) scoreEl.textContent = `⭐ ${state.score}`;
            if (streakEl) {
                streakEl.textContent = `🔥 x${state.streak}`;
                streakEl.classList.toggle("is-hot", state.streak >= 2);
            }
            localDOM.stats.innerHTML = `Σκορ: <strong>${state.score}</strong>`;
        };

        const loadNext = () => {
            if (state.index >= state.questions.length) {
                state.questions = Utils.shuffleArray(DataEngine.questionsArray);
                state.index = 0;
            }

            state.current = state.questions[state.index++];
            localDOM.display.innerHTML = state.current.text;
            localDOM.iconSpan.innerHTML = state.current.icon || "💡";
            localDOM.expText.innerHTML = state.current.exp || "Δεν υπάρχει επιπλέον εξήγηση.";
            syncHud();

          const nxtBtnEl = localDOM.expBox.querySelector('button[data-action="next"]');
            if (state.current.isError) {
                localDOM.feedback.textContent = "📡 Εκτός Σύνδεσης";
                localDOM.feedback.style.color = "#b45309";
                if (nxtBtnEl) nxtBtnEl.textContent = "ΔΟΚΙΜΗ ΞΑΝΑ ↻";
                frontPaneEl?.classList.add("is-hidden");
                localDOM.expBox.classList.add("is-shown");
            } else {
                if (nxtBtnEl && nxtBtnEl.textContent !== "ΕΠΟΜΕΝΗ ➔") nxtBtnEl.textContent = "ΕΠΟΜΕΝΗ ➔";
                localDOM.feedback.textContent = "Σωστά! ✅";
                localDOM.expBox.classList.remove("is-shown");
                frontPaneEl?.classList.remove("is-hidden");
            }
            state.animToggle = !state.animToggle;
            const nextAnim = state.animToggle ? "question-anim-a" : "question-anim-b";
            const prevAnim = state.animToggle ? "question-anim-b" : "question-anim-a";
            localDOM.qContainer.classList.remove(prevAnim);
            localDOM.iconSpan.classList.remove(prevAnim);
            localDOM.qContainer.classList.add(nextAnim);
            localDOM.iconSpan.classList.add(nextAnim);
        };

        const processChoice = (userChoice) => {
            const safeUserChoice = String(userChoice).trim().toLowerCase();
            const safeCorrectChoice = String(state.current.type).trim().toLowerCase();

            if (safeUserChoice === safeCorrectChoice) {
                state.score++;
                state.streak++;
                if (navigator.vibrate && window.matchMedia?.("(pointer: coarse)").matches) navigator.vibrate(12);
                localDOM.feedback.innerHTML = state.streak >= 2 ? `Σωστά! ✅ (Σερί 🔥 x${state.streak})` : "Σωστά! ✅";
                localDOM.feedback.style.color = "#059669";
            } else {
                state.streak = 0;
                localDOM.feedback.innerHTML = "Λάθος! ❌";
                localDOM.feedback.style.color = "#dc2626";
            }

            frontPaneEl?.classList.add("is-hidden");
            localDOM.expBox.classList.add("is-shown");
            syncHud();
        };

        state.questions = Utils.shuffleArray(DataEngine.questionsArray);
        if (state.questions.length > 0) {
            loadNext();
        }

        // Event Listeners ΜΟΝΟ για το συγκεκριμένο widget
        localDOM.btnRow.addEventListener("click", (e) => {
            const btn = e.target.closest("button");
            if (!btn || !btn.dataset.choice) return;
            processChoice(btn.dataset.choice);
        });

     localDOM.expBox.addEventListener("click", async (e) => {
            const nextBtn = e.target.closest("button");
            if (!nextBtn || nextBtn.dataset.action !== "next") return;
            if (state.current?.isError) {
                nextBtn.textContent = "ΦΟΡΤΩΣΗ... ⏳";
                await DataEngine.fetchQuestions();
                state.questions = Utils.shuffleArray(DataEngine.questionsArray);
                state.index = 0;
            }
            loadNext();
        });
    };

 // 3. ΕΚΚΙΝΗΣΗ (Universal App)
    const UniversalApp = {
        init: async () => {
            if (!document.getElementById("question-display") && !document.getElementById("question-display-mobile")) return;
            // Κατεβάζουμε το JSON ΜΟΝΟ ΜΙΑ ΦΟΡΑ από το internet
            await DataEngine.fetchQuestions();

            // Η Έξυπνη Λούπα: Το κενό "" είναι για το PC, το "-mobile" για το κινητό!
            const platforms = ["", "-mobile"];
            platforms.forEach(suffix => initQuizWidget(suffix));
        }
    };

 const bootMythQuiz = () => {
        const boxes = [document.getElementById("glass-quiz-wrapper"), document.getElementById("glass-quiz-wrapper-mobile")].filter(Boolean);
        if (!boxes.length) return;
        observeNearStable(boxes, UniversalApp.init, "350px");
    };

 scheduleBelowFold(bootMythQuiz);

})();

;(() => {
    "use strict";
    // eksipnes (Κρυστάλλινη Κεφαλίδα, 4 Θεματικά Χάπια, Αναζήτηση & Ελεγχόμενο Scroll)
    const CONFIG = Object.freeze({
        labels: ["Διαπαιδαγώγηση", "Ψυχολογία", "Σχολείο", "Υγεία", "Παιχνίδι", "Σελίδες", "Γενικά"],
        maxResults: 3,
        defaultEmoji: "📌"
    });

    const normStem = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ");

 const txtDec = document.createElement("textarea");
    const decodeEnt = (s) => {
        if (!s || !s.includes("&")) return s || "";
        txtDec.innerHTML = s;
        return txtDec.value;
    };
    const normUrlKey = (rawHref) => {
        try {
            const u = new URL(rawHref, window.location.origin);
            return u.hostname.replace(/^www\./i, "").toLowerCase() + u.pathname.replace(/\/$/, "");
        } catch (e) {
            return String(rawHref || "").split("?")[0].split("#")[0];
        }
    };
    const mapLabelToCat = (lbl) => {
        if (lbl === "Ψυχολογία" || lbl === "Διαπαιδαγώγηση") return "psych";
        if (lbl === "Υγεία" || lbl === "Παιχνίδι") return "health";
        return "school";
    };

    const CAT_STEMS = {
        psych: ["φρακτ", "αντιμιλ", "θυμω", "θυμο", "φοβι", "φοβο", "αυτοεκτιμησ", "συναισθημ", "εκφοβισμ", "bullying", "αορατοσ", "γραμμα παιδι", "αυτονομ", "ανεξαρτητ", "αγαπη για το σχολει", "εδυ", "ψυχολογ", "διαπαιδαγωγ"],
    health: ["οθον", "ταμπλετ", "ασκησ", "αθλημ", "διατροφ", "παχυσαρκ", "σεισμ", "προστασι", "ασφαλει", "αυλη", "γηπεδ", "παιχνιδ", "δημιουργικοτ", "δεξιοτητ", "γυμναστ", "κολυμβησ", "διαλειμμ", "κηπο", "φυτ", "περιβαλλον", "υγει"],
        school: ["πρωτακι", "τοπο", "αυλη", "κατοψ", "χωροι", "μελετ", "μαθησι", "διαβασμ", "βιβλι", "ταμπλετ", "εγγραφ", "δικαιολογητ", "εντυπ", "πσδ", "λογαριασμ", "εδυ", "ρομποτικ", "ιστορι", "λεσχ", "επικοινωνι", "συνδεσμ", "περιηγησ", "σχολει"]
    };

    const Utils = {
        parseTitle: (rawTitle) => {
            let emoji = CONFIG.defaultEmoji;
            let text = decodeEnt(rawTitle).trim();
            const emojiMatch = text.match(/^([\p{Extended_Pictographic}\p{Emoji_Presentation}\u200D\uFE0F\p{Emoji_Modifier}]+)\s*(.*)/u);
            if (emojiMatch) {
                emoji = emojiMatch[1];
                text = emojiMatch[2];
            }
            return { emoji, text };
        },
        indexListItem: (li) => {
            if (li._hubIndexed) return;
            li._hubIndexed = true;
            const norm = normStem(li.textContent);
            li._hubNorm = norm;
            const matched = new Set();
            if (li.dataset.hcat) matched.add(li.dataset.hcat);
            if (CAT_STEMS.psych.some(k => norm.includes(k))) matched.add("psych");
            if (CAT_STEMS.health.some(k => norm.includes(k))) matched.add("health");
            if (CAT_STEMS.school.some(k => norm.includes(k)) || matched.size === 0) matched.add("school");
            li._hubCats = Array.from(matched);
        }
    };

    const App = {
        widgets: [],
        seenUrls: new Set(),

        countVisiblePlatformItems: (w) => {
            if (!w.dynamicContainer) return 0;
            const isPcHub = w.hub.id === "smart-hub";
            let cnt = 0;
            Array.from(w.dynamicContainer.children).forEach(li => {
                if (isPcHub && li.classList.contains("mobile-only")) return;
                cnt++;
            });
            return cnt;
        },

        updateHeaderCounts: () => {
            App.widgets.forEach(w => {
                if (w.cntEl) w.cntEl.textContent = String(App.countVisiblePlatformItems(w));
            });
        },

        ensureToolbar: (w) => {
            if (w.toolbarReady || !w.content || !w.dynamicContainer) return;
            w.toolbarReady = true;
            w.activeCat = "all";

            const toolbar = document.createElement("div");
            toolbar.className = "hub-toolbar";
            toolbar.innerHTML =
                '<div class="hub-search-wrap">' +
                    '<input type="text" class="hub-search-input" placeholder="🔍 Αναζήτηση θέματος (π.χ. όρια, οθόνες)..." autocomplete="off" spellcheck="false" />' +
                    '<button type="button" class="hub-search-clear" hidden aria-label="Καθαρισμός">✕</button>' +
                '</div>' +
                '<div class="hub-cats-bar">' +
                    '<button type="button" class="hub-cat-pill is-active" data-hcat="all">✨ Όλα</button>' +
                    '<button type="button" class="hub-cat-pill" data-hcat="school">🎒 Σχολείο &amp; Μελέτη</button>' +
                    '<button type="button" class="hub-cat-pill" data-hcat="psych">💛 Ψυχολογία &amp; Όρια</button>' +
                    '<button type="button" class="hub-cat-pill" data-hcat="health">🌱 Υγεία &amp; Παιχνίδι</button>' +
                '</div>';

            const emptyEl = document.createElement("div");
            emptyEl.className = "hub-empty-msg";
            emptyEl.hidden = true;
            emptyEl.textContent = "😕 Δεν βρέθηκε σχετικός οδηγός.";

            w.content.insertBefore(toolbar, w.dynamicContainer);
            w.content.appendChild(emptyEl);

            const inp = toolbar.querySelector(".hub-search-input");
            const clr = toolbar.querySelector(".hub-search-clear");
            const catBar = toolbar.querySelector(".hub-cats-bar");

         w.applyFilter = () => {
                const q = normStem(inp.value.trim());
                const qWords = q ? q.split(/\s+/).filter(Boolean) : [];
                clr.hidden = inp.value.length === 0;
                const isPcHub = w.hub.id === "smart-hub";
                let shown = 0;

                Array.from(w.dynamicContainer.children).forEach(li => {
                    if (isPcHub && li.classList.contains("mobile-only")) return;
                    Utils.indexListItem(li);
                    const matchCat = w.activeCat === "all" || li._hubCats.includes(w.activeCat);
                    const matchQ = qWords.length === 0 || qWords.every(wd => li._hubNorm.includes(wd));
                    const ok = matchCat && matchQ;
                    li.hidden = !ok;
                    if (ok) shown++;
                });

                emptyEl.hidden = shown > 0;
            };

            inp.addEventListener("input", w.applyFilter, { passive: true });
            inp.addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    if (window.matchMedia?.("(pointer: coarse)").matches) inp.blur();
                } else if (e.key === "Escape") {
                    inp.value = "";
                    w.applyFilter();
                    inp.blur();
                }
            });
            clr.addEventListener("mousedown", (e) => e.preventDefault());
            clr.addEventListener("click", () => {
                inp.value = "";
                w.applyFilter();
                if (!window.matchMedia?.("(pointer: coarse)").matches) inp.focus({ preventScroll: true });
            });

            catBar.addEventListener("click", (e) => {
                const btn = e.target.closest(".hub-cat-pill");
                if (!btn) return;
                const nextCat = btn.dataset.hcat || "all";
                w.activeCat = (w.activeCat === nextCat && nextCat !== "all") ? "all" : nextCat;
                catBar.querySelectorAll(".hub-cat-pill").forEach(b => {
                    b.classList.toggle("is-active", b.dataset.hcat === w.activeCat);
                });
                const activeBtn = catBar.querySelector(".hub-cat-pill.is-active");
                if (activeBtn && catBar.scrollWidth > catBar.clientWidth + 4) {
                    const left = activeBtn.offsetLeft - (catBar.clientWidth / 2) + (activeBtn.offsetWidth / 2);
                    catBar.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
                }
                w.dynamicContainer.scrollTop = 0;
                w.applyFilter();
            });
        },

        init: () => {
            const widgetConfigs = [
                { hub: "smart-hub", toggle: "hub-toggle", content: "hub-content", dynamic: "dynamic-posts-container" },
                { hub: "smart-hub-mobile", toggle: "hub-toggle-mobile", content: "hub-content-mobile", dynamic: "dynamic-posts-container-mobile" }
            ];

            widgetConfigs.forEach(conf => {
                const hubEl = document.getElementById(conf.hub);
                if (hubEl) {
                    App.widgets.push({
                        hub: hubEl,
                        toggle: document.getElementById(conf.toggle),
                        content: document.getElementById(conf.content),
                        dynamicContainer: document.getElementById(conf.dynamic),
                        cntEl: null,
                        toolbarReady: false,
                        applyFilter: null
                    });
                }
            });

         if (App.widgets.length === 0) return;

            App.recordExistingLinks();
            App.setupUI();

            let fetched = false;
            const triggerFetchOnce = () => {
                if (fetched) return;
                fetched = true;
                App.fetchPosts();
            };
          const wakeEvts = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches
                ? ["mouseenter", "focusin", "click"]
                : ["focusin", "click"];
            App.widgets.forEach(w => {
                if (w.content?.classList.contains("open")) {
                    App.ensureToolbar(w);
                    triggerFetchOnce();
                } else {
                    wakeEvts.forEach(evt => {
                        w.hub.addEventListener(evt, triggerFetchOnce, { once: true, passive: true });
                    });
                }
            });
        },

        setupUI: () => {
            App.widgets.forEach(w => {
                if (!w.toggle || !w.content) return;
                const count = App.countVisiblePlatformItems(w);
                w.toggle.innerHTML =
                    '<div class="hub-head-left">' +
                        '<span class="hub-head-orb" aria-hidden="true">💡</span>' +
                        '<div class="hub-head-txt">' +
                            '<span class="hub-head-title">Έξυπνες Σελίδες</span>' +
                            `<span class="hub-head-sub">Γονείς &amp; Παιδιά · <b class="hub-cnt-num">${count}</b> οδηγοί</span>` +
                        '</div>' +
                    '</div>' +
                    '<span class="hub-toggle-icon" aria-hidden="true">▼</span>';
                w.cntEl = w.toggle.querySelector(".hub-cnt-num");
                w.toggle.setAttribute("role", "button");
                w.toggle.setAttribute("tabindex", "0");
                w.toggle.setAttribute("aria-expanded", "false");

               if (w.hub.id === "smart-hub") {
                    w.hub.querySelectorAll("li.mobile-only").forEach(el => el.remove());
                }
                const toggleOpen = () => {
                    const willOpen = !w.content.classList.contains("open");
                    if (willOpen) App.ensureToolbar(w);
                    else if (w.content.contains(document.activeElement)) document.activeElement.blur();
                    w.content.classList.toggle("open", willOpen);
                    w.toggle.classList.toggle("active", willOpen);
                    w.toggle.setAttribute("aria-expanded", String(willOpen));
                };

                w.toggle.addEventListener("click", toggleOpen);
                w.toggle.addEventListener("keydown", (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleOpen();
                    }
                });
            });

       document.addEventListener("click", (e) => {
                if (!App.widgets.some(w => w.content?.classList.contains("open"))) return;
                if (e.target.closest?.("#mobile-speed-dial, #fab-overlay, #a11y-menu, #search-pop, #contact-options, #lib-options, #share-options")) return;
                App.widgets.forEach(w => {
                    if (!w.content?.classList.contains("open") || !w.hub || w.hub.contains(e.target)) return;
                    const hubRect = w.hub.getBoundingClientRect();
                    const needsScrollAnchor = hubRect.top < 0 && (hubRect.bottom <= 0 || e.clientY > hubRect.bottom);
                    if (needsScrollAnchor) {
                        const anchor = w.hub.closest(".widget")?.nextElementSibling || document.getElementById("Blog1");
                        const prevTop = anchor ? anchor.getBoundingClientRect().top : null;
                        w.content.style.transition = "none";
                        w.content.classList.remove("open");
                        w.toggle?.classList.remove("active");
                        w.toggle?.setAttribute("aria-expanded", "false");
                        if (anchor && prevTop !== null) {
                            const deltaY = anchor.getBoundingClientRect().top - prevTop;
                            if (Math.abs(deltaY) > 1) {
                                const htmlEl = document.documentElement;
                                const prevBeh = htmlEl.style.scrollBehavior;
                                htmlEl.style.scrollBehavior = "auto";
                                window.scrollBy(0, deltaY);
                                htmlEl.style.scrollBehavior = prevBeh;
                            }
                        }
                        requestAnimationFrame(() => { w.content.style.transition = ""; });
                    } else {
                        w.content.classList.remove("open");
                        w.toggle?.classList.remove("active");
                        w.toggle?.setAttribute("aria-expanded", "false");
                    }
                });
            }, { passive: true });
        },

     recordExistingLinks: () => {
            App.widgets.forEach(w => {
                w.hub.querySelectorAll(".hub-links a").forEach(a => App.seenUrls.add(normUrlKey(a.href)));
            });
        },

        fetchPosts: async () => {
            try {
                const HUB1_CACHE_KEY = "dimper_eksipnes_v2";
                let itemsData = null;

                try {
                    sessionStorage.removeItem("dimper_eksipnes_v1");
                    const raw = sessionStorage.getItem(HUB1_CACHE_KEY);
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
                        const fetchedSet = new Set();
                        CONFIG.labels.forEach(lbl => {
                            let cnt = 0;
                            for (let i = 0; i < shared.length && cnt < CONFIG.maxResults; i++) {
                                const tup = shared[i];
                                const cats = tup[4] ? tup[4].split("|") : [];
                                if (!cats.includes(lbl)) continue;
                                cnt++;
                                const cleanLink = normUrlKey(tup[2] || "");
                                if (!cleanLink || fetchedSet.has(cleanLink)) continue;
                                fetchedSet.add(cleanLink);
                                const { emoji, text } = Utils.parseTitle(tup[1] || "");
                                itemsData.push({ href: tup[2], cleanLink, emoji, text, hcat: mapLabelToCat(lbl) });
                            }
                        });
                 } else {
                        const combinedQuery = encodeURIComponent(CONFIG.labels.map(l => `label:"${l}"`).join("|"));
                        const res = await fetch(`/feeds/posts/summary?alt=json&q=${combinedQuery}&max-results=40`).catch(() => null);
                        const data = res && res.ok ? await res.json() : null;
                        itemsData = [];
                        const fetchedSet = new Set();
                        const perLabelCount = {};
                        (data?.feed?.entry || []).forEach(entry => {
                            const entryCats = (entry.category || []).map(c => c.term);
                            const matchedLabels = CONFIG.labels.filter(l => entryCats.includes(l) && (perLabelCount[l] || 0) < CONFIG.maxResults);
                            if (!matchedLabels.length) return;
                            matchedLabels.forEach(l => { perLabelCount[l] = (perLabelCount[l] || 0) + 1; });
                            const linkObj = entry.link?.find(l => l.rel === "alternate");
                            if (!linkObj) return;
                            const cleanLink = normUrlKey(linkObj.href);
                            if (fetchedSet.has(cleanLink)) return;
                            fetchedSet.add(cleanLink);
                            const { emoji, text } = Utils.parseTitle(entry.title?.$t || "");
                            itemsData.push({ href: linkObj.href, cleanLink, emoji, text, hcat: mapLabelToCat(matchedLabels[0]) });
                        });
                    }

                    try {
                        sessionStorage.setItem(HUB1_CACHE_KEY, JSON.stringify({ ts: Date.now(), items: itemsData }));
                    } catch (e) {}
                }

                const listItems = [];
                itemsData.forEach(({ href, cleanLink, emoji, text, hcat }) => {
                    if (App.seenUrls.has(cleanLink)) return;
                    App.seenUrls.add(cleanLink);
                    const li = document.createElement("li");
                    if (hcat) li.dataset.hcat = hcat;
                    li.innerHTML = `<a href="${href}"><span class="hub-ic">${emoji}</span><span class="hub-tx"></span></a>`;
                    li.querySelector(".hub-tx").textContent = text;
                    listItems.push(li);
                });

              if (listItems.length > 0) {
                    App.widgets.forEach(w => {
                        if (w.dynamicContainer) {
                            const fragment = document.createDocumentFragment();
                            listItems.forEach(li => fragment.appendChild(li.cloneNode(true)));
                            w.dynamicContainer.appendChild(fragment);
                            w.applyFilter?.();
                        }
                    });
                    App.updateHeaderCounts();
                }
            } catch (err) {}
        }
    };

    scheduleBelowFold(() => {
        const hubs = [document.getElementById("smart-hub"), document.getElementById("smart-hub-mobile")].filter(Boolean);
        if (hubs.length) observeNearStable(hubs, App.init, "350px");
    });
})();
;(() => {
  'use strict';
  //vivliothikikid (Διπλή Γωνιά Ανάγνωσης: 💻 e-Books + 🏫 Live Δανειστική · 0 KB Idle · 120fps)
  const initPieriaWidget = () => {
    const widgets = document.querySelectorAll('.pieria-mini-lib-widget');
    if (!widgets.length || window.pieriaMiniLibLoaded) return;
    window.pieriaMiniLibLoaded = true;

   const EBOOK_MOTHER_PAGE = "https://dimperist.blogspot.com/p/blog-page_22.html";
    const DL_MOTHER_PAGE = "https://vivliogonia-perist.blogspot.com/";
    const IS_MOB_BLOG_UA = /Android|iPhone|iPod|IEMobile|Opera Mini|Mobile/i.test(navigator.userAgent);
    const buildDlUrl = (bookId = "") => bookId
      ? `${DL_MOTHER_PAGE}?book=${encodeURIComponent(bookId)}${IS_MOB_BLOG_UA ? "&m=1" : ""}`
      : `${DL_MOTHER_PAGE}${IS_MOB_BLOG_UA ? "?m=1" : ""}`;
    const DL_DB_CANDIDATES = [
      "https://daneistiki-default-rtdb.europe-west1.firebasedatabase.app",
      "https://daneistiki-default-rtdb.firebaseio.com"
    ];
  const DL_CACHE_KEY = "dimper_dl_mini_v3";
    const DL_URL_KEY = "dimper_dl_dburl_v1";
    try {
      localStorage.removeItem("dimper_dl_mini_v1");
      localStorage.removeItem("dimper_dl_mini_v2");
    } catch (e) {}
    const errorImg = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZTJlOGYwIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjEwIiBmaWxsPSIjOTRhM2I4IiBkb21pbmFudC1iYXNlbGluZT0ibWlkZGxlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj7Oks65zrLOu86vzr88L3RleHQ+PC9zdmc+";

    const createSlug = (text) => String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}0-9]+/gu, '-').replace(/(^-|-$)+/g, '');
    const cleanStem = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ").trim();

    const FAST_ENT = { amp:"&", quot:'"', apos:"'", lt:"<", gt:">", nbsp:" ", laquo:"«", raquo:"»", ndash:"–", mdash:"—", hellip:"…", lsquo:"‘", rsquo:"’", ldquo:"“", rdquo:"”", bull:"•", middot:"·" };
    const ENT_RE = /&(?:#(\d+)|#x([0-9a-fA-F]+)|([a-zA-Z]{2,10}));/g;
    let _decTa = null;
    const decEnt = (s) => {
      const str = String(s ?? "");
      if (!str.includes("&")) return str;
      let unknown = false;
      const out = str.replace(ENT_RE, (m, d, h, name) => {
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

    const phonEl = (s) => String(s || "")
      .replace(/αι/g, "ε").replace(/ει|οι|υι/g, "ι")
      .replace(/ου/g, "\x01").replace(/α(?:υ|φ|β)/g, "αv").replace(/ε(?:υ|φ|β)/g, "εv")
      .replace(/[ηυ]/g, "ι").replace(/ω/g, "ο")
      .replace(/γκ|γγ/g, "γ").replace(/τσ/g, "τ").replace(/τζ/g, "ζ")
      .replace(/([α-ω])\1+/g, "$1").replace(/\x01/g, "ου");

    const EN_TO_EL = { a:"α",b:"β",c:"ψ",d:"δ",e:"ε",f:"φ",g:"γ",h:"η",i:"ι",j:"ξ",k:"κ",l:"λ",m:"μ",n:"ν",o:"ο",p:"π",r:"ρ",s:"σ",t:"τ",u:"θ",v:"ω",w:"σ",x:"χ",y:"υ",z:"ζ" };
    const PHON_EL = { a:"α",b:"β",c:"κ",d:"δ",e:"ε",f:"φ",g:"γ",h:"η",i:"ι",j:"τζ",k:"κ",l:"λ",m:"μ",n:"ν",o:"ο",p:"π",q:"κ",r:"ρ",s:"σ",t:"τ",u:"υ",v:"β",w:"ω",x:"χ",y:"υ",z:"ζ" };
    const PHON_EL_2 = { ...PHON_EL, h:"χ", x:"ξ", u:"ου", i:"η" };
    const toGreeklishAlts = (s) => {
      if (!/[a-z]/.test(s)) return [];
      const kbd = !s.includes("q") ? s.replace(/[a-z]/g, c => EN_TO_EL[c] || c) : "";
      const dStr = s.replace(/th/g, "θ").replace(/ch|kh/g, "χ").replace(/ps/g, "ψ").replace(/ks/g, "ξ").replace(/ou/g, "ου").replace(/mp/g, "μπ").replace(/nt/g, "ντ");
      const p1 = dStr.replace(/[a-z]/g, c => PHON_EL[c] || c);
      const p2 = dStr.replace(/[a-z]/g, c => PHON_EL_2[c] || c);
      return Array.from(new Set([p1, p2, kbd].filter(x => x && x !== s)));
    };
    const buildCodeTokens = (code) => {
      const nc = cleanStem(code);
      if (!nc) return "";
      const compact = nc.replace(/[-\s./_]+/g, "");
      const shortNum = compact.replace(/^([^\d]+?)0+(\d+)$/, "$1$2");
      const dashedShort = nc.replace(/^([^\d-]+)-0+(\d+)$/, "$1-$2");
      return `${nc} ${compact} ${shortNum} ${dashedShort}`;
    };

    /* --- 1. ΑΠΟΘΗΚΗ ΑΓΑΠΗΜΕΝΩΝ & ΔΙΑΒΑΣΜΕΝΩΝ E-BOOKS --- */
    const FAV_STORAGE_KEYS = ["lib-favorites", "lib_favorites", "pieria_lib_favs"];
    const READ_STORAGE_KEYS = ["lib-read", "lib_read", "pieria_lib_read"];
    let _favTokens = new Set();
    let _readTokens = new Set();
    let _savedStateSig = "";
    let _storageSyncBound = false;
    const _miniSyncCbs = new Set();

    const parseBookTokenSet = (keys) => {
      const out = new Set();
      const addVal = (v) => {
        const s = String(v || "").trim();
        if (!s) return;
        out.add(s);
        const sl = createSlug(s);
        if (sl) out.add(sl);
      };
      for (let k = 0; k < keys.length; k++) {
        try {
          const raw = localStorage.getItem(keys[k]);
          if (!raw) continue;
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            for (let i = 0; i < parsed.length; i++) {
              const it = parsed[i];
              if (typeof it === "string" || typeof it === "number") addVal(it);
              else if (it && typeof it === "object") {
                if (it.book_url) addVal(it.book_url);
                if (it.url) addVal(it.url);
                if (it.title) addVal(it.title);
                if (it.slug) addVal(it.slug);
                if (it.id) addVal(it.id);
              }
            }
          } else if (parsed && typeof parsed === "object") {
            Object.keys(parsed).forEach(p => { if (parsed[p]) addVal(p); });
          }
        } catch (e) {}
      }
      return out;
    };

    const refreshLibSavedState = () => {
      _favTokens = parseBookTokenSet(FAV_STORAGE_KEYS);
      _readTokens = parseBookTokenSet(READ_STORAGE_KEYS);
      const nextSig = `${_favTokens.size}|${Array.from(_favTokens).join(",")}|${_readTokens.size}|${Array.from(_readTokens).join(",")}`;
      const changed = nextSig !== _savedStateSig;
      _savedStateSig = nextSig;
      return changed;
    };

    const isBookMarked = (book, tokenSet) => {
      if (!tokenSet.size || !book) return false;
      const slug = book._slug || (book._slug = createSlug(book.title));
      return Boolean(
        (book.book_url && tokenSet.has(book.book_url)) ||
        (book.title && tokenSet.has(book.title)) ||
        (slug && tokenSet.has(slug))
      );
    };

    const bindGlobalLibStorageSync = () => {
      if (_storageSyncBound) return;
      _storageSyncBound = true;
      const checkAndNotify = () => {
        if (refreshLibSavedState()) _miniSyncCbs.forEach(fn => fn());
      };
      window.addEventListener("storage", (e) => {
        if (!e.key || FAV_STORAGE_KEYS.includes(e.key) || READ_STORAGE_KEYS.includes(e.key)) checkAndNotify();
      });
      window.addEventListener("pageshow", (e) => { if (e.persisted) checkAndNotify(); });
      document.addEventListener("visibilitychange", () => { if (!document.hidden) checkAndNotify(); });
    };

    /* --- 2. ΚΑΤΗΓΟΡΙΕΣ E-BOOKS --- */
    const RAW_CATEGORIES = {
      animals: [
        'ζωο', 'ζωα', 'ζωακ', 'κατοικιδι', 'φαρμ', 'ζουγκλ', 'σκυλ', 'κουταβ', 'γατ', 'ψιψιν',
        'ποντικ', 'αρουραι', 'χαμστερ', 'κουνελ', 'λαγο', 'λαγου', 'χελων', 'νεροχελων', 'σκαντζοχοιρ',
        'σκιουρ', 'ασβοσ', 'ασβου', 'καστορ', 'νυφιτσ', 'τυφλοποντικ', 'νυχτεριδ', 'αρκουδ', 'λυκο',
        'λυκακ', 'λυκαιν', 'αλεπ', 'ελαφ', 'ζαρκαδ', 'αγριογουρουν', 'αλογ', 'πουλαρ', 'πονυ',
        'γαιδαρ', 'γαιδουρ', 'μουλαρ', 'αγελαδ', 'μοσχαρ', 'ταυρ', 'προβατ', 'αρνι', 'αρνακ',
        'κατσικ', 'εριφ', 'γουρουν', 'χοιρ', 'λιονταρ', 'λεοντ', 'τιγρ', 'πανθηρ', 'τσιταχ',
        'ελεφαντ', 'ελμερ', 'καμηλοπαρδαλ', 'ζεβρ', 'ιπποποταμ', 'ρινοκερ', 'μαιμου', 'πιθηκ',
        'γοριλ', 'χιμπατζ', 'κοαλ', 'καγκουρ', 'βραδυποδ', 'καμηλ', 'φωκι',
        'πιγκουιν', 'ταρανδ', 'δελφιν', 'φαλαιν', 'καρχαρι', 'χταποδ', 'καλαμαρ', 'σουπι', 'καβουρ',
        'αστακ', 'γαριδ', 'αστεριασ', 'αχιν', 'ιπποκαμπ', 'μεδουσ', 'σαλιγκαρ', 'βατραχ', 'γυριν',
        'φιδ', 'σαυρ', 'ιγκουαν', 'χαμαιλεοντ', 'κροκοδειλ', 'δεινοσαυρ', 'πουλι', 'πουλακ', 'πτην',
        'χελιδον', 'αηδον', 'σπουργιτ', 'κουκουβαγι', 'μπουφο', 'πελαργ', 'γλαρ', 'κυκν', 'αλκυον',
        'παπι', 'παπακ', 'χηνα', 'χηνεσ', 'χηνο', 'κοτα', 'κοτεσ', 'κοτο', 'κοτουλ', 'κοκορ', 'πετειν', 'γαλοπουλ',
        'παγων', 'παπαγαλ', 'αετο', 'αετι', 'γερακ', 'περιστερ', 'τρυγον', 'κορακ', 'καρακαξ',
        'φλαμινγκ', 'στρουθοκαμηλ', 'τρυποκαρυδ', 'κοκκινολαιμ', 'καναριν', 'ψαρι', 'ψαρακ', 'ψαρια',
        'χρυσοψαρ', 'τριγωνοψαρ', 'ψαροσουπ', 'εντομ', 'μελισσ', 'σφηκ', 'πεταλουδ', 'καμπι',
        'πασχαλιτσ', 'μυρμηγκ', 'τζιτζικ', 'ακριδ', 'αραχν', 'πυγολαμπιδ', 'λιβελουλ', 'κουνουπ',
        'μυγα', 'μυγεσ', 'μυγου', 'σκαθαρι', 'σκουληκ'
      ],
      fairytales: [
        'παραμυθ', 'μαγεμ', 'μαγικ', 'μαγει', 'μαγοσ', 'μαγου', 'μαγοι', 'μαγισσ', 'φρικαντελ',
        'ξορκ', 'ραβδ', 'βασιλια', 'βασιλο', 'βασιλει', 'βασιλισσ', 'πριγκιπ', 'καστρ', 'παλατ',
        'κορων', 'θρον', 'ιπποτ', 'σπαθ', 'δρακ', 'νεραιδ', 'ξωτικ', 'νανο', 'νανακ', 'γιγαντ',
        'τερασ', 'τερατ', 'τρολ', 'μονοκερ', 'γοργον', 'πειρατ', 'θησαυρ', 'λυχνο', 'τζινι',
        'ιπταμεν', 'καθρεφτ', 'κοκκινοσκουφιτσ', 'σταχτοπουτ', 'χιονατ', 'ραπουνζελ', 'πινοκι',
        'κοντορεβιθουλ', 'κοιμωμεν', 'ασχημοπαπ', 'παπουτσωμεν', 'μολυβενι', 'καρυοθραυστ',
     'χανσελ', 'γκρετελ', 'αλαντιν', 'πιτερ', 'πητερ', 'ντενεκεδουπολ'
      ],
      emotions: [
        'συναισθημ', 'αισθαν', 'νιωθ', 'ψυχη', 'αγαπ', 'καρδι', 'αγκαλ', 'φιλια', 'φιλοσ', 'φιλη',
        'φιλοι', 'φιλεσ', 'φιλαρακ', 'παρεα', 'μοναξ', 'μονοσ', 'μονη', 'χαρα', 'χαρουμ', 'χαμογελ',
        'γελι', 'γελα', 'ευτυχ', 'αισιοδοξ', 'λυπη', 'λυπημ', 'δακρ', 'κλαι', 'στεναχωρ', 'απωλει',
        'θυμο', 'θυμω', 'οργη', 'νευρ', 'τσακωμ', 'καβγα', 'φοβο', 'φοβα', 'φοβιτσ', 'τρομα',
        'τρομο', 'σκοταδ', 'εφιαλτ', 'αγχο', 'ανησυχ', 'ντροπ', 'ντρεπ', 'ζηλι', 'ζηλευ', 'εγωισμ',
        'πεισμα', 'υπομον', 'επιμον', 'θαρρο', 'γενναι', 'τολμ', 'αυτοπεποιθησ', 'ονειρ', 'ελπιδ',
        'ευχη', 'ευχεσ', 'καλοσυν', 'ευγενει', 'ευγενικ', 'συγγνωμ', 'συγχωρ', 'ευχαριστ', 'μοιραζ',
        'προσφορ', 'γενναιοδωρ', 'βοηθ', 'αλληλεγγυ', 'συνεργασ', 'σεβασμ', 'διαφορετικ', 'μοναδικ',
        'αποδοχ', 'συμπεριληψ', 'αναπηρ', 'ειρην', 'πολεμ', 'αληθει', 'ψεμα', 'ψεμ', 'ειλικριν',
        'εκφοβισμ', 'μπουλινγκ', 'bullying', 'δικαιοσυν', 'ελευθερ', 'ενσυναισθησ', 'ευγνωμοσυν'
      ],
      nature: [
        'φυση', 'φυσε', 'περιβαλλον', 'οικολογ', 'ανακυκλωσ', 'ρυπανσ', 'κλιμα', 'πλανητ', 'υδρογει',
        'δασο', 'δαση', 'δασακ', 'δεντρ', 'πευκ', 'ελατο', 'ελατα', 'βελανιδ', 'ελια', 'ελιεσ', 'αμυγδαλ',
        'μηλι', 'κερασι', 'κερασια', 'φυλλ', 'κλαδ', 'ριζα', 'ριζεσ', 'σπορο', 'σπορακ', 'φυτο', 'φυτα',
        'λουλουδ', 'ανθο', 'ανθη', 'ανθισ', 'τριανταφυλλ', 'μαργαριτ', 'ηλιοτροπ', 'παπαρουν',
        'τουλιπ', 'γιασεμ', 'κηπο', 'λιβαδ', 'αγρο', 'χωραφ', 'βουν', 'κορυφ', 'φαραγγ', 'σπηλι',
        'ποταμ', 'λιμν', 'καταρρακτ', 'πηγη', 'ρυακ', 'πετρα', 'πετρεσ', 'βραχ', 'χωμα', 'θαλασσ', 'ωκεαν',
        'κυμα', 'ακρογιαλ', 'παραλι', 'αμμουδ', 'αμμο', 'νησι', 'νησακ', 'βυθο', 'κοχυλ', 'κοραλλ',
        'φαροσ', 'φαρου', 'ουραν', 'ηλιο', 'ηλιε', 'ηλιαχτ', 'φεγγαρ', 'σελην', 'αστερ', 'αστρο',
        'αστρα', 'αστερισμ', 'διαστημ', 'γαλαξι', 'κομητ', 'αστροναυτ', 'πυραυλ', 'συννεφ', 'βροχ',
        'σταγον', 'νερο', 'νερα', 'νερακ', 'ανεμο', 'αερα', 'αερακ', 'αυρα', 'καταιγιδ', 'αστραπ',
        'κεραυν', 'χιον', 'χιονο', 'παγο', 'παγωμ', 'ομιχλ', 'εποχ', 'ανοιξη', 'ανοιξιατ', 'καλοκαιρ', 'φθινοπωρ', 'χειμων'
      ],
      school: [
        'σχολει', 'σχολικ', 'νηπιαγωγει', 'νηπιαγωγ', 'ταξη', 'ταξε', 'θρανι', 'μαθητ', 'μαθημ',
        'δασκαλ', 'διευθυντ', 'προαυλι', 'διαλειμμ', 'τσαντ', 'κασετιν', 'μολυβ', 'μαρκαδορ',
        'πινελ', 'μπογι', 'τετραδι', 'σβυστρ', 'γομα', 'γομεσ', 'πινακ', 'κιμωλι', 'βιβλι',
        'βιβλιοθηκ', 'αναγνωσ', 'διαβαζ', 'γραμμ', 'αλφαβητ', 'λεξη', 'λεξε', 'λεξουλ', 'αριθμ',
        'μετρα', 'μετρημ', 'μαθηματικ', 'χρωμ', 'σχημ', 'μουσικ', 'τραγουδ', 'ζωγραφ', 'εκδρομ',
        'γυμναστ', 'παιχνιδ', 'μπαλ', 'κουκλ', 'ποδηλατ', 'οικογενει', 'σπιτ', 'σπιτακ', 'μαμα',
        'μητερ', 'μπαμπ', 'πατερ', 'γονει', 'παππου', 'γιαγι', 'αδελφ', 'αδερφ', 'διδυμ', 'ξαδελφ',
      'ξαδερφ', 'θειοσ', 'θεια', 'μωρ', 'παιδ', 'αγορ', 'κοριτσ', 'γενεθλι', 'μεγαλων', 'δοντ',
        'δοντακ', 'υπνο', 'καληνυχτ', 'φαγητ', 'λαχανικ', 'φρουτ'
      ],
      hist: [
        'μυθο', 'μυθικ', 'αισωπ', 'ομηρ', 'ηρακλ', 'οδυσσε', 'ιλιαδ', 'τροι', 'τρωικ', 'δουρει',
        'θησε', 'μινω', 'λαβυρινθ', 'αριαδν', 'ικαρ', 'δαιδαλ', 'περσε', 'ιασονα', 'ιασων',
        'αργοναυτ', 'χρυσομαλλ', 'προμηθ', 'πανδωρ', 'ορφε', 'ευρυδικ', 'αχιλλε', 'εκτορ',
        'κυκλωπ', 'σειρην', 'κιρκη', 'πηνελοπ', 'τηλεμαχ', '=διασ', 'ποσειδων', 'απολλων',
        'αθην', 'αρτεμ', 'αφροδιτ', 'ηφαιστ', 'ολυμπ', 'δωδεκαθε', 'κενταυρ', 'πηγασ', 'τιταν',
        'ιστορικ', 'αρχαι', 'βυζαντ', 'ακροπολ', 'παρθενων', 'μυκην', 'κνωσ', 'σπαρτ',
        'μαραθων', 'θερμοπυλ', 'σαλαμιν', 'λεωνιδα', 'ελλαδ', 'ελληνικ', 'ελληνεσ', 'ελληνων',
        'επαναστασ', 'κολοκοτρων', 'μπουμπουλιν', 'καραισκακ', 'παπαφλεσσ', 'καποδιστρι',
      'σουλι', 'μεσολογγ', 'πολυτεχν', 'μακεδον', 'μικρασι', 'σμυρν', '1821', '1940', '1922', '28η', '25η'
      ],
      xmas: [
        'χριστουγενν', 'βασιλη', 'πρωτοχρονι', 'καλαντ', 'φατν', 'βηθλεεμ', 'τρεισ μαγοι',
        'αγγελακ', 'καμπανακ', 'γιορτιν', 'ξωτικ', 'ταρανδ', 'ρουντολφ', 'καρυοθραυστ',
        'καλικαντζαρ', 'σκρουτζ', 'φρικαντελ', 'χιονανθρωπ', 'στολιδ', 'ελατο', 'ελατα',
        'μελομακαρον', 'κουραμπιε', 'βασιλοπιτ', 'χιον', 'χειμων', 'παγωμεν', 'πολικ', 'τζακι'
      ],
      easter: [
        'πασχ', 'αναστασ', 'λαμπαδ', 'λαζαρ', 'μεγαλη εβδομαδ', 'επιταφι', 'τσουρεκ',
        'αυγο', 'αυγα', 'αβγο', 'αβγα', 'βαμμεν', 'λαμπρ', 'πασχαλιτσ', 'χελιδον',
        'ανοιξη', 'ανοιξιατ', 'πρωτομαγι'
      ],
      summer: [
        'καλοκαιρ', 'διακοπ', 'κατασκηνωσ', 'παγωτ', 'καρπουζ', 'ιουνι', 'ιουλι', 'αυγουστ',
        'θαλασσ', 'παραλι', 'κολυμπ', 'βουτι', 'αμμουδ', 'αμμοσ', 'κοχυλ', 'κυμα', 'βυθ',
        'ωκεαν', 'γοργον', 'δελφιν', 'φαροσ', 'γλαροσ'
      ]
    };

    let _catKeywordsCache = null;
    const getCategoryKeywords = () => {
      if (!_catKeywordsCache) {
        _catKeywordsCache = Object.fromEntries(
          Object.entries(RAW_CATEGORIES).map(([k, list]) => [k, list.map(cleanStem)])
        );
      }
      return _catKeywordsCache;
    };

  let _ebookList = null;
    let _ebookSeasonalLabel = "";
    let _ebookPromise = null;
    const _ebookCbs = new Set();
    const _ebookErrCbs = new Set();

    const loadEbooksOnce = () => {
      if (_ebookList) return Promise.resolve(_ebookList);
      if (_ebookPromise) return _ebookPromise;
      _ebookPromise = SharedBlogData.getBooksJson()
        .then(data => {
          if (!Array.isArray(data)) throw new Error("Not array");
         const shuffled = data.filter(book => book && book.title && book.book_url);
          for (let i = 0; i < shuffled.length; i++) {
            const b = shuffled[i];
            if (!b._grades) {
              const rg = Array.isArray(b.grade) ? b.grade.join(',') : String(b.grade || '');
              b._grades = rg ? rg.toLowerCase().split(/[\s,;/]+/).filter(Boolean) : [];
            }
          }
          for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
          }
          const now = new Date();
          const month = now.getMonth() + 1;
          const day = now.getDate();
          let seasonalKeywords = [];
          if ((month === 11 && day >= 18) || month === 12 || (month === 1 && day <= 7)) {
            _ebookSeasonalLabel = "🎄 Γιορτινό";
            seasonalKeywords = ['χριστουγενν', 'βασιλη', 'πρωτοχρονι', 'καλαντ', 'φατν', 'βηθλεεμ',
              'τρεισ μαγοι', 'αγγελακ', 'καμπανακ', 'γιορτιν', 'ξωτικ', 'ταρανδ', 'ρουντολφ',
              'καρυοθραυστ', 'καλικαντζαρ', 'σκρουτζ', 'φρικαντελ', 'χιονανθρωπ', 'στολιδ', 'ελατ',
              'μελομακαρον', 'κουραμπιε', 'βασιλοπιτ', 'χιον', 'χειμων', 'παγωμεν', 'πολικ', 'σπηλια', 'βουνοπλαγια', 'τζακι'];
          } else if ((month === 3 && day >= 26) || month === 4 || (month === 5 && day <= 12)) {
            _ebookSeasonalLabel = "🐣 Πασχαλινό";
            seasonalKeywords = ['πασχ', 'αναστασ', 'λαμπαδ', 'λαζαρ', 'μεγαλη εβδομαδ', 'επιταφι',
              'τσουρεκ', 'αυγο', 'αυγα', 'αβγο', 'αβγα', 'βαμμεν', 'κουνελ', 'λαγοσ', 'λαγουδ',
              'κοτοπουλ', 'κοτουλ', 'χελιδον', 'πεταλουδ', 'μελισσ', 'πασχαλιτσ', 'ανοιξ', 'πρωτομαγι', 'λουλουδ', 'ανθισμ', 'στεφαν'];
          } else if (month >= 6 && month <= 8) {
            _ebookSeasonalLabel = "☀️ Καλοκαιρινό";
            seasonalKeywords = ['καλοκαιρ', 'διακοπ', 'κατασκηνωσ', 'παγωτ', 'καρπουζ', 'ηλιοσ',
              'ιουνι', 'ιουλι', 'αυγουστ', 'θαλασσ', 'παραλι', 'κολυμπ', 'βουτι', 'αμμουδ', 'αμμοσ',
              'κοχυλ', 'κυμα', 'βυθ', 'ωκεαν', 'γοργον', 'πειρατ', 'καραβ', 'πλοι', 'βαρκ', 'ναυτ',
              'καπεταν', 'φαροσ', 'δελφιν', 'φαλαιν', 'καρχαρι', 'χταποδ', 'καβουρ', 'αστεριασ', 'ιπποκαμπ', 'ψαρι', 'ψαρακ', 'γλαροσ'];
          }
         if (seasonalKeywords.length > 0) {
            shuffled.forEach(book => {
              if (typeof book._seas === "number") return;
              const nt = book._norm || (book._norm = cleanStem(book.title));
              const words = book._words || (book._words = nt.split(/[^\p{L}0-9]+/u).filter(Boolean));
              book._seas = seasonalKeywords.some(kw => {
                if (kw.includes(' ')) return nt.includes(kw);
                if (kw === 'ελατ') return words.some(w => w.startsWith('ελατο') || w.startsWith('ελατα'));
                if (kw === 'ανοιξ') return words.some(w => w.startsWith('ανοιξη') || w.startsWith('ανοιξιατ'));
                return words.some(w => w.startsWith(kw));
              }) ? 1 : 0;
            });
            shuffled.sort((a, b) => b._seas - a._seas);
          }
          _ebookList = shuffled;
          _ebookCbs.forEach(fn => fn(shuffled));
          return shuffled;
        })
        .finally(() => { _ebookPromise = null; });
      return _ebookPromise;
    };

  /* --- 3. ΠΑΝΑΛΑΦΡΗ ΜΗΧΑΝΗ ΔΑΝΕΙΣΤΙΚΗΣ ΒΙΒΛΙΟΘΗΚΗΣ (0 KB Firebase SDK · Micro-Tuples) --- */
  const DL_PILLS_SPEC = [
      ["all", "📚 Όλα"],
      ["animals", "🐾 Ζώα"],
      ["fairy", "👑 Παραμύθια"],
      ["emotions", "💛 Συναισθήματα"],
      ["nature", "🌿 Γνώσεις"],
      ["hist", "🏛️ Ιστορία"],
      ["xmas", "🎄 Χριστούγεννα"],
      ["easter", "🐣 Πάσχα"],
      ["summer", "☀️ Καλοκαίρι"]
    ];
    const DL_FALLBACK_ICONS = {
      ab: "🎒", gd: "🧭", est: "🚀",
      animals: "🐾", fairy: "👑", emotions: "💛", nature: "🌿", hist: "🏛️",
      xmas: "🎄", easter: "🐣", summer: "☀️"
    };
    const DL_TOPIC_STEMS = {
      animals: ["ζωα", "ζωο", "φαρμα", "σκυλ", "γατ", "αρκουδ", "λυκο", "λιονταρ", "πουλι", "δελφιν", "αλεπ", "λαγο", "χελων", "ποντικ", "δεινοσαυρ", "μελισσ"],
      fairy: ["παραμυθ", "μαγισσ", "πριγκιπ", "δρακ", "βασιλια", "βασιλισσ", "βασιλοπ", "νεραιδ", "ξωτικ", "καστρ", "πειρατ"],
      emotions: ["αγαπ", "φιλια", "φιλοσ", "φιλοι", "θυμο", "θυμω", "φοβ", "χαρα", "χαρουμ", "λυπη", "λυπημ", "συναισθημ", "καρδι", "μοναξ", "ονειρ", "θαρρ", "εκφοβισμ"],
      nature: ["φυση", "δασο", "δαση", "θαλασσ", "πλανητ", "διαστημ", "επιστημ", "οικολογ", "ανακυκλωσ", "δεντρ", "ουραν", "καιρο", "εκθεσ", "γραμματικ", "μαθηματικ", "γλωσσ", "ορθογραφ", "λυσαρ", "βοηθημ", "ασκησ", "λεξικ", "εγκυκλοπαιδ", "γεωγραφ", "φυσικ"],
      hist: ["ιστορ", "μυθολογ", "μυθο", "ηρακλ", "οδυσσε", "αρχαι", "ελλαδ", "1821", "1940", "βυζαντ", "τροι", "θησε"]
    };
    const DL_STEM_RE = {};
    const hasDlTopicStem = (txt, key) => {
      const st = DL_TOPIC_STEMS[key];
      if (!st) return false;
      if (!DL_STEM_RE[key]) DL_STEM_RE[key] = new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:${st.join("|")})`, "u");
      return DL_STEM_RE[key].test(txt);
    };
    const DL_SEASON_KEYS = ["xmas", "easter", "summer"];
    const DL_SEASON_RE = {
      xmas: {
        core: /(?:^|[^\p{L}\p{N}])(?:χριστουγενν|πρωτοχρον|(?:αι|αη|αγι[οουησ]*)[\s-]+βασιλ|καλαντ|φατν|βηθλεεμ|καρυοθραυστ|καλικαντζαρ|ρουντολφ|σκρουτζ|φρικαντελ|μελομακαρον|κουραμπιε|βασιλοπιτ|χιονανθρωπ|(?:τρεισ|τριων)\s+μαγ(?:οι|ων))/u,
        tk: /(?:^|[^\p{L}\p{N}])(?:ελατο|ελατα|χιονι|χιονια|χιονο|χιονισ|χειμων|ταρανδ|ελκηθρ|στολιδ|γιορτιν)/u
      },
      easter: {
        core: /(?:^|[^\p{L}\p{N}])(?:πασχα(?![\p{L}])|πασχαλιν|πασχαλια|ανασταση|αναστασιμ|μεγαλησ?\s+εβδομαδ|επιταφι|τσουρεκ|λαζαρακ|(?:κοκκιν\p{L}*|βαμμεν\p{L}*|πασχαλιν\p{L}*|σοκολατενι\p{L}*)[\s-]+α[υβ]γ)/u,
        tk: /(?:^|[^\p{L}\p{N}])(?:πασχα|λαμπαδ|λαμπρη|λαζαρ|ανοιξη|ανοιξιατ|πρωτομαγι|χελιδον|πασχαλιτσ|λαγουδακ|α[υβ]γ[οα])/u
      },
      summer: {
        core: /(?:^|[^\p{L}\p{N}])(?:καλοκαιρ|κατασκηνωσ|ακρογιαλ|αμμουδ|καρπουζ|(?:θεριν\p{L}*|καλοκαιριν\p{L}*)\s+διακοπ)/u,
        tk: /(?:^|[^\p{L}\p{N}])(?:διακοπ(?:εσ|ων)|παραλι|θαλασσ|νησι(?![\p{L}])|νησ(?:ια|ιου|ιων|ακ)|κολυμπ|βουτι|παγωτ[οα]|κοχυλ|βυθο|γοργον|δελφιν|φαρ(?:οσ|ου)|ιουνι|ιουλι|αυγουστ)/u
      }
    };
    const hasDlSeasonStem = (probeTk, probeFull, key) => {
      const rx = DL_SEASON_RE[key];
      return Boolean(rx && (rx.core.test(probeFull) || rx.tk.test(probeTk)));
    };
    const isDlAgeKey = (k) => k === "ab" || k === "gd" || k === "est";

    const getEasterMidMs = (year) => {
      const a = year % 4, b = year % 7, c = year % 19;
      const d = (19 * c + 15) % 30;
      const e = (2 * a + 4 * b - d + 34) % 7;
      return new Date(year, Math.floor((d + e + 114) / 31) - 1, ((d + e + 114) % 31) + 14, 12, 0, 0, 0).getTime();
    };
    const isClosedHoldDay = (d) => {
      const wd = d.getDay();
      if (wd === 0 || wd === 6) return true;
      const m = d.getMonth(), dt = d.getDate();
      if ((m === 5 && dt >= 16) || m === 6 || m === 7 || (m === 8 && dt <= 10)) return true;
      if ((m === 11 && dt >= 24) || (m === 0 && (dt <= 7 || (dt === 8 && wd === 5)))) return true;
      if ((m === 0 && dt === 30) || (m === 2 && dt === 25) || (m === 4 && dt === 1) || (m === 9 && dt === 28) || (m === 10 && (dt === 17 || dt === 25))) return true;
      const diffE = Math.round((new Date(d.getFullYear(), m, dt, 12, 0, 0, 0).getTime() - getEasterMidMs(d.getFullYear())) / 86400000);
      return (diffE >= -6 && diffE <= 7) || diffE === -48 || diffE === 50;
    };
    const calcHoldExpMs = (rawVal) => {
      const v = Number(rawVal) || 0;
      if (!v) return 0;
      if (v > Date.now() + 3600000) return v;
      let cur = v, rem = 48 * 3600000;
      for (let g = 0; g < 36 && rem > 0; g++) {
        const d = new Date(cur);
        const nextMid = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0).getTime();
        const seg = Math.max(1, nextMid - cur);
        if (isClosedHoldDay(d)) { cur = nextMid; continue; }
        if (rem <= seg) return cur + rem;
        rem -= seg;
        cur = nextMid;
      }
      return cur + rem;
    };

    let _dlDbUrl = DL_DB_CANDIDATES[0];
    try { _dlDbUrl = localStorage.getItem(DL_URL_KEY) || DL_DB_CANDIDATES[0]; } catch (e) {}
    let _dlBooks = null;
    let _dlHoldLocks = {};
    let _dlLocksSig = "";
    let _dlMetaTs = 0;
    let _dlLastSyncTs = 0;
    let _dlInflight = null;
    const _dlSyncCbs = new Set();
    const _dlFbCoverMem = new Map();
    const _dlFbCoverInflight = new Map();

    const fetchDlJson = async (url, timeoutMs = 5500) => {
      const res = window._bgFetch
        ? await window._bgFetch(url, {}, timeoutMs)
        : await fetch(url);
      if (!res.ok) throw new Error("HTTP_" + res.status);
      return res.json();
    };

 const DL_CAT_SEARCH = {
      animals: "ζωα", fairy: "παραμυθια", emotions: "συναισθηματα", nature: "φυση γνωσεισ", hist: "μυθολογια ιστορια",
      xmas: "χριστουγεννα γιορτεσ χειμωνασ", easter: "πασχα ανοιξη λαμπρη", summer: "καλοκαιρι διακοπεσ θαλασσα"
    };
    const DL_GRADE_SEARCH = { ab: "α β ταξη δημοτικου πρωτακια", gd: "γ δ ταξη δημοτικου", est: "ε στ ταξη δημοτικου" };
    const DL_FMT_SEARCH = { first: "πρωτη αναγνωση", large: "μεγαλα γραμματα", comic: "κομικ comic" };

    const hydrateDlTuples = (tuples) => {
      const out = new Array(tuples.length);
      for (let i = 0; i < tuples.length; i++) {
        const t = tuples[i];
        out[i] = {
          id: t[0], t: t[1], a: t[2], c: t[3], age: t[4], code: t[5],
          img: t[6], wide: t[7], copies: t[8], avail: t[9],
          st: t[10], due: t[11], pcls: t[12], kw: t[13],
          fmt: t[14] || "", _ac: t[15] ? t[15].split("|") : null,
          _s: "", _p: ""
        };
      }
      return out;
    };

    const parseRawDlCatalog = (rawMap) => {
      const coll = typeof Intl !== "undefined" && Intl.Collator ? new Intl.Collator("el", { sensitivity: "base" }) : null;
      const temp = [];
      const keys = Object.keys(rawMap || {});
      for (let i = 0; i < keys.length; i++) {
        const id = keys[i];
        const r = rawMap[id];
        if (!r || typeof r !== "object" || r.st === "hidden") continue;
        const title = decEnt(r.t || "Χωρίς Τίτλο").trim();
        const kw = decEnt(r.kw || "").trim();
        const cat = r.c || "fairy";
        const fmt = (r.fmt === "first" || r.fmt === "large" || r.fmt === "comic") ? r.fmt : "";
        const probeTk = cleanStem(`${title} ${kw}`);
        const probeFull = r.desc ? `${probeTk} ${cleanStem(decEnt(r.desc))}` : probeTk;
        const acTags = isDlAgeKey(cat)
          ? ["hist", "animals", "nature", "emotions", "fairy"].filter(k => hasDlTopicStem(probeFull, k))
          : [];
        const rSeas = r.seas || r.season || "";
        for (let s = 0; s < DL_SEASON_KEYS.length; s++) {
          const sk = DL_SEASON_KEYS[s];
          if (cat !== sk && (rSeas === sk || hasDlSeasonStem(probeTk, probeFull, sk))) acTags.push(sk);
        }
        const acStr = acTags.join("|");
        const copies = Math.max(1, parseInt(r.copies, 10) || 1);
        const avail = Math.max(0, Math.min(copies, r.avail !== undefined ? parseInt(r.avail, 10) : copies));
        const wide = r.wide === 1 || r.wide === true ? 1 : (r.wide === 0 || r.wide === false ? 0 : -1);
        const rawImg = String(r.img || "").replace(/^http:\/\//i, "https://");
        temp.push({
          added: Number(r.added) || 0,
          tup: [
            id,
            title,
            decEnt(r.a || "").trim(),
            cat,
            r.age || "all",
            String(r.code || "").trim(),
            rawImg,
            wide,
            copies,
            avail,
            r.st === "repair" ? "repair" : "",
            String(r.due || ""),
            decEnt(r.pcls || "").trim(),
            kw,
            fmt,
            acStr
          ]
        });
      }
      temp.sort((x, y) => (y.added - x.added) || (coll ? coll.compare(x.tup[1], y.tup[1]) : x.tup[1].localeCompare(y.tup[1], "el")));
      return temp.map(x => x.tup);
    };

    const cleanHoldLocksMap = (hl) => {
      const out = Object.create(null);
      if (!hl || typeof hl !== "object") return out;
      for (const k in hl) {
        if (k !== "_done" && hl[k]) out[k] = hl[k];
      }
      return out;
    };

    const syncDlNetwork = (hasWarmCache) => {
      if (_dlInflight) return _dlInflight;
      _dlInflight = (async () => {
        const order = [_dlDbUrl, ...DL_DB_CANDIDATES.filter(u => u !== _dlDbUrl)];
        let meta = null, activeUrl = _dlDbUrl;
        for (let i = 0; i < order.length; i++) {
          try {
            meta = await fetchDlJson(`${order[i]}/meta.json`, 4200);
            activeUrl = order[i];
            if (activeUrl !== _dlDbUrl) {
              _dlDbUrl = activeUrl;
              try { localStorage.setItem(DL_URL_KEY, activeUrl); } catch (e) {}
            }
            break;
          } catch (e) {}
        }
        if (!meta && hasWarmCache) return _dlBooks;
        const remoteTs = Number(meta?.ts) || 0;
        const needCat = !_dlBooks || !_dlMetaTs || remoteTs !== _dlMetaTs;

        const [locksRaw, catRaw] = await Promise.all([
          fetchDlJson(`${activeUrl}/holdLocks.json`, 4000).catch(() => null),
          needCat ? fetchDlJson(`${activeUrl}/catalog.json`, 7000) : Promise.resolve(null)
        ]);

        let changed = false;
        if (locksRaw !== null) {
          const cleanL = cleanHoldLocksMap(locksRaw);
          const nextSig = JSON.stringify(cleanL);
          if (nextSig !== _dlLocksSig) {
            _dlHoldLocks = cleanL;
            _dlLocksSig = nextSig;
            changed = true;
          }
        }
      if (needCat && catRaw && typeof catRaw === "object") {
          const tuples = parseRawDlCatalog(catRaw);
          _dlBooks = hydrateDlTuples(tuples);
          _dlMetaTs = remoteTs;
          changed = true;
         if (tuples.length > 0) {
            try { localStorage.setItem("dimper_dl_cnt_v2", String(tuples.length)); } catch (e) {}
            window.dispatchEvent(new CustomEvent("dimperDlCountSync", { detail: tuples.length }));
          }
          const sched = window.requestIdleCallback || ((cb) => setTimeout(cb, 180));
          sched(() => {
            try {
              localStorage.setItem(DL_CACHE_KEY, JSON.stringify({ ts: remoteTs, items: tuples }));
            } catch (e) {}
          });
        }
        _dlLastSyncTs = Date.now();
        if (changed && hasWarmCache) _dlSyncCbs.forEach(fn => fn());
        return _dlBooks || [];
      })().finally(() => { _dlInflight = null; });
      return _dlInflight;
    };

    const ensureDlLoaded = (forceNet = false) => {
      if (!forceNet && _dlBooks) {
        if (Date.now() - _dlLastSyncTs > 180000) syncDlNetwork(true).catch(() => {});
        return Promise.resolve(_dlBooks);
      }
 if (!forceNet && !_dlBooks) {
        try {
          const raw = localStorage.getItem(DL_CACHE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
              _dlBooks = hydrateDlTuples(parsed.items);
              _dlMetaTs = Number(parsed.ts) || 0;
              syncDlNetwork(true).catch(() => {});
              return Promise.resolve(_dlBooks);
            }
          }
        } catch (e) {}
      }
      return syncDlNetwork(false);
    };

    const isDlHeld48 = (b) => {
      if (!b || b.st || b.avail <= 0) return false;
      const raw = _dlHoldLocks[b.id];
      if (!raw) return false;
      const now = Date.now();
      if (typeof raw === "number") return (calcHoldExpMs(raw) > now ? 1 : 0) >= b.avail;
      if (typeof raw === "object") {
        let cnt = 0;
        for (const k in raw) { if (calcHoldExpMs(raw[k]) > now) cnt++; }
        return cnt >= b.avail;
      }
      return false;
    };
    const isDlFreeNow = (b) => Boolean(b && !b.st && b.avail > 0 && !isDlHeld48(b));

    const loadDlFbCover = (imgEl, bookId, onFail) => {
      if (_dlFbCoverMem.has(bookId)) {
        if (imgEl.isConnected) imgEl.src = _dlFbCoverMem.get(bookId);
        return;
      }
      let p = _dlFbCoverInflight.get(bookId);
      if (!p) {
        p = fetchDlJson(`${_dlDbUrl}/covers/${encodeURIComponent(bookId)}.json`, 5000)
          .then(d => {
            if (d?.data) {
              if (_dlFbCoverMem.size >= 24) _dlFbCoverMem.delete(_dlFbCoverMem.keys().next().value);
              _dlFbCoverMem.set(bookId, d.data);
              return d.data;
            }
            return "";
          })
          .catch(() => "")
          .finally(() => _dlFbCoverInflight.delete(bookId));
        _dlFbCoverInflight.set(bookId, p);
      }
      p.then(dataUrl => {
        if (!imgEl.isConnected) return;
        if (dataUrl) imgEl.src = dataUrl;
        else onFail?.();
      });
    };

 let started = false;
    let hiddenLibRo = null;
    const mountVisibleWidgets = () => {
      let anyMounted = false;
      const stillHidden = [];
      widgets.forEach(w => {
        if (w.dataset.mlMounted) return;
        if (w.getClientRects().length > 0) {
          w.dataset.mlMounted = "1";
          initMiniWidget(w);
          anyMounted = true;
        } else {
          stillHidden.push(w);
        }
      });
      if (stillHidden.length && "ResizeObserver" in window && !hiddenLibRo) {
        hiddenLibRo = new ResizeObserver(() => {
          if (stillHidden.some(w => !w.dataset.mlMounted && w.getClientRects().length > 0)) {
            hiddenLibRo.disconnect();
            hiddenLibRo = null;
            mountVisibleWidgets();
          }
        });
        stillHidden.forEach(w => hiddenLibRo.observe(w));
      }
      return anyMounted;
    };

    const bootMiniLib = () => {
      if (started) return;
      started = true;
      refreshLibSavedState();
      bindGlobalLibStorageSync();
      if (!mountVisibleWidgets() && widgets[0] && !("ResizeObserver" in window)) {
        widgets[0].dataset.mlMounted = "1";
        initMiniWidget(widgets[0]);
      }
      loadEbooksOnce().catch(err => {
        if (err?.name !== "AbortError") {
          console.error("Σφάλμα Mini e-Books:", err);
          _ebookErrCbs.forEach(fn => fn());
        }
      });
      window.addEventListener("pageshow", (e) => {
        if (e.persisted && _dlBooks) syncDlNetwork(true).catch(() => {});
      });
    };

    observeNearStable(Array.from(widgets), bootMiniLib, "350px");

  function initMiniWidget(widget) {
      const searchInput = widget.querySelector('.mini-lib-search');
      const catBar = widget.querySelector('.mini-lib-cats');
      let gradeBar = widget.querySelector('.mini-lib-grades');
      if (!gradeBar && catBar && catBar.parentNode) {
        gradeBar = document.createElement('div');
        gradeBar.className = 'mini-lib-grades';
        gradeBar.innerHTML =
          '<button type="button" class="mini-grade-btn active" data-grade="all">🎓 Όλες οι τάξεις</button>' +
          '<button type="button" class="mini-grade-btn" data-grade="ab">🎒 Α\'–Β\'</button>' +
          '<button type="button" class="mini-grade-btn" data-grade="gd">📘 Γ\'–Δ\'</button>' +
          '<button type="button" class="mini-grade-btn" data-grade="est">🧭 Ε\'–ΣΤ\'</button>';
        catBar.parentNode.insertBefore(gradeBar, catBar);
      }
      const grid = widget.querySelector('.mini-lib-grid');
      const scrollArea = widget.querySelector('.mini-lib-scroll-area');
      const loader = widget.querySelector('.mini-lib-loader');
      const bottomLink = widget.querySelector('.mini-lib-btn-bottom');
      if (!grid || !scrollArea || !loader) return;

      const isFineMouse = Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches);
      let activeMode = 'ebooks'; // 'ebooks' (προεπιλογή) | 'dl'
      let activeEbookCat = 'all';
      let activeEbookGrade = 'all';
      let dlAge = '';
      let dlCat = 'all';
      let dlOnlyAvail = false;
      let clearBtn = null;
      let favCatBtn = null;
      let readCatBtn = null;
      let availCatBtn = null;
      let diceBtn = null;
      let dicePickedBook = null;
      let lastDiceEbook = null;
      let lastDiceDl = null;

      /* Κεφαλίδα & Διπλός Διακόπτης (💻 e-Books | 🏫 Δανειστική) */
      const headerEl = widget.querySelector('.mini-lib-header');
      let headActions = headerEl?.querySelector('.mini-head-actions');
      if (headerEl && !headActions) {
        headActions = document.createElement('div');
        headActions.className = 'mini-head-actions';

        favCatBtn = document.createElement('button');
        favCatBtn.type = 'button';
        favCatBtn.className = 'mini-head-pill is-fav-pill';
        favCatBtn.dataset.cat = 'favs';
        favCatBtn.title = 'Αγαπημένα e-Books';
        favCatBtn.setAttribute('aria-label', 'Αγαπημένα e-Books');
        favCatBtn.setAttribute('aria-pressed', 'false');

        readCatBtn = document.createElement('button');
        readCatBtn.type = 'button';
        readCatBtn.className = 'mini-head-pill is-read-pill';
        readCatBtn.dataset.cat = 'read';
        readCatBtn.title = 'Διαβασμένα e-Books';
        readCatBtn.setAttribute('aria-label', 'Διαβασμένα e-Books');
        readCatBtn.setAttribute('aria-pressed', 'false');

        availCatBtn = document.createElement('button');
        availCatBtn.type = 'button';
        availCatBtn.className = 'mini-head-pill is-avail-pill';
        availCatBtn.dataset.cat = 'avail';
        availCatBtn.title = 'Μόνο διαθέσιμα τώρα στο ράφι';
        availCatBtn.setAttribute('aria-label', 'Μόνο διαθέσιμα τώρα στο ράφι');
        availCatBtn.setAttribute('aria-pressed', 'false');
        availCatBtn.hidden = true;
        availCatBtn.textContent = '🟢 Ράφι';

        headActions.append(favCatBtn, readCatBtn, availCatBtn);
        headerEl.appendChild(headActions);
      }

    let modeTabs = widget.querySelector('.mini-mode-tabs');
      if (!modeTabs && headerEl) {
        const modeRow = document.createElement('div');
        modeRow.className = 'mini-mode-row';
        modeTabs = document.createElement('div');
        modeTabs.className = 'mini-mode-tabs';
        modeTabs.setAttribute('role', 'tablist');
        modeTabs.setAttribute('aria-label', 'Επιλογή Βιβλιοθήκης');
        modeTabs.innerHTML =
          '<button type="button" class="mini-mode-tab is-active" role="tab" aria-selected="true" data-lmode="ebooks">💻 e-Books</button>' +
          '<button type="button" class="mini-mode-tab" role="tab" aria-selected="false" data-lmode="dl">🏫 Δανειστική</button>';
        const vtBtn = document.createElement('button');
        vtBtn.type = 'button';
        vtBtn.className = 'mini-vtour-btn';
        vtBtn.dataset.openVtour = '1';
        vtBtn.setAttribute('aria-haspopup', 'dialog');
        vtBtn.title = 'Εικονική περιήγηση 3D στη Σχολική Βιβλιοθήκη';
        vtBtn.textContent = '🥽 3D';
        modeRow.append(modeTabs, vtBtn);
        headerEl.after(modeRow);
      }

   /* Αποθήκευση κουμπιών e-Books & Lazy δημιουργία κουμπιών Δανειστικής (Επιλογή Β) */
      if (catBar && !catBar.querySelector('[data-cat="hist"]')) {
        const histBtn = document.createElement('button');
        histBtn.type = 'button';
        histBtn.className = 'mini-cat-btn';
        histBtn.dataset.cat = 'hist';
        histBtn.textContent = '🏛️ Μυθολογία & Ιστορία';
        catBar.appendChild(histBtn);
      }
      if (catBar && !catBar.querySelector('[data-cat="xmas"]')) {
        [
          ['xmas', '🎄 Χριστούγεννα'],
          ['easter', '🐣 Πάσχα'],
          ['summer', '☀️ Καλοκαίρι']
        ].forEach(([ck, cl]) => {
          const sb = document.createElement('button');
          sb.type = 'button';
          sb.className = 'mini-cat-btn';
          sb.dataset.cat = ck;
          sb.textContent = cl;
          catBar.appendChild(sb);
        });
      }
      const ebookCatBtns = catBar ? Array.from(catBar.querySelectorAll('.mini-cat-btn')) : [];
      let dlCatBtns = null;
    const getDlCatBtns = () => {
        if (dlCatBtns) return dlCatBtns;
        dlCatBtns = DL_PILLS_SPEC.map(([key, label]) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'mini-cat-btn' + (key === 'all' ? ' active' : '');
          b.dataset.cat = key;
          b.textContent = label;
          return b;
        });
        return dlCatBtns;
      };

    /* Διακριτικό Δεξί Βελάκι Φίλτρων για Τάξεις & Κατηγορίες (0 reflows στο scroll, 1 κοινό ResizeObserver) */
      const stripRoMap = new Map();
      const sharedStripRo = ('ResizeObserver' in window)
        ? new ResizeObserver((entries) => {
            for (let i = 0; i < entries.length; i++) stripRoMap.get(entries[i].target)?.();
          })
        : null;

      const setupFilterStrip = (barEl, isGrades = false) => {
        if (!barEl) return () => {};
        let stage = barEl.parentElement?.classList.contains('mini-cats-stage') ? barEl.parentElement : null;
        let edgeRaf = 0, needRecalc = true, maxLeft = 0, hasRight = false;

        const applyEdge = () => {
          if (!stage) return;
          const nextR = maxLeft > 6 && barEl.scrollLeft < maxLeft - 6;
          if (nextR !== hasRight) {
            hasRight = nextR;
            stage.classList.toggle('has-scroll-right', nextR);
          }
        };
        const onScroll = () => {
          if (edgeRaf) return;
          edgeRaf = window.requestAnimationFrame(() => {
            edgeRaf = 0;
            if (needRecalc) {
              needRecalc = false;
              maxLeft = Math.max(0, barEl.scrollWidth - barEl.clientWidth);
            }
            applyEdge();
          });
        };
        const schedule = () => {
          needRecalc = true;
          onScroll();
        };

        if (!stage) {
          stage = document.createElement('div');
          stage.className = isGrades ? 'mini-cats-stage is-grades-stage' : 'mini-cats-stage';
          const nextBtn = document.createElement('button');
          nextBtn.type = 'button';
          nextBtn.className = 'mini-cats-next';
          nextBtn.tabIndex = -1;
          const lbl = isGrades ? 'Περισσότερες τάξεις' : 'Περισσότερα φίλτρα';
          nextBtn.title = lbl;
          nextBtn.setAttribute('aria-label', lbl);
          nextBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
          barEl.parentNode.insertBefore(stage, barEl);
          stage.append(barEl, nextBtn);

          nextBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (navigator.vibrate && !isFineMouse) navigator.vibrate(8);
            maxLeft = Math.max(0, barEl.scrollWidth - barEl.clientWidth);
            needRecalc = false;
            const step = Math.max(120, Math.round(barEl.clientWidth * 0.72));
            let target = barEl.scrollLeft + step;
            if (maxLeft - target < 48) target = maxLeft;
            const noAnim = document.documentElement.classList.contains('a11y-no-animations');
            barEl.scrollTo({ left: Math.min(maxLeft, target), behavior: noAnim ? 'auto' : 'smooth' });
          });

          barEl.addEventListener('scroll', onScroll, { passive: true });
          if (sharedStripRo) {
            stripRoMap.set(barEl, schedule);
            sharedStripRo.observe(barEl);
          } else {
            window.addEventListener('resize', schedule, { passive: true });
          }
        }
        return schedule;
      };

      const scheduleGradeEdge = setupFilterStrip(gradeBar, true);
      const scheduleCatEdge = setupFilterStrip(catBar, false);

      /* Αναζήτηση + Καθαρισμός + Ζάρι */
      if (searchInput) {
        searchInput.value = '';
        const searchContainer = widget.querySelector('.search-container') || searchInput.parentElement;
        let fieldWrap = searchInput.parentElement?.classList.contains('mini-search-field') ? searchInput.parentElement : null;
        if (!fieldWrap && searchContainer) {
          fieldWrap = document.createElement('div');
          fieldWrap.className = 'mini-search-field';
          searchContainer.insertBefore(fieldWrap, searchInput);
          fieldWrap.appendChild(searchInput);
        }
        const hostWrap = fieldWrap || searchInput.parentElement;
        clearBtn = hostWrap?.querySelector('.mini-search-clear');
        if (!clearBtn && hostWrap) {
          clearBtn = document.createElement('button');
          clearBtn.type = 'button';
          clearBtn.className = 'mini-search-clear';
          clearBtn.setAttribute('aria-label', 'Καθαρισμός αναζήτησης');
          clearBtn.title = 'Καθαρισμός';
          clearBtn.hidden = true;
          clearBtn.textContent = '✕';
          searchInput.after(clearBtn);
        }
        diceBtn = searchContainer?.querySelector('.mini-dice-btn');
        if (!diceBtn && searchContainer) {
          diceBtn = document.createElement('button');
          diceBtn.type = 'button';
          diceBtn.className = 'mini-dice-btn';
          diceBtn.title = 'Τυχαίο Βιβλίο';
          diceBtn.setAttribute('aria-label', 'Τυχαίο Βιβλίο');
          diceBtn.innerHTML = '<span class="md-ic" aria-hidden="true">🎲</span>';
          searchContainer.appendChild(diceBtn);
        }
      }

      /* Σκηνή Ραφιού + Βελάκια PC */
      let prevArrow = null, nextArrow = null;
      let stageEl = scrollArea.parentElement?.classList.contains('mini-shelf-stage') ? scrollArea.parentElement : null;
      if (!stageEl) {
        stageEl = document.createElement('div');
        stageEl.className = 'mini-shelf-stage';
        prevArrow = document.createElement('button');
        prevArrow.type = 'button';
        prevArrow.className = 'mini-shelf-arrow prev';
        prevArrow.setAttribute('aria-label', 'Προηγούμενα βιβλία');
        prevArrow.innerHTML = '&#10094;';
        prevArrow.disabled = true;

        nextArrow = document.createElement('button');
        nextArrow.type = 'button';
        nextArrow.className = 'mini-shelf-arrow next';
        nextArrow.setAttribute('aria-label', 'Επόμενα βιβλία');
        nextArrow.innerHTML = '&#10095;';

        scrollArea.parentNode.insertBefore(stageEl, scrollArea);
        stageEl.append(prevArrow, scrollArea, nextArrow);
      }

      let filteredBooks = [];
      let currentIndex = 0;
      const BATCH_SIZE = 8;
      let isRendering = false;
      let renderTimeout = null;
      let debounceTimer = null;
      let arrowRaf = null;

    const syncActiveCatUI = () => {
        const curGrade = activeMode === 'ebooks' ? activeEbookGrade : (dlAge || 'all');
        gradeBar?.querySelectorAll('.mini-grade-btn').forEach(b => {
          b.classList.toggle('active', b.dataset.grade === curGrade);
        });
        if (activeMode === 'ebooks') {
          catBar?.querySelectorAll('.mini-cat-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.cat === activeEbookCat);
          });
          [favCatBtn, readCatBtn].forEach(b => {
            if (!b) return;
            const on = b.dataset.cat === activeEbookCat;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
          });
        } else {
          catBar?.querySelectorAll('.mini-cat-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.cat === dlCat);
          });
          if (availCatBtn) {
            availCatBtn.classList.toggle('active', dlOnlyAvail);
            availCatBtn.setAttribute('aria-pressed', String(dlOnlyAvail));
          }
        }
      };

      const syncHeaderBadges = () => {
        if (activeMode === 'ebooks') {
          if (!favCatBtn && !readCatBtn) return;
          let favCnt = 0, readCnt = 0;
          const allEb = _ebookList || [];
          if (allEb.length && (_favTokens.size || _readTokens.size)) {
            for (let i = 0; i < allEb.length; i++) {
              const b = allEb[i];
              if (isBookMarked(b, _favTokens)) favCnt++;
              if (isBookMarked(b, _readTokens)) readCnt++;
            }
          }
          if (favCatBtn) favCatBtn.textContent = favCnt > 0 ? `❤️ ${favCnt}` : '❤️';
          if (readCatBtn) readCatBtn.textContent = readCnt > 0 ? `✅ ${readCnt}` : '✅';
      } else if (availCatBtn) {
          const allDl = _dlBooks || [];
          let freeCnt = 0;
          for (let i = 0; i < allDl.length; i++) {
            if (isDlFreeNow(allDl[i])) freeCnt++;
          }
          availCatBtn.textContent = freeCnt > 0 ? `🟢 Ράφι ${freeCnt}` : '🟢 Ράφι';
        }
      };

    const updateCountBar = () => {
        if (!searchInput || searchInput.value.trim().length > 0) return;
        if (activeMode === 'ebooks') {
          const totalAll = (_ebookList || []).length;
          if (!totalAll) { searchInput.placeholder = '🔍 Αναζήτηση βιβλίου...'; return; }
          if (dicePickedBook) {
            searchInput.placeholder = `🎲 Πρόταση · Αναζήτηση (${totalAll})...`;
            return;
          }
          searchInput.placeholder = (activeEbookCat === 'all' && activeEbookGrade === 'all')
            ? `🔍 Αναζήτηση σε ${totalAll} e-Books...`
            : `🔍 Αναζήτηση (${filteredBooks.length} e-Books)...`;
        } else {
          const totalDl = (_dlBooks || []).length;
          if (!totalDl) { searchInput.placeholder = '🔍 Τίτλος, συγγραφέας ή κωδικός...'; return; }
          if (dicePickedBook) {
            searchInput.placeholder = `🎲 Πρόταση · Αναζήτηση (${totalDl})...`;
            return;
          }
          const isUnfiltered = !dlAge && dlCat === 'all' && !dlOnlyAvail;
          searchInput.placeholder = isUnfiltered
            ? `🔍 Αναζήτηση σε ${totalDl} βιβλία...`
            : `🔍 Αναζήτηση (${filteredBooks.length} βιβλία)...`;
        }
      };

      const syncShelfArrows = () => {
        arrowRaf = null;
        if (!prevArrow || !nextArrow) return;
        const sl = scrollArea.scrollLeft;
        const maxSl = Math.max(0, scrollArea.scrollWidth - scrollArea.clientWidth);
        prevArrow.disabled = sl <= 6;
        nextArrow.disabled = (maxSl <= 6 || sl >= maxSl - 6) && currentIndex >= filteredBooks.length;
      };
      const scheduleArrowSync = () => {
        if (!prevArrow || arrowRaf) return;
        arrowRaf = window.requestAnimationFrame(syncShelfArrows);
      };
      scrollArea.addEventListener('scroll', scheduleArrowSync, { passive: true });

      const toMiniCoverUrl = (url) => {
        if (!url || typeof url !== 'string' || url.startsWith('data:')) return errorImg;
        if (!/(?:blogger\.googleusercontent\.com|bp\.blogspot\.com)/i.test(url) || /-rw(?:\/|$|\?)/i.test(url)) return url;
        return url
          .replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, '/s260-rw/')
          .replace(/=(?:s\d+|w\d+-h\d+|w\d+|h\d+)[^\/]*$/, '=s260-rw')
          .replace(/(\/img\/a\/[A-Za-z0-9_-]+)$/, '$1=s260-rw');
      };

      /* Κατασκευή Κάρτας e-Book */
      const createEbookCard = (book) => {
        const safeBook = book || {};
        const a = document.createElement('a');
        const safeTitle = safeBook.title || "Χωρίς Τίτλο";
        const slug = safeBook._slug || (safeBook._slug = createSlug(safeTitle));
        const rawImg = safeBook.image_url || errorImg;
        const safeImg = rawImg === errorImg ? errorImg : toMiniCoverUrl(rawImg);

        const isFav = isBookMarked(safeBook, _favTokens);
        const isRead = isBookMarked(safeBook, _readTokens);
        const isDice = safeBook === dicePickedBook;

        const leftBadgeHtml = isDice
          ? `<span class="mini-seasonal-badge is-dice-pick">🎲 Πρόταση!</span>`
          : ((safeBook._seas === 1 && _ebookSeasonalLabel) ? `<span class="mini-seasonal-badge">${_ebookSeasonalLabel}</span>` : '');

        const rightStatusHtml = (isFav || isRead)
          ? `<span class="mini-status-cluster">${isFav ? '<span class="mini-status-pill is-fav" title="Στα Αγαπημένα">❤️</span>' : ''}${isRead ? '<span class="mini-status-pill is-read" title="Διαβάστηκε">✓</span>' : ''}</span>`
          : '';

        const wrapCls = 'mini-cover-wrap' + (isFav && isRead ? ' has-two-status' : ((isFav || isRead) ? ' has-one-status' : ''));

        a.href = `${EBOOK_MOTHER_PAGE}?book=${slug}`;
        a.className = 'mini-book-card' + (isRead ? ' is-read-book' : '') + (isDice ? ' is-dice-highlight' : '');
        a.dataset.slug = slug;
        a.title = safeTitle;

        a.innerHTML =
          `<div class="${wrapCls}">` +
            `${leftBadgeHtml}${rightStatusHtml}` +
            `<img class="mini-cover" loading="lazy" decoding="async" alt="">` +
          `</div>` +
          `<h4 class="mini-book-title"></h4>`;

        const imgEl = a.querySelector('.mini-cover');
        imgEl.onerror = function() {
          if (safeImg !== rawImg && this.src !== rawImg) { this.src = rawImg; return; }
          this.onerror = null;
          this.src = errorImg;
        };
        imgEl.src = safeImg;
        a.querySelector('.mini-book-title').textContent = safeTitle;
        return a;
      };

      /* Κατασκευή Κάρτας Δανειστικής (ίδια καρτέλα παντού · 3-tier CDN fallback · 0% Blur) */
      const makeDlFallbackEl = (title, themeKey) => {
        const d = document.createElement('div');
        const tk = DL_FALLBACK_ICONS[themeKey] ? themeKey : 'fairy';
        d.className = `mini-dl-fallback fb-${tk}`;
        const ic = document.createElement('span');
        ic.textContent = DL_FALLBACK_ICONS[tk] || '📖';
        const tx = document.createElement('div');
        tx.textContent = String(title || '').slice(0, 44);
        d.append(ic, tx);
        return d;
      };

      const createDlCard = (b) => {
        const a = document.createElement('a');
        const isDice = b === dicePickedBook;
        const isAvail = b.avail > 0;
        const isMaint = Boolean(b.st);
        const isHeld48 = isDlHeld48(b);
        const isOut = !isAvail || isMaint;

        const shelfTxt = isMaint
          ? '🛠️ Συντήρηση'
          : (!isAvail
              ? (b.pcls ? `🏫 ${b.pcls}` : (b.due ? `🟠 ${b.due}` : '🟠 Έξω'))
              : (isHeld48 ? '🟡 Κράτηση' : '🟢 Ράφι'));
        const shelfCls = 'mini-dl-shelf' +
          (b.code ? ' has-code' : '') +
          (isMaint ? ' is-maint' : (!isAvail ? (b.pcls ? ' is-pack' : ' is-out') : (isHeld48 ? ' is-held' : '')));

      a.href = buildDlUrl(b.id);
        a.className = 'mini-book-card is-dl-card' + (isOut ? ' is-dl-out' : '') + (isDice ? ' is-dice-highlight' : '');
        a.title = b.a ? `${b.t} — ${b.a}` : b.t;

        const wrap = document.createElement('div');
        wrap.className = 'mini-cover-wrap' + (b.wide === 1 ? ' has-wide-cov' : '');

        if (isDice) {
          const dBadge = document.createElement('span');
          dBadge.className = 'mini-seasonal-badge is-dice-pick';
          dBadge.textContent = '🎲 Πρόταση!';
          wrap.appendChild(dBadge);
        }

        const fbTheme = b.age !== 'all' ? b.age : b.c;
        if (b.img) {
          const im = document.createElement('img');
          im.className = 'mini-cover';
          im.loading = 'lazy';
          im.decoding = 'async';
          im.alt = '';
          const isFbImg = b.img.startsWith('fb:');
          const optImg = isFbImg ? '' : toMiniCoverUrl(b.img);
          if (b.wide === -1) {
            im.addEventListener('load', () => {
              const w = im.naturalWidth || 0, h = im.naturalHeight || 0;
              if (w > 0 && h > 0) {
                b.wide = ((w / h) > 0.78 || (w / h) < 0.54) ? 1 : 0;
                if (b.wide === 1) wrap.classList.add('has-wide-cov');
              }
            }, { once: true });
          }
          const replaceWithFb = () => {
            wrap.classList.remove('has-wide-cov');
            im.replaceWith(makeDlFallbackEl(b.t, fbTheme));
          };
          im.onerror = () => {
            if (!isFbImg && optImg !== b.img && im.src !== b.img) {
              im.src = b.img;
              return;
            }
            if (im.src.includes('cdn.jsdelivr.net/gh/')) {
              im.src = im.src.replace('cdn.jsdelivr.net/gh/', 'fastly.jsdelivr.net/gh/');
              return;
            }
            const mGh = im.src.match(/fastly\.jsdelivr\.net\/gh\/([^/]+\/[^@]+)@([^/]+)\/(.+)$/);
            if (mGh) {
              im.src = `https://raw.githubusercontent.com/${mGh[1]}/${mGh[2]}/${mGh[3]}`;
              return;
            }
            im.onerror = null;
            replaceWithFb();
          };
          wrap.appendChild(im);
          if (isFbImg) loadDlFbCover(im, b.img.slice(3), replaceWithFb);
          else im.src = optImg;
        } else {
          wrap.appendChild(makeDlFallbackEl(b.t, fbTheme));
        }

        const shelfEl = document.createElement('span');
        shelfEl.className = shelfCls;
        shelfEl.textContent = shelfTxt;
        wrap.appendChild(shelfEl);

        if (b.code) {
          const codeEl = document.createElement('span');
          const lvlCls = isDlAgeKey(b.age) ? ` lvl-${b.age}` : (DL_FALLBACK_ICONS[b.c] ? ` cat-${b.c}` : '');
          codeEl.className = 'mini-dl-code' + lvlCls;
          codeEl.textContent = b.code;
          wrap.appendChild(codeEl);
        }

        const ttlEl = document.createElement('h4');
        ttlEl.className = 'mini-book-title';
        ttlEl.textContent = b.t;

        a.append(wrap, ttlEl);
        return a;
      };

      const setLoader = (visible, netSpin = false) => {
        loader.classList.toggle('is-net-loading', Boolean(visible && netSpin));
        loader.style.display = visible ? 'flex' : 'none';
      };

      function appendBatchNow(count = BATCH_SIZE) {
        const end = Math.min(currentIndex + count, filteredBooks.length);
        const frag = document.createDocumentFragment();
        const makeCard = activeMode === 'dl' ? createDlCard : createEbookCard;
        for (let i = currentIndex; i < end; i++) frag.appendChild(makeCard(filteredBooks[i]));
        grid.appendChild(frag);
        currentIndex = end;
        isRendering = false;

        if (currentIndex >= filteredBooks.length) {
          setLoader(false, false);
        } else {
          setLoader(true, false);
          observer.unobserve(loader);
          observer.observe(loader);
        }
        scheduleArrowSync();
      }

      function loadBatch(syncNow = false, count = BATCH_SIZE) {
        if (isRendering || currentIndex >= filteredBooks.length) return;
        isRendering = true;
        if (syncNow || currentIndex === 0) {
          appendBatchNow(count);
        } else {
          setLoader(true, false);
          renderTimeout = setTimeout(() => appendBatchNow(BATCH_SIZE), 25);
        }
      }

      if (prevArrow && nextArrow) {
        prevArrow.addEventListener('click', () => {
          const step = Math.max(160, scrollArea.clientWidth + 12);
          scrollArea.scrollBy({ left: -step, behavior: 'smooth' });
        });
        nextArrow.addEventListener('click', () => {
          const step = Math.max(160, scrollArea.clientWidth + 12);
          if (scrollArea.scrollLeft + scrollArea.clientWidth * 2 >= scrollArea.scrollWidth - 20 && currentIndex < filteredBooks.length) {
            clearTimeout(renderTimeout);
            isRendering = false;
            loadBatch(true);
          }
          scrollArea.scrollBy({ left: step, behavior: 'smooth' });
        });
      }

      const matchesDlBook = (b, qTokens) => {
        if (dlOnlyAvail && !isDlFreeNow(b)) return false;
        if (dlAge && b.age !== dlAge && b.c !== dlAge) return false;
        if (dlCat !== 'all' && b.c !== dlCat) {
          if (!b._ac || !b._ac.includes(dlCat)) return false;
        }
        if (!qTokens.length) return true;
      if (!b._s) {
          const gk = isDlAgeKey(b.age) ? b.age : (isDlAgeKey(b.c) ? b.c : '');
          const acWords = b._ac ? b._ac.map(k => DL_CAT_SEARCH[k] || '').join(' ') : '';
          const base = `${cleanStem(b.t)} ${cleanStem(b.a)} ${buildCodeTokens(b.code)} ${cleanStem(b.kw)} ${DL_CAT_SEARCH[b.c] || ''} ${acWords} ${DL_GRADE_SEARCH[gk] || ''} ${DL_FMT_SEARCH[b.fmt] || ''}`.trim();
          const hyph = (base.match(/[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)+/gu) || []).map(w => w.replace(/-/g, '')).join(' ');
          b._s = hyph ? `${base} ${hyph}` : base;
        }
        for (let i = 0; i < qTokens.length; i++) {
          const tk = qTokens[i];
          if (b._s.includes(tk.t) || tk.alts.some(al => b._s.includes(al))) continue;
          const hp = b._p || (b._p = phonEl(b._s));
          if ((tk.p.length >= 3 && hp.includes(tk.p)) || tk.pAlts.some(pa => hp.includes(pa))) continue;
          return false;
        }
        return true;
      };

      const getEmptyMessage = (hasQuery) => {
        if (activeMode === 'ebooks') {
          if (!hasQuery && activeEbookCat === 'favs') {
            return '❤️ Δεν έχεις αποθηκεύσει αγαπημένα ακόμα! Άνοιξε ένα παραμύθι στη Βιβλιοθήκη και πάτα την καρδούλα.';
          }
          if (!hasQuery && activeEbookCat === 'read') {
            return '📖 Μόλις διαβάσεις ένα παραμύθι στη Βιβλιοθήκη, πάτα το ✓ για να εμφανίζεται εδώ!';
          }
          return '😕 Δεν βρέθηκε e-Book...';
        }
        if (dlOnlyAvail && !hasQuery && !dlAge && dlCat === 'all') {
          return '🟠 Κανένα διαθέσιμο αντίτυπο αυτή τη στιγμή.';
        }
        return '😕 Δεν βρέθηκε βιβλίο με αυτά τα φίλτρα...';
      };

      function applyMiniFilters(keepDicePick = false, keepScrollPos = false) {
        clearTimeout(renderTimeout);
        isRendering = false;
        if (!keepDicePick) dicePickedBook = null;
        const rawVal = searchInput ? searchInput.value.trim() : '';
        if (clearBtn && searchInput) clearBtn.hidden = searchInput.value.length === 0;

        if (activeMode === 'ebooks') {
          const allEb = _ebookList;
          if (!allEb) {
            grid.textContent = '';
            setLoader(true, true);
            return;
          }
          const normalizedQuery = cleanStem(rawVal);
          const qAlts = normalizedQuery ? toGreeklishAlts(normalizedQuery) : [];
          const qPhon = normalizedQuery.length >= 3 ? phonEl(normalizedQuery) : '';
          const qPhonAlts = qAlts.map(phonEl).filter(x => x.length >= 3);
          const isPersonalFav = activeEbookCat === 'favs';
          const isPersonalRead = activeEbookCat === 'read';
          const catKeywords = (!isPersonalFav && !isPersonalRead && activeEbookCat !== 'all')
            ? (getCategoryKeywords()[activeEbookCat] || [])
            : null;

       if (normalizedQuery === '' && activeEbookCat === 'all' && activeEbookGrade === 'all') {
            filteredBooks = allEb.slice();
          } else {
            filteredBooks = allEb.filter(b => {
              if (isPersonalFav && !isBookMarked(b, _favTokens)) return false;
              if (isPersonalRead && !isBookMarked(b, _readTokens)) return false;
              if (activeEbookGrade !== 'all' && (!b._grades || !b._grades.includes(activeEbookGrade))) return false;
              const norm = b._norm || (b._norm = cleanStem(b?.title));
              if (normalizedQuery !== '') {
                const directOk = norm.includes(normalizedQuery) || qAlts.some(al => norm.includes(al));
                if (!directOk) {
                  const hp = b._p || (b._p = phonEl(norm));
                  if (!(qPhon && hp.includes(qPhon)) && !qPhonAlts.some(pa => hp.includes(pa))) return false;
                }
              }
            if (!catKeywords) return true;
              const words = b._words || (b._words = norm.split(/[^\p{L}0-9]+/u).filter(Boolean));
              return catKeywords.some(kw => kw.includes(' ') ? norm.includes(kw) : words.some(word => kw.startsWith('=') ? word === kw.slice(1) : word.startsWith(kw)));
            });
          }
        } else {
          const allDl = _dlBooks;
          if (!allDl) {
            grid.textContent = '';
            setLoader(true, true);
            return;
          }
          const qClean = cleanStem(rawVal).replace(/[.,;!?«»"“”'’()[\]]+/g, ' ').trim();
          const qTokens = qClean
            ? qClean.split(/\s+/).filter(Boolean).map(t => {
                const compactCode = t.replace(/^([^\W\d_]+)-0*(\d+)$/u, '$1$2');
                const alts = Array.from(new Set([...toGreeklishAlts(t), ...(compactCode !== t ? [compactCode, ...toGreeklishAlts(compactCode)] : [])]));
                return { t, alts, p: phonEl(t), pAlts: alts.map(phonEl).filter(x => x.length >= 3) };
              })
            : [];
          if (!qTokens.length && !dlAge && dlCat === 'all' && !dlOnlyAvail) {
            filteredBooks = allDl.slice();
          } else {
            filteredBooks = allDl.filter(b => matchesDlBook(b, qTokens));
          }
        }

        if (dicePickedBook && filteredBooks.length > 0) {
          filteredBooks = [dicePickedBook, ...filteredBooks.filter(b => b !== dicePickedBook)];
        }

        const prevSl = keepScrollPos ? scrollArea.scrollLeft : 0;
        const targetCount = keepScrollPos ? Math.max(BATCH_SIZE, currentIndex) : BATCH_SIZE;

        updateCountBar();
        grid.textContent = '';
        currentIndex = 0;
        if (!keepScrollPos) scrollArea.scrollLeft = 0;

        if (filteredBooks.length === 0) {
          const emptyDiv = document.createElement('div');
          emptyDiv.className = 'mini-lib-empty';
          emptyDiv.textContent = getEmptyMessage(rawVal.length > 0);
          grid.appendChild(emptyDiv);
          setLoader(false, false);
          scheduleArrowSync();
        } else {
          loadBatch(true, targetCount);
          if (keepScrollPos && prevSl > 0) scrollArea.scrollLeft = prevSl;
        }
      }

      /* Εναλλαγή Καρτέλας (💻 e-Books <-> 🏫 Δανειστική) */
      let modeReqSeq = 0;
      const switchLibraryMode = (nextMode) => {
        if (nextMode === activeMode) return;
        if (navigator.vibrate && !isFineMouse) navigator.vibrate(10);
        clearTimeout(renderTimeout);
        clearTimeout(debounceTimer);
        isRendering = false;
        activeMode = nextMode;
        const mySeq = ++modeReqSeq;
        dicePickedBook = null;

        widget.classList.toggle('is-dl-mode', nextMode === 'dl');
        modeTabs?.querySelectorAll('.mini-mode-tab').forEach(btn => {
          const on = btn.dataset.lmode === nextMode;
          btn.classList.toggle('is-active', on);
          btn.setAttribute('aria-selected', String(on));
        });

        if (searchInput) searchInput.value = '';
        if (clearBtn) clearBtn.hidden = true;

        if (nextMode === 'dl') {
          if (favCatBtn) favCatBtn.hidden = true;
          if (readCatBtn) readCatBtn.hidden = true;
          if (availCatBtn) availCatBtn.hidden = false;
         if (catBar) {
            catBar.replaceChildren(...getDlCatBtns());
            catBar.scrollLeft = 0;
            scheduleCatEdge();
          }
          if (bottomLink) {
            bottomLink.href = buildDlUrl();
            bottomLink.textContent = 'Άνοιγμα Δανειστικής & Κράτηση 📚';
          }
          syncActiveCatUI();
          syncHeaderBadges();
          updateCountBar();

          if (_dlBooks) {
            applyMiniFilters(false);
            ensureDlLoaded(false).catch(() => {});
          } else {
            grid.textContent = '';
            currentIndex = 0;
            scrollArea.scrollLeft = 0;
            setLoader(true, true);
            scheduleArrowSync();
            ensureDlLoaded(false)
              .then(() => {
                if (mySeq !== modeReqSeq || activeMode !== 'dl') return;
                syncHeaderBadges();
                applyMiniFilters(false);
              })
              .catch(() => {
                if (mySeq !== modeReqSeq || activeMode !== 'dl') return;
                setLoader(false, false);
                const errDiv = document.createElement('div');
                errDiv.className = 'mini-lib-empty';
                errDiv.innerHTML = '⚠️ Προσωρινή αδυναμία σύνδεσης με τη Δανειστική.<br><button type="button" class="mini-dl-retry">Δοκιμή ξανά ↻</button>';
                errDiv.querySelector('.mini-dl-retry')?.addEventListener('click', () => {
                  errDiv.remove();
                  setLoader(true, true);
                  ensureDlLoaded(true).then(() => {
                    if (activeMode !== 'dl') return;
                    syncHeaderBadges();
                    applyMiniFilters(false);
                  }).catch(() => {
                    if (activeMode === 'dl') { setLoader(false, false); grid.appendChild(errDiv); }
                  });
                });
                grid.appendChild(errDiv);
              });
          }
        } else {
          if (availCatBtn) availCatBtn.hidden = true;
          if (favCatBtn) favCatBtn.hidden = false;
          if (readCatBtn) readCatBtn.hidden = false;
         if (catBar) {
            catBar.replaceChildren(...ebookCatBtns);
            catBar.scrollLeft = 0;
            scheduleCatEdge();
          }
          if (bottomLink) {
            bottomLink.href = EBOOK_MOTHER_PAGE;
            bottomLink.textContent = 'Όλα τα βιβλία';
          }
          syncActiveCatUI();
          syncHeaderBadges();
          applyMiniFilters(false);
          if (!_ebookList) loadEbooksOnce().catch(() => _ebookErrCbs.forEach(fn => fn()));
        }
      };

      modeTabs?.addEventListener('click', (e) => {
        const tab = e.target.closest('.mini-mode-tab');
        if (tab?.dataset.lmode) switchLibraryMode(tab.dataset.lmode);
      });
      if (isFineMouse && modeTabs) {
        modeTabs.querySelector('[data-lmode="dl"]')?.addEventListener('pointerdown', (e) => {
          if (e.pointerType === 'mouse' && !_dlBooks) ensureDlLoaded(false).catch(() => {});
        }, { once: true, passive: true });
      }

      /* Έξυπνο Ζάρι (🎲) και για τις 2 Βιβλιοθήκες */
      if (diceBtn) {
        let rollTimer = null;
        diceBtn.addEventListener('click', () => {
          const allSource = activeMode === 'dl' ? _dlBooks : _ebookList;
          if (!allSource || !allSource.length) return;
          if (navigator.vibrate && !isFineMouse) navigator.vibrate(12);
          diceBtn.classList.add('is-rolling');
          clearTimeout(rollTimer);
          rollTimer = setTimeout(() => diceBtn.classList.remove('is-rolling'), 380);
          clearTimeout(renderTimeout);
          clearTimeout(debounceTimer);

         if (activeMode === 'ebooks') {
            if (filteredBooks.length < 2 && (activeEbookCat !== 'all' || activeEbookGrade !== 'all' || (searchInput && searchInput.value.trim()))) {
              activeEbookCat = 'all';
              activeEbookGrade = 'all';
              if (searchInput) searchInput.value = '';
              if (clearBtn) clearBtn.hidden = true;
              syncActiveCatUI();
              filteredBooks = allSource.slice();
            }
            const pool = filteredBooks.length > 0 ? filteredBooks : allSource;
            const unread = pool.filter(b => !isBookMarked(b, _readTokens));
            let cands = unread.length > 0 ? unread : pool;
            if (cands.length > 1 && lastDiceEbook) {
              const withoutLast = cands.filter(b => b !== lastDiceEbook);
              if (withoutLast.length > 0) cands = withoutLast;
            }
            const pick = cands[Math.floor(Math.random() * cands.length)];
            if (!pick) return;
            lastDiceEbook = pick;
            dicePickedBook = pick;
            filteredBooks = [pick, ...pool.filter(b => b !== pick)];
          } else {
            if (filteredBooks.length < 2 && (dlAge || dlCat !== 'all' || dlOnlyAvail || (searchInput && searchInput.value.trim()))) {
              dlAge = '';
              dlCat = 'all';
              dlOnlyAvail = false;
              if (searchInput) searchInput.value = '';
              if (clearBtn) clearBtn.hidden = true;
              syncActiveCatUI();
              filteredBooks = allSource.slice();
            }
            const pool = filteredBooks.length > 0 ? filteredBooks : allSource;
            const freeInPool = pool.filter(isDlFreeNow);
            const freeAll = allSource.filter(isDlFreeNow);
            let cands = freeInPool.length > 0 ? freeInPool : (freeAll.length > 0 ? freeAll : pool);
            if (cands.length > 1 && lastDiceDl) {
              const withoutLast = cands.filter(b => b !== lastDiceDl);
              if (withoutLast.length > 0) cands = withoutLast;
            }
            const pick = cands[Math.floor(Math.random() * cands.length)];
            if (!pick) return;
            lastDiceDl = pick;
            dicePickedBook = pick;
            filteredBooks = [pick, ...pool.filter(b => b !== pick)];
          }

          updateCountBar();
          grid.textContent = '';
          currentIndex = 0;
          isRendering = false;
          loadBatch(true);
          scrollArea.scrollTo({ left: 0, behavior: 'smooth' });
        });
      }

   /* Συγχρονισμοί Δεδομένων */
      _ebookCbs.add(() => {
        if (activeMode === 'ebooks') {
          syncHeaderBadges();
          applyMiniFilters(false);
        }
      });
      _ebookErrCbs.add(() => {
        if (activeMode !== 'ebooks' || _ebookList) return;
        setLoader(false, false);
        grid.innerHTML = '<div class="mini-lib-empty">⚠️ Σφάλμα δικτύου.<br><button type="button" class="mini-dl-retry">Δοκιμή ξανά ↻</button></div>';
        grid.querySelector('.mini-dl-retry')?.addEventListener('click', () => {
          grid.textContent = '';
          setLoader(true, true);
          loadEbooksOnce().catch(() => _ebookErrCbs.forEach(fn => fn()));
        }, { once: true });
      });
      _miniSyncCbs.add(() => {
        if (activeMode === 'ebooks') {
          syncHeaderBadges();
          applyMiniFilters(Boolean(dicePickedBook), true);
        }
      });
      _dlSyncCbs.add(() => {
        if (activeMode === 'dl') {
          syncHeaderBadges();
          applyMiniFilters(Boolean(dicePickedBook), true);
        }
      });

    if (searchInput) {
        searchInput.addEventListener('input', () => {
          if (clearBtn) clearBtn.hidden = searchInput.value.length === 0;
          clearTimeout(renderTimeout);
          isRendering = true;
          clearTimeout(debounceTimer);
          debounceTimer = setTimeout(() => applyMiniFilters(false), 160);
        }, { passive: true });

        searchInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            clearTimeout(debounceTimer);
            applyMiniFilters(false);
            if (!isFineMouse) searchInput.blur();
          } else if (e.key === 'Escape' && searchInput.value) {
            clearTimeout(debounceTimer);
            searchInput.value = '';
            if (clearBtn) clearBtn.hidden = true;
            applyMiniFilters(false);
          }
        });

        clearBtn?.addEventListener('mousedown', (e) => e.preventDefault());
        clearBtn?.addEventListener('click', () => {
          clearTimeout(renderTimeout);
          clearTimeout(debounceTimer);
          searchInput.value = '';
          clearBtn.hidden = true;
          applyMiniFilters(false);
          if (isFineMouse) searchInput.focus({ preventScroll: true });
        });
      }

      if (headActions) {
        headActions.addEventListener('click', (e) => {
          const btn = e.target.closest('.mini-head-pill');
          if (!btn) return;
          if (navigator.vibrate && !isFineMouse) navigator.vibrate(10);
          clearTimeout(renderTimeout);
          clearTimeout(debounceTimer);
          isRendering = true;
          if (activeMode === 'dl' && btn.dataset.cat === 'avail') {
            dlOnlyAvail = !dlOnlyAvail;
          } else if (activeMode === 'ebooks') {
            const sc = btn.dataset.cat;
            activeEbookCat = activeEbookCat === sc ? 'all' : sc;
          }
          syncActiveCatUI();
          applyMiniFilters(false);
        });
      }

     const bindPillStripInteraction = (barEl, btnSelector, onSelectBtn) => {
        if (!barEl) return;
        let dragged = false;
        if (isFineMouse) {
          barEl.addEventListener('wheel', (e) => {
            if (barEl.scrollWidth <= barEl.clientWidth + 2) return;
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
              e.preventDefault();
              barEl.scrollLeft += e.deltaY;
            }
          }, { passive: false });

          let startX = 0, startSl = 0;
          const onMove = (e) => {
            const dx = e.clientX - startX;
            if (!dragged && Math.abs(dx) > 5) {
              dragged = true;
              barEl.classList.add('is-dragging');
            }
            if (dragged) barEl.scrollLeft = startSl - dx;
          };
          const onUp = () => {
            window.removeEventListener('mousemove', onMove);
            window.removeEventListener('mouseup', onUp);
            barEl.classList.remove('is-dragging');
            if (dragged) setTimeout(() => { dragged = false; }, 0);
          };
          barEl.addEventListener('mousedown', (e) => {
            if (e.button !== 0 || barEl.scrollWidth <= barEl.clientWidth + 2) return;
            dragged = false;
            startX = e.clientX;
            startSl = barEl.scrollLeft;
            window.addEventListener('mousemove', onMove);
            window.addEventListener('mouseup', onUp);
          });
        }

        barEl.addEventListener('click', (e) => {
          if (dragged) { dragged = false; return; }
          const btn = e.target.closest(btnSelector);
          if (!btn) return;
          if (navigator.vibrate && !isFineMouse) navigator.vibrate(8);

          clearTimeout(renderTimeout);
          clearTimeout(debounceTimer);
          isRendering = true;

          onSelectBtn(btn);
          syncActiveCatUI();

          if (barEl.scrollWidth > barEl.clientWidth) {
            const targetScroll = btn.offsetLeft - (barEl.clientWidth / 2) + (btn.offsetWidth / 2);
            const noAnim = document.documentElement.classList.contains('a11y-no-animations');
            barEl.scrollTo({ left: Math.max(0, targetScroll), behavior: noAnim ? 'auto' : 'smooth' });
          }

          applyMiniFilters(false);
        });
      };

      bindPillStripInteraction(gradeBar, '.mini-grade-btn', (btn) => {
        const sg = btn.dataset.grade || 'all';
        if (activeMode === 'ebooks') {
          activeEbookGrade = (activeEbookGrade === sg && sg !== 'all') ? 'all' : sg;
        } else {
          dlAge = (sg === 'all' || dlAge === sg) ? '' : sg;
        }
      });

      bindPillStripInteraction(catBar, '.mini-cat-btn', (btn) => {
        const sc = btn.dataset.cat || 'all';
        if (activeMode === 'ebooks') {
          activeEbookCat = (activeEbookCat === sc && sc !== 'all') ? 'all' : sc;
        } else {
          dlCat = (sc === 'all' || dlCat === sc) ? 'all' : sc;
        }
      });

      const observer = new IntersectionObserver(entries => {
        if (entries[0]?.isIntersecting && !isRendering) loadBatch(false);
      }, {
        root: scrollArea,
        rootMargin: "0px 180px 0px 0px"
      });

      observer.observe(loader);
      scheduleGradeEdge();
      scheduleCatEdge();
      syncHeaderBadges();
      updateCountBar();
      if (_ebookList) applyMiniFilters(false);
      else setLoader(true, true);
    }
  };

  scheduleBelowFold(initPieriaWidget);
})();


;(() => {
    "use strict";
    // vivliothk (0 KB εξωτερικό API, Κάτω Λωρίδα Καναλιού, Cinema Lightbox & Αυτόματη Παύση)
    const initSchoolVideoWidgets = () => {
        const platforms = [
            { boxId: "video-widget-box", ytId: "yt-player", isDesktop: true },
            { boxId: "video-widget-box-mobile", ytId: "yt-player-mobile", isDesktop: false }
        ];

      const bindVideoBox = (p, box) => {
            const ytEl = document.getElementById(p.ytId);
            if (!ytEl || ytEl.dataset.liteBound === "1") return;
            ytEl.dataset.liteBound = "1";

            const vid = ytEl.dataset.ytid || "aiD4_p6UzOo";
            const zoomFix = box.querySelector(".video-zoom-fix");
            const subBtn = box.querySelector(".video-sub-action");
            let activeIframe = null;

            const pauseActiveIframe = () => {
                if (!activeIframe?.contentWindow) return;
                try {
                    activeIframe.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', "*");
                } catch (e) {}
            };

            if (subBtn && !box.querySelector(".video-channel-bar")) {
                const bar = document.createElement("div");
                bar.className = "video-channel-bar";
                const lbl = document.createElement("span");
                lbl.className = "vcb-label";
                lbl.textContent = "📺 YouTube Σχολείου";
                subBtn.textContent = "Εγγραφή 🔔";
                subBtn.rel = "noopener noreferrer";
                subBtn.parentNode.insertBefore(bar, subBtn);
                bar.append(lbl, subBtn);
            }

          let cinBtn = zoomFix ? zoomFix.querySelector(".video-cinema-btn") : null;
            if (p.isDesktop && zoomFix && !cinBtn) {
                cinBtn = document.createElement("button");
                cinBtn.type = "button";
                cinBtn.className = "video-cinema-btn";
                cinBtn.title = "Άνοιγμα σε μεγάλη οθόνη";
                cinBtn.innerHTML = "<span>⛶</span><span>Μεγέθυνση</span>";
               cinBtn.addEventListener("click", (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    pauseActiveIframe();
                    window.LightboxManager?.open([`https://img.youtube.com/vi/${vid}/hqdefault.jpg`], 0);
                    const lbBox = document.getElementById("custom-lightbox");
                    const lbVid = document.getElementById("lightbox-video");
                    const lbImg = document.getElementById("lightbox-img");
                    const lbDl = document.getElementById("lightbox-download");
                    const embedUrl = `https://www.youtube.com/embed/${vid}?autoplay=1&playsinline=1&rel=0&modestbranding=1`;
                    if (lbBox && lbVid) {
                        if (!lbBox.classList.contains("active")) {
                            lbBox.classList.add("active");
                            document.body.classList.add("lb-active");
                        }
                        if (lbImg) {
                            window._resetLbZoom?.(lbImg);
                            lbImg.style.display = "none";
                            lbImg.removeAttribute("src");
                        }
                        if (lbDl) lbDl.style.display = "none";
                        if (lbVid.getAttribute("src") !== embedUrl) lbVid.src = embedUrl;
                        lbVid.style.display = "block";
                        lbBox._vidLbObs?.disconnect();
                        const obs = new MutationObserver(() => {
                            if (lbBox.classList.contains("active")) return;
                            obs.disconnect();
                            lbBox._vidLbObs = null;
                            lbVid.removeAttribute("src");
                            lbVid.style.display = "none";
                            if (lbImg) lbImg.style.display = "";
                            if (lbDl) lbDl.style.display = "";
                        });
                        lbBox._vidLbObs = obs;
                        obs.observe(lbBox, { attributes: true, attributeFilter: ["class"] });
                    }
                });
                zoomFix.appendChild(cinBtn);
            }

            const thumbImg = ytEl.querySelector("img");
            if (thumbImg) {
                const fallbackJpg = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
                const switchToHq = () => {
                    thumbImg.classList.add("is-hq-fallback");
                    if (thumbImg.src !== fallbackJpg) thumbImg.src = fallbackJpg;
                };
                if (thumbImg.complete && thumbImg.naturalWidth > 0 && thumbImg.naturalWidth <= 120) {
                    switchToHq();
                } else {
                    thumbImg.addEventListener("load", () => {
                        if (thumbImg.naturalWidth > 0 && thumbImg.naturalWidth <= 120) switchToHq();
                    });
                    thumbImg.addEventListener("error", switchToHq, { once: true });
                }
            }

            const activateVideo = () => {
                if (cinBtn) cinBtn.style.display = "none";
                const ifr = document.createElement("iframe");
                ifr.id = p.ytId;
                ifr.src = `https://www.youtube.com/embed/${vid}?autoplay=1&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&enablejsapi=1`;
                ifr.title = ytEl.getAttribute("aria-label") || "Το σχολείο από ψηλά";
                ifr.setAttribute("frameborder", "0");
                ifr.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share");
                ifr.setAttribute("allowfullscreen", "");
                ifr.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0;";
                ytEl.replaceWith(ifr);
                activeIframe = ifr;

                if ("IntersectionObserver" in window) {
                    new IntersectionObserver((entries) => {
                        if (!entries[0]?.isIntersecting) pauseActiveIframe();
                    }, { threshold: 0.15 }).observe(box);
                }
                document.addEventListener("visibilitychange", () => {
                    if (document.hidden) pauseActiveIframe();
                });
            };

       ytEl.addEventListener("click", activateVideo, { once: true });
            ytEl.addEventListener("keydown", (e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    activateVideo();
                }
            });
        };

        platforms.forEach((p) => {
            const box = document.getElementById(p.boxId);
            if (box) observeNearStable(box, () => bindVideoBox(p, box), "350px");
        });
    };

    scheduleBelowFold(initSchoolVideoWidgets);
})();


;(() => {
    "use strict";
    // xronokapsoyla («Σαν αυτόν τον μήνα παλιά», 0ms Cache Re-Roll & 0% Idle GPU)
    const CONFIG = Object.freeze({
        labels: ["Δράσεις 14-25"],
        fallbackImg: "https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=420&q=78"
    });

    const DOM = {};
    const MONTHS_GR = ["Ιαν", "Φεβ", "Μάρ", "Απρ", "Μάι", "Ιούν", "Ιούλ", "Αύγ", "Σεπ", "Οκτ", "Νοέ", "Δεκ"];
    const STC_CARD_KEY = "dimper_stc_card_v3";
    const STC_POOL_KEY = "dimper_stc_pool_v1";
    try {
        sessionStorage.removeItem("dimper_stc_card_v1");
        sessionStorage.removeItem("dimper_stc_card_v2");
    } catch (e) {}

    const Utils = {
        cleanText: (htmlStr) => {
            if (!htmlStr) return "";
            if (!htmlStr.includes("<") && !htmlStr.includes("&")) return htmlStr.replace(/\s+/g, " ").trim();
            const spacedStr = htmlStr.replace(/<\/?(p|div|br|h[1-6]|li|blockquote|table|tr|th|td|ul|ol)[^>]*>/gi, " ");
            const doc = new DOMParser().parseFromString(spacedStr, "text/html");
            doc.querySelectorAll("script, style").forEach(el => el.remove());
            return (doc.body.textContent || doc.body.innerText || "").replace(/\s+/g, " ").trim();
        },
       toStcImg: (rawUrl) => {
            if (!rawUrl) return CONFIG.fallbackImg;
            let u = String(rawUrl).replace(/^http:\/\//i, "https://");
            if (u.includes("youtube.com") || u.includes("ytimg.com")) {
                return u.replace("/default.jpg", "/hqdefault.jpg");
            }
            if (/(?:blogger\.googleusercontent\.com|bp\.blogspot\.com)/i.test(u)) {
                const sz = _isLowMemMedia ? "s360-rw" : "s420-rw";
                u = u
                    .replace(/\/(s\d+|w\d+-h\d+)[^\/]*\//, `/${sz}/`)
                    .replace(/=(?:[swh]\d+[^/?#]*|d)$/i, `=${sz}`)
                    .replace(/(\/img\/a\/[A-Za-z0-9_-]+)$/i, `$1=${sz}`);
            }
            return u;
        },
        trimDesc: (raw) => {
            const clean = String(raw || "").trim();
            if (clean.length <= 80) return clean;
            const lastSpace = clean.lastIndexOf(" ", 80);
            return clean.substring(0, lastSpace > 0 ? lastSpace : 80) + "...";
        }
    };

   const parseIsoMeta = (it) => {
        if (typeof it._y === "number") return it;
        const raw = String(it.d || "");
        it._y = parseInt(raw.slice(0, 4), 10) || 2020;
        it._m = Math.max(0, Math.min(11, (parseInt(raw.slice(5, 7), 10) || 1) - 1));
        const day = parseInt(raw.slice(8, 10), 10) || 15;
        it._ts = Date.UTC(it._y, it._m, day, 12, 0, 0);
        return it;
    };

    const MobileDataEngine = {
        isFetching: false,
        validLabels: null,
        memPool: null,
        lastUrl: "",

        presentPoolPick: (pool, preferSameMonth) => {
            pool.forEach(parseIsoMeta);
            const now = new Date();
            const nowMs = now.getTime();
            const curMonth = now.getMonth();
            const older = pool.filter(it => (nowMs - it._ts) / 86400000 > 300);

            let candidates = (older.length > 0 && Math.random() > 0.12) ? older : pool;
            if (preferSameMonth && older.length > 0) {
                const sameMonth = older.filter(it => it._m === curMonth);
                if (sameMonth.length > 0) candidates = sameMonth;
            }

            let pick = candidates[Math.floor(Math.random() * candidates.length)];
            if (candidates.length > 1 && pick.u === MobileDataEngine.lastUrl) {
                pick = candidates[(candidates.indexOf(pick) + 1) % candidates.length];
            }
            MobileDataEngine.lastUrl = pick.u;

            const dateStr = `${MONTHS_GR[pick._m]} ${pick._y}`;
            const diffDays = (nowMs - pick._ts) / 86400000;
            const yearsAgo = diffDays > 300
                ? Math.max(1, Math.round(diffDays / 365.25))
                : Math.max(0, Math.floor(diffDays / 365.25));
            const isSameMonth = (pick._m === curMonth && yearsAgo >= 1);

            const badgeText = isSameMonth
                ? "✨ Σαν αυτόν τον μήνα"
                : (yearsAgo === 0 ? "Πρόσφατο" : (yearsAgo === 1 ? "Πέρυσι" : `${yearsAgo} Χρόνια Πριν`));

            MobileUIEngine.updateCard(
                Utils.toStcImg(pick.i),
                pick.t || "Χωρίς Τίτλο",
                Utils.trimDesc(pick.s),
                badgeText,
                dateStr,
                pick.u || "#",
                false,
                isSameMonth
            );
        },

     fetchPosts: async (forceReRoll = false) => {
            if (MobileDataEngine.isFetching) return;
            MobileDataEngine.isFetching = true;

            try {
                if (!forceReRoll) {
                    try {
                        const rawCard = sessionStorage.getItem(STC_CARD_KEY);
                        if (rawCard) {
                            const c = JSON.parse(rawCard);
                            if (c && (Date.now() - c.ts < 300000) && c.link && c.link !== "#") {
                                MobileDataEngine.lastUrl = c.link;
                                MobileUIEngine.updateCard(c.img, c.title, c.desc, c.badge, c.date, c.link, true, Boolean(c.sameM));
                                return;
                            }
                        }
                    } catch (e) {}
                }

                if (!MobileDataEngine.memPool) {
                    const pool = await SharedBlogData.getActionsPool();
                    if (!pool || !pool.length) throw new Error("Δεν βρέθηκαν αναρτήσεις.");
                    MobileDataEngine.memPool = pool;
                }

                MobileDataEngine.presentPoolPick(MobileDataEngine.memPool, !forceReRoll);
         } catch (err) {
                if (err?.name === "AbortError" || window._isNavLeaving?.()) return;
                console.warn("Χρονοκάψουλα:", err.message);
                MobileUIEngine.updateCard(
                    CONFIG.fallbackImg,
                    "Σφάλμα Φόρτωσης",
                    "Δεν μπορέσαμε να ανακτήσουμε τη μνήμη.",
                    "Σφάλμα",
                    "--",
                    "#"
                );
            } finally {
                MobileDataEngine.isFetching = false;
            }
        }
    };

 const onStcImgError = function() {
        if (/-rw(\/|$|\?)/i.test(this.src)) {
            this.src = this.src.replace(/-rw(\/|$|\?)/i, "$1");
            return;
        }
        this.src = CONFIG.fallbackImg;
    };

   const MobileUIEngine = {
        updateCard: (img, title, desc, badge, date, link, skipSave = false, sameM = false) => {
            DOM.imgs.forEach(el => {
                if (!el.dataset.stcBound) {
                    el.dataset.stcBound = "1";
                    el.decoding = "async";
                    if (!el.hasAttribute("loading")) el.setAttribute("loading", "lazy");
                    el.addEventListener("error", onStcImgError);
                }
                el.src = img;
            });
            DOM.titles.forEach(el => { el.textContent = title; });
            DOM.descs.forEach(el => { el.textContent = desc || "Διαβάστε περισσότερα..."; });
            DOM.badges.forEach(el => {
                el.textContent = badge;
                el.classList.toggle("is-same-month", Boolean(sameM));
            });
            DOM.dates.forEach(el => { el.textContent = date; });
            DOM.btnLinks.forEach(el => { el.href = link; });
            if (!skipSave && link && link !== "#") {
                try {
                    sessionStorage.setItem(STC_CARD_KEY, JSON.stringify({ ts: Date.now(), img, title, desc, badge, date, link, sameM }));
                } catch (e) {}
            }
        },

        decorateFrames: (engineRef) => {
            DOM.widgets.forEach(widget => {
                const photoWrap = widget.querySelector(".stc-photo-wrapper");
                if (!photoWrap || photoWrap.querySelector(".stc-reroll-btn")) return;

                const hint = document.createElement("span");
                hint.className = "stc-touch-hint";
                hint.setAttribute("aria-hidden", "true");
                hint.textContent = "👆 Άγγιξε τη φωτογραφία";

                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "stc-reroll-btn";
                btn.title = "Άλλη ανάμνηση";
                btn.setAttribute("aria-label", "Άλλη ανάμνηση");
                btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"></path><polyline points="21 3 21 9 15 9"></polyline></svg>';

                btn.addEventListener("click", (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (navigator.vibrate && window.matchMedia?.("(pointer: coarse)").matches) navigator.vibrate(12);
                    engineRef.triggerReRoll();
                });

                photoWrap.append(hint, btn);
            });
        }
    };

    const SwipeEngine = {
        startX: 0,
        startY: 0,
        isDragging: false,
        isZooming: false,

        init: () => {
            DOM.widgets.forEach(widget => {
                widget.style.touchAction = "pan-y pinch-zoom";

                widget.addEventListener("touchstart", (e) => {
                    if (e.touches.length > 1) {
                        SwipeEngine.isZooming = true;
                        return;
                    }
                    SwipeEngine.isZooming = false;
                    SwipeEngine.startX = e.changedTouches[0].screenX;
                    SwipeEngine.startY = e.changedTouches[0].screenY;
                }, { passive: true });

                widget.addEventListener("touchend", (e) => {
                    if (e.changedTouches.length > 1 || e.touches.length > 0 || SwipeEngine.isZooming) return;
                    const deltaX = Math.abs(SwipeEngine.startX - e.changedTouches[0].screenX);
                    const deltaY = Math.abs(SwipeEngine.startY - e.changedTouches[0].screenY);
                    if (deltaX > 50 && deltaX > deltaY * 2) SwipeEngine.triggerReRoll();
                }, { passive: true });

              widget.style.userSelect = "none";
                widget.ondragstart = () => false;

            if (window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) {
                    widget.style.cursor = "grab";
                    const onMouseUpOnce = (ev) => {
                        if (!SwipeEngine.isDragging) return;
                        SwipeEngine.isDragging = false;
                        widget.style.cursor = "grab";
                        const deltaX = Math.abs(SwipeEngine.startX - ev.pageX);
                        const deltaY = Math.abs(SwipeEngine.startY - ev.pageY);
                        const hasSelectedText = window.getSelection?.().toString().trim().length > 0;
                        if (deltaX > 80 && deltaX > deltaY && !hasSelectedText) SwipeEngine.triggerReRoll();
                    };
                    widget.addEventListener("mousedown", (e) => {
                        if (e.target.closest("a, button") || e.button !== 0) return;
                        SwipeEngine.isDragging = true;
                        SwipeEngine.startX = e.pageX;
                        SwipeEngine.startY = e.pageY;
                        widget.style.cursor = "grabbing";
                        window.addEventListener("mouseup", onMouseUpOnce, { once: true });
                    });
                }
            });
        },
        triggerReRoll: () => {
            if (MobileDataEngine.isFetching) return;
            SwipeEngine.lastSwipeTs = Date.now();
            SwipeEngine.clearRevealed?.();
            document.querySelectorAll(".stc-reroll-btn").forEach(b => b.classList.add("is-spinning"));

            MobileDataEngine.fetchPosts(true).finally(() => {
                setTimeout(() => {
                    document.querySelectorAll(".stc-reroll-btn").forEach(b => b.classList.remove("is-spinning"));
                }, 380);
            });
        }
    };

    const MobileApp = {
        init: () => {
            DOM.widgets = document.querySelectorAll("#stc-widget, #stc-widget-mobile");
            if (DOM.widgets.length === 0) return;

            DOM.imgs = document.querySelectorAll("#stc-image, #stc-image-mobile");
            DOM.titles = document.querySelectorAll("#stc-title, #stc-title-mobile");
            DOM.descs = document.querySelectorAll("#stc-desc, #stc-desc-mobile");
            DOM.badges = document.querySelectorAll("#stc-badge, #stc-badge-mobile");
            DOM.dates = document.querySelectorAll("#stc-date, #stc-date-mobile");
            DOM.btnLinks = document.querySelectorAll("#stc-btn-link, #stc-btn-link-mobile");

            DOM.btnLinks.forEach(a => {
                a.addEventListener("click", (e) => {
                    const h = a.getAttribute("href");
                    if (!h || h === "#") e.preventDefault();
                });
            });

            MobileUIEngine.decorateFrames(SwipeEngine);
            SwipeEngine.init();

         const coarseMq = window.matchMedia?.("(hover: none), (pointer: coarse)");
            let revealedCard = null;
            let outsideBound = false;
            const onOutsideTap = (e) => {
                if (revealedCard && !revealedCard.contains(e.target)) {
                    SwipeEngine.clearRevealed();
                }
            };
            SwipeEngine.clearRevealed = () => {
                if (revealedCard) {
                    revealedCard.classList.remove("is-revealed");
                    revealedCard = null;
                }
                if (outsideBound) {
                    outsideBound = false;
                    document.removeEventListener("click", onOutsideTap);
                }
            };

            DOM.widgets.forEach(w => {
                w.addEventListener("click", (e) => {
                    if (!coarseMq?.matches) return;
                    if (e.target.closest(".stc-reroll-btn")) return;
                    if (Date.now() - (SwipeEngine.lastSwipeTs || 0) < 450) return;
                    const card = e.target.closest(".stc-polaroid");
                    if (!card) return;
                    const btnLink = e.target.closest(".stc-btn");
                    if (btnLink) {
                        const h = btnLink.getAttribute("href");
                        if (!h || h === "#") e.preventDefault();
                        return;
                    }
                    e.preventDefault();
                    const nextState = !card.classList.contains("is-revealed");
                    SwipeEngine.clearRevealed();
                    if (nextState) {
                        card.classList.add("is-revealed");
                        revealedCard = card;
                        if (!outsideBound) {
                            outsideBound = true;
                            document.addEventListener("click", onOutsideTap, { passive: true });
                        }
                    }
                });
            });

            MobileDataEngine.fetchPosts(false);
        }
    };

    scheduleBelowFold(() => {
        const targets = document.querySelectorAll("#stc-widget, #stc-widget-mobile");
        if (targets.length) observeNearStable(Array.from(targets), MobileApp.init, "350px");
    });
})();

;(() => {
  "use strict";

  //sansimeraol

 const CONFIG = Object.freeze({
    jsonUrl: "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/historyFactsMobile6.json",
    defaultFact: "Κάθε μέρα είναι μια ευκαιρία να μελετήσουμε το παρελθόν και να χτίσουμε ένα καλύτερο μέλλον.",
    storagePrefix: "daily_mission_", // Κοινό πρόθεμα για να μοιράζονται την ίδια αποστολή
    animDelay: 50,
    initDelay: 200
  });

  // Κενή μεταβλητή που θα γεμίσει δυναμικά από το API
  let DATA = null;

  // ==========================================
  // 2. UTILS & HELPERS
  // ==========================================
  const Utils = {
    // Κομψή αναζήτηση της κατάλληλης αποστολής με ασφάλεια (Fail-safe)
    generateMission: (factText) => {
      const text = factText.toLowerCase();
      let category = 'default';

      // Σαρώνει τις κατηγορίες μόνο αν τα δεδομένα έχουν φορτώσει σωστά
    if (DATA && DATA.keywordsMap) {
       for (const [key, keywords] of Object.entries(DATA.keywordsMap)) {
          // ΔΙΟΡΘΩΣΗ: Ασφαλής μετατροπή του kw σε String πριν εφαρμοστεί το toLowerCase(),
          // αποτρέποντας κρασαρίσματα αν το JSON περιέχει αριθμούς/χρονολογίες.
          if (keywords.some(kw => text.includes(String(kw).toLowerCase()))) {
            category = key;
            break;
          }
        }
      }

      const missionsList = (DATA && DATA.missions && DATA.missions[category] && DATA.missions[category].length > 0)
                           ? DATA.missions[category]
                           : (DATA && DATA.missions && DATA.missions['default'] && DATA.missions['default'].length > 0)
                              ? DATA.missions['default']
                              : ["Μοιράσου τη γνώση! Πες το σημερινό ιστορικό γεγονός σε έναν φίλο."]; // Τελικό Fallback

      return missionsList[Math.floor(Math.random() * missionsList.length)];
    },

    getDateKey: () => {
      const today = new Date();
      return `${today.getMonth()}-${today.getDate()}`;
    },

   // Καθαρίζει τον browser του κινητού από παλιές αποστολές για εξοικονόμηση χώρου
    cleanOldStorage: (currentKey) => {
      try { // ΚΡΙΣΙΜΟ: Προστασία από Fatal Error (SecurityError) αν ο χρήστης μπλοκάρει τα cookies/storage
        Object.keys(localStorage).forEach(key => {
          if (key.startsWith(CONFIG.storagePrefix) && key !== currentKey) {
            localStorage.removeItem(key);
          }
        });
      } catch (e) {
        console.warn("Το localStorage δεν είναι προσβάσιμο για εκκαθάριση.");
      }
    }
  };

  // ==========================================
  // 3. WIDGET MANAGER
  // ==========================================
const WidgetManager = {
  init: async () => {
      const dateKey = Utils.getDateKey();
      const storageKey = `${CONFIG.storagePrefix}${dateKey}`;
      const HIST_DAY_KEY = "dimper_sansimera_day_v2";
      Utils.cleanOldStorage(storageKey);

      let currentFact = null;
      let savedMission = null;
      try { savedMission = localStorage.getItem(storageKey); } catch (e) {}

    try {
        const raw = localStorage.getItem(HIST_DAY_KEY) || sessionStorage.getItem(HIST_DAY_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && parsed.dk === dateKey && parsed.fact) {
            currentFact = parsed.fact;
            if (!savedMission && parsed.mission) savedMission = parsed.mission;
          }
        }
      } catch (e) {}

      if (!currentFact || !savedMission) {
        try {
          const response = await fetch(CONFIG.jsonUrl);
          if (!response.ok) throw new Error("Σφάλμα κατά τη λήψη των δεδομένων.");
          DATA = await response.json();
        } catch (error) {
          console.error("Το API απέτυχε. Φόρτωση Fallback:", error);
          DATA = { historyFactsMobile: {}, missions: {}, keywordsMap: {} };
        }

        currentFact = (DATA && DATA.historyFactsMobile && DATA.historyFactsMobile[dateKey])
          ? DATA.historyFactsMobile[dateKey]
          : CONFIG.defaultFact;

        if (!savedMission) {
          savedMission = Utils.generateMission(currentFact);
          try { localStorage.setItem(storageKey, savedMission); } catch (e) {}
        }

     DATA = null;
        const histPayload = JSON.stringify({ dk: dateKey, fact: currentFact, mission: savedMission });
        try {
          sessionStorage.removeItem("dimper_sansimera_v1");
          sessionStorage.removeItem(HIST_DAY_KEY);
          localStorage.setItem(HIST_DAY_KEY, histPayload);
        } catch (e) {
          try { sessionStorage.setItem(HIST_DAY_KEY, histPayload); } catch (e2) {}
        }
      }

    const decEl = document.createElement("textarea");
      const toPlainText = (raw) => {
        const noTags = String(raw || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, " ");
        if (!noTags.includes("&")) return noTags.replace(/[ \t]+/g, " ").trim();
        decEl.innerHTML = noTags;
        return decEl.value.replace(/[ \t]+/g, " ").trim();
      };

      let cleanBody = toPlainText(currentFact);
      let dateBadgeTxt = "";
      const dateMatch = cleanBody.match(/^(\d{1,2}(?:η)?\s+[Α-Ωα-ωάέήίόύώϊϋΐΰ]+)\s*[:\-–—]\s*([\s\S]+)$/);
      if (dateMatch) {
        dateBadgeTxt = dateMatch[1].trim();
        cleanBody = dateMatch[2].trim();
      } else {
        dateBadgeTxt = new Date().toLocaleDateString("el-GR", { day: "numeric", month: "long" });
      }

    const rawSegments = cleanBody
        .replace(/([.!;])\s+((?:Επίσης|Ακόμη|Ακόμα|Παράλληλα|Επιπλέον|Την ίδια (?:η)?μέρα)(?=$|[\s,.:;·])|(?:Το|Τον|Στις|Στα)\s+\d{3,4}\b)/gi, "$1\n$2")
        .split(/\n+/);

      const capFirst = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : "";
      const parsedEvents = rawSegments.map((seg) => {
        let txt = seg.replace(/^(?:Επίσης|Ακόμη|Ακόμα|Παράλληλα|Επιπλέον|Την ίδια (?:η)?μέρα)(?=$|[\s,.:;·-])\s*[,:-]?\s*/i, "").trim();
        let yr = "";
        const leadYr = txt.match(/^(?:Σαν σήμερα\s+)?(?:το|τον|στα|στις)?\s*(\d{1,4}(?:\s*π\.Χ\.)?)\s*[,:-]?\s+([\s\S]+)$/i);
        if (leadYr && !/^(?:και|ή|να|που|όπου)(?=$|[\s,.:;·])/i.test(leadYr[2])) {
          yr = leadYr[1].replace(/\s+/g, " ");
          txt = capFirst(leadYr[2].trim());
        } else {
          const anyYr = txt.match(/(?:^|[\s(«"'])(\d{3,4}(?:\s*π\.Χ\.)?)(?=$|[\s,.:;·)»"'])/);
          if (anyYr) yr = anyYr[1].replace(/\s+/g, " ");
        }
        return { yr, txt };
      }).filter(ev => ev.txt);

      const platforms = ['mobile', 'pc'];
      platforms.forEach(platform => {
        const wrapperEl = document.getElementById(`history-wrapper-container-${platform}`);
        const factElement = document.getElementById(`history-fact-${platform}`);
        const missionElement = document.getElementById(`mission-text-${platform}`);
        const missionBox = document.getElementById(`mission-container-${platform}`);

        if (wrapperEl && dateBadgeTxt) {
          const titleGroup = wrapperEl.querySelector(`.history-title-group-${platform}`);
          if (titleGroup && !titleGroup.querySelector('.hist-date-pill')) {
            const pill = document.createElement('span');
            pill.className = 'hist-date-pill';
            pill.textContent = `📅 ${dateBadgeTxt}`;
            titleGroup.appendChild(pill);
          }
        }

        if (factElement) {
          const timeline = document.createElement('div');
          timeline.className = `hist-timeline${parsedEvents.length > 1 ? ' is-multi' : ''}`;
          parsedEvents.forEach(({ yr, txt }) => {
            const row = document.createElement('div');
            row.className = 'hist-event-row';
            const badge = document.createElement('span');
            badge.className = 'hist-year-badge';
            badge.textContent = yr || '📜';
            const textDiv = document.createElement('div');
            textDiv.className = 'hist-event-text';
            textDiv.textContent = txt;
            row.append(badge, textDiv);
            timeline.appendChild(row);
          });
          factElement.replaceChildren(timeline);
        }

     if (missionBox && !document.getElementById(`mission-btn-${platform}`)) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.id = `mission-btn-${platform}`;
          btn.className = 'hist-mission-btn';
          btn.setAttribute('aria-expanded', 'false');
          btn.innerHTML = '<span>🎯</span><span class="hm-txt">Δες τη σημερινή Αποστολή!</span><span class="hm-arr" aria-hidden="true">▾</span>';
          btn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            WidgetManager.toggleContainer(ev, platform);
          });
          missionBox.parentNode.insertBefore(btn, missionBox);
        }
        if (missionElement) {
          missionElement.textContent = toPlainText(savedMission);
        }
      });
    },

    syncMissionState: (platform, isOpen) => {
      const container = document.getElementById(`mission-container-${platform}`);
      const btn = document.getElementById(`mission-btn-${platform}`);
      container?.classList.toggle("open", isOpen);
      if (btn) {
        btn.classList.toggle("is-open", isOpen);
        btn.setAttribute("aria-expanded", String(isOpen));
        const txtSpan = btn.querySelector(".hm-txt");
        if (txtSpan) txtSpan.textContent = isOpen ? "Κρύψε την Αποστολή" : "Δες τη σημερινή Αποστολή!";
      }
    },

    toggleContainer: (event, platform) => {
      if (window.getSelection?.().toString().trim().length > 0) return;
      if (platform === 'mobile' && navigator.vibrate) navigator.vibrate(15);

      const container = document.getElementById(`mission-container-${platform}`);
      if (!container) return;
      WidgetManager.syncMissionState(platform, !container.classList.contains("open"));
    },

    setupOutsideClick: () => {
      const mMob = document.getElementById("mission-container-mobile");
      const mPc = document.getElementById("mission-container-pc");
      const wMob = document.getElementById("history-wrapper-container-mobile");
      const wPc = document.getElementById("history-wrapper-container-pc");

      const closeHandler = (event) => {
        if (!mMob?.classList.contains("open") && !mPc?.classList.contains("open")) return;
        if (event.target.closest?.('[onclick*="toggleMission"]')) return;
        if (mMob?.classList.contains("open") && wMob && !wMob.contains(event.target)) WidgetManager.syncMissionState('mobile', false);
        if (mPc?.classList.contains("open") && wPc && !wPc.contains(event.target)) WidgetManager.syncMissionState('pc', false);
      };

      document.addEventListener("pointerdown", closeHandler, { passive: true });
    }
      };

 // ==========================================
  // 4. ΕΚΚΙΝΗΣΗ ΛΕΙΤΟΥΡΓΙΩΝ
  // ==========================================
  // Εξάγουμε και τα δύο toggle functions παγκοσμίως (window) ώστε να τα βλέπει η HTML του site σου
  window.toggleMissionMobile = (event) => WidgetManager.toggleContainer(event, 'mobile');
  window.toggleMissionPC = (event) => WidgetManager.toggleContainer(event, 'pc');

const startWidget = () => {
    const boxes = [document.getElementById("history-wrapper-container-mobile"), document.getElementById("history-wrapper-container-pc")].filter(Boolean);
    if (!boxes.length) return;

    const run = () => {
      WidgetManager.init();
      WidgetManager.setupOutsideClick();
    };

   observeNearStable(boxes, run, "350px");
  };

 scheduleBelowFold(startWidget);
})();

// student-quiz (0 KB Firebase μέχρι την αποστολή, REST Μετρητής Συμμετοχών & Κουμπί ✕)
;(() => {
  "use strict";

  const initStudentQuiz = async () => {
    if ((!document.getElementById("mobile-quiz-wrapper") && !document.getElementById("pc-quiz-wrapper")) || window._studentQuizInitialized) return;
    window._studentQuizInitialized = true;

    const firebaseConfig = {
      apiKey: "AIzaSyCZdNDOmQr_IAFMHBP_fWsSUxutJ7uAB4k",
      authDomain: "quiz-12bf7.firebaseapp.com",
      projectId: "quiz-12bf7",
      databaseURL: "https://quiz-12bf7-default-rtdb.europe-west1.firebasedatabase.app",
      storageBucket: "quiz-12bf7.firebasestorage.app",
      messagingSenderId: "508851875370",
      appId: "1:508851875370:web:c00fe0201a00596a595d53"
    };

  const ANSWERS_PAGE_URL = "https://dimperist.blogspot.com/p/blog-page_597.html";
    const JSON_URL = "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/quiz.json";
    const DONE_PREFIX = "dimper_sq_done_";
    const MINE_PREFIX = "dimper_sq_mine_";

    let _studentDb = null;
    const getStudentDb = () => {
      if (_studentDb) return _studentDb;
      if (typeof firebase === "undefined" || typeof firebase.database !== "function") return null;
      const app = firebase.apps.find(a => a.name === "StudentApp")
        || firebase.initializeApp(firebaseConfig, "StudentApp");
      _studentDb = firebase.database(app);
      return _studentDb;
    };

    let QUESTIONS_DB = [];
    let hasQuizLoadError = false;
    try {
    const response = await window._bgFetch(JSON_URL, {}, 6000);
      if (!response.ok) throw new Error("HTTP Error: " + response.status);
      const data = await response.json();
      if (!Array.isArray(data) || data.length === 0) throw new Error("Empty JSON");
      QUESTIONS_DB = data;
    } catch (error) {
      if (error?.name !== "AbortError") console.error("Σφάλμα φόρτωσης ερωτήσεων:", error);
      hasQuizLoadError = true;
      QUESTIONS_DB = [{ text: "Σφάλμα φόρτωσης ερωτήσεων. Ανανεώστε τη σελίδα.", emoji: "⚠️" }];
    }

    const today = new Date();
    const schoolYear = today.getMonth() >= 8 ? today.getFullYear() : today.getFullYear() - 1;
    const startOfSchoolYear = new Date(schoolYear, 8, 0);
    const dayOfSchoolYear = Math.floor((today - startOfSchoolYear + (startOfSchoolYear.getTimezoneOffset() - today.getTimezoneOffset()) * 60000) / 86400000);
    const safeIndex = QUESTIONS_DB.length > 0 ? (Math.max(0, dayOfSchoolYear - 1) % QUESTIONS_DB.length) : 0;
    const dailyQ = QUESTIONS_DB[safeIndex] || { text: "Αναμονή για νέες ερωτήσεις...", emoji: "⏳" };
    QUESTIONS_DB = [];
  const LAST_AGE_KEY = "dimper_sq_last_age";
    const AGE_GROUPS_META = {
      "6-7":   { icon: "🐣", label: "6–7 ετών",   fallbackNum: "7" },
      "8-9":   { icon: "🦊", label: "8–9 ετών",   fallbackNum: "9" },
      "10-12": { icon: "🦉", label: "10–12 ετών", fallbackNum: "11" },
      "13+":   { icon: "👨‍👩‍👧", label: "13+ ετών",   fallbackNum: "18" }
    };

    if (!document.getElementById("sq-age-pills-css")) {
      const st = document.createElement("style");
      st.id = "sq-age-pills-css";
      st.textContent = `
        .sq-age-head { display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:6px; }
        .sq-age-lbl { font-size:0.82rem; font-weight:800; color:inherit; opacity:0.92; flex:1; min-width:0; text-align:left; }
        .sq-age-pills { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; margin:6px 0 10px; padding:2px; border-radius:12px; }
        .sq-age-pills.needs-pick { outline:2px dashed #ef4444; outline-offset:2px; }
        #quiz-form-mobile .sq-age-chip,
        #quiz-form-pc .sq-age-chip {
          appearance:none; width:100%; min-height:40px; margin:0; padding:7px 6px; box-sizing:border-box;
          border-radius:11px; border:1.5px solid #cbd5e1; background:#ffffff; color:#1e293b;
          font-family:inherit; font-size:0.8rem; font-weight:800; line-height:1.15; white-space:nowrap;
          cursor:pointer; display:inline-flex; align-items:center; justify-content:center; gap:4px;
          box-shadow:none; touch-action:manipulation; -webkit-tap-highlight-color:transparent;
        }
        #quiz-form-mobile .sq-age-chip.is-selected,
        #quiz-form-pc .sq-age-chip.is-selected {
          background:#0284c7; border-color:#0369a1; color:#ffffff;
        }
        html.a11y-contrast #quiz-form-mobile .sq-age-chip,
        html.a11y-contrast #quiz-form-pc .sq-age-chip {
          background:#0f172a !important; border-color:#facc15 !important; color:#facc15 !important;
        }
        html.a11y-contrast #quiz-form-mobile .sq-age-chip.is-selected,
        html.a11y-contrast #quiz-form-pc .sq-age-chip.is-selected {
          background:#facc15 !important; border-color:#facc15 !important; color:#0f172a !important;
        }
      `;
      document.head.appendChild(st);
    }

    const dayKey = `schoolYear_${schoolYear}_day_${dayOfSchoolYear}`;
    const doneKey = DONE_PREFIX + dayKey;
    const mineKey = MINE_PREFIX + dayKey;
    const subCntKey = `dimper_sq_subcnt_${dayKey}`;
    const countCacheKey = `dimper_sq_cnt3_${dayKey}`;

    const readMyEntries = () => {
      try {
        const arr = JSON.parse(localStorage.getItem(mineKey) || "[]");
        return Array.isArray(arr) ? arr.filter(x => x && x.answer) : [];
      } catch (e) { return []; }
    };
    const saveMyPending = (entry) => {
      try {
        const list = readMyEntries();
        list.unshift(entry);
        localStorage.setItem(mineKey, JSON.stringify(list.slice(0, 3)));
      } catch (e) {}
    };

    try {
      const nowClean = Date.now();
      Object.keys(localStorage).forEach(k => {
        if ((k.startsWith(DONE_PREFIX) && k !== doneKey) ||
            (k.startsWith("dimper_sq_subcnt_") && k !== subCntKey)) {
          localStorage.removeItem(k);
        } else if (k.startsWith(MINE_PREFIX) && k !== mineKey) {
          try {
            const arr = JSON.parse(localStorage.getItem(k) || "[]");
            const kept = Array.isArray(arr)
              ? arr.filter(m => m && m.answer && (nowClean - (Number(m.timestamp) || 0) < (m.approved ? 120 : 7) * 86400000))
              : [];
            if (!kept.length) localStorage.removeItem(k);
            else if (kept.length !== arr.length) localStorage.setItem(k, JSON.stringify(kept));
          } catch (err) { localStorage.removeItem(k); }
        }
      });
    } catch (e) {}

   let todayCount = 0;
    let latestPeek = null;
    const paintCountPills = (cnt) => {
      todayCount = Math.max(0, Number(cnt) || 0);
      ["mobile", "pc"].forEach(pl => {
        const pill = document.getElementById(`q-live-pill-${pl}`);
        if (!pill) return;
        if (todayCount > 0) {
          pill.textContent = todayCount === 1 ? "🔥 1 απάντηση σήμερα" : `🔥 ${todayCount} απαντήσεις σήμερα`;
          pill.classList.add("has-count");
        } else {
          pill.textContent = "💬 Ερώτηση Ημέρας";
          pill.classList.remove("has-count");
        }
      });
    };

  const clearSneakPeek = () => {
      latestPeek = null;
      ["mobile", "pc"].forEach(pl => {
        document.getElementById(`sq-peek-${pl}`)?.remove();
      });
    };

  const EMPTY_QUIZ_PEEK = {
      badge: "🌟 Ακόμη καμία απάντηση!",
      txt: "Γίνε ο πρώτος που θα γράψει τη σκέψη του σήμερα! ✍️",
      isPrompt: true
    };

  const formatQuizPeekItem = (pick, isPast = false) => {
      const rawA = String(pick.age ?? "").trim().replace(/–/g, "-");
      const grp = AGE_GROUPS_META[rawA];
      const n = grp ? NaN : parseInt(rawA, 10);
      const ic = grp ? grp.icon : (!isNaN(n) ? (n <= 7 ? "🐣" : (n <= 9 ? "🦊" : (n <= 12 ? "🦉" : "👨‍👩‍👧"))) : "💬");
      const cleanT = String(pick.answer).replace(/\s+/g, " ").trim();
      const shortT = cleanT.length > 86 ? cleanT.slice(0, 85) + "…" : cleanT;
      if (isPast) {
        const ageTxt = grp ? grp.label : (!isNaN(n) ? (n >= 18 ? "Γονέας" : `${n} ετών`) : "Μαθητής");
        return { badge: `🌟 Από προηγούμενη ερώτηση (${ic} ${ageTxt}):`, txt: shortT, isPast: true };
      }
      const lbl = grp ? `${grp.label}:` : (!isNaN(n) ? (n >= 18 ? "Γονέας/Ενήλικας:" : `${n} ετών:`) : "Μαθητής:");
      return { badge: `${ic} ${lbl}`, txt: shortT };
    };

    const fetchLatestPastApprovedPeek = async () => {
      const extractNewestFromDayObj = (dayObj) => {
        if (!dayObj || typeof dayObj !== "object" || dayObj.error) return null;
        const list = Object.values(dayObj).filter(v => v && typeof v === "object" && String(v.answer || "").trim());
        if (!list.length) return null;
        list.sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
        return formatQuizPeekItem(list[0], true);
      };
      const rankDayKey = (k) => {
        const m = /^schoolYear_(\d+)_day_(\d+)$/.exec(k);
        return m ? (parseInt(m[1], 10) * 10000 + parseInt(m[2], 10)) : -1;
      };
      try {
        const shRes = await window._bgFetch(`${firebaseConfig.databaseURL}/public_answers.json?shallow=true`, {}, 2800);
        if (shRes.ok) {
          const shMap = await shRes.json();
          if (!shMap || typeof shMap !== "object" || shMap.error) return null;
          const pastKeys = Object.keys(shMap)
            .filter(k => k && k !== dayKey && shMap[k])
            .sort((a, b) => rankDayKey(b) - rankDayKey(a));
          for (let i = 0; i < pastKeys.length && i < 3; i++) {
            const dRes = await window._bgFetch(
              `${firebaseConfig.databaseURL}/public_answers/${encodeURIComponent(pastKeys[i])}.json`,
              {},
              2600
            );
            if (!dRes.ok) continue;
            const found = extractNewestFromDayObj(await dRes.json());
            if (found) return found;
          }
          return null;
        }
        if ((shRes.status === 401 || shRes.status === 403) && dayOfSchoolYear > 1) {
          const prevKey = `schoolYear_${schoolYear}_day_${dayOfSchoolYear - 1}`;
          const pRes = await window._bgFetch(
            `${firebaseConfig.databaseURL}/public_answers/${encodeURIComponent(prevKey)}.json`,
            {},
            2600
          );
          if (pRes.ok) return extractNewestFromDayObj(await pRes.json());
        }
      } catch (e) {}
      return null;
    };

    const paintSneakPeek = (peek) => {
      if (!peek || !peek.txt) return;
      latestPeek = peek;
      ["mobile", "pc"].forEach(pl => {
        const trig = document.getElementById(`quiz-trigger-${pl}`);
        if (!trig) return;
        let box = document.getElementById(`sq-peek-${pl}`);
        if (!box) {
          box = document.createElement("a");
          box.id = `sq-peek-${pl}`;
          box.className = "sq-sneak-peek";
          box.href = ANSWERS_PAGE_URL;
          box.addEventListener("click", (ev) => {
            if (box.dataset.isPrompt === "1") {
              const openB = document.getElementById(`open-form-btn-${pl}`);
              const reB = document.getElementById(`reopen-form-btn-${pl}`);
              const targetBtn = (openB && !openB.hidden) ? openB : ((reB && !reB.hidden) ? reB : null);
              if (targetBtn) {
                ev.preventDefault();
                targetBtn.click();
              }
            }
          });
          trig.parentNode.insertBefore(box, trig);
        }
        box.dataset.isPrompt = peek.isPrompt ? "1" : "";
        box.title = peek.isPrompt ? "Πάτα για να γράψεις την πρώτη απάντηση!" : "Διάβασε όλες τις απαντήσεις στον Τοίχο";
        box.textContent = "";
        const tag = document.createElement("span");
        tag.className = "sq-peek-age";
        tag.textContent = peek.badge;
        const quote = document.createElement("span");
        quote.className = "sq-peek-txt";
        quote.textContent = peek.isPrompt ? peek.txt : `«${peek.txt}»`;
        box.append(tag, quote);
      });
    };

    const getSubCount = () => {
      try { return parseInt(localStorage.getItem(subCntKey) || "0", 10) || 0; } catch (e) { return 0; }
    };
    let alreadyAnswered = false;
    try { alreadyAnswered = localStorage.getItem(doneKey) === "1"; } catch (e) {}

    const syncAllVotedStates = (voted) => {
      alreadyAnswered = voted;
      const maxedOut = getSubCount() >= 3;
      ["mobile", "pc"].forEach(pl => {
        const suf = `-${pl}`;
        const triggerWrap = document.getElementById(`quiz-trigger${suf}`);
        const btnOpen = document.getElementById(`open-form-btn${suf}`);
        const btnReopen = document.getElementById(`reopen-form-btn${suf}`);
        const votedBox = document.getElementById(`quiz-voted-box${suf}`);
        const form = document.getElementById(`quiz-form${suf}`);
        if (form) form.hidden = true;
        if (triggerWrap) triggerWrap.hidden = false;
        if (btnReopen) btnReopen.hidden = maxedOut;
        if (votedBox) {
          if (btnOpen) btnOpen.hidden = voted;
          votedBox.hidden = !voted;
        }
      });
    };

    const normQuizAns = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, "");

    const probePendingStatus = async (uid) => {
      if (!uid) return "restricted";
      try {
        if (sessionStorage.getItem("dimper_sq_st_acl") === "0") return "restricted";
      } catch (e) {}
      try {
        const sr = await window._bgFetch(
          `${firebaseConfig.databaseURL}/answers/${encodeURIComponent(dayKey)}/${encodeURIComponent(uid)}/status.json?_cb=${Date.now()}`,
          { cache: "no-store" },
          2500
        );
        if (sr.status === 401 || sr.status === 403) {
          try { sessionStorage.setItem("dimper_sq_st_acl", "0"); } catch (e) {}
          return "restricted";
        }
        if (!sr.ok) return "unknown";
        const val = await sr.json();
        return val === "pending" ? "pending" : "gone";
      } catch (e) {
        return "unknown";
      }
    };

 // Πανάλαφρος REST έλεγχος συμμετοχών + διατήρηση εγκεκριμένων απαντήσεων για τον Τοίχο
    (async () => {
      const myAll = readMyEntries();
      const myPendingInit = myAll.filter(m => !m.approved);
      const myApprovedInit = myAll.filter(m => m.approved);

      if (myPendingInit.length > 0) {
        const cleanMine0 = String(myPendingInit[0].answer).replace(/\s+/g, " ").trim();
        paintSneakPeek({
          badge: "⏳ Η δική σου απάντηση (σε έλεγχο):",
          txt: cleanMine0.length > 86 ? cleanMine0.slice(0, 85) + "…" : cleanMine0
        });
      } else {
        if (myApprovedInit.length > 0) {
          const cleanApp0 = String(myApprovedInit[0].answer).replace(/\s+/g, " ").trim();
          paintSneakPeek({
            badge: "🌟 Η απάντησή σου εγκρίθηκε! Δες τη στον Τοίχο:",
            txt: cleanApp0.length > 86 ? cleanApp0.slice(0, 85) + "…" : cleanApp0
          });
        }
        try {
          const rawC = sessionStorage.getItem(countCacheKey);
          if (rawC) {
            const pC = JSON.parse(rawC);
            if (pC && pC.v === 2 && (Date.now() - pC.ts < 300000) && typeof pC.c === "number" && pC.peek) {
              paintCountPills(pC.c);
              if (!myApprovedInit.length) paintSneakPeek(pC.peek);
              return;
            }
          }
        } catch (e) {}
      }

      try {
        const nowTs = Date.now();
        const cbQuery = myPendingInit.length > 0 ? `?_cb=${nowTs}` : "";
        const pubTask = window._bgFetch(
          `${firebaseConfig.databaseURL}/public_answers/${encodeURIComponent(dayKey)}.json${cbQuery}`,
          myPendingInit.length > 0 ? { cache: "no-store" } : {},
          3400
        );
        const statusTask = myPendingInit.length > 0
          ? Promise.all(myPendingInit.map(m => probePendingStatus(m.uid)))
          : Promise.resolve([]);

        const [r, statuses] = await Promise.all([pubTask, statusTask]);
        if (!r.ok) {
          if (!latestPeek) paintSneakPeek(EMPTY_QUIZ_PEEK);
          return;
        }

        const obj = await r.json();
        const entries = (obj && typeof obj === "object" && !obj.error) ? Object.entries(obj) : [];
        const approved = entries
          .map(([k, v]) => (v && typeof v === "object" ? { _k: k, ...v } : null))
          .filter(a => a && String(a.answer || "").trim());

        const stillPending = [];
        const approvedMineToday = [];

        if (myAll.length > 0) {
          const pendingStatusMap = new Map();
          myPendingInit.forEach((m, idx) => pendingStatusMap.set(m, statuses[idx]));

          const approvedKeys = new Set();
          let newestApprovedTs = 0;

          for (let i = 0; i < approved.length; i++) {
            const a = approved[i];
            if (a._k) approvedKeys.add(a._k);
            if (a.uid) approvedKeys.add(a.uid);
            const aTs = Number(a.timestamp) || 0;
            if (aTs > newestApprovedTs) newestApprovedTs = aTs;
          }

          const PENDING_TTL_MS = 48 * 3600 * 1000;
          let dirty = false;
          let newlyApproved = false;
          const nextMine = [];

          myAll.forEach((m) => {
            const mTs = Number(m.timestamp) || 0;
            const mNorm = normQuizAns(m.answer);
            const isApproved = Boolean(
              (m.uid && approvedKeys.has(m.uid)) ||
              (mNorm && approved.some(a => normQuizAns(a.answer) === mNorm && (!a.timestamp || !mTs || Number(a.timestamp) >= mTs - 180000)))
            );

            if (isApproved) {
              if (!m.approved) { m.approved = 1; dirty = true; newlyApproved = true; }
              nextMine.push(m);
              approvedMineToday.push(m);
              return;
            }
            if (m.approved) {
              dirty = true;
              return;
            }
            const st = pendingStatusMap.get(m);
            if (st === "gone") { dirty = true; return; }
            if (st !== "pending" && mTs > 0 && ((nowTs - mTs > PENDING_TTL_MS) || (newestApprovedTs > mTs + 60000))) {
              dirty = true;
              return;
            }
            nextMine.push(m);
            stillPending.push(m);
          });

          if (dirty) {
            try {
              if (nextMine.length) localStorage.setItem(mineKey, JSON.stringify(nextMine));
              else localStorage.removeItem(mineKey);
              if (newlyApproved) sessionStorage.removeItem("dimper_wall_ans_v2");
            } catch (e) {}
          }

          if (myPendingInit.length > 0 && stillPending.length === 0 && approvedMineToday.length === 0 && getSubCount() < 3) {
            try { localStorage.removeItem(doneKey); } catch (e) {}
            syncAllVotedStates(false);
          }
        }

        const c = approved.length;
        paintCountPills(c);

        let peek = null;
        if (approved.length > 0) {
          approved.sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
          peek = formatQuizPeekItem(approved[0], false);
        } else {
          peek = (await fetchLatestPastApprovedPeek()) || EMPTY_QUIZ_PEEK;
        }

        if (stillPending.length > 0) {
          const cleanLead = String(stillPending[0].answer).replace(/\s+/g, " ").trim();
          paintSneakPeek({
            badge: "⏳ Η δική σου απάντηση (σε έλεγχο):",
            txt: cleanLead.length > 86 ? cleanLead.slice(0, 85) + "…" : cleanLead
          });
        } else if (approvedMineToday.length > 0) {
          const cleanOwn = String(approvedMineToday[0].answer).replace(/\s+/g, " ").trim();
          paintSneakPeek({
            badge: "🌟 Η απάντησή σου εγκρίθηκε! Δες τη στον Τοίχο:",
            txt: cleanOwn.length > 86 ? cleanOwn.slice(0, 85) + "…" : cleanOwn
          });
        } else {
          paintSneakPeek(peek);
        }

        try { sessionStorage.setItem(countCacheKey, JSON.stringify({ v: 2, ts: Date.now(), c, peek })); } catch (e) {}
      } catch (e) {
        if (!latestPeek) paintSneakPeek(EMPTY_QUIZ_PEEK);
      }
    })();

 let sharedSelectedAge = "";
    try {
      const savedAge = localStorage.getItem(LAST_AGE_KEY) || "";
      if (AGE_GROUPS_META[savedAge]) sharedSelectedAge = savedAge;
    } catch (e) {}
    const syncAgePickers = [];

    ["mobile", "pc"].forEach(platform => {
      const suffix = `-${platform}`;
      const w = document.getElementById(`${platform}-quiz-wrapper`);
      if (!w) return;

      const textEl = document.getElementById(`q-text${suffix}`);
      const emojiEl = document.getElementById(`q-emoji${suffix}`);
      if (textEl) textEl.textContent = dailyQ.text || "";
      if (emojiEl) emojiEl.textContent = dailyQ.emoji || "❓";

      const triggerWrap = document.getElementById(`quiz-trigger${suffix}`);
      const btnOpen = document.getElementById(`open-form-btn${suffix}`);
      const btnReopen = document.getElementById(`reopen-form-btn${suffix}`);
      const btnClose = document.getElementById(`close-form-btn${suffix}`);
      const votedBox = document.getElementById(`quiz-voted-box${suffix}`);
      const form = document.getElementById(`quiz-form${suffix}`);
      const ageField = document.getElementById(`quiz-age${suffix}`);
      const textField = document.getElementById(`quiz-answer${suffix}`);
      const charEl = document.getElementById(`quiz-char${suffix}`);
      const btnSubmit = document.getElementById(`quiz-submit-btn${suffix}`);
      const successMsg = document.getElementById(`quiz-success-msg${suffix}`);
      const earlyViewBtn = document.getElementById(`early-view-btn${suffix}`);
      const viewBtn = document.getElementById(`view-answers-btn${suffix}`);

      let agePillsWrap = form?.querySelector(".sq-age-pills") || null;
      if (form && !agePillsWrap) {
        agePillsWrap = document.createElement("div");
        agePillsWrap.className = "sq-age-pills";
        agePillsWrap.setAttribute("role", "radiogroup");
        agePillsWrap.setAttribute("aria-label", "Επιλογή ηλικιακής ομάδας");
        agePillsWrap.innerHTML =
          '<button type="button" class="sq-age-chip" role="radio" aria-checked="false" data-age="6-7">🐣 6–7 ετών</button>' +
          '<button type="button" class="sq-age-chip" role="radio" aria-checked="false" data-age="8-9">🦊 8–9 ετών</button>' +
          '<button type="button" class="sq-age-chip" role="radio" aria-checked="false" data-age="10-12">🦉 10–12 ετών</button>' +
          '<button type="button" class="sq-age-chip" role="radio" aria-checked="false" data-age="13+">👨‍👩‍👧 13+ ετών</button>';

        if (ageField) {
          const assocLbl = form.querySelector(`label[for="${ageField.id}"]`);
          if (assocLbl) assocLbl.hidden = true;
          ageField.hidden = true;
          ageField.style.display = "none";

          const parentRow = ageField.parentElement;
          if (parentRow && parentRow !== form && btnClose && parentRow.contains(btnClose)) {
            const lbl = document.createElement("span");
            lbl.className = "sq-age-lbl";
            lbl.textContent = "👤 Διάλεξε την ηλικία σου:";
            parentRow.insertBefore(lbl, ageField);
            parentRow.after(agePillsWrap);
          } else {
            const head = document.createElement("div");
            head.className = "sq-age-head";
            head.innerHTML = '<span class="sq-age-lbl">👤 Διάλεξε την ηλικία σου:</span>';
            ageField.parentNode.insertBefore(head, ageField);
            if (btnClose && btnClose.previousElementSibling === ageField) {
              head.appendChild(btnClose);
            }
            head.after(agePillsWrap);
          }
        } else {
          form.insertBefore(agePillsWrap, form.firstChild);
        }

        const syncLocalChips = () => {
          agePillsWrap.querySelectorAll(".sq-age-chip").forEach(btn => {
            const on = btn.dataset.age === sharedSelectedAge;
            btn.classList.toggle("is-selected", on);
            btn.setAttribute("aria-checked", String(on));
          });
        };
        syncAgePickers.push(syncLocalChips);
        syncLocalChips();

        agePillsWrap.addEventListener("click", (ev) => {
          const chip = ev.target.closest(".sq-age-chip");
          if (!chip) return;
          sharedSelectedAge = chip.dataset.age || "";
          agePillsWrap.classList.remove("needs-pick");
          try { localStorage.setItem(LAST_AGE_KEY, sharedSelectedAge); } catch (err) {}
          syncAgePickers.forEach(fn => fn());
          if (navigator.vibrate) navigator.vibrate(8);
          textField?.focus({ preventScroll: true });
        });
      }

      if (earlyViewBtn && earlyViewBtn.tagName === "BUTTON") {
        earlyViewBtn.onclick = () => { window.location.href = ANSWERS_PAGE_URL; };
      }
      if (viewBtn && viewBtn.tagName === "BUTTON") {
        viewBtn.onclick = () => { window.location.href = ANSWERS_PAGE_URL; };
      }

      if (alreadyAnswered && votedBox) {
        if (btnOpen) btnOpen.hidden = true;
        if (btnReopen) btnReopen.hidden = getSubCount() >= 3;
        votedBox.hidden = false;
      }

      const updateCharCount = () => {
        if (charEl && textField) charEl.textContent = `${textField.value.length} / 500`;
      };
      textField?.addEventListener("input", updateCharCount, { passive: true });

      const notifyQuiz = (msg, tone = "warn") => {
        window._showSchoolToast?.(msg, tone, 4200);
      };

      const openDrawer = () => {
        if (getSubCount() >= 3) {
          notifyQuiz("🌟 Έχεις ήδη στείλει 3 απαντήσεις σήμερα! Τα λέμε στην αυριανή ερώτηση!", "neutral");
          return;
        }
        if (hasQuizLoadError) {
          notifyQuiz("⚠️ Αδυναμία σύνδεσης. Ελέγξτε το ίντερνετ και ανανεώστε τη σελίδα.");
          return;
        }
        if (navigator.vibrate && window.matchMedia?.("(pointer: coarse)").matches) navigator.vibrate(10);
        window.ensureFirebaseLoaded();
        if (triggerWrap) triggerWrap.hidden = true;
        if (successMsg) successMsg.hidden = true;
        if (form) {
          form.hidden = false;
          form.style.display = "";
        }
        if (!window.matchMedia?.("(pointer: coarse)").matches) {
          if (sharedSelectedAge) textField?.focus({ preventScroll: true });
          else agePillsWrap?.querySelector(".sq-age-chip")?.focus({ preventScroll: true });
        }
      };

      const closeDrawer = () => {
        if (form?.contains(document.activeElement)) document.activeElement.blur();
        if (form) form.hidden = true;
        if (triggerWrap) triggerWrap.hidden = false;
        if (votedBox) {
          if (btnOpen) btnOpen.hidden = alreadyAnswered;
          votedBox.hidden = !alreadyAnswered;
        } else if (btnOpen) {
          btnOpen.hidden = false;
          btnOpen.style.display = "";
        }
      };

      btnOpen?.addEventListener("click", openDrawer);
      btnReopen?.addEventListener("click", openDrawer);
      btnClose?.addEventListener("click", closeDrawer);

      if (btnSubmit) {
        const handleSubmit = async (e) => {
          if (e) e.preventDefault();
          if (btnSubmit.disabled) return;

          const isCoarse = window.matchMedia?.("(pointer: coarse)").matches || window.innerWidth <= 768;
          if (isCoarse && navigator.vibrate) navigator.vibrate(35);

          const text = textField ? textField.value.trim().substring(0, 500) : "";

          if (!sharedSelectedAge || !AGE_GROUPS_META[sharedSelectedAge]) {
            agePillsWrap?.classList.add("needs-pick");
            notifyQuiz("👤 Διάλεξε πρώτα την <strong>Ηλικία</strong> σου πατώντας ένα από τα 4 κουμπιά!");
            agePillsWrap?.querySelector(".sq-age-chip")?.focus({ preventScroll: true });
            return;
          }
          if (!text) {
            notifyQuiz("✍️ Γράψε πρώτα την <strong>Απάντησή</strong> σου!");
            textField?.focus({ preventScroll: true });
            return;
          }
          let age = sharedSelectedAge;
          const fallbackAgeNum = AGE_GROUPS_META[sharedSelectedAge].fallbackNum;

          btnSubmit.textContent = "Αποστολή... ⏳";
          btnSubmit.disabled = true;

          try {
            await window.ensureFirebaseLoaded();
            const db = getStudentDb();
            if (!db) throw new Error("Firebase unavailable");

            const newAnswerRef = db.ref(`answers/${dayKey}`).push();
            try {
              await newAnswerRef.set({
                age,
                answer: text,
                status: "pending",
                timestamp: firebase.database.ServerValue.TIMESTAMP,
                qIndex: safeIndex
              });
            } catch (permErr) {
              age = fallbackAgeNum;
              await newAnswerRef.set({
                age,
                answer: text,
                status: "pending",
                timestamp: firebase.database.ServerValue.TIMESTAMP,
                qIndex: safeIndex
              });
            }

         if (form?.contains(document.activeElement)) document.activeElement.blur();
            if (textField) textField.value = "";
            updateCharCount();

            saveMyPending({
              uid: newAnswerRef.key || "",
              age,
              answer: text,
              timestamp: Date.now(),
              qIndex: safeIndex
            });
            const cleanMine = text.replace(/\s+/g, " ").trim();
            paintSneakPeek({
              badge: "⏳ Η δική σου απάντηση (σε έλεγχο):",
              txt: cleanMine.length > 86 ? cleanMine.slice(0, 85) + "…" : cleanMine
            });
           try {
              const prevSub = parseInt(localStorage.getItem(subCntKey) || "0", 10) || 0;
              localStorage.setItem(subCntKey, String(prevSub + 1));
              localStorage.setItem(doneKey, "1");
              sessionStorage.removeItem(countCacheKey);
              sessionStorage.removeItem("dimper_wall_ans_v2");
            } catch (err) {}
            const rewardMessages = [
              "Αποστολή Εξετελέσθη! ✔️ Κέρδισες +10 πόντους Φαντασίας!",
              "Ξεκλείδωσες τη σημερινή μνήμη! 🗝️ Μπράβο!",
              "Level Up! 🌟 Η απάντησή σου αποθηκεύτηκε!",
              "Τρομερή ιδέα! 🚀 +20XP Δημιουργικότητας!",
              "Τέλεια! 🎯 Κέρδισες το Χρυσό Αστέρι της ημέρας!"
            ];
            const randomMsg = rewardMessages[Math.floor(Math.random() * rewardMessages.length)];

            if (successMsg) {
              successMsg.textContent = randomMsg;
              successMsg.hidden = false;
              successMsg.style.display = "";
            }

            setTimeout(() => {
              if (successMsg) successMsg.hidden = true;
              btnSubmit.textContent = "🚀 Αποστολή Απάντησης";
              btnSubmit.disabled = false;
              syncAllVotedStates(true);
            }, 2600);
       } catch (err) {
            notifyQuiz("⚠️ Σφάλμα κατά την αποστολή. Δοκίμασε ξανά!");
            btnSubmit.textContent = "🚀 Αποστολή Απάντησης";
            btnSubmit.disabled = false;
          }
        };

        btnSubmit.addEventListener("click", handleSubmit);
        ageField?.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            textField?.focus();
          }
        });
      }
    });
  };

  const bootStudentQuiz = () => {
    const boxes = [
      document.getElementById("mobile-quiz-wrapper"),
      document.getElementById("pc-quiz-wrapper")
    ].filter(Boolean);
    if (!boxes.length) return;
    observeNearStable(boxes, initStudentQuiz, "350px");
  };

  scheduleBelowFold(bootStudentQuiz);
})();
