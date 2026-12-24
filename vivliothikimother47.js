document.addEventListener("DOMContentLoaded", () => {
  // === 1. ΒΑΣΙΚΕΣ ΜΕΤΑΒΛΗΤΕΣ ===
  const JSON_URL = "https://cdn.jsdelivr.net/gh/valantish-sys/pieria-map@main/vivliothiki3.json";
  const CACHE_KEY = "lib_data_v4";
  const CACHE_TIME_KEY = "lib_time_v4";
const CACHE_DURATION = 2 * 60 * 60 * 1000; // 2 ώρες προσωρινή μνήμη (Data Caching)
  const BATCH_SIZE = window.innerWidth <= 768 ? 12 : 18;
  const createSlug = (text) => String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}0-9]+/gu, '-').replace(/(^-|-$)+/g, '');

  const optCoverUrl = (rawUrl, isModal = false) => {
    if (!rawUrl || rawUrl.startsWith('data:') || /\.gif(?:[?#]|$)/i.test(rawUrl)) return rawUrl;
    const isMob = window.innerWidth <= 768;
    const w = isModal ? (isMob ? 440 : 520) : (isMob ? 320 : 360);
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
            _words: catNorm.split(/[^\p{L}0-9]+/u).filter(Boolean),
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

if (searchInputEl) {
    searchInputEl.addEventListener('input', () => {
      clearTimeout(debounceTimeout);
      debounceTimeout = setTimeout(() => applyFilters(), 300); 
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

    const query = searchInputEl ? searchInputEl.value.trim() : "";
    const normalizedQuery = cleanStem(query);
    const queryTerms = normalizedQuery ? normalizedQuery.split(/[^\p{L}0-9]+/u).filter(Boolean) : [];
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
      if (normalizedQuery && !(queryTerms.length > 0 && queryTerms.every(term => b._norm.includes(term)))) return false;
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

 window.addEventListener('scroll', () => {
    if (scrollRaf || document.body.classList.contains('lib-reader-open')) return;
    scrollRaf = window.requestAnimationFrame(() => {
      scrollRaf = 0;
      if (document.body.classList.contains('lib-reader-open')) return;
      const currentScrollY = Math.max(0, window.scrollY);
      const deltaY = currentScrollY - lastScrollY;

      if (backToTopBtn) {
        const isMobile = window.innerWidth <= 768;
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

  // Σιωπηλό κλείσιμο του μικρού Modal & απελευθέρωση εικόνας εξωφύλλου
  if (modal && modal.classList.contains('show')) {
    modal.classList.remove('show');
    if (modalImg) modalImg.removeAttribute('src');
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

function openModal(book) {
    if (!modal) return;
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

  window.addEventListener('popstate', () => {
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
 if (heroesModal?.classList.contains('show')) {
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

  // 3. Δυναμικό Hero Banner (Χωρίς κενό src="" που προκαλεί διπλό φόρτωμα & σπασμένο εικονίδιο)
  const transparentPixel = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
  const hero = document.createElement('div');
  hero.id = 'app-hero-banner';
  hero.style.opacity = '0'; // Κρύβεται απαλά μέχρι να φορτώσει το 1ο αληθινό βιβλίο
  hero.style.transition = 'opacity 0.3s ease';
  hero.innerHTML = `
    <img id="app-hero-img" src="${transparentPixel}" alt="Πρόταση Ημέρας" />
    <div>
      <span class="hero-meta-tag">🌟 ΠΡΟΤΑΣΗ ΓΙΑ ΑΝΑΓΝΩΣΗ</span>
      <h2 id="app-hero-title">Φόρτωση βιβλιοθήκης...</h2>
      <div class="hero-actions">
        <button type="button" id="app-hero-btn">📖 Άνοιγμα Βιβλίου</button>
        <button type="button" id="app-hero-shuffle">🔄 Άλλη Πρόταση</button>
      </div>
    </div>
  `;
  const libHeader = libContainer.querySelector('.lib-header');
  if (libHeader) libContainer.insertBefore(hero, libHeader);

  const heroImg = document.getElementById('app-hero-img');
  const heroTitle = document.getElementById('app-hero-title');
  const heroBtn = document.getElementById('app-hero-btn');
  let currentHeroBook = null;

function pickRandomHeroBook() {
    const source = filteredBooks.length > 0 ? filteredBooks : allBooks;
    if (!source.length) return false;

    let pool = source;
    if (pool.length > 1 && currentHeroBook) {
      pool = pool.filter(b => b.book_url !== currentHeroBook.book_url);
    }
    const randomBook = pool[Math.floor(Math.random() * pool.length)] || source[0];
    currentHeroBook = randomBook;

    const rawHero = randomBook.image_url || '';
    const optHero = rawHero ? optCoverUrl(rawHero, false) : errorImg;
    heroImg.decoding = 'async';
    heroImg.onerror = function() {
      if (rawHero && this.src !== rawHero && optHero !== rawHero) {
        this.src = rawHero;
        return;
      }
      this.onerror = null;
      this.src = errorImg;
    };
    heroImg.src = optHero;
    heroTitle.textContent = randomBook.title;
    hero.style.opacity = '1';

    heroBtn.onclick = () => openModal(randomBook);
    return true;
  }
  document.getElementById('app-hero-shuffle').addEventListener('click', () => {
    pickRandomHeroBook();
  });

  const gridElHero = document.getElementById('lib-grid');
  if (gridElHero) {
    const obs = new MutationObserver(() => {
      if (pickRandomHeroBook()) obs.disconnect();
    });
    obs.observe(gridElHero, { childList: true });
  }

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
            <a href="https://sites.google.com/view/dimper-lib/%CE%B1%CE%AF%CE%B8%CE%BF%CF%85%CF%83%CE%B1-%CE%B2%CE%B9%CE%B2%CE%BB%CE%B9%CE%BF%CE%B8%CE%AE%CE%BA%CE%B7%CF%82" target="_blank" rel="noopener noreferrer" class="lib-rb-link" title="Εικονική περιήγηση 3D στην αίθουσα της βιβλιοθήκης μας">
              <span class="lib-rb-ico" aria-hidden="true">🥽</span>
              <span class="lib-rb-txt"><strong>3D Αίθουσα</strong><small>Εικονική Περιήγηση</small></span>
              <span class="lib-rb-arr" aria-hidden="true">↗</span>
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
    if (window.innerWidth < 980) return;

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
    pickRandomHeroBook();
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
          pickRandomHeroBook();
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
    if (!currentHeroBook) pickRandomHeroBook();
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
