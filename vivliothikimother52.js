document.addEventListener("DOMContentLoaded", () => {
  // === 1. ΒΑΣΙΚΕΣ ΜΕΤΑΒΛΗΤΕΣ ===
  const JSON_URL = "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/vivliothiki3.json";
  const CACHE_KEY = "lib_data_v4";
  const CACHE_TIME_KEY = "lib_time_v4";
const CACHE_DURATION = 2 * 60 * 60 * 1000; // 2 ώρες προσωρινή μνήμη (Data Caching)
const MOB_TAB_MQ = window.matchMedia ? window.matchMedia('(max-width: 1200px), (hover: none), (pointer: coarse)') : null;
  const isMobOrTab = () => MOB_TAB_MQ ? MOB_TAB_MQ.matches : (window.innerWidth <= 1200);
  const isPhoneView = () => window.innerWidth <= 768;
  const BATCH_SIZE = window.innerWidth <= 768 ? 12 : 24;
  const createSlug = (text) => String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}0-9]+/gu, '-').replace(/(^-|-$)+/g, '');

  const optCoverUrl = (rawUrl, isModal = false) => {
    if (!rawUrl || rawUrl.startsWith('data:') || /\.gif(?:[?#]|$)/i.test(rawUrl)) return rawUrl;
    const isPhone = isPhoneView();
    const w = isModal ? (isPhone ? 440 : 520) : (isPhone ? 320 : 380);
    const h = Math.round(w * 1.5);
    if (rawUrl.includes('res.cloudinary.com') && rawUrl.includes('/upload/')) {
      return rawUrl.replace(/\/upload\/(?:c_(?:limit|fill),(?:w_\d+,)?(?:h_\d+,)?f_auto,q_auto\/)?/, `/upload/c_limit,w_${w},f_auto,q_auto/`);
    }
    if (/(?:blogger\.googleusercontent\.com|bp\.blogspot\.com)/i.test(rawUrl) && !/-rw(?:\/|$|\?)/i.test(rawUrl)) {
      if (/\/([swh]\d+(?:-[A-Za-z0-9_]+)*)\//.test(rawUrl)) {
        return rawUrl.replace(/\/([swh]\d+(?:-[A-Za-z0-9_]+)*)\//, `/w${w}-h${h}-rw/`);
      }
      if (/=(?:[swh]\d+[^/?#]*|d)$/i.test(rawUrl)) {
        return rawUrl.replace(/=(?:[swh]\d+[^/?#]*|d)$/i, `=w${w}-h${h}-rw`);
      }
      if (/\/img\/a\/[A-Za-z0-9_-]+$/i.test(rawUrl)) {
        return `${rawUrl}=w${w}-h${h}-rw`;
      }
    }
    return rawUrl;
  };
  
  let allBooks = [];
  let filteredBooks = [];
  let currentIndex = 0;
  
const safeJSON = (key) => {
    try { 
      const parsedData = JSON.parse(localStorage.getItem(key)); 
      // Ελέγχει αυστηρά αν το αποτέλεσμα είναι Πίνακας (Array) πριν το επιστρέψει
      return Array.isArray(parsedData) ? parsedData : []; 
    } 
    catch (e) { return []; } 
  };

  // ΝΕΟ: Ασφαλής Αποθήκευση (Αποτρέπει το "κράσαρισμα" αν ο browser μπλοκάρει την αποθήκευση)
  const safeSetStorage = (key, value) => {
    try { localStorage.setItem(key, value); } catch (e) {}
  };

let favorites = safeJSON('lib-favorites');
  let historyUrls = safeJSON('lib-history');
  let readBooks = safeJSON('lib-read');
  let showFavsOnly = false;
  let showReadOnly = false;
  let showUnreadOnly = false;
  let rawBooks = [];
 let activeCategory = 'all';
  let activeGrade = 'all';
  let activeHero = '';
  let activeHeroLabel = '';
  let activeLetter = '';
 let activeSort = 'new';
  let activeSeason = null;
  let onFilterStateSync = null;
  let syncRailRecent = null;
  let syncHeroShowcase = null;
  let syncHeroFavUI = null;

  const GREEK_LETTERS = ['Α','Β','Γ','Δ','Ε','Ζ','Η','Θ','Ι','Κ','Λ','Μ','Ν','Ξ','Ο','Π','Ρ','Σ','Τ','Υ','Φ','Χ','Ψ','Ω'];
  const GR_CHAR_TO_UPPER = {
    'α':'Α','β':'Β','γ':'Γ','δ':'Δ','ε':'Ε','ζ':'Ζ','η':'Η','θ':'Θ',
    'ι':'Ι','κ':'Κ','λ':'Λ','μ':'Μ','ν':'Ν','ξ':'Ξ','ο':'Ο','π':'Π',
    'ρ':'Ρ','σ':'Σ','τ':'Τ','υ':'Υ','φ':'Φ','χ':'Χ','ψ':'Ψ','ω':'Ω'
  };
  const GR_LET_BIT = Object.fromEntries(GREEK_LETTERS.map((ch, idx) => [ch, 1 << idx]));
  const COLL_EL = typeof Intl !== 'undefined' && Intl.Collator ? new Intl.Collator('el', { sensitivity: 'base' }) : null;
  const trimLeadQuote = s => String(s || '').replace(/^[«»"“”'’‘\s]+/, '');
  const cmpEl = (a, b) => {
    const sa = trimLeadQuote(a), sb = trimLeadQuote(b);
    return COLL_EL ? COLL_EL.compare(sa, sb) : sa.localeCompare(sb, 'el');
  };

const cleanStem = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ");
  const escHtml = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
  const stripOuterQuotes = s => String(s || "").trim()
    .replace(/^«([^»]{2,})»(?=\s*(?:$|[-–—]|[Α-ΩΆ-ΏA-Z]\.))/u, "$1")
    .replace(/^“([^”]{2,})”(?=\s*(?:$|[-–—]))/u, "$1")
    .replace(/^"([^"]{2,})"(?=\s*(?:$|[-–—]))/u, "$1")
    .trim();

  const phonEl = (s) => String(s || "")
    .replace(/κσ/g, "ξ").replace(/πσ/g, "ψ")
    .replace(/αι/g, "ε").replace(/ει|οι|υι/g, "ι")
    .replace(/ου/g, "\x01")
    .replace(/α(?:υ|φ|β)/g, "αv").replace(/ε(?:υ|φ|β)/g, "εv")
    .replace(/[ηυ]/g, "ι").replace(/ω/g, "ο")
    .replace(/γκ|γγ/g, "γ").replace(/τσ/g, "τ").replace(/τζ/g, "ζ")
    .replace(/([α-ω])\1+/g, "$1")
    .replace(/\x01/g, "ου");

  const EN_TO_EL = { a:"α",b:"β",c:"ψ",d:"δ",e:"ε",f:"φ",g:"γ",h:"η",i:"ι",j:"ξ",k:"κ",l:"λ",m:"μ",n:"ν",o:"ο",p:"π",r:"ρ",s:"σ",t:"τ",u:"θ",v:"ω",w:"σ",x:"χ",y:"υ",z:"ζ" };
  const PHON_EL = { a:"α",b:"β",c:"κ",d:"δ",e:"ε",f:"φ",g:"γ",h:"η",i:"ι",j:"τζ",k:"κ",l:"λ",m:"μ",n:"ν",o:"ο",p:"π",q:"κ",r:"ρ",s:"σ",t:"τ",u:"υ",v:"β",w:"ω",x:"χ",y:"υ",z:"ζ" };
  const PHON_EL_2 = { ...PHON_EL, b:"μπ", h:"χ", x:"ξ", u:"ου", i:"η", y:"ι" };

  const toGreeklishAlts = (s) => {
    if (!/[a-z]/.test(s)) return [];
    const kbd = !s.includes("q") ? s.replace(/[a-z]/g, c => EN_TO_EL[c] || c) : "";
    const dStr = s.replace(/th/g, "θ").replace(/ch|kh/g, "χ").replace(/ps/g, "ψ").replace(/ks/g, "ξ").replace(/ou/g, "ου").replace(/mp/g, "μπ").replace(/nt/g, "ντ");
    const p1 = dStr.replace(/[a-z]/g, c => PHON_EL[c] || c);
    const p2 = dStr.replace(/[a-z]/g, c => PHON_EL_2[c] || c);
    return Array.from(new Set([p1, p2, kbd].filter(x => x && x !== s)));
  };

  const withinOneEdit = (a, b) => {
    const la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    let i = 0, j = 0, edits = 0;
    while (i < la && j < lb) {
      if (a.charCodeAt(i) === b.charCodeAt(j)) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (la === lb && i + 1 < la && a.charCodeAt(i) === b.charCodeAt(j + 1) && a.charCodeAt(i + 1) === b.charCodeAt(j)) {
        i += 2; j += 2;
      } else if (la > lb) i++;
      else if (lb > la) j++;
      else { i++; j++; }
    }
    if (i < la || j < lb) edits++;
    return edits <= 1;
  };

  const isFuzzyPrefixMatch = (needle, word) => {
    const n = needle.length;
    if (n < 4 || word.length < n - 1) return false;
    if (n <= 5 && needle.charCodeAt(0) !== word.charCodeAt(0)) return false;
    const minL = Math.max(3, Math.min(word.length, n - 1));
    const maxL = Math.min(word.length, n + 1);
    for (let len = minL; len <= maxL; len++) {
      if (withinOneEdit(needle, word.slice(0, len))) return true;
    }
    return false;
  };

  const prepareSmartQuery = (rawQ) => {
    const cleaned = cleanStem(rawQ).replace(/[.,;!?«»"“”'’‘()[\]]+/g, " ").trim();
    if (!cleaned) return [];
    return cleaned.split(/\s+/).filter(Boolean).map(tok => {
      const alts = toGreeklishAlts(tok);
      const p = phonEl(tok);
      const pAlts = Array.from(new Set(alts.map(phonEl).filter(x => x.length >= 2)));
      const fuzzyProbes = Array.from(new Set([p, ...pAlts].filter(x => x.length >= 4)));
      return { tok, alts, p, pAlts, fuzzyProbes };
    });
  };

  const matchesBookQuery = (b, qTokens) => {
    for (let i = 0; i < qTokens.length; i++) {
      const tk = qTokens[i];
      if (b._searchHay.includes(tk.tok) || tk.alts.some(al => b._searchHay.includes(al))) continue;
      if ((tk.p.length >= 2 && b._phonHay.includes(tk.p)) || tk.pAlts.some(pa => b._phonHay.includes(pa))) continue;
      if (tk.fuzzyProbes.length && tk.fuzzyProbes.some(pr => b._pWords.some(pw => isFuzzyPrefixMatch(pr, pw)))) continue;
      return false;
    }
    return true;
  };

  const EB_HERO_PATTERNS = [
    ['αγιοσ βασιλησ', '🎅 Άγιος Βασίλης', /(?:αγι[οου]\p{L}*|α[ιη])[-\s]+βασιλ/u, 'αγιοσ αη αι βασιλησ χριστουγεννα'],
    ['νεραιδεσ', '🧚 Νεράιδες & Ξωτικά', /(?:^|[^\p{L}])(?:νεραιδ|ξωτικ)\p{L}*/u, 'νεραιδα νεραιδεσ ξωτικο ξωτικα'],
    ['πριγκιπεσ', '👑 Πρίγκιπες & Βασιλιάδες', /(?:^|[^\p{L}])(?:πριγκ[ιη]π\p{L}*|βασιλια\p{L}*|βασιλισσ\p{L}*|βασιλοπουλ\p{L}*)/u, 'πριγκιπασ πριγκιπισσα πριγκιποπουλο βασιλιασ βασιλισσα βασιλοπουλα'],
    ['δρακοι ιπποτεσ', '🐉 Δράκοι, Ιππότες & Μάγοι', /(?:^|[^\p{L}])(?:δρακ\p{L}*|ιπποτ\p{L}*|μαγο[σου]|μαγισσ\p{L}*|γιγαντ\p{L}*|γοργον\p{L}*)/u, 'δρακοσ δρακοι ιπποτησ ιπποτεσ μαγοσ μαγισσα γιγαντασ γοργονα'],
    ['ολυμπου', '⚡ Ηρακλής & Θεοί Ολύμπου', /(?:^|[^\p{L}])(?:ηρακλη(?![σς]\s+λαμπαδ)|ολυμπ\p{L}*|θεογονι\p{L}*|μυθολογ\p{L}*|ερμησ|διασ|δια(?=$|[^\p{L}]))/u, 'ηρακλησ ολυμποσ θεοι μυθολογια ερμησ διασ'],
    ['αθηνα παπακι', '📱 Αθηνά & @Παπάκι', /(?:^|[^\p{L}])(?:η\s+αθηνα\s+(?:στ|μαθαιν|και\s+το)|παπακη)(?=$|[^\p{L}])/u, 'αθηνα παπακι παπακη διαδικτυο ιντερνετ ταμπλετ youtube'],
    ['χρωματιστα παραμυθια', '🎨 Χρωματιστά Παραμύθια', /το\s+(?:κιτρινο|πορτοκαλι|λευκο|κοκκινο|πρασινο|μπλε)\s+παραμυθι/u, 'χρωματιστα χρωματα κιτρινο πορτοκαλι λευκο κοκκινο παραμυθι στοφοροσ'],
    ['λυκοσ αλεπου', '🐺 Ο Λύκος & η Αλεπού', /(?:^|[^\p{L}])(?:λυκο\p{L}*|λυκακ\p{L}*|αλεπου\p{L}*)/u, 'λυκοσ λυκακι αλεπου αλεπουδιτσα'],
    ['αισωποσ', '🦊 Μύθοι Αισώπου', /(?:^|[^\p{L}])αισωπ/u, 'αισωποσ αισωπου μυθοι'],
    ['αντερσεν γκριμ', '🎩 Άντερσεν, Γκριμ & Περώ', /(?:^|[^\p{L}])(?:αντερσεν|γκριμ|περω)(?=$|[^\p{L}])/u, 'αντερσεν γκριμ περω κλασικα'],
    ['κλασικοι ηρωεσ', '🤥 Πινόκιο, Αλίκη & Γάτος', /(?:^|[^\p{L}])(?:πινοκιο|παπουτσωμενο\p{L}*\s+γατο\p{L}*|μικρουλα\s+αλικη|αλικη\s+στ|σωστοσκουφιτσ\p{L}*|κοκκινοσκουφιτσ\p{L}*|σταχτοπουτ\p{L}*|χιονατη)/u, 'πινοκιο αλικη παπουτσωμενοσ γατοσ κοκκινοσκουφιτσα σωστοσκουφιτσα σταχτοπουτα χιονατη'],
    ['τρελαντωνησ δελτα', '🏛️ Τρελαντώνης & Π. Δέλτα', /(?:^|[^\p{L}])(?:τρελαντων\p{L}*|πηνελοπη[-\s]+δελτα)/u, 'τρελαντωνησ μαγκασ πηνελοπη δελτα'],
    ['βερν κρουσσοσ', '🧭 Ροβινσώνας & Ιούλιος Βερν', /(?:^|[^\p{L}])(?:ροβινσων\p{L}*|μεσιε\s+βερν|ιουλιο\p{L}*\s+βερν|γυροσ\s+του\s+κοσμου\s+σε\s+80|μυστηριωδησ\s+νησοσ)/u, 'ροβινσωνασ κρουσοσ κρουσσοσ ιουλιοσ βερν 80 ημερεσ νησοσ'],
    ['μικροι αθλητεσ', '🏅 Οι Μικροί Αθλητές', /μικροι\s+αθλητεσ/u, 'μικροι αθλητεσ αθλητισμοσ']
  ];

  const RAW_CATEGORIES = {
    hist: [
      'μυθολογ', 'αισωπ', 'ηρακλ', 'οδυσσε', 'θησε', 'ικαρ', 'δαιδαλ', 'ολυμπ', 'θεογονι', 'αθλοι',
      'ερμησ', 'φειδια', 'δελφω', 'δελφοι', 'αρχαι', 'βυζαντ', '1821', '1940', 'επαναστασ', 'πατριδ',
      'ιστορικ', 'ελληνισμ', 'ρηγασ', 'τρελαντων'
    ],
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
      'χανσελ', 'γκρετελ', 'αλαντιν', 'πιτερ', 'πητερ', 'ντενεκεδουπολ', 'μυθο', 'μυθολογ',
      'αισωπ', 'ηρακλ', 'οδυσσε', 'θησε', 'ικαρ', 'δαιδαλ'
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
    ]
  };

  const CATEGORY_KEYWORDS = Object.fromEntries(
    Object.entries(RAW_CATEGORIES).map(([k, list]) => [k, list.map(cleanStem)])
  );
let debounceTimeout;
  let activeBook = null;

  // Στοιχεία (DOM)
 // Στοιχεία (DOM)
  const container = document.getElementById('premium-lib-container');
  if (!container) return; // Τερματίζει ομαλά την εκτέλεση αν το widget δεν βρίσκεται στην τρέχουσα σελίδα
  const gridEl = document.getElementById('lib-grid');
  const searchInputEl = document.getElementById('lib-search-input');
  const scrollAnchor = document.getElementById('lib-scroll-anchor');
  
  const historySection = document.getElementById('lib-history-section');
  const historyGrid = document.getElementById('lib-history-grid');
// --- ΠΡΟΣΘΗΚΗ: Λειτουργία καθαρισμού ιστορικού ---
// --- ΠΡΟΣΘΗΚΗ: Custom Κάρτα Επιβεβαίωσης & Καθαρισμός Ιστορικού ---
  let confirmModal = null;
  let confirmResolve = null;

  function closeLibConfirm(result = false) {
    if (!confirmModal || !confirmModal.classList.contains('show')) return;
    confirmModal.classList.remove('show');
    confirmModal.setAttribute('aria-hidden', 'true');
    if (
      !modal?.classList.contains('show') &&
      !document.getElementById('lib-heroes-modal')?.classList.contains('show') &&
      !document.body.classList.contains('lib-reader-open')
    ) {
      document.body.style.overflow = '';
    }
    const res = confirmResolve;
    confirmResolve = null;
    if (res) res(Boolean(result));
  }

  function openLibConfirm({
    icon = '🗑️',
    title = 'Επιβεβαίωση',
    text = '',
    okText = 'Επιβεβαίωση',
    cancelText = 'Ακύρωση',
    danger = true
  } = {}) {
    if (confirmResolve) closeLibConfirm(false);
    if (!confirmModal) {
      confirmModal = document.createElement('div');
      confirmModal.id = 'lib-confirm-modal';
      confirmModal.className = 'lib-confirm-modal';
      confirmModal.setAttribute('aria-hidden', 'true');
      confirmModal.innerHTML = `
        <div class="lib-confirm-card" role="alertdialog" aria-modal="true" aria-labelledby="lib-confirm-title" aria-describedby="lib-confirm-desc">
          <button type="button" class="lib-confirm-x" data-cfm="cancel" aria-label="Κλείσιμο">&times;</button>
          <div class="lib-confirm-ico" id="lib-confirm-ico" aria-hidden="true"></div>
          <h3 class="lib-confirm-title" id="lib-confirm-title"></h3>
          <p class="lib-confirm-desc" id="lib-confirm-desc"></p>
          <div class="lib-confirm-actions">
            <button type="button" class="lib-confirm-btn is-cancel" data-cfm="cancel" id="lib-confirm-cancel"></button>
            <button type="button" class="lib-confirm-btn is-ok" data-cfm="ok" id="lib-confirm-ok"></button>
          </div>
        </div>
      `;
      document.body.appendChild(confirmModal);
      confirmModal.addEventListener('click', (ev) => {
        if (ev.target === confirmModal) { closeLibConfirm(false); return; }
        const act = ev.target.closest('[data-cfm]')?.dataset.cfm;
        if (act === 'ok') closeLibConfirm(true);
        else if (act === 'cancel') closeLibConfirm(false);
      });
    }

    confirmModal.classList.toggle('dark-mode', container.classList.contains('dark-mode'));
    const icoEl = confirmModal.querySelector('#lib-confirm-ico');
    icoEl.textContent = icon;
    icoEl.classList.toggle('is-danger', Boolean(danger));
    confirmModal.querySelector('#lib-confirm-title').textContent = title;
    confirmModal.querySelector('#lib-confirm-desc').textContent = text;
    confirmModal.querySelector('#lib-confirm-cancel').textContent = cancelText;
    const okBtn = confirmModal.querySelector('#lib-confirm-ok');
    okBtn.textContent = okText;
    okBtn.classList.toggle('is-danger', Boolean(danger));

    confirmModal.classList.add('show');
    confirmModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => okBtn.focus({ preventScroll: true }));

    return new Promise(resolve => { confirmResolve = resolve; });
  }

  async function askClearHistory() {
    const ok = await openLibConfirm({
      icon: '🗑️',
      title: 'Διαγραφή ιστορικού;',
      text: 'Θα αφαιρεθούν τα πρόσφατα παραμύθια από τη λίστα ανάγνωσής σας.',
      okText: '🗑️ Διαγραφή',
      cancelText: 'Ακύρωση',
      danger: true
    });
    if (!ok) return;
    historyUrls = [];
    try { localStorage.removeItem('lib-history'); } catch (e) {}
    renderHistory();
    showToast("Το ιστορικό καθαρίστηκε 🗑️");
  }

  const clearHistoryBtn = document.getElementById('lib-clear-history-btn');
  if (clearHistoryBtn) {
    clearHistoryBtn.addEventListener('click', askClearHistory);
  }
  const toast = document.getElementById('lib-toast');
  const backToTopBtn = document.getElementById('lib-back-to-top');
  
  // Modal Στοιχεία
  const modal = document.getElementById('lib-modal');
  const modalImg = document.getElementById('lib-modal-cover');
  const modalTitle = document.getElementById('lib-modal-title');
  const modalReadBtn = document.getElementById('lib-modal-read-btn');

  const errorImg = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAlIiBoZWlnaHQ9IjEwMCUiIHZpZXdCb3g9IjAgMCAxMDAgMTAwIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZTJlOGYwIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJzYW5zLXNlcmlmIiBmb250LXNpemU9IjEwIiBmaWxsPSIjOTRhM2I4IiBkb21pbmFudC1iYXNlbGluZT0ibWlkZGxlIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIj7Oks65zrLOu86vzr88L3RleHQ+PC9zdmc+";

  const themeBtn = document.getElementById('lib-theme-btn');
  if (themeBtn) {
    try { 
      if (localStorage.getItem('lib-theme') === 'dark') { container.classList.add('dark-mode'); themeBtn.innerHTML = '☀️'; }
    } catch (e) {}
    themeBtn.addEventListener('click', () => {
      container.classList.toggle('dark-mode');
      const isDark = container.classList.contains('dark-mode');
      themeBtn.innerHTML = isDark ? '☀️' : '🌙';
      safeSetStorage('lib-theme', isDark ? 'dark' : 'light');
    });
  }

 let toastTimer;
  function showToast(msg, actLbl = '', actFn = null) {
    if (!toast) return;
    clearTimeout(toastTimer);
    if (actLbl && typeof actFn === 'function') {
      toast.innerHTML = `<span>${escHtml(msg)}</span><button type="button" class="lib-toast-act">${escHtml(actLbl)}</button>`;
      toast.classList.add('show', 'has-act');
      toast.querySelector('.lib-toast-act')?.addEventListener('click', () => {
        clearTimeout(toastTimer);
        toast.classList.remove('show', 'has-act');
        actFn();
      }, { once: true });
      toastTimer = setTimeout(() => toast.classList.remove('show', 'has-act'), 6500);
    } else {
      toast.classList.remove('has-act');
      toast.textContent = msg;
      toast.classList.add('show');
      toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
    }
  }

  
if (modal) document.body.appendChild(modal); // Μεταφέρεται μία φορά στην αρχή για να δουλεύει πάντα το CSS animation

  if (backToTopBtn) {
    document.body.appendChild(backToTopBtn);
    backToTopBtn.addEventListener('click', () => {
      if (document.body.classList.contains('lib-sanctuary-mode')) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        container.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  // === 3. ΦΟΡΤΩΣΗ ΔΕΔΟΜΕΝΩΝ (Πάντα Φρέσκα) ===
  scrollAnchor.style.display = 'grid'; 
  
  // --- ΔΙΟΡΘΩΣΗ: Αλεξίσφαιρο Smart Caching για Blogger ---
  // Δημιουργεί έναν αριθμό που αλλάζει 1 φορά κάθε 2 ώρες (7.200.000 ms)
  const cacheVersion = Math.floor(new Date().getTime() / 7200000);
  const SMART_URL = JSON_URL + "?v=" + cacheVersion;

fetch(SMART_URL)
    .then(res => {
      if (!res.ok) throw new Error("Αποτυχία HTTP");
      return res.json();
    })
    .then(data => {
      if (!Array.isArray(data)) throw new Error("Τα δεδομένα δεν είναι μορφής Array");


 rawBooks = data
        .filter(book => book && book.title && book.book_url)
        .map(book => {
          const cleanTitle = stripOuterQuotes(book.title);
          const norm = cleanStem(cleanTitle);
          const catNorm = norm.replace(/\s*[-–—]\s*ηρακλησ\s+\p{L}+/gu, '');
          const hay = norm.replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
          const heroes = [];
          for (let i = 0; i < EB_HERO_PATTERNS.length; i++) {
            if (EB_HERO_PATTERNS[i][2].test(hay)) heroes.push(EB_HERO_PATTERNS[i][0]);
          }
      const wordsArr = catNorm.split(/[^\p{L}0-9]+/u).filter(Boolean);
          const catTags = Object.entries(CATEGORY_KEYWORDS)
            .filter(([, kws]) => wordsArr.some(word => kws.some(kw => kw.startsWith('=') ? word === kw.slice(1) : word.startsWith(kw))))
            .map(([ck]) => ck);
          let heroKw = '';
          if (heroes.length) {
            heroKw = heroes.map(hk => {
              const found = EB_HERO_PATTERNS.find(p => p[0] === hk);
              return found ? `${found[1]} ${found[3] || ''}` : hk;
            }).join(' ');
          }
          const searchHay = heroKw
            ? `${hay} ${cleanStem(heroKw).replace(/[^\p{L}\p{N}\s]/gu, ' ')}`.replace(/\s+/g, ' ').trim()
            : hay;
          const phonHay = phonEl(searchHay);
          const pWords = Array.from(new Set(phonHay.split(' ').filter(w => w.length >= 3)));
          const rawGrade = Array.isArray(book.grade) ? book.grade.join(',') : String(book.grade || '');
          const cleanLet = norm.replace(/^[^\p{L}\p{N}]+/u, '');
          const c1 = GR_CHAR_TO_UPPER[cleanLet.charAt(0)] || '';
          const noArt = cleanLet.replace(/^(?:ο|η|το|οι|τα|ενασ|μια|ενα)\s+/u, '');
          const c2 = GR_CHAR_TO_UPPER[noArt.charAt(0)] || '';
          const lets = (c1 && c2 && c1 !== c2) ? (c1 + c2) : (c1 || c2);
          return {
            ...book,
            title: cleanTitle,
            _norm: norm,
            _words: wordsArr,
            _cats: catTags,
            _searchHay: searchHay,
            _phonHay: phonHay,
            _pWords: pWords,
            _heroes: heroes,
            _grades: rawGrade.toLowerCase().split(/[\s,;/]+/).filter(Boolean),
            _lets: lets
          };
        });
      allBooks = [...rawBooks];
      // --- ΠΡΟΣΘΗΚΗ: Εποχιακή Προτεραιότητα (Χριστούγεννα, Πάσχα, Καλοκαίρι) ---
     // --- ΠΡΟΣΘΗΚΗ: Μόνιμα Φίλτρα 3 Εποχών & Προτεραιότητα Τρέχουσας Γιορτής ---
      const SEASONAL_KEYWORDS = {
        xmas: [
          'χριστουγενν', 'βασιλη', 'πρωτοχρονι', 'καλαντ', 'φατν', 'βηθλεεμ',
          'τρεισ μαγοι', 'αγγελακ', 'καμπανακ', 'γιορτιν', 'ξωτικ',
          'ταρανδ', 'ρουντολφ', 'καρυοθραυστ', 'καλικαντζαρ', 'σκρουτζ',
          'φρικαντελ', 'χιονανθρωπ', 'στολιδ', 'ελατ', 'μελομακαρον',
          'κουραμπιε', 'βασιλοπιτ', 'χιον', 'χειμων', 'παγωμεν', 'πολικ', 'σπηλια', 'βουνοπλαγια', 'τζακι'
        ],
        easter: [
          'πασχ', 'αναστασ', 'λαμπαδ', 'λαζαρ', 'μεγαλη εβδομαδ', 'επιταφι',
          'τσουρεκ', 'αυγο', 'αυγα', 'αβγο', 'αβγα', 'βαμμεν', 'κουνελ',
          'λαγοσ', 'λαγουδ', 'κοτοπουλ', 'κοτουλ', 'χελιδον', 'πεταλουδ',
          'μελισσ', 'πασχαλιτσ', 'ανοιξ', 'πρωτομαγι', 'λουλουδ', 'ανθισμ', 'στεφαν'
        ],
        summer: [
          'καλοκαιρ', 'διακοπ', 'κατασκηνωσ', 'παγωτ', 'καρπουζ', 'ηλιοσ',
          'ιουνι', 'ιουλι', 'αυγουστ', 'θαλασσ', 'παραλι', 'κολυμπ',
          'βουτι', 'αμμουδ', 'αμμοσ', 'κοχυλ', 'κυμα', 'βυθ', 'ωκεαν',
          'γοργον', 'πειρατ', 'καραβ', 'πλοι', 'βαρκ', 'ναυτ', 'καπεταν',
          'φαροσ', 'δελφιν', 'φαλαιν', 'καρχαρι', 'χταποδ', 'καβουρ',
          'αστεριασ', 'ιπποκαμπ', 'ψαρι', 'ψαρακ', 'γλαροσ'
        ]
      };

      const matchSeasonList = (book, kwList) => kwList.some(kw => {
        if (kw.includes(' ')) return book._norm.includes(kw);
        if (kw === 'ελατ') return book._words.some(w => w.startsWith('ελατο') || w.startsWith('ελατα'));
        if (kw === 'ανοιξ') return book._words.some(w => w.startsWith('ανοιξη') || w.startsWith('ανοιξιατ'));
        return book._words.some(w => w.startsWith(kw));
      });

      const now = new Date();
      const month = now.getMonth() + 1;
      const day = now.getDate();

      if ((month === 11 && day >= 18) || month === 12 || (month === 1 && day <= 7)) {
        activeSeason = { icon: '🎄', label: 'Γιορτινό', type: 'xmas' };
      } else if ((month === 3 && day >= 26) || month === 4 || (month === 5 && day <= 12)) {
        activeSeason = { icon: '🐣', label: 'Πασχαλινό', type: 'easter' };
      } else if (month >= 6 && month <= 8) {
        activeSeason = { icon: '☀️', label: 'Καλοκαιρινό', type: 'summer' };
      }

      allBooks.forEach(b => {
        b._sea = {
          xmas: matchSeasonList(b, SEASONAL_KEYWORDS.xmas),
          easter: matchSeasonList(b, SEASONAL_KEYWORDS.easter),
          summer: matchSeasonList(b, SEASONAL_KEYWORDS.summer)
        };
        b._seasonal = Boolean(activeSeason && b._sea[activeSeason.type]);
      });

      if (activeSeason) {
        allBooks.sort((a, b) => Number(b._seasonal) - Number(a._seasonal));
      }
      // --- ΤΕΛΟΣ ΠΡΟΣΘΗΚΗΣ ---

      initApp();
    })
   .catch(err => {
      scrollAnchor.style.display = 'none';
      gridEl.innerHTML = "<p style='grid-column: 1/-1; text-align:center;'>❌ Σφάλμα σύνδεσης. Δοκιμάστε να ανανεώσετε τη σελίδα.</p>";
      const hTtl = document.getElementById('app-hero-title');
      const hOnl = document.getElementById('app-hero-online');
      if (hTtl) hTtl.textContent = 'Δεν ήταν δυνατή η φόρτωση των ψηφιακών παραμυθιών.';
      if (hOnl) hOnl.textContent = '⚠️ Εκτός σύνδεσης';
    });
  function initApp() {
    renderHistory();
    applyFilters();
    checkDeepLink();
  }

  function createBookCard(book) {
    const isFav = favorites.includes(book.book_url);
    const isRead = readBooks.includes(book.book_url);
    
    const card = document.createElement('div');
    card.className = `lib-book-card ${isRead ? 'is-read-card' : ''}`; // Πράσινη Κορνίζα
    card.dataset.url = book.book_url;
    card.title = book.title;
    
const cardSea = SEASON_META[activeCategory] || (book._seasonal ? activeSeason : null);
    const seasonalBadge = (cardSea && book._sea?.[cardSea.type])
      ? `<span class="lib-seasonal-badge is-${cardSea.type}">${cardSea.icon} ${cardSea.label}</span>`
      : '';

  card.innerHTML = `
      <div class="lib-cover-wrapper">
        <img alt="Εξώφυλλο" class="lib-cover" loading="lazy" decoding="async">
        ${seasonalBadge}
        <div class="lib-overlay"><span class="lib-read-btn-hover">🔍 Προβολή</span></div>
        <button class="lib-read-icon ${isRead ? 'is-read' : ''}" title="Διαβάστηκε">${isRead ? '✅' : '✔️'}</button>
        <button class="lib-fav-icon" title="Αγαπημένο">${isFav ? '❤️' : '🤍'}</button>
      </div>
      <div class="lib-info"><h3 class="lib-book-title"></h3></div>
    `;

    // Ασφαλής εισαγωγή βελτιστοποιημένης εικόνας (WebP / χαμηλή RAM) με fallback στο αυθεντικό URL
    const coverEl = card.querySelector('.lib-cover');
    const rawCover = book.image_url || '';
    const fastCover = rawCover ? optCoverUrl(rawCover, false) : errorImg;
    coverEl.onerror = function() {
      if (rawCover && this.src !== rawCover && fastCover !== rawCover) {
        this.src = rawCover;
        return;
      }
      this.onerror = null;
      this.src = errorImg;
    };
    coverEl.src = fastCover;
    card.querySelector('.lib-book-title').textContent = book.title;

    // Λειτουργία Αγαπημένων
    const favBtn = card.querySelector('.lib-fav-icon');
    favBtn.addEventListener('click', (e) => {
      e.stopPropagation(); 
     if (favorites.includes(book.book_url)) {
        favorites = favorites.filter(url => url !== book.book_url);
        favBtn.innerHTML = '🤍'; 
        showToast("Αφαιρέθηκε από τα αγαπημένα 🤍");
     if (showFavsOnly) {
          card.remove(); 
          filteredBooks = filteredBooks.filter(b => b.book_url !== book.book_url);
          if (currentIndex > 0) currentIndex--;
          const countElFav = document.getElementById('lib-count');
          if (countElFav) countElFav.textContent = filteredBooks.length;
          if (filteredBooks.length === 0) applyFilters();
          else if (scrollAnchor.style.display !== 'none' && scrollAnchor.getBoundingClientRect().top <= window.innerHeight + 400) renderBatch();
        }
      } else {
        favorites.push(book.book_url);
        favBtn.innerHTML = '❤️'; 
        showToast("Προστέθηκε στα αγαπημένα ❤️");
      }
safeSetStorage('lib-favorites', JSON.stringify(favorites));
      updateUnreadCount();
      renderHistory();
      if (syncHeroFavUI) syncHeroFavUI();
    });

    // Λειτουργία Διαβάστηκε
    const readBtn = card.querySelector('.lib-read-icon');
    readBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (readBooks.includes(book.book_url)) {
        readBooks = readBooks.filter(url => url !== book.book_url);
        readBtn.innerHTML = '✔️';
        readBtn.classList.remove('is-read');
        card.classList.remove('is-read-card');
        showToast("Αφαιρέθηκε από τα διαβασμένα");
        if (showReadOnly) {
          card.remove();
          filteredBooks = filteredBooks.filter(b => b.book_url !== book.book_url);
          if (currentIndex > 0) currentIndex--;
          const countElRead = document.getElementById('lib-count');
          if (countElRead) countElRead.textContent = filteredBooks.length;
          if (filteredBooks.length === 0) applyFilters();
          else if (scrollAnchor.style.display !== 'none' && scrollAnchor.getBoundingClientRect().top <= window.innerHeight + 400) renderBatch();
        }
      } else {
        readBooks.push(book.book_url);
        readBtn.innerHTML = '✅';
        readBtn.classList.add('is-read');
        card.classList.add('is-read-card');
        showToast("Μπράβο! Το βιβλίο ολοκληρώθηκε! \u2705");
        if (showUnreadOnly) {
          card.remove();
          filteredBooks = filteredBooks.filter(b => b.book_url !== book.book_url);
          if (currentIndex > 0) currentIndex--;
          const countElUnr = document.getElementById('lib-count');
          if (countElUnr) countElUnr.textContent = filteredBooks.length;
          if (filteredBooks.length === 0) applyFilters();
          else if (scrollAnchor.style.display !== 'none' && scrollAnchor.getBoundingClientRect().top <= window.innerHeight + 400) renderBatch();
        }
      }
      safeSetStorage('lib-read', JSON.stringify(readBooks));
      updateUnreadCount();
      renderHistory();
    });

    card.addEventListener('click', () => openModal(book));
    return card;
  }

function renderHistory() {
    if (syncRailRecent) syncRailRecent();
    if (!historySection || !historyGrid) return;
    const historyBooks = historyUrls.map(url => allBooks.find(b => b.book_url === url)).filter(Boolean);

    const isSearching = searchInputEl ? searchInputEl.value.trim() !== '' : false;
    if (historyBooks.length === 0 || showFavsOnly || showReadOnly || showUnreadOnly || activeHero || activeLetter || isSearching || activeCategory !== 'all' || activeGrade !== 'all') {
      historySection.style.display = 'none';
      return;
    }
    
    historySection.style.display = 'block';
    historyGrid.innerHTML = '';
    
    historyBooks.forEach(book => {
      const card = createBookCard(book);
      
      // Προσθήκη του μικρού "✖" μόνο για τα βιβλία του ιστορικού
      const removeBtn = document.createElement('button');
      removeBtn.className = 'lib-history-remove';
      removeBtn.innerHTML = '✖';
      removeBtn.title = "Αφαίρεση από το ιστορικό";
      
      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation(); // Σταματάει το κλικ για να μην ανοίξει το βιβλίο
        historyUrls = historyUrls.filter(url => url !== book.book_url);
    safeSetStorage('lib-history', JSON.stringify(historyUrls));
        renderHistory(); // Ξαναζωγραφίζει το ράφι αμέσως χωρίς το βιβλίο
      });
      
      // Βάζουμε το "✖" μέσα στην κάρτα, πάνω στο εξώφυλλο
     // Βάζουμε το "✖" μέσα στην κάρτα, πάνω στο εξώφυλλο
      const coverWrapper = card.querySelector('.lib-cover-wrapper');
      coverWrapper.appendChild(removeBtn);
      
      // ΔΙΟΡΘΩΣΗ: Κρύβουμε τα άλλα εικονίδια στο ιστορικό για να μην πέφτουν το ένα πάνω στο άλλο!
      const readIcon = coverWrapper.querySelector('.lib-read-icon');
      const favIcon = coverWrapper.querySelector('.lib-fav-icon');
      if (readIcon) readIcon.style.display = 'none';
      if (favIcon) favIcon.style.display = 'none';
      historyGrid.appendChild(card);
    });
  }
function addToHistory(book) {
    historyUrls = historyUrls.filter(url => url !== book.book_url);
    historyUrls.unshift(book.book_url); 
    if (historyUrls.length > 5) historyUrls.pop(); // Κρατάμε τα 5 πιο πρόσφατα
   safeSetStorage('lib-history', JSON.stringify(historyUrls));
    renderHistory();
  }

let clearSearchBtn = null;
  let stopVoiceSearch = null;
  const syncSearchToolsUI = () => {
    if (clearSearchBtn && searchInputEl) {
      clearSearchBtn.hidden = searchInputEl.value.length === 0;
    }
  };

  if (searchInputEl) {
    const searchBoxEl = searchInputEl.closest('.lib-search-box');
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (searchBoxEl && !searchBoxEl.classList.contains('has-smart-tools')) {
      searchBoxEl.classList.add('has-smart-tools');
      if (SpeechRec) searchBoxEl.classList.add('has-mic');

      const leadIco = document.createElement('span');
      leadIco.className = 'lib-search-ico';
      leadIco.setAttribute('aria-hidden', 'true');
      leadIco.textContent = '🔍';
      searchBoxEl.insertBefore(leadIco, searchInputEl);

      const toolsWrap = document.createElement('div');
      toolsWrap.className = 'lib-search-tools';

      clearSearchBtn = document.createElement('button');
      clearSearchBtn.type = 'button';
      clearSearchBtn.id = 'lib-search-clear';
      clearSearchBtn.className = 'lib-stool-btn is-clear';
      clearSearchBtn.hidden = !searchInputEl.value.length;
      clearSearchBtn.title = 'Καθαρισμός αναζήτησης';
      clearSearchBtn.setAttribute('aria-label', 'Καθαρισμός αναζήτησης');
      clearSearchBtn.textContent = '✕';
      clearSearchBtn.addEventListener('mousedown', e => e.preventDefault());
      clearSearchBtn.addEventListener('click', () => {
        clearTimeout(debounceTimeout);
        searchInputEl.value = '';
        syncSearchToolsUI();
        applyFilters();
        if (window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) {
          searchInputEl.focus({ preventScroll: true });
        }
      });
      toolsWrap.appendChild(clearSearchBtn);

      if (SpeechRec) {
        const voiceBtn = document.createElement('button');
        voiceBtn.type = 'button';
        voiceBtn.id = 'lib-voice-btn';
        voiceBtn.className = 'lib-stool-btn is-mic';
        voiceBtn.title = 'Φωνητική αναζήτηση';
        voiceBtn.setAttribute('aria-label', 'Φωνητική αναζήτηση');
        voiceBtn.setAttribute('aria-pressed', 'false');
        voiceBtn.textContent = '🎙️';

        let voiceRec = null;
        let isListening = false;
        const origPlaceholder = searchInputEl.getAttribute('placeholder') || 'Αναζήτηση παραμυθιού...';

        const resetVoiceUI = () => {
          isListening = false;
          voiceBtn.classList.remove('is-listening');
          voiceBtn.setAttribute('aria-pressed', 'false');
          searchInputEl.setAttribute('placeholder', origPlaceholder);
        };

        stopVoiceSearch = () => {
          if (voiceRec && isListening) {
            try { voiceRec.abort(); } catch (e) {}
          }
          resetVoiceUI();
        };

        voiceBtn.addEventListener('click', () => {
          if (isListening && voiceRec) {
            try { voiceRec.stop(); } catch (e) { resetVoiceUI(); }
            return;
          }
          window._stopSchoolTts?.();
          try {
            voiceRec = new SpeechRec();
            voiceRec.lang = 'el-GR';
            voiceRec.continuous = false;
            voiceRec.interimResults = true;
            voiceRec.maxAlternatives = 1;

            voiceRec.onstart = () => {
              isListening = true;
              voiceBtn.classList.add('is-listening');
              voiceBtn.setAttribute('aria-pressed', 'true');
              searchInputEl.setAttribute('placeholder', '🎙️ Ακούω... πες τίτλο ή ήρωα!');
            };
            voiceRec.onresult = (ev) => {
              let transcript = '';
              let isFinal = false;
              for (let i = ev.resultIndex; i < ev.results.length; i++) {
                transcript += ev.results[i][0].transcript;
                if (ev.results[i].isFinal) isFinal = true;
              }
              const cleaned = transcript.replace(/[.!;;,?]+$/g, '').trim();
              searchInputEl.value = cleaned;
              syncSearchToolsUI();
              clearTimeout(debounceTimeout);
              if (isFinal) applyFilters();
              else debounceTimeout = setTimeout(() => applyFilters(), 180);
            };
            voiceRec.onerror = (ev) => {
              resetVoiceUI();
              if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
                showToast('🎙️ Επιτρέψτε το μικρόφωνο για φωνητική αναζήτηση.');
              } else if (ev.error === 'no-speech') {
                showToast('🎙️ Δεν ακούστηκε φωνή. Δοκιμάστε ξανά!');
              }
            };
            voiceRec.onend = resetVoiceUI;
            voiceRec.start();
          } catch (e) {
            resetVoiceUI();
            showToast('🎙️ Η φωνητική αναζήτηση δεν είναι διαθέσιμη σε αυτόν τον browser.');
          }
        });

        document.addEventListener('visibilitychange', () => { if (document.hidden) stopVoiceSearch?.(); });
        window.addEventListener('pagehide', () => stopVoiceSearch?.());
        toolsWrap.appendChild(voiceBtn);
      }

      searchInputEl.after(toolsWrap);
    }

    searchInputEl.addEventListener('input', () => {
      syncSearchToolsUI();
      clearTimeout(debounceTimeout);
      debounceTimeout = setTimeout(() => applyFilters(), 220);
    });
    searchInputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        clearTimeout(debounceTimeout);
        applyFilters();
        if (!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches) searchInputEl.blur();
      } else if (e.key === 'Escape' && searchInputEl.value) {
        e.stopPropagation();
        clearTimeout(debounceTimeout);
        searchInputEl.value = '';
        syncSearchToolsUI();
        applyFilters();
      }
    });
  }

const favFilterBtn = document.getElementById('lib-fav-filter-btn');
  if (favFilterBtn) {
    favFilterBtn.addEventListener('click', (e) => {
      showFavsOnly = !showFavsOnly;
      e.currentTarget.classList.toggle('active', showFavsOnly); 
      applyFilters();
    });
  }

const SEASON_META = {
    xmas:   { icon: '🎄', pillLabel: 'Χριστούγεννα', label: 'Γιορτινό', type: 'xmas' },
    easter: { icon: '🐣', pillLabel: 'Πάσχα',        label: 'Πασχαλινό', type: 'easter' },
    summer: { icon: '☀️', pillLabel: 'Καλοκαίρι',    label: 'Καλοκαιρινό', type: 'summer' }
  };
  const CAT_LABELS = {
    animals: '🐾 Ζώα',
    fairytales: '👑 Παραμύθια',
    emotions: '💛 Συναισθήματα',
    nature: '🌿 Φύση',
    school: '🏫 Σχολείο & Οικογένεια',
    hist: '🏛️ Μυθολογία & Ιστορία',
    xmas: '🎄 Χριστούγεννα',
    easter: '🐣 Πάσχα',
    summer: '☀️ Καλοκαίρι'
  };
  const GRADE_LABELS = {
    ab: "🎒 Α'–Β' Τάξη",
    gd: "📘 Γ'–Δ' Τάξη",
    est: "🧭 Ε'–ΣΤ' Τάξη"
  };

  const readFilterBtn = document.getElementById('lib-read-filter-btn');
  const categoryBar = document.getElementById('lib-categories');

  let gradeBar = document.getElementById('lib-grades');
  if (!gradeBar && categoryBar && categoryBar.parentNode) {
    gradeBar = document.createElement('div');
    gradeBar.id = 'lib-grades';
    gradeBar.className = 'lib-grades';
    gradeBar.innerHTML = `
      <button type="button" class="lib-grade-btn active" data-grade="all">🎓 Όλες οι τάξεις</button>
      <button type="button" class="lib-grade-btn" data-grade="ab">🎒 Α'–Β'</button>
      <button type="button" class="lib-grade-btn" data-grade="gd">📘 Γ'–Δ'</button>
      <button type="button" class="lib-grade-btn" data-grade="est">🧭 Ε'–ΣΤ'</button>
      <button type="button" class="lib-grade-btn lib-heroes-btn" id="lib-heroes-btn" aria-haspopup="dialog">🦸 Ήρωες</button>
    `;
    categoryBar.parentNode.insertBefore(gradeBar, categoryBar);
 } else if (gradeBar && !document.getElementById('lib-heroes-btn')) {
    gradeBar.insertAdjacentHTML('beforeend', '<button type="button" class="lib-grade-btn lib-heroes-btn" id="lib-heroes-btn" aria-haspopup="dialog">🦸 Ήρωες</button>');
  }
  if (gradeBar && !document.getElementById('lib-vtour-pill')) {
    gradeBar.insertAdjacentHTML('beforeend', '<button type="button" class="lib-grade-btn lib-vtour-pill" id="lib-vtour-pill" data-open-vtour="1" aria-haspopup="dialog">🥽 3D Αίθουσα</button>');
  }

 if (categoryBar) {
    if (!document.getElementById('lib-unread-pill')) {
      categoryBar.insertAdjacentHTML('afterbegin', '<button type="button" class="lib-cat-btn lib-unread-pill" id="lib-unread-pill" aria-pressed="false">📘 Αδιάβαστα <span class="lib-pill-cnt" id="lib-unread-cnt">0</span></button>');
    }
    if (!categoryBar.querySelector('[data-cat="hist"]')) {
      categoryBar.insertAdjacentHTML('beforeend', '<button type="button" class="lib-cat-btn" data-cat="hist">🏛️ Μυθολογία &amp; Ιστορία</button>');
    }
   categoryBar.querySelector('[data-cat="seasonal"]')?.remove();
    Object.entries(SEASON_META).forEach(([sk, sm]) => {
      if (!categoryBar.querySelector(`[data-cat="${sk}"]`)) {
        categoryBar.insertAdjacentHTML('beforeend', `<button type="button" class="lib-cat-btn lib-seasonal-cat-btn is-${sk}" data-cat="${sk}"><span>${sm.icon} ${sm.pillLabel}</span><span class="lib-pill-cnt">0</span></button>`);
      }
    });
    if (!document.getElementById('lib-active-filters')) {
      categoryBar.insertAdjacentHTML('afterend', '<div id="lib-active-filters" class="lib-active-filters" hidden></div>');
    }
  }

  const statusPillEl = document.getElementById('lib-seasonal-status');
  if (statusPillEl && !document.getElementById('lib-substatus-row')) {
    const subRow = document.createElement('div');
    subRow.id = 'lib-substatus-row';
    subRow.className = 'lib-substatus-row';
    statusPillEl.parentNode.insertBefore(subRow, statusPillEl);
    subRow.appendChild(statusPillEl);

    const alphaNav = document.createElement('nav');
    alphaNav.id = 'lib-alpha-bar';
    alphaNav.className = 'lib-alpha-bar';
    alphaNav.setAttribute('aria-label', 'Αλφαβητικό ευρετήριο');
    alphaNav.innerHTML = GREEK_LETTERS.map(ch =>
      `<button type="button" class="lib-alpha-btn" data-letter="${ch}" title="Βιβλία από ${ch}">${ch}</button>`
    ).join('');
    subRow.appendChild(alphaNav);

    const sortWrap = document.createElement('div');
    sortWrap.id = 'lib-sort-wrap';
    sortWrap.className = 'lib-sort-wrap';
    sortWrap.innerHTML = `
      <button type="button" class="lib-sort-btn" id="lib-sort-btn" aria-haspopup="listbox" aria-expanded="false" aria-label="Ταξινόμηση βιβλίων">
        <span class="lib-sort-ico" aria-hidden="true">⇅</span>
        <span id="lib-sort-lbl">Νεότερα</span>
        <span class="lib-sort-caret" aria-hidden="true">▾</span>
      </button>
      <div class="lib-sort-menu" id="lib-sort-menu" role="listbox" hidden>
        <button type="button" role="option" class="lib-sort-opt is-active" data-sort="new">
          <span class="lib-sort-opt-main"><span class="lib-sort-tag">✦</span><span>Νεότερα πρώτα</span></span>
          <span class="lib-sort-chk" aria-hidden="true">✓</span>
        </button>
        <button type="button" role="option" class="lib-sort-opt" data-sort="az">
          <span class="lib-sort-opt-main"><span class="lib-sort-tag">ΑΩ</span><span>Αλφαβητικά (Α–Ω)</span></span>
          <span class="lib-sort-chk" aria-hidden="true">✓</span>
        </button>
      </div>
    `;
    subRow.appendChild(sortWrap);
  }

  let sortMenuOpen = false;
  function closeSortMenu() {
    if (!sortMenuOpen) return false;
    sortMenuOpen = false;
    const m = document.getElementById('lib-sort-menu');
    if (m) m.hidden = true;
    document.getElementById('lib-sort-btn')?.setAttribute('aria-expanded', 'false');
    return true;
  }

  document.getElementById('lib-alpha-bar')?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-letter]');
    if (!btn) return;
    const ch = btn.dataset.letter;
    activeLetter = (activeLetter === ch) ? '' : ch;
    applyFilters();
    if (onFilterStateSync) onFilterStateSync();
  });

  document.getElementById('lib-sort-btn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const m = document.getElementById('lib-sort-menu');
    if (!m) return;
    const nextOpen = m.hidden;
    m.hidden = !nextOpen;
    sortMenuOpen = nextOpen;
    e.currentTarget.setAttribute('aria-expanded', String(nextOpen));
  });

  document.getElementById('lib-sort-menu')?.addEventListener('click', (e) => {
    const opt = e.target.closest('[data-sort]');
    if (!opt) return;
    activeSort = opt.dataset.sort === 'az' ? 'az' : 'new';
    const lbl = document.getElementById('lib-sort-lbl');
    if (lbl) lbl.textContent = activeSort === 'az' ? 'Α–Ω' : 'Νεότερα';
    document.getElementById('lib-sort-btn')?.classList.toggle('is-sorted', activeSort === 'az');
    document.querySelectorAll('#lib-sort-menu [data-sort]').forEach(b => b.classList.toggle('is-active', b === opt));
    closeSortMenu();
    applyFilters();
  });

  document.addEventListener('click', (e) => {
    if (sortMenuOpen && !e.target.closest('#lib-sort-wrap')) closeSortMenu();
  });

function matchesActiveCat(b) {
    if (activeCategory === 'all') return true;
    if (SEASON_META[activeCategory]) return Boolean(b._sea && b._sea[activeCategory]);
    if (b._cats) return b._cats.includes(activeCategory);
    const kws = CATEGORY_KEYWORDS[activeCategory];
    if (!kws) return true;
    return b._words.some(word => kws.some(kw => kw.startsWith('=') ? word === kw.slice(1) : word.startsWith(kw)));
  }

  const unreadPillBtn = document.getElementById('lib-unread-pill');
  const heroesTrigBtn = document.getElementById('lib-heroes-btn');
  const activeFltsBar = document.getElementById('lib-active-filters');
  function syncUnreadUI() {
    if (!unreadPillBtn) return;
    unreadPillBtn.classList.toggle('is-unread-on', showUnreadOnly);
    unreadPillBtn.setAttribute('aria-pressed', String(showUnreadOnly));
  }

  function syncHeroBtnUI() {
    if (!heroesTrigBtn) return;
    heroesTrigBtn.classList.toggle('has-hero', Boolean(activeHero));
  }

  function setUnreadFilter(nextOn, skipApply = false) {
    showUnreadOnly = Boolean(nextOn);
    if (showUnreadOnly && showReadOnly) {
      showReadOnly = false;
      readFilterBtn?.classList.remove('active-read');
    }
    syncUnreadUI();
    if (!skipApply) {
      applyFilters();
      if (onFilterStateSync) onFilterStateSync();
    }
  }

  function setHeroFilter(key, label, skipApply = false) {
    activeHero = key || '';
    activeHeroLabel = activeHero ? (label || key) : '';
    syncHeroBtnUI();
    if (!skipApply) {
      applyFilters();
      if (onFilterStateSync) onFilterStateSync();
    }
  }

function updateUnreadCount() {
    if (!allBooks.length) return;
    const cntEl = document.getElementById('lib-unread-cnt');
    const readSet = new Set(readBooks);
    const favSet = showFavsOnly ? new Set(favorites) : null;
    let cnt = 0;
    const seaCounts = { xmas: 0, easter: 0, summer: 0 };
    for (let i = 0; i < allBooks.length; i++) {
      const b = allBooks[i];
      const okFav = !favSet || favSet.has(b.book_url);
      const okGrade = activeGrade === 'all' || (b._grades && b._grades.includes(activeGrade));
      const okHero = !activeHero || (b._heroes && b._heroes.includes(activeHero));
      const isR = readSet.has(b.book_url);
      if (b._sea && okFav && okGrade && okHero && (!showReadOnly || isR) && (!showUnreadOnly || !isR)) {
        if (b._sea.xmas) seaCounts.xmas++;
        if (b._sea.easter) seaCounts.easter++;
        if (b._sea.summer) seaCounts.summer++;
      }
      if (!isR && okFav && okGrade && okHero && matchesActiveCat(b)) cnt++;
    }
    if (cntEl) cntEl.textContent = String(cnt);
    ['xmas', 'easter', 'summer'].forEach(sk => {
      const btn = categoryBar?.querySelector(`[data-cat="${sk}"]`);
      if (!btn) return;
      let badge = btn.querySelector('.lib-pill-cnt');
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'lib-pill-cnt';
        btn.appendChild(badge);
      }
      badge.textContent = String(seaCounts[sk]);
    });
  }

  function renderActiveFiltersBar() {
    if (!activeFltsBar) return;
    const chips = [];
    if (showUnreadOnly) chips.push({ k: 'unread', lbl: '📘 Αδιάβαστα' });
    if (showFavsOnly) chips.push({ k: 'fav', lbl: '❤️ Αγαπημένα' });
    if (showReadOnly) chips.push({ k: 'read', lbl: '✅ Διαβασμένα' });
    if (activeGrade !== 'all' && GRADE_LABELS[activeGrade]) chips.push({ k: 'grade', lbl: GRADE_LABELS[activeGrade] });
    if (activeCategory !== 'all' && CAT_LABELS[activeCategory]) {
      chips.push({ k: 'cat', lbl: CAT_LABELS[activeCategory] });
    }
    if (activeHero) chips.push({ k: 'hero', lbl: activeHeroLabel || activeHero });
    if (activeLetter) chips.push({ k: 'letter', lbl: `🔤 Γράμμα: ${activeLetter}` });
    const qTrim = searchInputEl ? searchInputEl.value.trim() : '';
    if (qTrim) chips.push({ k: 'q', lbl: `🔍 «${qTrim.length > 22 ? qTrim.slice(0, 21) + '…' : qTrim}»` });

    if (!chips.length) {
      activeFltsBar.hidden = true;
      activeFltsBar.textContent = '';
      return;
    }
    activeFltsBar.hidden = false;
    activeFltsBar.innerHTML =
      chips.map(c => `<button type="button" class="lib-aflt-chip" data-rm-flt="${c.k}"><span>${escHtml(c.lbl)}</span><span aria-hidden="true">✕</span></button>`).join('') +
      (chips.length >= 2 ? `<button type="button" class="lib-aflt-clr" data-rm-flt="all">↺ Όλα</button>` : '');
  }

  activeFltsBar?.addEventListener('click', (e) => {
    const rmBtn = e.target.closest('[data-rm-flt]');
    if (!rmBtn) return;
    const fk = rmBtn.dataset.rmFlt;
    if (fk === 'unread' || fk === 'all') setUnreadFilter(false, true);
    if (fk === 'fav' || fk === 'all') { showFavsOnly = false; favFilterBtn?.classList.remove('active'); }
    if (fk === 'read' || fk === 'all') { showReadOnly = false; readFilterBtn?.classList.remove('active-read'); }
    if (fk === 'grade' || fk === 'all') {
      activeGrade = 'all';
      gradeBar?.querySelectorAll('.lib-grade-btn[data-grade]').forEach(b => b.classList.toggle('active', b.dataset.grade === 'all'));
    }
    if (fk === 'cat' || fk === 'all') {
      activeCategory = 'all';
      categoryBar?.querySelectorAll('.lib-cat-btn[data-cat]').forEach(b => b.classList.toggle('active', b.dataset.cat === 'all'));
    }
    if (fk === 'hero' || fk === 'all') setHeroFilter('', '', true);
    if (fk === 'letter' || fk === 'all') activeLetter = '';
    if ((fk === 'q' || fk === 'all') && searchInputEl) searchInputEl.value = '';
    applyFilters();
    if (onFilterStateSync) onFilterStateSync();
  });

  if (readFilterBtn) {
    readFilterBtn.addEventListener('click', (e) => {
      showReadOnly = !showReadOnly;
      if (showReadOnly && showUnreadOnly) {
        showUnreadOnly = false;
        syncUnreadUI();
      }
      e.currentTarget.classList.toggle('active-read', showReadOnly);
      applyFilters();
    });
  }

  unreadPillBtn?.addEventListener('click', () => setUnreadFilter(!showUnreadOnly));

  if (categoryBar) {
    categoryBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.lib-cat-btn[data-cat]');
      if (!btn) return;
      const selectedCat = btn.dataset.cat || 'all';
      activeCategory = (activeCategory === selectedCat && selectedCat !== 'all') ? 'all' : selectedCat;
      categoryBar.querySelectorAll('.lib-cat-btn[data-cat]').forEach(b => {
        b.classList.toggle('active', b.dataset.cat === activeCategory);
      });
      applyFilters();
    });
  }

  if (gradeBar) {
    gradeBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.lib-grade-btn[data-grade]');
      if (!btn) return;
      const selectedGrade = btn.dataset.grade || 'all';
      activeGrade = (activeGrade === selectedGrade && selectedGrade !== 'all') ? 'all' : selectedGrade;
      gradeBar.querySelectorAll('.lib-grade-btn[data-grade]').forEach(b => {
        b.classList.toggle('active', b.dataset.grade === activeGrade);
      });
      applyFilters();
    });
  }

  let heroesModal = null;
  let hasHeroesHistory = false;

  function closeHeroesModal(fromPopState) {
    if (!heroesModal || !heroesModal.classList.contains('show')) return;
    heroesModal.classList.remove('show');
    heroesModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (fromPopState === true) {
      hasHeroesHistory = false;
    } else if (hasHeroesHistory) {
      hasHeroesHistory = false;
      try { window.history.back(); } catch (e) {}
    }
  }

  function openHeroesModal() {
    if (!allBooks.length) {
      showToast('⏳ Φόρτωση ψηφιακών παραμυθιών...');
      return;
    }
    if (!heroesModal) {
      heroesModal = document.createElement('div');
      heroesModal.id = 'lib-heroes-modal';
      heroesModal.className = 'lib-heroes-modal';
      heroesModal.setAttribute('aria-hidden', 'true');
      heroesModal.innerHTML = `
        <div class="lib-heroes-card" role="dialog" aria-modal="true" aria-label="Αγαπημένοι Ήρωες">
          <button type="button" class="lib-heroes-x" id="lib-heroes-x" aria-label="Κλείσιμο">&times;</button>
          <div class="lib-heroes-head">
            <h3 class="lib-heroes-title"><span>🦸 Αγαπημένοι Ήρωες</span><span class="lib-pill-cnt" id="lib-heroes-total">0</span></h3>
          </div>
          <div class="lib-heroes-search">
            <span aria-hidden="true">🔍</span>
            <input type="search" class="lib-heroes-inp" id="lib-heroes-inp" autocomplete="off" spellcheck="false" placeholder="Αναζήτηση ήρωα (π.χ. Άγιος Βασίλης, Νεράιδες, Πινόκιο)..." />
            <button type="button" class="lib-heroes-clr" id="lib-heroes-clr" hidden title="Καθαρισμός">✕</button>
          </div>
          <div class="lib-heroes-body" id="lib-heroes-body"></div>
          <div class="lib-heroes-foot">
            <span id="lib-heroes-sum"></span>
            <button type="button" class="lib-heroes-done" id="lib-heroes-done">Κλείσιμο</button>
          </div>
        </div>
      `;
      document.body.appendChild(heroesModal);

      heroesModal.addEventListener('click', (ev) => {
        if (ev.target === heroesModal || ev.target.closest('#lib-heroes-x, #lib-heroes-done')) {
          closeHeroesModal(false);
          return;
        }
        if (ev.target.closest('[data-hero-reset]')) {
          setHeroFilter('', '');
          closeHeroesModal(false);
          return;
        }
        const hBtn = ev.target.closest('[data-pick-hero]');
        if (hBtn) {
          const hk = hBtn.dataset.pickHero;
          const hLbl = hBtn.dataset.heroLbl || hk;
          if (activeHero === hk) {
            setHeroFilter('', '');
          } else {
            setHeroFilter(hk, hLbl);
            showToast(hLbl);
          }
          closeHeroesModal(false);
        }
      });

      const hInp = heroesModal.querySelector('#lib-heroes-inp');
      const hClr = heroesModal.querySelector('#lib-heroes-clr');
      hInp?.addEventListener('input', () => {
        if (hClr) hClr.hidden = !hInp.value;
        paintHeroesModalBody();
      }, { passive: true });
      hClr?.addEventListener('click', () => {
        if (!hInp) return;
        hInp.value = '';
        hClr.hidden = true;
        paintHeroesModalBody();
        hInp.focus();
      });
    }

    heroesModal.classList.toggle('dark-mode', container.classList.contains('dark-mode'));
    const hInp = heroesModal.querySelector('#lib-heroes-inp');
    const hClr = heroesModal.querySelector('#lib-heroes-clr');
    if (hInp) hInp.value = '';
    if (hClr) hClr.hidden = true;
    paintHeroesModalBody();

    heroesModal.classList.add('show');
    heroesModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    try {
      if (!hasHeroesHistory) {
        window.history.pushState({ libHeroes: true }, '', window.location.href);
        hasHeroesHistory = true;
      }
    } catch (e) { hasHeroesHistory = false; }
  }

  function paintHeroesModalBody() {
    if (!heroesModal) return;
    const bodyEl = heroesModal.querySelector('#lib-heroes-body');
    const sumEl = heroesModal.querySelector('#lib-heroes-sum');
    const totEl = heroesModal.querySelector('#lib-heroes-total');
    const qRaw = heroesModal.querySelector('#lib-heroes-inp')?.value.trim() || '';
    const qTerms = cleanStem(qRaw).split(/[^\p{L}0-9]+/u).filter(Boolean);

   const favSet = showFavsOnly ? new Set(favorites) : null;
    const readSet = (showReadOnly || showUnreadOnly) ? new Set(readBooks) : null;
    const cntMap = new Map();

    for (let i = 0; i < allBooks.length; i++) {
      const b = allBooks[i];
      if (!b._heroes || !b._heroes.length) continue;
      if (favSet && !favSet.has(b.book_url)) continue;
      if (showReadOnly && !readSet.has(b.book_url)) continue;
      if (showUnreadOnly && readSet.has(b.book_url)) continue;
      if (activeGrade !== 'all' && (!b._grades || !b._grades.includes(activeGrade))) continue;
      if (!matchesActiveCat(b)) continue;
      for (let h = 0; h < b._heroes.length; h++) {
        const hk = b._heroes[h];
        cntMap.set(hk, (cntMap.get(hk) || 0) + 1);
      }
    }

    const list = EB_HERO_PATTERNS
      .map(([hk, hLbl, , kwStr]) => ({
        key: hk,
        label: hLbl,
        cnt: cntMap.get(hk) || 0,
        hay: cleanStem(`${hk} ${hLbl} ${kwStr || ''}`)
      }))
      .filter(item => (item.cnt > 0 || item.key === activeHero) && (!qTerms.length || qTerms.every(t => item.hay.includes(t))))
      .sort((a, b) => (b.cnt - a.cnt) || a.label.localeCompare(b.label, 'el'));

    if (totEl) totEl.textContent = String(list.length);
    if (!list.length) {
      bodyEl.innerHTML = `<div style="padding:22px 12px;text-align:center;opacity:0.75;font-weight:700;">${qTerms.length ? '🔍 Δεν βρέθηκε ήρωας με αυτή τη λέξη.' : '🦸 Δεν βρέθηκαν ήρωες στα επιλεγμένα φίλτρα.'}</div>`;
    } else {
      bodyEl.innerHTML = `<div class="lib-heroes-chips">${list.map(h =>
        `<button type="button" class="lib-hero-chip${h.key === activeHero ? ' is-active' : ''}" data-pick-hero="${escHtml(h.key)}" data-hero-lbl="${escHtml(h.label)}">` +
          `<span>${escHtml(h.label)}</span><span class="lib-pill-cnt">${h.cnt}</span>` +
        `</button>`
      ).join('')}</div>`;
    }
    if (sumEl) {
      sumEl.innerHTML = `Σύνολο: ${list.length} ${list.length === 1 ? 'ήρωας' : 'ήρωες'}` +
        (activeHero ? ` · <button type="button" class="lib-heroes-reset-link" data-hero-reset="1">Καθαρισμός</button>` : '');
    }
  }

  heroesTrigBtn?.addEventListener('click', openHeroesModal);

 let renderTimeout;
  let isRendering = false;

function applyFilters() {
    clearTimeout(renderTimeout);
    isRendering = false;
    syncSearchToolsUI();

    const query = searchInputEl ? searchInputEl.value.trim() : "";
    const normalizedQuery = cleanStem(query);
    const smartTokens = query ? prepareSmartQuery(query) : [];
    const favSet = showFavsOnly ? new Set(favorites) : null;
    const readSet = (showReadOnly || showUnreadOnly) ? new Set(readBooks) : null;
    const sourceBooks = allBooks;
    let letterMask = 0;

    filteredBooks = sourceBooks.filter(b => {
      if (favSet && !favSet.has(b.book_url)) return false;
      if (showReadOnly && !readSet.has(b.book_url)) return false;
      if (showUnreadOnly && readSet.has(b.book_url)) return false;
      if (activeGrade !== 'all' && (!b._grades || !b._grades.includes(activeGrade))) return false;
      if (activeHero && (!b._heroes || !b._heroes.includes(activeHero))) return false;
      if (!matchesActiveCat(b)) return false;
      if (smartTokens.length > 0 && !matchesBookQuery(b, smartTokens)) return false;
      if (b._lets) letterMask |= (GR_LET_BIT[b._lets[0]] || 0) | (GR_LET_BIT[b._lets[1]] || 0);
      if (activeLetter && (!b._lets || !b._lets.includes(activeLetter))) return false;
      return true;
    });

    if (activeSort === 'az') {
      filteredBooks.sort((a, b) => cmpEl(a.title, b.title));
    }

    document.querySelectorAll('#lib-alpha-bar .lib-alpha-btn').forEach(btn => {
      const ch = btn.dataset.letter;
      const on = ch === activeLetter;
      btn.classList.toggle('is-active', on);
      btn.classList.toggle('is-dim', !on && !(letterMask & (GR_LET_BIT[ch] || 0)));
    });

  updateUnreadCount();
    renderActiveFiltersBar();
    if (syncHeroShowcase) syncHeroShowcase();

    const wasScrolledPastGrid = document.activeElement !== searchInputEl && gridEl.getBoundingClientRect().top < 0;
    const countEl = document.getElementById('lib-count');
    if (countEl) countEl.textContent = filteredBooks.length;

  const statusEl = document.getElementById('lib-seasonal-status');
    if (statusEl) {
      const countLabel = `${filteredBooks.length} ${filteredBooks.length === 1 ? 'βιβλίο' : 'βιβλία'}`;
      const pickedSea = SEASON_META[activeCategory];
      const curSea = pickedSea || ((activeSeason && filteredBooks.some(b => b._seasonal)) ? activeSeason : null);
      if (curSea) {
        statusEl.innerHTML = `
          <span>${curSea.icon}</span>
          <span class="seasonal-pill-tag is-${curSea.type}">${curSea.label}</span>
          <span class="seasonal-pill-sep">·</span>
          <span class="seasonal-pill-count">${countLabel}</span>
        `;
      } else {
        statusEl.innerHTML = `
          <span>📖</span>
          <span class="seasonal-pill-count">${countLabel}</span>
        `;
      }
      statusEl.style.display = 'inline-flex';
    }
    currentIndex = 0;
    gridEl.innerHTML = '';
    renderHistory();

    const noResultsEl = document.getElementById('lib-no-results');
    const suggestionsGridEl = document.getElementById('lib-suggestions-grid');
    const suggestionsTitleEl = document.getElementById('lib-suggestions-title');

    if (filteredBooks.length === 0) {
      if (noResultsEl) {
        noResultsEl.style.display = 'block';
        const noMsgEl = noResultsEl.querySelector('.no-results-msg');
        if (noMsgEl) {
          if (showFavsOnly && showReadOnly) noMsgEl.textContent = '😕 Δεν υπάρχουν βιβλία που να είναι ταυτόχρονα Αγαπημένα και Διαβασμένα.';
          else if (showUnreadOnly && !normalizedQuery) noMsgEl.textContent = '🎉 Συγχαρητήρια! Έχετε διαβάσει όλα τα παραμύθια σε αυτή την επιλογή!';
          else if (showFavsOnly) noMsgEl.textContent = '🤍 Δεν έχετε προσθέσει αγαπημένα βιβλία ακόμα.';
          else if (showReadOnly) noMsgEl.textContent = '✅ Δεν έχετε σημειώσει διαβασμένα βιβλία ακόμα.';
        else if (!normalizedQuery && (activeGrade !== 'all' || activeCategory !== 'all' || activeHero || activeLetter)) noMsgEl.textContent = '😕 Δεν βρέθηκαν βιβλία με τα επιλεγμένα φίλτρα.';
          else noMsgEl.textContent = '😕 Δεν βρέθηκαν βιβλία με αυτόν τον τίτλο.';
        }
      }
      scrollAnchor.style.display = 'none';

      // Έξυπνες Προτάσεις με δίκαιη τυχαία επιλογή (Fisher-Yates) στην επιλεγμένη τάξη
    if (suggestionsGridEl) {
        suggestionsGridEl.innerHTML = '';
        if (!showFavsOnly && !showReadOnly && !showUnreadOnly && allBooks.length > 0) {
          if (suggestionsTitleEl) suggestionsTitleEl.style.display = 'block';
          const gradePool = activeGrade !== 'all' ? allBooks.filter(b => b._grades && b._grades.includes(activeGrade)) : [];
          const pool = gradePool.length > 0 ? [...gradePool] : [...allBooks];
          const pickCount = Math.min(4, pool.length);
          const frag = document.createDocumentFragment();
          for (let i = 0; i < pickCount; i++) {
            const j = i + Math.floor(Math.random() * (pool.length - i));
            [pool[i], pool[j]] = [pool[j], pool[i]];
            frag.appendChild(createBookCard(pool[i]));
          }
          suggestionsGridEl.appendChild(frag);
        } else if (suggestionsTitleEl) {
          suggestionsTitleEl.style.display = 'none';
        }
      }
    } else {
      if (noResultsEl) noResultsEl.style.display = 'none';
      renderBatch();
    }

    if (wasScrolledPastGrid) {
      if (document.body.classList.contains('lib-sanctuary-mode')) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        container.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }

 // === 7. ΑΠΕΙΡΗ ΚΥΛΙΣΗ (Αλεξίσφαιρη & Ακαριαία 1η Φόρτωση) ===
  function renderBatch() {
    if (isRendering || currentIndex >= filteredBooks.length) {
      if (currentIndex >= filteredBooks.length) scrollAnchor.style.display = 'none';
      return;
    }
    isRendering = true;

    const commitBatch = () => {
      let addedCount = 0;
      try {
        const batch = filteredBooks.slice(currentIndex, currentIndex + BATCH_SIZE);
        addedCount = batch.length;
        const fragment = document.createDocumentFragment();
        batch.forEach(book => fragment.appendChild(createBookCard(book)));
        gridEl.appendChild(fragment);
      } catch (err) {
        console.error("Σφάλμα:", err);
      } finally {
        currentIndex += addedCount;
        isRendering = false;

        if (currentIndex >= filteredBooks.length) {
          scrollAnchor.style.display = 'none';
        } else {
          scrollAnchor.style.display = 'grid';
          if (scrollAnchor.offsetParent === null) return;
          const rect = scrollAnchor.getBoundingClientRect();
          if (rect.top <= window.innerHeight + 400) {
            renderBatch();
          }
        }
      }
    };

    if (currentIndex === 0) {
      commitBatch();
    } else {
      scrollAnchor.style.display = 'grid';
      renderTimeout = setTimeout(commitBatch, 100);
    }
  }

  // Διπλή προστασία: Observer + Κλασικό Scroll
  const observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting && filteredBooks.length > 0) renderBatch(); 
  }, { rootMargin: "600px" });
  observer.observe(scrollAnchor);

let scrollRaf = 0;
  let lastScrollY = Math.max(0, window.scrollY);
  let backTopShown = false;
  let libScrollingNow = false;
  let libScrollIdleTimer = 0;

  window.addEventListener('scroll', () => {
    if (!libScrollingNow) {
      libScrollingNow = true;
      document.documentElement.classList.add('lib-is-scrolling');
    }
    clearTimeout(libScrollIdleTimer);
    libScrollIdleTimer = setTimeout(() => {
      libScrollingNow = false;
      document.documentElement.classList.remove('lib-is-scrolling');
    }, 200);
    if (scrollRaf || document.body.classList.contains('lib-reader-open')) return;
    scrollRaf = window.requestAnimationFrame(() => {
      scrollRaf = 0;
      if (document.body.classList.contains('lib-reader-open')) return;
      const currentScrollY = Math.max(0, window.scrollY);
      const deltaY = currentScrollY - lastScrollY;

    if (backToTopBtn) {
        const isMobile = isMobOrTab();
        let nextShow = backTopShown;
        if (currentScrollY <= 400) {
          nextShow = false;
          lastScrollY = currentScrollY;
        } else if (isMobile) {
          if (deltaY < -12) { nextShow = true; lastScrollY = currentScrollY; }
          else if (deltaY > 12) { nextShow = false; lastScrollY = currentScrollY; }
        } else {
          nextShow = true;
          lastScrollY = currentScrollY;
        }
        if (nextShow !== backTopShown) {
          backTopShown = nextShow;
          backToTopBtn.classList.toggle('show', nextShow);
        }
      }

      if (!isRendering && currentIndex < filteredBooks.length && scrollAnchor.style.display !== 'none') {
        if (scrollAnchor.getBoundingClientRect().top <= window.innerHeight + 600) renderBatch();
      }
    });
  }, { passive: true });
const luckyBtn = document.getElementById('lib-lucky-btn');
  if (luckyBtn) {
    luckyBtn.addEventListener('click', () => {
    if (filteredBooks.length === 0) {
      showToast("Δεν βρέθηκαν βιβλία με τα τρέχοντα φίλτρα!");
      return;
    }
    
    const randomBook = filteredBooks[Math.floor(Math.random() * filteredBooks.length)];
    openModal(randomBook);
  });
    } 

let hasModalHistory = false;
let hasReaderHistory = false;
let unwindingStepsLeft = 0;
let unwindFallbackTimer = 0;
let readerCloseGuardUntil = 0;
let savedReaderScrollY = 0;
let readerBook = null;
let readerOpenedAt = 0;
let readerLoaderTimer = 0;
let needsFilterRefreshOnClose = false;
let flipPreconnected = false;

function warmFlipConnection() {
  if (flipPreconnected) return;
  flipPreconnected = true;
  ['https://online.fliphtml5.com', 'https://static.fliphtml5.com'].forEach(href => {
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = href;
    link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
  });
}
setTimeout(warmFlipConnection, 1200);

// Αυτόματος Καθαριστής Συνδέσμων FlipHTML5 (HTTPS, portal links & custom subdomains)
const RESERVED_FLIP_PATHS = new Set([
  'bookcase', 'center', 'exploring', 'login', 'features',
  'help', 'pricing', 'about', 'contact', 'tags', 'learning-center'
]);
const NON_BOOK_FLIP_HOSTS = new Set([
  'help.fliphtml5.com', 'static.fliphtml5.com', 'stat.fliphtml5.com', 'account.fliphtml5.com'
]);
function resolveBookEmbed(rawUrl) {
  if (!rawUrl) return { canEmbed: false, url: '' };
  let u = String(rawUrl).trim();
  if (u.startsWith('//')) u = 'https:' + u;
  else if (/^http:\/\//i.test(u)) u = u.replace(/^http:\/\//i, 'https://');

  try {
    const parsed = new URL(u);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    if (host === 'online.fliphtml5.com' || (host.endsWith('.fliphtml5.com') && !NON_BOOK_FLIP_HOSTS.has(host))) {
      return { canEmbed: true, url: parsed.toString() };
    }
    if (host === 'fliphtml5.com') {
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts.length >= 2 && !RESERVED_FLIP_PATHS.has(parts[0].toLowerCase())) {
        return { canEmbed: true, url: `https://online.fliphtml5.com/${parts[0]}/${parts[1]}/` };
      }
    }
  } catch (e) {}

  return { canEmbed: false, url: rawUrl };
}

function restoreSavedScroll() {
  const rootEl = document.documentElement;
  const prevBeh = rootEl.style.scrollBehavior;
  rootEl.style.scrollBehavior = 'auto';
  window.scrollTo(0, savedReaderScrollY);
  rootEl.style.scrollBehavior = prevBeh;
}

// Εξασφάλιση DOM Θαλάμου Ανάγνωσης (ακόμα κι αν καθυστερήσει η ενημέρωση HTML)
let readerEl = document.getElementById('lib-reader');
if (!readerEl) {
  readerEl = document.createElement('div');
  readerEl.id = 'lib-reader';
  readerEl.className = 'lib-reader';
  readerEl.setAttribute('aria-hidden', 'true');
  readerEl.innerHTML = `
    <div class="lib-reader-bar">
      <button type="button" id="lib-reader-back" class="reader-bar-btn reader-back-btn" title="Επιστροφή στη Βιβλιοθήκη">← <span class="reader-back-lbl">Πίσω</span></button>
      <div id="lib-reader-title" class="lib-reader-title">Τίτλος Βιβλίου</div>
      <div class="lib-reader-actions">
        <button type="button" id="lib-reader-done" class="reader-bar-btn reader-done-btn" title="Σημείωσε ότι το διάβασες"><span class="reader-done-icon">✔️</span> <span class="reader-done-lbl">Το διάβασα</span></button>
        <a id="lib-reader-ext" href="#" target="_blank" rel="noopener noreferrer" class="reader-bar-btn reader-ext-btn" title="Άνοιγμα σε νέα καρτέλα">↗</a>
      </div>
    </div>
    <div class="lib-reader-body">
      <div id="lib-reader-loader" class="lib-reader-loader"><span>📖 Άνοιγμα βιβλίου...</span></div>
      <div id="lib-reader-stage" class="lib-reader-stage"></div>
    </div>
  `;
}
if (readerEl.parentElement !== document.body) document.body.appendChild(readerEl);

const readerBackBtn = document.getElementById('lib-reader-back');
const readerTitleEl = document.getElementById('lib-reader-title');
const readerDoneBtn = document.getElementById('lib-reader-done');
const readerExtBtn = document.getElementById('lib-reader-ext');
const readerLoader = document.getElementById('lib-reader-loader');
const readerStage = document.getElementById('lib-reader-stage');

function teardownReaderIframe() {
  if (!readerStage) return;
  readerStage.querySelectorAll('iframe').forEach(frame => {
    frame.onload = null;
    try {
      frame.contentWindow.location.replace('about:blank');
    } catch (e) {
      try { frame.src = 'about:blank'; } catch (err) {}
    }
    frame.style.display = 'none';
    requestAnimationFrame(() => { try { frame.remove(); } catch (e) {} });
  });
}

function syncReaderDoneUI() {
  if (!readerDoneBtn || !readerBook) return;
  const isDone = readBooks.includes(readerBook.book_url);
  readerDoneBtn.classList.toggle('is-done', isDone);
  readerDoneBtn.innerHTML = isDone
    ? '<span class="reader-done-icon">✅</span> <span class="reader-done-lbl">Διαβάστηκε!</span>'
    : '<span class="reader-done-icon">✔️</span> <span class="reader-done-lbl">Το διάβασα</span>';
}

function openReader(book, embedUrl) {
  if (!readerEl || !readerStage) return;
  if (!modal || !modal.classList.contains('show')) {
    savedReaderScrollY = Math.max(0, window.scrollY);
  } else if (window.scrollY > 0) {
    savedReaderScrollY = window.scrollY;
  }
  needsFilterRefreshOnClose = false;
  unwindingStepsLeft = 0;
  clearTimeout(unwindFallbackTimer);

stopVoiceSearch?.();
  // Σιωπηλό κλείσιμο του μικρού Modal & απελευθέρωση εικόνων εξωφύλλων από τη RAM
  if (modal && modal.classList.contains('show')) {
    modal.classList.remove('show');
    if (modalImg) modalImg.removeAttribute('src');
    clearModalExtras?.();
  }

readerBook = book;
  readerOpenedAt = Date.now();
  activeBook = null;

  if (readerTitleEl) readerTitleEl.textContent = book.title;
  if (readerExtBtn) readerExtBtn.href = embedUrl;
  syncReaderDoneUI();

  // Ενιαία εγγραφή ιστορικού { libReader: true } χωρίς διπλό pushState πάνω από το Modal
  const readerUrl = new URL(window.location.href);
  readerUrl.searchParams.set('book', createSlug(book.title));
  try {
    const inOverlayState = Boolean(window.history.state && (window.history.state.libModal || window.history.state.libReader));
    if (hasModalHistory || hasReaderHistory || inOverlayState) {
      window.history.replaceState({ libReader: true }, '', readerUrl.toString());
    } else {
      window.history.pushState({ libReader: true }, '', readerUrl.toString());
    }
    hasReaderHistory = true;
    hasModalHistory = false;
  } catch (e) {
    hasReaderHistory = false;
  }

  // Κλείδωμα πίσω σελίδας από την GPU & εμφάνιση Θαλάμου
  document.body.classList.add('lib-reader-open');
  readerEl.classList.add('show');
  readerEl.setAttribute('aria-hidden', 'false');
  if (readerLoader) readerLoader.style.display = 'flex';

  teardownReaderIframe();
  clearTimeout(readerLoaderTimer);

  const frame = document.createElement('iframe');
  frame.className = 'lib-reader-iframe';
  frame.title = book.title;
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
  frame.setAttribute('allow', 'fullscreen; autoplay');
  frame.setAttribute('allowfullscreen', 'true');

  readerLoaderTimer = setTimeout(() => {
    if (readerLoader) readerLoader.style.display = 'none';
  }, 3500);

  frame.onload = () => {
    clearTimeout(readerLoaderTimer);
    if (readerLoader) readerLoader.style.display = 'none';
  };
  frame.src = embedUrl;
  readerStage.appendChild(frame);
}

function closeReader(fromPopState) {
  if (!readerEl || !readerEl.classList.contains('show')) return;
  clearTimeout(readerLoaderTimer);
  readerCloseGuardUntil = Date.now() + 600;

  // 1. Ακαριαία αποδέσμευση RAM / Canvas / Ήχων του FlipHTML5
  teardownReaderIframe();
  if (readerLoader) readerLoader.style.display = 'none';

const closingBook = readerBook;
  const openedAtSnap = readerOpenedAt;
  readerOpenedAt = 0;

  // 2. Επαναφορά Βιβλιοθήκης στην GPU ακριβώς στο σημείο κύλισης
  readerEl.classList.remove('show');
  readerEl.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('lib-reader-open');
  document.body.style.overflow = '';
  readerBook = null;

  if (needsFilterRefreshOnClose) {
    needsFilterRefreshOnClose = false;
    savedReaderScrollY = 0;
    applyFilters();
  } else {
    restoreSavedScroll();
  }

  requestAnimationFrame(() => {
    restoreSavedScroll();
    window.dispatchEvent(new Event('resize'));
  });

  if (closingBook && openedAtSnap > 0 && (Date.now() - openedAtSnap >= 90000) && !readBooks.includes(closingBook.book_url)) {
    const shortT = closingBook.title.length > 28 ? closingBook.title.slice(0, 27) + '…' : closingBook.title;
    showToast(`📖 Ολοκλήρωσες το «${shortT}»;`, '✅ Το διάβασα!', () => {
      if (readBooks.includes(closingBook.book_url)) return;
      readBooks.push(closingBook.book_url);
      safeSetStorage('lib-read', JSON.stringify(readBooks));
      const magicNum = document.getElementById('magic-read-num');
      if (magicNum) magicNum.textContent = readBooks.length;
      updateUnreadCount();
      renderHistory();
      if (showReadOnly || showUnreadOnly) {
        applyFilters();
      } else {
        gridEl.querySelectorAll('.lib-book-card').forEach(card => {
          if (card.dataset.url === closingBook.book_url) {
            card.classList.add('is-read-card');
            const rBtn = card.querySelector('.lib-read-icon');
            if (rBtn) {
              rBtn.classList.add('is-read');
              rBtn.innerHTML = '✅';
            }
          }
        });
      }
      showToast('🎉 Μπράβο! Μπήκε στα Διαβασμένα σου!');
    });
  }

  // 3. Ακριβής αποέλιξη ιστορικού μέχρι να βγούμε από το { libReader: true }
  const cleanUrl = new URL(window.location.href);
  cleanUrl.searchParams.delete('book');
  hasReaderHistory = false;

  if (fromPopState === true) {
    unwindingStepsLeft = 0;
    if (new URLSearchParams(window.location.search).has('book')) {
      try { window.history.replaceState({}, document.title, cleanUrl.toString()); } catch (e) {}
    }
  } else if (window.history.state && window.history.state.libReader) {
    unwindingStepsLeft = 35;
    clearTimeout(unwindFallbackTimer);
    unwindFallbackTimer = setTimeout(() => {
      unwindingStepsLeft = 0;
      if (new URLSearchParams(window.location.search).has('book')) {
        try { window.history.replaceState({}, document.title, cleanUrl.toString()); } catch (e) {}
      }
    }, 250);
    try {
      window.history.back();
    } catch (e) {
      unwindingStepsLeft = 0;
      try { window.history.replaceState({}, document.title, cleanUrl.toString()); } catch (err) {}
    }
  } else {
    try { window.history.replaceState({}, document.title, cleanUrl.toString()); } catch (e) {}
  }
}

if (readerBackBtn) readerBackBtn.addEventListener('click', () => closeReader(false));
if (readerExtBtn) readerExtBtn.addEventListener('click', () => { readerOpenedAt = 0; });

if (readerDoneBtn) {
  readerDoneBtn.addEventListener('click', () => {
    if (!readerBook) return;
    const url = readerBook.book_url;
    const wasRead = readBooks.includes(url);
    if (wasRead) {
      readBooks = readBooks.filter(u => u !== url);
    } else {
      readBooks.push(url);
    }
    safeSetStorage('lib-read', JSON.stringify(readBooks));
    const isNowRead = !wasRead;
    syncReaderDoneUI();

    const magicNum = document.getElementById('magic-read-num');
    if (magicNum) magicNum.textContent = readBooks.length;
    updateUnreadCount();

    gridEl.querySelectorAll('.lib-book-card').forEach(card => {
      if (card.dataset.url === url) {
        card.classList.toggle('is-read-card', isNowRead);
        const rBtn = card.querySelector('.lib-read-icon');
        if (rBtn) {
          rBtn.classList.toggle('is-read', isNowRead);
          rBtn.innerHTML = isNowRead ? '✅' : '✔️';
        }
      }
    });

    renderHistory();
    if (showReadOnly || showUnreadOnly) needsFilterRefreshOnClose = true;
  });
}

if (modalReadBtn) {
  modalReadBtn.addEventListener('click', (e) => {
    if (!activeBook || e.ctrlKey || e.metaKey || e.shiftKey || (typeof e.button === 'number' && e.button !== 0)) return;
    const resolved = resolveBookEmbed(activeBook.book_url);
    if (!resolved.canEmbed) return;
    e.preventDefault();
    openReader(activeBook, resolved.url);
  });
}

// === ΓΕΦΥΡΑ ΕΝΤΥΠΟΥ ΡΑΦΙΟΥ ΔΑΝΕΙΣΤΙΚΗΣ (ON-DEMAND) & ΠΑΡΟΜΟΙΑ ΠΑΡΑΜΥΘΙΑ ===
  const DL_MOTHER_PAGE = 'https://vivliogonia-perist.blogspot.com/';
  const IS_MOB_UA = /Android|iPhone|iPod|IEMobile|Opera Mini|Mobile/i.test(navigator.userAgent);
  const buildDlBookUrl = (bookId) => `${DL_MOTHER_PAGE}?book=${encodeURIComponent(bookId)}${IS_MOB_UA ? '&m=1' : ''}`;
  const DL_DB_URLS = [
    'https://daneistiki-default-rtdb.europe-west1.firebasedatabase.app',
    'https://daneistiki-default-rtdb.firebaseio.com'
  ];
  const DL_BRIDGE_CACHE_KEY = 'dimper_dl_bridge_v1';
  const GENERIC_BRIDGE_TITLES = new Set(['παραμυθι', 'παραμυθια', 'μυθοι', 'ιστοριεσ', 'ποιηματα', 'τραγουδια']);
  const SIM_STOP_WORDS = new Set(['παραμυθι', 'παραμυθια', 'ιστορια', 'ιστοριεσ', 'μικρο', 'μικρη', 'μικροι', 'μικροσ', 'μεγαλο', 'μεγαλη']);

  let dlPrintList = null;
  let dlHoldLocks = {};
  let dlMetaTs = 0;
  let dlLastCheckTs = 0;
  let dlInflight = null;

  const normBridgeTitle = (s) => cleanStem(s)
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(?:ο|η|το|οι|τα|ενασ|μια|ενα)\s+/u, '')
    .trim();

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

  const isPrintHeld48 = (pb) => {
    if (!pb || pb.st || pb.avail <= 0) return false;
    const raw = dlHoldLocks[pb.id];
    if (!raw) return false;
    const now = Date.now();
    if (typeof raw === 'number') return (calcHoldExpMs(raw) > now ? 1 : 0) >= pb.avail;
    if (typeof raw === 'object') {
      let cnt = 0;
      for (const k in raw) { if (calcHoldExpMs(raw[k]) > now) cnt++; }
      return cnt >= pb.avail;
    }
    return false;
  };
  const isPrintFreeNow = (pb) => Boolean(pb && !pb.st && pb.avail > 0 && !isPrintHeld48(pb));

const hydratePrintRows = (rows) => rows.map(r => {
    const t = String(r[1] || '');
    const a = String(r[2] || '');
    const aStems = cleanStem(a).split(/[^\p{L}\p{N}]+/u).filter(w => w.length >= 4).map(w => w.slice(0, Math.max(4, w.length - 2)));
    const isFullRow = r.length >= 10;
    return {
      id: r[0], t, a,
      code: String((isFullRow ? r[5] : r[3]) || ''),
      avail: Number(isFullRow ? r[9] : r[4]) || 0,
      st: String((isFullRow ? r[10] : r[5]) || ''),
      due: String((isFullRow ? r[11] : r[6]) || ''),
      pcls: String((isFullRow ? r[12] : r[7]) || ''),
      _bt: normBridgeTitle(t),
      _aStems: aStems
    };
  });

  const fetchJsonTimed = async (url, ms = 5000) => {
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), ms);
    try {
      const r = await fetch(url, { signal: ctrl.signal });
      if (!r.ok) throw new Error('HTTP');
      return await r.json();
    } finally {
      clearTimeout(tm);
    }
  };

  const ensurePrintCatalogLoaded = () => {
    if (!dlPrintList) {
      try {
        const miniRaw = JSON.parse(localStorage.getItem('dimper_dl_mini_v3') || 'null');
        const brRaw = JSON.parse(localStorage.getItem(DL_BRIDGE_CACHE_KEY) || 'null');
        const best = (miniRaw?.items?.length && (Number(miniRaw.ts) || 0) >= (Number(brRaw?.ts) || 0)) ? miniRaw : brRaw;
        if (best && Array.isArray(best.items) && best.items.length) {
          dlPrintList = hydratePrintRows(best.items);
          dlMetaTs = Number(best.ts) || 0;
        }
      } catch (e) {}
    }
    if (dlPrintList && (Date.now() - dlLastCheckTs < 180000)) return Promise.resolve(dlPrintList);
    if (dlInflight) return dlInflight;

    dlInflight = (async () => {
      let baseUrl = DL_DB_URLS[0];
      try { baseUrl = localStorage.getItem('dimper_dl_dburl_v1') || DL_DB_URLS[0]; } catch (e) {}
      const order = [baseUrl, ...DL_DB_URLS.filter(u => u !== baseUrl)];
      let meta = null, activeUrl = baseUrl;
      for (let i = 0; i < order.length; i++) {
        try {
          meta = await fetchJsonTimed(`${order[i]}/meta.json`, 3800);
          activeUrl = order[i];
          break;
        } catch (e) {}
      }
      if (!meta) return dlPrintList || [];
      const remoteTs = Number(meta.ts) || 0;
      const needCat = !dlPrintList || !dlMetaTs || remoteTs !== dlMetaTs;
      const [locksRaw, catRaw] = await Promise.all([
        fetchJsonTimed(`${activeUrl}/holdLocks.json`, 3800).catch(() => null),
        needCat ? fetchJsonTimed(`${activeUrl}/catalog.json`, 6500).catch(() => null) : Promise.resolve(null)
      ]);
      if (locksRaw && typeof locksRaw === 'object') {
        const cleanL = Object.create(null);
        for (const k in locksRaw) { if (k !== '_done' && locksRaw[k]) cleanL[k] = locksRaw[k]; }
        dlHoldLocks = cleanL;
      }
      if (needCat && catRaw && typeof catRaw === 'object') {
        const compactRows = [];
        for (const id of Object.keys(catRaw)) {
          const r = catRaw[id];
          if (!r || typeof r !== 'object' || r.st === 'hidden') continue;
          const copies = Math.max(1, parseInt(r.copies, 10) || 1);
          const avail = Math.max(0, Math.min(copies, r.avail !== undefined ? parseInt(r.avail, 10) : copies));
          compactRows.push([
            id,
            String(r.t || '').trim(),
            String(r.a || '').trim(),
            String(r.code || '').trim(),
            avail,
            r.st === 'repair' ? 'repair' : '',
            String(r.due || ''),
            String(r.pcls || '').trim()
          ]);
        }
        dlPrintList = hydratePrintRows(compactRows);
        dlMetaTs = remoteTs;
        safeSetStorage(DL_BRIDGE_CACHE_KEY, JSON.stringify({ ts: remoteTs, items: compactRows }));
      }
      dlLastCheckTs = Date.now();
      return dlPrintList || [];
    })().finally(() => { dlInflight = null; });

    return dlInflight;
  };

  const findMatchingPrintBook = (ebook) => {
    if (!ebook || !dlPrintList || !dlPrintList.length) return null;
    const parts = ebook.title.split(/\s+[-–—]\s+/);
    const ebFull = normBridgeTitle(ebook.title);
    const ebCore = normBridgeTitle(parts[0]);
    const ebHay = cleanStem(ebook.title);
    if (!ebCore || ebCore.length < 3) return null;

    let best = null, bestScore = 0;
    for (let i = 0; i < dlPrintList.length; i++) {
      const pb = dlPrintList[i];
      const pt = pb._bt;
      if (!pt || pt.length < 3) continue;
      const hasAuthorHit = pb._aStems.length > 0 && pb._aStems.some(st => ebHay.includes(st));
      let sc = 0;

      if (pt === ebCore || pt === ebFull) {
        if (GENERIC_BRIDGE_TITLES.has(pt) && !hasAuthorHit) continue;
        sc = 100 + (hasAuthorHit ? 15 : 0);
      } else if (!GENERIC_BRIDGE_TITLES.has(pt) && pt.length >= 8) {
        if ((ebCore.startsWith(pt + ' ') || (ebCore.length >= 8 && pt.startsWith(ebCore + ' '))) && (hasAuthorHit || pt.split(' ').length >= 3)) {
          sc = hasAuthorHit ? 88 : 76;
        } else if (hasAuthorHit && ebFull.includes(pt)) {
          sc = 82;
        }
      }

      if (sc >= 75) {
        if (isPrintFreeNow(pb)) sc += 8;
        if (sc > bestScore) { bestScore = sc; best = pb; }
      }
    }
    return best;
  };

  const pickSimilarBooks = (book, maxCount = 4) => {
    if (!book || allBooks.length <= 1) return [];
    const readSet = new Set(readBooks);
    const bWords = (book._words || []).filter(w => w.length >= 4 && !SIM_STOP_WORDS.has(w));
    const scored = [];

    for (let i = 0; i < allBooks.length; i++) {
      const cand = allBooks[i];
      if (cand.book_url === book.book_url) continue;
      let sc = 0;
      if (book._heroes?.length && cand._heroes?.length) {
        for (let h = 0; h < book._heroes.length; h++) {
          if (cand._heroes.includes(book._heroes[h])) sc += 8;
        }
      }
      if (book._sea && cand._sea) {
        if (book._sea.xmas && cand._sea.xmas) sc += 5;
        if (book._sea.easter && cand._sea.easter) sc += 5;
        if (book._sea.summer && cand._sea.summer) sc += 5;
      }
      if (book._cats?.length && cand._cats?.length) {
        for (let c = 0; c < book._cats.length; c++) {
          if (cand._cats.includes(book._cats[c])) sc += 3;
        }
      }
      if (book._grades?.length && cand._grades?.length) {
        for (let g = 0; g < book._grades.length; g++) {
          if (cand._grades.includes(book._grades[g])) sc += 3;
        }
      }
      if (bWords.length && cand._words?.length) {
        for (let w = 0; w < bWords.length; w++) {
          if (cand._words.includes(bWords[w])) sc += 4;
        }
      }
      if (!readSet.has(cand.book_url)) sc += 1.2;
      sc += Math.random() * 0.85;
      scored.push({ cand, sc });
    }

    scored.sort((a, b) => b.sc - a.sc);
    return scored.slice(0, maxCount).map(x => x.cand);
  };

  let modalExtraEl = null;
  let modalBridgeEl = null;
  let modalSimilarGrid = null;

  const ensureModalExtraDOM = () => {
    if (modalExtraEl || !modal) return modalExtraEl;
    const contentEl = modal.querySelector('.lib-modal-content');
    if (!contentEl) return null;
    contentEl.classList.add('has-modal-extra');

    modalExtraEl = document.createElement('div');
    modalExtraEl.id = 'lib-modal-extra';
    modalExtraEl.className = 'lib-modal-extra';
    modalExtraEl.innerHTML = `
      <a id="lib-modal-bridge" class="lib-print-bridge" href="#" target="_blank" rel="noopener noreferrer" hidden></a>
      <div id="lib-modal-similar-wrap" class="lib-similar-wrap" hidden>
        <div class="lib-similar-head">✨ Παρόμοια παραμύθια</div>
        <div id="lib-modal-similar-grid" class="lib-similar-grid"></div>
      </div>
    `;
    contentEl.appendChild(modalExtraEl);
    modalBridgeEl = modalExtraEl.querySelector('#lib-modal-bridge');
    modalSimilarGrid = modalExtraEl.querySelector('#lib-modal-similar-grid');

    modalSimilarGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sim-url]');
      if (!btn) return;
      const nextBook = allBooks.find(b => b.book_url === btn.dataset.simUrl);
      if (nextBook) openModal(nextBook);
    });
    return modalExtraEl;
  };

  const clearModalExtras = () => {
    if (modalBridgeEl) {
      modalBridgeEl.hidden = true;
      modalBridgeEl.textContent = '';
    }
    if (modalSimilarGrid) {
      modalSimilarGrid.textContent = '';
      if (modalSimilarGrid.parentElement) modalSimilarGrid.parentElement.hidden = true;
    }
  };

  const renderModalPrintBridge = (book) => {
    if (!modalBridgeEl || activeBook !== book) return;
    const pb = findMatchingPrintBook(book);
    if (!pb) {
      modalBridgeEl.hidden = true;
      modalBridgeEl.textContent = '';
      return;
    }
    const isMaint = Boolean(pb.st);
    const isAvail = pb.avail > 0;
    const isHeld = isPrintHeld48(pb);
    let stClass = 'is-free', stLabel = '🟢 Διαθέσιμο στο ράφι', ctaTxt = 'Κράτηση ➔';
    if (isMaint) {
      stClass = 'is-maint'; stLabel = '🛠️ Σε συντήρηση'; ctaTxt = 'Προβολή ➔';
    } else if (!isAvail) {
      stClass = 'is-out';
      stLabel = pb.pcls ? `🏫 Στην τάξη (${pb.pcls})` : (pb.due ? `🟠 Δανεισμένο (έως ${pb.due})` : '🟠 Δανεισμένο');
      ctaTxt = 'Προβολή ➔';
    } else if (isHeld) {
      stClass = 'is-held'; stLabel = '🟡 Σε κράτηση'; ctaTxt = 'Προβολή ➔';
    }
    const codeBadge = pb.code ? `<span class="lpb-code">${escHtml(pb.code)}</span>` : '';
    modalBridgeEl.className = `lib-print-bridge ${stClass}`;
    modalBridgeEl.href = buildDlBookUrl(pb.id);
    modalBridgeEl.innerHTML = `
      <div class="lpb-main">
        <span class="lpb-kicker">🏫 Υπάρχει &amp; έντυπο στη Βιβλιοθήκη μας!</span>
        <span class="lpb-status">${escHtml(stLabel)} ${codeBadge}</span>
      </div>
      <span class="lpb-cta">${ctaTxt}</span>
    `;
    modalBridgeEl.hidden = false;
  };

  const renderModalExtras = (book) => {
    if (!ensureModalExtraDOM()) return;
    const simWrap = modalSimilarGrid?.parentElement;
    const simList = pickSimilarBooks(book, 4);
    if (modalSimilarGrid && simWrap) {
      modalSimilarGrid.textContent = '';
      if (simList.length) {
        const readSet = new Set(readBooks);
        simList.forEach(sb => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'lib-sim-card';
          btn.dataset.simUrl = sb.book_url;
          btn.title = sb.title;

          const covWrap = document.createElement('span');
          covWrap.className = 'lib-sim-cov';
          const im = document.createElement('img');
          im.loading = 'lazy';
          im.decoding = 'async';
          im.alt = '';
          const rawC = sb.image_url || '';
          const optC = rawC ? optCoverUrl(rawC, false) : errorImg;
          im.onerror = function() {
            if (rawC && this.src !== rawC && optC !== rawC) { this.src = rawC; return; }
            this.onerror = null;
            this.src = errorImg;
          };
          im.src = optC;
          covWrap.appendChild(im);

          if (readSet.has(sb.book_url)) {
            const dot = document.createElement('span');
            dot.className = 'lib-sim-dot';
            dot.textContent = '✓';
            covWrap.appendChild(dot);
          }

          const ttl = document.createElement('span');
          ttl.className = 'lib-sim-ttl';
          ttl.textContent = sb.title;
          btn.append(covWrap, ttl);
          modalSimilarGrid.appendChild(btn);
        });
        simWrap.hidden = false;
      } else {
        simWrap.hidden = true;
      }
    }

    if (dlPrintList) {
      renderModalPrintBridge(book);
      ensurePrintCatalogLoaded().then(() => {
        if (activeBook === book && modal?.classList.contains('show')) renderModalPrintBridge(book);
      }).catch(() => {});
    } else {
      if (modalBridgeEl) modalBridgeEl.hidden = true;
      ensurePrintCatalogLoaded().then(() => {
        if (activeBook === book && modal?.classList.contains('show')) renderModalPrintBridge(book);
      }).catch(() => {});
    }
  };

function openModal(book) {
    if (!modal) return;
    stopVoiceSearch?.();
    warmFlipConnection();
    const wasOpen = modal.classList.contains('show');
    if (!wasOpen && !readerEl?.classList.contains('show')) {
      savedReaderScrollY = Math.max(0, window.scrollY);
    }
    activeBook = book;
    const rawModalCov = book.image_url || '';
    const optModalCov = rawModalCov ? optCoverUrl(rawModalCov, true) : errorImg;
    modalImg.decoding = 'async';
    modalImg.onerror = function() {
      if (rawModalCov && this.src !== rawModalCov && optModalCov !== rawModalCov) {
        this.src = rawModalCov;
        return;
      }
      this.onerror = null;
      this.src = errorImg;
    };
    modalImg.src = optModalCov;
    modalTitle.textContent = book.title;
    const resolved = resolveBookEmbed(book.book_url);
    modalReadBtn.href = resolved.canEmbed ? resolved.url : book.book_url;
    modalReadBtn.target = "_blank";
    modalReadBtn.rel = "noopener noreferrer";

    if (modal.parentElement !== document.body) document.body.appendChild(modal);
    modal.classList.toggle('dark-mode', container.classList.contains('dark-mode'));
    renderModalExtras(book);

    const contentBox = modal.querySelector('.lib-modal-content');
    if (contentBox) contentBox.scrollTop = 0;

    modal.classList.add('show');
    document.body.style.overflow = 'hidden';
    addToHistory(book);

    const modalUrl = new URL(window.location.href);
    modalUrl.searchParams.set('book', createSlug(book.title));
    try {
      const inOverlayState = Boolean(window.history.state && (window.history.state.libModal || window.history.state.libReader));
      if (!wasOpen && !hasModalHistory && !inOverlayState) {
        window.history.pushState({ libModal: true }, '', modalUrl.toString());
        hasModalHistory = true;
      } else {
        window.history.replaceState({ libModal: true }, '', modalUrl.toString());
        hasModalHistory = true;
      }
    } catch (e) {
      hasModalHistory = false;
    }
  }

function closeModal(fromPopState) {
    if (!modal || !modal.classList.contains('show')) return;
    modal.classList.remove('show');
    document.body.style.overflow = '';
    activeBook = null;
    if (modalImg) modalImg.removeAttribute('src');
    clearModalExtras();

    if (fromPopState === true) {
      hasModalHistory = false;
    } else if (hasModalHistory) {
      hasModalHistory = false;
      try { window.history.back(); } catch (e) {}
    } else {
      const cleanUrl = new URL(window.location.href);
      if (cleanUrl.searchParams.has('book')) {
        cleanUrl.searchParams.delete('book');
        try { window.history.replaceState({}, document.title, cleanUrl.toString()); } catch (e) {}
      }
    }

  setTimeout(() => {
      if (scrollAnchor.style.display !== 'none') {
        const rect = scrollAnchor.getBoundingClientRect();
        if (rect.top <= window.innerHeight + 250) renderBatch();
      }
    }, 150);
  }

  // === CINEMA MODAL 16:9: 3D ΑΙΘΟΥΣΑ ΒΙΒΛΙΟΘΗΚΗΣ (ON-DEMAND · 0-BLUR · AUTO-SYNC) ===
  const VTOUR_PAGE_URL = 'https://dimperist.blogspot.com/p/body-margin-0-background-color-000.html';
  const VTOUR_DEFAULT_DRIVE_ID = '1Wfzo-g0OVB5uM8BWsSuJ-Opm0os_CK5I';
  let vtImgCustomSrc = '';
  let vtDriveId = VTOUR_DEFAULT_DRIVE_ID;
  let vtStops = [
    {
      shortLabel: 'Α-Β',
      fullTitle: 'Α-Β Τάξη',
      walkText: 'Πάμε στα ράφια της Α και Β τάξης - πρώτες ιστορίες και εικονογραφημένα βιβλία!',
      left: '92%',
      top: '51%',
      edgeRight: true,
      videoId: '1CfFa9325Uc',
      bookUrl: 'https://online.fliphtml5.com/wxvpyi/vgyn/',
      duration: 9300
    },
    {
      shortLabel: 'Γ-Δ',
      fullTitle: 'Γ-Δ Τάξη',
      walkText: 'Προχωράμε στα ράφια της Γ και Δ τάξης - παραμύθια, περιπέτειες και γνώσεις!',
      left: '67%',
      top: '34%',
      edgeRight: false,
      videoId: 'uLGQINjyjhk',
      bookUrl: 'https://online.fliphtml5.com/wxvpyi/ukao/',
      duration: 9300
    },
    {
      shortLabel: 'Ε-ΣΤ',
      fullTitle: 'Ε-ΣΤ Τάξη',
      walkText: 'Φτάνουμε στα ράφια της Ε και ΣΤ τάξης - ιστορίες και λογοτεχνία για τα μεγαλύτερα παιδιά!',
      left: '42%',
      top: '34%',
      edgeRight: false,
      videoId: '17Q-7sjING0',
      bookUrl: 'https://online.fliphtml5.com/wxvpyi/buqc/',
      duration: 7400
    }
  ];

  let vtourModal = null;
  let vtVisited = vtStops.map(() => false);
  let vtCurIdx = 0;
  let vtCongratsDismissed = false;
  let vtSoundOn = true;
  let vtAudioCtx = null;
  let vtStepToggle = false;
  let vtMainTimer = 0;
  let vtSafetyTimer = 0;
  let vtRevealTimer = 0;
  let vtCleanupTimer = 0;
  let vtPollInterval = 0;
  let vtStepInterval = 0;
  let vtSessionId = 0;
  let vtBookOpened = false;
  let vtMatchedBook = null;
  let vtSyncedOnce = false;
  let vtYtPreconnected = false;
  let hasVtourHistory = false;
  let vtUnwindingSteps = 0;
  let vtUnwindTimer = 0;
  let savedVtourScrollY = 0;
  let needsVtourFilterRefresh = false;

  function normBookMatchKey(u) {
    if (!u) return '';
    const emb = resolveBookEmbed(u);
    return String(emb.canEmbed ? emb.url : u).trim()
      .replace(/^http:\/\//i, 'https://')
      .replace(/[#?].*$/, '')
      .replace(/\/index\.html?$/i, '')
      .replace(/\/+$/, '')
      .toLowerCase();
  }

  function findBookByFlipUrl(rawUrl) {
    if (!rawUrl || !allBooks.length) return null;
    const target = normBookMatchKey(rawUrl);
    if (!target) return null;
    for (let i = 0; i < allBooks.length; i++) {
      if (normBookMatchKey(allBooks[i].book_url) === target) return allBooks[i];
    }
    return null;
  }

  function buildVtourImgUrls() {
    const sz = window.innerWidth <= 820 ? 'w1200' : 'w1920';
    if (vtImgCustomSrc && !vtDriveId) {
      const scaled = vtImgCustomSrc.replace(/([=&]sz=|=)w1920\b/g, `$1${sz}`);
      return { primary: scaled, fallback: scaled };
    }
    const id = vtDriveId || VTOUR_DEFAULT_DRIVE_ID;
    return {
      primary: `https://drive.google.com/thumbnail?id=${id}&sz=${sz}`,
      fallback: `https://lh3.googleusercontent.com/d/${id}=${sz}`
    };
  }

  function applyVtourMainImage(imgEl) {
    if (!imgEl) return;
    const urls = buildVtourImgUrls();
    delete imgEl.dataset.altUrl;
    imgEl.onerror = function() {
      if (!this.dataset.altUrl && urls.fallback && this.src !== urls.fallback) {
        this.dataset.altUrl = '1';
        this.src = urls.fallback;
        return;
      }
      this.onerror = null;
    };
    imgEl.src = urls.primary;
  }

  function vtWarmConnections() {
    warmFlipConnection();
    if (vtYtPreconnected) return;
    vtYtPreconnected = true;
    const l = document.createElement('link');
    l.rel = 'preconnect';
    l.href = 'https://www.youtube.com';
    l.crossOrigin = 'anonymous';
    document.head.appendChild(l);
  }

  function getVtAudioCtx() {
    if (!vtSoundOn) return null;
    if (!vtAudioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) { try { vtAudioCtx = new Ctx(); } catch (e) { vtAudioCtx = null; } }
    }
    if (vtAudioCtx && vtAudioCtx.state === 'suspended') {
      try { vtAudioCtx.resume(); } catch (e) {}
    }
    return vtAudioCtx;
  }

  function vtPlayTap() {
    const ctx = getVtAudioCtx();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(340, ctx.currentTime + 0.06);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.065);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.07);
    } catch (e) {}
  }

  function vtPlaySingleStep() {
    const ctx = getVtAudioCtx();
    if (!ctx) return;
    try {
      const dur = 0.075;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      vtStepToggle = !vtStepToggle;
      filter.frequency.value = vtStepToggle ? 175 : 150;
      const gain = ctx.createGain();
      gain.gain.value = 0.055;
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch (e) {}
  }

  function vtStopFootsteps() {
    if (vtStepInterval) {
      clearInterval(vtStepInterval);
      vtStepInterval = 0;
    }
  }

  function vtStartFootsteps() {
    vtStopFootsteps();
    if (!vtSoundOn) return;
    vtPlaySingleStep();
    vtStepInterval = setInterval(vtPlaySingleStep, 580);
  }

  function vtPlayPage() {
    const ctx = getVtAudioCtx();
    if (!ctx) return;
    try {
      const dur = 0.22;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1050;
      filter.Q.value = 0.9;
      const gain = ctx.createGain();
      gain.gain.value = 0.035;
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch (e) {}
  }

  function vtClearTimers() {
    clearTimeout(vtMainTimer);
    clearTimeout(vtSafetyTimer);
    clearTimeout(vtRevealTimer);
    clearTimeout(vtCleanupTimer);
    clearInterval(vtPollInterval);
    vtMainTimer = vtSafetyTimer = vtRevealTimer = vtCleanupTimer = vtPollInterval = 0;
    vtStopFootsteps();
  }

  function teardownVtourFrame(wrapEl) {
    if (!wrapEl) return;
    wrapEl.querySelectorAll('iframe').forEach(fr => {
      fr.onload = null;
      try { fr.contentWindow.location.replace('about:blank'); } catch (e) {
        try { fr.src = 'about:blank'; } catch (err) {}
      }
      fr.remove();
    });
  }

  function vtIsBusy() {
    return Boolean(vtourModal?.querySelector('#vt-card')?.classList.contains('is-busy'));
  }

  function vtCountVisited() {
    let c = 0;
    for (let i = 0; i < vtVisited.length; i++) if (vtVisited[i]) c++;
    return c;
  }

  function renderVtHotspots() {
    const hsEl = vtourModal?.querySelector('#vt-hotspots');
    if (!hsEl) return;
    hsEl.textContent = '';
    vtStops.forEach((s, idx) => {
      const matched = findBookByFlipUrl(s.bookUrl);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vt-pin' + (s.edgeRight ? ' is-edge-right' : '') + (vtVisited[idx] ? ' is-visited' : '');
      btn.style.left = s.left;
      btn.style.top = s.top;
      const tip = matched ? `${s.fullTitle} · «${matched.title}»` : s.fullTitle;
      btn.title = tip;
      btn.setAttribute('aria-label', tip);
      btn.dataset.vtStop = String(idx);
      btn.innerHTML =
        `<span class="vt-pin-dot">${vtVisited[idx] ? '✓' : (idx + 1)}</span>` +
        `<span class="vt-pin-tag">${escHtml(s.shortLabel)}</span>`;
      hsEl.appendChild(btn);
    });
  }

  function updateVtProgressUI() {
    if (!vtourModal) return;
    const done = vtCountVisited();
    const progEl = vtourModal.querySelector('#vt-progress');
    const tourBtn = vtourModal.querySelector('#vt-tour-btn');
    if (progEl) progEl.textContent = `${done} / ${vtStops.length} ράφια`;
    if (tourBtn) {
      tourBtn.textContent = done === vtStops.length
        ? '↺ Ξενάγηση ξανά'
        : (done > 0 ? '▶ Συνέχεια Ξενάγησης' : '▶ Μικρή Ξενάγηση');
    }
    renderVtHotspots();
  }

  function syncVtDoneBtnUI() {
    const doneBtn = vtourModal?.querySelector('#vt-done-btn');
    if (!doneBtn) return;
    if (!vtBookOpened || !vtMatchedBook) {
      doneBtn.hidden = true;
      return;
    }
    doneBtn.hidden = false;
    const isDone = readBooks.includes(vtMatchedBook.book_url);
    doneBtn.classList.toggle('is-done', isDone);
    doneBtn.innerHTML = isDone
      ? '<span>✅</span><span class="vt-done-lbl">Διαβάστηκε!</span>'
      : '<span>✔️</span><span class="vt-done-lbl">Το διάβασα</span>';
  }

  function vtFindNextUnvisited(fromIdx) {
    for (let off = 1; off <= vtStops.length; off++) {
      const cand = (fromIdx + off) % vtStops.length;
      if (!vtVisited[cand]) return cand;
    }
    return -1;
  }

  function vtShowBook() {
    if (vtBookOpened || !vtourModal) return;
    vtBookOpened = true;
    vtClearTimers();
    vtPlayPage();

    const activeSess = vtSessionId;
    const stop = vtStops[vtCurIdx];
    if (!stop) return;
    vtVisited[vtCurIdx] = true;
    updateVtProgressUI();

    vtMatchedBook = findBookByFlipUrl(stop.bookUrl);
    if (vtMatchedBook) addToHistory(vtMatchedBook);

    const card = vtourModal.querySelector('#vt-card');
    card.classList.add('is-reading', 'is-busy');
    vtourModal.querySelector('#vt-book-wrap').classList.add('is-visible');
    vtourModal.querySelector('#vt-loader').hidden = true;
    vtourModal.querySelector('#vt-caption').hidden = true;
    vtourModal.querySelector('#vt-skip-btn').hidden = true;
    vtourModal.querySelector('#vt-progress').hidden = true;

    vtourModal.querySelector('#vt-top-badge').textContent = stop.shortLabel;
    vtourModal.querySelector('#vt-top-title').textContent = vtMatchedBook ? vtMatchedBook.title : `${stop.fullTitle} · Ενδεικτικό βιβλίο`;

    const newTabBtn = vtourModal.querySelector('#vt-newtab-btn');
    newTabBtn.href = stop.bookUrl;
    newTabBtn.hidden = false;
    vtourModal.querySelector('#vt-shelves-btn').hidden = false;
    syncVtDoneBtnUI();

    const nextBtn = vtourModal.querySelector('#vt-next-btn');
    nextBtn.hidden = false;
    const nextUnv = vtFindNextUnvisited(vtCurIdx);
    if (nextUnv !== -1) {
      nextBtn.textContent = `Επόμενο: ${vtStops[nextUnv].shortLabel} ➔`;
      nextBtn.dataset.mode = 'next';
      nextBtn.dataset.target = String(nextUnv);
    } else if (!vtCongratsDismissed) {
      nextBtn.textContent = '✓ Ολοκλήρωση';
      nextBtn.dataset.mode = 'finish';
    } else {
      const cyc = (vtCurIdx + 1) % vtStops.length;
      nextBtn.textContent = `Ράφι ${vtStops[cyc].shortLabel} ➔`;
      nextBtn.dataset.mode = 'next';
      nextBtn.dataset.target = String(cyc);
    }

    vtCleanupTimer = setTimeout(() => {
      if (vtSessionId !== activeSess || !vtourModal) return;
      const yw = vtourModal.querySelector('#vt-yt-wrap');
      yw.classList.remove('is-visible');
      teardownVtourFrame(yw);
    }, 380);
  }

  function vtGoToStop(index) {
    if (!vtourModal || !vtStops[index]) return;
    vtClearTimers();
    vtPlayTap();

    const curSess = ++vtSessionId;
    vtCurIdx = index;
    vtBookOpened = false;
    vtMatchedBook = null;
    const stop = vtStops[index];

    const card = vtourModal.querySelector('#vt-card');
    const ytWrap = vtourModal.querySelector('#vt-yt-wrap');
    const bookWrap = vtourModal.querySelector('#vt-book-wrap');
    const loader = vtourModal.querySelector('#vt-loader');
    const cap = vtourModal.querySelector('#vt-caption');

    card.classList.remove('is-reading');
    card.classList.add('is-busy');
    bookWrap.classList.remove('is-visible');
    ytWrap.classList.remove('is-visible');
    teardownVtourFrame(bookWrap);
    teardownVtourFrame(ytWrap);

    vtourModal.querySelector('#vt-hotspots').classList.add('is-hidden');
    vtourModal.querySelector('#vt-welcome').hidden = true;
    vtourModal.querySelector('#vt-complete').hidden = true;

    vtourModal.querySelector('#vt-top-badge').textContent = `🥽 ${stop.shortLabel}`;
    vtourModal.querySelector('#vt-top-title').textContent = stop.fullTitle;
    vtourModal.querySelector('#vt-progress').hidden = true;
    vtourModal.querySelector('#vt-done-btn').hidden = true;
    vtourModal.querySelector('#vt-next-btn').hidden = true;
    vtourModal.querySelector('#vt-newtab-btn').hidden = true;
    vtourModal.querySelector('#vt-skip-btn').hidden = false;
    vtourModal.querySelector('#vt-shelves-btn').hidden = false;

    loader.hidden = false;
    cap.innerHTML = `<strong>${escHtml(stop.shortLabel)}:</strong> ${escHtml(stop.walkText)}`;
    cap.hidden = false;

    const resolvedBook = resolveBookEmbed(stop.bookUrl);
    const bFrame = document.createElement('iframe');
    bFrame.className = 'vt-book-frame';
    bFrame.title = stop.fullTitle;
    bFrame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms');
    bFrame.setAttribute('allow', 'fullscreen; autoplay');
    bFrame.setAttribute('allowfullscreen', 'true');
    bFrame.src = resolvedBook.canEmbed ? resolvedBook.url : stop.bookUrl;
    bookWrap.appendChild(bFrame);

    if (!stop.videoId) {
      vtShowBook();
      return;
    }

    const yFrame = document.createElement('iframe');
    yFrame.className = 'vt-yt-frame';
    yFrame.title = 'Περιήγηση στη Βιβλιοθήκη';
    yFrame.setAttribute('allow', 'autoplay; encrypted-media; fullscreen');
    yFrame.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    yFrame.onload = () => {
      if (curSess !== vtSessionId || vtBookOpened) return;
      vtPollInterval = setInterval(() => {
        if (curSess !== vtSessionId || vtBookOpened) {
          clearInterval(vtPollInterval);
          return;
        }
        try { yFrame.contentWindow.postMessage('{"event":"listening","id":"vt-yt"}', '*'); } catch (e) {}
      }, 250);

      vtRevealTimer = setTimeout(() => {
        if (curSess !== vtSessionId || vtBookOpened) return;
        if (!ytWrap.classList.contains('is-visible')) {
          ytWrap.classList.add('is-visible');
          loader.hidden = true;
          vtStartFootsteps();
        }
      }, 750);

      clearTimeout(vtMainTimer);
      vtMainTimer = setTimeout(() => {
        if (curSess === vtSessionId) vtShowBook();
      }, stop.duration);
    };
    yFrame.src = `https://www.youtube.com/embed/${encodeURIComponent(stop.videoId)}?autoplay=1&mute=1&controls=0&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&enablejsapi=1`;
    ytWrap.appendChild(yFrame);

    vtSafetyTimer = setTimeout(() => {
      if (curSess === vtSessionId) vtShowBook();
    }, stop.duration + 3800);
  }

  function vtResetView(showFinishBanner = false, silent = false) {
    vtClearTimers();
    if (!silent) vtPlayTap();
    vtSessionId++;
    vtBookOpened = false;
    vtMatchedBook = null;
    if (!vtourModal) return;

    const card = vtourModal.querySelector('#vt-card');
    const ytWrap = vtourModal.querySelector('#vt-yt-wrap');
    const bookWrap = vtourModal.querySelector('#vt-book-wrap');

    card.classList.remove('is-reading', 'is-busy');
    bookWrap.classList.remove('is-visible');
    ytWrap.classList.remove('is-visible');
    teardownVtourFrame(ytWrap);
    teardownVtourFrame(bookWrap);

    vtourModal.querySelector('#vt-loader').hidden = true;
    vtourModal.querySelector('#vt-caption').hidden = true;
    vtourModal.querySelector('#vt-skip-btn').hidden = true;
    vtourModal.querySelector('#vt-done-btn').hidden = true;
    vtourModal.querySelector('#vt-next-btn').hidden = true;
    vtourModal.querySelector('#vt-newtab-btn').hidden = true;
    vtourModal.querySelector('#vt-shelves-btn').hidden = true;

    vtourModal.querySelector('#vt-top-badge').textContent = '🥽 3D Αίθουσα';
    vtourModal.querySelector('#vt-top-title').textContent = 'Σχολική Βιβλιοθήκη';
    vtourModal.querySelector('#vt-progress').hidden = false;

    vtourModal.querySelector('#vt-hotspots').classList.remove('is-hidden');
    vtourModal.querySelector('#vt-welcome').hidden = false;

    const allDone = vtCountVisited() === vtStops.length;
    if ((showFinishBanner || allDone) && !vtCongratsDismissed && allDone) {
      vtourModal.querySelector('#vt-complete').hidden = false;
    }
  }

  window.addEventListener('message', (ev) => {
    if (!vtourModal || !vtourModal.classList.contains('show') || vtBookOpened) return;
    if (!ev.origin || !ev.origin.includes('youtube.com')) return;
    let data;
    try { data = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch (e) { return; }
    if (!data || !data.info) return;

    const ytWrap = vtourModal.querySelector('#vt-yt-wrap');
    if (data.info.playerState === 1 && ytWrap && !ytWrap.classList.contains('is-visible')) {
      clearInterval(vtPollInterval);
      clearTimeout(vtRevealTimer);
      ytWrap.classList.add('is-visible');
      vtourModal.querySelector('#vt-loader').hidden = true;
      vtStartFootsteps();
      const activeSess = vtSessionId;
      clearTimeout(vtMainTimer);
      vtMainTimer = setTimeout(() => {
        if (activeSess === vtSessionId) vtShowBook();
      }, vtStops[vtCurIdx]?.duration || 8500);
    }
    if (typeof data.info.duration === 'number' && data.info.duration > 0 &&
        typeof data.info.currentTime === 'number' && data.info.currentTime >= data.info.duration - 0.35) {
      vtShowBook();
    }
    if (data.info.playerState === 0) vtShowBook();
  });

  function syncVtourFromBlogPage() {
    if (vtSyncedOnce) return;
    vtSyncedOnce = true;
    const isSameHost = location.hostname === 'dimperist.blogspot.com';
    const fetchTarget = isSameHost ? '/p/body-margin-0-background-color-000.html' : VTOUR_PAGE_URL;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4500);

    fetch(fetchTarget, { signal: ctrl.signal })
      .then(r => r.ok ? r.text() : '')
      .then(html => {
        if (!html) return;
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const remoteImg = doc.querySelector('#dl-main-image')?.getAttribute('src')?.trim() || '';
        if (remoteImg) {
          const idM = remoteImg.match(/(?:[?&]id=|\/d\/)([A-Za-z0-9_-]{15,})/);
          if (idM) {
            if (idM[1] !== vtDriveId) {
              vtDriveId = idM[1];
              vtImgCustomSrc = '';
              applyVtourMainImage(vtourModal?.querySelector('#vt-main-image'));
            }
          } else if (remoteImg !== vtImgCustomSrc) {
            vtDriveId = '';
            vtImgCustomSrc = remoteImg;
            applyVtourMainImage(vtourModal?.querySelector('#vt-main-image'));
          }
        }

        let parsed = [];
        const scripts = doc.querySelectorAll('script');
        const getStr = (blk, key) => {
          const rx = new RegExp(key + "\\s*:\\s*(['\"])((?:\\\\.|(?!\\1)[\\s\\S])*)\\1");
          const hit = blk.match(rx);
          return hit ? hit[2].replace(/\\(['"\\])/g, '$1') : '';
        };
        for (let i = 0; i < scripts.length; i++) {
          const code = scripts[i].textContent || '';
          const m = code.match(/var\s+STOPS\s*=\s*\[([\s\S]*?)\]\s*;/);
          if (!m) continue;
          const blocks = m[1].match(/\{[\s\S]*?\}/g) || [];
          parsed = blocks.map((blk, idx) => {
            const videoId = getStr(blk, 'videoId');
            const bookUrl = getStr(blk, 'bookUrl');
            if (!videoId && !bookUrl) return null;
            const durM = blk.match(/duration\s*:\s*(\d+)/);
            const edgeM = blk.match(/edgeRight\s*:\s*(true|false)/);
            const left = getStr(blk, 'left') || '50%';
            return {
              shortLabel: getStr(blk, 'shortLabel') || `Ράφι ${idx + 1}`,
              fullTitle: getStr(blk, 'fullTitle') || getStr(blk, 'shortLabel') || `Ράφι ${idx + 1}`,
              walkText: getStr(blk, 'walkText') || 'Πλησιάζουμε στο ράφι...',
              left,
              top: getStr(blk, 'top') || '45%',
              edgeRight: edgeM ? edgeM[1] === 'true' : (parseFloat(left) >= 82),
              videoId,
              bookUrl,
              duration: durM ? parseInt(durM[1], 10) : 8500
            };
          }).filter(Boolean);
          if (parsed.length) break;
        }

        if (parsed.length) {
          const oldSig = JSON.stringify(vtStops);
          const newSig = JSON.stringify(parsed);
          if (oldSig !== newSig) {
            vtStops = parsed;
            if (vtVisited.length !== vtStops.length) vtVisited = vtStops.map(() => false);
            if (!vtIsBusy()) updateVtProgressUI();
          }
        }
      })
      .catch(() => {})
      .finally(() => clearTimeout(timer));
  }

  function restoreVtourScroll() {
    const rootEl = document.documentElement;
    const prev = rootEl.style.scrollBehavior;
    rootEl.style.scrollBehavior = 'auto';
    window.scrollTo(0, savedVtourScrollY);
    rootEl.style.scrollBehavior = prev;
  }

  function closeVtourModal(fromPopState = false) {
    if (!vtourModal || !vtourModal.classList.contains('show')) return;
    const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
    if (fsEl) {
      try { (document.exitFullscreen || document.webkitExitFullscreen)?.call(document); } catch (e) {}
    }
    vtResetView(false, true);
    if (vtAudioCtx && vtAudioCtx.state === 'running') {
      try { vtAudioCtx.suspend(); } catch (e) {}
    }

    vtourModal.classList.remove('show');
    vtourModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lib-vtour-open');
    document.body.style.overflow = '';

    if (needsVtourFilterRefresh) {
      needsVtourFilterRefresh = false;
      applyFilters();
    } else {
      restoreVtourScroll();
    }

    hasVtourHistory = false;
    if (!fromPopState && window.history.state && window.history.state.libVtour) {
      vtUnwindingSteps = 35;
      clearTimeout(vtUnwindTimer);
      vtUnwindTimer = setTimeout(() => { vtUnwindingSteps = 0; }, 250);
      try { window.history.back(); } catch (e) { vtUnwindingSteps = 0; }
    }
  }

  function openVtourModal() {
    vtWarmConnections();
    savedVtourScrollY = Math.max(0, window.scrollY);
    needsVtourFilterRefresh = false;

    if (!vtourModal) {
      vtourModal = document.createElement('div');
      vtourModal.id = 'lib-vtour-modal';
      vtourModal.className = 'lib-vtour-modal';
      vtourModal.setAttribute('aria-hidden', 'true');
      vtourModal.innerHTML = `
        <div class="vt-card" id="vt-card" role="dialog" aria-modal="true" aria-label="3D Αίθουσα Σχολικής Βιβλιοθήκης">
          <div class="vt-topbar">
            <div class="vt-top-left">
              <span class="vt-badge" id="vt-top-badge">🥽 3D Αίθουσα</span>
              <span class="vt-top-title" id="vt-top-title">Σχολική Βιβλιοθήκη</span>
              <span class="vt-prog-pill" id="vt-progress">0 / 3 ράφια</span>
            </div>
            <div class="vt-top-actions">
              <button type="button" class="vt-btn vt-btn-gold" id="vt-skip-btn" hidden>⏭ <span class="vt-hide-xs">Παράλειψη</span></button>
              <button type="button" class="vt-btn vt-btn-done" id="vt-done-btn" hidden><span>✔️</span><span class="vt-done-lbl">Το διάβασα</span></button>
              <button type="button" class="vt-btn vt-btn-gold" id="vt-next-btn" hidden>Επόμενο ➔</button>
              <a href="#" target="_blank" rel="noopener noreferrer" class="vt-btn vt-btn-icon" id="vt-newtab-btn" title="Άνοιγμα βιβλίου σε νέα καρτέλα" hidden>↗</a>
              <button type="button" class="vt-btn vt-btn-back" id="vt-shelves-btn" hidden>↩ <span class="vt-hide-xs">Ράφια</span></button>
              <button type="button" class="vt-btn vt-btn-icon" id="vt-sound-btn" title="Ηχητικά εφέ">🔊</button>
              <button type="button" class="vt-btn vt-btn-icon" id="vt-fs-btn" title="Πλήρης Οθόνη">⛶</button>
              <button type="button" class="vt-btn vt-btn-close" id="vt-close-btn" title="Κλείσιμο 3D Αίθουσας" aria-label="Κλείσιμο">✕</button>
            </div>
          </div>
          <div class="vt-stage" id="vt-stage">
            <img id="vt-main-image" decoding="async" alt="3D Αίθουσα Σχολικής Βιβλιοθήκης" />
            <div class="vt-complete" id="vt-complete" role="status" hidden>
              <span>🎉 Γυρίσατε όλα τα ράφια! Τα βιβλία ήταν μια μικρή γεύση από τη βιβλιοθήκη μας.</span>
              <button type="button" class="vt-complete-x" id="vt-complete-close" aria-label="Κλείσιμο">✕</button>
            </div>
            <div class="vt-loader" id="vt-loader" hidden>
              <span class="vt-spinner" aria-hidden="true"></span>
              <span>Πλησιάζουμε στο ράφι...</span>
            </div>
            <div class="vt-yt-wrap" id="vt-yt-wrap"></div>
            <div class="vt-caption" id="vt-caption" hidden></div>
            <div class="vt-hotspots" id="vt-hotspots"></div>
            <div class="vt-book-wrap" id="vt-book-wrap"></div>
          </div>
          <div class="vt-welcome" id="vt-welcome">
            <div class="vt-welcome-txt">
              <span class="vt-welcome-ttl">📚 Η Βιβλιοθήκη μας</span>
              <span class="vt-welcome-sub">Πατήστε σε μια τάξη πάνω στα ράφια για ενδεικτικό ξεφύλλισμα</span>
            </div>
            <button type="button" class="vt-tour-btn" id="vt-tour-btn">▶ Μικρή Ξενάγηση</button>
          </div>
        </div>
      `;
      document.body.appendChild(vtourModal);

      if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) {
        vtourModal.querySelector('#vt-fs-btn').hidden = true;
      }
      applyVtourMainImage(vtourModal.querySelector('#vt-main-image'));

      vtourModal.addEventListener('click', (ev) => {
        if (ev.target === vtourModal || ev.target.closest('#vt-close-btn')) {
          closeVtourModal(false);
          return;
        }
        const pin = ev.target.closest('[data-vt-stop]');
        if (pin) {
          vtGoToStop(parseInt(pin.dataset.vtStop, 10));
          return;
        }
        if (ev.target.closest('#vt-tour-btn')) {
          if (vtCountVisited() === vtStops.length) {
            vtVisited = vtStops.map(() => false);
            vtCongratsDismissed = false;
            updateVtProgressUI();
            vtGoToStop(0);
            return;
          }
          const firstUnv = vtVisited.findIndex(v => !v);
          vtGoToStop(firstUnv !== -1 ? firstUnv : 0);
          return;
        }
        if (ev.target.closest('#vt-skip-btn')) {
          vtShowBook();
          return;
        }
        if (ev.target.closest('#vt-shelves-btn')) {
          vtResetView(false, false);
          return;
        }
        if (ev.target.closest('#vt-next-btn')) {
          const nb = vtourModal.querySelector('#vt-next-btn');
          if (nb.dataset.mode === 'finish') vtResetView(true, false);
          else vtGoToStop(parseInt(nb.dataset.target || '0', 10));
          return;
        }
        if (ev.target.closest('#vt-complete-close')) {
          vtCongratsDismissed = true;
          vtourModal.querySelector('#vt-complete').hidden = true;
          return;
        }
        if (ev.target.closest('#vt-sound-btn')) {
          vtSoundOn = !vtSoundOn;
          vtourModal.querySelector('#vt-sound-btn').textContent = vtSoundOn ? '🔊' : '🔇';
          if (!vtSoundOn) vtStopFootsteps();
          else vtPlayTap();
          return;
        }
        if (ev.target.closest('#vt-fs-btn')) {
          const cardEl = vtourModal.querySelector('#vt-card');
          try {
            const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
            if (!fsEl) (cardEl.requestFullscreen || cardEl.webkitRequestFullscreen)?.call(cardEl);
            else (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
          } catch (e) {}
          return;
        }
        if (ev.target.closest('#vt-done-btn') && vtMatchedBook) {
          const bUrl = vtMatchedBook.book_url;
          const wasR = readBooks.includes(bUrl);
          if (wasR) readBooks = readBooks.filter(u => u !== bUrl);
          else readBooks.push(bUrl);
          safeSetStorage('lib-read', JSON.stringify(readBooks));
          syncVtDoneBtnUI();
          const magicNum = document.getElementById('magic-read-num');
          if (magicNum) magicNum.textContent = readBooks.length;
          updateUnreadCount();
          renderHistory();
          const isNowR = !wasR;
          gridEl.querySelectorAll('.lib-book-card').forEach(c => {
            if (c.dataset.url === bUrl) {
              c.classList.toggle('is-read-card', isNowR);
              const rb = c.querySelector('.lib-read-icon');
              if (rb) { rb.classList.toggle('is-read', isNowR); rb.innerHTML = isNowR ? '✅' : '✔️'; }
            }
          });
          if (showReadOnly || showUnreadOnly) needsVtourFilterRefresh = true;
          showToast(isNowR ? '🎉 Μπράβο! Μπήκε στα Διαβασμένα σου!' : 'Αφαιρέθηκε από τα διαβασμένα');
        }
      });
    } else if (!vtourModal.querySelector('#vt-main-image')?.getAttribute('src')) {
      applyVtourMainImage(vtourModal.querySelector('#vt-main-image'));
    }

    updateVtProgressUI();
    vtResetView(false, true);
    vtourModal.classList.add('show');
    vtourModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lib-vtour-open');
    document.body.style.overflow = 'hidden';

    try {
      if (!hasVtourHistory && !(window.history.state && window.history.state.libVtour)) {
        window.history.pushState({ libVtour: true }, '', window.location.href);
      }
      hasVtourHistory = true;
    } catch (e) { hasVtourHistory = false; }

    syncVtourFromBlogPage();
  }

document.addEventListener('click', (e) => {
    const trig = e.target.closest('[data-open-vtour], a[href*="/p/body-margin-0-background-color-000.html"]');
    if (!trig) return;
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || (typeof e.button === 'number' && e.button !== 0)) return;
    e.preventDefault();
    stopVoiceSearch?.();
    window._closeAllMenus?.();
    window.toggleSpeedDial?.(true);
    document.querySelectorAll('#main-pill-nav .dropdown.is-open').forEach(dd => {
      dd.classList.remove('is-open');
      dd.querySelector(':scope > button')?.setAttribute('aria-expanded', 'false');
    });
    window._stopSchoolTts?.();
    openVtourModal();
  }, true);

window.addEventListener('popstate', () => {
    if (vtUnwindingSteps > 0) {
      if (Math.abs(window.scrollY - savedVtourScrollY) > 4) restoreVtourScroll();
      if (window.history.state && window.history.state.libVtour) {
        vtUnwindingSteps--;
        clearTimeout(vtUnwindTimer);
        vtUnwindTimer = setTimeout(() => { vtUnwindingSteps = 0; }, 250);
        try { window.history.back(); return; } catch (e) { vtUnwindingSteps = 0; }
      }
      vtUnwindingSteps = 0;
      clearTimeout(vtUnwindTimer);
      return;
    }
    if (unwindingStepsLeft > 0) {
      readerCloseGuardUntil = Date.now() + 400;
      if (Math.abs(window.scrollY - savedReaderScrollY) > 4) restoreSavedScroll();
      if (window.history.state && window.history.state.libReader) {
        unwindingStepsLeft--;
        clearTimeout(unwindFallbackTimer);
        unwindFallbackTimer = setTimeout(() => {
          unwindingStepsLeft = 0;
          const cleanUrl = new URL(window.location.href);
          if (cleanUrl.searchParams.has('book')) {
            cleanUrl.searchParams.delete('book');
            try { window.history.replaceState({}, document.title, cleanUrl.toString()); } catch (e) {}
          }
        }, 250);
        try { window.history.back(); return; } catch (e) { unwindingStepsLeft = 0; }
      }
      unwindingStepsLeft = 0;
      clearTimeout(unwindFallbackTimer);
      const cleanUrl = new URL(window.location.href);
      if (cleanUrl.searchParams.has('book')) {
        cleanUrl.searchParams.delete('book');
        try { window.history.replaceState({}, document.title, cleanUrl.toString()); } catch (e) {}
      }
      return;
    }

    const slug = new URLSearchParams(window.location.search).get('book');
    if (Date.now() < readerCloseGuardUntil) {
      if (Math.abs(window.scrollY - savedReaderScrollY) > 4) restoreSavedScroll();
      if (slug) {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('book');
        try { window.history.replaceState({}, document.title, cleanUrl.toString()); } catch (e) {}
      }
      return;
    }
if (vtourModal?.classList.contains('show')) {
      if (window.history.state && window.history.state.libVtour && vtIsBusy()) {
        vtResetView(false, true);
      } else {
        closeVtourModal(true);
      }
    } else if (heroesModal?.classList.contains('show')) {
      closeHeroesModal(true);
    } else if (!slug && readerEl?.classList.contains('show')) {
      closeReader(true);
    } else if (!slug && modal?.classList.contains('show')) {
      closeModal(true);
    } else if (slug && !modal?.classList.contains('show') && !readerEl?.classList.contains('show')) {
      const book = allBooks.find(b => createSlug(b.title) === slug);
      if (book) {
        hasModalHistory = true;
        openModal(book);
      }
    }
  });

  const closeBtn = document.getElementById('lib-close-btn');
  if (closeBtn) closeBtn.addEventListener('click', () => closeModal(false));
  const modalOverlay = document.getElementById('lib-modal-overlay');
  if (modalOverlay) modalOverlay.addEventListener('click', () => closeModal(false));
 document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (confirmModal?.classList.contains('show')) { closeLibConfirm(false); return; }
    if (closeSortMenu()) return;
    if (vtourModal?.classList.contains('show')) {
      if (vtIsBusy()) vtResetView(false, false);
      else closeVtourModal(false);
      return;
    }
    if (readerEl?.classList.contains('show')) closeReader(false);
    else if (heroesModal?.classList.contains('show')) closeHeroesModal(false);
    else if (modal?.classList.contains('show')) closeModal(false);
  });

const shareBtn = document.getElementById('lib-modal-share-btn');
  if (shareBtn) {
    shareBtn.addEventListener('click', async (e) => {
    if (!activeBook) return;
 const shareUrl = new URL(window.location.href);
    shareUrl.searchParams.delete('m'); // Καθαρίζει το ?m=1 του Blogger για να ανοίγει σωστά και σε υπολογιστές
    const slug = createSlug(activeBook.title);
    
    shareUrl.searchParams.set('book', slug);
    const finalUrl = shareUrl.toString();

    // 1. ΔΟΚΙΜΗ ΓΙΑ ΚΙΝΗΤΑ: Άνοιγμα του native μενού (αναδύεται από κάτω)
    if (navigator.share) {
      try {
        await navigator.share({
          title: activeBook.title,
          text: 'Δες αυτό το βιβλίο:',
          url: finalUrl
        });
      } catch (err) {
        console.log("Η κοινοποίηση ακυρώθηκε από τον χρήστη.");
      }
    } 
    // 2. ΕΝΑΛΛΑΚΤΙΚΗ ΓΙΑ ΥΠΟΛΟΓΙΣΤΕΣ (Fall-back): Αντιγραφή του link
    else {
      try {
        await navigator.clipboard.writeText(finalUrl);
        showToast("Ο σύνδεσμος αντιγράφηκε! 🔗");
      } catch (err) {
        // Αλεξίσφαιρη αντιγραφή αν το clipboard API δεν υποστηρίζεται
        const textArea = document.createElement("textarea");
        textArea.value = finalUrl;
        textArea.style.position = "fixed";
        textArea.style.opacity = "0";
        textArea.setAttribute("readonly", "true"); // Μπλοκάρει το βίαιο άνοιγμα του πληκτρολογίου στα κινητά
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
          document.execCommand('copy');
          showToast("Ο σύνδεσμος αντιγράφηκε! 🔗");
        } catch (e) {
          showToast("Σφάλμα αντιγραφής.");
        }
        document.body.removeChild(textArea);
      }
    }
  });
    }

  // Έλεγχος αν ο χρήστης μπήκε από σύνδεσμο κοινοποίησης
 // Έλεγχος αν ο χρήστης μπήκε από σύνδεσμο κοινοποίησης ή από το Mini Widget
  function checkDeepLink() {
    const params = new URLSearchParams(window.location.search);
    const bookSlug = params.get('book');
    if (bookSlug && allBooks.length > 0) {
      const foundBook = allBooks.find(b => createSlug(b.title) === bookSlug);
      if (foundBook) {
        const baseUrl = new URL(window.location.href);
        baseUrl.searchParams.delete('book');
        try { window.history.replaceState({}, document.title, baseUrl.toString()); } catch (e) {}

        setTimeout(() => {
          if (document.body.classList.contains('lib-sanctuary-mode')) {
            window.scrollTo({ top: 0, behavior: 'auto' });
          } else {
            container.scrollIntoView({ behavior: 'auto', block: 'start' });
          }
          openModal(foundBook);
        }, 50);
      }
    }
  }

(function() {
  const bar = document.getElementById('lib-sanctuary-bar');
  const rail = document.getElementById('lib-app-rail');
  const toggleBtn = document.getElementById('lib-toggle-site-mode');
  const ideaBtns = document.querySelectorAll('.idea-btn');
  const libContainer = document.getElementById('premium-lib-container');
  if (!bar || !toggleBtn || !libContainer) return;

  // 1. Ασφάλεια: Μπλοκάρει τυχόν κλικ στο εξωτερικό .toTopBtn στη Λειτουργία Ανάγνωσης
  window.addEventListener('click', (e) => {
    if (document.body.classList.contains('lib-sanctuary-mode') && e.target.closest('.toTopBtn')) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  }, true);

  // 2. Τοποθέτηση μπάρας και πλαϊνού μενού απευθείας στο <body>
  document.body.prepend(bar);
  if (rail) document.body.appendChild(rail);

// 3. Ενοποιημένη 3D Coverflow Βιτρίνα (+20% Μέγεθος · 0-CLS · Lazy Media · 120fps Swipe)
  let hero = document.getElementById('app-hero-banner');
  if (!hero) {
    hero = document.createElement('div');
    hero.id = 'app-hero-banner';
    const libHeader = libContainer.querySelector('.lib-header');
    if (libHeader) libContainer.insertBefore(hero, libHeader);
    else libContainer.prepend(hero);
  }
  hero.classList.add('lib-cf-hero');
  hero.setAttribute('aria-label', 'Βιτρίνα Ψηφιακής Βιβλιοθήκης');
  if (!hero.querySelector('#lib-cf-stage')) {
    hero.innerHTML =
      `<div class="lib-cf-stage is-single" id="lib-cf-stage">` +
        `<button type="button" class="lib-cf-arr is-prev" id="lib-cf-prev" aria-label="Προηγούμενο παραμύθι" title="Προηγούμενο παραμύθι"></button>` +
        `<div class="lib-cf-track" id="lib-cf-track"><button type="button" class="lib-cf-item" data-pos="0" id="app-hero-cover">💻</button></div>` +
        `<button type="button" class="lib-cf-arr is-next" id="lib-cf-next" aria-label="Επόμενο παραμύθι" title="Επόμενο παραμύθι"></button>` +
      `</div>` +
      `<div class="lib-cf-body">` +
        `<div class="lib-cf-badges">` +
          `<span class="hero-meta-tag lib-cf-pill" id="app-hero-kicker">💻 Ψηφιακά Παραμύθια</span>` +
          `<button type="button" class="hero-meta-tag lib-cf-pill lib-cf-all" id="app-hero-all" aria-pressed="false" hidden>Όλα &#8594;</button>` +
          `<span class="hero-meta-tag lib-cf-pill is-online" id="app-hero-online">💻 Δωρεάν Online</span>` +
          `<span class="hero-meta-tag lib-cf-pill is-age" id="app-hero-age" hidden></span>` +
        `</div>` +
        `<h2 id="app-hero-title">Φόρτωση ψηφιακών παραμυθιών...</h2>` +
        `<div class="hero-actions">` +
          `<button type="button" id="app-hero-btn">📖 Άνοιγμα<span class="lib-xs-hide"> Βιβλίου</span></button>` +
          `<button type="button" id="app-hero-shuffle">🔄 Άλλη<span class="lib-xs-hide"> Πρόταση</span></button>` +
          `<button type="button" class="lib-cf-fav" id="app-hero-fav" aria-label="Αγαπημένο" aria-pressed="false" title="Προσθήκη στα Αγαπημένα" hidden>🤍</button>` +
        `</div>` +
      `</div>`;
  }

  let currentHeroBook = null;
  let wideCoverMap = {};
  try { wideCoverMap = JSON.parse(localStorage.getItem('lib-wide-v1') || '{}') || {}; } catch (e) { wideCoverMap = {}; }
  let wideSaveTimer = 0;
  const rememberWideCover = (bUrl, isWide) => {
    if (!bUrl) return;
    const v = isWide ? 1 : 0;
    if (wideCoverMap[bUrl] === v) return;
    wideCoverMap[bUrl] = v;
    clearTimeout(wideSaveTimer);
    wideSaveTimer = setTimeout(() => {
      safeSetStorage('lib-wide-v1', JSON.stringify(wideCoverMap));
    }, 1400);
  };

  const MAX_CF_POOL = 14;
  const CF_CAT_SHORT = {
    animals: 'Ζώα',
    fairytales: 'Παραμύθια',
    emotions: 'Συναισθήματα',
    nature: 'Φύση',
    school: 'Σχολείο & Οικογένεια',
    hist: 'Μυθολογία & Ιστορία'
  };
  const CF_FB_ICONS = {
    animals: '🐾',
    fairytales: '👑',
    emotions: '💛',
    nature: '🌿',
    school: '🏫',
    hist: '🏛️'
  };
  const HERO_GENERIC_WORDS = new Set([
    'μικροσ','μικρη','μικρο','μικροι','μικρεσ','μικρα','μεγαλοσ','μεγαλη','μεγαλο',
    'μαγικοσ','μαγικη','μαγικο','ιστορια','ιστοριεσ','παραμυθι','παραμυθια',
    'χριστουγεννα','χριστουγεννιατικο','χριστουγεννιατικη','πασχα','καλοκαιρι'
  ]);
  const cfState = {
    scopeKey: '',
    sig: '',
    items: [],
    els: [],
    idx: 0,
    theme: { cat: 'all', ico: '💻', lbl: 'Ψηφιακά Παραμύθια', total: 0, clrGradeOnAll: false }
  };

const getCfPreloadRadius = () => (isMobOrTab() || window.matchMedia?.('(max-width: 1480px)').matches) ? 3 : 4;
  const calcCfRelOffset = (itemIdx, centerIdx, len) => {
    if (len <= 1) return 0;
    let diff = (itemIdx - centerIdx) % len;
    if (diff < 0) diff += len;
    const half = Math.floor(len / 2);
    return diff <= half ? diff : (diff - len);
  };

  const getHeroDivKey = (b) => {
    const lead = String(b.title || '').split(/\s*[:·—–]\s+|\s+-\s+/)[0];
    const clean = cleanStem(lead)
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^(?:ο|η|το|οι|τα|ενασ|μια|ενα)\s+/u, '')
      .trim();
    const ws = clean.split(' ').filter(Boolean);
    if (ws.length && ws[0].length >= 5 && !HERO_GENERIC_WORDS.has(ws[0])) return ws[0];
    return ws.slice(0, 2).join(' ') || b.book_url;
  };

  const makeHeroFallbackCover = (b) => {
    const d = document.createElement('div');
    d.className = 'lib-cf-fb';
    const sp = document.createElement('span');
    const c0 = b._cats?.[0] || 'fairytales';
    sp.textContent = CF_FB_ICONS[c0] || '📖';
    const tx = document.createElement('div');
    tx.textContent = String(b.title || '').slice(0, 46);
    d.append(sp, tx);
    return d;
  };

  const autoFitCfCover = (im, b) => {
    const check = () => {
      const w = im.naturalWidth || 0;
      const h = im.naturalHeight || 0;
      if (!w || !h) return;
      const needContain = (w / h) > 0.78 || (w / h) < 0.54;
      b._wide = needContain;
      b._wideKnown = true;
      rememberWideCover(b.book_url, needContain);
      if (im.classList.contains('is-contain-cov') !== needContain) {
        requestAnimationFrame(() => {
          im.classList.toggle('is-contain-cov', needContain);
          im.parentElement?.classList.toggle('has-contain-cov', needContain);
        });
      }
    };
    if (im.complete && im.naturalWidth > 0) check();
    else im.addEventListener('load', check, { once: true });
  };

  const hydrateCfItemMedia = (btn, b, isCenter = false) => {
    if (!btn || !b || btn.dataset.mediaReady === '1') return;
    btn.dataset.mediaReady = '1';
    btn.textContent = '';
    if (b._wideKnown === undefined && wideCoverMap[b.book_url] !== undefined) {
      b._wide = wideCoverMap[b.book_url] === 1;
      b._wideKnown = true;
    }
    btn.classList.toggle('has-contain-cov', Boolean(b._wide));
    const rawCov = String(b.image_url || '').trim().replace(/^http:\/\//i, 'https://');
    if (rawCov) {
      const fastCov = optCoverUrl(rawCov, false);
      const im = document.createElement('img');
      im.decoding = 'async';
      im.alt = b.title;
      if (isCenter) im.fetchPriority = 'high';
      if (b._wide) im.classList.add('is-contain-cov');
      if (!b._wideKnown) autoFitCfCover(im, b);
      im.onerror = function() {
        if (rawCov && this.src !== rawCov && fastCov !== rawCov) {
          this.src = rawCov;
          return;
        }
        this.onerror = null;
        btn.classList.remove('has-contain-cov');
        im.replaceWith(makeHeroFallbackCover(b));
      };
      im.src = fastCov;
      btn.appendChild(im);
    } else {
      btn.appendChild(makeHeroFallbackCover(b));
    }
  };

  const syncHeroFavBtn = () => {
    const favBtn = document.getElementById('app-hero-fav');
    if (!favBtn) return;
    if (!currentHeroBook) { favBtn.hidden = true; return; }
    favBtn.hidden = false;
    const on = favorites.includes(currentHeroBook.book_url);
    favBtn.textContent = on ? '❤️' : '🤍';
    favBtn.classList.toggle('is-fav', on);
    favBtn.setAttribute('aria-pressed', String(on));
    favBtn.title = on ? 'Αφαίρεση από τα Αγαπημένα' : 'Προσθήκη στα Αγαπημένα';
  };
  syncHeroFavUI = syncHeroFavBtn;

  const syncCoverflowActiveUI = () => {
    const th = cfState.theme;
    const kickerEl = document.getElementById('app-hero-kicker');
    if (kickerEl) {
      kickerEl.textContent = th.total > 0 ? `${th.ico} ${th.lbl} · ${th.total}` : `${th.ico} ${th.lbl}`;
    }
    const allBtn = document.getElementById('app-hero-all');
    if (allBtn) {
      if (th.cat && th.cat !== 'all' && th.total > 0) {
        const isCatOn = activeCategory === th.cat;
        allBtn.hidden = false;
        allBtn.classList.toggle('is-active', isCatOn);
        allBtn.setAttribute('aria-pressed', String(isCatOn));
        allBtn.textContent = isCatOn ? '✓ Όλα' : 'Όλα →';
      } else {
        allBtn.hidden = true;
      }
    }

    const len = cfState.items.length;
    const pick = len > 0 ? cfState.items[cfState.idx] : null;
    currentHeroBook = pick || null;
    if (!pick) return;

    const onlineEl = document.getElementById('app-hero-online');
    if (onlineEl) {
      if (pick._seasonal && activeSeason) {
        onlineEl.className = `hero-meta-tag lib-cf-pill is-online is-${activeSeason.type}`;
        onlineEl.innerHTML = `${activeSeason.icon} ${escHtml(activeSeason.label)}<span class="lib-xs-hide"> · Online</span>`;
      } else {
        onlineEl.className = 'hero-meta-tag lib-cf-pill is-online';
        onlineEl.textContent = '💻 Δωρεάν Online';
      }
    }

    const ageEl = document.getElementById('app-hero-age');
    if (ageEl) {
      const FEAT_AGES = { ab: "🎒 Α'–Β'", gd: "📘 Γ'–Δ'", est: "🧭 Ε'–ΣΤ'" };
      const gLen = pick._grades?.length || 0;
      const gTxt = (gLen > 0 && gLen < 3)
        ? pick._grades.map(g => FEAT_AGES[g]).filter(Boolean).join(' · ')
        : `🎓 Όλες<span class="lib-xs-hide"> οι Τάξεις</span>`;
      const primaryCat = pick._cats?.[0] || '';
      const catLbl = CF_CAT_SHORT[primaryCat] || '';
      ageEl.innerHTML = `${gTxt}${catLbl ? `<span class="lib-cf-cat-sub"> · ${escHtml(catLbl)}</span>` : ''}`;
      ageEl.hidden = false;
    }

  const titleEl = document.getElementById('app-hero-title');
    if (titleEl) {
     const isCompact = isPhoneView();
    titleEl.textContent = (!isCompact && pick.author) ? `${pick.title} — ${pick.author}` : pick.title;
    }

    const shufBtn = document.getElementById('app-hero-shuffle');
    if (shufBtn) shufBtn.hidden = len <= 1;
    syncHeroFavBtn();
  };

  const applyCoverflowPositions = (instant = false, stepDelta = 0) => {
    const track = document.getElementById('lib-cf-track');
    if (!track) return;
    const len = cfState.items.length;
    const radius = getCfPreloadRadius();
    if (instant) track.classList.add('is-instant');
    const snapped = [];
    for (let i = 0; i < len; i++) {
      const btn = cfState.els[i];
      if (!btn) continue;
      const rel = calcCfRelOffset(i, cfState.idx, len);
      const pos = Math.abs(rel) <= 3 ? String(rel) : 'off';
      const prevRaw = btn.dataset.pos;
      if (prevRaw !== pos) {
        if (!instant && stepDelta !== 0 && prevRaw !== 'off' && pos !== 'off') {
          const prevRel = parseInt(prevRaw, 10);
          if (!Number.isNaN(prevRel) && (rel - prevRel) !== -stepDelta) {
            btn.style.transition = 'none';
            snapped.push(btn);
          }
        }
        btn.dataset.pos = pos;
      }
      btn.tabIndex = rel === 0 ? 0 : -1;
      if (rel === 0) btn.setAttribute('aria-current', 'true');
      else btn.removeAttribute('aria-current');
      if (Math.abs(rel) <= radius) {
        hydrateCfItemMedia(btn, cfState.items[i], rel === 0);
      }
    }
    if (snapped.length) {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        for (let i = 0; i < snapped.length; i++) snapped[i].style.transition = '';
      }));
    }
    if (instant) {
      requestAnimationFrame(() => requestAnimationFrame(() => track.classList.remove('is-instant')));
    }
  };

  const setCoverflowIndex = (nextIdx, animate = true) => {
    const len = cfState.items.length;
    if (!len) return;
    const normIdx = ((nextIdx % len) + len) % len;
    if (normIdx === cfState.idx) return;
    const stepDelta = calcCfRelOffset(normIdx, cfState.idx, len);
    cfState.idx = normIdx;
    applyCoverflowPositions(!animate, stepDelta);
    syncCoverflowActiveUI();
  };

  const stepHeroCoverflow = (delta) => {
    if (cfState.items.length <= 1) return;
    setCoverflowIndex(cfState.idx + delta, true);
  };

  const refreshHeroCoverflowPreload = () => {
    const len = cfState.items.length;
    if (!len) return;
    const radius = getCfPreloadRadius();
    for (let i = 0; i < len; i++) {
      const rel = calcCfRelOffset(i, cfState.idx, len);
      if (Math.abs(rel) <= radius) hydrateCfItemMedia(cfState.els[i], cfState.items[i], rel === 0);
    }
 const pick = cfState.items[cfState.idx];
    const titleEl = document.getElementById('app-hero-title');
    if (pick && titleEl) {
      const isCompact = isPhoneView();
    titleEl.textContent = (!isCompact && pick.author) ? `${pick.title} — ${pick.author}` : pick.title;
    }
  };

  const renderHeroCoverflow = () => {
    const stage = document.getElementById('lib-cf-stage');
    const track = document.getElementById('lib-cf-track');
    if (!stage || !track || !allBooks.length) return false;

    const gradeKey = activeGrade !== 'all' ? activeGrade : '';
    const nowD = new Date();
    const daySeed = Math.floor((Date.now() - nowD.getTimezoneOffset() * 60000) / 86400000);
    const scopeKey = `${allBooks.length}|${gradeKey}|${daySeed}`;
    if (cfState.scopeKey === scopeKey && cfState.els.length > 0) {
      syncCoverflowActiveUI();
      return false;
    }

    let chosen = null;
    if (activeSeason) {
      const SEA_SHOW_LBL = { xmas: 'Χριστουγεννιάτικα', easter: 'Πασχαλινά', summer: 'Καλοκαιρινά' };
      const sPool = allBooks.filter(b => b._sea && b._sea[activeSeason.type]);
      if (sPool.length >= 3) {
        chosen = {
          cat: activeSeason.type,
          ico: activeSeason.icon,
          lbl: SEA_SHOW_LBL[activeSeason.type] || activeSeason.label,
          pool: sPool
        };
      }
    }
    if (!chosen) {
      const m = nowD.getMonth(), dt = nowD.getDate();
      const EB_ROT = [
        { cat: 'fairytales', ico: '👑', lbl: 'Παραμύθια' },
        { cat: 'animals', ico: '🐾', lbl: 'Ζώα' },
        { cat: 'emotions', ico: '💛', lbl: 'Συναισθήματα' },
        { cat: 'nature', ico: '🌿', lbl: 'Φύση' },
        { cat: 'school', ico: '🏫', lbl: 'Σχολείο & Οικογένεια' },
        { cat: 'hist', ico: '🏛️', lbl: 'Μυθολογία & Ιστορία' }
      ];
      const pref = (m === 8 || (m === 9 && dt <= 25)) ? EB_ROT[4] : EB_ROT[daySeed % EB_ROT.length];
      const cPool = allBooks.filter(b => b._cats && b._cats.includes(pref.cat));
      chosen = cPool.length >= 3
        ? { ...pref, pool: cPool }
        : { cat: 'all', ico: '💻', lbl: 'Ψηφιακά Παραμύθια', pool: allBooks };
    }

    const gradeHits = gradeKey ? chosen.pool.filter(b => b._grades && b._grades.includes(gradeKey)) : [];
    const useGradeScope = Boolean(gradeKey && gradeHits.length >= 2);
    const pool = useGradeScope ? gradeHits : chosen.pool;
    const clrGradeOnAll = Boolean(gradeKey && !useGradeScope);

    const hashScore = (str) => {
      let h = (daySeed ^ 2166136261) >>> 0;
      for (let c = 0; c < str.length; c++) h = Math.imul(h ^ str.charCodeAt(c), 16777619) >>> 0;
      return (h ^ (h >>> 15)) >>> 0;
    };

    const readSet = new Set(readBooks);
    const ranked = [...pool].sort((a, b) => {
      const ta = (a.image_url ? 4 : 0) + (!readSet.has(a.book_url) ? 2 : 0);
      const tb = (b.image_url ? 4 : 0) + (!readSet.has(b.book_url) ? 2 : 0);
      if (tb !== ta) return tb - ta;
      return hashScore(b.book_url) - hashScore(a.book_url);
    });

    const picks = [];
    const pickedUrls = new Set();
    const usedDiv = new Set();
    for (let i = 0; i < ranked.length && picks.length < MAX_CF_POOL; i++) {
      const b = ranked[i];
      const dk = getHeroDivKey(b);
      if (usedDiv.has(dk)) continue;
      usedDiv.add(dk);
      pickedUrls.add(b.book_url);
      picks.push(b);
    }
    for (let i = 0; i < ranked.length && picks.length < MAX_CF_POOL; i++) {
      const b = ranked[i];
      if (pickedUrls.has(b.book_url)) continue;
      pickedUrls.add(b.book_url);
      picks.push(b);
    }

    const mLen = picks.length;
    const ring = new Array(mLen);
    if (mLen > 0) ring[0] = picks[0];
    let rPtr = 1, lPtr = mLen - 1;
    for (let i = 1; i < mLen; i++) {
      if (i % 2 === 1) ring[rPtr++] = picks[i];
      else ring[lPtr--] = picks[i];
    }

    cfState.scopeKey = scopeKey;
    cfState.theme = { cat: chosen.cat, ico: chosen.ico, lbl: chosen.lbl, total: pool.length, clrGradeOnAll };
    const structSig = `${chosen.cat}|${pool.length}|${useGradeScope ? gradeKey : ''}|${clrGradeOnAll ? 1 : 0}|` +
      ring.map(b => b.book_url).join('|');

    if (cfState.sig === structSig && cfState.els.length === mLen) {
      cfState.items = ring;
      syncCoverflowActiveUI();
      return false;
    }

    cfState.sig = structSig;
    cfState.items = ring;
    cfState.idx = 0;
    stage.classList.toggle('is-single', mLen <= 1);

    track.textContent = '';
    const frag = document.createDocumentFragment();
    const els = new Array(mLen);
    const radius = getCfPreloadRadius();
    for (let i = 0; i < mLen; i++) {
      const b = ring[i];
      const rel = calcCfRelOffset(i, 0, mLen);
      const pos = Math.abs(rel) <= 3 ? String(rel) : 'off';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lib-cf-item';
      btn.dataset.cfIdx = String(i);
      btn.dataset.pos = pos;
      btn.tabIndex = rel === 0 ? 0 : -1;
      btn.title = b.title;
      btn.setAttribute('aria-label', b.title);
      if (rel === 0) btn.setAttribute('aria-current', 'true');
      if (Math.abs(rel) <= radius) hydrateCfItemMedia(btn, b, rel === 0);
      els[i] = btn;
      frag.appendChild(btn);
    }
    cfState.els = els;
    track.appendChild(frag);
    syncCoverflowActiveUI();
    return true;
  };
  syncHeroShowcase = renderHeroCoverflow;

  let cfSuppressClickUntil = 0;
  let cfStartX = 0, cfStartY = 0, cfAnchorX = 0, cfLastX = 0;
  let cfTracking = false, cfDir = 0, cfStepped = false;

  hero.addEventListener('touchstart', (ev) => {
    if (ev.touches.length !== 1 || cfState.items.length <= 1) { cfTracking = false; return; }
    if (!ev.target.closest('#lib-cf-stage') || ev.target.closest('.lib-cf-arr')) { cfTracking = false; return; }
    cfStartX = cfAnchorX = cfLastX = ev.touches[0].clientX;
    cfStartY = ev.touches[0].clientY;
    cfTracking = true;
    cfDir = 0;
    cfStepped = false;
  }, { passive: true });

  hero.addEventListener('touchmove', (ev) => {
    if (!cfTracking || ev.touches.length !== 1) return;
    const x = ev.touches[0].clientX;
    const y = ev.touches[0].clientY;
    cfLastX = x;
    if (cfDir === 0) {
      const dx0 = x - cfStartX;
      const dy0 = y - cfStartY;
      if (Math.abs(dy0) > 10 && Math.abs(dy0) >= Math.abs(dx0)) {
        cfDir = -1;
        cfTracking = false;
        return;
      }
      if (Math.abs(dx0) > 12 && Math.abs(dx0) > Math.abs(dy0) * 1.2) {
        cfDir = 1;
      } else {
        return;
      }
    }
    if (cfDir !== 1) return;
    const stepPx = 50;
    const deltaX = x - cfAnchorX;
    if (deltaX <= -stepPx) {
      cfAnchorX -= stepPx;
      cfStepped = true;
      if (navigator.vibrate) navigator.vibrate(6);
      stepHeroCoverflow(1);
    } else if (deltaX >= stepPx) {
      cfAnchorX += stepPx;
      cfStepped = true;
      if (navigator.vibrate) navigator.vibrate(6);
      stepHeroCoverflow(-1);
    }
  }, { passive: true });

  const endHeroCfTouch = (ev) => {
    if (!cfTracking) return;
    if (ev.type === 'touchend' && cfDir === 1) {
      if (!cfStepped) {
        const totalDx = cfLastX - cfStartX;
        if (Math.abs(totalDx) >= 24) {
          cfStepped = true;
          if (navigator.vibrate) navigator.vibrate(6);
          stepHeroCoverflow(totalDx < 0 ? 1 : -1);
        }
      }
      if (cfStepped) cfSuppressClickUntil = performance.now() + 340;
    }
    cfTracking = false;
    cfDir = 0;
  };
  hero.addEventListener('touchend', endHeroCfTouch, { passive: true });
  hero.addEventListener('touchcancel', endHeroCfTouch, { passive: true });

  hero.addEventListener('keydown', (ev) => {
    if ((ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') && ev.target.closest('#lib-cf-stage')) {
      ev.preventDefault();
      stepHeroCoverflow(ev.key === 'ArrowLeft' ? -1 : 1);
      cfState.els[cfState.idx]?.focus({ preventScroll: true });
    }
  });

  hero.addEventListener('click', (ev) => {
    const arrBtn = ev.target.closest('#lib-cf-prev, #lib-cf-next');
    if (arrBtn) {
      if (navigator.vibrate) navigator.vibrate(6);
      stepHeroCoverflow(arrBtn.id === 'lib-cf-prev' ? -1 : 1);
      return;
    }
    const cfItem = ev.target.closest('.lib-cf-item[data-cf-idx]');
    if (cfItem) {
      if (performance.now() < cfSuppressClickUntil) return;
      const cIdx = parseInt(cfItem.dataset.cfIdx, 10);
      if (Number.isNaN(cIdx)) return;
      if (cIdx === cfState.idx) {
        if (currentHeroBook) openModal(currentHeroBook);
      } else {
        if (navigator.vibrate) navigator.vibrate(6);
        setCoverflowIndex(cIdx, true);
      }
      return;
    }
    if (ev.target.closest('#app-hero-btn')) {
      if (currentHeroBook) openModal(currentHeroBook);
      return;
    }
    if (ev.target.closest('#app-hero-shuffle')) {
      if (navigator.vibrate) navigator.vibrate(6);
      stepHeroCoverflow(1);
      return;
    }
    if (ev.target.closest('#app-hero-all')) {
      const targetCat = cfState.theme.cat;
      if (!targetCat || targetCat === 'all') return;
      if (activeCategory === targetCat) {
        activeCategory = 'all';
      } else {
        activeCategory = targetCat;
        if (cfState.theme.clrGradeOnAll) {
          activeGrade = 'all';
          gradeBar?.querySelectorAll('.lib-grade-btn[data-grade]').forEach(b => {
            b.classList.toggle('active', b.dataset.grade === 'all');
          });
        }
        if (showFavsOnly) { showFavsOnly = false; favFilterBtn?.classList.remove('active'); }
        if (showReadOnly) { showReadOnly = false; readFilterBtn?.classList.remove('active-read'); }
        if (showUnreadOnly) setUnreadFilter(false, true);
      }
      categoryBar?.querySelectorAll('.lib-cat-btn[data-cat]').forEach(b => {
        b.classList.toggle('active', b.dataset.cat === activeCategory);
      });
      const matchPill = categoryBar?.querySelector(`.lib-cat-btn[data-cat="${activeCategory}"]`);
      if (matchPill && categoryBar && categoryBar.scrollWidth > categoryBar.clientWidth) {
        const left = Math.max(0, Math.round(matchPill.offsetLeft - (categoryBar.clientWidth - matchPill.offsetWidth) * 0.5));
        categoryBar.scrollTo({ left, behavior: 'smooth' });
      }
      applyFilters();
      syncRailActiveState();
      return;
    }
    if (ev.target.closest('#app-hero-fav')) {
      if (!currentHeroBook) return;
      const bUrl = currentHeroBook.book_url;
      const wasFav = favorites.includes(bUrl);
      if (wasFav) {
        favorites = favorites.filter(u => u !== bUrl);
        showToast('Αφαιρέθηκε από τα αγαπημένα 🤍');
      } else {
        favorites.push(bUrl);
        showToast('Προστέθηκε στα αγαπημένα ❤️');
      }
      safeSetStorage('lib-favorites', JSON.stringify(favorites));
      syncHeroFavBtn();
      updateUnreadCount();
      renderHistory();
      if (showFavsOnly) {
        applyFilters();
      } else {
        const isNowF = !wasFav;
        document.querySelectorAll('#lib-grid .lib-book-card, #lib-suggestions-grid .lib-book-card').forEach(c => {
          if (c.dataset.url === bUrl) {
            const fb = c.querySelector('.lib-fav-icon');
            if (fb) fb.innerHTML = isNowF ? '❤️' : '🤍';
          }
        });
      }
    }
  });

  // 4. Ακριβής συγχρονισμός μετρητή διαβασμένων (και μεταξύ καρτελών)
  function updateMagicReadCount() {
    try {
      const readArr = JSON.parse(localStorage.getItem('lib-read'));
      const numEl = document.getElementById('magic-read-num');
      if (numEl) numEl.textContent = Array.isArray(readArr) ? readArr.length : 0;
    } catch(e) {}
  }
 updateMagicReadCount();
  libContainer.addEventListener('click', (e) => {
    if (e.target.closest('.lib-read-icon')) requestAnimationFrame(() => setTimeout(updateMagicReadCount, 50));
  }, true);
function syncVisibleGridCards() {
    const readSet = new Set(readBooks);
    const favSet = new Set(favorites);
    gridEl.querySelectorAll('.lib-book-card').forEach(card => {
      const url = card.dataset.url;
      const isR = readSet.has(url);
      const isF = favSet.has(url);
      card.classList.toggle('is-read-card', isR);
      const rBtn = card.querySelector('.lib-read-icon');
      if (rBtn) {
        rBtn.classList.toggle('is-read', isR);
        rBtn.innerHTML = isR ? '✅' : '✔️';
      }
      const fBtn = card.querySelector('.lib-fav-icon');
      if (fBtn) fBtn.innerHTML = isF ? '❤️' : '🤍';
    });
  }

window.addEventListener('storage', (e) => {
    if (e.key === 'lib-read') {
      readBooks = safeJSON('lib-read');
      updateMagicReadCount();
      updateUnreadCount();
      renderHistory();
      if (showReadOnly || showUnreadOnly) applyFilters();
      else syncVisibleGridCards();
  } else if (e.key === 'lib-favorites') {
      favorites = safeJSON('lib-favorites');
      updateUnreadCount();
      renderHistory();
      syncHeroFavBtn();
      if (showFavsOnly) applyFilters();
      else syncVisibleGridCards();
    } else if (e.key === 'lib-history') {
      historyUrls = safeJSON('lib-history');
      renderHistory();
    }
  });

// 5. Αμφίδρομος συγχρονισμός Πλαϊνού Μενού (App Rail) <-> Κουμπιών Βιβλιοθήκης
  if (rail) {
    if (!rail.querySelector('[data-rail="unread"]')) {
      rail.querySelector('[data-rail="all"]')?.insertAdjacentHTML('afterend', '<button type="button" class="rail-btn" data-rail="unread">📘 Αδιάβαστα</button>');
    }
    if (!rail.querySelector('[data-rail="heroes"]')) {
      rail.querySelector('[data-rail="lucky"]')?.insertAdjacentHTML('beforebegin', '<button type="button" class="rail-btn" data-rail="heroes">🦸 Ήρωες</button>');
    }
    let spacerEl = rail.querySelector('.rail-spacer');
    if (!spacerEl) {
      spacerEl = document.createElement('div');
      spacerEl.className = 'rail-spacer';
      rail.appendChild(spacerEl);
    }
    if (!document.getElementById('lib-rail-recent')) {
      spacerEl.insertAdjacentHTML('beforebegin', `
        <div class="lib-rail-card lib-rail-recent" id="lib-rail-recent" aria-label="Πρόσφατα παραμύθια" hidden>
          <div class="lib-rr-head">
            <span class="lib-rr-lbl">🕒 Είδες πρόσφατα <span class="lib-rr-cnt" id="lib-rr-cnt">0</span></span>
            <button type="button" class="lib-rr-clr" id="lib-rr-clr" title="Καθαρισμός ιστορικού" aria-label="Καθαρισμός ιστορικού">✕</button>
          </div>
          <div class="lib-rr-grid" id="lib-rr-grid"></div>
        </div>
      `);
    }
    if (!document.getElementById('lib-rail-bridge')) {
      rail.insertAdjacentHTML('beforeend', `
        <div class="lib-rail-card lib-rail-bridge" id="lib-rail-bridge" aria-label="Η Βιβλιοθήκη στο Σχολείο">
          <span class="lib-rb-lbl">🏫 Η Βιβλιοθήκη στο Σχολείο</span>
          <div class="lib-rb-list">
            <a href="https://vivliogonia-perist.blogspot.com/" class="lib-rb-link" title="Δείτε ζωντανά ποια έντυπα βιβλία βρίσκονται στο ράφι του σχολείου">
              <span class="lib-rb-ico" aria-hidden="true">📚</span>
              <span class="lib-rb-txt"><strong>Ράφι Σχολείου</strong><small>Δανειστική Βιβλιοθήκη</small></span>
              <span class="lib-rb-arr" aria-hidden="true">→</span>
            </a>
          <a href="https://dimperist.blogspot.com/p/body-margin-0-background-color-000.html" class="lib-rb-link" data-open-vtour="1" aria-haspopup="dialog" title="Εικονική περιήγηση 3D στην αίθουσα της βιβλιοθήκης μας">
              <span class="lib-rb-ico" aria-hidden="true">🥽</span>
              <span class="lib-rb-txt"><strong>3D Αίθουσα</strong><small>Εικονική Περιήγηση</small></span>
              <span class="lib-rb-arr" aria-hidden="true">▶</span>
            </a>
          </div>
        </div>
      `);
    }
  }

  let lastRailRecSig = '';
  syncRailRecent = () => {
    const box = document.getElementById('lib-rail-recent');
    const grid = document.getElementById('lib-rr-grid');
    const cntEl = document.getElementById('lib-rr-cnt');
    if (!box || !grid) return;
    if (!allBooks.length) return;
    const recBooks = historyUrls.map(url => allBooks.find(b => b.book_url === url)).filter(Boolean);
    if (!recBooks.length) {
      box.hidden = true;
      grid.textContent = '';
      lastRailRecSig = '';
      return;
    }
  box.hidden = false;
    if (cntEl) cntEl.textContent = String(recBooks.length);
    if (isMobOrTab()) return;

    const top4 = recBooks.slice(0, 4);
    const readSet = new Set(readBooks);
    const sig = top4.map(b => `${b.book_url}:${readSet.has(b.book_url) ? 1 : 0}`).join('|');
    if (sig === lastRailRecSig) return;
    lastRailRecSig = sig;
    grid.textContent = '';

    top4.forEach(b => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lib-rr-item';
      btn.dataset.rrUrl = b.book_url;
      btn.title = b.title;
      const im = document.createElement('img');
      im.loading = 'lazy';
      im.decoding = 'async';
      im.alt = b.title;
      const rawCov = b.image_url || '';
      const fastCov = rawCov ? optCoverUrl(rawCov, false) : errorImg;
      im.onerror = function() {
        if (rawCov && this.src !== rawCov && fastCov !== rawCov) { this.src = rawCov; return; }
        this.onerror = null;
        this.src = errorImg;
      };
      im.src = fastCov;
      btn.appendChild(im);
      if (readSet.has(b.book_url)) {
        const dot = document.createElement('span');
        dot.className = 'lib-rr-dot';
        btn.appendChild(dot);
      }
      grid.appendChild(btn);
    });
  };
  syncRailRecent();

  const favFilterBtn = document.getElementById('lib-fav-filter-btn');
  const readFilterBtn = document.getElementById('lib-read-filter-btn');

  function syncRailActiveState() {
    if (!rail) return;
    const isFav = favFilterBtn && favFilterBtn.classList.contains('active');
    const isRead = readFilterBtn && readFilterBtn.classList.contains('active-read');

    rail.querySelectorAll('.rail-btn').forEach(b => b.classList.remove('active'));
    if (activeHero) rail.querySelector('[data-rail="heroes"]')?.classList.add('active');
   if (showUnreadOnly && !isFav) {
      rail.querySelector('[data-rail="unread"]')?.classList.add('active');
    } else if (isFav && !isRead && !showUnreadOnly) {
      rail.querySelector('[data-rail="fav"]')?.classList.add('active');
    } else if (isRead && !isFav) {
      rail.querySelector('[data-rail="read"]')?.classList.add('active');
    } else if (!isFav && !isRead && !showUnreadOnly && !activeHero && !activeLetter && activeCategory === 'all' && activeGrade === 'all') {
      rail.querySelector('[data-rail="all"]')?.classList.add('active');
    } else if (isFav && showUnreadOnly) {
      rail.querySelector('[data-rail="fav"]')?.classList.add('active');
      rail.querySelector('[data-rail="unread"]')?.classList.add('active');
  } else if (isFav && isRead) {
      rail.querySelector('[data-rail="fav"]')?.classList.add('active');
      rail.querySelector('[data-rail="read"]')?.classList.add('active');
    }
  }
 onFilterStateSync = () => {
    syncRailActiveState();
    renderHeroCoverflow();
  };
  syncRailActiveState();

  favFilterBtn?.addEventListener('click', () => setTimeout(onFilterStateSync, 20));
  readFilterBtn?.addEventListener('click', () => setTimeout(onFilterStateSync, 20));
  document.getElementById('lib-categories')?.addEventListener('click', (e) => {
    if (!e.target.closest('.lib-cat-btn[data-cat]')) return;
    setTimeout(onFilterStateSync, 20);
  });
  document.getElementById('lib-grades')?.addEventListener('click', (e) => {
    if (!e.target.closest('.lib-grade-btn[data-grade]')) return;
    setTimeout(onFilterStateSync, 20);
  });

if (rail) {
    rail.addEventListener('click', (e) => {
      if (e.target.closest('#lib-rr-clr')) {
        askClearHistory();
        return;
      }
      const rrItem = e.target.closest('[data-rr-url]');
      if (rrItem) {
        const b = allBooks.find(x => x.book_url === rrItem.dataset.rrUrl);
        if (b) openModal(b);
        return;
      }

      const btn = e.target.closest('.rail-btn');
      if (!btn) return;
      const action = btn.dataset.rail;

      if (action === 'all') {
        let needsUpdate = false;
        if (showUnreadOnly) { setUnreadFilter(false, true); needsUpdate = true; }
        if (activeHero) { setHeroFilter('', '', true); needsUpdate = true; }
        if (activeLetter) { activeLetter = ''; needsUpdate = true; }
        if (showFavsOnly) {
          showFavsOnly = false;
          favFilterBtn?.classList.remove('active');
          needsUpdate = true;
        }
        if (showReadOnly) {
          showReadOnly = false;
          readFilterBtn?.classList.remove('active-read');
          needsUpdate = true;
        }
        if (activeCategory !== 'all') {
          activeCategory = 'all';
          categoryBar?.querySelectorAll('.lib-cat-btn[data-cat]').forEach(b => {
            b.classList.toggle('active', b.dataset.cat === 'all');
          });
          needsUpdate = true;
        }
        if (activeGrade !== 'all') {
          activeGrade = 'all';
          gradeBar?.querySelectorAll('.lib-grade-btn[data-grade]').forEach(b => {
            b.classList.toggle('active', b.dataset.grade === 'all');
          });
          needsUpdate = true;
        }
        if (searchInputEl && searchInputEl.value.trim() !== '') {
          searchInputEl.value = '';
          needsUpdate = true;
        }
      if (needsUpdate) {
          applyFilters();
        }
    } else if (action === 'unread') {
        if (showFavsOnly) {
          showFavsOnly = false;
          favFilterBtn?.classList.remove('active');
        }
        setUnreadFilter(!showUnreadOnly);
      } else if (action === 'heroes') {
        openHeroesModal();
      } else if (action === 'fav') {
        if (showReadOnly) {
          showReadOnly = false;
          readFilterBtn?.classList.remove('active-read');
        }
        if (showUnreadOnly) setUnreadFilter(false, true);
        favFilterBtn?.click();
      } else if (action === 'read') {
        if (showFavsOnly) {
          showFavsOnly = false;
          favFilterBtn?.classList.remove('active');
        }
        if (showUnreadOnly) setUnreadFilter(false, true);
        readFilterBtn?.click();
      } else if (action === 'lucky') {
        document.getElementById('lib-lucky-btn')?.click();
      } else if (action === 'theme') {
        document.getElementById('lib-theme-btn')?.click();
      } else if (action === 'classic') {
        toggleBtn.click();
        return;
      }

      setTimeout(syncRailActiveState, 30);
    });
  }

function refreshLayoutAndScroll() {
    if (document.body.classList.contains('lib-reader-open')) return;
    if (rail && bar && document.body.classList.contains('lib-sanctuary-mode')) {
      rail.style.top = bar.offsetHeight + 'px';
    }
    if (syncRailRecent) syncRailRecent();
    refreshHeroCoverflowPreload();
    setTimeout(() => window.dispatchEvent(new Event('scroll')), 60);
  }
 let resizeRaf;
  window.addEventListener('resize', () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(refreshLayoutAndScroll);
  }, { passive: true });

  // 6. Εφαρμογή επιλεγμένης Ιδέας (wood / app / magic / space / nature)
  const validIdeas = ['wood', 'app', 'magic', 'space', 'nature'];
function setIdea(ideaName) {
    const safeIdea = validIdeas.includes(ideaName) ? ideaName : 'wood';
    document.body.setAttribute('data-lib-idea', safeIdea);
    ideaBtns.forEach(b => b.classList.toggle('active', b.dataset.idea === safeIdea));
    if (!currentHeroBook) renderHeroCoverflow();
    try { localStorage.setItem('lib-selected-idea', safeIdea); } catch(e) {}
    refreshLayoutAndScroll();
  }

  ideaBtns.forEach(btn => {
    btn.addEventListener('click', () => setIdea(btn.dataset.idea));
  });

  // 7. Εναλλαγή Λειτουργίας Ανάγνωσης <-> Κλασικής Προβολής Blogger
  function setSanctuaryMode(isSanctuary) {
    if (isSanctuary) {
      document.body.classList.add('lib-sanctuary-mode');
      toggleBtn.innerHTML = '🖼️ Κλασική Προβολή';
      if (bar.parentElement !== document.body) document.body.prepend(bar);
    } else {
      document.body.classList.remove('lib-sanctuary-mode');
      toggleBtn.innerHTML = '📖 Λειτουργία Ανάγνωσης';
      if (libContainer.parentElement) {
        libContainer.parentElement.insertBefore(bar, libContainer);
      }
    }
    refreshLayoutAndScroll();
  }

  let savedMode = 'sanctuary';
  let savedIdea = 'wood';
  try {
    savedMode = localStorage.getItem('lib-view-mode') || 'sanctuary';
    savedIdea = localStorage.getItem('lib-selected-idea') || 'wood';
  } catch(e) {}

  setIdea(savedIdea);
  setSanctuaryMode(savedMode === 'sanctuary');

 toggleBtn.addEventListener('click', () => {
    const isNowSanctuary = !document.body.classList.contains('lib-sanctuary-mode');
    setSanctuaryMode(isNowSanctuary);
    try { localStorage.setItem('lib-view-mode', isNowSanctuary ? 'sanctuary' : 'classic'); } catch(e) {}
  });
})();
});
