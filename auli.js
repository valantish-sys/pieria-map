(function() {
  "use strict";

  /* =========================================================================
     ΡΥΘΜΙΣΕΙΣ ΣΧΟΛΕΙΟΥ (Προσαρμόζεις προαιρετικά link ψηφιακής βιβλιοθήκης)
     ========================================================================= */
var SCHOOL_CONFIG = {
    libraryUrl: "", // Προαιρετικά: URL ψηφιακής βιβλιοθήκης (π.χ. "https://...") για εμφάνιση κουμπιού στην κάρτα Βιβλιοθήκης
    centralEntranceInfo: "πρόσβαση στο Κυλικείο αριστερά & στα Γραφεία δεξιά στο ισόγειο, καθώς και στον 1ο όροφο για Βιβλιοθήκη, Πληροφορική, Εκδηλώσεις και Εικαστικά",
    officesWingInfo: "Γραφείο Διεύθυνσης & Γραφείο Δασκάλων στο ισόγειο, αίθουσες διδασκαλίας & Ολοήμερο"
  };

  var rootEl = document.getElementById("pschCampusRoot");
  var shellEl = rootEl ? rootEl.querySelector(".psch-card-shell") : null;
  var viewportEl = document.getElementById("pschViewport");
  var svgEl = document.getElementById("pschPlanSvg");
  var statusEl = document.getElementById("pschMapStatus");
  var pillsListEl = document.getElementById("pschPillsList");
  var stageEl = document.getElementById("pschStage");
  if (!rootEl || !shellEl || !viewportEl || !svgEl) return;

  viewportEl.classList.remove("is-inspect-zoom");
  viewportEl.classList.add("is-mobile-zoom");

  var walkBgEl = document.getElementById("pschWalkBg");
  var walkLineEl = document.getElementById("pschWalkLine");
  var pulseRingEl = document.getElementById("pschPulseRing");
  var walkerEl = document.getElementById("pschStudentWalker");
  var walkerFlipEl = document.getElementById("pschWalkerFlip");
  var canopiesEl = document.getElementById("pschP2Canopies");
  var mapNodes = svgEl.querySelectorAll(".psch-map-node");
  var zoomBtn = document.getElementById("pschMapZoomBtn");
  var streetZoomBtn = document.getElementById("pschStreetZoomBtn");
  var quakeBtn = document.getElementById("pschQuakeBtn");
  var canopyBtn = document.getElementById("pschCanopyBtn");

 var grFmt = (typeof Intl !== "undefined" && Intl.NumberFormat) ? new Intl.NumberFormat("el-GR") : null;
  var mobileVp = window.innerWidth <= 720 || (window.innerWidth <= 960 && window.innerHeight <= 520);
  function fmtNum(n) { return grFmt ? grFmt.format(n) : String(n); }
  function isPinchZoomed() { return !!(window.visualViewport && window.visualViewport.scale > 1.02); }
  function isMobileVp() { return mobileVp; }

  /* =========================================================================
     ΔΕΔΟΜΕΝΑ ΤΩΝ 12 ΣΗΜΕΙΩΝ (100% ASCII \uXXXX ΓΙΑ ΜΗΔΕΝΙΚΟ &#65039; ΣΕ BLOGGER)
     ========================================================================= */
  var spotsData = [
    {
      key: "spot0",
      pill: "\uD83D\uDEB8 Υπόγεια Διάβαση",
      icon: "\uD83D\uDEB8",
      fx: "gates",
      accent: "#0f172a", border: "#94a3b8", soft: "#f8fafc",
      badge: "\uD83D\uDCCD Μπροστινό Πεζοδρόμιο \u2022 Αφετηρία Μαθητών",
      reassure: "\uD83D\uDC9B Περνάμε απέναντι χωρίς αυτοκίνητα!",
      title: "Η Υπόγεια Διάβαση Μαθητών (Τούνελ Πεζοδρομίου)",
      milestones: ["Κατεβαίνουμε τα Σκαλιά απέναντι", "Περνάμε κάτω απ' τον Δρόμο", "Βγαίνουμε δίπλα στην Αυλόπορτα!"],
      story: "Οι μαθητές/τριες του σχολείου μας φτάνουν με απόλυτη ασφάλεια μέσα από την Υπόγεια Διάβαση (τούνελ) που βγαίνει ακριβώς πάνω στο μπροστινό πεζοδρόμιο, λίγα μόλις βήματα πριν την κίτρινη αυλόπορτα! Διαθέτει άνετα σκαλοπάτια και προστατευτικό μεταλλικό κιγκλίδωμα γύρω-γύρω.",
      tags: [
        "\uD83D\uDEB8 Ασφαλής Διάβαση Κάτω απ' τον Δρόμο",
        "\uD83D\uDEB6 Μηδενική Επαφή με Αυτοκίνητα",
        "\uD83D\uDEAA Έξοδος Δίπλα στην Κίτρινη Αυλόπορτα",
        "\uD83D\uDC9B Καθημερινή Διαδρομή Μαθητών"
      ],
      tip: "\uD83D\uDCA1 Συμβουλή για Πρωτάκια & Γονείς: Περπατήστε μαζί την υπόγεια διάβαση μερικές φορές πριν τον Σεπτέμβριο, ώστε το παιδί να μάθει να ανεβοκατεβαίνει ήρεμα τα σκαλοπάτια κρατώντας την κουπαστή!"
    },
  {
      key: "spot1",
      pill: "\uD83D\uDEAA Αυλόπορτα",
      icon: "\uD83D\uDEAA",
      fx: "",
      accent: "#0284c7", border: "#7dd3fc", soft: "#f0f9ff",
      badge: "\uD83D\uDCCD Νοτιοανατολική Γωνία \u2022 Είσοδος Αυλής",
      reassure: "\uD83D\uDC4B Σημείο Υποδοχής & Σχολάσματος",
      title: "Οι 2 Αυλόπορτες & ο Πίνακας Ανακοινώσεων",
      milestones: ["Βγαίνουμε απ' την Υπόγεια Διάβαση", "Περνάμε την Αυλόπορτα", "Πίνακας Ανακοινώσεων Γονέων"],
      story: "Μόλις ανέβουμε από την υπόγεια διάβαση, στα δεξιά μας βρίσκονται οι δύο σιδερένιες αυλόπορτες ανάμεσα στις κολόνες (μία στην μπροστινή και μία στη δεξιά πλευρά). Απ' έξω, πάνω στα δεξιά κάγκελα, βρίσκεται η προθήκη ανακοινώσεων για την ενημέρωση των γονέων.",
      tags: [
        "\uD83D\uDEAA 2 Αυλόπορτες στη Γωνία",
        "\uD83D\uDCCB Εξωτερικός Πίνακας Ανακοινώσεων",
        "\uD83D\uDEB8 25 Βήματα από την Υπόγεια Διάβαση",
        "\uD83D\uDC4B Σταθερό Σημείο Συνάντησης Γονέων"
      ],
      tip: "\uD83D\uDCA1 Συμβουλή για Πρωτάκια & Γονείς: Συμφωνήστε από πριν σε ποιο ακριβώς σημείο έξω από την κίτρινη αυλόπορτα θα περιμένετε το παιδί στο σχόλασμα, για να σας εντοπίζει αμέσως!"
    },
    {
      key: "spot2",
      pill: "\uD83C\uDFDB\uFE0F Κεντρική Είσοδος",
      icon: "\uD83C\uDFDB\uFE0F",
      fx: "",
      accent: "#1d4ed8", border: "#93c5fd", soft: "#eff6ff",
      badge: "\uD83C\uDFEB Κεντρικό Πέτρινο Διδακτήριο (1963\u20131965)",
      reassure: "\uD83D\uDE0A Εδώ μπαίνουμε στις Αίθουσές μας!",
      title: "Κεντρική Είσοδος (Χαγιάτι), Σημαία & Αίθουσες Τάξεων",
      milestones: ["Πρωινή Υποδοχή στην Αυλή", "4 Πλατιά Σκαλοπάτια", "Είσοδος στις Αίθουσες Τάξεων"],
      story: "Στη μέση του πέτρινου διδακτηρίου ξεχωρίζει το κεραμοσκεπές στέγαστρο (χαγιάτι) με την ελληνική σημαία, τις γλάστρες και τα πολύχρωμα ζωγραφιστά παρτέρια! Από εδώ μπαίνουμε στο κεντρικό κτίριο για τις αίθουσες διδασκαλίας των τάξεων (" + SCHOOL_CONFIG.centralEntranceInfo + ").",
      tags: [
        "\uD83C\uDFDB\uFE0F Σκεπαστό Χαγιάτι (Προστασία στη Βροχή)",
        "\uD83C\uDFEB Πρόσβαση στις Αίθουσες Διδασκαλίας",
        "\uD83C\uDDEC\uD83C\uDDF7 Ελληνική Σημαία & Πρωινή Προσευχή",
        "\uD83C\uDF3A Ζωγραφιστά Παρτέρια με Λουλούδια"
      ],
      tip: "\uD83D\uDCA1 Συμβουλή για Πρωτάκια & Γονείς: Την πρώτη μέρα οι δάσκαλοι της Α\u0384 τάξης υποδέχονται τα πρωτάκια μπροστά στο χαγιάτι!"
    },
   {
      key: "spot3",
      pill: "\uD83D\uDCDA Βιβλιοθήκη",
      icon: "\uD83D\uDCDA",
      fx: "",
      accent: "#7c3aed", border: "#c4b5fd", soft: "#f5f3ff",
      badge: "\uD83D\uDCD6 1ος Όροφος Κεντρικού Κτιρίου \u2022 Είσοδος από Κεντρική Πόρτα",
      reassure: "\uD83C\uDF08 Παραμύθια & Δανεισμός Βιβλίων",
      title: "Η Σχολική Δανειστική & Ψηφιακή Βιβλιοθήκη (1ος Όροφος)",
      milestones: ["Μπαίνουμε από την Κεντρική Είσοδο", "Ανεβαίνουμε στον 1ο Όροφο", "Διαλέγουμε Παραμύθι για το Σπίτι!"],
      story: "Στον 1ο όροφο του κεντρικού κτιρίου, ακριβώς πάνω από το χαγιάτι της Κεντρικής Εισόδου (πίσω από την μπλε μπαλκονόπορτα), βρίσκεται η Σχολική Βιβλιοθήκη μας! Για να πάμε εκεί μπαίνουμε από την Κεντρική Είσοδο και ανεβαίνουμε την εσωτερική σκάλα. Εδώ τα παιδιά ξεφυλλίζουν εικονογραφημένα παραμύθια και δανείζονται κάθε εβδομάδα βιβλία για το σπίτι.",
      tags: [
        "\uD83D\uDCDA 1ος Όροφος (Πάνω από την Κεντρική Είσοδο)",
        "\uD83D\uDEAA Πρόσβαση από την Κεντρική Είσοδο",
        "\uD83D\uDCD6 Εικονογραφημένα Παραμύθια & Ψηφιακή Βιβλιοθήκη",
        "\uD83D\uDC9B Φιλαναγνωσία από την Α\u0384 Δημοτικού"
      ],
      tip: "\uD83D\uDCA1 Συμβουλή για Πρωτάκια & Γονείς: Ακόμα και πριν μάθουν να διαβάζουν μόνα τους, τα πρωτάκια δανείζονται εικονογραφημένα βιβλία για να τα διαβάζετε αγκαλιά το απόγευμα!"
    },
    {
      key: "spot4",
      pill: "\uD83D\uDCBB Πληροφορική",
      icon: "\uD83D\uDCBB",
      fx: "",
      accent: "#0e7490", border: "#67e8f9", soft: "#ecfeff",
      badge: "\uD83D\uDCBB 1ος Όροφος Κεντρικού Κτιρίου \u2022 Είσοδος από Κεντρική Πόρτα",
      reassure: "\uD83D\uDDB1\uFE0F Δημιουργικά παιχνίδια στους υπολογιστές!",
      title: "Η Αίθουσα Πληροφορικής (1ος Όροφος)",
      milestones: ["Μπαίνουμε από την Κεντρική Είσοδο", "Ανεβαίνουμε στον 1ο Όροφο", "Αίθουσα Πληροφορικής (Δεξιά)"],
      story: "Στον 1ο όροφο του κεντρικού κτιρίου, λίγο πιο δεξιά από τη Σχολική Βιβλιοθήκη, βρίσκεται η Αίθουσα Πληροφορικής! Μπαίνουμε από την Κεντρική Είσοδο (χαγιάτι), ανεβαίνουμε την εσωτερική σκάλα στον 1ο όροφο και γνωρίζουμε βήμα-βήμα τους υπολογιστές μέσα από εκπαιδευτικά παιχνίδια γραμμάτων, αριθμών και ψηφιακής ζωγραφικής.",
      tags: [
        "\uD83D\uDCBB 1ος Όροφος Κεντρικού Διδακτηρίου",
        "\uD83D\uDEAA Πρόσβαση από την Κεντρική Είσοδο",
        "\uD83C\uDFA8 Εκπαιδευτικά Παιχνίδια & Δημιουργία",
        "\uD83D\uDEE1\uFE0F Πρώτοι Κανόνες Ασφαλούς Χρήσης"
      ],
      tip: "\uD83D\uDCA1 Συμβουλή για Πρωτάκια & Γονείς: Δεν χρειάζεται καμία προηγούμενη εμπειρία με υπολογιστή! Στην Α\u0384 Δημοτικού ξεκινάμε απλά και παιγνιώδη, μαθαίνοντας πώς χρησιμοποιούμε το ποντίκι και πώς συνεργαζόμαστε."
    },
    {
      key: "spot5",
      pill: "\uD83E\uDD38 Γυμναστήριο",
      icon: "\uD83E\uDD38",
      fx: "",
      accent: "#0f766e", border: "#5eead4", soft: "#f0fdfa",
      badge: "\uD83E\uDD38 Δυτική Πέτρινη Πτέρυγα \u2022 Πράσινη Πόρτα",
      reassure: "\u2728 Κίνηση, Παιχνίδι & Γιορτές παντός καιρού!",
      title: "Το Κλειστό Γυμναστήριο του Σχολείου μας",
      milestones: ["Πάνω από το Γήπεδο 5\u00D75", "2 Χαμηλά Σκαλοπάτια & Πράσινη Πόρτα", "Γυμναστική, Χορός & Εκδηλώσεις"],
      story: "Στην αριστερή πέτρινη πτέρυγα του διδακτηρίου, πίσω από τη μεγάλη σκούρα πράσινη πόρτα με τα ψηλά παράθυρα, στεγάζεται το κλειστό Γυμναστήριο του σχολείου μας! Όταν έξω βρέχει ή κάνει κρύο, κάνουμε εδώ με άνεση Φυσική Αγωγή, κινητικά παιχνίδια, παραδοσιακούς χορούς και σχολικές γιορτές.",
      tags: [
        "\uD83E\uDD38 Κλειστή Αίθουσα Γυμναστικής",
        "\uD83D\uDEAA Άμεση Είσοδος από την Πράσινη Πόρτα",
        "\uD83C\uDFA8 Σχολικές Γιορτές & Δράσεις",
        "\uD83D\uDEB0 Δίπλα ακριβώς στις 6 Βρύσες"
      ],
      tip: "\uD83D\uDCA1 Συμβουλή για Πρωτάκια & Γονείς: Τις μέρες που το πρόγραμμα έχει Γυμναστική, φοράμε άνετη φόρμα και αθλητικά παπούτσια με σκρατς για εύκολο και ασφαλές παιχνίδι!"
    },
    {
      key: "spot6",
      pill: "\uD83D\uDCCB Γραφεία (Ισόγειο)",
      icon: "\uD83D\uDCCB",
      fx: "",
      accent: "#4338ca", border: "#a5b4fc", soft: "#eef2ff",
      badge: "\uD83C\uDFEB Ισόγειο Λευκής Ανατολικής Πτέρυγας \u2022 Είσοδος από Κεντρική Πόρτα",
      reassure: "\uD83E\uDD1D Στο ισόγειο βρίσκουμε πάντα τους Δασκάλους μας!",
      title: "Γραφεία Διεύθυνσης & Δασκάλων (Ισόγειο Ανατολικής Πτέρυγας)",
      milestones: ["Μπαίνουμε από την Κεντρική Είσοδο", "Εσωτερικός Διάδρομος Ισογείου Δεξιά", "Γραφεία Διεύθυνσης & Δασκάλων"],
      story: "Στο ισόγειο της φωτεινής λευκής πτέρυγας στα δεξιά του κτιρίου στεγάζονται τα Γραφεία της Διεύθυνσης και των Δασκάλων μας, μαζί με αίθουσες διδασκαλίας και χώρους του Ολοήμερου (" + SCHOOL_CONFIG.officesWingInfo + "). Για να πάμε εκεί, μπαίνουμε κανονικά από την Κεντρική Είσοδο (χαγιάτι) του σχολείου και προχωράμε δεξιά στον εσωτερικό διάδρομο του ισογείου!",
      tags: [
        "\uD83D\uDCCB Ισόγειο Ανατολικής Πτέρυγας",
        "\uD83D\uDEAA Πρόσβαση από την Κεντρική Είσοδο",
        "\uD83C\uDFEB Αίθουσες Διδασκαλίας & Ολοήμερο",
        "\uD83D\uDC9B Άμεση Επικοινωνία Γονέων - Σχολείου"
      ],
      tip: "\uD83D\uDCA1 Συμβουλή για Πρωτάκια & Γονείς: Πείτε στο παιδί πως αν ποτέ χρειαστεί κάτι ή θέλει να ρωτήσει κάτι στο διάλειμμα, οι δάσκαλοι/ες στην αυλή και στα Γραφεία του ισογείου είναι πάντα δίπλα του!"
    },
    {
      key: "spot7",
      pill: "\uD83C\uDFAD Αίθουσα Εκδηλώσεων",
      icon: "\uD83C\uDFAD",
      fx: "",
      accent: "#be185d", border: "#f9a8d4", soft: "#fdf2f8",
      badge: "\uD83C\uDFAD 1ος Όροφος Ανατολικής Πτέρυγας \u2022 Είσοδος από Κεντρική Πόρτα",
      reassure: "\uD83C\uDFA8 Δίπλα ακριβώς είναι & η Αίθουσα Εικαστικών!",
      title: "Η Αίθουσα Εκδηλώσεων (& δίπλα η Αίθουσα Εικαστικών \u2022 1ος Όροφος)",
      milestones: ["Μπαίνουμε από την Κεντρική Είσοδο", "Ανεβαίνουμε στον 1ο Όροφο Δεξιά", "Αίθουσα Εκδηλώσεων & Δίπλα Εικαστικά"],
      story: "Στον 1ο όροφο της ανατολικής πτέρυγας (πάνω από τα Γραφεία) βρίσκεται η Αίθουσα Εκδηλώσεων του σχολείου μας, όπου παρακολουθούμε προβολές, ανεβάζουμε θεατρικά δρώμενα, τραγουδάμε και γιορτάζουμε όλοι μαζί! Ακριβώς δίπλα της, στον ίδιο όροφο, βρίσκεται και η Αίθουσα Εικαστικών όπου ζωγραφίζουμε και φτιάχνουμε τις χειροτεχνίες μας. Και στις δύο αίθουσες πηγαίνουμε μπαίνοντας από την Κεντρική Είσοδο!",
      tags: [
        "\uD83C\uDFAD 1ος Όροφος (Γιορτές, Θέατρο & Προβολές)",
        "\uD83C\uDFA8 Δίπλα ακριβώς: Αίθουσα Εικαστικών",
        "\uD83D\uDEAA Πρόσβαση από την Κεντρική Είσοδο",
        "\uD83C\uDFB6 Μουσική, Ζωγραφική & Δημιουργία"
      ],
      tip: "\uD83D\uDCA1 Συμβουλή για Πρωτάκια & Γονείς: Στον 1ο όροφο της ανατολικής πτέρυγας συνυπάρχουν η Αίθουσα Εκδηλώσεων και δίπλα της η Αίθουσα Εικαστικών — δύο από τους πιο αγαπημένους δημιουργικούς χώρους των παιδιών!"
    },
   {
      key: "spot8",
      pill: "\uD83E\uDD6A Κυλικείο (Ισόγειο)",
      icon: "\uD83E\uDD6A",
      fx: "",
      accent: "#d97706", border: "#fcd34d", soft: "#fffbeb",
      badge: "\uD83E\uDD6A Ισόγειο Κεντρικού Κτιρίου \u2022 Είσοδος από Κεντρική Πόρτα",
      reassure: "\uD83E\uDDC3 Δροσερό νερό & φρέσκο κολατσιό!",
      title: "Το Σχολικό Κυλικείο (Ισόγειο Κεντρικού Κτιρίου)",
      milestones: ["Μπαίνουμε από την Κεντρική Είσοδο", "Προχωράμε Μέσα & Στρίβουμε Αριστερά", "Σχολικό Κυλικείο στο Ισόγειο"],
      story: "Στο ισόγειο του κεντρικού διδακτηρίου βρίσκεται το Κυλικείο του σχολείου μας! Για να πάμε εκεί μπαίνουμε από την Κεντρική Είσοδο (χαγιάτι), προχωράμε μέσα και αντί να πάμε δεξιά (προς τα Γραφεία), στρίβουμε αριστερά! Εδώ τα παιδιά μπορούν να προμηθευτούν στο διάλειμμα νερό, χυμό και φρέσκο κολατσιό.",
      tags: [
        "\uD83E\uDD6A Ισόγειο Κεντρικού Κτιρίου",
        "\u2B05\uFE0F Κεντρική Είσοδος \u279C Μέσα & Αριστερά",
        "\uD83E\uDD50 Φρέσκο Κολατσιό, Χυμοί & Νερό",
        "\uD83D\uDC6B Περιμένουμε Ήρεμα στη Σειρά μας"
      ],
      tip: "\uD83D\uDCA1 Συμβουλή για Πρωτάκια & Γονείς: Τις πρώτες εβδομάδες προτιμήστε έτοιμο κολατσιό και παγούρι από το σπίτι. Αν το παιδί θέλει να ψωνίσει από το Κυλικείο, βάλτε σε μικρό πορτοφολάκι ακριβώς τα κέρματα που χρειάζεται!"
    },
    {
      key: "spot9",
      pill: "\uD83D\uDEB0 Βρύσες & WC",
      icon: "\uD83D\uDEB0",
      fx: "taps",
      accent: "#0369a1", border: "#67e8f9", soft: "#ecfeff",
      badge: "\uD83E\uDED2 Πάνω-Αριστερό Πλακόστρωτο \u2022 Δίπλα στην Ελιά",
      reassure: "\uD83D\uDCA7 Πανεύκολο να το βρεις από την 1η μέρα!",
      title: "Οι 6 Εξωτερικές Βρύσες & οι Τουαλέτες Μαθητών (WC)",
      milestones: ["Πλακόστρωτο με την Ελιά", "Σειρά με 6 Βρύσες Νερού", "3 Πόρτες WC"],
      story: "Πάνω-αριστερά στην αυλή, στο πλακόστρωτο δίπλα στην ελιά και το Γυμναστήριο, βρίσκονται στη σειρά οι εξωτερικές βρύσες για να πίνουμε δροσερό νερό, να γεμίζουμε το παγούρι μας και να πλένουμε τα χέρια μας. Ακριβώς πίσω τους είναι το ισόγειο σομόν κτίσμα με τις 3 πόρτες των τουαλετών (WC).",
      tags: [
        "\uD83D\uDEB0 6 Βρύσες στο Ύψος των Παιδιών",
        "\uD83D\uDEAA 3 Ευδιάκριτες Πόρτες WC",
        "\uD83E\uDED2 Σημάδι Προσανατολισμού: Η Ελιά!",
        "\uD83E\uDDFC Πλένουμε Χεράκια πριν το Κολατσιό"
      ],
      tip: "\uD83D\uDCA1 Συμβουλή για Πρωτάκια & Γονείς: Δείξτε στο παιδί την ελιά πάνω-αριστερά στον χάρτη! Είναι το πιο εύκολο σημάδι για να βρίσκει αμέσως τις βρύσες και τις τουαλέτες, ενώ στην τάξη μπορεί πάντα να ζητήσει άδεια από τον δάσκαλο."
    },
    {
      key: "spot10",
      pill: "\uD83C\uDF3C Ζώνη για τα Πρωτάκια",
      icon: "\uD83C\uDF3C",
      fx: "play",
      accent: "#b45309", border: "#fcd34d", soft: "#fffbeb",
      badge: "\u2600\uFE0F Κοντά στα Πεύκα & τα Παγκάκια του Κτιρίου",
      reassure: "\uD83E\uDD38 Ήρεμο παιχνίδι χωρίς δυνατές μπάλες",
      title: "Ήσυχη Ζώνη Παιχνιδιού για τα Πρωτάκια: Κουτσό, Σκάμμα & Παγκάκια",
      milestones: ["Κολατσιό στα Παγκάκια", "Επιδαπέδιο Κουτσό & Σκάκι", "Σκάμμα Άμμου δίπλα στα Πεύκα"],
      story: "Μπροστά στη λευκή πτέρυγα και δίπλα στα δύο ψηλά πεύκα υπάρχει το σκάμμα με την άμμο, τα ζωγραφιστά παιχνίδια στο έδαφος (κουτσό και σκάκι) και τα ξύλινα παγκάκια δίπλα στα λουλούδια για να τρώμε με την ησυχία μας το δεκατιανό μας, μακριά από τις μπάλες των μεγάλων γηπέδων.",
      tags: [
        "\uD83C\uDFD6\uFE0F Σκάμμα Άμμου με Πλαίσιο Ασφαλείας",
        "\uD83D\uDD22 Ζωγραφιστό Κουτσό & σκάκι",
        "\uD83E\uDD6A Παγκάκια για Δεκατιανό με Φίλους",
        "\uD83C\uDF32 Δροσερή Σκιά από τα 2 Ψηλά Πεύκα"
      ],
      tip: "\uD83D\uDCA1 Συμβουλή για Πρωτάκια & Γονείς: Σε κάθε διάλειμμα οι εφημερεύοντες δάσκαλοι βρίσκονται σε όλη την αυλή ώστε τα πρωτάκια να παίζουν με ασφάλεια και να κάνουν γρήγορα νέους φίλους!"
    },
    {
      key: "spot11",
      pill: "\uD83D\uDEE1\uFE0F Σεισμός / Βόλεϊ",
      icon: "\uD83D\uDEE1\uFE0F",
      fx: "quake",
      accent: "#047857", border: "#6ee7b7", soft: "#ecfdf5",
      badge: "\uD83D\uDEE1\uFE0F Κεντρικό Γαλάζιο Γήπεδο \u2022 Ανοιχτός Χώρος",
      reassure: "\u2705 Μακριά από κτίρια, τζάμια & κάγκελα",
      title: "Σημείο Συγκέντρωσης σε Σεισμό & Γαλάζιο Γήπεδο Βόλεϊ",
      milestones: ["1. Κάτω απ' το Θρανίο", "2. Ήρεμη Έξοδος σε Σειρά", "3. Συγκέντρωση στο Γαλάζιο Κέντρο"],
      story: "Στην καρδιά της αυλής απλώνεται το γαλάζιο γήπεδο βόλεϊ και ομαδικών παιχνιδιών. Επειδή είναι ο πιο ανοιχτός χώρος της αυλής —μακριά από το κτίριο, τις κεραμοσκεπές, τα δέντρα και τα κάγκελα— αποτελεί το επίσημο Σημείο Συγκέντρωσης όλου του σχολείου μας στις ασκήσεις ετοιμότητας σεισμού!",
      tags: [
        "\uD83D\uDEE1\uFE0F Επίσημο Σημείο Συγκέντρωσης Σεισμού",
        "\u2705 2 Καθαρές Διαδρομές Εξόδου στον Χάρτη",
        "\uD83C\uDFD0 Γήπεδο Βόλεϊ & Ομαδικών Παιχνιδιών",
        "\uD83E\uDD1D Ήρεμες Ασκήσεις Ετοιμότητας με τον Δάσκαλο"
      ],
      tip: "\uD83D\uDCA1 Συμβουλή για Πρωτάκια & Γονείς: Στο σχολείο κάνουμε την άσκηση σεισμού σαν ήρεμο ομαδικό παιχνίδι ετοιμότητας, ώστε κάθε παιδί να νιώθει σιγουριά και να ξέρει ακριβώς πού στέκεται η τάξη του!",
      isQuakeSpot: true
    },
    {
      key: "spot12",
      pill: "\uD83C\uDFC0 Μπάσκετ",
      icon: "\uD83C\uDFC0",
      fx: "",
      accent: "#ea580c", border: "#fdba74", soft: "#fff7ed",
      badge: "\uD83C\uDFC0 Ανατολική Πλευρά Αυλής",
      reassure: "\uD83C\uDF33 Με σκιερά παγκάκια & κάδους καθαριότητας",
      title: "Το Κόκκινο Γήπεδο Μπάσκετ & τα Ανατολικά Παγκάκια",
      milestones: ["Κόκκινο Γήπεδο", "2 Μπασκέτες με Γαλάζιους Στύλους", "Σκιερά Παγκάκια & 3 Πράσινοι Κάδοι"],
      story: "Στη δεξιά πλευρά της αυλής βρίσκεται το κόκκινο γήπεδο μπάσκετ με τις δύο μπασκέτες. Δίπλα του, κάτω από τη σκιά των τριών μεγάλων δέντρων, υπάρχουν δύο ξύλινα παγκάκια για ξεκούραση και οι τρεις πράσινοι κάδοι για να κρατάμε την αυλή μας πεντακάθαρη!",
      tags: [
        "\uD83C\uDFC0 2 Μπασκέτες & Έγχρωμο Δάπεδο",
        "\uD83E\uDD38 Υπαίθρια Φυσική Αγωγή",
        "\uD83E\uDE91 2 Παγκάκια κάτω από τα δέντρα",
        "\u267B\uFE0F Κάδοι Καθαριότητας Αυλής"
      ],
      tip: "\uD83D\uDCA1 Συμβουλή για Πρωτάκια & Γονείς: Μαθαίνουμε από την πρώτη μέρα να πετάμε τα περιτυλίγματα από το κολατσιό μας στους κάδους δίπλα στο γήπεδο μπάσκετ!"
    },
    {
      key: "spot13",
      pill: "\u26BD Ποδόσφαιρο 5\u00D75",
      icon: "\u26BD",
      fx: "",
      accent: "#1e3a8a", border: "#93c5fd", soft: "#eff6ff",
      badge: "\u26BD Δυτική Πλευρά (Οδός Αγίου Μοδέστου)",
      reassure: "\uD83E\uDD45 Ψηλό πλέγμα για να μη φεύγει η μπάλα!",
      title: "Το Γήπεδο Ποδοσφαίρου 5\u00D75 & το Προστατευτικό Πλέγμα",
      milestones: ["2 Λευκά Τέρματα με Δίχτυα", "Ψηλό Προστατευτικό Πλέγμα", "4 δέντρα"],
      story: "Στην αριστερή πλευρά της αυλής απλώνεται το γήπεδο ποδοσφαίρου 5\u00D75 με τα δύο λευκά τέρματα. Πίσω από το κάτω τέρμα υψώνεται ειδικό ψηλό μεταλλικό πλέγμα ασφαλείας για να μη βγαίνει ποτέ η μπάλα στον πεζόδρομο, ενώ τέσσερα μεγάλα δέντρα ρίχνουν δροσερή σκιά!",
      tags: [
        "\u26BD Γήπεδο 5\u00D75 με 2 Τέρματα & Δίχτυα",
        "\uD83D\uDEE1\uFE0F Ψηλό Πλέγμα Ανάσχεσης Μπάλας",
        "\uD83C\uDF33 4 δέντρα Δυτικής Πλευράς",
        "\uD83E\uDD1D Ομαδικό Παιχνίδι με Κανόνες & Σεβασμό"
      ],
      tip: "\uD83D\uDCA1 Συμβουλή για Πρωτάκια & Γονείς: Η αυλή μας είναι περιφραγμένη περιμετρικά με πέτρινο τοιχίο, ψηλά κάγκελα και προστατευτικό πλέγμα, ώστε καμία μπάλα να μη βγαίνει στον δρόμο."
    },
    {
      key: "spot14",
      pill: "\uD83C\uDF33 Δεντροστοιχία",
      icon: "\uD83C\uDF33",
      fx: "",
      accent: "#15803d", border: "#86efac", soft: "#f0fdf4",
      badge: "\uD83C\uDF3F Νότια Πλευρά \u2022 Ενιαίο Παρτέρι Δέντρων",
      reassure: "\uD83C\uDF43 Φυσική σκιά & Μελέτη Περιβάλλοντος",
      title: "Ο Σκιερός Περίπατος & το Ενιαίο Μπροστινό Παρτέρι Δέντρων",
      milestones: ["Ενιαίο Χωμάτινο Παρτέρι", "Φλαμουριά, Πεύκα & Ελιά", "Παρατήρηση των 4 Εποχών"],
      story: "Κατά μήκος όλης της μπροστινής περίφραξης μέχρι την κίτρινη αυλόπορτα απλώνεται το ενιαίο παρτέρι με χώμα και δέντρα, που μαζί με τη φλαμουριά, τα πεύκα και την ελιά αγκαλιάζουν με πράσινο την αυλή μας! Εδώ περπατάμε στη σκιά και παρατηρούμε τις εποχές του χρόνου.",
      tags: [
        "\uD83C\uDF33 18+ Δέντρα Μέσα & Γύρω από την Αυλή",
        "\uD83C\uDF42 Ζωντανό Εργαστήρι Μελέτης Περιβάλλοντος",
        "\u2600\uFE0F Φυσική Δροσιά τον Ιούνιο & τον Σεπτέμβριο",
        "\uD83D\uDC9A Φροντίζουμε & Αγαπάμε το Πράσινο"
      ],
      tip: "\uD83D\uDCA1 Συμβουλή για Πρωτάκια & Γονείς: Στη Μελέτη Περιβάλλοντος της Α\u0384 Δημοτικού βγαίνουμε συχνά στην αυλή για να γνωρίσουμε από κοντά τη φλαμουριά, τα πεύκα, την ελιά και τα λουλούδια!"
    }
  ];

 /* Συντεταγμένες & Διαδρομές από την Έξοδο Υπόγειας Διάβασης -> Αυλόπορτα -> Σημείο */
  var spotMapMeta = [
    {
      cx: 911, cy: 632, steps: 0,
      pts: [[958, 632]], walkerPt: [958, 632],
      walk: "\uD83D\uDCCD Αφετηρία Μαθητών: Βγαίνουμε με ασφάλεια από την Υπόγεια Διάβαση στο πεζοδρόμιο!",
      safety: "\uD83D\uDEB8 Κρατάμε την κουπαστή στα σκαλοπάτια & βγαίνουμε δεξιά προς την κίτρινη αυλόπορτα!"
    },
    {
      cx: 1048, cy: 574, steps: 25,
      pts: [[958, 632], [1050, 632], [1048, 574]],
      walk: "\uD83D\uDC63 Υπόγεια Διάβαση \u279C Κίτρινη Αυλόπορτα & Πίνακας Ανακοινώσεων!",
      safety: "\uD83D\uDEAA Περνάμε ήρεμα την αυλόπορτα — εδώ μας περιμένουν οι γονείς μας στο σχόλασμα!"
    },
   {
      cx: 598, cy: 244, steps: 110,
      pts: [[958, 632], [1050, 632], [1048, 574], [956, 548], [628, 548], [628, 272], [598, 252]],
      walk: "\uD83D\uDC63 Υπόγεια Διάβαση \u279C Αυλόπορτα \u279C Κεντρική Είσοδος & Αίθουσες Τάξεων!",
      safety: "\uD83C\uDFDB\uFE0F Ανεβαίνουμε ήρεμα, χωρίς τρέξιμο, τα 4 πλατιά σκαλοπάτια του χαγιατιού!"
    },
   {
      cx: 598, cy: 147, camX: 598, camY: 196, steps: 130,
      pts: [[958, 632], [1050, 632], [1048, 574], [956, 548], [628, 548], [628, 272], [598, 252]],
      walk: "\uD83D\uDC63 Υπόγεια Διάβαση \u279C Κεντρική Είσοδος \u279C 1ος Όροφος (Σχολική Βιβλιοθήκη)!",
      safety: "\uD83D\uDCDA Μπαίνουμε από την Κεντρική Είσοδο & ανεβαίνουμε ήρεμα τη σκάλα στον 1ο όροφο!"
    },
    {
      cx: 712, cy: 142, camX: 665, camY: 196, steps: 135,
      pts: [[958, 632], [1050, 632], [1048, 574], [956, 548], [628, 548], [628, 272], [598, 252]],
      walk: "\uD83D\uDC63 Υπόγεια Διάβαση \u279C Κεντρική Είσοδος \u279C 1ος Όροφος (Αίθουσα Πληροφορικής)!",
      safety: "\uD83D\uDCBB Μπαίνουμε από την Κεντρική Είσοδο & ανεβαίνουμε ήρεμα τη σκάλα στον 1ο όροφο!"
    },
    {
      cx: 316, cy: 234, steps: 150,
      pts: [[958, 632], [1050, 632], [1048, 574], [956, 548], [628, 548], [628, 272], [352, 272], [316, 238]],
      walk: "\uD83D\uDC63 Υπόγεια Διάβαση \u279C Αυλόπορτα \u279C Κλειστό Γυμναστήριο (Πράσινη Πόρτα)!",
      safety: "\uD83E\uDD38 Φοράμε αθλητικά παπούτσια για γυμναστική, παιχνίδι και χορό στο Γυμναστήριο!"
    },
    {
      cx: 952, cy: 158, camX: 775, camY: 205, steps: 130,
      pts: [[958, 632], [1050, 632], [1048, 574], [956, 548], [628, 548], [628, 272], [598, 252]],
      walk: "\uD83D\uDC63 Υπόγεια Διάβαση \u279C Κεντρική Είσοδος \u279C Ισόγειο Δεξιά (Γραφεία Διεύθυνσης & Δασκάλων)!",
      safety: "\uD83D\uDCCB Μπαίνουμε από την Κεντρική Είσοδο & προχωράμε εσωτερικά δεξιά στο ισόγειο για τα Γραφεία!"
    },
   {
      cx: 1036, cy: 96, camX: 830, camY: 175, steps: 145,
      pts: [[958, 632], [1050, 632], [1048, 574], [956, 548], [628, 548], [628, 272], [598, 252]],
      walk: "\uD83D\uDC63 Υπόγεια Διάβαση \u279C Κεντρική Είσοδος \u279C 1ος Όροφος Δεξιά (Αίθουσα Εκδηλώσεων & Εικαστικά)!",
      safety: "\uD83C\uDFAD Μπαίνουμε από την Κεντρική Είσοδο & ανεβαίνουμε στον 1ο όροφο για τις Εκδηλώσεις και τα Εικαστικά!"
    },
    {
      cx: 438, cy: 156, camX: 520, camY: 205, steps: 125,
      pts: [[958, 632], [1050, 632], [1048, 574], [956, 548], [628, 548], [628, 272], [598, 252]],
      walk: "\uD83D\uDC63 Υπόγεια Διάβαση \u279C Κεντρική Είσοδος \u279C Ισόγειο Αριστερά (Σχολικό Κυλικείο)!",
      safety: "\uD83E\uDD6A Μπαίνουμε από την Κεντρική Είσοδο, προχωράμε μέσα & στρίβουμε αριστερά στο ισόγειο!"
    },
    {
      cx: 186, cy: 174, steps: 170,
      pts: [[958, 632], [1050, 632], [1048, 574], [956, 548], [628, 548], [628, 272], [352, 272], [334, 250], [186, 250], [186, 178]],
      walk: "\uD83D\uDC63 Υπόγεια Διάβαση \u279C Αυλόπορτα \u279C Πλακόστρωτο Ελιάς, 6 Βρύσες & WC!",
      safety: "\uD83D\uDEB0 Κλείνουμε καλά τη βρύση μόλις πιούμε νερό για να μη γλιστράει το πλακόστρωτο!"
    },
    {
      cx: 932, cy: 256, steps: 90,
      pts: [[958, 632], [1050, 632], [1048, 574], [956, 548], [956, 286], [932, 268]],
      walk: "\uD83D\uDC63 Υπόγεια Διάβαση \u279C Αυλόπορτα \u279C Ζώνη για τα Πρωτάκια (Σκάμμα & Κουτσό)!",
      safety: "\uD83C\uDF3C Ιδανική γωνιά δίπλα στα πεύκα για ήρεμο παιχνίδι & κολατσιό!"
    },
    {
      cx: 516, cy: 467, steps: 120,
      pts: [[958, 632], [1050, 632], [1048, 574], [956, 548], [628, 548], [628, 467], [516, 467]],
      walk: "\uD83D\uDEE1\uFE0F Διαδρομή προς το Κεντρικό Γαλάζιο Γήπεδο (Σημείο Συγκέντρωσης Σεισμού)!",
      safety: "\uD83D\uDEE1\uFE0F Σε σεισμό βγαίνουμε ήρεμα σε σειρά με τον δάσκαλο στο ανοιχτό γαλάζιο κέντρο!"
    },
    {
      cx: 785, cy: 402, steps: 80,
      pts: [[958, 632], [1050, 632], [1048, 574], [956, 548], [956, 402], [785, 402]],
      walk: "\uD83D\uDC63 Υπόγεια Διάβαση \u279C Αυλόπορτα \u279C Κόκκινο Γήπεδο Μπάσκετ!",
      safety: "\uD83C\uDFC0 Πετάμε πάντα τα σκουπίδια από το κολατσιό στους 3 πράσινους κάδους δίπλα!"
    },
    {
      cx: 287, cy: 428, steps: 165,
      pts: [[958, 632], [1050, 632], [1048, 574], [956, 548], [628, 548], [628, 338], [424, 338], [424, 428], [287, 428]],
      walk: "\uD83D\uDC63 Υπόγεια Διάβαση \u279C Αυλόπορτα \u279C Γήπεδο Ποδοσφαίρου 5\u00D75!",
      safety: "\u26BD Παίζουμε ομαδικά και προσέχουμε τα μικρότερα παιδιά γύρω από το γήπεδο!"
    },
    {
      cx: 672, cy: 552, steps: 95,
      pts: [[958, 632], [1050, 632], [1048, 574], [956, 552], [672, 552]],
      walk: "\uD83D\uDC63 Υπόγεια Διάβαση \u279C Αυλόπορτα \u279C Σκιερός Περίπατος Παρτεριού Δέντρων!",
      safety: "\uD83C\uDF33 Απολαμβάνουμε τη σκιά και προστατεύουμε τα δέντρα και τα λουλούδια της αυλής!"
    }
  ];

  /* =========================================================================
     ΚΑΤΑΣΤΑΣΗ ΕΦΑΡΜΟΓΗΣ, ΑΠΟΘΗΚΕΥΣΗ ΕΞΕΡΕΥΝΗΣΗΣ (15 ΣΗΜΕΙΑ) & SCROLL-LOCK
     ========================================================================= */
  var allExpKeys = ["spot0", "spot1", "spot2", "spot3", "spot4", "spot5", "spot6", "spot7", "spot8", "spot9", "spot10", "spot11", "spot12", "spot13", "spot14"];
  var exploredMap = {};
  var gamesWon = {};
  try {
    var svE = JSON.parse(localStorage.getItem("psch_explored_15") || "null");
    if (svE && typeof svE === "object") exploredMap = svE;
    var svW = JSON.parse(localStorage.getItem("psch_games_won") || "null");
    if (svW && typeof svW === "object") gamesWon = svW;
  } catch (e) {}

  var activeSpotIdx = -1;
  var tourActiveSpotIdx = -1;
  var quakePinned = false;
  var canopiesOn = true;
  var isMapZoomed = false;
  var streetZoomOn = true;
  var histMapZoom = false;
  var ignorePopCount = 0;
  var safeBackTimer = 0;
  var mapModalBg = null;
  var mapPlaceholder = null;
  var lastMapFocusEl = null;
  var mapZoomOpenedAt = 0;

 var lastTargetX = 958;
  var lastTargetY = 632;
  var walkAnimRaf = null;
  var activeWalkSnap = null;
  var mapScrollAbort = false;
  var walkDimsDirty = true;
  var cachedScW = 0, cachedCW = 0, cachedScH = 0, cachedCH = 0;
  var curWalkerFlip = 1;

  var tourTimer = null;
  var isTourRunning = false;
  var curTourStage = -1;

  var ownScrollLocked = false;
  var savedOverflow = "";
  var savedPadRight = "";

  function lockPageScroll() {
    document.body.classList.add("psch-overlay-open");
    if (ownScrollLocked) return;
    var sbw = window.innerWidth - document.documentElement.clientWidth;
    savedPadRight = document.body.style.paddingRight || "";
    if (sbw > 0) {
      var curP = parseFloat(window.getComputedStyle(document.body).paddingRight) || 0;
      document.body.style.paddingRight = (curP + sbw) + "px";
    }
    var sc = document.scrollingElement || document.documentElement;
    savedOverflow = sc.style.overflow || "";
    sc.style.overflow = "hidden";
    ownScrollLocked = true;
  }

  function unlockPageScroll() {
    if (isMapZoomed) return;
    document.body.classList.remove("psch-overlay-open");
    if (!ownScrollLocked) return;
    var sc = document.scrollingElement || document.documentElement;
    sc.style.overflow = savedOverflow;
    document.body.style.paddingRight = savedPadRight;
    ownScrollLocked = false;
  }

 function safeBack() {
    ignorePopCount++;
    if (safeBackTimer) clearTimeout(safeBackTimer);
    safeBackTimer = setTimeout(function() { safeBackTimer = 0; ignorePopCount = 0; }, 450);
    try { window.history.back(); } catch (e) { ignorePopCount = Math.max(0, ignorePopCount - 1); }
  }

  function runAfterBack(didBack, fn) {
    if (!didBack) { requestAnimationFrame(fn); return; }
    var done = false;
    var finish = function(fromTimeout) {
      if (!fromTimeout && ignorePopCount > 0) return;
      if (done) return;
      done = true;
      window.removeEventListener("popstate", onPop);
      requestAnimationFrame(function() { requestAnimationFrame(fn); });
    };
    var onPop = function() { finish(false); };
    window.addEventListener("popstate", onPop);
    setTimeout(function() { finish(true); }, 240);
  }

  try {
    if (window.history.state && window.history.state.pschMapZoom) {
      var cSt = Object.assign({}, window.history.state);
      delete cSt.pschMapZoom;
      window.history.replaceState(Object.keys(cSt).length ? cSt : null, "", window.location.href);
    }
  } catch (e) {}

  /* =========================================================================
     ΧΕΙΡΙΣΜΟΣ ΑΦΗΣ (DRAG-SCROLL, SWIPE & ΚΟΝΤΙΝΟ ΕΥΡΕΤΗΡΙΟ HOTSPOTS)
     ========================================================================= */
 var lastTouchTs = 0;
  viewportEl.addEventListener("touchstart", function() { lastTouchTs = performance.now(); }, { passive: true });
  function bindDragScroll(scEl, onDragStart) {
    if (!scEl || scEl._pschDrag) return;
    scEl._pschDrag = true;
    var down = false, dragged = false, sx = 0, sy = 0, sl = 0, st = 0, supUntil = 0;
    var onMove = function(e) {
      if (!down) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!dragged) {
        if (Math.abs(dx) < 5 && Math.abs(dy) < 5) return;
        dragged = true;
        scEl.classList.add("psch-is-dragging");
        if (onDragStart) onDragStart();
      }
      if (e.cancelable) e.preventDefault();
      scEl.scrollLeft = sl - dx;
      scEl.scrollTop = st - dy;
    };
    var onUp = function() {
      if (!down) return;
      down = false;
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      scEl.classList.remove("psch-is-dragging");
      if (dragged) { supUntil = performance.now() + 140; dragged = false; }
    };
    scEl.addEventListener("mousedown", function(e) {
      if (e.button !== 0 || performance.now() - lastTouchTs < 600) return;
      if (scEl.scrollWidth <= scEl.clientWidth + 2 && scEl.scrollHeight <= scEl.clientHeight + 2) return;
      down = true; dragged = false;
      sx = e.clientX; sy = e.clientY; sl = scEl.scrollLeft; st = scEl.scrollTop;
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    });
    scEl.addEventListener("click", function(e) {
      if (performance.now() < supUntil) { supUntil = 0; e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  function bindSwipe(el, onLeft, onRight) {
    if (!el) return;
    var sx = 0, sy = 0, lx = 0, ly = 0, multi = false, ignore = false, lock = 0, supUntil = 0;
    el.addEventListener("touchstart", function(e) {
      if (!e.touches || e.touches.length > 1 || isPinchZoomed()) { multi = true; lock = 0; return; }
      var t = e.target;
      ignore = !!(t && t.closest && t.closest("button, a, input, .psch-chips-row"));
      multi = false; lock = 0;
      sx = lx = e.touches[0].clientX; sy = ly = e.touches[0].clientY;
    }, { passive: true });
    el.addEventListener("touchmove", function(e) {
      if (!e.touches || e.touches.length > 1 || isPinchZoomed()) { multi = true; lock = 0; return; }
      if (multi || ignore) return;
      lx = e.touches[0].clientX; ly = e.touches[0].clientY;
      var dx = Math.abs(lx - sx), dy = Math.abs(ly - sy);
      if (lock === 0) {
        if (dy >= 7 && dy > dx * 1.05) lock = -1;
        else if (dx >= 7 && dx > dy * 1.15) lock = 1;
      }
      if (lock === 1 && e.cancelable) e.preventDefault();
    }, { passive: false });
    el.addEventListener("touchend", function(e) {
      if (e.touches && e.touches.length > 0) { multi = true; lock = 0; return; }
      if (multi || ignore || lock === -1 || isPinchZoomed()) { multi = false; lock = 0; return; }
      var ch = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0] : null;
      var dx = (ch ? ch.clientX : lx) - sx, dy = (ch ? ch.clientY : ly) - sy;
      lock = 0;
      if (Math.abs(dx) >= 32 && Math.abs(dx) > Math.abs(dy) * 1.1) {
        supUntil = performance.now() + 300;
        if (dx < 0 && onLeft) onLeft();
        else if (dx > 0 && onRight) onRight();
      }
    }, { passive: true });
    el.addEventListener("click", function(e) {
      if (performance.now() < supUntil) { supUntil = 0; e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  function findClosestNode(clientX, clientY, maxDist) {
    if (!mapNodes || !mapNodes.length || (!clientX && !clientY)) return null;
    var sr = svgEl.getBoundingClientRect();
    if (!sr.width || !sr.height) return null;
    var sc = Math.min(sr.width / 1200, sr.height / 680);
    var ox = sr.left + (sr.width - 1200 * sc) * 0.5;
    var oy = sr.top + (sr.height - 680 * sc) * 0.5;
    var best = null, bestD2 = maxDist * maxDist;
    for (var i = 0; i < mapNodes.length; i++) {
      var nd = mapNodes[i];
      var pt = nd._pt;
      if (!pt) {
        var c = nd.querySelector("circle");
        pt = nd._pt = c ? [parseFloat(c.getAttribute("cx")) || 0, parseFloat(c.getAttribute("cy")) || 0] : [0, 0];
      }
      var dx = clientX - (ox + pt[0] * sc), dy = clientY - (oy + pt[1] * sc);
      var d2 = dx * dx + dy * dy;
      if (d2 <= bestD2) { bestD2 = d2; best = nd; }
    }
    return best;
  }

  /* =========================================================================
     ΚΙΝΗΣΗ ΜΑΘΗΤΗ (ΠΑΙΔΙΚΑ ΒΗΜΑΤΑ), ΕΦΕ SVG & ΜΠΑΡΑ ΚΑΤΑΣΤΑΣΗΣ
     ========================================================================= */
  function syncSvgFx() {
    svgEl.classList.toggle("is-quake-pinned", quakePinned);
    if (quakeBtn) {
      quakeBtn.classList.toggle("is-active", quakePinned);
      quakeBtn.setAttribute("aria-pressed", quakePinned ? "true" : "false");
    }
    var fx = "";
    if (!detActive) {
      var sp = activeSpotIdx !== -1 ? activeSpotIdx : tourActiveSpotIdx;
      if (sp >= 0 && spotsData[sp]) fx = spotsData[sp].fx || "";
    }
    if (fx) svgEl.setAttribute("data-psch-fx", fx);
    else svgEl.removeAttribute("data-psch-fx");

    mapNodes.forEach(function(nd) {
      var si = Number(nd.getAttribute("data-psch-spot"));
      nd.classList.toggle("is-active", !detActive && (si === activeSpotIdx || si === tourActiveSpotIdx));
    });
  }

  function scrollZoomedTo(svgX, svgY, smooth) {
    if (!isMapZoomed) return;
    var sw = viewportEl.scrollWidth, cw = viewportEl.clientWidth;
    var sh = viewportEl.scrollHeight, ch = viewportEl.clientHeight;
    if (sw <= cw + 4 && sh <= ch + 4) return;
    var tx = sw > cw + 4 ? Math.max(0, Math.min(sw - cw, Math.round((svgX / 1200) * sw - cw / 2))) : 0;
    var ty = sh > ch + 4 ? Math.max(0, Math.min(sh - ch, Math.round((svgY / 680) * sh - ch / 2))) : 0;
    if (smooth && viewportEl.scrollTo) {
      try { viewportEl.scrollTo({ left: tx, top: ty, behavior: "smooth" }); return; } catch (e) {}
    }
    viewportEl.scrollLeft = tx;
    viewportEl.scrollTop = ty;
  }

  function setWalkerPos(x, y, flipSign) {
    if (!walkerEl) return;
    walkerEl.style.transform = "translate(" + x.toFixed(1) + "px," + y.toFixed(1) + "px)";
    if (flipSign && flipSign !== curWalkerFlip && walkerFlipEl) {
      curWalkerFlip = flipSign;
      walkerFlipEl.setAttribute("transform", flipSign < 0 ? "scale(-1,1)" : "scale(1,1)");
    }
  }

var walkLayerEl = document.getElementById("pschWalkLayer");
  var pulseToggle = false;
  var walkPt = { x: 0, y: 0, dx: 0 };
  if (pulseRingEl) {
    pulseRingEl.addEventListener("animationend", function() {
      pulseRingEl.classList.remove("is-pulsing-a", "is-pulsing-b");
    });
  }

  function stopWalkAnim(snapToEnd) {
    if (walkAnimRaf) { cancelAnimationFrame(walkAnimRaf); walkAnimRaf = null; }
    if (walkerEl) walkerEl.classList.remove("is-walking");
    if (walkLayerEl) walkLayerEl.classList.remove("is-walking");
    var snap = activeWalkSnap;
    activeWalkSnap = null;
    if (snapToEnd && typeof snap === "function") snap();
  }
  function runMapWalk(cfg) {
    stopWalkAnim(false);
    syncSvgFx();
    mapScrollAbort = false;
    walkDimsDirty = true;
    if (typeof cfg.camX === "number") lastTargetX = cfg.camX;
    else if (typeof cfg.cx === "number") lastTargetX = cfg.cx;
    if (typeof cfg.camY === "number") lastTargetY = cfg.camY;
    else if (typeof cfg.cy === "number") lastTargetY = cfg.cy;

    var pts = cfg.pts || [[958, 632]];
    var strokeCol = cfg.isQuake ? "#059669" : "#f59e0b";
    if (walkLineEl) walkLineEl.setAttribute("stroke", strokeCol);
    if (walkBgEl) walkBgEl.setAttribute("stroke", strokeCol);

    if (pulseRingEl) {
      pulseRingEl.setAttribute("cx", String(cfg.cx));
      pulseRingEl.setAttribute("cy", String(cfg.cy));
      pulseRingEl.setAttribute("stroke", cfg.color || "#0284c7");
      pulseRingEl.style.display = "";
      pulseToggle = !pulseToggle;
      pulseRingEl.classList.remove(pulseToggle ? "is-pulsing-b" : "is-pulsing-a");
      pulseRingEl.classList.add(pulseToggle ? "is-pulsing-a" : "is-pulsing-b");
    }

    if (pts.length < 2) {
      if (walkBgEl) walkBgEl.setAttribute("d", "");
      if (walkLineEl) { walkLineEl.style.strokeDasharray = ""; walkLineEl.style.strokeDashoffset = ""; walkLineEl.setAttribute("d", ""); }
      if (walkerEl) {
        var wp0 = cfg.walkerPt || [958, 632];
        walkerEl.style.display = "";
        setWalkerPos(wp0[0], wp0[1], 1);
      }
      scrollZoomedTo(lastTargetX, lastTargetY, true);
      return;
    }

    var segs = [], totalLen = 0, fullD = "M " + pts[0][0] + "," + pts[0][1];
    for (var i = 0; i < pts.length - 1; i++) {
      var dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1];
      var len = Math.sqrt(dx * dx + dy * dy);
      segs.push({ x0: pts[i][0], y0: pts[i][1], dx: dx, dy: dy, len: len, start: totalLen });
      fullD += " L " + pts[i + 1][0] + "," + pts[i + 1][1];
      totalLen += len;
    }

    var stopDist = Math.max(0, totalLen - 22);
    var dur = cfg.dur || Math.min(3200, Math.max(1450, totalLen * 3.0));
    var dashLen = Math.ceil(totalLen) + 2;

    if (walkBgEl) walkBgEl.setAttribute("d", fullD);
    if (walkLineEl) {
      walkLineEl.setAttribute("d", fullD);
      walkLineEl.style.strokeDasharray = dashLen + " " + (dashLen + 16);
      walkLineEl.style.strokeDashoffset = String(dashLen);
    }
  if (walkLayerEl) walkLayerEl.classList.add("is-walking");
    if (walkerEl) {
      walkerEl.style.display = "";
      walkerEl.classList.add("is-walking");
    }

    var pointAt = function(d) {
      var cl = Math.max(0, Math.min(totalLen, d));
      for (var k = 0; k < segs.length; k++) {
        var sg = segs[k];
        if (cl <= sg.start + sg.len || k === segs.length - 1) {
          var u = sg.len > 0 ? Math.min(1, (cl - sg.start) / sg.len) : 1;
          walkPt.x = sg.x0 + sg.dx * u;
          walkPt.y = sg.y0 + sg.dy * u;
          walkPt.dx = sg.dx;
          return walkPt;
        }
      }
      walkPt.x = pts[pts.length - 1][0];
      walkPt.y = pts[pts.length - 1][1];
      walkPt.dx = 0;
      return walkPt;
    };

    var targetSteps = cfg.steps || 0;
    var stepBadge = document.getElementById("pschLiveStepBadge");

    activeWalkSnap = function() {
      if (walkBgEl) walkBgEl.setAttribute("d", "");
      if (walkLineEl) walkLineEl.style.strokeDashoffset = "0";
      if (walkerEl) walkerEl.classList.remove("is-walking");
      if (walkLayerEl) walkLayerEl.classList.remove("is-walking");
      var ep = pointAt(stopDist);
      setWalkerPos(ep.x, ep.y, Math.abs(ep.dx) > 1 ? (ep.dx > 0 ? -1 : 1) : 0);
      var bNow = document.getElementById("pschLiveStepBadge");
      if (bNow && targetSteps > 0) bNow.textContent = "\uD83D\uDC63 ~" + fmtNum(targetSteps) + " παιδικά βήματα";
    };

    var bobCycles = Math.max(6, Math.round(dur / 130) * 2);
    var t0 = performance.now();
    var minFrameMs = mobileVp ? 26 : 0;
    var lastFrameTs = 0;
    var lastVal = -1;
    var lastScL = -1, lastScT = -1;

    var frame = function(now) {
      var p = Math.min(1, (now - t0) / dur);
      if (p < 1 && minFrameMs && (now - lastFrameTs) < minFrameMs) {
        walkAnimRaf = requestAnimationFrame(frame);
        return;
      }
      lastFrameTs = now;

      var ease = 0.5 - 0.5 * Math.cos(Math.PI * p);
      var wp = pointAt(Math.min(ease * totalLen, stopDist));

      if (isMapZoomed && !mapScrollAbort && (walkDimsDirty || !cachedCW)) {
        cachedScW = viewportEl.scrollWidth; cachedCW = viewportEl.clientWidth;
        cachedScH = viewportEl.scrollHeight; cachedCH = viewportEl.clientHeight;
        walkDimsDirty = false;
      }

      if (walkLineEl) walkLineEl.style.strokeDashoffset = p >= 1 ? "0" : ((1 - ease) * dashLen).toFixed(1);
      if (p >= 1 && walkBgEl) walkBgEl.setAttribute("d", "");

      var bob = p < 1 ? Math.sin(p * Math.PI * bobCycles) * 2 : 0;
      setWalkerPos(wp.x, wp.y + bob, Math.abs(wp.dx) > 1 ? (wp.dx > 0 ? -1 : 1) : 0);

      if (isMapZoomed && !mapScrollAbort) {
        if (cachedScW > cachedCW + 4) {
          var fx = wp.x + ease * (lastTargetX - wp.x);
          var nextL = Math.max(0, Math.min(cachedScW - cachedCW, Math.round((fx / 1200) * cachedScW - cachedCW / 2)));
          if (nextL !== lastScL) { lastScL = nextL; viewportEl.scrollLeft = nextL; }
        }
        if (cachedScH > cachedCH + 4) {
          var fy = wp.y + ease * (lastTargetY - wp.y);
          var nextT = Math.max(0, Math.min(cachedScH - cachedCH, Math.round((fy / 680) * cachedScH - cachedCH / 2)));
          if (nextT !== lastScT) { lastScT = nextT; viewportEl.scrollTop = nextT; }
        }
      }

      if (!stepBadge || !stepBadge.isConnected) stepBadge = document.getElementById("pschLiveStepBadge");
      if (stepBadge && targetSteps > 0) {
        var cs = p >= 1 ? targetSteps : Math.max(5, Math.round((ease * targetSteps) / 5) * 5);
        if (cs !== lastVal) {
          lastVal = cs;
          stepBadge.textContent = "\uD83D\uDC63 ~" + fmtNum(cs) + " παιδικά βήματα";
        }
      }

    if (p < 1) walkAnimRaf = requestAnimationFrame(frame);
      else {
        walkAnimRaf = null;
        activeWalkSnap = null;
        if (walkerEl) walkerEl.classList.remove("is-walking");
        if (walkLayerEl) walkLayerEl.classList.remove("is-walking");
      }
    };
    walkAnimRaf = requestAnimationFrame(frame);
  }

  function setStatusBar(ico, msgHtml, walkMeta, showCardBtn, extraHtml, isQuakeTip) {
    if (!statusEl) return;
    if (!statusEl._refs) {
      statusEl.innerHTML =
        '<div class="psch-status-left">' +
          '<span class="psch-status-ico"></span>' +
          '<div class="psch-status-body">' +
            '<div class="psch-status-msg"></div>' +
            '<div class="psch-walk-meta" style="display:none">' +
              '<span class="psch-step-pill" id="pschLiveStepBadge"></span>' +
              '<span class="psch-tip-pill"></span>' +
            '</div>' +
            '<div class="psch-status-extra"></div>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="psch-goto-btn" style="display:none"></button>';
      var wm = statusEl.querySelector(".psch-walk-meta");
      statusEl._refs = {
        ico: statusEl.querySelector(".psch-status-ico"),
        msg: statusEl.querySelector(".psch-status-msg"),
        meta: wm,
        step: wm.children[0],
        tip: wm.children[1],
        extra: statusEl.querySelector(".psch-status-extra"),
        btn: statusEl.querySelector(".psch-goto-btn")
      };
    }
    var r = statusEl._refs;
    r.ico.textContent = ico || "\uD83C\uDF92";
    r.msg.innerHTML = msgHtml;
    if (walkMeta) {
      r.step.textContent = walkMeta.steps > 0 ? ("\uD83D\uDC63 ~" + fmtNum(walkMeta.steps) + " παιδικά βήματα") : "\uD83D\uDEB8 Αφετηρία: Υπόγεια Διάβαση (0 βήματα)";
      r.tip.className = "psch-tip-pill" + (isQuakeTip ? " psch-tip-pill--quake" : "");
      r.tip.textContent = walkMeta.safety || "";
      r.tip.style.display = walkMeta.safety ? "" : "none";
      r.meta.style.display = "";
    } else {
      r.meta.style.display = "none";
    }
    r.extra.innerHTML = extraHtml || "";
    if (showCardBtn) {
      r.btn.textContent = isMapZoomed ? "\uD83D\uDCD6 Δες την Κάρτα \u279C" : "\uD83D\uDCD6 Δες την Κάρτα \u2193";
      r.btn.style.display = "";
    } else {
      r.btn.style.display = "none";
    }
  }

  /* =========================================================================
     ΜΕΤΡΗΤΗΣ ΕΞΕΡΕΥΝΗΣΗΣ (0/12 ΣΗΜΕΙΑ) & PILLS
     ========================================================================= */
  var justCompletedAll = false;
  function syncExploredUI(showWin) {
    var badge = document.getElementById("pschExpBadge");
    var rst = document.getElementById("pschExpReset");
    var win = document.getElementById("pschExpWinBanner");
    var cnt = 0;
    for (var i = 0; i < allExpKeys.length; i++) if (exploredMap[allExpKeys[i]]) cnt++;
    var tot = allExpKeys.length;
    if (badge) {
      badge.textContent = (cnt === tot ? "\uD83C\uDFC6 " : "\uD83E\uDDED ") + "Εξερεύνησες " + cnt + "/" + tot + " σημεία" + (cnt === tot ? "!" : "");
      badge.classList.toggle("is-done", cnt === tot);
    }
    if (rst) rst.style.display = cnt > 0 ? "inline-block" : "none";
    if (win) {
      if (cnt < tot) win.classList.remove("is-vis");
      else if (showWin) win.classList.add("is-vis");
    }
    mapNodes.forEach(function(nd) {
      var spIdx = nd.getAttribute("data-psch-spot");
      var isExp = !!exploredMap["spot" + spIdx];
      var chk = nd.querySelector(".psch-node-check");
      if (isExp && !chk) {
        var circ = nd.querySelector("circle");
        if (circ) {
          var cx = parseFloat(circ.getAttribute("cx")) || 0;
          var cy = parseFloat(circ.getAttribute("cy")) || 0;
          var rad = parseFloat(circ.getAttribute("r")) || 19;
          var ns = "http://www.w3.org/2000/svg";
          chk = document.createElementNS(ns, "g");
          chk.setAttribute("class", "psch-node-check");
          chk.setAttribute("transform", "translate(" + (cx + rad * 0.72).toFixed(1) + "," + (cy - rad * 0.68).toFixed(1) + ")");
          chk.style.pointerEvents = "none";
          var bg = document.createElementNS(ns, "circle");
          bg.setAttribute("r", "7.5"); bg.setAttribute("fill", "#16a34a"); bg.setAttribute("stroke", "#fff"); bg.setAttribute("stroke-width", "2");
          var tk = document.createElementNS(ns, "path");
          tk.setAttribute("d", "M -3.2,0.2 L -0.8,2.5 L 3.4,-2.2");
          tk.setAttribute("fill", "none"); tk.setAttribute("stroke", "#fff"); tk.setAttribute("stroke-width", "2"); tk.setAttribute("stroke-linecap", "round");
          chk.appendChild(bg); chk.appendChild(tk); nd.appendChild(chk);
        }
      } else if (chk) {
        chk.style.display = isExp ? "" : "none";
      }
    });
  }

function markExplored(idx) {
    justCompletedAll = false;
    var k = "spot" + idx;
    if (allExpKeys.indexOf(k) === -1 || exploredMap[k]) return;
    exploredMap[k] = true;
    try { localStorage.setItem("psch_explored_15", JSON.stringify(exploredMap)); } catch (e) {}
    var done = allExpKeys.every(function(ek) { return !!exploredMap[ek]; });
    justCompletedAll = done;
    syncExploredUI(done);
  }

  if (pillsListEl) {
    pillsListEl.innerHTML = spotsData.map(function(s, i) {
      return '<li data-psch-pill="' + i + '" role="button" tabindex="0" aria-expanded="false" title="' + s.title + '">' + s.pill + '</li>';
    }).join("");
  }
  var pillEls = pillsListEl ? pillsListEl.querySelectorAll("li[data-psch-pill]") : [];

  function updatePillsActive(idx) {
    pillEls.forEach(function(li) {
      var cur = Number(li.getAttribute("data-psch-pill")) === idx;
      li.classList.toggle("is-active", cur);
      li.setAttribute("aria-expanded", cur ? "true" : "false");
      if (cur && spotsData[idx]) li.style.setProperty("--psch-accent", spotsData[idx].accent);
    });
  }

  /* =========================================================================
     ΣΥΓΧΡΟΝΙΣΜΟΣ ΧΑΡΤΗ & ΑΝΟΙΓΜΑ ΑΝΑΛΥΤΙΚΩΝ ΚΑΡΤΩΝ
     ========================================================================= */
  function syncMapToSpot(spotIdx, skipMark) {
    stopTour(true);
    tourActiveSpotIdx = -1;
    if (spotIdx < 0 || !spotMapMeta[spotIdx]) {
      stopWalkAnim(false);
      syncSvgFx();
    lastTargetX = 958; lastTargetY = 632;
      if (walkBgEl) walkBgEl.setAttribute("d", "");
      if (walkLineEl) walkLineEl.setAttribute("d", "");
      if (pulseRingEl) pulseRingEl.style.display = "none";
   if (walkerEl) { walkerEl.style.display = ""; setWalkerPos(958, 632, 1); }
      if (quakePinned) {
        setStatusBar(
          "\uD83D\uDEE1\uFE0F",
          "<strong>Σχέδιο Ασφαλείας Σεισμού:</strong> Οι 2 πράσινες γραμμές δείχνουν πώς βγαίνουμε ήρεμα από την Κεντρική Πόρτα & το Γυμναστήριο στο <strong>Κεντρικό Γαλάζιο Γήπεδο</strong>!",
          { steps: 120, safety: "1. Κάτω απ' το θρανίο \u2022 2. Σε σειρά με τον δάσκαλο \u2022 3. Στο γαλάζιο κέντρο της αυλής!" },
          false, "", true
        );
      } else {
        setStatusBar(
          "\uD83C\uDF92",
          "<strong>Καλωσήρθες στο Σχολείο μας!</strong> Πάτησε στην <strong>Υπόγεια Διάβαση</strong>, στις αίθουσες ή ξεκίνα την «Ξενάγηση για τα Πρωτάκια»!",
          null, false, ""
        );
      }
      return;
    }

    if (!skipMark) markExplored(spotIdx);
    var sp = spotsData[spotIdx];
    var sm = spotMapMeta[spotIdx];
    setStatusBar(sp.icon, "<strong>" + sp.title + ":</strong> " + sm.walk, sm, true, "", !!sp.isQuakeSpot);
    runMapWalk({
      cx: sm.cx, cy: sm.cy, camX: sm.camX, camY: sm.camY, color: sp.accent,
      steps: sm.steps, pts: sm.pts, walkerPt: sm.walkerPt, isQuake: !!sp.isQuakeSpot
    });
  }

  function closeSpotCard(skipMapReset, restorePillFocus) {
    var prev = activeSpotIdx;
    activeSpotIdx = -1;
    if (stageEl) stageEl.innerHTML = "";
    updatePillsActive(-1);
    if (!skipMapReset) syncMapToSpot(-1, true);
    if (restorePillFocus && prev >= 0 && pillEls[prev] && pillEls[prev].focus) {
      try { pillEls[prev].focus({ preventScroll: true }); } catch (e) { pillEls[prev].focus(); }
    }
  }

  function openSpotCard(idx, shouldScroll) {
    if (detActive || isDetBoxOpen()) stopDetective(false, true);
    var cl = (idx + spotsData.length) % spotsData.length;
    if (cl === activeSpotIdx && shouldScroll && stageEl) {
      var r = stageEl.getBoundingClientRect();
      if (r.height > 0 && r.top < window.innerHeight - 60 && r.bottom > 60) {
        closeSpotCard(false, false);
      } else {
        stageEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }

    activeSpotIdx = cl;
    var sp = spotsData[cl];
    var sm = spotMapMeta[cl];
    updatePillsActive(cl);
    syncMapToSpot(cl, false);

    if (!stageEl) return;
    var msHtml = sp.milestones.map(function(m, mi) {
      var isLast = mi === sp.milestones.length - 1;
      return (mi > 0 ? '<span class="psch-ms-arr" aria-hidden="true">\u279C</span>' : '') +
        '<span class="psch-ms-step' + (isLast ? ' is-now' : '') + '">' + m + '</span>';
    }).join("");
    var tagsHtml = sp.tags.map(function(t) { return '<span class="psch-tag">' + t + '</span>'; }).join("");
    var mapBtnLbl = cl === 0
      ? "\uD83D\uDCCD Δες την Υπόγεια Διάβαση στον Χάρτη \u2191"
      : "\uD83D\uDCCD Δες τη διαδρομή (~" + fmtNum(sm.steps) + " παιδικά βήματα) στον Χάρτη \u2191";

    var extraBtns = "";
 if (sp.isQuakeSpot) {
      extraBtns += '<button type="button" class="psch-action-btn psch-action-btn--alt" id="pschCardPinQuakeBtn">' +
        (quakePinned ? '\uD83D\uDEE1\uFE0F Απόκρυψη Γραμμών Σεισμού' : '\uD83D\uDEE1\uFE0F Κράτα Ανοιχτές τις Διαδρομές Εξόδου στον Χάρτη \u2191') + '</button>';
    }
    if (cl === 3 && SCHOOL_CONFIG.libraryUrl) {
      extraBtns += '<a class="psch-action-btn psch-action-btn--alt" href="' + SCHOOL_CONFIG.libraryUrl + '" target="_blank" rel="noopener">\uD83D\uDCD6 Άνοιξε την Ψηφιακή Βιβλιοθήκη \u279C</a>';
    }

    var prevFocusId = stageEl.contains(document.activeElement) ? (document.activeElement.id || "pschNextBtn") : "";
    stageEl.innerHTML =
      '<div class="psch-spot-card" style="--psch-accent:' + sp.accent + ';--psch-border:' + sp.border + ';--psch-soft:' + sp.soft + '">' +
        '<div class="psch-card-top">' +
          '<div class="psch-top-badges">' +
            '<span class="psch-badge">' + sp.badge + '</span>' +
            '<span class="psch-reassure-pill">' + sp.reassure + '</span>' +
          '</div>' +
          '<button type="button" class="psch-icon-close" id="pschCardCloseBtn" title="Κλείσιμο">\u2715</button>' +
        '</div>' +
        '<div class="psch-title-row">' +
          '<span class="psch-big-icon">' + sp.icon + '</span>' +
          '<h4 class="psch-card-title">' + sp.title + '</h4>' +
        '</div>' +
        '<div class="psch-milestones"><span class="psch-ms-lbl">\uD83D\uDC63 Βήμα-Βήμα:</span>' + msHtml + '</div>' +
        '<p class="psch-story">' + sp.story + '</p>' +
        '<div class="psch-tags">' + tagsHtml + '</div>' +
        '<div class="psch-parent-tip">' + sp.tip + '</div>' +
        '<div class="psch-card-actions">' +
          '<button type="button" class="psch-action-btn" id="pschShowOnMapBtn">' + mapBtnLbl + '</button>' +
          extraBtns +
        '</div>' +
        '<div class="psch-nav">' +
          '<button type="button" class="psch-nav-btn" id="pschPrevBtn">\u2B05\uFE0F Προηγούμενο</button>' +
          '<span class="psch-count">Σημείο ' + (cl + 1) + ' από ' + spotsData.length + '</span>' +
          '<button type="button" class="psch-nav-btn" id="pschNextBtn">Επόμενο \u27A1\uFE0F</button>' +
        '</div>' +
      '</div>';

    if (prevFocusId) {
      var nf = document.getElementById(prevFocusId) || document.getElementById("pschNextBtn");
      if (nf && nf.focus) { try { nf.focus({ preventScroll: true }); } catch (err) { nf.focus(); } }
    }

    var wonNow = justCompletedAll;
    justCompletedAll = false;
    if (shouldScroll) {
      requestAnimationFrame(function() {
        if (wonNow) {
          var wb = document.getElementById("pschExpWinBanner");
          if (wb && wb.classList.contains("is-vis")) { wb.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
        }
        var cr = stageEl.getBoundingClientRect();
        if (cr.bottom > window.innerHeight || cr.top < 0) {
          stageEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
    }
  }

  /* =========================================================================
     ΞΕΝΑΓΗΣΗ ΠΡΩΤΗΣ ΜΕΡΑΣ ΓΙΑ ΠΡΩΤΑΚΙΑ (7 ΣΤΑΘΜΟΙ ΑΠΟ ΤΗΝ ΥΠΟΓΕΙΑ ΔΙΑΒΑΣΗ)
     ========================================================================= */
var tourStages = [
    { spotIdx: 0, dur: 0, lbl: "1. \uD83D\uDEB8 Υπόγεια Διάβαση", msg: "<strong>Στάση 1/7 \u2022 Υπόγεια Διάβαση:</strong> Βγαίνουμε με ασφάλεια από το υπόγειο τούνελ στο πεζοδρόμιο του σχολείου, χωρίς αυτοκίνητα!", pts: [[958, 632]], walkerPt: [958, 632] },
    { spotIdx: 1, dur: 1200, lbl: "2. \uD83D\uDEAA Αυλόπορτα", msg: "<strong>Στάση 2/7 \u2022 Κίτρινη Αυλόπορτα:</strong> Λίγα βήματα δεξιά και περνάμε από την κίτρινη αυλόπορτα μέσα στην αυλή μας!", pts: [[958, 632], [1050, 632], [1048, 574]] },
    { spotIdx: 2, dur: 2200, lbl: "3. \uD83C\uDFDB\uFE0F Κεντρική Είσοδος", msg: "<strong>Στάση 3/7 \u2022 Κεντρική Είσοδος:</strong> Από το χαγιάτι μπαίνουμε στις αίθουσες, στο Κυλικείο (αριστερά), στα Γραφεία (δεξιά) και ανεβαίνουμε στον 1ο όροφο!", pts: [[1048, 594], [1048, 574], [956, 548], [628, 548], [628, 272], [598, 252]] },
    { spotIdx: 3, dur: 0, lbl: "4. \uD83D\uDCDA 1ος Όροφος", msg: "<strong>Στάση 4/7 \u2022 1ος Όροφος (Βιβλιοθήκη, Πληροφορική, Εκδηλώσεις & Εικαστικά):</strong> Από την Κεντρική Είσοδο ανεβαίνουμε στον 1ο όροφο!", pts: [[616, 264]], walkerPt: [616, 264] },
    { spotIdx: 5, dur: 1700, lbl: "5. \uD83E\uDD38 Γυμναστήριο", msg: "<strong>Στάση 5/7 \u2022 Κλειστό Γυμναστήριο:</strong> Στη δυτική πέτρινη πτέρυγα με την πράσινη πόρτα κάνουμε γυμναστική και γιορτές!", pts: [[616, 264], [616, 272], [352, 272], [316, 238]] },
    { spotIdx: 9, dur: 1400, lbl: "6. \uD83D\uDEB0 Βρύσες & WC", msg: "<strong>Στάση 6/7 \u2022 Βρύσες & Τουαλέτες:</strong> Δίπλα στην ελιά βρίσκονται οι 6 βρύσες για νερό και οι 3 πόρτες των WC!", pts: [[330, 250], [186, 250], [186, 178]] },
    { spotIdx: 11, dur: 2200, lbl: "7. \uD83D\uDEE1\uFE0F Σεισμός", msg: "<strong>Στάση 7/7 \u2022 Σημείο Συγκέντρωσης Σεισμού:</strong> Και στο ανοιχτό γαλάζιο γήπεδο στο κέντρο μαζευόμαστε ήρεμα με τον δάσκαλό μας!", pts: [[186, 198], [186, 250], [344, 250], [356, 272], [628, 272], [628, 467], [516, 467]] }
  ];

  function stopTour(resetStage) {
    if (tourTimer) { clearTimeout(tourTimer); tourTimer = null; }
    isTourRunning = false;
    if (resetStage) curTourStage = -1;
    var tBtn = document.getElementById("pschTourBtn");
    if (tBtn) {
      tBtn.classList.remove("is-playing");
      tBtn.textContent = curTourStage !== -1 ? "\uD83D\uDD04 Ξαναδές Ξενάγηση!" : "\uD83C\uDF92 Ξενάγηση για τα Πρωτάκια!";
    }
  }

  function showTourStage(sIdx) {
    var st = tourStages[sIdx];
    if (!st) return;
    curTourStage = sIdx;
    activeSpotIdx = -1;
    tourActiveSpotIdx = st.spotIdx;
    if (stageEl) stageEl.innerHTML = "";
    updatePillsActive(-1);
    markExplored(st.spotIdx);
    justCompletedAll = false;
    var sp = spotsData[st.spotIdx];
    var sm = spotMapMeta[st.spotIdx];
    var chips = '<div class="psch-chips-row">' + tourStages.map(function(ts, i) {
      return '<button type="button" class="psch-step-chip' + (i === sIdx ? ' is-active' : '') + '" data-psch-tstep="' + i + '">' + ts.lbl + '</button>';
    }).join("") + '</div>';
  setStatusBar(sp.icon, st.msg, sm, true, chips, !!sp.isQuakeSpot);
    runMapWalk({
      dur: st.dur || 900, cx: sm.cx, cy: sm.cy, camX: sm.camX, camY: sm.camY, color: sp.accent,
      steps: sm.steps, pts: st.pts, walkerPt: st.walkerPt, isQuake: !!sp.isQuakeSpot
    });
  }

  function startTour() {
    if (detActive || isDetBoxOpen()) stopDetective(false, true);
    stopTour(true);
    isTourRunning = true;
    var tBtn = document.getElementById("pschTourBtn");
    if (tBtn) { tBtn.classList.add("is-playing"); tBtn.textContent = "\u23F9\uFE0F Σταμάτα Ξενάγηση"; }
    var next = function(i) {
      if (!isTourRunning || i >= tourStages.length) return;
      showTourStage(i);
      var waitMs = (tourStages[i].dur || 1100) + 2700;
      if (i < tourStages.length - 1) {
        tourTimer = setTimeout(function() { next(i + 1); }, waitMs);
      } else {
        tourTimer = setTimeout(function() {
          if (!isTourRunning) return;
          stopTour(false);
        }, waitMs);
      }
    };
    next(0);
  }

  /* =========================================================================
     ΚΟΥΙΖ «ΝΤΕΤΕΚΤΙΒ ΣΧΟΛΕΙΟΥ!» (ΜΕ ΤΙΣ ΣΩΣΤΕΣ ΑΙΘΟΥΣΕΣ, ΓΥΜΝΑΣΤΗΡΙΟ & ΔΙΑΒΑΣΗ)
     ========================================================================= */
 var detPool = [
    { spotIdx: 0, cx: 911, cy: 632, q: "\uD83D\uDEB8 Γρίφος: Από ποιο ασφαλές πέρασμα κάτω από τον δρόμο φτάνουν οι μαθητές στο πεζοδρόμιο του σχολείου χωρίς αυτοκίνητα;", note: "Από την Υπόγεια Διάβαση στο μπροστινό πεζοδρόμιο!" },
    { spotIdx: 1, cx: 1048, cy: 574, q: "\uD83D\uDEAA Γρίφος: Από ποια γωνία με δύο πόρτες και εξωτερικό πίνακα ανακοινώσεων μπαίνουμε στην αυλή;", note: "Από τις Αυλόπορτες στη νοτιοανατολική γωνία!" },
    { spotIdx: 2, cx: 598, cy: 244, q: "\uD83C\uDFDB\uFE0F Γρίφος: Πού βρίσκεται το κεραμοσκεπές χαγιάτι με τα 4 σκαλοπάτια και τη σημαία, απ' όπου μπαίνουμε για όλες τις εσωτερικές αίθουσες;", note: "Στην Κεντρική Είσοδο του πέτρινου διδακτηρίου!" },
    { spotIdx: 3, cx: 598, cy: 147, q: "\uD83D\uDCDA Γρίφος: Πού βρίσκεται στον 1ο όροφο η Σχολική Βιβλιοθήκη απ' όπου δανειζόμαστε εικονογραφημένα παραμύθια;", note: "Στον 1ο όροφο του κεντρικού κτιρίου, ακριβώς πάνω από την Κεντρική Είσοδο!" },
    { spotIdx: 4, cx: 712, cy: 142, q: "\uD83D\uDCBB Γρίφος: Πού βρίσκεται στον 1ο όροφο η Αίθουσα Πληροφορικής με τους υπολογιστές μας (δεξιά από τη Βιβλιοθήκη);", note: "Στον 1ο όροφο του κεντρικού κτιρίου — μπαίνουμε από την Κεντρική Είσοδο!" },
    { spotIdx: 5, cx: 316, cy: 234, q: "\uD83E\uDD38 Γρίφος: Πού βρίσκεται το κλειστό Γυμναστήριο του σχολείου μας όπου αθλούμαστε όταν βρέχει;", note: "Στη δυτική πέτρινη πτέρυγα, πάνω από το γήπεδο ποδοσφαίρου!" },
    { spotIdx: 6, cx: 952, cy: 158, q: "\uD83D\uDCCB Γρίφος: Πού βρίσκονται στο ισόγειο τα Γραφεία της Διεύθυνσης και των Δασκάλων μας (όπου πηγαίνουμε από την Κεντρική Είσοδο);", note: "Στο ισόγειο της λευκής ανατολικής πτέρυγας (μπαίνουμε από την Κεντρική Είσοδο και προχωράμε δεξιά)!" },
  { spotIdx: 7, cx: 1036, cy: 96, q: "\uD83C\uDFAD Γρίφος: Πού βρίσκεται στον 1ο όροφο η Αίθουσα Εκδηλώσεων, που έχει ακριβώς δίπλα της και την Αίθουσα Εικαστικών;", note: "Στον 1ο όροφο της ανατολικής πτέρυγας, πάνω από τα Γραφεία (μπαίνουμε από την Κεντρική Είσοδο)!" },
    { spotIdx: 8, cx: 438, cy: 156, q: "\uD83E\uDD6A Γρίφος: Πού βρίσκεται στο ισόγειο το Κυλικείο μας, όπου φτάνουμε μπαίνοντας από την Κεντρική Είσοδο, προχωρώντας μέσα και στρίβοντας αριστερά;", note: "Στο ισόγειο του κεντρικού κτιρίου (μπαίνουμε από την Κεντρική Είσοδο και στρίβουμε αριστερά)!" },
    { spotIdx: 9, cx: 186, cy: 174, q: "\uD83D\uDEB0 Γρίφος: Πού πηγαίνουμε στο διάλειμμα (δίπλα στην ελιά!) για να πιούμε νερό από τις 6 βρύσες και να βρούμε τα WC;", note: "Στο πάνω-αριστερό πλακόστρωτο με τις 6 βρύσες και τις 3 πόρτες!" },
    { spotIdx: 10, cx: 932, cy: 256, q: "\uD83C\uDF3C Γρίφος: Πού βρίσκεται το σκάμμα με την άμμο για ήρεμο παιχνίδι δίπλα στα δύο ψηλά πεύκα;", note: "Στη Ζώνη για τα Πρωτάκια, μπροστά στη λευκή πτέρυγα!" },
    { spotIdx: 11, cx: 516, cy: 467, q: "\uD83D\uDEE1\uFE0F Γρίφος: Πού συγκεντρωνόμαστε όλοι ήρεμα και με ασφάλεια αν κάνουμε άσκηση σεισμού, μακριά από κτίρια και τζάμια;", note: "Στο Κεντρικό Γαλάζιο Γήπεδο στη μέση της αυλής!" },
    { spotIdx: 12, cx: 785, cy: 402, q: "\uD83C\uDFC0 Γρίφος: Ποιο γήπεδο έχει κόκκινο χρώμα και δύο μπασκέτες;", note: "Το Γήπεδο Μπάσκετ στη δεξιά πλευρά της αυλής!" },
    { spotIdx: 13, cx: 287, cy: 428, q: "\u26BD Γρίφος: Ποιο γήπεδο έχει δύο λευκά τέρματα με δίχτυα και ψηλό προστατευτικό πλέγμα;", note: "Το Γήπεδο Ποδοσφαίρου 5\u00D75 στην αριστερή πλευρά!" },
    { spotIdx: 14, cx: 672, cy: 552, q: "\uD83C\uDF33 Γρίφος: Πού απλώνεται το μακρύ ενιαίο παρτέρι με χώμα και δέντρα που φτάνει μέχρι την κίτρινη αυλόπορτα;", note: "Στη Δεντροστοιχία της μπροστινής περίφραξης!" }
  ];

  var detActive = false, detWaiting = false, detRound = 0, detDeck = [], detWrongT = 0;

  function shuffleArr(a) {
    var c = a.slice();
    for (var i = c.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = c[i]; c[i] = c[j]; c[j] = t; }
    return c;
  }
  function isDetBoxOpen() {
    var stg = document.getElementById("pschQuizStage");
    return !!(stg && stg.style.display === "block");
  }
  function syncDetBtnText() {
    var b = document.getElementById("pschDetectiveBtn");
    if (b && !isDetBoxOpen()) b.textContent = "\uD83D\uDD75\uFE0F Ντετέκτιβ Σχολείου!" + (gamesWon.det ? " \uD83C\uDFC6" : "");
  }
  function clearDetWrong() {
    if (detWrongT) { clearTimeout(detWrongT); detWrongT = 0; }
    svgEl.querySelectorAll(".is-det-wrong").forEach(function(el) { el.classList.remove("is-det-wrong"); });
  }
  function compassHint(x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1;
    if (Math.abs(dx) >= Math.abs(dy) * 1.25) return dx > 0 ? "Ψάξε πιο Δεξιά (Ανατολικά) στην κάτοψη! \u27A1\uFE0F" : "Ψάξε πιο Αριστερά (Δυτικά) στην κάτοψη! \u2B05\uFE0F";
    if (Math.abs(dy) >= Math.abs(dx) * 1.25) return dy < 0 ? "Ψάξε πιο Πάνω (προς το διδακτήριο)! \u2B06\uFE0F" : "Ψάξε πιο Κάτω (προς το μπροστινό πεζοδρόμιο)! \u2B07\uFE0F";
    return dy < 0 ? "Ψάξε λίγο πιο πάνω στην κάτοψη! \u2197\uFE0F" : "Ψάξε λίγο πιο κάτω στην κάτοψη! \u2198\uFE0F";
  }

  function drawDetBox(fbHtml, fbCls, allDone) {
    var stg = document.getElementById("pschQuizStage");
    var q = detDeck[detRound];
    if (!stg || !q) return;
    var dots = detDeck.map(function(_, i) {
      var c = "psch-det-dot" + (allDone || i < detRound || (i === detRound && detWaiting) ? " is-done" : (i === detRound ? " is-cur" : ""));
      return '<span class="' + c + '"></span>';
    }).join("");
    stg.innerHTML =
      '<div class="psch-det-box">' +
        '<div class="psch-det-top">' +
          '<span class="psch-det-kicker"><span>\uD83D\uDD75\uFE0F Γρίφος ' + (detRound + 1) + '/' + detDeck.length + '</span><span class="psch-det-dots">' + dots + '</span></span>' +
          '<button type="button" class="psch-icon-close" data-psch-det-close="1" title="Κλείσιμο">\u2715</button>' +
        '</div>' +
        '<p class="psch-det-q">' + q.q + '</p>' +
        '<div class="psch-det-fb' + (fbCls ? ' ' + fbCls : '') + '">' + fbHtml + '</div>' +
      '</div>';
  }

  function prepDetRound() {
    clearDetWrong();
    tourActiveSpotIdx = -1;
    stopWalkAnim(false);
    syncSvgFx();
    if (walkBgEl) walkBgEl.setAttribute("d", "");
    if (walkLineEl) walkLineEl.setAttribute("d", "");
    if (pulseRingEl) pulseRingEl.style.display = "none";
    if (walkerEl) walkerEl.style.display = "none";
    shellEl.classList.add("is-det-mode", "is-det-guessing");
  }

  function startDetective() {
    stopTour(true);
    closeSpotCard(true, false);
    var wb = document.getElementById("pschExpWinBanner");
    if (wb) wb.classList.remove("is-vis");
    detDeck = shuffleArr(detPool).slice(0, 6);
    detRound = 0; detWaiting = false; detActive = true;
    var b = document.getElementById("pschDetectiveBtn");
    if (b) { b.classList.add("is-active"); b.textContent = "\u2715 Έξοδος Ντετέκτιβ"; }
    var stg = document.getElementById("pschQuizStage");
    if (stg) stg.style.display = "block";
    prepDetRound();
    drawDetBox("\uD83D\uDC47 Πάτησε απευθείας πάνω στο σωστό σημείο της κάτοψης!", "", false);
    requestAnimationFrame(function() {
      if (isMapZoomed) {
        if (shellEl.scrollTo) shellEl.scrollTo({ top: 0, behavior: "smooth" });
        else shellEl.scrollTop = 0;
      } else if (stg) {
        var dr = stg.getBoundingClientRect();
        if (dr.top < 8 || dr.bottom > window.innerHeight - 80) {
          shellEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    });
  }

  function stopDetective(restoreFocus, skipReset) {
    clearDetWrong();
    var wasOpen = isDetBoxOpen();
    detActive = false; detWaiting = false;
    walkDimsDirty = true;
    shellEl.classList.remove("is-det-mode", "is-det-guessing");
    var stg = document.getElementById("pschQuizStage");
    if (stg) { stg.style.display = "none"; stg.innerHTML = ""; }
    var b = document.getElementById("pschDetectiveBtn");
    if (b) { b.classList.remove("is-active"); syncDetBtnText(); }
    if (wasOpen && !skipReset) syncMapToSpot(-1, true);
    if (restoreFocus && b && b.focus) { try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); } }
  }

  function advanceDetRound(focusFirst) {
    if (!detActive || !detWaiting) return;
    detRound++;
    detWaiting = false;
    prepDetRound();
    drawDetBox("\uD83D\uDC47 Πάτησε απευθείας πάνω στο σωστό σημείο της κάτοψης!", "", false);
    if (focusFirst && mapNodes[0] && mapNodes[0].focus) {
      requestAnimationFrame(function() {
        try { mapNodes[0].focus({ preventScroll: true }); } catch (e) { mapNodes[0].focus(); }
      });
    }
  }

  function handleDetTap(spotIdx, ndEl) {
    if (!detActive) return;
    if (detWaiting) {
      var stgW = document.getElementById("pschQuizStage");
      if (isMapZoomed) {
        if (shellEl.scrollTo) shellEl.scrollTo({ top: 0, behavior: "smooth" });
        else shellEl.scrollTop = 0;
      } else if (stgW) {
        stgW.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      return;
    }
    var q = detDeck[detRound];
    if (!q) return;
    var sm = spotMapMeta[spotIdx];
    var lbl = spotsData[spotIdx].pill;
    if (spotIdx === q.spotIdx) {
      clearDetWrong();
      var isLast = detRound >= detDeck.length - 1;
      shellEl.classList.remove("is-det-guessing");
      if (isLast) {
        detActive = false; detWaiting = false;
        gamesWon.det = 1;
        try { localStorage.setItem("psch_games_won", JSON.stringify(gamesWon)); } catch (e) {}
      } else {
        detWaiting = true;
      }
      tourActiveSpotIdx = spotIdx;
      markExplored(spotIdx);
      setStatusBar(spotsData[spotIdx].icon, "<strong>" + spotsData[spotIdx].title + ":</strong> " + sm.walk, sm, false, "", !!spotsData[spotIdx].isQuakeSpot);
    runMapWalk({
        cx: sm.cx, cy: sm.cy, camX: sm.camX, camY: sm.camY, color: spotsData[spotIdx].accent,
        steps: sm.steps, pts: sm.pts, walkerPt: sm.walkerPt, isQuake: !!spotsData[spotIdx].isQuakeSpot
      });
      if (!isLast) {
        drawDetBox(
          '<span>\u2705 <strong>Μπράβο! (' + lbl + ')</strong> ' + q.note + '</span>' +
          '<button type="button" class="psch-det-next-btn" data-psch-det-next="1">Επόμενος (' + (detRound + 2) + '/' + detDeck.length + ') \u279C</button>',
          "is-win", false
        );
      } else {
        drawDetBox(
          '<span>\uD83C\uDFC6 <strong>Τέλεια!</strong> Έγινες Πρωταθλητής Προσανατολισμού του Σχολείου μας!</span>' +
          '<button type="button" class="psch-det-next-btn" data-psch-det-replay="1">\uD83D\uDD04 Παίξε ξανά</button>',
          "is-win", true
        );
      }
  } else {
      var hadWrong = !!(ndEl && ndEl.classList.contains("is-det-wrong"));
      clearDetWrong();
      if (ndEl) {
        if (hadWrong) requestAnimationFrame(function() { ndEl.classList.add("is-det-wrong"); });
        else ndEl.classList.add("is-det-wrong");
        detWrongT = setTimeout(clearDetWrong, 720);
      }
      drawDetBox('<span>\uD83E\uDD14 Εδώ είναι «' + lbl + '» \u2014 ' + compassHint(sm.cx, sm.cy, q.cx, q.cy) + '</span>', "is-warn", false);
      if (isMapZoomed && streetZoomOn && isMobileVp()) {
        scrollZoomedTo(sm.cx * 0.55 + q.cx * 0.45, sm.cy * 0.55 + q.cy * 0.45, true);
      }
    }
  }

  /* =========================================================================
     FULLSCREEN ΜΕΓΕΘΥΝΣΗ ΧΑΡΤΗ (MODAL), ΖΟΥΜ ΑΥΛΗΣ & ΑΣΚΗΣΗ ΣΕΙΣΜΟΥ
     ========================================================================= */
var QUAKE_SPOT_IDX = 11;

  function openMapModal(trigEl) {
    if (isMapZoomed) return;
    mapZoomOpenedAt = performance.now();
    lastMapFocusEl = trigEl || document.activeElement;
  if (!mapModalBg) {
      mapModalBg = document.createElement("div");
      mapModalBg.className = "psch-modal-bg";
      mapModalBg.setAttribute("role", "dialog");
      mapModalBg.setAttribute("aria-modal", "true");
      mapModalBg.setAttribute("aria-label", "Μεγέθυνση κάτοψης σχολείου");
      document.body.appendChild(mapModalBg);
      var bgDown = false;
      mapModalBg.addEventListener("pointerdown", function(e) { bgDown = (e.isPrimary !== false && e.target === mapModalBg); }, { passive: true });
      mapModalBg.addEventListener("click", function(e) { if (bgDown && !isPinchZoomed() && e.target === mapModalBg) closeMapModal(false); bgDown = false; });
    }
    if (!mapPlaceholder) mapPlaceholder = document.createElement("div");
    if (shellEl.parentNode) {
      mapPlaceholder.style.height = shellEl.offsetHeight + "px";
      mapPlaceholder.style.display = "block";
      shellEl.parentNode.insertBefore(mapPlaceholder, shellEl);
    }
    isMapZoomed = true;
    walkDimsDirty = true;
    shellEl.classList.remove("is-paused");
    mapModalBg.appendChild(shellEl);
    shellEl.classList.add("is-zoomed");
    mapModalBg.classList.add("is-open");
    lockPageScroll();
    if (zoomBtn) {
      zoomBtn.textContent = "\u2715 Κλείσιμο";
      requestAnimationFrame(function() {
        scrollZoomedTo(lastTargetX, lastTargetY, false);
        try { zoomBtn.focus({ preventScroll: true }); } catch (e) { zoomBtn.focus(); }
      });
    }
    if (statusEl && statusEl._refs && statusEl._refs.btn.style.display !== "none") {
      statusEl._refs.btn.textContent = "\uD83D\uDCD6 Δες την Κάρτα \u279C";
    }
    if (!histMapZoom) {
      histMapZoom = true;
      try {
        var st = Object.assign({}, window.history.state || {}, { pschMapZoom: true });
        window.history.pushState(st, "", window.location.href);
      } catch (e) {}
    }
  }

  function closeMapModal(fromPop) {
    if (!isMapZoomed) return;
    isMapZoomed = false;
    walkDimsDirty = true;
    shellEl.classList.remove("is-zoomed");
    if (mapModalBg) mapModalBg.classList.remove("is-open");
    if (mapPlaceholder && mapPlaceholder.parentNode) {
      mapPlaceholder.parentNode.insertBefore(shellEl, mapPlaceholder);
      mapPlaceholder.style.display = "none";
    }
    viewportEl.scrollLeft = 0;
    viewportEl.scrollTop = 0;
    unlockPageScroll();
    if (zoomBtn) zoomBtn.textContent = "\uD83D\uDD0D Μεγέθυνση Χάρτη";
    if (statusEl && statusEl._refs && statusEl._refs.btn.style.display !== "none") {
      statusEl._refs.btn.textContent = "\uD83D\uDCD6 Δες την Κάρτα \u2193";
    }
    if (lastMapFocusEl && document.contains(lastMapFocusEl) && lastMapFocusEl.focus) {
      var mf = lastMapFocusEl; lastMapFocusEl = null;
      requestAnimationFrame(function() { try { mf.focus({ preventScroll: true }); } catch (e) { mf.focus(); } });
    }
 var needBack = (!fromPop && histMapZoom);
    histMapZoom = false;
    if (needBack) safeBack();
    return needBack;
  }
  function toggleStreetZoom() {
    streetZoomOn = !streetZoomOn;
    walkDimsDirty = true;
    viewportEl.classList.toggle("is-mobile-zoom", streetZoomOn);
    if (streetZoomBtn) streetZoomBtn.textContent = streetZoomOn ? "\uD83E\uDDED Όλη η Αυλή" : "\uD83D\uDD0D Κοντινό Ζουμ";
    if (streetZoomOn) requestAnimationFrame(function() { scrollZoomedTo(lastTargetX, lastTargetY, false); });
    else { viewportEl.scrollLeft = 0; viewportEl.scrollTop = 0; }
  }

 function toggleQuakeMode(forceState) {
    if (detActive || isDetBoxOpen()) stopDetective(false, true);
    quakePinned = typeof forceState === "boolean" ? forceState : !quakePinned;
    if (quakePinned) {
      syncSvgFx();
      if (activeSpotIdx !== QUAKE_SPOT_IDX) openSpotCard(QUAKE_SPOT_IDX, false);
      else {
        var pBtn = document.getElementById("pschCardPinQuakeBtn");
        if (pBtn) pBtn.textContent = "\uD83D\uDEE1\uFE0F Απόκρυψη Γραμμών Σεισμού";
      }
    } else {
      if (activeSpotIdx === QUAKE_SPOT_IDX) closeSpotCard(false, false);
      else {
        syncSvgFx();
        if (activeSpotIdx === -1) syncMapToSpot(-1, true);
      }
    }
  }

  /* =========================================================================
     ΣΥΝΔΕΣΗ ΣΥΜΒΑΝΤΩΝ (ΚΛΙΚ, ΑΦΗ, ΠΛΗΚΤΡΟΛΟΓΙΟ & INTERSECTION OBSERVER)
     ========================================================================= */
  bindDragScroll(viewportEl, function() { if (walkAnimRaf) mapScrollAbort = true; });
  viewportEl.addEventListener("wheel", function() { if (walkAnimRaf) mapScrollAbort = true; }, { passive: true });
  viewportEl.addEventListener("touchmove", function() { if (walkAnimRaf) mapScrollAbort = true; }, { passive: true });

var touchBusyT = 0, isTouchBusy = false, lastScrollBumpTs = 0, winScrollBound = false;
  var clearTouchBusy = function() {
    touchBusyT = 0;
    isTouchBusy = false;
    shellEl.classList.remove("is-touch-busy");
  };
  var onWinScroll = function() {
    if (isMapZoomed || !mobileVp) return;
    var now = performance.now();
    if (!isTouchBusy) {
      isTouchBusy = true;
      shellEl.classList.add("is-touch-busy");
    } else if (now - lastScrollBumpTs < 90) {
      return;
    }
    lastScrollBumpTs = now;
    if (touchBusyT) clearTimeout(touchBusyT);
    touchBusyT = setTimeout(clearTouchBusy, 220);
  };
  function setWinScrollActive(on) {
    var want = !!(on && mobileVp);
    if (want === winScrollBound) return;
    winScrollBound = want;
    if (want) window.addEventListener("scroll", onWinScroll, { passive: true });
    else {
      window.removeEventListener("scroll", onWinScroll);
      if (touchBusyT) { clearTimeout(touchBusyT); clearTouchBusy(); }
    }
  }
  setWinScrollActive(true);

var downPt = null, touchMoved = false, suppressClickUntil = 0;
  shellEl.addEventListener("pointerdown", function(e) {
    if (e.isPrimary === false) { touchMoved = true; downPt = null; suppressClickUntil = performance.now() + 320; return; }
    touchMoved = false;
    downPt = { x: e.clientX, y: e.clientY };
  }, { passive: true });
shellEl.addEventListener("pointermove", function(e) {
    if (downPt && (Math.abs(e.clientX - downPt.x) > 12 || Math.abs(e.clientY - downPt.y) > 12)) {
      touchMoved = true;
      downPt = null;
    }
  }, { passive: true });
  shellEl.addEventListener("pointerup", function() { downPt = null; }, { passive: true });
  shellEl.addEventListener("pointercancel", function() { touchMoved = true; downPt = null; }, { passive: true });

  shellEl.addEventListener("click", function(e) {
    if (e.target.closest("#pschMapZoomBtn")) {
      e.stopPropagation();
      if (isMapZoomed) closeMapModal(false); else openMapModal(zoomBtn);
      return;
    }
    if (e.target.closest("#pschStreetZoomBtn")) {
      e.stopPropagation();
      toggleStreetZoom();
      return;
    }
  if (e.target.closest("#pschCanopyBtn")) {
      e.stopPropagation();
      canopiesOn = !canopiesOn;
      if (canopiesEl) canopiesEl.style.display = canopiesOn ? "" : "none";
      var shadowsEl = document.getElementById("pschP2Shadows");
      if (shadowsEl) shadowsEl.style.display = canopiesOn ? "" : "none";
      if (canopyBtn) {
        canopyBtn.classList.toggle("is-off", !canopiesOn);
        canopyBtn.setAttribute("aria-pressed", canopiesOn ? "true" : "false");
        canopyBtn.textContent = canopiesOn ? "\uD83C\uDF3F Δέντρα" : "\uD83C\uDF3F Χωρίς Δέντρα";
      }
      return;
    }
    if (e.target.closest("#pschTourBtn")) {
      e.stopPropagation();
      if (isTourRunning) { stopTour(true); syncMapToSpot(-1, true); }
      else startTour();
      return;
    }
    if (e.target.closest("#pschQuakeBtn")) {
      e.stopPropagation();
      toggleQuakeMode();
      return;
    }
    if (e.target.closest("#pschDetectiveBtn")) {
      e.stopPropagation();
      if (isDetBoxOpen()) stopDetective(false, false);
      else startDetective();
      return;
    }
    if (e.target.closest("[data-psch-det-close]")) {
      e.stopPropagation();
      stopDetective(e.detail === 0, false);
      return;
    }
    if (e.target.closest("[data-psch-det-next]")) {
      e.stopPropagation();
      advanceDetRound(e.detail === 0);
      return;
    }
    if (e.target.closest("[data-psch-det-replay]")) {
      e.stopPropagation();
      startDetective();
      return;
    }
    if (e.target.closest("[data-psch-win-close]")) {
      e.stopPropagation();
      var wb = document.getElementById("pschExpWinBanner");
      if (wb) wb.classList.remove("is-vis");
      return;
    }
 if (e.target.closest("#pschExpReset")) {
      e.stopPropagation();
      exploredMap = {};
      try { localStorage.removeItem("psch_explored_15"); } catch (err) {}
      syncExploredUI(false);
      return;
    }
    var tsBtn = e.target.closest("[data-psch-tstep]");
    if (tsBtn) {
      e.stopPropagation();
      stopTour(false);
      showTourStage(Number(tsBtn.getAttribute("data-psch-tstep")) || 0);
      return;
    }
 if (e.target.closest(".psch-goto-btn")) {
      e.stopPropagation();
      var tIdx = activeSpotIdx !== -1 ? activeSpotIdx : (tourActiveSpotIdx !== -1 ? tourActiveSpotIdx : 0);
      if (activeSpotIdx === -1) openSpotCard(tIdx, false);
      var didBack = false;
      if (isMapZoomed) {
        lastMapFocusEl = null;
        didBack = !!closeMapModal(false);
      }
      runAfterBack(didBack, function() {
        if (stageEl) stageEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      return;
    }
 if (e.detail !== 0 && (touchMoved || performance.now() < suppressClickUntil)) return;

    var onSvg = !!(e.target.closest("#pschPlanSvg"));
    var nd = e.target.closest(".psch-map-node") || (onSvg && e.detail !== 0 ? findClosestNode(e.clientX, e.clientY, 32) : null);
    if (nd) {
      e.stopPropagation();
      var si = Number(nd.getAttribute("data-psch-spot")) || 0;
      if (detActive) { handleDetTap(si, nd); return; }
      if (isDetBoxOpen()) stopDetective(false, true);
      stopTour(true);
      if (si === activeSpotIdx) syncMapToSpot(si, true);
      else openSpotCard(si, false);
      return;
    }

    if (onSvg && !isDetBoxOpen() && !isMapZoomed && !isPinchZoomed() && performance.now() - mapZoomOpenedAt > 300) {
      openMapModal(zoomBtn);
    }
  });

  shellEl.addEventListener("keydown", function(e) {
    if ((e.key === "Enter" || e.key === " ") && e.target && e.target.closest && e.target.closest(".psch-map-node")) {
      e.preventDefault();
      e.target.closest(".psch-map-node").dispatchEvent(new MouseEvent("click", { bubbles: true }));
    }
  });

  pillEls.forEach(function(li) {
    li.addEventListener("click", function() {
      openSpotCard(Number(li.getAttribute("data-psch-pill")) || 0, true);
    });
    li.addEventListener("keydown", function(e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openSpotCard(Number(li.getAttribute("data-psch-pill")) || 0, true);
      }
    });
  });

  if (stageEl) {
    stageEl.addEventListener("click", function(e) {
      if (e.target.closest("#pschCardCloseBtn")) { closeSpotCard(false, e.detail === 0); return; }
      if (e.target.closest("#pschPrevBtn")) { openSpotCard(activeSpotIdx - 1, false); return; }
      if (e.target.closest("#pschNextBtn")) { openSpotCard(activeSpotIdx + 1, false); return; }
     if (e.target.closest("#pschCardPinQuakeBtn")) {
        toggleQuakeMode();
        shellEl.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
      if (e.target.closest("#pschShowOnMapBtn") && activeSpotIdx !== -1) {
        var cur = activeSpotIdx;
        shellEl.classList.remove("is-paused");
        shellEl.scrollIntoView({ behavior: "smooth", block: "start" });
        shellEl.classList.add("is-bridge-glow");
        setTimeout(function() { shellEl.classList.remove("is-bridge-glow"); }, 1800);
        setTimeout(function() {
          if (!isDetBoxOpen() && activeSpotIdx === cur) syncMapToSpot(cur, true);
        }, 300);
      }
    });
    bindSwipe(
      stageEl,
      function() { if (activeSpotIdx !== -1) openSpotCard(activeSpotIdx + 1, false); },
      function() { if (activeSpotIdx !== -1) openSpotCard(activeSpotIdx - 1, false); }
    );
  }

  bindSwipe(
    statusEl,
    function() {
      if (detActive && detWaiting) { advanceDetRound(false); return; }
      if (detActive) return;
      var b = activeSpotIdx !== -1 ? activeSpotIdx : (tourActiveSpotIdx !== -1 ? tourActiveSpotIdx : -1);
      openSpotCard(b + 1, false);
    },
    function() {
      if (detActive) return;
      var b = activeSpotIdx !== -1 ? activeSpotIdx : (tourActiveSpotIdx !== -1 ? tourActiveSpotIdx : 1);
      openSpotCard(b - 1, false);
    }
  );

document.addEventListener("keydown", function(e) {
    var k = e.key;
    if (k !== "Escape" && k !== "ArrowLeft" && k !== "ArrowRight" && k !== "Tab") return;
    if (!isMapZoomed && (document.body.classList.contains("pexp-overlay-open") || document.body.classList.contains("pzood-overlay-open"))) return;
    if (e.key === "Tab" && isMapZoomed) {
      var fNodes = Array.prototype.filter.call(
        shellEl.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'),
        function(el) { return el.getClientRects().length > 0 && window.getComputedStyle(el).visibility !== "hidden"; }
      );
      if (fNodes.length) {
        var first = fNodes[0], last = fNodes[fNodes.length - 1], act = document.activeElement;
        if (e.shiftKey && (!shellEl.contains(act) || act === first)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (!shellEl.contains(act) || act === last)) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    if (e.key === "Escape") {
      if (isMapZoomed && isDetBoxOpen()) { e.preventDefault(); stopDetective(true, false); return; }
      if (isMapZoomed) { e.preventDefault(); closeMapModal(false); return; }
      if (isDetBoxOpen()) { e.preventDefault(); stopDetective(true, false); return; }
      if (activeSpotIdx !== -1 && (rootEl.contains(document.activeElement) || document.activeElement === document.body)) {
        e.preventDefault();
        closeSpotCard(false, true);
        return;
      }
      if ((isTourRunning || quakePinned) && rootEl.contains(document.activeElement)) {
        e.preventDefault();
        quakePinned = false;
        syncMapToSpot(-1, true);
      }
      return;
    }
    if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && !e.altKey && !e.ctrlKey && !e.metaKey) {
      if (!isMapZoomed && !rootEl.contains(document.activeElement)) return;
      var tgt = e.target;
      var tag = tgt && tgt.tagName ? tgt.tagName.toLowerCase() : "";
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      var dir = e.key === "ArrowRight" ? 1 : -1;
      if (dir > 0 && detActive && detWaiting) { e.preventDefault(); advanceDetRound(true); return; }
      if (detActive) return;
      e.preventDefault();
      var base = activeSpotIdx !== -1 ? activeSpotIdx : (tourActiveSpotIdx !== -1 ? tourActiveSpotIdx : (dir > 0 ? -1 : 0));
      openSpotCard(base + dir, false);
    }
  });

  document.addEventListener("visibilitychange", function() {
    if (document.hidden) {
      stopTour(false);
      stopWalkAnim(true);
    }
  });

  window.addEventListener("popstate", function() {
    if (ignorePopCount > 0) {
      ignorePopCount--;
      if (ignorePopCount === 0 && safeBackTimer) { clearTimeout(safeBackTimer); safeBackTimer = 0; }
      return;
    }
    var st = window.history.state || {};
    if (!st.pschMapZoom && isMapZoomed) {
      histMapZoom = false;
      closeMapModal(true);
    }
  });

var resizeRaf = 0;
  window.addEventListener("resize", function() {
    walkDimsDirty = true;
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(function() {
      resizeRaf = 0;
      mobileVp = window.innerWidth <= 720 || (window.innerWidth <= 960 && window.innerHeight <= 520);
      setWinScrollActive(isMapZoomed || !shellEl.classList.contains("is-paused"));
      if (isMapZoomed && !walkAnimRaf) scrollZoomedTo(lastTargetX, lastTargetY, false);
    });
  }, { passive: true });

  if (typeof window.IntersectionObserver === "function") {
    var io = new IntersectionObserver(function(entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          shellEl.classList.remove("is-paused");
          setWinScrollActive(true);
        } else if (!isMapZoomed) {
          shellEl.classList.add("is-paused");
          setWinScrollActive(false);
          if (pulseRingEl) pulseRingEl.classList.remove("is-pulsing-a", "is-pulsing-b");
          stopTour(false);
          stopWalkAnim(true);
        }
      }
    }, { threshold: 0 });
    io.observe(shellEl);
  }

  syncExploredUI(false);
  syncDetBtnText();
  syncMapToSpot(-1, true);
})();
