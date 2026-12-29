(() => {
  "use strict";

 // ==========================================
  // 1. ΚΕΝΤΡΙΚΕΣ ΡΥΘΜΙΣΕΙΣ (CONFIG & DOM CACHE)
  // ==========================================
  const CONFIG = Object.freeze({
    oceanAudioUrl: "https://grafis.sch.gr/index.php/s/fMEcaLWSZxManpy/download",
    groups: {
      A: new Set(['peristasi', 'platamonas', 'pydna', 'methoni', 'kolindros', 'olympus', 'enipeas', 'agia_triada', 'elatochori', 'katerini_park', 'olympiaki_akti', 'dion_museum', 'monastery']),
      B: new Set(['skot', 'moni_makryrrachis', 'korinos_tombs', 'leivithra', 'kountouriotissa', 'olympus_center', 'alyki', 'poroi', 'platanodasos', 'orlias'])
    },
    svg: {
     monsters: ['kraken-monster', 'stym-monster', 'sirens-monster', 'chimera-monster', 'echidna-monster', 'charybdis-monster', 'harpies-monster', 'cerberus-monster', 'scylla-monster', 'centaurs-monster', 'cetus-monster', 'aloadae-monster', 'typhon-monster', 'macedonian-lion-monster', 'telchines-monster', 'talos-monster', 'cyclops-monster', 'medusa-monster', 'calydonian-boar-monster', 'lycaon-monster', 'minotaur-monster', 'charon-monster', 'bronze-bull-monster', 'arachne-monster', 'ultimate-storm-monster', 'pegasus-monster', 'sphinx-monster', 'colchian-monster', 'hydra-monster'],
      eco: ['eagle-anim', 'flamingos-anim', 'chamois-anim', 'turtle-anim', 'bear-anim', 'otter-anim', 'boar-anim-new', 'woodpecker-nature', 'roe-deer-nature', 'salamander-anim', 'fox-eco-nature', 'pelican-eco-nature', 'tritonas-eco-nature', 'nerofido-eco-nature', 'crab-sea-nature', 'dolphins-sea-nature', 'avocet-anim', 'dipper-anim', 'gull-sea-nature', 'school-sea-nature', 'seal-sea-nature', 'alkyoni-eco-nature', 'squirrel-eco-nature', 'mustang-eco-nature', 'owl-eco-nature', 'firefly-eco-nature', 'hedgehog-eco-nature', 'apollo-eco-nature', 'bat-eco-nature', 'frog-eco-nature', 'hoopoe-eco-nature', 'hawk-eco-nature', 'hare-eco-nature']
    },
    atmospheres: {
      'dark-mode': new Set(['mythic_hades', 'skot', 'mythic_typhon', 'mythic_echidna', 'mythic_storm', 'mythic_lycaon', 'mythic_pydna_fate', 'mythic_cerberus', 'mythic_charon', 'mythic_centaurs', 'mythic_hydra', 'mythic_lions']),
      'abyss-mode': new Set(['mythic_cetus', 'mythic_charybdis', 'mythic_kraken', 'mythic_telchines', 'mythic_scylla']),
      'fx-snow': new Set(['elatochori', 'olympus', 'eco_rompolo']),
      'fx-sparkles': new Set(['mythic_muses', 'mythic_orpheus', 'mythic_methoni_alphabet']),
      'fx-lightning': new Set(['mythic_zeus', 'mythic_storm', 'mythic_harpies']),
      'petrified-map': new Set(['mythic_medusa'])
    },
    atmosphereClasses: ['dark-mode', 'abyss-mode', 'fx-snow', 'fx-sparkles', 'fx-lightning', 'petrified-map'],
   monsterPlaceIDs: new Set([
      'mythic_kraken', 'mythic_stymphalian', 'mythic_sirens', 'mythic_chimera', 'mythic_echidna',
      'mythic_charybdis', 'mythic_harpies', 'mythic_cerberus', 'mythic_scylla', 'mythic_centaurs',
      'mythic_cetus', 'mythic_aloadae', 'mythic_typhon', 'mythic_lions', 'mythic_telchines',
      'mythic_talos', 'mythic_cyclops', 'mythic_medusa', 'mythic_boar', 'mythic_lycaon',
      'mythic_minotaur', 'mythic_charon', 'mythic_bronzebull', 'mythic_arachne', 'mythic_storm',
      'mythic_pegasus', 'mythic_sphinx', 'mythic_colchian', 'mythic_hydra'
    ]),
    idleTimeoutMs: 25000
  });

const STATE = {
    audioOcean: null,
    audioCurrentPin: null,
    canFadeVolume: null,
    isSoundOn: true,
    isSpeaking: false,
    world: 'sights',
    subFilter: 'basic',
    activeItems: [],
    currentPlaceId: null,
    isPeeking: false,
    isCodexOpen: false,
    codexTab: 'sights',
    codexOnlyUnfound: false,
    hintTimer: null,
    resetConfirmTimer: null,
    visitedIds: new Set(),
    questStarted: false,
    foundTreasures: new Set(),
    panzoom: null,
    isTooltipOpen: false,
    hasActiveAtmosphere: false,
    audioTimers: { fade: null, stop: null },
    isDraggingMap: false
  };

  const DOM = {
    mapArea: null, rimaContainer: null, soundBtn: null, ptSubtitle: null,
    worldDock: null, worldTabs: [], subFiltersBox: null, targetRing: null,
    zoomResetBtn: null, codexBtn: null, codexCnt: null, questBtn: null, questIc: null, questCnt: null,
    codex: null, tcxProgFill: null, tcxProgTxt: null, tcxTabs: [], tcxGrid: null, tcxUnfoundBtn: null, tcxResetBtn: null,
    overlay: null, tooltip: null, ttTitle: null, ttDesc: null, ttImg: null,
    ttCounter: null, ttSfxBtn: null, ttTtsBtn: null, ttPeekBtn: null, ttPrevBtn: null, ttNextBtn: null,
    treasures: {}, items: [], itemById: new Map(), counts: null,
    init() {
      this.mapArea = document.getElementById('map-area-2');
      this.rimaContainer = document.getElementById('rima-container');
      this.soundBtn = document.getElementById('sound-btn-2');
      this.ptSubtitle = document.getElementById('pt-subtitle') || document.querySelector('.pt-subtitle');
      this.worldDock = document.getElementById('pt-world-dock');
      this.worldTabs = Array.from(document.querySelectorAll('.pt-world-tab'));
      this.subFiltersBox = document.getElementById('pt-subfilters');
      this.targetRing = document.getElementById('map-target-ring');
      this.zoomResetBtn = document.getElementById('pt-zoom-reset');
      this.codexBtn = document.getElementById('pt-codex-btn');
      this.codexCnt = document.getElementById('pt-codex-cnt');
      this.questBtn = document.getElementById('pt-quest-btn');
      this.questIc = document.getElementById('pt-quest-ic');
      this.questCnt = document.getElementById('pt-quest-cnt');
      this.codex = document.getElementById('tolkien-codex');
      this.tcxProgFill = document.getElementById('tcx-prog-fill');
      this.tcxProgTxt = document.getElementById('tcx-prog-txt');
      this.tcxTabs = Array.from(document.querySelectorAll('#tcx-tabs .tcx-tab'));
      this.tcxGrid = document.getElementById('tcx-grid');
      this.tcxUnfoundBtn = document.getElementById('tcx-filter-unfound');
      this.tcxResetBtn = document.getElementById('tcx-reset-btn');
      this.overlay = document.getElementById('map-dark-overlay');
      this.tooltip = document.getElementById('tolkien-tooltip');
      this.ttTitle = document.getElementById('tt-title');
      this.ttDesc = document.getElementById('tt-desc');
      this.ttImg = document.getElementById('tt-img');
      this.ttCounter = document.getElementById('tt-counter');
      this.ttSfxBtn = document.getElementById('tt-sfx-btn');
      this.ttTtsBtn = document.getElementById('tt-tts-btn');
      this.ttPeekBtn = document.getElementById('tt-peek-btn');
      this.ttPrevBtn = document.getElementById('tt-prev-btn');
      this.ttNextBtn = document.getElementById('tt-next-btn');
      if (this.ttTtsBtn && !('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window)) {
        this.ttTtsBtn.hidden = true;
      }
      if (this.ttImg) this.ttImg.style.transition = 'opacity 0.15s ease';

      this.treasures = {
        1: document.getElementById('treasure-2-1'),
        2: document.getElementById('treasure-2-2'),
        3: document.getElementById('treasure-2-3')
      };

      const monsterSvgSet = new Set(CONFIG.svg.monsters);
      const ecoSvgSet = new Set(CONFIG.svg.eco);
      this.counts = {
        sights: { all: 0, basic: 0, extra: 0 },
        myth:   { all: 0, monsters: 0, legends: 0 },
        eco:    { all: 0, animals: 0, flora: 0 }
      };

     // Χωροταξική διόρθωση SVG πλασμάτων ώστε κανένα να μην πέφτει πάνω σε ταμπέλα, βάρκα, δελφίνι ή πυξίδα
      const POSITION_FIXES = {
        eco_hare: [79, 52], eco_hawk: [46, 53], eco_hoopoe: [29, 4], eco_frog: [90, 20],
        eco_bat: [6, 31], eco_hedgehog: [90, 42], eco_firefly: [72, 1], eco_wild_horse: [27, 50],
        eco_skouros: [1, 49], sea_fokia: [65, 83], sea_tsipoura: [56, 78], sea_gull: [36, 72],
        eco_nerokotsyfas: [60, 50], sea_dolphins: [1, 71], sea_kavouri: [80, 68], eco_nerofido: [90, 61],
        eco_pelekanos: [27, 59], eco_salamandra: [43, 9], eco_vidra: [44, 35], eco_agriogido: [73, 18],
        eco_aetos: [73, 36],
        mythic_colchian: [13, 31], mythic_sphinx: [25, 4], mythic_pegasus: [54, 34], mythic_storm: [78, 32],
        mythic_arachne: [46, 3], mythic_bronzebull: [1, 32], mythic_charon: [36, 58], mythic_lycaon: [90, 39],
        mythic_boar: [17, 43], mythic_medusa: [91, 21], mythic_cyclops: [6, 19], mythic_talos: [68, 65],
        mythic_typhon: [66, 3], mythic_hydra: [18, 65], mythic_scylla: [79, 69], mythic_cerberus: [35, 46],
        mythic_charybdis: [26, 79], mythic_echidna: [36, 2], mythic_chimera: [77, 43],
        mythic_stymphalian: [1, 61], mythic_kraken: [38, 71]
      };

      if (this.mapArea) {
        const rawNodes = Array.from(this.mapArea.querySelectorAll('[data-cmd="showPlace"]'));
        this.items = rawNodes.map(el => {
          const placeId = el.dataset.arg || '';
          const id = el.id || '';
          const isBanner = el.classList.contains('t-banner');

          if (!isBanner && POSITION_FIXES[placeId]) {
            el.style.top = POSITION_FIXES[placeId][0] + '%';
            el.style.left = POSITION_FIXES[placeId][1] + '%';
          }

          const isMonsterSvg = monsterSvgSet.has(id) || (!isBanner && CONFIG.monsterPlaceIDs.has(placeId));
          const isEcoSvg = ecoSvgSet.has(id);

          // Αυτόματη εσωτερική διόρθωση κλάσεων ώστε τα ζώα να μη μπλέκονται ποτέ με τα τέρατα
          if (isEcoSvg) {
            el.classList.remove('mythic-banner');
            el.classList.add('eco-banner');
          } else if (isMonsterSvg) {
            el.classList.remove('eco-banner');
            el.classList.add('mythic-banner');
          }

          let world = 'sights';
          let subType = 'basic';
          if (isEcoSvg || el.classList.contains('eco-banner')) {
            world = 'eco';
            subType = isEcoSvg ? 'animals' : 'flora';
          } else if (isMonsterSvg || el.classList.contains('mythic-banner')) {
            world = 'myth';
            subType = isMonsterSvg ? 'monsters' : 'legends';
          } else {
            world = 'sights';
            subType = CONFIG.groups.A.has(placeId) ? 'basic' : 'extra';
          }

          const topPct = parseFloat(el.style.top) || 50;
          const leftPct = parseFloat(el.style.left) || 50;
          if (isBanner) {
            if (leftPct <= 18) el.classList.add('t-edge-left');
            else if (leftPct >= 84) el.classList.add('t-edge-right');
          }

          this.counts[world].all++;
          this.counts[world][subType]++;

          const item = { el, placeId, isBanner, world, subType, topPct, leftPct };
          this.itemById.set(placeId, item);
          return item;
        });

        // Γεωγραφική ταξινόμηση (Βορράς -> Νότος σε ζώνες, και Δύση -> Ανατολή)
        this.items.sort((a, b) => {
          const bandA = Math.round(a.topPct / 12);
          const bandB = Math.round(b.topPct / 12);
          return bandA !== bandB ? bandA - bandB : a.leftPct - b.leftPct;
        });
      }
    }
  };

  // ==========================================
  // 2. Η ΒΑΣΗ ΔΕΔΟΜΕΝΩΝ (Η μυθολογία/οικολογία σου)
  // ==========================================
  window.MYTHIC_DB = {
    peristasi: { 
  title: "📍 Περίσταση - Η Βάση Μας!", 
  desc: "<b>Το Σχολείο μας!</b> Εδώ που χτυπάει η καρδιά της μάθησης. Ο δικός μας ιερός τόπος εξερεύνησης!<br><span style='color:#591c1c;'><b>📜 ΓΡΙΦΟΣ 1ος:</b></span> <i>«Ο πρώτος θησαυρός κρύβεται εκεί που οι αρχαίοι θεοί τυλίγονται στην ομίχλη... Ψάξε καλά πίσω από τις πιο ψηλές κορυφές!»</i>", 
  img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhhSu8QA0AeV3HebnT1t0Zcd1LoqR36aNy3CKTc9BkYgMg7I75PnCWbHQ1wiRtbjkSxDJsFBDkbx50AatE71DlUZm6ySl90NS8hS081apqLjIkAQvxM5wx79i9Di9iA8ZOYKatx3VfF18uZKdipkQr4wuCtOPEWD6rX0gHmTkQY_mdZ1JyNLQ2nB7JLmF4/w640-h414/2026-06-30%2016_02_29-Android%20Device.png" 
},
skot: { title: "Μυστηριώδη Σκοτεινά🔦", desc: "Ένα κρυμμένο χωριό-φάντασμα στα Πιέρια Όρη! Περπατώντας ανάμεσα στα ερείπια των παλιών πέτρινων σπιτιών και την πυκνή φύση, νιώθεις σαν να μπαίνεις σε παραμύθι γεμάτο θρύλους και ιστορία.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiapbEAuUNgq4gIjE-guRk9O_0JMtVMpWhfFN9o6zbtesbfFlvkA0tqdR4jkcsoAJK7O_gtZPERGmGSQme8wC_XyH-RywrMXysUsPLC_kcOeLX_wdcbM-uThPfEzpiDA435Yad5zq2bqQgcXaNlNS2HtIgjFu3nJhqMX3Tnzjgb7K4b6YjipjwUngxO_HY/w640-h396/2026-07-01%2018_51_27-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
moni_makryrrachis: { 
  title: "Ιερά Μονή Θεοτόκου Μακρυρράχης ⛪", 
  desc: "Ιστορικό μοναστήρι που έχει συνδέσει το όνομά του με την τοπική παράδοση. Η παρουσία του στις πλαγιές των Πιερίων υπογραμμίζει τον διαχρονικό ρόλο που έπαιζε η περιοχή ως καταφύγιο και κέντρο πίστης για τον ελληνικό πληθυσμό.", 
  img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi3ajjYh-S6Pb8im95Zxhwf1BDDfyoDGOOoLAQoIpm-4Na__8y8JUf7WD0PdipR89lv-GjA3syFSyNWK1oY9i5odhVhPoNHz0SHKGT1UZ0aK84E1lWMhum_gd06yUV4xay4IDvpGZ9Uy02_dLQY09Pu4AddJJxL7lwRu_oCUyaqiHrZBgj4yAddHqKtLAc/w640-h424/2026-06-30%2018_54_37-Android%20Device.png" 
},
    platamonas: { title: "Κάστρο Πλαταμώνα🏰", desc: "Ένα επιβλητικό σταυροφορικό φρούριο του 13ου αιώνα που δεσπόζει στρατηγικά στους πρόποδες του Ολύμπου. Χτισμένο πάνω σε λόφο, προσφέρει μαγευτική θέα στο Αιγαίο.",    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhwPEhUMu_gc1JKGhS5QrmjwWhwHgEhHD-NyjRekBejQIrDrMkzrJRhoKOTVGhi_en6TnCceov80yBTh8WR6ikXArXBBdqbfiFB1U2meHmPJ667gVLfm0SX-4SL1YBkFih3ioVEEiQj6CKw5ttEsfNeI_1UAjHraBGbDhrKAwu9164Sk-FKGxC1q7Tet0Q/w640-h376/2026-06-30%2016_05_39-Android%20Device.png" },
kolindros: { title: "Ιστορικός Κολινδρός 🏘️", desc: "Σημαντικό κέντρο του Ελληνισμού στα χρόνια της Τουρκοκρατίας και πρωταγωνιστής στους αγώνες για την απελευθέρωση της Μακεδονίας. Τα πετρόχτιστα αρχοντικά του μαρτυρούν τον πλούτο και το ένδοξο παρελθόν του.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjKVJtPMyhHNlIrbropauNj9NK6yDFxC-V6oG_Ob0Acu-6H4MHga7PYjs85UsxVgkP3isri_4ZaqVz-i9EucXgjvQ4czA6fI2yZDY1o6GXmwKXYDt9GmEC8SlhCZpIA0JqytostbMyu3bUaeTU4iowtB0AsKGnCeFzCG3BqER5g-x_D7YdjcTSH9FI4GTk/w640-h532/2026-06-30%2016_10_38-kwdikes%20-%20%CE%95%CE%BE%CE%B5%CF%81%CE%B5%CF%8D%CE%BD%CE%B7%CF%83%CE%B7%20%CE%B1%CF%81%CF%87%CE%B5%CE%AF%CF%89%CE%BD.png" },
korinos_tombs: { title: "Μακεδονικοί Τάφοι Κορινού🏺", desc: "Εντυπωσιακά ταφικά μνημεία του 4ου αιώνα π.Χ. που μας ταξιδεύουν στην εποχή των αρχαίων Μακεδόνων βασιλιάδων. Μια αληθινή μηχανή του χρόνου!", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEinDZxZS5g5Nf-cmEyudZb-uSTwZegYoJoUa-h8MvnKuYm7XFFbvVdqPN8VfCfdcNIv7XlCj191LySgFwEg8lKzIyK4JrqQUhs8yCtNQ9vmcCzwAQDcNBD4lFyV9PzXMPGlk3U5k31PR0qIuN3tBPY1YpNB_oG1jexLBu49P3wzVq07Z0AnfTelCDIVZ-Q/s615/2026-06-30%2016_12_35-Android%20Device.png" },
    pydna: { title: "Αρχαία Πύδνα 🏺", desc: "Εδώ γράφτηκε τεράστιο κεφάλαιο ιστορίας, καθώς η μάχη του 168 π.Χ. σήμανε την πτώση της Μακεδονίας στους Ρωμαίους. Σήμερα σώζονται βυζαντινά ερείπια.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiDtGd8o7_revGOl7l7Y2-wPNNkay6ZZcWeqQ18zBX4M-oWkEPtJ4QPeWqzylU0arYPrkvdMHU93hGBqoBM1fBGHb0waXmArWbnqd1q4omLvoqLHajeX6nREdSAX2DM9sUxrhd_p-yaR9UdU0RXaz6qJOpJ0JkXqxhO6-0hOHwMqzJEp8sY7H6EjlB3K_g/w640-h470/2026-06-30%2016_13_57-Android%20Device.png" },
    leivithra: { title: "Αρχαιολογικός Χώρος Λειβήθρων🎶", desc: "Αρχαία πόλη στενά συνδεδεμένη με τον μυθικό Ορφέα και τις μούσες. Προσφέρει στον ταξιδιώτη σπουδαία αρχαιολογικά κατάλοιπα στους πρόποδες του Ολύμπου.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhyXu9HYTSskMZYn1EWS_4-58_q0Rmdgkc-eMToIG5gWeNbsPQyumrqZmbNmVzQi5BgQsHUvIVamkHcat19zmlLw7_r44aIrV57EIEs6P7GEGuMM-aqVBHaEju3dp63DVrGysKMsukgqfuuoy5Zca6Yxr_VOYZKflF5f_vrX4jlW_qqIbx1ZJkl4wS9e6Q/s640/2026-06-30%2016_17_17-Android%20Device.png" },
    
    monastery: { title: "Μονή Αγ. Διονυσίου εν Ολύμπω⛪", desc: "Ιστορικό και επιβλητικό μοναστήρι του 16ου αιώνα, φωλιασμένο στο εντυπωσιακό φαράγγι του Ενιπέα. Παραμένει ένας ιερός τόπος πνευματικής σημασίας.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiXBKcu2xaBgGh2KPJ7xUGgzRsPErOvV-JPDwsyiR1Ze1cvHIH5SrkK7rLPDpFWd54jg8IaIB5wIJIA7hpabo_eAQxwc33X5we5QGSlSIwZHkXPgOumzDvkwMkhCVGSSCfM-XvD7ob6b-LXjUawK3EepfPXS1wBbQvvl_Glj2HtGdHh3g2Tn16pRYk6bx8/w640-h416/2026-06-30%2016_41_56-EON%20TV.png" },
    kountouriotissa: { title: "Μονή Οσίου Εφραίμ & Παναγίας⛪", desc: "Η Μονή Οσίου Εφραίμ και ο βυζαντινός ναός της Παναγίας Θεοτόκου αποτελούν δύο θρησκευτικά μνημεία στην Κονταριώτισσα. Το μοναστήρι ξεχωρίζει για την αγιορειτική του αρχιτεκτονική, ενώ ο ναός της Παναγίας εντυπωσιάζει με την κατανυκτική ατμόσφαιρα.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEicx45xiGPn8RbdOQk727-em0UKndqjum7zP7yTYB7GaGQa61k78KY8rwEIyV0cBAZNN3pgIdG4fjc67qB3Ifqn5CKFPMtO1JZbiIRYy1-Q7AHb1LslWsYsDtvhzwDDBzgTc2HDhqAV8smG9spaVa5OYwyMNW6bW1MLggMZVcpegFWWedwhKk_EUhwyxLY/w640-h408/2026-06-30%2016_43_41-Android%20Device.png" },
dion_museum: { title: "Αρχαίο Δίον🏺", desc: "Στο Δίον, την ιερή πόλη των Μακεδόνων, το Αρχαιολογικό Πάρκο και το ελληνιστικό θέατρο ενώνονται αρμονικά με το Μουσείο, όπου δεσπόζουν ανεκτίμητοι θησαυροί, όπως η περίφημη αρχαία ύδραυλις, το αρχαιότερο πληκτροφόρο όργανο.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjnHD9sB6QuhAKcvVSKTzcYXKyWwNgmT-6504WkydaZdpgai8PpejwtGd5QpS873v0f7xEACzqwYk2gZZOWhkfMDhdQ4812Wg8I8t4H6sUHiYvuEBMRd_X11fqevb44hjvGvpSv3f2GkRcNdeKXLn6NeTKIl_PqItkMBBkokVkq16rX4qS0VmA-zTduTJA/w640-h410/2026-06-30%2016_45_15-Android%20Device.png" },
    olympus_center: { title: "Κέντρο Ολύμπου και Ναυτική Παράδοση⛰️", desc: "Στο Λιτόχωρο, το βουνό συνυπάρχει με τη ναυτική ιστορία. Το Κέντρο Δρυμού Ολύμπου αναδεικνύει την βιοποικιλότητα μέσα από τρισδιάστατες προβολές και το Ναυτικό Μουσείο αφηγείται τη σχέση των κατοίκων με τη θάλασσα.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhdzE8hJJRpndwER3Y3t2_QYeAkt2no58rLHeE1NjIIWGZkIK_8r6g5rej4oJF20xqbxg0HiSOJruSWIST8ekE0B366xcx0JiCRs19CyJZHFdzkx77ZGAlDLm-IhG3HT10g1oGgYcJjTdt4dSFmS_MR5WPHQUNuG_o4kholkVsJPj2m3gVCWTral37ijiA/w640-h378/2026-06-30%2016_49_45-Android%20Device.png" },
    olympus: { title: "Εθνικός Δρυμός Ολύμπου🏔️", desc: "Το μυθικό βουνό των δώδεκα θεών. Με την ψηλότερη κορυφή, σπάνια χλωρίδα και πλούσια πανίδα, προσελκύει χιλιάδες ορειβάτες παγκοσμίως.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhNeyVkBIsDJs0On_PzqTbaDQYMMsjQ_OsButzrheerUom30edZhMuXQx540ZSY6wTFj6h-1p-HQtWH4sMqly5G6RQriVACeuy-R5SOudFx6n7h6LBMQ6BE-lrjm7fqW3uxeBZwZepJU1v-wOWayhq06pTWgFGhrWe_t0djyRrsFQ5VDXO0yH3bQjrlsOU/w640-h420/2026-06-30%2016_49_19-Android%20Device.png" },
    alyki: { title: "Υδροβιότοπος Αλυκής Κίτρους🦩", desc: "Μια σπάνια λιμνοθάλασσα και πολύτιμος οικολογικός παράδεισος. Αποτελεί καταφύγιο για τα ροζ φλαμίνγκο και εκατοντάδες άλλα πουλιά.Εκεί παράγεται «ο λευκός χρυσός», το αλάτι που συλλέγεται είναι εξαιρετικής ποιότητας", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEij8lMjSU7lUma2uzroNR74NevHqbUOph4YbDdujFH309sTjDns8VPZE45rbPaaCniXuynBhsInYtu63WoJPznI6gc_h-mK3HCz26xqY5tBXhyn-uouPT3o6JgAj-PbFCZ43Ioo6bgYQGkAauyHK1ioDIafRKwwubV9T5n8CXsRUryLzb2ljOCrw9SR7hc/w640-h412/2026-06-30%2016_53_19-Android%20Device.png" },
    enipeas: { title: "Φαράγγι του Ενιπέα🌊", desc: "Μαγευτική διαδρομή πεζοπορίας στις καταπράσινες πλαγιές του Ολύμπου, γεμάτη ξύλινες γέφυρες, εντυπωσιακές φυσικές βάθρες και πυκνή βλάστηση.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhVAwrgGUdYslzA01rCiNo6PHzYtSEUaOz9sqXk7z2D60cFmLf6z9ox9T3aEFrRRTsQtsp8a3BOk1IbRaX_emA0ti9Fqx9wVD4OMe7e_kUZZ1PbFB7VTXLNO7OtL6PDU4cg3cVdrw_N5XfiNBllRyJS9nFpzz4BPuAtTPl6d3GmNdsvCVXF0MBPOfy36cs/w542-h640/2026-06-30%2016_58_04-Android%20Device.png" },
    orlias: { title: "Καταρράκτες του Ορλιά 💦", desc: "Ένα κρυμμένο μυστικό της Πιερίας. Τα ορμητικά νερά σχηματίζουν φυσικές, σμαραγδένιες πισίνες, ιδανικές για δροσερές καλοκαιρινές βουτιές.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjUqRRRK6qYJVgopSJx32T6K4_1hKv_FCpR9qdscSmMkOhkOuuYTyDWmZO3if1vjjw-Qy89xMf3iQN9vHJ_kWQfmIJeRPBuOFUd_tTe_btmnAF-ORoWV7QwwXHvX69dE-dM-n1NA6U1mj6k-UvnMSplr97ND2wWTNRUx1Fc5wrwTs6DIC6W8JkBEDx6NzY/w640-h490/2026-06-30%2016_59_43-Android%20Device.png" },
    agia_triada: { title: "Ρέμα Αγίας Τριάδας🌲", desc: "Κοντά στη γραφική Βροντού, η πανέμορφη ορεινή τοποθεσία μαγεύει τους περιπατητές. Μικροί καταρράκτες, παραδοσιακά γεφυράκια και πυκνή βλάστηση.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjyC48eGSwc_vUHzpc9JTZkp6FtosstjjUOCGaPXBXOFbqfBA61XzZYX6yHBzTrRsNrMpeHuCU5VXmXv4O3K3vElhWIjijc9HNiAe-4YxSzfeQBeLMIuJpODN2qOJlA5i-Wr8YXQ2NuCU7Vi9ndEKe-J97Y8GCMNMWPrmlQR7EldXflaysg7TkaTh3WR9Y/w640-h364/2026-06-30%2017_01_31-Android%20Device.png" },
    poroi: { title: "Παλαιός Παντελεήμονας 🍂", desc: "Ο Παλαιός Παντελεήμονας αναγεννήθηκε τη δεκαετία του 1980 και μετατράπηκε σε έναν από τους πιο δημοφιλείς παραδοσιακούς οικισμούς της Ελλάδας, κρυμμένος στα δάση του Κάτω Ολύμπου.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjCQbwN2fc3sHXq8snaHAnQBtAo1yicB7T0If5cT6modOVSfDVcgpgZJ88feVjpLo8EnMFG_i4yxrIoL5FqJaN8qTUqH8s3atZkJNF10cs2PmI8RGVlfX_4AIByB5Jj6T-RwYoLrdudmf3cItP5IV1klqg3Jb9RytfkQ73dkgSvNk5v_raIjsaF4T2cZxg/w520-h640/2026-06-30%2020_57_34-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
    elatochori: { title: "Ελατοχώρι & Χιονοδρομικό ⛷️", desc: "Ο πιο γνωστός χειμερινός προορισμός της περιοχής. Το χιονοδρομικό κέντρο προσφέρει σύγχρονες εγκαταστάσεις, ενώ το διπλανό χωριό εξαιρετικούς ξενώνες.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjAGhI1UW6aT9PBsHvV9g3s3w1oBqtCGw8B2Yw9ZCgO5am1PiIftpPVtZXEVxQijSD6roxptvH1ktjPGNAfuOt_8LYOkm32gGwHNrV1f7ZyAupfgsKln7Sd0vxxm54OAwcfnZtvfyhI-kJZ5UAXrG980sfIZpFkiBy2181m8ky-gkiAU1kqovjCdAwE8aY/w640-h384/2026-06-30%2017_05_54-Android%20Device.png" },
methoni: { title: "Αρχαία Μεθώνη 📜", desc: "Σημαντικό αρχαίο λιμάνι και σπουδαία αποικία. Ήξερες ότι εδώ βρέθηκε ένα από τα αρχαιότερα δείγματα ελληνικής γραφής; Ένα πραγματικό μάθημα ιστορίας!", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhKYfrgBdlcho8ebyUdkigZtrE4tskghhyERVnk31DhmtNi5bF4aiFIqoGB_YC-2WKVHMnWoAQGpnCuRoQcimE6Ejz55tvVafzEzEnhXWAkp5ZzXgaX6x5CzZFsRWOLgfg8xp91jTFOUgYy5yGRbxLqYju3mYgoCz_2uxpgs4Vli0zLsauIxxxcVXRuLEs/w534-h640/2026-06-30%2017_07_47-Android%20Device.png" },
platanodasos: { 
  title: "Πλατανόδασος Νεοκαισάρειας 🌳", 
  desc: "Μια καταπράσινη όαση στις όχθες του ποταμού Μαυρονέρι. Με τα αιωνόβια πλατάνια να προσφέρουν πλούσια σκιά και το κελάρυσμα των νερών να δημιουργεί μια γαλήνια ατμόσφαιρα.", 
  img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi0R3mFFPGGJEQYf0l89BD2YGxAKszT0XtXgwsPBXcYH6_HIoL0qwimClwbKbWM2r8tlU8vDukW10hvUkISWpF3vlNN6LJLU69pqd_6-rlpWXMDDUs323WUzPlDUZtzgjR_sIKvDLesIsVv8uhUc-FXrJBNZOwIn2C2Z0Z1nsP86DoodzoOlwoiqWq0lwI/w640-h470/2026-06-30%2018_44_13-Android%20Device.png" 
},
    katerini_park: { title: "Πάρκο Κατερίνης☀️", desc: "Τεράστιος καταπράσινος πνεύμονας δροσιάς στην καρδιά της πόλης. Με ψηλά δέντρα, τεχνητές λίμνες και προσεγμένα σκιερά μονοπάτια.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjrGaYwYftc2flI1GrTXXtgBakKzr15uJPnDhhSOnUwUZHdJ-9ZhXuS0vTMreu5c1kyzHFZ0jgGCzkEtE9L9dre8GMZTdreZYRqlFNBa63pfjXPOnU-4r0OkZYV-hA2iUDZ5PMCydBrLoAvykCIgq_-EjMm6fG0k1WSXhtOGd4oD5stvw9R70AhP9iiJFs/w640-h406/2026-06-30%2017_08_47-Android%20Device.png" },
    olympiaki_akti: { title: "Παραλία Ολυμπιακής Ακτής 🏖️", desc: "Τεράστια, φωτεινή αμμώδης ακτογραμμή. Οργανωμένη με δεκάδες τουριστικές υποδομές, αποτελεί το κορυφαίο και ασφαλές καλοκαιρινό θέρετρο.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEj5L1DirmgkiB-usKfaFQ3_4S-BMgUpKka4iVInG_H_QUrh6ne0XUhyMyrUl-0NBeByHi0AK9slHGJlErVtV1UdnrXO_53tC4An1yuQj1PensV34GBrlaSPGWRyaID6e6EeiWQvl6OB7Y2JSG7KEA0xeCS2OZ5g8v4QFGM0Up7LTzzvp3yPF-arUJRD8XU/w640-h336/2026-07-01%2016_23_59-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
mythic_pieriades: { 
    title: "Οι 9 Πιερίδες Κόρες 🦅", 
    desc: "Κάποτε, 9 πριγκίπισσες προκάλεσαν τις Μούσες σε διαγωνισμό τραγουδιού. Ηττήθηκαν και μεταμορφώθηκαν σε φλύαρες κίσσες! Άκουσες κανένα πουλί να σου μιλάει ανάμεσα στα έλατα;", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjfmsEbCVx7kX7Ngk3GU2wQs8HBY4ZTmDNxUojcUSaH0k6KEcF-FqM6i4aLfskVDlIDSpnLKJssSjBc6wFRseb8bhYgzqxmJcUlDEjhSQ8eNTVwNMHKOavRj6WDitV36-x42q2xdo0z4yxk05-Rw3Hfaz5dy9PNaBewP3Q_bzxSrn5yPRKWZZ8DfFUvxEA/w640-h350/Gemini_Generated_Image_s9nfsss9nfsss9nf.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783174219/jos_pursuit-magpie-singing-before-being-chased-away-by-a-currawong-259192_lnxsr1.mp3" 
  },
  mythic_orpheus: { 
    title: "Ο Τάφος του Ορφέα 🎶", 
    desc: "Εδώ στα Λείβηθρα αναπαύεται ο μεγαλύτερος μουσικός της αρχαιότητας. Λένε πως τα αηδόνια σε αυτόν τον τόπο κελαηδούν πιο γλυκά από οπουδήποτε αλλού στον κόσμο...", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhCNza0BQWEDPQHRwk1LVss_2lhyn7fRAbiFeCSPWp9JR8VvJqXNQsuTY6SfrrQ3gX6xtxnVtu74y0QWKfgxt1Tt5Ps14iZ16mWapr0m7ZUT6AUUD6Lfxycc2kgI3th0mCNTK3qApKG9erQ0ni6cjHAeXNwel2cW-LRm-h3_OxCMu2YXVaaxMSJYe1FD8Y/w640-h350/Gemini_Generated_Image_x3uwktx3uwktx3uw.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783174072/freesound_community-harp-flourish-6251_w6drgg.mp3" 
  },
  mythic_helikon: { 
    title: "Ο Ποταμός που Κρύφτηκε 💦", 
    desc: "Όταν οι Μαινάδες έψαξαν να πλύνουν τα χέρια τους, ο ποταμός Ελικώνας τρόμαξε τόσο που «βούτηξε» στα έγκατα της γης για να κρυφτεί, βγαίνοντας ξανά χιλιόμετρα μακριά, στο Δίον!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjSKyDnjTLiksGOayf3pGAkX7nZjZftQ8K19sTGdvwQ9dEwuEIxIjXa-WY0SkmkooebKjVtYq2SMBFMlbTZsvoZOIK6kSOf3Vqdih10fVyMM8TSPZeDDzlMB05j-_o98GvZ05B_7jYfSDJSGwrfFU8zcFCHM_Ma_xVMebEYJPn0PsAClixG6uLQ-Uxt-XA/w640-h350/Gemini_Generated_Image_y1kerwy1kerwy1ke.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783175418/mix_04s_audio-joiner.com_1_sulpna.mp3" 
  },
  mythic_enipeas: { 
    title: "Ο Θεός Ενιπέας 🔱", 
    desc: "Ο πιο όμορφος ποτάμιος θεός. Ο Ποσειδώνας ζήλεψε την ομορφιά του και πήρε τη μορφή του για να κλέψει την καρδιά μιας πανέμορφης θνητής στα νερά του φαραγγιού.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhW0Oyx7sP-ijXbKnjxxuGuQbLfRsTXv2q6bt9oOl0QmVDsYZRnaxTB_HYCAsZ24hrf8_vQhlDtno0li7JZMYD9wX3Gv9ytsxrpjAkttrv_v9hZnIVBYyQWNDUzJ9BuHpJSVWKm7dN4LEabAACrA7dX1_ItwtdtOfHpo-seP-w9Esff_NMSqHrdt4nfJPY/w640-h350/Gemini_Generated_Image_lvscgelvscgelvsc.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783175418/mix_04s_audio-joiner.com_1_sulpna.mp3" 
  },
  mythic_isis: { 
    title: "Το Ιερό της Ίσιδας 🪷", 
    desc: "Μια θεά από τη μακρινή Αίγυπτο ταξίδεψε ως την Πιερία! Το μυστικό ιερό της βρέθηκε βυθισμένο μέσα στα νερά και τη λάσπη του ποταμού στο αρχαίο Δίον.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgh6ea6nrAQW4YG9fFUnqR1RdTspLyJizPpNNUwd9I-CRTuqExrid0DAh2kOUe43XFdj0U5WxoBuuq5Q-ztDT5ktOHvglAqipMGrLo2jErqtcGj1S_LKV1yILJ__oYLrRHuVJ0R5D7Q_qrVKFii3i_ksEyamsvUAbV45gkNvRLiprTdjWic6Tfs0_DnDlg/w640-h350/Gemini_Generated_Image_6lhrba6lhrba6lhr.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783175817/mix_05s_audio-joiner.com_gdsgdc.mp3" 
  },
  mythic_zeus: { 
    title: "Ο Θρόνος του Δία ⚡", 
    desc: "Στο ψηλότερο σημείο, το «Στεφάνι», καθόταν ο αρχηγός των θεών και έριχνε τους κεραυνούς του. Ακόμα και σήμερα, οι καταιγίδες εδώ είναι τρομακτικές!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEj2Sn3zeE_n-7XycM3CRfXtLtoy3HiBeEdWC-Frzl9qQcCMG74a6WXZZ1U9EwrrVqFje5IIDakrdUA32EXeJqQcncHkedXlMbTYB3p-HhQr3bhnVcrqVl4ShrD4hKbHtNXgqUvRYtY9qrbea9g1AAwbTsQHSUs2NOOge1wB99q7QTzfLIWI6E3M-SxQngM/w640-h350/Gemini_Generated_Image_3yxw9o3yxw9o3yxw.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783171940/u_q2hb2391vb-thunder-clap-521194_mnspb7.mp3"  
  },
mythic_muses: { 
    title: "Η Γέννηση των Μουσών 🎵", 
    desc: "Στις σκιερές πλαγιές των Πιερίων Ορέων, η Μνημοσύνη γέννησε τις 9 Μούσες. Από εδώ, οι προστάτιδες των τεχνών ξεκινούσαν για να γεμίσουν με τις μελωδίες τους τον Όλυμπο!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjZl_mD67_ctQIBrX6GakEyylDUG51sCwLKTlfwSk20syzA1LohHqr75pwRG6ZGI77jiYs1NYJNuZ73eaclxtKdWIBUIsnXZ1k8Kmu81aB5eQLG2HJbzJkLwpdUrizl7et7Rg5huXRbBuo_Q1uEX2UZiIw2TBnkxgzpJg72fEPXOT-6M05-eqBMOgIUtGU/w640-h350/Gemini_Generated_Image_qcwj5cqcwj5cqcwj.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783175981/universfield-magic-spell-278824_ngpnux.mp3" 
  },
  mythic_heracles: { 
    title: "Το Αρχαίο Ηράκλειο 🦁", 
    desc: "Κάτω από το σημερινό Κάστρο του Πλαταμώνα βρισκόταν μια αρχαία πόλη αφιερωμένη στον Ηρακλή! Ο μύθος λέει πως ο δυνατότερος των ηρώων προστάτευε αυτό το πέρασμα.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEitIedoNSgqKtXUvAPJS1rSNqL0gPEjpyATgUPHJGObuZzNQ4iqqV2unByGCsYs2IKcjQOVmvEN2Ho1eaR__sXXD3PmHgnrGJEIfeyfVY4oGCgV_XVf_x3IBiFf1aVnZ9bn0iE3UGrR3GqVS3rO7blG5LFawcZUs22-UP4c1IVXpi1Z6r2WtZMK3EE_OiQ/w640-h350/Gemini_Generated_Image_kg8lfukg8lfukg8l.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783173917/daviddumaisaudio-sword-slash-with-metal-shield-impact-185433_fzvi95.mp3" 
  },
  mythic_asklepios: { 
    title: "Τα Όνειρα του Ασκληπιού 🐍", 
    desc: "Στο ιερό του Ασκληπιού στο Δίον, οι άρρωστοι κοιμούνταν μέσα στον ναό («εγκοίμησις»). Πίστευαν πως ο θεός της ιατρικής θα τους επισκεφτεί στο όνειρό τους για να τους γιατρέψει!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEj6qNpcD1FzZg3R1csbn6gcTqHYQEzXGJ6SgYa5r6vNbk_qzmyNA1GKqUO8tWTCYBoJhYOxv8SZojbX8j2n_qIB9F4qsiuXULmF_rSWYLwlvEjjPhGIXo31p3vR06dKce6D4x4ruXtmhlWX9Ysl02oITljLkbixerEwtNR4rbdDPTPu4BrjPKPCwXg941M/w640-h350/Gemini_Generated_Image_lkdga0lkdga0lkdg.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783174818/freesound_community-wind-chimes-37762_wvnzf0.mp3"  
  },
  mythic_hades: { 
    title: "Πύλες για τον Άδη 🏛️", 
    desc: "Οι εντυπωσιακοί, σκοτεινοί Μακεδονικοί τάφοι (όπως στον Κορινό) θεωρούνταν από τους αρχαίους ως το κατώφλι για το βασίλειο του Κάτω Κόσμου και της Περσεφόνης.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjTGagLFh5-CE4K4Tr8LGf6qrm0euHuj4qVSusobl2Vn1QyJcheZvNwdjhVtcGj09Am3av7Ue-Xs6-QTrGqHcHrJUlXDapJJ-IIxAa31mfgNiQtWVaDoMKGvY18L8bN67TTK3656mYYdJWcAW3SqHXaS3Ab9v9IxYYKZU2mKvbTgBVnHVvIGeEXEfCmth0/w640-h350/Gemini_Generated_Image_jl987zjl987zjl98.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783173728/freesound_community-stones-falling-6375_nxtfhg.mp3"  
  },
  mythic_demeter: { 
    title: "Το Δάκρυ της Δήμητρας 🌾", 
    desc: "Ένα από τα παλαιότερα ιερά του Δίου ανήκε στη θεά Δήμητρα. Οι αρχαίοι της άφηναν προσφορές για να έχουν καλή σοδειά, ελπίζοντας να ξεχάσει τη λύπη της για την κόρη της.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi7Jf3okrs0pztRr2J5FszPXQgTraGdii7seLA5CN4ReoqHZd4Ox01CgfJxEX6XoyMKmqEOxxHIUaphopXaf8sd-Iv4SJZ8Cmf8sY3laTA46vxTEnarmBeVkawYez2SkSeeFRHws2lCS19OrHMM7h1aVXkmNuLbwpKwjlsFrKxVL9B7H4NKI45CXxOsrtg/w640-h350/Gemini_Generated_Image_xtizrjxtizrjxtiz.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783175020/mix_10s_audio-joiner.com_flxnej.mp3" 
  },
mythic_pydna_fate: { 
    title: "Το Πεδίο της Μοίρας ⚔️", 
    desc: "Εδώ η γη σείστηκε από τα βήματα των λεγεώνων. Λένε πως η Πύδνα είναι ο τόπος όπου η μοίρα της Μακεδονίας άλλαξε για πάντα σε μια νύχτα.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgS2L4YdQ1ipcfVhZqv3Qxtobw8ZAwbgSoPWZJgCzWnHrCS3RZkXdghoJPvg1VA1ElVCBZyIRLXI_x357N9xHFlPON9Tp7KqYHd1IF5ShZm-jljYoPfRs90voZmuc8pn8OkgxVPNv-H3PAkvo2J8_O0D1icN-W0NmbU5Sc9Io459OUqWzBVqTXV5-SnmzM/w640-h358/Gemini_Generated_Image_8ru2u08ru2u08ru2.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783176093/freesound_community-war-drum-loop-103870_yirtm1.mp3"  
  },
mythic_methoni_alphabet: { title: "Το Δώρο των Γραμμάτων ✍️", desc: "Στη Μεθώνη βρέθηκαν τα αρχαιότερα δείγματα γραφής. Ήταν δώρο των Θεών για να μην ξεχάσουμε ποτέ την ιστορία μας", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgaYA4WQ_fMIDhb-ziFo3X_cnwzc8RzaOmklpyYbBsC01NjU3qyAnGPWEoLP3MpY3ZARfvAawzkHHYGJ8Tr0JZSIuhyphenhyphengfqJzbUtZEK-PbJXiHgPVFz_ltjQ253I43gcMf-4dvJhXMRwEVC3t2RqqkRs2ropR2I9KcU2i1I5BuV8PQKmKyJtTZxdcJJ0QXU/w640-h350/Gemini_Generated_Image_g2fe3wg2fe3wg2fe.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783175137/mix_04s_audio-joiner.com_zg0rwz.mp3" },
  mythic_posidon_salt: { title: "Ο Λευκός Χρυσός του Ποσειδώνα 🧂", desc: "Το αλάτι της Αλυκής ήταν ιερό. Πίστευαν πως ο Ποσειδώνας το χάρισε στην περιοχή για να προστατεύει τα σπίτια από το κακό.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhNn_d-cPO_KOcwC_v9CZ2VMi8LYg1NY5CzDCq_9aBwCp4xqbDEgZ34ujgk-Bmh2z9ke0XWrPsN1q8E1xJmNjdN8lEYDY-W5zCBMW4oab3VEt7weAztcCgPRSfZa4EpCetgeNZTsVUiJXo63MoDmdDYrkuSc7fTlGSM7mMJ09EVAHx77ffaSmD6xo-LIs8/w640-h350/Gemini_Generated_Image_wbd4w8wbd4w8wbd4.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783176598/mix_10s_audio-joiner.com_1_hnkn2i.mp3" },
  mythic_aeolus: { title: "Οι Άνεμοι του Κολινδρού 🌬️", desc: "Εδώ ο Αίολος είχε ένα από τα περάσματά του. Οι κάτοικοι έφτιαχναν φυλαχτά για να τιθασεύουν τους ανέμους.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEigVE88i3D7Ak5QEMO-WH9ECmjBlGSGFxmCVGKDgBqg2RZSWHkQaBeTtm8jLFBagqDh6_WsyJnYLiG9ci94b7jao8R3KBqr0ABwngbZ8SB_oMHmBGnrZSK_k_WwJT62-JrmP_K9-cCkjz2z2fPWqWvQTk_oDpfcr_WHvdTwR9VPwmhYuEsePXU3PjUw1J4/w640-h350/Gemini_Generated_Image_s359mls359mls359.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783172069/dragon-studio-wind-gust-386158_kxtpiq.mp3" },
  mythic_cheiron: { title: "Το Σπήλαιο του Χείρωνα 🐴", desc: "Ο σοφότερος Κένταυρος δίδασκε εδώ ιατρική. Ίσως τα ίχνη του να είναι ακόμα κρυμμένα στα βαθιά των φαραγγιών.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh46grTG3tqJrqTQKeXrUnPqYyUwAquOZ8-QBrPF962lDt_4Ter9t4jUzdaVB5iywmoRnql1lrkCmt96oaoTBJecHdm1ynWcEBUW2UYmVTXtcWVWuYEzgMODimmDL9se-bzN9cJ5MtkRzlCTOikjv-FOb0uBKtyYzQ42-XIJp-cJwtRj-Es1xTpC5aeuao/w640-h358/Gemini_Generated_Image_wa9n4owa9n4owa9n.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783175252/universfield-horse-123782_hmq245.mp3" },
mythic_typhon: { 
    title: "Ο Τρομερός Τυφωέας 🌋", 
    desc: "Το πιο τρομακτικό τέρας της μυθολογίας! Είχε εκατό κεφάλια δράκου και προσπάθησε να γκρεμίσει τον Όλυμπο. Ο Δίας τον πολέμησε ρίχνοντας αμέτρητους κεραυνούς που έκαναν τα βουνά της Πιερίας να τρέμουν!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgDxnbAmjv2LbsoBMtx4mIuQcukNLDuqBYLx-hAHtE7EP8aTCY6Q81rKTlKgOHvWqiuGnRc0rLY2YNv_lLzHdCrMbHxVJurlydoptkRAE9HsfZhI0TeIkXzsOOcZK2eFuHswuLX-A737Uyk_YrYhq9CKgHxHg0L2bz9ggvmuOgEVeReMsJzV2XjqMxPVZk/w640-h350/Gemini_Generated_Image_bvpxjabvpxjabvpx.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783171325/dragon-studio-monster-growl-376892_posw7h.mp3"
  },
  mythic_aloadae: { 
    title: "Οι Αλωάδες Γίγαντες 🪨", 
    desc: "Ο Ώτος και ο Εφιάλτης ήταν δύο τεράστια αδέρφια που μεγάλωναν ασταμάτητα. Θέλησαν να βάλουν τα βουνά το ένα πάνω στο άλλο για να φτάσουν τον ουρανό και να πολεμήσουν τους θεούς!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiR0Sz1mdejenD3_5CeC6zPufu4C2JXlS7DVggJvfrKikA6Rm-JKScmF7r3G8Ch3bcFI6V2D13b7EvsOGmtXP3bL5NLlha3urIxcuHd9PwdYvQOUupqZjc8CCflBEJPQRu2yu5gYAtnuMCAu8lPDZDhMC72RMz6bnMgvpDQcjhOY_4hS0M8-5Yc13KUYpU/w640-h350/Gemini_Generated_Image_niv039niv039niv0.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783171793/dragon-studio-colossal-footsteps-467495_aslmo5.mp3"  
  },
  mythic_lions: { 
    title: "Οι Λέοντες του Βορρά 🦁", 
    desc: "Δεν είναι μόνο μύθος! Στην αρχαιότητα, τα πυκνά δάση της Μακεδονίας ήταν γεμάτα από τεράστια, άγρια λιοντάρια. Ακόμα και ο στρατός του Ξέρξη τρόμαξε όταν του επιτέθηκαν τη νύχτα!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgX3MCN29GQY_VmE_SEN34oBdalwvXL5O_q9L547ifXB5x6kpl19EyNq-ifVDb1yHvtpclvxMyXJe1OJoZsQOGSN_yoWEtfDMWn1Q60HMEd2yp25-yAI65_aLAtvxaRLx614KXFVPfplNwyvoKp0PZkZOS0meRaoFN3S_s7Q-JqEX4g863gbnf40YRLkHA/w640-h350/Gemini_Generated_Image_urbdjourbdjourbd.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783171473/soundzee-lion-snarl-growl-354324_y8izrp.mp3" 
  },
  mythic_cetus: { 
    title: "Το Κήτος του Ποσειδώνα 🐉", 
    desc: "Ένα γιγάντιο, δρακοντόμορφο τέρας της θάλασσας! Ο θεός Ποσειδώνας το έστειλε από τα βάθη του πελάγους για να τιμωρήσει τους ανθρώπους. Πρόσεχε όταν ταξιδεύεις με τη βάρκα σου στα ανοιχτά!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgaWqm5FBMJaQQjl9tI5yaYsjYg10ll-FbH7CgP9DS5Jrr86228s8hm65u_2eWwE8j93H-XTExMHzg0LAc2Mp_jHpEtMzn5KhedTknLq0TrksdGqsJmODAgFZxj_jAnNJyap1OWfhiaQHIxAbaKmCBck9kFBcxYy0NeYogTVrbUHdDt_g_oHLBdlqi19OU/w640-h358/Gemini_Generated_Image_gddlpigddlpigddl.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783171210/dragon-studio-deep-sea-monster-roar-329857_fkjshx.mp3" 
  }, // --- ΟΙΚΟΛΟΓΙΚΟ LAYER ---
  eco_agriogido: { 
    title: "Αγριόγιδο του Ολύμπου 🐐", 
    desc: "Ο ακροβάτης του βουνού! Έχει ειδικές οπλές που δεν γλιστράνε, επιτρέποντάς του να τρέχει σε γκρεμούς που ζαλίζουν. Τον χειμώνα τα αρσενικά κάνουν τρομερές μάχες!", 
    img: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Rupicapra_rupicapra_balcanica%2C_Olympus.jpg/400px-Rupicapra_rupicapra_balcanica%2C_Olympus.jpg",
    sound: "" 
  },
  nature_deer: { 
    title: "Ζαρκάδι 🦌", 
    desc: "Ο κρυφός κάτοικος του δάσους. Τον χειμώνα το τρίχωμά του γίνεται γκρι για να κρύβεται, ενώ το καλοκαίρι παίρνει ένα φωτεινό κοκκινωπό χρώμα.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhSmZDnn36Woq9AAbPTulQfqGHg5gsxHGJRj0-3AZmh1AJgSxr3THaZFBUexrztII0RCBsqJJWnsy_m8Pnk0yiej_u24a_TuZsUMQHbUedTtTVtx5pguITGVMAHjyjSWDGHywv6KrlDFupnmqKdz-nvC4gOtcf7GFxgHtyru0OREbgiK-4pE8CUXbpbvQE/s476/2026-07-04%2018_58_23-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" 
  },
  eco_aetos: { 
    title: "Χρυσαετός 🦅", 
    desc: "Ο βασιλιάς των ουρανών. Έχει τόσο δυνατή όραση που μπορεί να εντοπίσει ένα μικρό ποντίκι από χιλιόμετρα μακριά ενώ πετάει πάνω από τα Πιέρια!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhiI7xIbJyALe202DFxAfBnluqTW7xrFq4k9vaFv_l9svMvJTeO6vPHRR98PRxNGH9YEMRAjvENBXiS5m7qpa2HrlAO7_bgM6mIxhWa2dCsgDEAX84PdsySby8A3xPewXjQm3Rom_o9mfAQwMCD7vrUGEdcxmAV6YytwJu9meR3i9V7zfJK8-Izu2aDjWM/s320/2026-07-04%2018_59_34-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" 
  },
  eco_giankea: { 
    title: "Γιάνκεα (Jankaea) 🌸", 
    desc: "Ένα λουλούδι-επιζών! Φυτρώνει μόνο στον Όλυμπο και πουθενά αλλού στον κόσμο, επιβιώνοντας στις σκιερές ρωγμές των βράχων από την Εποχή των Παγετώνων.", 
    img: "https://cdn.skai.gr/sites/default/files/styles/style_800x600/public/articles/2015m/jankaea-heldreichii.-2.jpg.webp", 
    sound: "" 
  },
  eco_dryokolaptis: { 
    title: "Μαύρος Δρυοκολάπτης 🐦", 
    desc: "Ο μαραγκός του δάσους. Χτυπάει το ράμφος του στους κορμούς μέχρι και 20 φορές το δευτερόλεπτο για να βρει έντομα κάτω από τον φλοιό.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgQBaQf5hxUj7nHFN9HR6oao5JN0pzbn5OUw8CJ_uyqouQ-wQDrzGhKwEoWvJKta4wP1VsLxNTJepTyrLT7oEoC-f7xCKgW5lnpRjB0mwe7ZneRT651CHxV-OKIiJr6_YMKKQ7rdjHYyEwPSWUcAysLrDEyjaul1LK2TP18khohMCYDde03nWRYBb0fNVk/s546/2026-07-04%2019_00_50-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" 
  },
  eco_salamandra: { 
    title: "Σαλαμάνδρα 🦎", 
    desc: "Μοιάζει με σαύρα, αλλά είναι αμφίβιο! Τα έντονα κιτρινόμαυρα χρώματά της προειδοποιούν τους εχθρούς της στο δάσος να μείνουν μακριά.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgxuR8Gxvu2dXl92lacaLzPsCFpPa5LDoWczTRruJktul18-hfjHfyYSpShA_MvWbM4tJsiDv0GCo02kIb380V0HMO-c_R5gzH_YlUyJFzJRES9Pbh4nNtYSCLsflNLuKMrfu2-snUj84dqq50cfQhfaYT_MVh77k4QUYon7ZdFhRMn07CuUqeTe-925yA/s320/2026-07-04%2019_01_39-2025-09-25%2018_01_46-World%20of%20Warcraft.png.png", 
    sound: "" 
  },
  eco_tritonas: { 
    title: "Αλπικός Τρίτωνας 🐉", 
    desc: "Ένα μικρό «δρακάκι» του νερού που ζει σε ορεινές λιμνούλες. Την άνοιξη, η κοιλιά του παίρνει ένα εντυπωσιακό, έντονο πορτοκαλί χρώμα.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjj1ZXD2D3xxajEaOwZ79ZJBw9yg2TL0AhgfI315DtyV0l9qEIYtEA5lMvMZUiVNu-a1VRWRoZBGr9yb-hHHSVoCYR8SL-Vew-NzG24UgpIu__lOyyZGsdz_7K59Emfn_InO9hqYO8M_yDhSZEptlIFDriL0RdWgaVxRrMn4zmg7Nn7LvrcZPdYjk_suz8/s320/2026-07-04%2019_02_46-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" 
  },
  eco_pefki: { 
    title: "Μαύρη Πεύκη 🌲", 
    desc: "Το δέντρο με τη σκληρή καρδιά. Το ξύλο της είναι τόσο ανθεκτικό που στα αρχαία χρόνια το χρησιμοποιούσαν για να φτιάχνουν γερά καράβια.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjjhYz1Kx3DuuHyzAgOD39d6ZIp-oXPGMe2X1P3teBFOgQJkz2ejXGzPR0jpRwE52dpjQMEPYJhQgBEgn_0xaZnF1sr0MdZrkO5SH04izMLJvgpgjRbLmspz98IviK1qlw48jPOqAUno1rOe1EXoKQq1J5KlzdsvYljXwXpQkL2uP78np9r4CgOY3TI35c/s320/2026-07-04%2019_04_10-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" 
  },
  eco_rompolo: { 
    title: "Ρόμπολο (Λευκόδερμη Πεύκη) ❄️", 
    desc: "Ο γίγαντας των πάγων. Είναι ένα είδος πεύκου που αντέχει σε τρομερό κρύο και οι ρίζες του σπάνε τους βράχους για να βρουν χώμα.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEisviHw-_pAQ1028UFbogV_aiQXTFZZBnwYxIYqeLkzaIDItjHnrmL6tlgl2x_gBKccLXdF9dLVwoCRZYh9t0zCYK0Foe7ySwWblx3uXRxbOt4qXbMh8-BqdEslMxxe0SW0XXp19H4dtp7Mra2eUChGsZHRn0UZM9rSdQqOJYhNIXf-sJWRdJtiO35wUyA/s320/2026-07-04%2019_05_11-2025-09-25%2018_01_46-World%20of%20Warcraft.png.png", 
    sound: "" 
  },
  eco_alepou: { 
    title: "Κόκκινη Αλεπού 🦊", 
    desc: "Η πονηρή κυνηγός της περιοχής. Χρησιμοποιεί την παχιά και φουντωτή της ουρά σαν κουβέρτα για να ζεσταίνεται τις κρύες νύχτες στα βουνά.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjrZXP9zhb11jNEAErMgmHWgq7i5uqBdElhPv9HhuCm_n_IfUV4YJrG3BKzw7G5OzWpbVC2hq6oaA2xYfu0S82zRJ9UI545suMLuj03xvifVZWFYz9HbLln22lcO5bbZnjnsfkLnhVgyPYWNmP1r2_9f37BrYonIpm5GsHg-zHZZvIxv79IczWbCsKskm0/w640-h480/2026-07-04%2019_05_49-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" 
  },
  eco_flamingo: { 
    title: "Ροζ Φλαμίνγκο 🦩", 
    desc: "Γεννιούνται γκρι! Το υπέροχο ροζ χρώμα τους στην Αλυκή Κίτρους το παίρνουν επειδή τρώνε ασταμάτητα μικροσκοπικές κόκκινες γαρίδες του αλμυρού νερού.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh9pwpP7A5hum__FG5jopnUj5N6K5DjzFWBelGb12eucmYr0FJ3N3xA4cu1flf1q2YGSGJTtxMwJVexsbH2TensysDOwtis0hH-EuFd-t1D6GR2ZUuCxk9SxxgXUzlCDG8X5hHgfOauNQg/s600/Phoenic+roseus+%25287%2529.jpg", 
    sound: "" 
  },
  eco_pelekanos: { 
    title: "Αργυροπελεκάνος 🪽", 
    desc: "Το πουλί-γιγαντιαίο αεροπλάνο! Όταν ανοίγει τα φτερά του για να πετάξει πάνω από τον υγρότοπο, το άνοιγμά τους μπορεί να φτάσει σχεδόν τα 3 μέτρα.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhDdBW81HQlC4yMgcs3AyOK1rKI8ssz8gHd0IdRO0jAD82yMo9fAZLiS7ppKaD8NEcafE3-Cj0bDxbsrBH6jnJe_Nqv0oucvnNcAuD0kr-bueJJhBaslwuJvqjkdVn8-yvTvcB3NIl9lzqiNBjMPTYK70s4lSs5hZAfuyoqwVknIFg2Z_F_Q6kvQbmsPJg/s320/2026-07-04%2019_08_31-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" 
  },
  eco_avoketa: { 
    title: "Αβοκέτα 🪶", 
    desc: "Ξεχωρίζει αμέσως από το λεπτό ράμφος της που γυρίζει προς τα πάνω. Το «σκουπίζει» δεξιά-αριστερά στα ρηχά νερά για να πιάσει το φαγητό της.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhY8WPFOOX-j6aKaKQMvHKFXqubXyudVBTDftl2CZizVg740Np-2DN4t2094BIhQbOogCCNYOczKtfk02zWK_eO9Me9RXtTZ9PRCRdAZ0dGvmeCJ0wHHLAD77CrpK3XoaxvG1LIl4WROtWQ-SMmlz91_3D0ODFkWONXK0-7sZpCLIPyy_yj0_VO0UJ8ujg/s320/2026-07-04%2018_55_19-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" 
  },
  sea_gull: { 
    title: "Μαυροκέφαλος Γλάρος 🕊️", 
    desc: "Ένας ξεχωριστός γλάρος που το καλοκαίρι φοράει «μαύρη κουκούλα» στο κεφάλι του, η οποία όμως εξαφανίζεται τον χειμώνα!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh0lrbCcTOo1by9DGz8-332wM6JFly-T6b8I77QW_PEtTcafR1qWtlOL4rQ9LGbvugdmIFw3w-CddN7EX8EO7hY29BDErYqeacqZ222Y8fC4XwHrWII79cdPDnjvuNKpgh53EvPKgcgX_2ggwM_0YinwJ4chH7XFmRsadxTt33utuI8EuQI7xig8t5bBWg/s320/2026-07-04%2019_09_13-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" 
  },
  eco_vidra: { 
    title: "Βίδρα 🦦", 
    desc: "Η καλύτερη κολυμβήτρια των ποταμών. Φτιάχνει τη φωλιά της στις όχθες των καθαρών νερών και κλείνει τα αυτιά και τη μύτη της όταν βουτάει.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiQklZDESmMDxylyLj-lZUMe7s19cmdcKPoyeCpwxx3uiookNRuUs9Yus7yj4xrw0MAAIoV2ER8Bc9viTjmKcjOI-rT2bC9jwty4qr5A8kMoFp1JIc3rS-ZjFzYzIx0vsN_gWKoIF4bJXqMcjDYFaczoi1P7-jTUjUGFBTsQSEoyaaktcojOiELhMW3FIw/s320/2026-07-04%2019_09_54-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" 
  },
  eco_nerokotsyfas: { 
    title: "Νεροκότσυφας 🎵", 
    desc: "Το μοναδικό ωδικό πουλί που κάνει καταδύσεις! Περπατάει κυριολεκτικά κάτω από το ορμητικό νερό στα ρέματα για να βρει μικρά έντομα.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg_daJaSdrWA_b1dho7RErT8ZVQdm66uV8HjLeewiwWgcH6sdXQJDHCaKqkNyQ6uMJuzFP8Ji8FwpPp7x3xtAioBN1hHsCqrJMwEXs4gbtLUFEzwcLeY8lgoT48vA2mZxAye576Ku0ZwMttMj_z0uHR_Sbt9AlHjpfLAoKxd4A7B7zsgz5xXpzHCtMRAyA/s320/2026-07-04%2019_59_02-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" 
  },
  eco_nerofido: { 
    title: "Νερόφιδο 🐍", 
    desc: "Παρόλο που τρομάζει πολλούς όταν το βλέπουν στις βάθρες, είναι εντελώς ακίνδυνο. Είναι τέλειος κολυμβητής και τρέφεται κυρίως με μικρά βατράχια.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi3lKSEHVeLO9r29dZSspqBwZfnjG8b2fClulWPt7Bq7fUzLfaRmzaGivCR1QmPjWfs3qEkYEnSnyGfdtVlMS-CI0o43QeUzfYGtwSfl_cB_fuL-CpfQ1a8qW75Oy6tuEr_DDrKu0J1Uon1S206Gcpf4M_FYcIHJpH770o8awitrY9cet9QE9Mq7NxsRNU/s320/2026-07-04%2019_59_39-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" 
  },
  eco_platanos: { 
    title: "Αιωνόβιος Πλάτανος 🌳", 
    desc: "Το δέντρο που διψάει. Τα πλατάνια ζουν εκατοντάδες χρόνια και φυτρώνουν πάντα εκεί που υπάρχει άφθονο, δροσερό νερό για τις ρίζες τους.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgxcADYYFOVNFxy_Stb3hdJWwe_NSeJNqv6HG7nLTxsAHAyn_gz7rb_vNsoyM7HIV99FUdyhfWCsfCL-vyJL-PWGLViuVJ03xVU1wyRvTUDnwbO4hXv48al1goaTH9b4CxxCQgn2WGXc2OzNeBDsTeWy2t9f9K9JD38EgJ37HmNs8RErRYnOM-vFQyFeUU/s320/2026-07-04%2020_00_47-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" 
  },
  eco_armyriki: { 
    title: "Αρμυρίκι 🌿", 
    desc: "Ο επιζών της άμμου. Είναι από τα ελάχιστα δέντρα που μπορούν να απορροφήσουν αλμυρό νερό και να «φτύσουν» το αλάτι από τα μικρά φύλλα τους!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg1IB6c9f-oi0nwrPsheRUA4KffQUIntqtwPwSiHxndeU_sHEYMcUx2ZmD1WN0iVB3ZFltuiEpFeFQ4WrnkdhpRj-dQi87q5Hx79xtKxHUE2iptyyoVLAInIls_gNoKiQRfuaMg8D9Ep5IFaqZPPif60Xc3fibTUoCR-tIeeHygLPiH6d8jvEO1XCpATLw/s320/2026-07-04%2020_01_43-2025-09-25%2018_01_46-World%20of%20Warcraft.png.png", 
    sound: "" 
  },
  eco_krinos: { 
    title: "Κρίνος της Θάλασσας 💮", 
    desc: "Ανθίζει μέσα στο κατακαλόκαιρο πάνω στην καυτή άμμο των παραλιών. Τα πανέμορφα λευκά άνθη του μοσχοβολούν μόνο μετά τη δύση του ηλίου.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgMF7wEcwLIlX0ze1hje6p9oU8pb-_FoVyFHJuCo4otvAoYEfTVgSZEQ5_HlJfKaM_wGNzHypY44cg7NQRHjHE1f1u408qyRiFR1Y4lEQjjpKPjoVZdQrX6HimkROs4nWPGXqYs8BUfp9TCOb5HCIaQeIRiWaBl6rp_sifoTK7Yqxw6aLJnBPAQqoYkduM/s320/2026-07-04%2020_02_25-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" 
  }, sea_mydi: { 
    title: "Μύδι Ολύμπου 🦪", 
    desc: "Ο θησαυρός του Θερμαϊκού! Τα μύδια της Πιερίας αναπτύσσονται στα καθαρά νερά του κόλπου και αποτελούν την πιο διάσημη τοπική θαλασσινή γεύση.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjlVPtB0oGuXrz_NE0_ijBlnRCa5Ly6nNdvneYwVBtnXb02ytLMHDwoL3fAyTCzWcpw9O-JyH7wUmklAYMfkPoMGMbtcxdYgRmSrIt0VU0_tiUi7Gz12XoCxPuDqNmSAimn71cGtupJvvL55xYLFz2T_rfO4CXJAoZxM40uqwpTSUN17XXKZYQujYlVGfE/s320/2026-07-04%2020_11_50-2025-09-25%2018_01_46-World%20of%20Warcraft.png", sound: "" 
  },
  eco_turtle: { 
    title: "Χελώνα Caretta-Caretta 🐢", 
    desc: "Η αρχόντισσα της άμμου! Οι ακτές της Πιερίας αποτελούν γνωστό πέρασμα για τις θαλάσσιες χελώνες. Ωστόσο, αν και διασχίζουν τα νερά μας αναζητώντας ασφαλή καταφύγια, σπάνια επιλέγουν να βγουν στις δικές μας αμμουδιές.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgSH3M-mnuSm3GiqtWUyP19lZ_IvTcCvhyt4i586wjwWX5sAGXkOVL2IG2HRT3J5r5LPBFJSdmweWgYl0GQ2vJs4NAuueyv1flgR3NlEhKMZVFI3TnAu4Ij6SU_99nDSyGsll8tnk1oKgRi0d1a2Y3sizNVrZ2YDMDYy81pSYzsS-wtnOh-l_WxztFFA6A/s320/2026-07-04%2020_12_42-2025-09-25%2018_01_46-World%20of%20Warcraft.png", sound: "" 
  },
  sea_tsipoura: { 
    title: "Τσιπούρα 🐟", 
    desc: "Το πιο χαρακτηριστικό ψάρι των ρηχών ακτών μας. Τις βλέπουμε συχνά να κολυμπούν κοντά στους βράχους και τα λιμανάκια.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh_Yf2W1ixGIo-I4iuW4P2atb-wXZuQWZSsipt-XmLxw8firCZb2dRrX0ErPLVQVRcilHcxGCEvB17bhRBHn81kXQkhkRK_Q6hw2zRI-xMtgToxSgoxG_O9M0QbQ2baYX_DisiO4ex7-Qs5LTzxzTJT2jhGndhKD5mIl-o27jDkdMdmR_2vmOsSQOaMDjw/s320/2026-07-04%2020_13_18-2025-09-25%2018_01_46-World%20of%20Warcraft.png", sound: "" 
  },
  sea_poseidonia: { 
    title: "Ποσειδωνία (Θαλάσσιο Ποσειδωνάκι) 🌿", 
    desc: "Δεν είναι φύκι, είναι φυτό! Τα λιβάδια Ποσειδωνίας στον βυθό της Πιερίας καθαρίζουν το νερό και είναι το σπίτι για χιλιάδες μικρά ψάρια.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjE3OBNvIKnmQxJOZF0tSmNQ_CDwIyKvnJcVXazhcxF4RvVpnE_DwXDGs3P6IHBorBZ8-afg8avLeveb5anp2Wf2sWdtudCT590gKfQxOf-50LBvOUorvVJCOkgs_rAQm8CTeZERBX2uqfb5ZECjE3ittbVuWO51ON2mL59FJIlL5aFuApIuK1tuRH0zXU/s320/2026-07-04%2020_14_00-2025-09-25%2018_01_46-World%20of%20Warcraft.png", sound: "" 
  },
  sea_kavouri: { 
    title: "Κάβουρας 🦀", 
    desc: "Ο κάτοικος των βράχων. Τον συναντάμε σε όλα τα παραθαλάσσια σημεία της Πιερίας, από τον Πλαταμώνα μέχρι τη Μεθώνη.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg8HNzJw8W0sDhy-oENpFE307UIR4ChysPdK9PMFFdTkSMuE1S6CISUBVVUgARbiknUbzfslKsRo9BbcY56eMYPpEyG_6R497xngU-kwlwayVKBtZI-q-tnQGbwfqbXA_KrtTI2V0jk8YphbvxT6Qviu60EX6StZFg8AIDuNt4M9fel9EQ_gVE3WZF5haM/s320/2026-07-04%2020_14_49-2025-09-25%2018_01_46-World%20of%20Warcraft.png", sound: "" 
  },
  sea_dolphins: { 
    title: "Ρινοδέλφινο 🐬", 
    desc: "Ο πιστός μας σύντροφος. Τα δελφίνια συχνά ακολουθούν τις ψαρόβαρκες στα ανοιχτά των ακτών της Πιερίας.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEj2awe-amBi1CpnrMEJSLEAG6P0aggQUiPsVPard2EZtvB4V37KU53aPvT356cbIG5DVNrexEEDRTysmWG0cXlOA_vSYNiWsBlmmuISQlQjhKzQgWzMxJnb4O2w1hIQYVg-z1Y_UONECl67xiEGo5fu3jBTdkQ0DYsNqW8GTlQe0tf9s3rrMbk0TAJlP2Y/s320/2026-07-04%2020_15_33-2025-09-25%2018_01_46-World%20of%20Warcraft.png", sound: "" 
  }, mythic_kraken: { 
    title: "Το Θρυλικό Κράκεν του Θερμαϊκού! 🐙", 
    desc: "Ένα γιγάντιο μυθικό τέρας με τεράστια πλοκάμια που αναδύεται από τα βάθη της θάλασσας! Λένε πως όταν θυμώνει, τυλίγει τα καράβια των θνητών και τα παρασύρει στον βυθό, δημιουργώντας τεράστιες δίνες στα ανοιχτά της Πιερίας. Πρόσεχε το ταξίδι σου!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEj8Eco8PTt1Z3gjN9Mu3_FR8lW_PvPr0BcbufXPULZ4KUD49lOAYVWDqLOHJAJlE0B8e8oNFqAq1-_zou5ljKZagw0f82c_PvlN4lJ97fnBHdBL_2DLklvs4vi6PCmtSBXJLGC9QLD-rOeEe1xU1oiMPEP9xlJfl-zZ9AsaRNCH6ucHrmRWT2vcwZQmJQ8/w640-h338/2026-07-06%2018_31_43-2025-09-25%2018_01_46-World%20of%20Warcraft.png", // Εδώ μπορείς να αλλάξεις το link με δική σου εικόνα
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783171210/dragon-studio-deep-sea-monster-roar-329857_fkjshx.mp3" 
  }, mythic_stymphalian: { 
    title: "Στυμφαλίδες Όρνιθες 🦅", 
    desc: "Φτερά από χαλκό και νύχια κοφτερά σαν σπαθιά! Οι Στυμφαλίδες φυλάνε την Αλυκή. Αν δεις τον ουρανό να σκοτεινιάζει, τρέξε να κρυφτείς!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhZpqaKWjhnG58zFwBKTQ2s66MPvvDucx6NYJubPMcdjAVWfs2eznqS9JcG5ykU6FyQWPFW0F-vJf6O0QUIBYgtDGFsIAdnuTEoowv6OezXhmblN0T2cWsGdtviAGGBWHeP3FXEg6B9n5T5m2QF0OX2INvIQ9Vhod7pEAcvr4CSnTjA-Z9HK8_dl8jjdcY/s600/2026-07-06%2019_14_38-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783354632/u_kse9ncnirq-bird-creature-screams-399552_jxjtbp.mp3" 
  }, mythic_sirens: { 
    title: "Οι Σειρήνες της Πιερίας 🧜‍♀️", 
    desc: "Στα ανοιχτά της Πιερίας, εκεί που η θάλασσα βαθαίνει, οι Σειρήνες παραμονεύουν πάνω στους βράχους. Με το απόκοσμο, μαγευτικό τους τραγούδι υπνωτίζουν τους ναυτικούς, οδηγώντας τα καράβια στον όλεθρο.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEibRThxjVabOsy0iM4ns5GEjs6ehgjDzleYh6iRBWJP6q5ZGye_vxkbSPWNc1wSER_RM3ikFk-cvQ-oFTqRT5dwsnfZ7I6AL7DKm9mHqvXKGoDgClj82Th30DzDYzAQ3IXx2_SkNcZDARoevTAtdXBjSJnSv7Ftv_VCuk22SS2uBl2u3Si7wvpgGq4SHhI/s320/Gemini_Generated_Image_osvsitosvsitosvs.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783360542/mix_09s_audio-joiner.com_kigv5m.mp3" 
  },mythic_chimera: { 
    title: "Η Τρομερή Χίμαιρα 🔥", 
    desc: "Ένα φοβερό, μυθικό τέρας με σώμα λιονταριού, κεφάλι κατσίκας στην πλάτη και ουρά φιδιού! Αναπνέει φλόγες και σκορπά τον τρόμο. Πρόσεχε τα βήματά σου στα μονοπάτια του βουνού!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgGc5Hv0M-l6gbyf_8Lh2frs92w9YyhT_xn4I5e9dlOJBeQP3ntT6uYlsLvEkzYSKF1j2DXF1TDCJ6ayXYz6Re7Q-Tnody-9s5jYuDB2lj7z_ZFQ9nWSbHYxaAcjBZpVzDETejnZLipTy387obUDKJ5U8xEEpMwVshlNIoReVhMxUiztME4Aze8nw-hW9g/s320/Gemini_Generated_Image_jmfxjjmfxjjmfxjj.png", 
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783171210/dragon-studio-deep-sea-monster-roar-329857_fkjshx.mp3" 
  },
mythic_echidna: { 
    title: "Η Έχιδνα: Η Μητέρα των Τεράτων 🐍", 
    desc: "Μισή πανέμορφη γυναίκα και μισό γιγάντιο, φολιδωτό φίδι! Κρύβεται στα σκοτεινά σπήλαια στα Πιερικά Όρη. Μαζί με τον Τυφωέα, γέννησαν τα πιο τρομακτικά τέρατα της ελληνικής μυθολογίας.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjI7COQPVguhybxYjvh79Q9Ugc5biurvBzrjsWq4wRhNEjVxK6qPrTVJtXpWFJfm96G1OMbxUIzsnU1rsbGaKGyv-EzneKgBeigMcTiwZvz6M7g6zBFBbgAZhnm2LRdr2VAaPTWlQRaoW4d41o5FCre4bQQmYO4XLIWWBRPVqCwy_KqCtMM6G13rGWnnHw/s320/Gemini_Generated_Image_m3zimpm3zimpm3zi.png", sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783373121/delon_boomkin-snake-hissing-457450_m6zloe.mp3" /* Έβαλα έναν τρομακτικό ήχο, μπορείς να τον αλλάξεις */
  }, mythic_charybdis: { 
    title: "Η Χάρυβδη 🌪️", 
    desc: "Το ζωντανό στόμα του βυθού! Μια γιγάντια, θανατηφόρα δίνη που καταπίνει τα πάντα στο πέρασμά της. Κράτα γερά το τιμόνι του πλοίου σου για να μην παρασυρθείς στο απόλυτο σκοτάδι.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiM5u3urWyiuW7diqon5cIYhmpy2WHiP9ShW9YZfqJMNZ_YQfDX9eE55zg-Y4_swi0Z4npXwKjFALxbWjnbEjz9W85bTIhexgwrm8oV9oxoNOqaJWEjf2wUVO5Gk5PSw5SY4wLnujcNUxkAleT__0oI9eFOZZuYBm5eRdE3itBxSeGXB4U4X3OLFiluv6A/s320/Gemini_Generated_Image_azrh7mazrh7mazrh.png", 
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783374575/mix_05s_audio-joiner.com_fl52af.mp3" 
  }, mythic_harpies: { 
    title: "Οι Άρπυιες 🦅", 
    desc: "Οι αρπάχτρες του ανέμου! Τρομακτικά πλάσματα με σώμα πουλιού και πρόσωπο γυναίκας. Κατεβαίνουν από τις κορυφές σαν μανιασμένοι ανεμοστρόβιλοι για να κλέψουν τη λεία τους.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhJkGOeBl9twQiO0wni_Tww_VrMfDksCXN7oDInWoycnQGGS9dHW5B0T5X8OFrYhwC4nCpgAGdnWVK_V7pv9lwJsjaZin7mKhADog8ZfXGa7WcP_3SABhjK9q6k2sPRGVsiRMm-32rE9qmGSg-lkcMnll0hRHPq1zdO8kthpWwWxM_KIJjlglrokTtk4Jo/s320/Gemini_Generated_Image_pkxecjpkxecjpkxe.png", 
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783354632/u_kse9ncnirq-bird-creature-screams-399552_jxjtbp.mp3" 
  }, mythic_cerberus: { 
    title: "Ο Κέρβερος: Ο Φύλακας του Άδη 🐕‍🦺", 
    desc: "Κάτω από τους αρχαίους Μακεδονικούς Τάφους του Κορινού, λέγεται πως βρίσκεται η ίδια η Πύλη του Κάτω Κόσμου. Και μπροστά της παραμονεύει ο Κέρβερος: ο τεράστιος, τρικέφαλος σκύλος με την ουρά-φίδι, που δεν αφήνει κανέναν ζωντανό να περάσει!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhZJ0Kq0Ug1zCjc8haGHKe5C-hsq6IkuIRr2T77CeH1j24pB1z4QYsYFuFKTSKAKRMdwcg7pbiE9PtdhlNH9a-c8uvPvOxx9lkfWrmYghwVVrv7RFH6e4Jd-hRI0ywgxoFvbBvGixqfzbc4m9zHDaFvnSyfu10qctJY2agDCmS9_F2lnWs355S4lCSn3Gc/s320/Gemini_Generated_Image_m416cym416cym416.png", 
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783171473/soundzee-lion-snarl-growl-354324_y8izrp.mp3" /* Ήχος βρυχηθμού */
  }, mythic_scylla: { 
    title: "Η Σκύλλα: Ο Εφιάλτης των Βράχων 🐉", 
    desc: "Κρυμμένη στις απόκρημνες σπηλιές, η Σκύλλα παραμονεύει! Με τα έξι της κεφάλια να τεντώνονται μέσα από το σκοτάδι, αρπάζει όποιον άτυχο ναυτικό προσπαθήσει να αποφύγει τη θανατηφόρα ρουφήχτρα της Χάρυβδης. Ο απόλυτος τρόμος του πελάγους!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjvVpprBFmA9RSaDnru8yzFtLoqwc-Gs9H5IwLCN2AlGXhZ_WwCAO5-zwz0-6kmPSP0XvwUn1NS7JW0hXfLBlZ2qpwWbVubV6ssYbFRauhG4Zl58UZUN0qf8MsM9lyktcSlMBRQYAJOzx9YqQBXueWYSt5QEiIEDQSlEJCYLc_3JQFQFHyVnCC6vOQlJ38/s320/Gemini_Generated_Image_aeoxitaeoxitaeox.png", 
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783427542/mix_06s_audio-joiner.com_wsyuvb.mp3" 
  }, mythic_centaurs: { 
    title: "Άγριοι Κένταυροι 🏹", 
    desc: "Η αφηνιασμένη αγέλη του δάσους! Μισοί άνθρωποι και μισοί άλογα, οι άγριοι Κένταυροι καλπάζουν μεθυσμένοι και πολεμοχαρείς ανάμεσα στα πυκνά δέντρα. Με φλεγόμενους πυρσούς και τεντωμένα τόξα, είναι οι απόλυτοι κυρίαρχοι της ορεινής Πιερίας τη νύχτα.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhF_q2eeBsz0NLF7QN9TVz6U3GSh0WRNDRX39VFtkuL7YjcHCLRvyu-24pDnPjpHcDvM7Ucp9RA28l7g1_Nn2uBpWpvZr0QkVTddAibd4DIMIo_hcse58RZ_ODYdhrzAzL2L8oYHHYFqWJyZ5dTkQn5yDS3WB9eWh_mTKb6BEoeq1q5wt3RIngYlzpHl3s/s320/Gemini_Generated_Image_1zb4pv1zb4pv1zb4.png", /* Μπορείς να βάλεις εικόνα κενταύρων εδώ */
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783175252/universfield-horse-123782_hmq245.mp3" /* Ήχος αλόγων/καλπασμού */
  }, mythic_hydra: { 
    title: "Η Λερναία Ύδρα 🐍", 
    desc: "Μέσα στις λάσπες και τις καλαμιές του Υδροβιότοπου της Αλυκής, εκεί που το γλυκό νερό σμίγει με το αλμυρό, κρύβεται ένα δηλητηριώδες, πολυκέφαλο ερπετό. Πρόσεχε πού πατάς, γιατί για κάθε κεφάλι που κόβεις, φυτρώνουν δύο νέα στη θέση του!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEipqSgyI_5VwIvS3duo6crFAtl3Pxf60OxzQxqQae9YCLra4yGg8CJ6ieA8hXfy8KSN_qZwObQZhkatMiIRryqAwh2fbUFIO4QGCF6IDCj3nYYCGsr7hK0xE2bbo4lA2LbnrjU2PWQz6naRL-pZukSt7dmHzbh9ncJStVb_wlIRropUzo_u50RvvpBQrRg/s320/Gemini_Generated_Image_locsfflocsfflocs.png", /* Μπορείς να βάλεις μια άλλη εικόνα εδώ */
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783171325/dragon-studio-monster-growl-376892_posw7h.mp3" /* Ήχος βάλτου/συριγμού */
  },mythic_telchines: { 
    title: "Οι Τελχίνες: Οι Δαίμονες του Βυθού 🔱", 
    desc: "Μυστηριώδη, αμφίβια όντα με κεφάλια σκύλων και πτερύγια αντί για χέρια! Βαθιά στα σκοτεινά νερά του Θερμαϊκού, οι σκοτεινοί αυτοί μάγοι και μεταλλουργοί σφυρηλατούν καταραμένα όπλα και καλούν φονικές καταιγίδες με τη μαγεία τους, απειλώντας όποιο καράβι τολμήσει να περάσει από πάνω τους.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiSRaU7Q8SDhKTE7JsUz110pvhEzBQBptV5_c6nyceCmTV0hJfdWtqx6pGcXU4qnTx5UFjpxbyxc5rrhQVWvzataKnqqo7G6X8MTPFPg869CE5qlroTgchCBYxvFJu1TH30S5jvzFNXT-1GR5PoEcR3G1N2r-L8PvgGhcknfO-kd6WCXp3qYrcg1Ib3HFA/s320/Gemini_Generated_Image_itejqxitejqxitej.png", /* Άλλαξε την εικόνα με κάτι σχετικό αν θέλεις */
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783410565/freesound-community-anvil-hit-2-14845_1PGsgtnr_myjh6u.mp3" /* Ήχος μεταλλουργείου / χτύπημα στο αμόνι */
  }, mythic_talos: { 
    title: "Ο Τάλως: Το Χάλκινο Ρομπότ ⚙️", 
    desc: "Το υπέρτατο μηχανικό θαύμα της αρχαιότητας! Ένας γιγάντιος, άτρωτος χάλκινος φύλακας που περιπολεί τις ακτές ασταμάτητα, βγάζοντας απόκοσμους μεταλλικούς ήχους. Αντί για αίμα, στις φλέβες του τρέχει ο 'ιχώρ', το πυρωμένο υγρό των θεών, που λάμπει μέσα από τον θώρακα και τα μάτια του.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjMJUu9GjyFfb0-2jhzoTBEPvKpu1naHPa7tpyviYFhjfayiO6n1V16P3AL9L1l6o_JYvhWrW9umMOJQa6fxefWP_pnKqdmC4NXCr7tC0ZPCDT8fp2uXuvyf7OPliZjPMs-gmcBQaMGMdpbfZ4q8mvnGDQLrYT-OyAyMzlVn-d7UsamoxWzwdU6oD18tYI/s320/Gemini_Generated_Image_eolwpoeolwpoeolw.png", /* Μπορείς να βάλεις εικόνα ενός χάλκινου γίγαντα */
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783427414/soundreality-metallic-swell-132658_u0fhxq.mp3" /* Ένας μεταλλικός ήχος χτυπήματος είναι τέλειος εδώ */
  }, mythic_cyclops: { 
    title: "Ο Κύκλωπας 👁️", 
    desc: "Ένας πρωτόγονος, άγριος γίγαντας με ένα μόνο μάτι στη μέση του μετώπου του. Κάθεται στην είσοδο της σκοτεινής σπηλιάς του, κρατώντας ένα πελώριο αγκαθωτό ρόπαλο, και σαρώνει τον ορίζοντα ψάχνοντας για καράβια και άτυχους ναυτικούς που θα τολμήσουν να πλησιάσουν την ακτή του.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEisoNNjdLmFjavL90-VTCDewFcUqQJwXAJx71DpSkrUBsVv05YvuNdv7DgqjAYR6MAVIAVAMBDMDD0P6hBQJipWyJe0EBGP98n6UdIH_YrU9YYSdzY6_eHAggjnNZntINtKz9MufoU1L-izb2UBC7Z7FvuHZuFRt8W2OVSXMED8rugSHTtg1HVCbUl8leY/s320/Gemini_Generated_Image_w9td3vw9td3vw9td.png", /* Μπορείς να βάλεις εικόνα ενός Κύκλωπα */
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783428914/dragon-studio-thud-sound-effect-405470_lzeb5o.mp3" /* Ένας βαθύς βρυχηθμός ταιριάζει απόλυτα */
  }, mythic_medusa: { 
    title: "Η Μέδουσα (Γοργώ) 🐍", 
    desc: "Το απόλυτο, εμβληματικό τέρας! Ένα αποτρόπαιο πλάσμα με χλωμό δέρμα και δεκάδες φαρμακερά φίδια στο κεφάλι της. Κρύβεται στα σκοτεινά φαράγγια, και το παγωμένο της βλέμμα εκπέμπει μια θανατηφόρα πράσινη λάμψη. Όποιος τολμήσει να την κοιτάξει στα μάτια, μετατρέπεται αμέσως σε πέτρα!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi-gfHcIhDIcAVQXPbbQcDs0kXCzgDki1QaEsYe_CN4ojThwoQQYGXZwyGQU_mo-SnxuUbOOWo-H-CULPH2oN0D9q_imAaBSkOawGVZV8uiGE65mkrTfOcTAkzVQlGhiRwTl-pyrLt4h_qfEsNY9El49_MaKX6V4o0tXUKiQRbCdlK1AZS5DmmVR6sho14/s320/Gemini_Generated_Image_x3a7sjx3a7sjx3a7.png", /* Μια ωραία εικόνα της Μέδουσας */
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783373121/delon_boomkin-snake-hissing-457450_m6zloe.mp3" /* Ήχος από σφύριγμα φιδιών (hiss) θα ήταν τέλειος */
  }, mythic_boar: { 
    title: "Ο Καλυδώνιος Κάπρος 🐗", 
    desc: "Μια ασταμάτητη, χερσαία απειλή! Ένα γιγάντιο αγριογούρουνο σταλμένο από την ίδια τη θεά Άρτεμη για να τιμωρήσει τους θνητούς. Βρίσκεται στους πρόποδες των βουνών και σκάβει το χώμα με μανία, βγάζοντας λευκούς αφρούς από το στόμα, ξεριζώνοντας ολόκληρα δέντρα και ισοπεδώνοντας τα πάντα στο πέρασμά του.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjtqX8kuCKZ_aPW3fpIiGVjqxByl0n8I9Lyu3QwjhqSWybUsLsBGZuDuaypBY86I92_GLGsgn4bOY4DlG_3NMnCTmSvDC4AHCuPbU1Qta1MLh5IZQjYi2u8336L4CA2PRrQAUn9DbRsqRGggeSBXidbJJri4TeDI7EftyNxo4kWw7gavYPRfF7DklrnCTc/s320/Gemini_Generated_Image_pynxrspynxrspynx.png", 
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783430501/magiaz-porco1-326305_cwnnv2.mp3" /* Ένας άγριος ήχος ζώου/γρυλίσματος ταιριάζει γάντι */
  }, mythic_lycaon: { 
    title: "Ο Λυκάονας (Ο Πρώτος Λυκάνθρωπος) 🐺", 
    desc: "Ο μυθικός βασιλιάς της Αρκαδίας σκότωσε πολλούς ανθρώπους για θυσία στον Δία. Όμως ο θεός εξοργίστηκε και τον καταράστηκε να μεταμορφωθεί στον πρώτο λυκάνθρωπο της ιστορίας! Μια γιγάντια, σκιώδης φιγούρα που βγαίνει από τα σκοτεινά δάση και ουρλιάζει κάτω από το φεγγάρι.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgWieWTPCzuivjB2JwpjQued7Q7Bfrg2ngXiUyuuEzt7cCDWaQfFaX7GndCYMDD9wfZXOPQrvcRNfc-STCXYajT3uWWLlHViXaulCzc8XiCI_FlwBbL6vcZIZBA-ytS9rRr9R6KCqY3Q_gWPftieLrODsQQrDLb62ZOTIIcsbyHlc9EtTnPbVdx_OALAAE/s320/Gemini_Generated_Image_yum1l1yum1l1yum1.png", /* Μπορείς να βάλεις μια τρομακτική εικόνα λυκάνθρωπου/φεγγαριού */
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783433910/universfield-wolf-howl-140235_wo53e8.mp3" /* Ένα ανατριχιαστικό ουρλιαχτό λύκου ταιριάζει απόλυτα! */
  }, mythic_minotaur: { 
    title: "Ο Μινώταυρος 🪓", 
    desc: "Η απόλυτη ενσάρκωση του ωμού τρόμου! Ένας γιγάντιος εκτελεστής με σώμα ανθρώπου και κεφάλι ταύρου. Περιπλανιέται στα μισογκρεμισμένα αρχαία ερείπια, κρατώντας σφιχτά τον 'Λάβρυ' (τον τεράστιο διπλό πέλεκυ). Όταν εντοπίσει θήραμα, η αναπνοή του βαραίνει, τα μάτια του αστράφτουν με οργή και καταφέρει φονικά χτυπήματα που τραντάζουν τη γη!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhK4OrhGyUfnvEmkKf0hNu-PF_YPY5CHMhdWxisSVf-yQ-nboc5ZBf4ivPDtWm2kuH5XxXW66Jgy45tmq2gahEzJkSCexASIya3hLlTd9aRTwHiPqUdG2GwI91d3XT-tTOgVkY22tGlV0tAfzTwLWy_RF0PkPgEyDdC4jbAvbebnQOb6mhhrl-Glf-Ms4Y/s816/Gemini_Generated_Image_sjz9pvsjz9pvsjz9.png", 
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783435287/mix_08s_audio-joiner.com_1_ovrado.mp3" /* Ένας ήχος από βαρύ όπλο που κόβει τον αέρα/χτυπάει είναι ιδανικός! */
  }, mythic_charon: { 
    title: "Ο Χάρων και οι Χαμένες Ψυχές 🛶", 
    desc: "Ο απόκοσμος βαρκάρης του Κάτω Κόσμου δεν περιορίζεται μόνο στον Άδη! Πλέει σιωπηλά στα σκοτεινά νερά των ποταμών, ψάχνοντας για ψυχές που δεν έχουν βρει ακόμα τον δρόμο τους. Κωπηλατεί ασταμάτητα τη σάπια βάρκα του, περιτριγυρισμένος από τα γαλαζοπράσινα πνεύματα που τον ακολουθούν.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjrWC0jNirWiCjRmNPIXSX367jmDeCZw44zeVlZhVHn9Oj4Iw6A5gqgxiXmsQuIx_GVUzWgEtStyIgkIuYTftwTa8mRvJ5SL4wd6gNgnJbObe8wmrAfxW_XASDYDCYW-qLryxyOw0C4yYoAU0Sz125a_5KmoFxQP1slYHFdZkE6G55fzKIuvuUvK1_Ffpw/s320/Gemini_Generated_Image_vg1kg5vg1kg5vg1k.png", /* Μπορείς να βάλεις εικόνα με μια σκιώδη βάρκα/φάντασμα */
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783435743/dragon-studio-ghost-whisper-351569_qnwtfx.mp3" /* Ήχος από νερό που πλατσουρίζει αργά ή απόκοσμος άνεμος */
  }, mythic_bronzebull: { 
    title: "Οι Χαλκοταύροι 🔥", 
    desc: "Η απόλυτη μηχανική καταστροφή! Γιγάντιοι, ασταμάτητοι ταύροι κατασκευασμένοι εξολοκλήρου από χαλκό, φτιαγμένοι από τον θεό Ήφαιστο. Τα μεταλλικά τους σώματα δεν έχουν αίμα, αλλά έναν πύρινο πυρήνα. Κάθε φορά που χτυπούν τη μεταλλική τους οπλή στο έδαφος πετώντας σπίθες, ένα θανατηφόρο ρεύμα φωτιάς ξεπηδάει από το στόμα τους!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhS95ABVzjoQEQBhR-LQUljieAAWw9qCU1u0m0KuRqe01MpzWuuJbJCVVZx8PU2BsPKgYK3H0cScCiYI8uV8rRESHa5yy-REGJCgn72xRN6vnB8W3204-X7XfOxuf4gPQhxA7br2dMm4mNmbWUoDmd0Whq5Rl5A5-vD4Qch0tQK3GhpR0cdZdfYKtyPrqw/s320/Gemini_Generated_Image_dscsmodscsmodscs.png", /* Μπορείς να βάλεις μια εικόνα ενός φλεγόμενου μηχανικού ταύρου */
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783435287/mix_08s_audio-joiner.com_1_ovrado.mp3" /* Ένας ήχος από μέταλλο και φλόγιστρο (ή φωτιά) είναι το ιδανικό */
  }, mythic_arachne: { 
    title: "Η Αράχνη (Η Καταραμένη Υφάντρα) 🕷️", 
    desc: "Η θνητή υφάντρα που τόλμησε να προκαλέσει τη θεά Αθηνά και καταδικάστηκε να υφαίνει για πάντα στο σκοτάδι. Τώρα κρέμεται ανάποδα από τα σκοτεινά δέντρα του δάσους. Το δηλητηριώδες βλέμμα της παρακολουθεί αθόρυβα όποιον τολμήσει να μπλεχτεί στον ιστό της.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgwqAyp4kKPjL6ZGM2NZYnRzwxOrecqRjDHhztvIyqZ0MEmZUypGXhJob6PJbMBUL4bGLfTagCu3uF9ni_9DyyvuYbo26coqv3-J0ICi5Wk89SMkW44jlmYZumnhGMVkTRP-6G7xo1U7XzRePQNZcfcCfswRqToK85o-mJ7p5N7Qb1_Y8v6SnmRbVSPZEA/s320/Gemini_Generated_Image_ocg5bbocg5bbocg5.png", /* Βρες μια ωραία εικόνα αράχνης ή ιστού */
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783439276/dragon-studio-steam-hissing-386157_XHD7jhIR_tr4b5s.mp3" /* Ένας ήχος από 'κλικ' εντόμου ή αέρα ταιριάζει πολύ */
  }, mythic_storm: { 
    title: "Η Υπέρτατη Καταιγίδα 🌪️", 
    desc: "Το εκατοντακέφαλο τέρας που συγκλόνισε τον Όλυμπο, ηττημένος, αλλά αθάνατος, θάφτηκε στα έγκατα της γης, όπου η ανάσα του μεταμορφώθηκε στον πρώτο, καταστροφικό Τυφώνα. Τώρα, απελευθερώνει πύρινους ανέμους και ηφαιστειακή λάβα, έτοιμος να καταπιεί όποιον βρεθεί στο πέρασμά του.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiHCjL66a0L1DQdsRODXVv2UDN0qX1kPN0umkwW5_TjZKFyizLt6cuhAKfKi7Lll39QoV1Y2JVEZhHMqZ49RFJV4uYzgIFjVscAWQCbi_XI0yHkIZHtf6XqUjb3lABGsk5d-_WoVQb8QYT8D1i3-_0_K3uSiu_0E4OGBnRwl97hsrHQ093108dg04IMYHA/s320/c3cc1f12-d093-4c71-a602-f405d10efbe7.jpg",
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783439514/magiaz-hurricane-458503_k9kvjx.mp3"
  }, mythic_pegasus: { 
    title: "Ο Πήγασος (Το Ουράνιο Φως) ✨", 
    desc: "Μια αχτίδα φωτός στο σκοτάδι των τεράτων! Το θρυλικό, λαμπερό φτερωτό άλογο της μυθολογίας πετάει περήφανα στους ουρανούς της Πιερίας αφήνοντας πίσω του ένα μαγευτικό ίχνος από χρυσόσκονη και αστερόσκονη που καθαρίζει τον κόσμο.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhWDQrndmbU59LpeOWQKxyNbVDXG1c7TfoArMJVDdtafQoIg7D7PXt50doC7vyAA6aS7WWDpKafwiAKH3rkhWj-NTfUjVHPI3Hi-wBFvWjw73CbEfYKv4ZkEx9Z7tb9R8k77GdH3LzA9gpSsQSBYobxHPOI1NkuiYjyJmbFkYurTFCSeQZSpITnswPRpzA/s320/Gemini_Generated_Image_eyidkieyidkieyid.png", /* Μπορείς να βάλεις μια μαγική εικόνα του Πήγασου */
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783442527/dragon-studio-horse-neigh-515279_kdfezj.mp3" /* Ήχος από άλογο ή ένας μαγικός ήχος 'sparkle' (chimes) */
  }, mythic_sphinx: { 
    title: "Η Σφίγγα (Το Απόλυτο Αίνιγμα) 🦁", 
    desc: "Η αγέρωχη φύλακας των αρχαίων περασμάτων! Ένα πλάσμα με σώμα λιονταριού, τεράστια χρυσά φτερά αετού και πρόσωπο γυναίκας. Κάθεται ακίνητη πάνω στον μαρμάρινο κίονα της, όμως όποιος την πλησιάσει, θα δει τα μάτια της να λάμπουν καθώς λέει το θανάσιμο αίνιγμά της!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjEYp4aCcOUPkREwrSVeNAp_OZ4skmzbK8j6IHb7zvV0vo4yczugtoW9bzh5LYHEfVeWi3Ata6jtnm1kQPgXsEjYOFcHlhxz1nAhood7qoEYAAoUYju7UOk788pSVI17XUX_JkanVQV7Sp46chC2V6-NA-IhAJWBUV7VZ2-hTtXc7ZaWbZRB87pogQ0TiA/s320/Gemini_Generated_Image_lyg2q2lyg2q2lyg2.png", /* Μπορείς να βάλεις μια όμορφη εικόνα της Σφίγγας */
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783444073/freesound_community-flapping-39306_holrzv.mp3" /* Ένας ήχος από μαγικά 'chimes' ή ένας αέρας που σφυρίζει απόκοσμα */
  }, mythic_colchian: { 
    title: "Ο Δράκοντας της Κολχίδας 🐉", 
    desc: "Ο αιώνιος φύλακας του Ιερού Άλσους του Άρη! Ένας γιγάντιος δράκος τυλιγμένος σφιχτά γύρω από το δέντρο όπου κρέμεται το Χρυσόμαλλο Δέρας. Δεν κοιμάται ποτέ. Αν τον πλησιάσεις, το τεράστιο κεφάλι του θα ξετυλιχθεί αργά και αθόρυβα προς το μέρος σου. Μην τον κοιτάξεις, η υπνωτική του δύναμη είναι ακαταμάχητη!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi2cuKXQHtGbgBGJe7pjhZEitY9d2Mx2M3yYRg8Lu_90JBdVTM0mmbrez4NeIa4FlqboaUrlZjs_6DAdbAx0l9gDX9eJ5f1TQ13g0OHbnssIMCFmRBti_Ki8Ks4T_l90vjsDhWcnnQq7jrVipSUc22s39Ex9t1H5rO4dZRS2XrmgAc3kaqU-HqfAe8J8mo/s320/Gemini_Generated_Image_k12a31k12a31k12a.png", /* Μπορείς να βάλεις μια εικόνα Δράκου ή του Χρυσόμαλλου Δέρατος */
    sound: "https://res.cloudinary.com/drx2a5ane/video/upload/v1783171325/dragon-studio-monster-growl-376892_posw7h.mp3" /* Ένας ήχος από συριγμό φιδιού (hiss) ή μαγικό/απόκοσμο ambient */
  }, eco_arkouda: { 
    title: "Καφέ Αρκούδα 🐻", 
    desc: "Ο σιωπηλός άρχοντας των Πιερίων! Αν και τεράστια, τρέφεται κυρίως με άγρια φρούτα και μέλι, ενώ λειτουργεί ως ο «κηπουρός του δάσους». Μπορεί να τρέξει με ταχύτητα 50 χλμ/ώρα και έχει εκπληκτική όσφρηση!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEghb5e-MvCL_DHz27QTOY4AIedw8_z0T4eeU64q_Ottr3jmFRaRKNgwKYa3iDtNRG3FbdiMUtbhi077Tbql2cSObvrkzLOLCMhGJzH6w0Gn7WFef3uHrprWRFQx0W3KlESeO8Sm2VQIxjHc5OU0ZeQaFftXIUWLa-U2mU8DPGpiMfg-8XW-H4haRndz8eQ/s320/2026-07-08%2012_08_11-2025-09-25%2018_01_46-World%20of%20Warcraft.png.png", /* Βάλε εδώ το δικό σου link εικόνας όταν το έχεις */
    sound: "" 
  }, eco_agriogourouno: { 
  title: "Το Αγριογούρουνο των Δασών 🐗", 
  desc: "Στιβαρό, γρήγορο και επιβλητικό! Το αγριογούρουνο διασχίζει με ορμή τα πυκνά δάση βελανιδιάς και οξιάς της Πιερίας αναζητώντας την τροφή του. Με την αντοχή του, είναι ο πραγματικός «σκαπανέας» της φύσης, καθώς ανανεώνει το χώμα του δάσους με το πέρασμά του.", 
  img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEghUsiIs71NxILVyLrX-hW39uFt4kDRgHcYpzE0ppENmCFd-8RAr56htJhRHmMcVxTymS5qzguiPARbvxWtTpYLhyDvYOS6Kie7_BqHgsm1VIK12lEW3AzSBDABXXRDKfTbr0rqd0cqCYRmtaBkVCLY2idVjlq3Ad4gxPxrrQvW9NHtsrfnlKDMM2M2p0Q/s320/2026-07-08%2013_34_21-2025-09-25%2018_01_46-World%20of%20Warcraft.png",
  sound: "" // Άδειο string για να μην προσπαθεί να φορτώσει ανύπαρκτο αρχείο
}, sea_fokia: { 
    title: "Η Μονάχους μονάχους 🦭", 
    desc: "Η Μεσογειακή φώκια είναι ίσως ο πιο ντροπαλός και σπάνιος επισκέπτης του χάρτη μας! Πού και πού, κάνει μια βόλτα στα νερά του Θερμαϊκού, βγάζει το γλυκό της μουσούδι με τα μεγάλα μουστάκια έξω από το νερό για να μας πει ένα γρήγορο «γεια», και συνεχίζει το μεγάλο της ταξίδι στο Αιγαίο!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhw0CapX-lG9DYvMa7BMKm9dysH5Q1MVBilh9RV_A4g_JyFkQERTe1rBdCxR6MoZdmb0CHhnMwOe-_IIsX1w-nHCjd4QIk_TO5UjV6DRktfB3XKw5rDVG7VkzXudm6V2MdZLdS_gjzQLeri68VYs4XmDhM5m2QgwkSUgC1XAlb8Hcj71mf4oz43VW0sdZo/s320/2026-07-09%2000_57_15-2025-09-25%2018_01_46-World%20of%20Warcraft.png.png", /* Μια γλυκιά φωτογραφία φώκιας */
    sound: "" /* Ήχος από παφλασμό νερού (splash) */
  }, eco_alkyoni: { 
    title: "Η Αλκυόνη🐦", 
    desc: "Η πανέμορφη Αλκυόνη, το πουλί με τα  μπλε και πορτοκαλί φτερά που «ψαρεύει» αστραπιαία! Ο μύθος λέει πως ήταν μια θνητή που μεταμορφώθηκε σε πουλί, και ο Δίας, για να την προστατέψει, διατάζει κάθε Γενάρη να σταματούν οι καταιγίδες για να γεννάει τα αυγά της.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgEy12evyZcCpOleNYy3HV1hueGbkWXDnUIyfqs422Xi9Vkh7i6tXkxuhFr3jXKJDRMRPRTBb1I5b4GOr00ZN5Hl2dbTeqAZadvWnSKGlZ51dtpPV1qeWDL7toBIiMiUUJDujb2wOE0WBRRVOAncHuYXeuV-FiUvWnaWJbCKmGaSvq-28TGWSG5FLDUajI/s320/2026-07-09%2010_33_58-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: ""
  }, eco_skouros: { 
    title: "Ο Σκίουρος ο Ακροβάτης 🐿️", 
    desc: "Ο μικρός κοκκινωπός ακροβάτης των Πιερίων και του Ολύμπου! Με την τεράστια φουντωτή ουρά του, κάνει απίστευτα άλματα από κλαδί σε κλαδί. Σκαρφαλώνει αστραπιαία στον κορμό, σταματάει για ένα γρήγορο βλέμμα και κρύβεται αμέσως στις φυλλωσιές.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhvaPFj0CDENi9x3jFGNgJeiUuf-jpKO3TuW42qTvSZW65C2lRwT_ALOenFMwB877DRV6XTSPRp-WULjBBmGibrXiOCu-Y5943lB1IGFvzQkZtbFyzWz6ZKn44RQqSz7sasYupOlH9z-lFHzOyqB0wkineb9y7mHd7Mg4Zyh1o4cPvMbOMV2mHFl5YqBm8/s320/2026-07-09%2010_51_42-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: ""
  }, eco_wild_horse: { 
    title: "Τα  Άλογα της Πιερίας 🐎", 
    desc: "Αυτά τα περήφανα ζώα ζουν στους πρόποδες και τα ξέφωτα των βουνών, αποτελώντας ζωντανό κομμάτι του τοπίου. Με τις χαίτες τους να ανεμίζουν στην παραμικρή ριπή του αέρα, καλπάζουν με απίστευτη δύναμη, θυμίζοντάς μας τη μαγεία της άγριας ελληνικής φύσης.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjIib7M4VSrp3mbgWtrDhZw2V2LbgREAFajNyVeyS-0UXAp8omHpYEotc9zNcdUJqLlSb4fJK8_FHgjJu0PPN28b5RBOwXB72l62afjdH8ImmcAdV_bdpwoVnh55TWPluqrClF-R7ANhD5zPyqFOUzGj2kf2hGZsdF-Sfqd8bjrfE0cUb2iXMA5Qx8tu34/s320/2026-07-09%2011_01_23-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: ""
  }, eco_owl_watcher: { 
    title: "Η Κουκουβάγια 🦉", 
    desc: "Ο σοφός φύλακας των δασών μας! Κρυμμένη μέσα στις πυκνές φυλλωσιές των δέντρων, η κουκουβάγια παραμονεύει αμίλητη. Το σώμα της μένει εντελώς ακίνητο, αλλά το κεφάλι της γυρνάει σχεδόν ολόκληρο για να ελέγξει την περιοχή, ανοιγοκλείνοντας ξαφνικά τα τεράστια κίτρινα μάτια της.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg4LhFePkeB4ySLvSaNqkYDHQGMjKL3NmOJaZ4_kHUEawPhYYly2o5sEweThRaUPHuZ5UKIme94wm10rkgS1Ixhyphenhyphene5h-QsouGT4OhK_8sBkI1QjohZAGgiOoEKRZK2DlPBBQCBjnkz1-GO2TSCFpypEhDzX5Uexaod9uURGf9rxKkLq0AIAHnNtrHEueGg/s320/2026-07-09%2011_54_17-2025-09-25%2018_01_46-World%20of%20Warcraft.png.png", 
    sound: ""
  }, eco_firefly: { 
    title: "Οι Πυγολαμπίδες του Δάσους 🪰", 
    desc: "Η μαγεία της νύχτας στα δάση του Ολύμπου και των Πιερίων!  Όταν σκοτεινιάζει, χορεύουν ανάμεσα στα δέντρα σαν μικρά αστέρια, δημιουργώντας ένα αληθινό παραμύθι.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEj4tAb5DU6SWxy7VvDZFw-MJ2nZF4LP8xSPgyQav-1wKDjbsnCm4psrU6qYob9XgRAksxBAmJezivqnigXS1X8HNNRgACfMN4AmB0NberPArKTjFYMdFLRCnTjM2qk7f1JApNd5knrxmfZWl4eJj9bG04u7OTd_bQmC_zWOcTBFxMWJM9V0i1-7Adbe20Q/s320/2026-07-09%2011_59_16-2025-09-25%2018_01_46-World%20of%20Warcraft.png.png", 
    sound: ""
  }, eco_hedgehog: { 
    title: "Ο Σκαντζόχοιρος 🦔", 
    desc: "Ένας ήσυχος αλλά πανέξυπνος κάτοικος των λιβαδιών! Ο σκαντζόχοιρος δεν τρέχει γρήγορα για να γλιτώσει, ούτε επιτίθεται. Η άμυνά του είναι αλάνθαστη: μόλις νιώσει απειλή, μαζεύει το ευαίσθητο μουσουδάκι και τα ποδαράκια του προς τα μέσα και μετατρέπεται σε μια συμπαγή μπάλα από χιλιάδες σουβλερά αγκάθια.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiAFIxa92bhvwrO5CrvmicN0mPkCPHCVAygTIQgSDhSgKk4EoajenTtIWdBNzHNacGDGZwCN_6mrHvmNo1yksX50FJIjw4ILDk-YqUXvsgHAiAyfug9FQkL5NnKR9WTsuHTB3AdVhAYsCmh-VbuRWCPk4NjLIz8i_YMuRXcY848B41jhegjMKThN-ytEOI/s320/2026-07-09%2012_11_19-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: ""
  }, eco_apollo: { 
    title: "Η Πεταλούδα Απόλλων 🦋", 
    desc: "Το ιπτάμενο κόσμημα του βουνού των Θεών! Η πεταλούδα Απόλλων είναι ένα σπάνιο, προστατευόμενο είδος που αγαπά το υψόμετρο. Είναι τεράστια, κατάλευκη, και έχει εντυπωσιακά κόκκινα και μαύρα σημάδια στα φτερά της, που μοιάζουν με μάτια.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhoW-YCiGzl4wwYqg3SysBoNclHEBNEfazRD9pU8qI6o4RX7HMucles1FbXALK4xBAOFNhYzwKznXXrWJtygJczLn6xW3ydMBYl21K6FOB5fm40sp5E7BR6ZavNZxGbHTjprz_QncSonCnDHvStCYermVWSNajvRy3y0bw2PiNCF_k0CnYmofvmcynyHHg/s320/2026-07-09%2012_17_21-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" /* Ένας απαλός ήχος αέρα ή φύσης ταιριάζει τέλεια */
  }, eco_bat: { 
    title: "Η Νυχτερίδα 🦇", 
    desc: "Μην την φοβάσαι, είναι ένας από τους καλύτερους φίλους της φύσης! Οι νυχτερίδες συχνάζουν στις δροσερές σπηλιές του Ολύμπου και των Πιερίων, όπου κοιμούνται κρεμασμένες ανάποδα.  Πετούν χρησιμοποιώντας ένα φυσικό ραντάρ που λέγεται 'ηχοεντοπισμός'.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiwbl3ixu_iwdlce06e0COliSfU13m-H4VCMFkll1lhNv4FK7GGX3e1rdJsmP82dSsDDn_9PL_NxhbIH0gCQGnCctzZTQy_pOLRYaBOvqWatXbUO0lx36EnnizQ2sSd0J2stc_PTD_XHlQMyPekSUR2b5-4IxmobE9mm3g4Ec8ttS0Dg-NbQq4SNUU2DfI/s320/2026-07-09%2015_20_50-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" /* Ένας ήχος από φτερούγισμα ή υπερηχητικά 'κλικ' ταιριάζει απόλυτα */
  }, eco_frog: { 
    title: "Ο Δενδροβάτραχος  🐸", 
    desc: "Ο Δενδροβάτραχος είναι μικροσκοπικός, καταπράσινος και περνάει τη μέρα του καμουφλαρισμένος πάνω σε φύλλα. Για να φωνάξει το ταίρι του, φουσκώνει έναν τεράστιο σάκο κάτω από το στόμα του σαν μπαλόνι.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEj7CAanlxzOSkxslSh7NWSC_pA-rVoNkMHUfx6aMrfYJqI7gUNwN3MLz71ax5XIkQteEWypZKv03ODsrRCbcRAhg4u-3dBCZbRLlLS4ssv3ScOpRCll4GQ5X5rkwFmCEsIwpuoS3H5YEcfvwpCjYPs1m4wpypldyojQBK0BhPLRO3FD8VWFwYT3wK6fyow/s320/2026-07-09%2015_27_28-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" /* Ήχος από κόασμα (croaking) */
  }, eco_hoopoe: { 
    title: "Ο Τσαλαπετεινός🐦", 
    desc: " Ο Τσαλαπετεινός ξεχωρίζει εύκολα από το πολύ μακρύ, κυρτό του ράμφος, με το οποίο ψάχνει το χώμα για τροφή, αλλά κυρίως από το φανταστικό του λοφίο. Όταν θέλει να επικοινωνήσει ή όταν ξαφνιάζεται, ανοίγει τα φτερά του κεφαλιού του απότομα σαν μια πανέμορφη, πολύχρωμη βεντάλια!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiRGPUn6mCaO_khHMS4I3OEwRKNsDeVsVbesieRWrEzHvW0cxXAHfSF_c4d8iijfrtu46Fspj3TEG3jK4YgOJJwAy5FjLk_1QlMAL8g7kWHqcVrS-ugu4kjJnS0EymtLaW8URCa0cm03ufu35HZLPv3Mzpj4Zxxtuq9Z-MlgW9Doafuq5iChQV1cwEMrZ4/s320/2026-07-09%2015_54_04-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" /* Ένας ήχος από τη φύση ή το χαρακτηριστικό "ουπ-ουπ-ουπ" του τσαλαπετεινού */
  }, eco_hawk: { 
    title: "Το Γεράκι🦅", 
    desc: "Κοίτα ψηλά στον ουρανό πάνω από τα βουνά! Τα αρπακτικά πουλιά, όπως οι γερακίνες και οι αετοί, είναι οι μόνιμοι φύλακες του Ολύμπου και των Πιερίων. Πετάνε σε τεράστιους κύκλους για ώρες χωρίς να κουνήσουν καθόλου τα φτερά τους; Αυτό το καταφέρνουν χάρη στα ζεστά ρεύματα του αέρα που τα σπρώχνουν προς τα πάνω σαν αόρατο ασανσέρ!", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEivB4LyoWq_d_QE1Vr5jC1zxhr8XGIxgW8WqvH_TXVnPzOAPc2j0rbm09D2z11lI53OIA_KDNYJWH2hXOkXha1SZiaueBusmpjDvXkaylZ7DuhUMKCiljffubdS57oHWh0ofLE0CWrWbb22o9fRZPmrdx2yBhW7c60nHPBOkE3FogVGJz2WBL-4K0Q1sI4/s320/2026-07-09%2016_29_11-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: "" /* Ένα μακρόσυρτο, οξύ κάλεσμα γερακιού (hawk screech) είναι ιδανικό εδώ */
  }, eco_hare: { 
    title: "Ο Λαγός  🐇", 
    desc: "Ο πρωταθλητής της ταχύτητας και του καμουφλάζ! Ο λαγός της υπαίθρου βασίζεται στην εκπληκτική του ακοή και στα πανίσχυρα πίσω πόδια του, που του επιτρέπουν να τρέξει με ταχύτητα έως και 70 χιλιόμετρα την ώρα, κάνοντας ελιγμούς ζιγκ-ζαγκ. Σηκώνει απότομα το κεφάλι και τινάζει τα μεγάλα του αυτιά για να εντοπίσει και τον παραμικρό ήχο κινδύνου.", 
    img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh5FLbR1E5aGsdejdiZkzu5oQgmJJ9VBgHv_3Kupzhk6AMhKpbwwXJH1cK21Lj6GDljovHcD1H-BWcY7f0ubFiNnRX48DpqTN9KKUek4oU_ZaVm61sYQfzzuYJBDG__eq7V62vigi6u86aIXW5jOlKK8kydHfcyv9T9GVQqmYZ6vTWsV3EOjZcV4SJiPAM/s320/2026-07-09%2016_39_19-2025-09-25%2018_01_46-World%20of%20Warcraft.png", 
    sound: ""},
  };

  // ==========================================
  // 3. AUDIO ENGINE (Κεντρικός Έλεγχος Ήχου)
  // ==========================================
  const AudioEngine = {
    resetTrack: (audio) => {
      if (!audio) return;
      if (!audio.paused) audio.pause();
      try { audio.currentTime = 0; } catch (_) {}
    },

    toggleMute: () => {
      STATE.isSoundOn = !STATE.isSoundOn;
      if (DOM.soundBtn) DOM.soundBtn.textContent = STATE.isSoundOn ? "🔊" : "🔇";

      if (!STATE.isSoundOn) AudioEngine.stopAll();
      else AudioEngine.playOcean();
    },

    stopAll: () => {
      clearTimeout(STATE.audioTimers.stop);
      clearInterval(STATE.audioTimers.fade);
      AudioEngine.resetTrack(STATE.audioOcean);
      AudioEngine.resetTrack(STATE.audioCurrentPin);
    },

    playOcean: () => {
      if (!STATE.isSoundOn) return;

      clearTimeout(STATE.audioTimers.stop);
      clearInterval(STATE.audioTimers.fade);
      AudioEngine.resetTrack(STATE.audioCurrentPin);

      if (!STATE.audioOcean) {
        STATE.audioOcean = new Audio(CONFIG.oceanAudioUrl);
      }

      if (STATE.canFadeVolume === null) {
        try {
          STATE.audioOcean.volume = 0.9;
          STATE.canFadeVolume = Math.abs(STATE.audioOcean.volume - 0.9) < 0.05;
          STATE.audioOcean.volume = 1.0;
        } catch (_) {
          STATE.canFadeVolume = false;
        }
      } else if (STATE.canFadeVolume) {
        STATE.audioOcean.volume = 1.0;
      }

      if (STATE.audioOcean.paused) {
        STATE.audioOcean.play().catch(() => {});
      }

      if (!STATE.canFadeVolume) {
        STATE.audioTimers.stop = setTimeout(AudioEngine.stopAll, 8000);
        return;
      }

      STATE.audioTimers.stop = setTimeout(() => {
        let fadeSteps = 10;
        STATE.audioTimers.fade = setInterval(() => {
          fadeSteps--;
          try { STATE.audioOcean.volume = Math.max(0, fadeSteps / 10); } catch (_) {}
          if (fadeSteps <= 0) AudioEngine.stopAll();
        }, 200);
      }, 6000);
    },

 playPin: (url, force = false) => {
      if (!force && !STATE.isSoundOn) return;
      AudioEngine.stopAll();
      if (!url) return;

      if (!STATE.audioCurrentPin) {
        STATE.audioCurrentPin = new Audio();
        try { STATE.audioCurrentPin.volume = 0.8; } catch (_) {}
      }
      STATE.audioCurrentPin.src = url;
      STATE.audioCurrentPin.play().catch(() => {});
    }
  };

  const NarrationEngine = {
    supported: Boolean('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window),
    session: 0,

    syncBtn(active) {
      STATE.isSpeaking = active;
      if (!DOM.ttTtsBtn) return;
      DOM.ttTtsBtn.classList.toggle('is-speaking', active);
      DOM.ttTtsBtn.textContent = active ? '⏹️' : '🗣️';
      DOM.ttTtsBtn.title = active ? 'Διακοπή αφήγησης' : 'Αφήγηση κειμένου';
    },

    stop() {
      this.session++;
      if (STATE.isSpeaking && this.supported) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
      this.syncBtn(false);
    },

    extractSpeechText() {
      const rawTitle = DOM.ttTitle?.textContent || '';
      const rawDescHtml = DOM.ttDesc?.innerHTML || '';
      const tmp = document.createElement('div');
      tmp.innerHTML = rawDescHtml.replace(/<br\s*\/?>/gi, '. ');
      const combined = `${rawTitle}. ${tmp.textContent || ''}`;
      return combined
        .replace(/(?:[\u{1F1E6}-\u{1F1FF}]{2}|[\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Emoji_Modifier}\u200D\uFE0E\uFE0F\u2600-\u27BF])/gu, ' ')
        .replace(/\s+([.!?;;,:])/g, '$1')
        .replace(/\.{2,}/g, '.')
        .replace(/\s+/g, ' ')
        .trim();
    },

    toggle() {
      if (!this.supported) return;
      if (STATE.isSpeaking) {
        this.stop();
        return;
      }
      const text = this.extractSpeechText();
      if (!text) return;

      window._stopSchoolTts?.();
      AudioEngine.stopAll();

      try { window.speechSynthesis.cancel(); } catch (_) {}
      const mySession = ++this.session;
      const utt = new SpeechSynthesisUtterance(text);
      const voice = window._pickSchoolTtsVoice?.('el-GR')
        || (window.speechSynthesis.getVoices?.() || []).find(v => /^el\b/i.test(v.lang || ''));
      if (voice) {
        utt.voice = voice;
        utt.lang = voice.lang || 'el-GR';
      } else {
        utt.lang = 'el-GR';
      }
      utt.rate = 0.96;

      this.syncBtn(true);
      utt.onend = () => { if (mySession === this.session) this.syncBtn(false); };
      utt.onerror = () => { if (mySession === this.session) this.syncBtn(false); };
      window.speechSynthesis.speak(utt);
    }
  };

document.addEventListener('visibilitychange', () => {
    if (document.hidden && STATE.isSpeaking) NarrationEngine.stop();
  });
  window.addEventListener('pagehide', () => NarrationEngine.stop());
  window.addEventListener('pt:audio-start', (e) => {
    if (e.detail !== AudioEngine) {
      AudioEngine.stopAll();
      NarrationEngine.stop();
    }
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest?.('.pieria-tolkien-widget-1')) {
      AudioEngine.stopAll();
      NarrationEngine.stop();
    }
  }, true);

  // ==========================================
  // 4. SVG OBSERVER & MAP ENGINE
  // ==========================================
const SvgObserver = {
    observer: null,

    init() {
      const style = document.createElement('style');
      style.textContent = `
        .rima-svg-paused, .rima-svg-paused *,
        .rima-motion-paused .t-boat,
        .rima-motion-paused .t-dolphin,
        .rima-motion-paused .t-bird,
        .rima-motion-paused .compass-needle,
        .rima-motion-paused .banner-peristasi .banner-label::after,
        .rima-motion-paused .mythic-banner.active,
        .rima-motion-paused .mythic-banner.active *,
        .rima-motion-paused .eco-banner.active,
        .rima-motion-paused .eco-banner.active *,
        .rima-motion-paused #map-dark-overlay,
        .rima-motion-paused #map-dark-overlay::before {
          animation-play-state: paused !important;
        }
   #map-target-ring,
        .is-peeking-map .is-map-target,
        .is-peeking-map .is-map-target *,
        #map-dark-overlay.rima-fx-burst,
        #map-dark-overlay.rima-fx-burst::before {
          animation-play-state: running !important;
        }
        .rima-hard-paused #map-target-ring {
          animation-play-state: paused !important;
        }
        #map-dark-overlay.fx-lightning {
          display: block !important;
          mix-blend-mode: normal !important;
          z-index: 60 !important;
          transition: none !important;
          animation: rima-lightning-burst 1.7s ease-out 1 forwards !important;
        }
        @keyframes rima-lightning-burst {
          0%        { background-color: rgba(20, 22, 32, 0.70); }
          7%        { background-color: rgba(245, 250, 255, 0.92); }
          13%       { background-color: rgba(20, 22, 32, 0.50); }
          19%       { background-color: rgba(230, 245, 255, 0.88); }
          30%       { background-color: rgba(18, 20, 30, 0.74); }
          46%       { background-color: rgba(215, 238, 255, 0.52); }
          68%, 100% { background-color: rgba(20, 22, 32, 0.70); }
        }
      `;
      document.head.appendChild(style);

      if (!('IntersectionObserver' in window)) return;

      this.observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle('rima-svg-paused', !entry.isIntersecting);
        }
      }, { rootMargin: '40px' });
    },

    observe(el) {
      this.observer?.observe(el);
    },

    unobserve(el) {
      this.observer?.unobserve(el);
    }
  };

 const MotionEngine = {
    root: null,
    isPaused: false,
    isHardPaused: false,
    isTabHidden: document.hidden,
    isOffscreen: false,
    isTouchMoving: false,
    isPointerDragging: false,
    isScrolling: false,
    isIdle: false,
    fxBurstActive: false,
    activeListeners: false,
    scrollTimer: null,
    fxBurstTimer: null,
    idleTimer: null,
    lastIdleReset: 0,

    init() {
      this.root = DOM.mapArea?.closest('.pieria-tolkien-widget')
        || (DOM.rimaContainer?.contains(DOM.mapArea) ? DOM.rimaContainer : null)
        || DOM.mapArea?.parentElement
        || DOM.mapArea;
      if (!this.root) return;

      let tStartX = 0, tStartY = 0;
      let pDown = false, pStartX = 0, pStartY = 0;

      const markScrolling = (e) => {
        if (this.isOffscreen || this.isTabHidden) return;
        if (e?.target && (e.target.id === 'tt-desc' || e.target.id === 'tcx-grid')) return;
        if (!this.isScrolling) {
          this.isScrolling = true;
          this.update();
        }
        clearTimeout(this.scrollTimer);
        this.scrollTimer = setTimeout(() => {
          this.isScrolling = false;
          this.wakeIdle(true);
          this.update();
        }, 180);
      };

      const onTouchStart = (e) => {
        if (this.isOffscreen || this.isTabHidden) return;
        this.wakeIdle();
        if (e.target?.closest?.('#tolkien-tooltip, #tolkien-codex')) return;
        if (e.touches.length === 1) {
          tStartX = e.touches[0].clientX;
          tStartY = e.touches[0].clientY;
        } else if (e.touches.length > 1 && !this.isTouchMoving) {
          this.isTouchMoving = true;
          this.update();
        }
      };

      const onTouchMove = (e) => {
        if (this.isOffscreen || this.isTabHidden || this.isTouchMoving) return;
        if (e.target?.closest?.('#tolkien-tooltip, #tolkien-codex')) return;
        if (e.touches.length > 1 ||
            Math.abs(e.touches[0].clientX - tStartX) > 7 ||
            Math.abs(e.touches[0].clientY - tStartY) > 7) {
          this.isTouchMoving = true;
          this.update();
        }
      };

      const handleTouchEnd = (e) => {
        if (!e.touches || e.touches.length === 0) {
          if (!this.isTouchMoving) return;
          this.isTouchMoving = false;
          markScrolling();
        }
      };

      const onWindowPointerMove = (e) => {
        if (!pDown || this.isPointerDragging || e.pointerType === 'touch') return;
        if (Math.abs(e.clientX - pStartX) > 3 || Math.abs(e.clientY - pStartY) > 3) {
          this.isPointerDragging = true;
          this.update();
        }
      };

      const endPointerDrag = (e) => {
        if (e && e.pointerType === 'touch') return;
        pDown = false;
        window.removeEventListener('pointermove', onWindowPointerMove, true);
        window.removeEventListener('pointerup', endPointerDrag, true);
        window.removeEventListener('pointercancel', endPointerDrag, true);
        if (this.isPointerDragging) {
          this.isPointerDragging = false;
          this.wakeIdle(true);
          this.update();
        }
      };

      const onRootPointerDown = (e) => {
        this.wakeIdle();
        if (e.pointerType === 'touch') return;
        pDown = true;
        pStartX = e.clientX;
        pStartY = e.clientY;
        window.addEventListener('pointermove', onWindowPointerMove, { capture: true, passive: true });
        window.addEventListener('pointerup', endPointerDrag, { capture: true, passive: true });
        window.addEventListener('pointercancel', endPointerDrag, { capture: true, passive: true });
      };

      const onRootPointerMove = (e) => {
        if (e.pointerType !== 'touch') this.wakeIdle();
      };

      const syncListeners = (enable) => {
        if (enable && !this.activeListeners) {
          window.addEventListener('scroll', markScrolling, { capture: true, passive: true });
          this.root.addEventListener('wheel', markScrolling, { capture: true, passive: true });
          window.addEventListener('touchstart', onTouchStart, { capture: true, passive: true });
          window.addEventListener('touchmove', onTouchMove, { capture: true, passive: true });
          window.addEventListener('touchend', handleTouchEnd, { capture: true, passive: true });
          window.addEventListener('touchcancel', handleTouchEnd, { capture: true, passive: true });
          this.root.addEventListener('pointerdown', onRootPointerDown, { capture: true, passive: true });
          this.root.addEventListener('pointermove', onRootPointerMove, { passive: true });
          this.activeListeners = true;
        } else if (!enable && this.activeListeners) {
          window.removeEventListener('scroll', markScrolling, true);
          this.root.removeEventListener('wheel', markScrolling, true);
          window.removeEventListener('touchstart', onTouchStart, true);
          window.removeEventListener('touchmove', onTouchMove, true);
          window.removeEventListener('touchend', handleTouchEnd, true);
          window.removeEventListener('touchcancel', handleTouchEnd, true);
          this.root.removeEventListener('pointerdown', onRootPointerDown, true);
          this.root.removeEventListener('pointermove', onRootPointerMove);
          endPointerDrag();
          this.activeListeners = false;
          clearTimeout(this.scrollTimer);
          clearTimeout(this.idleTimer);
          this.isScrolling = false;
          this.isTouchMoving = false;
        }
      };

      document.addEventListener('visibilitychange', () => {
        this.isTabHidden = document.hidden;
        const active = !this.isTabHidden && !this.isOffscreen;
        syncListeners(active);
        if (!active) {
          clearTimeout(this.idleTimer);
          this.update();
        } else {
          this.wakeIdle(true);
        }
      });

      window.addEventListener('blur', () => {
        endPointerDrag();
        if (this.isTouchMoving) {
          this.isTouchMoving = false;
          this.update();
        }
      }, { passive: true });

      if ('IntersectionObserver' in window) {
        const rootObserver = new IntersectionObserver((entries) => {
          for (const entry of entries) {
            this.isOffscreen = !entry.isIntersecting;
          }
          const active = !this.isTabHidden && !this.isOffscreen;
          syncListeners(active);
          if (!active) {
            clearTimeout(this.idleTimer);
            this.update();
          } else {
            this.wakeIdle(true);
          }
        }, { rootMargin: '50px' });
        rootObserver.observe(this.root);
      } else {
        syncListeners(true);
      }

     this.wakeIdle(true);
      this.update();
    },

    wakeIdle(force = false) {
      const now = performance.now();
      if (!force && !this.isIdle && (now - this.lastIdleReset < 1500)) return;
      this.lastIdleReset = now;

      const wasIdle = this.isIdle;
      this.isIdle = false;
      clearTimeout(this.idleTimer);

    if (!this.isTabHidden && !this.isOffscreen && !STATE.isTooltipOpen && !STATE.isCodexOpen) {
        this.idleTimer = setTimeout(() => {
          this.isIdle = true;
          this.update();
        }, CONFIG.idleTimeoutMs);
      }

      if (wasIdle) this.update();
    },

    onTooltipOpen(hasAtmosphere) {
      clearTimeout(this.scrollTimer);
      clearTimeout(this.idleTimer);
      this.isScrolling = false;
      this.clearBurst(false);

      if (hasAtmosphere && DOM.overlay) {
        this.fxBurstActive = true;
        this.fxBurstTimer = setTimeout(() => {
          this.fxBurstActive = false;
          if (DOM.overlay?.classList.contains('fx-lightning')) {
            DOM.overlay.getAnimations?.({ subtree: true }).forEach(a => {
              try { a.currentTime = 0; } catch (_) {}
            });
          }
          this.update();
        }, 1800);
      }
      this.update();
    },

    onTooltipClose() {
      this.clearBurst(false);
      this.wakeIdle(true);
      this.update();
    },

    clearBurst(shouldUpdate = true) {
      clearTimeout(this.fxBurstTimer);
      this.fxBurstTimer = null;
      this.fxBurstActive = false;
      if (DOM.overlay) DOM.overlay.classList.remove('rima-fx-burst');
      if (shouldUpdate) this.update();
    },

    update() {
      if (!this.root) return;

     const userBusy = this.isTabHidden || this.isOffscreen || this.isTouchMoving || this.isPointerDragging || this.isScrolling;
      const nextPaused = userBusy || this.isIdle || STATE.isTooltipOpen || STATE.isCodexOpen;
      const canRunBurst = this.fxBurstActive && !userBusy;

      if (DOM.overlay) {
        DOM.overlay.classList.toggle('rima-fx-burst', canRunBurst);
        if (!this.root.contains(DOM.overlay)) {
          DOM.overlay.classList.toggle('rima-motion-paused', nextPaused);
        }
      }

  const nextIdlePaused = this.isIdle && !userBusy;
      if (nextIdlePaused !== Boolean(this.isIdlePaused)) {
        this.isIdlePaused = nextIdlePaused;
        this.root.classList.toggle('rima-idle-paused', nextIdlePaused);
      }
      if (userBusy !== this.isHardPaused) {
        this.isHardPaused = userBusy;
        this.root.classList.toggle('rima-hard-paused', userBusy);
      }
      if (nextPaused === this.isPaused) return;
      this.isPaused = nextPaused;
      this.root.classList.toggle('rima-motion-paused', nextPaused);
    }
  };

 const WORLD_META = Object.freeze({
    sights: {
      defaultSub: 'basic',
      titles: { basic: '🏰 Βασικά Αξιοθέατα', extra: '🧭 Κρυφά Μονοπάτια', all: '🏰 Όλα τα Αξιοθέατα' },
      pills: (c) => [
        { key: 'basic', label: `⭐ Βασικά (${c.basic})` },
        { key: 'extra', label: `🧭 Κρυφά (${c.extra})` },
        { key: 'all',   label: `🗺️ Όλα (${c.all})` }
      ]
    },
    myth: {
      defaultSub: 'all',
      titles: { all: '⚡ Μύθοι & Τέρατα', monsters: '🐉 Μυθικά Τέρατα', legends: '🏛️ Θεοί & Θρύλοι' },
      pills: (c) => [
        { key: 'all',      label: `✨ Όλα (${c.all})` },
        { key: 'monsters', label: `🐉 Τέρατα (${c.monsters})` },
        { key: 'legends',  label: `🏛️ Μύθοι (${c.legends})` }
      ]
    },
    eco: {
      defaultSub: 'all',
      titles: { all: '🌿 Άγρια Φύση Πιερίας', animals: '🐾 Ζώα & Πουλιά', flora: '🌿 Φυτά & Βυθός' },
      pills: (c) => [
        { key: 'all',     label: `🌍 Όλα (${c.all})` },
        { key: 'animals', label: `🐾 Ζώα (${c.animals})` },
        { key: 'flora',   label: `🌿 Φυτά (${c.flora})` }
      ]
    }
  });

  const STEP_BADGES = Object.freeze({
    basic: '🏰 Τόπος',
    extra: '🧭 Τόπος',
    monsters: '🐉 Τέρας',
    legends: '⚡ Μύθος',
    animals: '🐾 Ζώο',
    flora: '🌿 Φύση'
  });

  const MapEngine = {
    setWorld: (world, customSub = null, isInitialLoad = false) => {
      const meta = WORLD_META[world];
      if (!meta) return;

      let nextSub = customSub;
      if (!nextSub) {
        if (!isInitialLoad && STATE.world === world && world === 'sights') {
          nextSub = STATE.subFilter === 'basic' ? 'all' : 'basic';
        } else {
          nextSub = meta.defaultSub;
        }
      }

 if (STATE.isCodexOpen) CodexEngine.close();
      TooltipEngine.hide();
      if (!isInitialLoad) AudioEngine.playOcean();

      STATE.world = world;
      STATE.subFilter = nextSub;

      if (DOM.mapArea) DOM.mapArea.dataset.world = world;
      if (DOM.worldDock) DOM.worldDock.dataset.world = world;

      for (const tab of DOM.worldTabs) {
        const active = tab.dataset.arg === world;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      }

      MapEngine.renderSubFilters();
      MapEngine.applyVisibility();
    },

  setSubFilter: (subKey) => {
      if (!subKey || STATE.subFilter === subKey) return;
      if (STATE.isCodexOpen) CodexEngine.close();
      TooltipEngine.hide();
      STATE.subFilter = subKey;
      if (DOM.subFiltersBox) {
        DOM.subFiltersBox.querySelectorAll('.pt-subfilter-btn').forEach(btn => {
          btn.classList.toggle('is-active', btn.dataset.arg === subKey);
        });
      }
      MapEngine.applyVisibility();
    },

    renderSubFilters: () => {
      if (!DOM.subFiltersBox || !DOM.counts) return;
      const meta = WORLD_META[STATE.world];
      const pills = meta.pills(DOM.counts[STATE.world]);
      DOM.subFiltersBox.innerHTML = pills.map(p =>
        `<button type="button" class="pt-subfilter-btn${p.key === STATE.subFilter ? ' is-active' : ''}" data-cmd="setSubFilter" data-arg="${p.key}">${p.label}</button>`
      ).join('');
    },

    applyVisibility: () => {
      const activeList = [];
      for (const item of DOM.items) {
        const matchWorld = item.world === STATE.world;
        const matchSub = STATE.subFilter === 'all' || item.subType === STATE.subFilter;
        const isVis = matchWorld && matchSub;

        if (isVis) activeList.push(item);

        if (item.isBanner) {
          item.el.classList.toggle('visible-group', isVis);
          item.el.classList.toggle('hidden-group', !isVis);
        } else {
          const wasActive = item.el.classList.contains('active');
          if (isVis && !wasActive) {
            item.el.classList.add('active');
            SvgObserver.observe(item.el);
          } else if (!isVis && wasActive) {
            SvgObserver.unobserve(item.el);
            item.el.classList.remove('active', 'rima-svg-paused');
          }
        }
      }
      STATE.activeItems = activeList;
      MapEngine.updateSubtitle();
    },

  updateSubtitle: () => {
      if (DOM.codexCnt) {
        DOM.codexCnt.textContent = `${STATE.visitedIds.size}/${DOM.items.length}`;
      }
      if (!DOM.ptSubtitle) return;
      const meta = WORLD_META[STATE.world];
      const label = meta?.titles[STATE.subFilter] || 'Πιερία';
      const total = STATE.activeItems.length;
      let seen = 0;
      for (const it of STATE.activeItems) {
        if (STATE.visitedIds.has(it.placeId)) seen++;
      }
      DOM.ptSubtitle.textContent = `${label} · Ανακαλύψατε ${seen} από ${total}`;
    },
    applyAtmosphere: (placeId, hadLightning = false) => {
      if (!DOM.overlay) return;
      if (hadLightning && CONFIG.atmospheres['fx-lightning'].has(placeId)) {
        void DOM.overlay.offsetWidth;
      }
      for (const [cssClass, placeSet] of Object.entries(CONFIG.atmospheres)) {
        if (placeSet.has(placeId)) {
          if (cssClass === 'petrified-map') {
            DOM.mapArea?.classList.add('petrified-map');
          } else {
            DOM.overlay.classList.add(cssClass);
          }
          STATE.hasActiveAtmosphere = true;
        }
      }
    }
  };

  // ==========================================
  // 5. IMAGE LOADER, TOOLTIP & ΓΡΙΦΟΙ
  // ==========================================
  const toFastMapImg = (url) => (url && /(?:blogger\.googleusercontent\.com|bp\.blogspot\.com)/i.test(url))
    ? url.replace(/\/(?:w\d+-h\d+|s\d+)(?:-[^/]+)?\//, '/w400-rw/')
    : (url || '');

 const ImageLoader = {
    warmedUrls: new Set(),
    warm(placeId) {
      const url = toFastMapImg(window.MYTHIC_DB?.[placeId]?.img);
      if (!url || this.warmedUrls.has(url)) return;
      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (conn && (conn.saveData || /2g/.test(conn.effectiveType || ''))) return;
      const limit = window.innerWidth <= 768 ? 14 : 32;
      if (this.warmedUrls.size >= limit) {
        const oldest = this.warmedUrls.values().next().value;
        this.warmedUrls.delete(oldest);
      }
      this.warmedUrls.add(url);
      const img = new Image();
      img.decoding = 'async';
      img.src = url;
      img.decode?.().catch(() => {});
    }
  };

  const TREASURE_TEXTS = Object.freeze({
    1: { t: "📜 Παλιά Περγαμηνή", d: "Τα κατάφερες! Η περγαμηνή γράφει:<br><br><i>«Ο επόμενος θησαυρός είναι ένα αρχαίο νόμισμα. Κρύβεται στα βόρεια, δίπλα σε ένα σπουδαίο αρχαίο λιμάνι, εκεί όπου βρέθηκαν τα πρώτα δείγματα της ελληνικής γραφής...»</i>" },
    2: { t: "🪙 Αρχαίο Νόμισμα", d: "Υπέροχα! Ταξίδεψες μέχρι την Αρχαία Μεθώνη και βρήκες το νόμισμα! Πάνω του έχει χαραγμένο το τελευταίο στοιχείο:<br><br><i>«Το τελικό έπαθλο φυλάσσεται τέρμα νότια, δίπλα στα μεγάλα πέτρινα τείχη του κάστρου που βρέχονται από το Αιγαίο...»</i>" },
    3: { t: "💍 Το Δαχτυλίδι της Πιερίας!", d: "<h3 style='color:#c29b38; margin: 0;'>ΣΥΓΧΑΡΗΤΗΡΙΑ!</h3><br>Ανακάλυψες τον μεγάλο θησαυρό, έλυσες όλους τους γρίφους και ολοκλήρωσες την περιπέτεια με επιτυχία!" }
  });

  const TooltipEngine = {
    clearTargetHighlight: () => {
      clearTimeout(STATE.hintTimer);
      STATE.hintTimer = null;
      if (STATE.currentPlaceId) {
        DOM.itemById.get(STATE.currentPlaceId)?.el.classList.remove('is-map-target');
      }
      DOM.targetRing?.classList.remove('active', 'is-hint-beacon');
    },

 positionTargetRing: (item, preRects = null) => {
      const ring = DOM.targetRing;
      if (!ring || !item?.el || !DOM.mapArea) return;

      const mapRect = preRects ? preRects.mapRect : DOM.mapArea.getBoundingClientRect();
      const elRect = preRects ? preRects.elRect : item.el.getBoundingClientRect();
      if (!mapRect.width || !elRect.width) {
        ring.style.width = '54px';
        ring.style.height = '54px';
        ring.style.borderRadius = '50%';
        ring.style.left = item.leftPct + '%';
        ring.style.top = item.topPct + '%';
        ring.classList.add('active');
        return;
      }

      const baseW = preRects ? preRects.mapOffsetW : DOM.mapArea.offsetWidth;
      const scale = mapRect.width / (baseW || mapRect.width) || 1;
      const cx = (elRect.left + elRect.width / 2 - mapRect.left) / scale;
      const cy = (elRect.top + elRect.height / 2 - mapRect.top) / scale;

      if (item.isBanner) {
        ring.style.width = Math.round(elRect.width / scale + 14) + 'px';
        ring.style.height = Math.round(elRect.height / scale + 12) + 'px';
        ring.style.borderRadius = '8px';
      } else {
        const s = Math.max(46, Math.min(76, Math.round(Math.max(elRect.width, elRect.height) / scale + 10)));
        ring.style.width = s + 'px';
        ring.style.height = s + 'px';
        ring.style.borderRadius = '50%';
      }

      ring.style.left = cx.toFixed(1) + 'px';
      ring.style.top = cy.toFixed(1) + 'px';
      ring.classList.add('active');
    },

    centerOnItemIfZoomed: (item) => {
      if (!STATE.panzoom || !item?.el || !DOM.mapArea) return;
      const scale = STATE.panzoom.getScale();
      if (scale <= 1.05) return;
      const wrap = DOM.mapArea.parentElement;
      if (!wrap) return;
      const wRect = wrap.getBoundingClientRect();
      const eRect = item.el.getBoundingClientRect();
      if (!wRect.width || !eRect.width) return;
      const dx = (wRect.left + wRect.width / 2 - (eRect.left + eRect.width / 2)) / scale;
      const dy = (wRect.top + wRect.height / 2 - (eRect.top + eRect.height / 2)) / scale;
      const cur = STATE.panzoom.getPan();
      STATE.panzoom.pan(cur.x + dx, cur.y + dy, { animate: true });
    },

    syncPeekUI: (item) => {
      if (!DOM.tooltip) return;
      DOM.tooltip.classList.toggle('is-peeking', STATE.isPeeking);
      DOM.tooltip.classList.toggle('is-peek-top', STATE.isPeeking && Boolean(item && item.topPct >= 66));
      MotionEngine.root?.classList.toggle('is-peeking-map', STATE.isPeeking);
      if (DOM.ttPeekBtn) {
        DOM.ttPeekBtn.classList.toggle('is-active', STATE.isPeeking);
        DOM.ttPeekBtn.textContent = STATE.isPeeking ? '📜 Κάρτα' : '👁️ Θέση';
      }
    },

    togglePeek: () => {
      if (!STATE.isTooltipOpen) return;
      STATE.isPeeking = !STATE.isPeeking;
      const item = STATE.currentPlaceId ? DOM.itemById.get(STATE.currentPlaceId) : null;
      TooltipEngine.syncPeekUI(item);
      if (item) TooltipEngine.positionTargetRing(item);
    },

    step: (dir) => {
      const list = STATE.activeItems;
      if (!list.length) return;
      let idx = list.findIndex(it => it.placeId === STATE.currentPlaceId);
      if (idx === -1) idx = 0;
      else idx = (idx + dir + list.length) % list.length;
      const nextItem = list[idx];
      TooltipEngine.show(nextItem.placeId, nextItem.el, true);
      TooltipEngine.centerOnItemIfZoomed(nextItem);
    },

  show: (placeId, bannerEl = null, keepPeekMode = false) => {
      const data = window.MYTHIC_DB[placeId];
      if (!data) return;

      const item = DOM.itemById.get(placeId);
      const preRects = (item?.el && DOM.mapArea) ? {
        mapRect: DOM.mapArea.getBoundingClientRect(),
        elRect: item.el.getBoundingClientRect(),
        mapOffsetW: DOM.mapArea.offsetWidth
      } : null;
      const targetEl = bannerEl || item?.el || null;
      const hadLightning = Boolean(DOM.overlay?.classList.contains('fx-lightning'));

      // Καθαρισμός προηγούμενου σημείου χωρίς κλείσιμο της περγαμηνής (μηδενικό τρεμόπαιγμα)
      AudioEngine.resetTrack(STATE.audioCurrentPin);
      if (STATE.hasActiveAtmosphere) {
        DOM.overlay?.classList.remove(...CONFIG.atmosphereClasses);
        DOM.mapArea?.classList.remove('petrified-map');
        STATE.hasActiveAtmosphere = false;
      }
      MotionEngine.clearBurst(false);
      TooltipEngine.clearTargetHighlight();

      if (!keepPeekMode) STATE.isPeeking = false;
   STATE.currentPlaceId = placeId;
      const isNewDiscovery = !STATE.visitedIds.has(placeId);
      STATE.visitedIds.add(placeId);
      if (isNewDiscovery || placeId === 'peristasi') StorageEngine.save();

      if (targetEl) {
        targetEl.classList.add('visited-banner', 'is-map-target');
      }
      MapEngine.updateSubtitle();

      if (DOM.ttTitle) DOM.ttTitle.innerHTML = data.title;
      if (DOM.ttDesc) {
        DOM.ttDesc.innerHTML = data.desc;
        DOM.ttDesc.scrollTop = 0;
      }

      // Ενημέρωση μετρητή & βελών πλοήγησης + προφόρτωση γειτονικών εικόνων
      const list = STATE.activeItems;
      const idx = list.findIndex(it => it.placeId === placeId);
      const canStep = idx !== -1 && list.length > 1;
      if (DOM.ttCounter) {
        const prefix = STEP_BADGES[item?.subType] || '📍 Σημείο';
        DOM.ttCounter.textContent = idx !== -1 ? `${prefix} ${idx + 1} / ${list.length}` : prefix;
      }
      if (DOM.ttPrevBtn) DOM.ttPrevBtn.hidden = !canStep;
      if (DOM.ttNextBtn) DOM.ttNextBtn.hidden = !canStep;
      if (DOM.ttPeekBtn) DOM.ttPeekBtn.hidden = !item;

      if (canStep) {
        ImageLoader.warm(list[(idx + 1) % list.length].placeId);
        ImageLoader.warm(list[(idx - 1 + list.length) % list.length].placeId);
      }

      const imgEl = DOM.ttImg;
      if (imgEl) {
        if (data.img) {
          const fastUrl = toFastMapImg(data.img);
          imgEl.decoding = 'async';
          if (imgEl.dataset.curSrc !== fastUrl) {
            imgEl.style.opacity = '0';
            const revealImg = () => {
              if (imgEl.dataset.curSrc === fastUrl) imgEl.style.opacity = '1';
            };
            imgEl.onload = () => {
              if (imgEl.decode) imgEl.decode().then(revealImg).catch(revealImg);
              else revealImg();
            };
            imgEl.onerror = () => {
              imgEl.onerror = () => { delete imgEl.dataset.curSrc; imgEl.style.display = 'none'; };
              imgEl.src = data.img;
            };
            imgEl.dataset.curSrc = fastUrl;
            imgEl.src = fastUrl;
            if (imgEl.complete && imgEl.naturalWidth > 0) revealImg();
          } else {
            imgEl.style.opacity = '1';
          }
          imgEl.style.display = 'block';
        } else {
          imgEl.onload = null;
          imgEl.onerror = null;
          delete imgEl.dataset.curSrc;
          imgEl.removeAttribute('src');
          imgEl.style.display = 'none';
        }
      }

      NarrationEngine.stop();
      if (DOM.ttSfxBtn) DOM.ttSfxBtn.hidden = !data.sound;
      if (DOM.ttTtsBtn && NarrationEngine.supported) DOM.ttTtsBtn.hidden = false;

      if (placeId === 'peristasi') {
        STATE.questStarted = true;
        DOM.treasures[1]?.classList.remove('hidden-treasure');
        QuestEngine.updateBadge();
      }

  TooltipEngine.syncPeekUI(item);
      if (item) TooltipEngine.positionTargetRing(item, preRects);

      AudioEngine.playPin(data.sound);
      MapEngine.applyAtmosphere(placeId, hadLightning);

      if (DOM.tooltip) {
        DOM.tooltip.classList.add('active');
        STATE.isTooltipOpen = true;
        MotionEngine.onTooltipOpen(STATE.hasActiveAtmosphere);
      }
    },

    hide: () => {
      NarrationEngine.stop();
      AudioEngine.resetTrack(STATE.audioCurrentPin);
      TooltipEngine.clearTargetHighlight();
      STATE.currentPlaceId = null;
      STATE.isPeeking = false;

      if (DOM.tooltip) {
        DOM.tooltip.classList.remove('active', 'is-peeking', 'is-peek-top');
      }
      MotionEngine.root?.classList.remove('is-peeking-map');
      if (DOM.ttPeekBtn) {
        DOM.ttPeekBtn.classList.remove('is-active');
        DOM.ttPeekBtn.textContent = '👁️ Θέση';
      }
      STATE.isTooltipOpen = false;

      if (STATE.hasActiveAtmosphere) {
        DOM.overlay?.classList.remove(...CONFIG.atmosphereClasses);
        DOM.mapArea?.classList.remove('petrified-map');
        STATE.hasActiveAtmosphere = false;
      }

      MotionEngine.onTooltipClose();
    },

    openQuestScroll: (badgeText, titleHtml, descHtml, highlightItem = null) => {
      TooltipEngine.hide();
      AudioEngine.stopAll();

      if (DOM.ttCounter) DOM.ttCounter.textContent = badgeText;
      if (DOM.ttPrevBtn) DOM.ttPrevBtn.hidden = true;
      if (DOM.ttNextBtn) DOM.ttNextBtn.hidden = true;
      if (DOM.ttSfxBtn) DOM.ttSfxBtn.hidden = true;
      if (DOM.ttTtsBtn && NarrationEngine.supported) DOM.ttTtsBtn.hidden = false;
      if (DOM.ttPeekBtn) DOM.ttPeekBtn.hidden = !highlightItem;

      if (DOM.ttTitle) DOM.ttTitle.innerHTML = titleHtml;
      if (DOM.ttDesc) {
        DOM.ttDesc.innerHTML = descHtml;
        DOM.ttDesc.scrollTop = 0;
      }
      if (DOM.ttImg) {
        DOM.ttImg.onload = null;
        DOM.ttImg.onerror = null;
        delete DOM.ttImg.dataset.curSrc;
        DOM.ttImg.removeAttribute('src');
        DOM.ttImg.style.display = 'none';
      }

      if (highlightItem) {
        STATE.currentPlaceId = highlightItem.placeId;
        highlightItem.el.classList.add('is-map-target');
        TooltipEngine.positionTargetRing(highlightItem);
      }

      if (DOM.tooltip) {
        DOM.tooltip.classList.add('active');
        STATE.isTooltipOpen = true;
        MotionEngine.onTooltipOpen(false);
      }
    },

    handleTreasure: (step) => {
      const entry = TREASURE_TEXTS[step];
      if (!entry) return;

      STATE.questStarted = true;
      STATE.foundTreasures.add(step);
      DOM.treasures[step]?.classList.add('is-found-treasure');
      if (step < 3) DOM.treasures[step + 1]?.classList.remove('hidden-treasure');
      QuestEngine.updateBadge();

      TooltipEngine.openQuestScroll(`🏆 Θησαυρός ${step} / 3`, entry.t, entry.d, null);
    }
  };

  const QuestEngine = {
    updateBadge() {
      const count = STATE.foundTreasures.size;
      if (DOM.questCnt) DOM.questCnt.textContent = `${count}/3`;
      if (DOM.questIc) {
        DOM.questIc.textContent = count >= 3 ? '💍' : (count === 2 ? '🪙' : '📜');
      }
      if (DOM.questBtn) {
        DOM.questBtn.classList.toggle('is-quest-done', count >= 3);
      }
    },

    open() {
      if (STATE.world !== 'sights') {
        MapEngine.setWorld('sights', STATE.subFilter === 'all' ? 'all' : 'basic', true);
      } else if (STATE.subFilter === 'extra') {
        MapEngine.setSubFilter('all');
      }

    if (!STATE.foundTreasures.has(1)) {
        STATE.questStarted = true;
        DOM.treasures[1]?.classList.remove('hidden-treasure');
        this.updateBadge();
        StorageEngine.save();
        const baseItem = DOM.itemById.get('peristasi') || null;
        TooltipEngine.openQuestScroll(
          '🧭 Γρίφος 1 / 3',
          '📜 Κυνήγι Θησαυρού Πιερίας',
          'Ξεκινώντας από τη βάση μας στην <b>Περίσταση</b>, ψάξε στον χάρτη το κρυμμένο σύμβολο <b>📜</b>:<br><br><i>«Ο πρώτος θησαυρός κρύβεται εκεί που οι αρχαίοι θεοί τυλίγονται στην ομίχλη... Ψάξε καλά πίσω από τις πιο ψηλές κορυφές!»</i>',
          baseItem
        );
      } else if (!STATE.foundTreasures.has(2)) {
        DOM.treasures[2]?.classList.remove('hidden-treasure');
        TooltipEngine.openQuestScroll('🧭 Γρίφος 2 / 3', TREASURE_TEXTS[1].t, TREASURE_TEXTS[1].d, null);
      } else if (!STATE.foundTreasures.has(3)) {
        DOM.treasures[3]?.classList.remove('hidden-treasure');
        TooltipEngine.openQuestScroll('🧭 Γρίφος 3 / 3', TREASURE_TEXTS[2].t, TREASURE_TEXTS[2].d, null);
      } else {
        TooltipEngine.openQuestScroll('👑 Ολοκληρώθηκε (3 / 3)', TREASURE_TEXTS[3].t, TREASURE_TEXTS[3].d, null);
      }
    }
  };

  const SAVE_KEY = 'pieria_tolkien_save_v1';

  const StorageEngine = {
    load() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const data = JSON.parse(raw);
        if (Array.isArray(data?.visited)) {
          for (const id of data.visited) {
            const item = DOM.itemById.get(id);
            if (item) {
              STATE.visitedIds.add(id);
              item.el.classList.add('visited-banner');
            }
          }
        }
        if (Array.isArray(data?.treasures)) {
          for (const t of data.treasures) {
            if (t === 1 || t === 2 || t === 3) STATE.foundTreasures.add(t);
          }
        }
        STATE.questStarted = Boolean(data?.quest || STATE.foundTreasures.size > 0 || STATE.visitedIds.has('peristasi'));

        if (STATE.questStarted) DOM.treasures[1]?.classList.remove('hidden-treasure');
        if (STATE.foundTreasures.has(1)) {
          DOM.treasures[1]?.classList.add('is-found-treasure');
          DOM.treasures[2]?.classList.remove('hidden-treasure');
        }
        if (STATE.foundTreasures.has(2)) {
          DOM.treasures[2]?.classList.add('is-found-treasure');
          DOM.treasures[3]?.classList.remove('hidden-treasure');
        }
        if (STATE.foundTreasures.has(3)) {
          DOM.treasures[3]?.classList.add('is-found-treasure');
        }
      } catch (_) {}
    },

    save() {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({
          visited: Array.from(STATE.visitedIds),
          treasures: Array.from(STATE.foundTreasures),
          quest: STATE.questStarted
        }));
      } catch (_) {}
    },

    clear() {
      try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
      STATE.visitedIds.clear();
      STATE.foundTreasures.clear();
      STATE.questStarted = false;
      for (const item of DOM.items) {
        item.el.classList.remove('visited-banner');
      }
      for (const step of [1, 2, 3]) {
        DOM.treasures[step]?.classList.remove('is-found-treasure');
        DOM.treasures[step]?.classList.add('hidden-treasure');
      }
      QuestEngine.updateBadge();
      MapEngine.updateSubtitle();
    }
  };

  // Αποθήκευση και όταν βρίσκεται νέος θησαυρός
  const _origHandleTreasure = TooltipEngine.handleTreasure;
  TooltipEngine.handleTreasure = (step) => {
    _origHandleTreasure(step);
    StorageEngine.save();
  };

  const EMOJI_RE = /(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/gu;

  const CodexEngine = {
    metaCache: new Map(),

    getParsedMeta(placeId) {
      if (this.metaCache.has(placeId)) return this.metaCache.get(placeId);
      const rawTitle = window.MYTHIC_DB[placeId]?.title || placeId;
      const matches = rawTitle.match(EMOJI_RE);
      const icon = matches ? matches[matches.length - 1] : '📜';
      const cleanTitle = rawTitle.replace(EMOJI_RE, '').replace(/\s+/g, ' ').trim();
      const res = { icon, cleanTitle };
      this.metaCache.set(placeId, res);
      return res;
    },

    getGeoHint(item) {
      if (item.leftPct >= 68) return '🌊 Θερμαϊκός';
      if (item.leftPct >= 56) return '🏖️ Ακτές Πιερίας';
      if (item.leftPct <= 30 && item.topPct >= 58) return '🏔️ Όλυμπος';
      if (item.leftPct <= 32) return '⛰️ Πιέρια Όρη';
      if (item.topPct < 30) return '🧭 Βόρεια Πιερία';
      return '🌳 Κάμπος & Δάση';
    },

    getTabItems(tab) {
      if (tab === 'sights')   return DOM.items.filter(it => it.world === 'sights');
      if (tab === 'monsters') return DOM.items.filter(it => it.world === 'myth' && it.subType === 'monsters');
      if (tab === 'legends')  return DOM.items.filter(it => it.world === 'myth' && it.subType === 'legends');
      return DOM.items.filter(it => it.world === 'eco');
    },

    open() {
      if (!DOM.codex) return;
      TooltipEngine.hide();

      if (STATE.world === 'sights') STATE.codexTab = 'sights';
      else if (STATE.world === 'eco') STATE.codexTab = 'eco';
      else STATE.codexTab = STATE.subFilter === 'legends' ? 'legends' : 'monsters';

      STATE.isCodexOpen = true;
      this.clearResetConfirm();
      this.render();
      DOM.codex.classList.add('active');
      DOM.codex.setAttribute('aria-hidden', 'false');
      MotionEngine.update();
    },

    close() {
      if (!STATE.isCodexOpen || !DOM.codex) return;
      STATE.isCodexOpen = false;
      this.clearResetConfirm();
      DOM.codex.classList.remove('active');
      DOM.codex.setAttribute('aria-hidden', 'true');
      MotionEngine.wakeIdle(true);
      MotionEngine.update();
    },

    setTab(tab) {
      if (!tab || STATE.codexTab === tab) return;
      STATE.codexTab = tab;
      this.render();
      if (DOM.tcxGrid) DOM.tcxGrid.scrollTop = 0;
    },

    toggleUnfound() {
      STATE.codexOnlyUnfound = !STATE.codexOnlyUnfound;
      DOM.tcxUnfoundBtn?.classList.toggle('is-active', STATE.codexOnlyUnfound);
      if (DOM.tcxUnfoundBtn) {
        DOM.tcxUnfoundBtn.textContent = STATE.codexOnlyUnfound ? '📋 Εμφάνιση Όλων' : '🔍 Μόνο Ανεξερεύνητα';
      }
      this.render();
    },

    render() {
      if (!DOM.tcxGrid) return;
      const totalAll = DOM.items.length || 1;
      const foundAll = STATE.visitedIds.size;
      const pct = Math.round((foundAll / totalAll) * 100);

      if (DOM.tcxProgFill) DOM.tcxProgFill.style.width = pct + '%';
      if (DOM.tcxProgTxt) DOM.tcxProgTxt.textContent = `${foundAll} / ${DOM.items.length} (${pct}%)`;

      const tabLabels = {
        sights: '🏰 Τόποι',
        monsters: '🐉 Τέρατα',
        legends: '⚡ Μύθοι',
        eco: '🌿 Φύση'
      };
      for (const btn of DOM.tcxTabs) {
        const key = btn.dataset.arg;
        const list = this.getTabItems(key);
        const done = list.reduce((acc, it) => acc + (STATE.visitedIds.has(it.placeId) ? 1 : 0), 0);
        btn.textContent = `${tabLabels[key]} ${done}/${list.length}`;
        btn.classList.toggle('is-active', key === STATE.codexTab);
      }

      const pool = this.getTabItems(STATE.codexTab);
      const visibleList = [];
      pool.forEach((item, idx) => {
        const found = STATE.visitedIds.has(item.placeId);
        if (STATE.codexOnlyUnfound && found) return;
        visibleList.push({ item, idx, found });
      });

      if (!visibleList.length) {
        DOM.tcxGrid.innerHTML = `<div class="tcx-empty">🎉 Συγχαρητήρια! Έχεις ανακαλύψει όλα τα μυστικά αυτής της κατηγορίας!</div>`;
        return;
      }

      DOM.tcxGrid.innerHTML = visibleList.map(({ item, idx, found }) => {
        if (found) {
          const meta = this.getParsedMeta(item.placeId);
          return `<button type="button" class="tcx-card" data-cmd="jumpToPlace" data-arg="${item.placeId}">` +
                   `<span class="tcx-ic">${meta.icon}</span>` +
                   `<span class="tcx-meta">` +
                     `<div class="tcx-name">${meta.cleanTitle}</div>` +
                     `<div class="tcx-sub">✓ Ανακαλύφθηκε · Προβολή</div>` +
                   `</span>` +
                 `</button>`;
        }
        return `<button type="button" class="tcx-card is-unfound" data-cmd="jumpToPlace" data-arg="${item.placeId}">` +
                 `<span class="tcx-ic">❔</span>` +
                 `<span class="tcx-meta">` +
                   `<div class="tcx-name">Μυστικό #${idx + 1}</div>` +
                   `<div class="tcx-sub">${this.getGeoHint(item)} · Εντόπισέ το!</div>` +
                 `</span>` +
               `</button>`;
      }).join('');
    },

    pulseHint(item) {
      TooltipEngine.clearTargetHighlight();
      STATE.currentPlaceId = item.placeId;
      item.el.classList.add('is-map-target');
      TooltipEngine.positionTargetRing(item);
      DOM.targetRing?.classList.add('is-hint-beacon');
      TooltipEngine.centerOnItemIfZoomed(item);

      if (window.innerWidth <= 768) {
        item.el.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      }

      STATE.hintTimer = setTimeout(() => {
        if (!STATE.isTooltipOpen) TooltipEngine.clearTargetHighlight();
      }, 3800);
    },

    jumpTo(placeId) {
      const item = DOM.itemById.get(placeId);
      if (!item) return;
      const isFound = STATE.visitedIds.has(placeId);
      this.close();

      if (STATE.world !== item.world) {
        const targetSub = (item.world === 'sights' && item.subType === 'extra') ? 'all' : WORLD_META[item.world].defaultSub;
        MapEngine.setWorld(item.world, targetSub, true);
      } else if (STATE.subFilter !== 'all' && STATE.subFilter !== item.subType) {
        MapEngine.setSubFilter('all');
      }

      if (isFound) {
        TooltipEngine.show(placeId, item.el, false);
        TooltipEngine.centerOnItemIfZoomed(item);
      } else {
        this.pulseHint(item);
      }
    },

    clearResetConfirm() {
      clearTimeout(STATE.resetConfirmTimer);
      STATE.resetConfirmTimer = null;
      if (DOM.tcxResetBtn) {
        DOM.tcxResetBtn.classList.remove('is-confirming');
        DOM.tcxResetBtn.textContent = '🔄 Μηδενισμός';
      }
    },

    handleReset() {
      if (!DOM.tcxResetBtn) return;
      if (!DOM.tcxResetBtn.classList.contains('is-confirming')) {
        DOM.tcxResetBtn.classList.add('is-confirming');
        DOM.tcxResetBtn.textContent = '⚠️ Σίγουρα; Πάτα ξανά';
        STATE.resetConfirmTimer = setTimeout(() => this.clearResetConfirm(), 3500);
        return;
      }
      this.clearResetConfirm();
      StorageEngine.clear();
      this.render();
    }
  };

  // ==========================================
  // 6. ΠΡΟΕΤΟΙΜΑΣΙΑ DOM & PANZOOM
  // ==========================================
  const CoreSystem = {
    parseInlineActions() {
      const selector = '#map-area-2 [onclick], #tolkien-tooltip [onclick], #sound-btn-2';
      document.querySelectorAll(selector).forEach(el => {
        const raw = el.getAttribute('onclick');
        if (!raw) return;

        if (raw.includes('showPlace')) {
          const m = raw.match(/showPlace\(['"]([^'"]+)['"]/);
          if (m) { el.dataset.cmd = 'showPlace'; el.dataset.arg = m[1]; }
        } else if (raw.includes('foundTreasure2')) {
          const m = raw.match(/foundTreasure2\((\d+)/);
          if (m) { el.dataset.cmd = 'foundTreasure2'; el.dataset.arg = m[1]; }
        } else if (raw.includes('toggleMute2')) {
          el.dataset.cmd = 'toggleMute2';
        } else if (raw.includes('hidePlace')) {
          el.dataset.cmd = 'hidePlace';
        }

        if (el.dataset.cmd) el.removeAttribute('onclick');
      });
    },

    init: async () => {
      CoreSystem.parseInlineActions();
      DOM.init();
      SvgObserver.init();
      MotionEngine.init();

      const mapAreaPanzoom = DOM.mapArea;
      const zoomWrapper = mapAreaPanzoom?.parentElement;
      const isDesktop = window.matchMedia("(min-width: 1000px) and (pointer: fine)").matches;

      // Προφόρτωση εικόνας στο pointerdown / hover
      if (DOM.mapArea) {
        let lastWarmPin = null;
        const warmHandler = (e) => {
          const pin = e.target.closest('[data-cmd="showPlace"]');
          if (!pin || pin === lastWarmPin) return;
          lastWarmPin = pin;
          ImageLoader.warm(pin.dataset.arg);
        };
        DOM.mapArea.addEventListener('pointerdown', warmHandler, { passive: true });
        if (isDesktop) {
          DOM.mapArea.addEventListener('pointerover', warmHandler, { passive: true });
        }
      }

     // Κεντρικό Event Delegation
      document.addEventListener('click', (e) => {
        if (STATE.isDraggingMap) return;

        const target = e.target.closest('[data-cmd]');
        if (!STATE.isTooltipOpen && !STATE.isCodexOpen && !target) return;

        if (!target) {
          if (STATE.isCodexOpen && DOM.codex && !DOM.codex.contains(e.target)) {
            CodexEngine.close();
          }
          if (STATE.isTooltipOpen && DOM.tooltip && !DOM.tooltip.contains(e.target)) {
            TooltipEngine.hide();
          }
          return;
        }

        e.preventDefault();
        e.stopPropagation();

        switch (target.dataset.cmd) {
          case 'showPlace':
            if (STATE.isCodexOpen) CodexEngine.close();
            TooltipEngine.show(target.dataset.arg, target, false);
            break;
          case 'prevPlace':          TooltipEngine.step(-1); break;
          case 'nextPlace':          TooltipEngine.step(1); break;
          case 'peekPlace':          TooltipEngine.togglePeek(); break;
          case 'replaySound':
            if (STATE.currentPlaceId) {
              NarrationEngine.stop();
              AudioEngine.playPin(window.MYTHIC_DB[STATE.currentPlaceId]?.sound, true);
            }
            break;
          case 'speakPlace':         NarrationEngine.toggle(); break;
          case 'openCodex':          STATE.isCodexOpen ? CodexEngine.close() : CodexEngine.open(); break;
          case 'closeCodex':         CodexEngine.close(); break;
          case 'setCodexTab':        CodexEngine.setTab(target.dataset.arg); break;
          case 'toggleCodexUnfound': CodexEngine.toggleUnfound(); break;
          case 'jumpToPlace':        CodexEngine.jumpTo(target.dataset.arg); break;
          case 'resetProgress':      CodexEngine.handleReset(); break;
          case 'openQuest':
            if (STATE.isCodexOpen) CodexEngine.close();
            QuestEngine.open();
            break;
          case 'resetZoom':          STATE.panzoom?.reset({ animate: true }); break;
          case 'setWorld':           MapEngine.setWorld(target.dataset.arg); break;
          case 'setSubFilter':       MapEngine.setSubFilter(target.dataset.arg); break;
          case 'toggleMute2':        AudioEngine.toggleMute(); break;
          case 'hidePlace':          TooltipEngine.hide(); break;
          case 'foundTreasure2':     TooltipEngine.handleTreasure(parseInt(target.dataset.arg, 10)); break;
        }
      });

      // Swipe αριστερά-δεξιά πάνω στην περγαμηνή (κινητά & tablets)
      if (DOM.tooltip) {
        let swX = 0, swY = 0;
        DOM.tooltip.addEventListener('touchstart', (e) => {
          if (e.touches.length !== 1) return;
          swX = e.touches[0].clientX;
          swY = e.touches[0].clientY;
        }, { passive: true });

        DOM.tooltip.addEventListener('touchend', (e) => {
          if (!STATE.isTooltipOpen || !e.changedTouches.length) return;
          const dx = e.changedTouches[0].clientX - swX;
          const dy = e.changedTouches[0].clientY - swY;
          if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4 && STATE.activeItems.length > 1) {
            TooltipEngine.step(dx < 0 ? 1 : -1);
          }
        }, { passive: true });
      }

      // Πλοήγηση με βελάκια πληκτρολογίου & Escape σε υπολογιστή
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          if (STATE.isCodexOpen) { e.preventDefault(); CodexEngine.close(); return; }
          if (STATE.isTooltipOpen) { e.preventDefault(); TooltipEngine.hide(); return; }
        }
        if (!STATE.isTooltipOpen) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); TooltipEngine.step(1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); TooltipEngine.step(-1); }
      });

      // Ανάκτηση αποθηκευμένης προόδου & αρχική φόρτωση
      StorageEngine.load();
      QuestEngine.updateBadge();
      MapEngine.setWorld('sights', 'basic', true);

      // Δυναμική Φόρτωση Panzoom μόνο για Desktop
      if (isDesktop && mapAreaPanzoom) {
        try {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = "https://unpkg.com/@panzoom/panzoom@4.5.1/dist/panzoom.min.js";
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
          });

          if (zoomWrapper) zoomWrapper.style.touchAction = 'none';
          mapAreaPanzoom.querySelectorAll('[data-cmd="showPlace"], [data-cmd="foundTreasure2"], .t-banner, .t-treasure').forEach(el => el.classList.add('pz-ignore'));

          const panzoom = Panzoom(mapAreaPanzoom, {
            maxScale: 2.5, minScale: 1, contain: 'none', step: 0.3, pinchSpeed: 1, excludeClass: 'pz-ignore'
          });
          STATE.panzoom = panzoom;

          mapAreaPanzoom.addEventListener('panzoomchange', (e) => {
            if (!DOM.zoomResetBtn || !e.detail) return;
            const moved = e.detail.scale > 1.02 || Math.abs(e.detail.x) > 6 || Math.abs(e.detail.y) > 6;
            DOM.zoomResetBtn.hidden = !moved;
          });

          if (zoomWrapper) {
            zoomWrapper.addEventListener('wheel', (e) => {
              if ((STATE.isTooltipOpen && DOM.tooltip?.contains(e.target)) || (STATE.isCodexOpen && DOM.codex?.contains(e.target))) return;
              panzoom.zoomWithWheel(e);
            }, { passive: false });
          }

          let startX = 0, startY = 0, trackingDrag = false;
          mapAreaPanzoom.addEventListener('pointerdown', (e) => {
            if (e.target.closest('.pz-ignore')) { trackingDrag = false; return; }
            trackingDrag = true;
            startX = e.clientX; startY = e.clientY; STATE.isDraggingMap = false;
            mapAreaPanzoom.style.setProperty('cursor', 'grabbing', 'important');
          }, { passive: true });

          const finishDrag = (e) => {
            if (!trackingDrag) return;
            trackingDrag = false;
            mapAreaPanzoom.style.setProperty('cursor', 'default', 'important');
            if (e.type === 'pointerup' && (Math.abs(e.clientX - startX) > 7 || Math.abs(e.clientY - startY) > 7)) {
              STATE.isDraggingMap = true;
              setTimeout(() => { STATE.isDraggingMap = false; }, 50);
            }
          };
          window.addEventListener('pointerup', finishDrag, { passive: true });
          window.addEventListener('pointercancel', finishDrag, { passive: true });
        } catch (err) {
          console.error("[Rima] Το Panzoom απέτυχε να φορτώσει:", err);
        }
      } else {
        if (zoomWrapper) zoomWrapper.style.touchAction = 'pan-x pan-y pinch-zoom';
        if (DOM.rimaContainer) DOM.rimaContainer.classList.add('rima-mobile-fallback');
      }
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', CoreSystem.init);
  else CoreSystem.init();

})();
