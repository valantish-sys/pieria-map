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
  
 // Τοπική Μνήμη (Local Storage) - Ασφαλής Ανάγνωση (Safe Parse)
 // Τοπική Μνήμη (Local Storage) - Ασφαλής Ανάγνωση (Safe Parse)
 // Τοπική Μνήμη (Local Storage) - Ασφαλής Ανάγνωση (Safe Parse)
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
  let readBooks = safeJSON('lib-read'); // <-- ΝΕΟ
  let showFavsOnly = false;
  let showReadOnly = false; // <-- ΝΕΟ
let rawBooks = [];
  let activeCategory = 'all';
  let activeGrade = 'all';
  let activeSeason = null;

  const cleanStem = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ς/g, "σ");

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
  const clearHistoryBtn = document.getElementById('lib-clear-history-btn');
  if (clearHistoryBtn) {
   clearHistoryBtn.addEventListener('click', () => {
      if (confirm('Είστε σίγουροι ότι θέλετε να διαγράψετε το ιστορικό;')) {
        historyUrls = [];
        try { localStorage.removeItem('lib-history'); } catch(e) {} // Ασφαλής διαγραφή χωρίς κίνδυνο crash
        renderHistory();
        showToast("Το ιστορικό καθαρίστηκε 🗑️");
      }
    });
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
function showToast(msg) {
    if (!toast) return; // Αγνοεί την ειδοποίηση αν δεν υπάρχει το στοιχείο HTML
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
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
          const norm = cleanStem(book.title);
          const rawGrade = Array.isArray(book.grade) ? book.grade.join(',') : String(book.grade || '');
          return {
            ...book,
            _norm: norm,
            _words: norm.split(/[^\p{L}0-9]+/u).filter(Boolean),
            _grades: rawGrade.toLowerCase().split(/[\s,;/]+/).filter(Boolean)
          };
        });
      allBooks = [...rawBooks];
      // --- ΠΡΟΣΘΗΚΗ: Εποχιακή Προτεραιότητα (Χριστούγεννα, Πάσχα, Καλοκαίρι) ---
      const now = new Date();
      const month = now.getMonth() + 1;
      const day = now.getDate();

     let seasonalKeywords = [];

      // 1. Χριστούγεννα (18 Νοεμβρίου έως 7 Ιανουαρίου)
      if ((month === 11 && day >= 18) || month === 12 || (month === 1 && day <= 7)) {
        activeSeason = { icon: '🎄', label: 'Γιορτινό', type: 'xmas' };
        seasonalKeywords = [
          'χριστουγενν', 'βασιλη', 'πρωτοχρονι', 'καλαντ', 'φατν', 'βηθλεεμ',
          'τρεισ μαγοι', 'αγγελακ', 'καμπανακ', 'γιορτιν', 'ξωτικ',
          'ταρανδ', 'ρουντολφ', 'καρυοθραυστ', 'καλικαντζαρ', 'σκρουτζ',
          'φρικαντελ', 'χιονανθρωπ', 'στολιδ', 'ελατ', 'μελομακαρον',
          'κουραμπιε', 'βασιλοπιτ', 'χιον', 'χειμων', 'παγωμεν', 'πολικ', 'σπηλια', 'βουνοπλαγια', 'τζακι'
        ];
      }
      // 2. Πάσχα (26 Μαρτίου έως 12 Μαΐου)
      else if ((month === 3 && day >= 26) || month === 4 || (month === 5 && day <= 12)) {
        activeSeason = { icon: '🐣', label: 'Πασχαλινό', type: 'easter' };
        seasonalKeywords = [
          'πασχ', 'αναστασ', 'λαμπαδ', 'λαζαρ', 'μεγαλη εβδομαδ', 'επιταφι',
          'τσουρεκ', 'αυγο', 'αυγα', 'αβγο', 'αβγα', 'βαμμεν', 'κουνελ',
          'λαγοσ', 'λαγουδ', 'κοτοπουλ', 'κοτουλ', 'χελιδον', 'πεταλουδ',
          'μελισσ', 'πασχαλιτσ', 'ανοιξ', 'πρωτομαγι', 'λουλουδ', 'ανθισμ', 'στεφαν'
        ];
      }
      // 3. Καλοκαίρι (1 Ιουνίου έως 31 Αυγούστου)
      else if (month >= 6 && month <= 8) {
        activeSeason = { icon: '☀️', label: 'Καλοκαιρινό', type: 'summer' };
        seasonalKeywords = [
          'καλοκαιρ', 'διακοπ', 'κατασκηνωσ', 'παγωτ', 'καρπουζ', 'ηλιοσ',
          'ιουνι', 'ιουλι', 'αυγουστ', 'θαλασσ', 'παραλι', 'κολυμπ',
          'βουτι', 'αμμουδ', 'αμμοσ', 'κοχυλ', 'κυμα', 'βυθ', 'ωκεαν',
          'γοργον', 'πειρατ', 'καραβ', 'πλοι', 'βαρκ', 'ναυτ', 'καπεταν',
          'φαροσ', 'δελφιν', 'φαλαιν', 'καρχαρι', 'χταποδ', 'καβουρ',
          'αστεριασ', 'ιπποκαμπ', 'ψαρι', 'ψαρακ', 'γλαροσ'
        ];
      }

      if (seasonalKeywords.length > 0) {
        const isSeasonal = book => seasonalKeywords.some(kw => {
          if (kw.includes(' ')) return book._norm.includes(kw);
          if (kw === 'ελατ') return book._words.some(w => w.startsWith('ελατο') || w.startsWith('ελατα'));
          if (kw === 'ανοιξ') return book._words.some(w => w.startsWith('ανοιξη') || w.startsWith('ανοιξιατ'));
          return book._words.some(w => w.startsWith(kw));
        });

        allBooks.forEach(b => { b._seasonal = isSeasonal(b); });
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
    
const seasonalBadge = (book._seasonal && activeSeason)
      ? `<span class="lib-seasonal-badge is-${activeSeason.type}">${activeSeason.icon} ${activeSeason.label}</span>`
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
    renderHistory(); // ΣΥΓΧΡΟΝΙΣΜΟΣ: Ανανεώνει το Ιστορικό άμεσα!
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
      }
     safeSetStorage('lib-read', JSON.stringify(readBooks));
renderHistory(); // ΣΥΓΧΡΟΝΙΣΜΟΣ: Ανανεώνει το Ιστορικό άμεσα!
    });

    card.addEventListener('click', () => openModal(book));
    return card;
  }

 function renderHistory() {
    if (!historySection || !historyGrid) return; // Προστασία αν έχει διαγραφεί το HTML του ιστορικού
    const historyBooks = historyUrls.map(url => allBooks.find(b => b.book_url === url)).filter(Boolean);
    
const isSearching = searchInputEl ? searchInputEl.value.trim() !== '' : false;
    if (historyBooks.length === 0 || showFavsOnly || showReadOnly || isSearching || activeCategory !== 'all' || activeGrade !== 'all') {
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

  const readFilterBtn = document.getElementById('lib-read-filter-btn');
  if (readFilterBtn) {
    readFilterBtn.addEventListener('click', (e) => {
      showReadOnly = !showReadOnly;
      e.currentTarget.classList.toggle('active-read', showReadOnly);
      applyFilters();
    });
  }

const categoryBar = document.getElementById('lib-categories');
  if (categoryBar) {
    categoryBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.lib-cat-btn');
      if (!btn) return;
      const selectedCat = btn.dataset.cat || 'all';
      // Αν ξαναπατηθεί η ίδια ενεργή κατηγορία, επιστρέφει στο "Όλα"
      activeCategory = (activeCategory === selectedCat && selectedCat !== 'all') ? 'all' : selectedCat;
      categoryBar.querySelectorAll('.lib-cat-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.cat === activeCategory);
      });
      applyFilters();
    });
  }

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
    `;
    categoryBar.parentNode.insertBefore(gradeBar, categoryBar);
  }
  if (gradeBar) {
    gradeBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.lib-grade-btn');
      if (!btn) return;
      const selectedGrade = btn.dataset.grade || 'all';
      activeGrade = (activeGrade === selectedGrade && selectedGrade !== 'all') ? 'all' : selectedGrade;
      gradeBar.querySelectorAll('.lib-grade-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.grade === activeGrade);
      });
      applyFilters();
    });
  }

 let renderTimeout;
  let isRendering = false;

 function applyFilters() {
    clearTimeout(renderTimeout);
    isRendering = false;

    const query = searchInputEl ? searchInputEl.value.trim() : "";
    const normalizedQuery = cleanStem(query);
    const queryTerms = normalizedQuery ? normalizedQuery.split(/[^\p{L}0-9]+/u).filter(Boolean) : [];
    const catKeywords = activeCategory !== 'all' ? (CATEGORY_KEYWORDS[activeCategory] || []) : null;
    const favSet = showFavsOnly ? new Set(favorites) : null;
    const readSet = showReadOnly ? new Set(readBooks) : null;
    // Στο "Όλα" ισχύουν κανονικά οι γιορτές (allBooks), ενώ στις κατηγορίες μπαίνει η καθαρή σειρά του JSON (rawBooks)
 // Τα εποχιακά βιβλία (allBooks) μπαίνουν πρώτα σε ΚΑΘΕ κατηγορία
    const sourceBooks = allBooks;

    filteredBooks = sourceBooks.filter(b => {
      const matchSearch = !normalizedQuery || (queryTerms.length > 0 && queryTerms.every(term => b._norm.includes(term)));
      const matchFav = favSet ? favSet.has(b.book_url) : true;
      const matchRead = readSet ? readSet.has(b.book_url) : true;
      const matchGrade = activeGrade === 'all' || (b._grades && b._grades.includes(activeGrade));
      const matchCategory = catKeywords
        ? b._words.some(word => catKeywords.some(kw => kw.startsWith('=') ? word === kw.slice(1) : word.startsWith(kw)))
        : true;

      return matchSearch && matchFav && matchRead && matchGrade && matchCategory;
    });

    const wasScrolledPastGrid = document.activeElement !== searchInputEl && gridEl.getBoundingClientRect().top < 0;

    const countEl = document.getElementById('lib-count');
    if (countEl) countEl.textContent = filteredBooks.length;

    const statusEl = document.getElementById('lib-seasonal-status');
    if (statusEl) {
      const hasSeasonalInView = Boolean(activeSeason) && filteredBooks.some(b => b._seasonal);
      if (hasSeasonalInView) {
        const countLabel = `${filteredBooks.length} ${filteredBooks.length === 1 ? 'βιβλίο' : 'βιβλία'}`;
        statusEl.innerHTML = `
          <span>${activeSeason.icon}</span>
          <span class="seasonal-pill-tag is-${activeSeason.type}">${activeSeason.label}</span>
          <span class="seasonal-pill-sep">·</span>
          <span class="seasonal-pill-count">${countLabel}</span>
        `;
        statusEl.style.display = 'flex';
      } else {
        statusEl.style.display = 'none';
      }
    }
    currentIndex = 0;
    gridEl.innerHTML = '';
    renderHistory(); // Κρύβει το ράφι αν ψάχνουμε

    const noResultsEl = document.getElementById('lib-no-results');
    const suggestionsGridEl = document.getElementById('lib-suggestions-grid');
    const suggestionsTitleEl = document.getElementById('lib-suggestions-title');

    if (filteredBooks.length === 0) {
      if (noResultsEl) {
        noResultsEl.style.display = 'block';
       const noMsgEl = noResultsEl.querySelector('.no-results-msg');
        if (noMsgEl) {
          if (showFavsOnly && showReadOnly) noMsgEl.textContent = '😕 Δεν υπάρχουν βιβλία που να είναι ταυτόχρονα Αγαπημένα και Διαβασμένα.';
          else if (showFavsOnly) noMsgEl.textContent = '🤍 Δεν έχετε προσθέσει αγαπημένα βιβλία ακόμα.';
          else if (showReadOnly) noMsgEl.textContent = '✅ Δεν έχετε σημειώσει διαβασμένα βιβλία ακόμα.';
          else if (!normalizedQuery && (activeGrade !== 'all' || activeCategory !== 'all')) noMsgEl.textContent = '😕 Δεν βρέθηκαν βιβλία με τα επιλεγμένα φίλτρα.';
          else noMsgEl.textContent = '😕 Δεν βρέθηκαν βιβλία με αυτόν τον τίτλο.';
        }
      }
      scrollAnchor.style.display = 'none';

      // Έξυπνες Προτάσεις με δίκαιη τυχαία επιλογή (Fisher-Yates) στην επιλεγμένη τάξη
      if (suggestionsGridEl) {
        suggestionsGridEl.innerHTML = '';
        if (!showFavsOnly && !showReadOnly && allBooks.length > 0) {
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
let readerLoaderTimer = 0;
let needsFilterRefreshOnClose = false;
let flipPreconnected = false;

// Προθέρμανση DNS/TLS μόλις ο χρήστης πατήσει κάρτα (0 κόστος στην αρχική φόρτωση)
function warmFlipConnection() {
  if (flipPreconnected) return;
  flipPreconnected = true;
  const link = document.createElement('link');
  link.rel = 'preconnect';
  link.href = 'https://online.fliphtml5.com';
  link.crossOrigin = 'anonymous';
  document.head.appendChild(link);
}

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
    if (showReadOnly) needsFilterRefreshOnClose = true;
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
    if (!slug && readerEl?.classList.contains('show')) {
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
    if (readerEl?.classList.contains('show')) closeReader(false);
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
    if (document.body.getAttribute('data-lib-idea') !== 'app') return false;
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
      renderHistory();
      if (showReadOnly) applyFilters();
      else syncVisibleGridCards();
    } else if (e.key === 'lib-favorites') {
      favorites = safeJSON('lib-favorites');
      renderHistory();
      if (showFavsOnly) applyFilters();
      else syncVisibleGridCards();
    } else if (e.key === 'lib-history') {
      historyUrls = safeJSON('lib-history');
      renderHistory();
    }
  });
  // 5. Αμφίδρομος συγχρονισμός Πλαϊνού Μενού (App Rail) <-> Κουμπιών Βιβλιοθήκης
  const favFilterBtn = document.getElementById('lib-fav-filter-btn');
  const readFilterBtn = document.getElementById('lib-read-filter-btn');

  function syncRailActiveState() {
    if (!rail) return;
    const isFav = favFilterBtn && favFilterBtn.classList.contains('active');
    const isRead = readFilterBtn && readFilterBtn.classList.contains('active-read');

    rail.querySelectorAll('.rail-btn').forEach(b => b.classList.remove('active'));
    if (isFav && !isRead) {
      rail.querySelector('[data-rail="fav"]')?.classList.add('active');
    } else if (isRead && !isFav) {
      rail.querySelector('[data-rail="read"]')?.classList.add('active');
   } else if (!isFav && !isRead && activeCategory === 'all' && activeGrade === 'all') {
      rail.querySelector('[data-rail="all"]')?.classList.add('active');
    } else if (isFav && isRead) {
      rail.querySelector('[data-rail="fav"]')?.classList.add('active');
      rail.querySelector('[data-rail="read"]')?.classList.add('active');
    }
  }
  syncRailActiveState();

 favFilterBtn?.addEventListener('click', () => setTimeout(() => { syncRailActiveState(); pickRandomHeroBook(); }, 20));
  readFilterBtn?.addEventListener('click', () => setTimeout(() => { syncRailActiveState(); pickRandomHeroBook(); }, 20));
  document.getElementById('lib-categories')?.addEventListener('click', (e) => {
    if (!e.target.closest('.lib-cat-btn')) return;
    setTimeout(() => {
      syncRailActiveState();
      pickRandomHeroBook();
    }, 20);
  });
  document.getElementById('lib-grades')?.addEventListener('click', (e) => {
    if (!e.target.closest('.lib-grade-btn')) return;
    setTimeout(() => {
      syncRailActiveState();
      pickRandomHeroBook();
    }, 20);
  });

  if (rail) {
    rail.addEventListener('click', (e) => {
      const btn = e.target.closest('.rail-btn');
      if (!btn) return;
      const action = btn.dataset.rail;

      if (action === 'all') {
        let needsUpdate = false;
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
          categoryBar?.querySelectorAll('.lib-cat-btn').forEach(b => {
            b.classList.toggle('active', b.dataset.cat === 'all');
          });
          needsUpdate = true;
        }
        if (activeGrade !== 'all') {
          activeGrade = 'all';
          gradeBar?.querySelectorAll('.lib-grade-btn').forEach(b => {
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
      } else if (action === 'fav') {
        if (showReadOnly) {
          showReadOnly = false;
          readFilterBtn?.classList.remove('active-read');
        }
        favFilterBtn?.click();
      } else if (action === 'read') {
        if (showFavsOnly) {
          showFavsOnly = false;
          favFilterBtn?.classList.remove('active');
        }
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
    if (safeIdea === 'app' && !currentHeroBook) pickRandomHeroBook();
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
