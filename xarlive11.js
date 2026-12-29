(() => {
  "use strict";

  // ==========================================
  // 1. CONFIGURATION & STATE
  // ==========================================
const CONFIG = Object.freeze({
    audioUrl: "https://grafis.sch.gr/index.php/s/fMEcaLWSZxManpy/download",
    audioFadeDelay: 6000,     // Πόσο θα παίξει πριν αρχίσει το fade out
    audioFadeStepMs: 200,     // Κάθε πότε μειώνεται η ένταση
    audioFadeDrop: 0.1,       // Πόσο μειώνεται η ένταση ανά βήμα
    idleTimeoutMs: 25000,     // Αυτόματη παύση κίνησης στα 25s αδράνειας
    groupA: new Set(['peristasi', 'olympus', 'katerini', 'platamonas', 'aiginio', 'pydna', 'elatochori', 'litochoro', 'kolindros', 'kontariotissa', 'milia']),
    groupB: new Set(['alykes', 'livadi', 'ryakia', 'paralia', 'dion', 'agiosdimitrios', 'panteleimonas', 'leptokarya', 'anoskotina', 'korinos'])
  });

const STATE = {
    audio: null,
    isSoundOn: true,
    isSpeaking: false,
    filterMode: 'groupA',     // 'groupA' (11) | 'groupB' (10) | 'all' (21)
    activeItems: [],
    currentPlaceId: null,
    isPeeking: false,
    isCodexOpen: false,
    codexTab: 'all',
    codexOnlyUnfound: false,
    hintTimer: null,
    resetConfirmTimer: null,
    visitedIds: new Set(),
    audioTimeout: null,
    fadeInterval: null
  };

  // ==========================================
  // 2. DATABASE (Εδώ βάζεις τα δεδομένα σου)
  // ==========================================
  // Βάλε εδώ μέσα όλο το περιεχόμενο του placesData1 που έχεις
 const PLACES_DB = {
    olympus: { title: " Όρος Όλυμπος ⛰️", desc: "Η υψηλότερη κορυφή (2.918μ). Κατοικία των αρχαίων θεών, τυλιγμένη στην ομίχλη των μύθων.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi79_Nh1GTS4KGAJZPOYbawFK_aeBSxCMO_Tb6KYv6JsIHlUZauPd0mk_rTK61uodHVvDu7f57ptOpsZrM8NC19x-EnRBbIp-FIYdA8mtmqhQ-D1cTi9H7tq1Us_JHkx9XWqxQXDjMtQHyDZNZRf10foffiu7ps2ley2uY3byh3YRDbfpGHYSruz4T1KuU/w640-h418/2026-07-01%2011_47_56-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
livadi: {
  title: "Λιβάδι Πιερίας 🌲",
  desc: "Το Λιβάδι Πιερίας είναι ένα όμορφο ορεινό χωριό στα Πιέρια Όρη, γνωστό για τα πυκνά δάση οξιάς και βελανιδιάς, το δροσερό κλίμα και τις υπέροχες διαδρομές μέσα στη φύση.",
  img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgvc4JHQx8EfoQv5HbJNbGs_u3Qa5wYNkfSavSHfOnBPsmdUn2zIHupJvSJ0Vfhd8zB1pUAEOWfwL9wvsNJqxCpWOEBUX0HRIwC21FINybKo-ii87_Boi_8Z7musnQfBABG275HjYCIRxoNIK_aPtYbkm6dQ1N03TWUXRyWpiCJtDOZLpCX_nTY1HH3YUA/w640-h352/2026-07-01%2019_51_01-2025-09-25%2018_01_46-World%20of%20Warcraft.png"
},
kolindros: { title: "Έλαφος 🏘️", desc: "Το χωριό Έλαφος είναι ένας ορεινός παράδεισος πνιγμένος στα έλατα και τις καστανιές. Η περιοχή προσφέρει μοναδικές διαδρομές για πεζοπορία μέσα στο δάσος, ενώ η παραδοσιακή αρχιτεκτονική των σπιτιών προσδίδει μια ιδιαίτερη γοητεία.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhjxQ9BHLinOBunsr9rzXFw6raIqb93fdw1Yn8UIer37-NYB11ysAblF_-KmiKhlwYT-D91i5hxUyM7g4FQyqrbWM4IzZylA5taYZf4Gw80okzFNCWwcpFqtghKvH9iPmx26bPyUrCC5I3ecuL-1iIqTNoFCRql66LYZbV7RgGgfX_B_2nS0nfAeII8xl4/w640-h394/2026-07-01%2012_14_33-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
    elatochori: { title: "Ρητίνη 💧", desc: "Ορεινός οικισμός στα βουνά των Πιερίων, συνδεδεμένος με τη ρητίνη που «κυλά» στις φλέβες των δασών του. Η ρητίνη αποτελεί το αρωματικό αποτύπωμα της περιοχής και σύμβολο του δεσμού του χωριού με το βουνό.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgsbJgSlqcCKp7TiDVJvz9liMJM0-3xxyH_gWd1EO6TzNqxw2RxDHr2wVqMQrsi44tWN0T7Zo0l1y1IVd47dNfp04OJJviHXBQb99RIKfBcs5eVfZyOfZDqXwqVWqFzfSx9trWkz1pvhBfcFJT1bYvP8wh5rl_CrrQ9FrgLfE5wuRC9D8_TVRt23uXEgDk/w640-h354/2026-07-01%2012_01_33-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
ryakia: {
  title: "Ρυάκια Πιερίας 🌿",
  desc: "Τα Ρυάκια είναι ένα γραφικό χωριό στους πρόποδες των Πιερίων, περιτριγυρισμένο από πλούσια βλάστηση και μικρά ρέματα που χάρισαν το όνομά του. Ξεχωρίζει για το φυσικό του τοπίο, την ηρεμία και την παραδοσιακή μακεδονική ατμόσφαιρα.",
  img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEixYZhuGSxTF5BVCbFYEF83ACGzPB5XMnobb96VTQ9U9cuETXFe-zhPwEY8bd0aoOw8lsuPOeZwfVENRaZukbJhS6NAC2TQQvqhNDAU1JUmpfdSu7JHdAtSTV2Rj8OwXZfF1WOsD32UJMNYMiQEjfjcM7_sMWnvlUJAGKd1UZtA4kqRj2T9c_iUWgJR-w0/w400-h363/2026-07-01%2020_04_42-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
agiosdimitrios: { title: "Άγιος Δημήτριος 🏔️", desc: "Ορεινή γοητεία στο πέρασμα για την Ελασσόνα. Πυκνά δάση, παραδοσιακή γαστρονομία και απόλυτη ηρεμία στο στενό της Πέτρας.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhe6RgnJuKKADleEJE9kZ7oS6J822yO3lrC7Eod2Qj-ySChyNBQyQHU0sKmLlw-ugPhZO1VNjebXSsV3um_BHZyQkaIqJPsF_3sO4TkcXJTopF7kdbWJAdcGw3mviTEeLDiavXvGKD5G4WYl1__684ceD3xzRjUSzMFnLAx2wKHklWrSXYWxOmFMBdTAC4/w640-h418/2026-07-01%2011_55_33-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
    dion: { title: "Βροντού ☁️", desc: "Εκεί που οι μύθοι συναντούν την πραγματικότητα. Η Βροντού στέκει περήφανη στη βάση του Ολύμπου, τυλιγμένη συχνά στην ομίχλη και το μυστήριο, κρατώντας ζωντανό τον απόηχο των αρχαίων θεών.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiAGS2G5bLqO3wxGjYufABU_w7MgGWHqmuk1D5GSoLch0MPFxEWHLAfUxKisRZl1eALp8cGzZRQ2aa3fGuXgMwV9c-pam_qkiRbLBSS5bQLOl14WwCDhMTxzDuMLYdcCSknj4NvPd6HbEHEUx5gtVHJpEpID766rxz6fL0w5vrIxqCLPfbOFcklwJQnu4Q/w640-h458/2026-07-01%2012_17_47-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
    litochoro: { title: "Λιτόχωρο 🏡", desc: "Η πύλη του Ολύμπου. Κωμόπολη χτισμένη στην αρχή του φαραγγιού του Ενιπέα.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgxFrPdPUUOhaefrFkdg6DQ2DlJ3OBiy_fJEkrKxkjWYv7wuVxAGyTCzBgU4lqIDC6AUOwlCXjYjUozuo_cXCxyo5xQZUbHLPgHf5RSw7Ck7eVVpW3qHACE-lzXrdh9ULoGZKwMwgx4uy3uXWIMxfJ8hhkyo0uTFjdcbcRavuN55BcjZ583wjJe9bD8360/w640-h406/2026-07-01%2012_22_28-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
    katerini: { title: "Κατερίνη ⚔️", desc: "Η Κατερίνη αρχικά ήταν ένας μικρός οικισμός που χρησίμευε ως σταθμός για τα καραβάνια που μετέφεραν εμπορεύματα στην ευρύτερη περιοχή της Πιερίας.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhbT_36jfuor5odbmLNKs8SA3gN3FGBzc2aLf4J3Jo6rniKUs0MmSVK5sudSI27ZyOsM5tbWbkqv-lcZEpuqpMF2H0IkYLpFcicaodoBs-NLGQcqQYlgRZx1y3QcxD5D1fgkwwxnvHEsPKaGwztdtJYI7mEdZ-kg06mHfBwW1oNQbRY3lrzsa5TNkIqS6A/w640-h429/2026-07-01%2015_55_40-%CE%A7%CE%91%CE%A1%CE%A4%CE%97%CE%A3%20%CE%91%CE%9E%CE%99%CE%9F%CE%98%CE%95%CE%91%CE%A4%CE%91.txt%20-%20Notepad.png" },
    peristasi: { title: "📍 ΠΕΡΙΣΤΑΣΗ - Το Οχυρό μας! 🏫", desc: "<b>ΕΔΩ ΕΙΝΑΙ ΤΟ ΣΧΟΛΕΙΟ ΜΑΣ!</b><br><br>Τόπος φιλόξενος, μία ανάσα μακριά από την πόλη μας. Η αρχή κάθε περιπέτειας!", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi6On1i6fWBU_PoUOhEmqBQDETC2S3I2QaRfSdZBly5VMGf1-llSLjlNlk0SyP1lnWpMbIPb-mbVixLnhCGE1D4kbfMzYDChqzbMahZz9Mg7APQ-dxsqiT9oHcy_XrX1qj8orKOSwEtCyMerTjclZitEx67z_mjkCa_7PnHaYJHfimFFGP1BAsfNSzEiYw/w640-h322/2026-07-01%2012_27_42-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
    paralia: { title: "Παραλία Κατερίνης ⚓", desc: "Η Παραλία Κατερίνης διαθέτει μια εκτεταμένη αμμώδη ακτή με ρηχά, καθαρά νερά, γεγονός που την καθιστά εξαιρετικά φιλική και ασφαλή για οικογένειες με παιδιά.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhkGrhUlftV3ratEWE61I0a5EVAvv6xxa4kJeG514xdTksLADgRln6HsN08WEJFgqz9xk_r6q_3TgR3flf9ReA3v_rkSrNMBuCgB6ElRylakbTNymHvj45iQ0O4DxEsgncVjkdQkj6yQnxSFE4kbovkBsirtzDsqZzzsvLNsxjkPsvHM5keLDj0jrLJU2M/w640-h358/2026-07-01%2015_52_37-%CE%A7%CE%91%CE%A1%CE%A4%CE%97%CE%A3%20%CE%91%CE%9E%CE%99%CE%9F%CE%98%CE%95%CE%91%CE%A4%CE%91.txt%20-%20Notepad.png" },
leptokarya: { title: "Λεπτοκαρυά 🌊", desc: "Εκεί που ο Όλυμπος συναντά το κύμα. Μια απέραντη ακτογραμμή κάτω από τη σκιά του βουνού των θεών, που ενώνει την αλμύρα της θάλασσας με την άγρια ομορφιά της φύσης.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEh49Q-chdnAp7QNZvdYf4mkKSpsda-SjEIOwgu3EhH9DFLZsfUHHHCC2UfA7SsRiA6sykhVvJqVLEBwHtcxOEiSW2XveRmMTeWi01jnxBIseYpNpbwVhHea2718D5bwL23YQAMAVe1cpWf50-q8J2ZJkbvz7IYgmtRZmJe8BH1TCPkt20QyVQh3g7gCBIs/w640-h424/2026-07-01%2012_36_12-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
    platamonas: { title: "Πλαταμώνας 🏰", desc: "Το μπαλκόνι του Αιγαίου. Ένα επιβλητικό οχυρό που αγκαλιάζει τη θάλασσα, προσφέροντας μαγευτική θέα και μια αίσθηση μυστηρίου ανάμεσα στα τείχη και το απέραντο γαλάζιο.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjKt8c_XM8tqRGvrsvsuMtRjU6vzsLJm40YAkD-64AIk0yTjc6nIAaYPfBE3xM7REpRUxCWtGHiS13GgC5ldeTI8FcPe9iSes0vbjDWMPaW4NYFO9t5dzYVBwH8PHF8Z3J3_Kfyvd4VR_qdUdwMUi7FLC08UiLmRRPz6RIW7Wu9xgnuIUMiDwRBbqfuBSI/w640-h314/2026-07-01%2013_53_00-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
    panteleimonas: { title: "Παλαιοί Πόροι 🍂", desc: "Μαγευτικό πέτρινο ορεινό χωριό της Νότιας Πιερίας. Χτισμένο μέσα σε πυκνά δάση από έλατα, μαγνητίζει τον επισκέπτη με την παραδοσιακή του αρχιτεκτονική.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEjLXkf9PfctHKzMGMwKJfkKqrfY_vB00lJX0VSZ5rpEt6_y_NMoNIMb7fII7kSGz3uIeS7NjYS_F9OTuMxgVBJvjmZv76kKoASbprO2Vr8Ao5Cqp8XS6YrOS61OonnTI1EZX9fBQdYJEhNS-f5GH7V68GdFwsrGPuW5S3H5sK52oRT3ZpiZLfvnHutIopw/w640-h502/2026-07-01%2013_55_40-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
    pydna: { title: "Μακρύγιαλος 🏺", desc: "Ένας παραθαλάσσιος προορισμός που συνδυάζει την ηρεμία του Θερμαϊκού με την αυθεντική φιλοξενία. Το ιδανικό σημείο για βόλτες πλάι στο κύμα, με θέα που απλώνεται μέχρι τον Όλυμπο και τα φώτα της Θεσσαλονίκης.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEi8QX5_b75c2xwp6GwLgMQkzuvgCNHjOwyDEYzucUE6RSxc6QPq8x2nZYGLWRxNr6Fkfw_8iTUWQz_RP5bRgOCRc8coMAQuDl2DRmNpW04JSVA53hyphenhyphenShjDrBYOUrsyTBqanvd9wKHa4ijGu2FwY_CUDncup2mpIbxNMglyp6FsR6OYqXFDR9opYuZ_JfBM/w640-h610/2026-07-01%2013_56_55-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
    alykes: { title: "Κίτρος 🦩", desc: "Έδρα της Ιεράς Μητροπόλεως Κίτρους, Κατερίνης και Πλαταμώνος. Ένας τόπος με βαθιά πνευματικότητα και ιστορική σημασία, όπου η πίστη συναντά την τοπική παράδοση σε μια περιοχή με ιδιαίτερη θρησκευτική ταυτότητα.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgneVG9USBpEpDKuEMDf4WXVkN1_08EzYNnAkb66otP6frPFGOWmIt12hdd0ochMQGR3cgtnFtd96py6l6lQqD8be_nVE-fxI4qyoYvY5gk7vGq6jbx2DUqj2udGlew665bfigYRxjNdAERlUoNYoeEGKzG5IEwlHIDojm4tCoXCidbRaIe8-rs7PeP0hQ/w640-h274/2026-07-01%2013_58_18-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
    milia: { title: "Μηλιά (Η Έδρα των Λαζαίων) 🦅", desc: "Ο ορεινός προμαχώνας των Πιερίων. Το θρυλικό ορμητήριο της ξακουστής οικογένειας των Λαζαίων, των ηρωικών κλεφταρματολών που αντιστάθηκαν σθεναρά στην Οθωμανική Αυτοκρατορία. Ένας τόπος ποτισμένος με μπαρούτι και ανυπότακτο πνεύμα.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEg4nXB_Xr_G0sIo_J4SLL50Qk4x3BPxCLUn6jhLVuOl7ufaDGnC6uLG4pE-qaQYcDM7qQC_KaCaKVobGZ_rCcAaBM1wtUHLNOGK4OFazwzPJOMFmufGhcCEJwKyBg-sB1CnswsRRoQhCnX0tIvE8L_4yCHLBDK8YRxcLkN9kKGU3QVJZihPsltaPJ7Bnaw/w640-h356/2026-07-01%2013_59_29-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
    kontariotissa: { title: " Κονταριώτισσα ⛪", desc: "Ένα γραφικό κεφαλοχώρι στις παρυφές του Ολύμπου. Ένας τόπος που αγκαλιάζει τον ορεινό όγκο, προσφέροντας γνήσια παραδοσιακή ατμόσφαιρα και μια μοναδική επαφή με το επιβλητικό τοπίο του βουνού των Θεών.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEgAhAbcmZOUP9ZnfLDEKww5KkP3m4_Y6Rvp0S46LXkmo5ESyJKSfGJfE4QQnTXv7sHDDNuHAARS-EbLNPcpPdzTW0nKK8mmIiRn8m64wxgKX3sJi8jXILbKUX16zX60gmkltklyNd07O1uU4PuhMD-djkfLZNywEmQaXzVxQE1RjKsGhUox1FNlEuTfNjs/w640-h422/2026-07-01%2014_01_30-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
    anoskotina: { title: "Άνω Σκοτίνα 🏚️", desc: "Ένας παραδοσιακός οικισμός-φάντασμα κρυμμένος στις πλαγιές του Κάτω Ολύμπου, πνιγμένος στα υπεραιωνόβια πλατάνια. Τα πετρόχτιστα σπίτια της μοιάζουν ανέγγιχτα από τον χρόνο, βγαλμένα από παραμύθι.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEic0bPoJBVgEfAUr1ymL_NWP_zCP3rUtn8yU4HQEqYMD1db6XcocwB_89_q1hErnoozoUFP58FGgn_g_CoNTNDfzqnwZKd7E__eOFQC53LkBkNHFqnuXgGvOIS_QRydyET-zItmAa48AGiFBeH096UhQ7b6-55hcdpIm72ZQHbogidHXT8a5bs7QHGF8_g/w640-h474/2026-07-01%2014_02_30-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
aiginio: { title: "Αιγίνιο 🌾", desc: "Ο εύφορος κάμπος της βόρειας Πιερίας. Ένας τόπος γεμάτος ζωντανή παράδοση, ιστορικές βυζαντινές εκκλησιές και φυσική ομορφιά κοντά στους προστατευμένους υδροβιότοπους.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEglKzTrLdlgz15emRwy5PSkfbrqcWgy0-5ZK-FWCwsctBqaZ7Ro4Q_WmWoAItjYl14RHKnnKcnARxP35QeiUK1PLCqE5QGX7yPzCr-3QOyll6AFMX8QypFpVMDvgE2oenzCW3ydLADTf2rJq6W2PnY60RfnAgRvn8aSNI04nSX62zbtgrRwg2MZKwMc2i0/w400-h223/2026-07-01%2014_10_17-2025-09-25%2018_01_46-World%20of%20Warcraft.png" },
    korinos: { title: "Ν. Τραπεζούντα 🪦", desc: "Η Νέα Τραπεζούντα Πιερίας ιδρύθηκε από Πόντιους πρόσφυγες, διατηρώντας ζωντανή την ιστορική μνήμη. Διακρίνεται για την παραδοσιακή αρχιτεκτονική των σπιτιών της, τη φιλοξενία των κατοίκων και τις ζωντανές ποντιακές παραδόσεις.", img: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEhKOAF6pS9Qjb78BXkK0OhCuSDvntS4qxiURPmGZohtcnIBYpWDfvTpRB-MTtL3G94_tkGQh9gEDNIMJgtChr9GjPv_gLHtOKdRUDSWacoPfCPe8q7aHx7-9Wd0XepIQ92de_sROFWk12WUUy8PSF8yhc1lBKq_UfsqoysN3wGg664-BZWtITHnlCRcjmk/w640-h476/2026-07-01%2014_04_01-2025-09-25%2018_01_46-World%20of%20Warcraft.png" }
 
  };

  // ==========================================
  // 3. AUDIO MANAGER
  // ==========================================
// ==========================================
  // 3. AUDIO MANAGER
  // ==========================================
  const AudioManager = {
    getAudio: () => {
      if (!STATE.audio) {
        STATE.audio = new Audio();
        STATE.audio.preload = "none";
        STATE.audio.src = CONFIG.audioUrl;
      }
      return STATE.audio;
    },
    toggle: (btnEl) => {
      STATE.isSoundOn = !STATE.isSoundOn;
      btnEl.innerHTML = STATE.isSoundOn ? "🔊" : "🔇";

      if (!STATE.isSoundOn) {
        AudioManager.stop();
      } else {
        AudioManager.play();
      }
    },
    play: () => {
      if (!STATE.isSoundOn) return;
      AudioManager.stop();
      window.dispatchEvent(new CustomEvent('pt:audio-start', { detail: AudioManager }));

      const audio = AudioManager.getAudio();
      let currentVol = 1.0;
      try { audio.volume = 1.0; } catch (_) {}
      if (audio.readyState > 0) {
        try { audio.currentTime = 0; } catch (_) {}
      }

      const startTimers = () => {
        clearTimeout(STATE.audioTimeout);
        clearInterval(STATE.fadeInterval);

        STATE.audioTimeout = setTimeout(() => {
          STATE.fadeInterval = setInterval(() => {
            currentVol = Math.round((currentVol - CONFIG.audioFadeDrop) * 100) / 100;
            if (currentVol > 0.05) {
              try { audio.volume = currentVol; } catch (_) {}
            } else {
              AudioManager.stop();
            }
          }, CONFIG.audioFadeStepMs);
        }, CONFIG.audioFadeDelay);
      };

      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.then(startTimers).catch(() => {});
      } else {
        startTimers();
      }
    },
    stop: () => {
      clearTimeout(STATE.audioTimeout);
      clearInterval(STATE.fadeInterval);
      if (!STATE.audio) return;
      STATE.audio.pause();
   if (STATE.audio.readyState > 0) {
        try { STATE.audio.currentTime = 0; } catch (_) {}
      }
    }
  };

  const NarrationManager1 = {
    supported: Boolean('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window),
    session: 0,

    syncBtn(active) {
      STATE.isSpeaking = active;
      const btn = TooltipManager.els.ttsBtn;
      if (!btn) return;
      btn.classList.toggle('is-speaking', active);
      btn.textContent = active ? '⏹️' : '🗣️';
      btn.title = active ? 'Διακοπή αφήγησης' : 'Αφήγηση κειμένου';
    },

    stop() {
      this.session++;
      if (STATE.isSpeaking && this.supported) {
        try { window.speechSynthesis.cancel(); } catch (_) {}
      }
      this.syncBtn(false);
    },

    extractSpeechText() {
      const rawTitle = TooltipManager.els.title?.textContent || '';
      const rawDescHtml = TooltipManager.els.desc?.innerHTML || '';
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
      AudioManager.stop();
      window.dispatchEvent(new CustomEvent('pt:audio-start', { detail: NarrationManager1 }));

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
    if (document.hidden && STATE.isSpeaking) NarrationManager1.stop();
  });
  window.addEventListener('pagehide', () => NarrationManager1.stop());

  const toFastMapImg1 = (url) => (url && /(?:blogger\.googleusercontent\.com|bp\.blogspot\.com)/i.test(url))
    ? url.replace(/\/(?:w\d+-h\d+|s\d+)(?:-[^/]+)?\//, '/w400-rw/')
    : (url || '');

// ==========================================
  // 4. TOOLTIP MANAGER
  // ==========================================
  const TooltipManager = {
    _els: null,
    isOpen: false,

    get els() {
      if (!this._els) {
        const img = document.getElementById('tt-img-1');
        if (img) img.style.transition = 'opacity 0.15s ease';
        this._els = {
          el: document.getElementById('tolkien-tooltip-1'),
          title: document.getElementById('tt-title-1'),
          desc: document.getElementById('tt-desc-1'),
          img,
      counter: document.getElementById('tt-counter-1'),
          ttsBtn: document.getElementById('tt-tts-btn-1'),
          peekBtn: document.getElementById('tt-peek-btn-1'),
          prevBtn: document.getElementById('tt-prev-btn-1'),
          nextBtn: document.getElementById('tt-next-btn-1'),
          ring: document.getElementById('map-target-ring-1')
        };
        if (this._els.ttsBtn && !NarrationManager1.supported) {
          this._els.ttsBtn.hidden = true;
        }
      }
      return this._els;
    },

    clearTargetHighlight: () => {
      clearTimeout(STATE.hintTimer);
      STATE.hintTimer = null;
      if (STATE.currentPlaceId) {
        MapManager.itemById.get(STATE.currentPlaceId)?.el.classList.remove('is-map-target');
      }
      TooltipManager.els.ring?.classList.remove('active', 'is-hint-beacon');
    },

 positionTargetRing: (item) => {
      const { ring } = TooltipManager.els;
      if (!ring || !item?.el) return;

      if (!item.w) {
        item.w = item.el.offsetWidth || 84;
        item.h = item.el.offsetHeight || 24;
      }

      let leftVal = item.leftPct + '%';
      if (window.innerWidth <= 680) {
        if (item.el.classList.contains('t-edge-left')) {
          leftVal = `calc(${item.leftPct}% + ${(0.28 * item.w).toFixed(1)}px)`;
        } else if (item.el.classList.contains('t-edge-right')) {
          leftVal = `calc(${item.leftPct}% - ${(0.32 * item.w).toFixed(1)}px)`;
        }
      }

      ring.style.width = Math.round(item.w + 14) + 'px';
      ring.style.height = Math.round(item.h + 12) + 'px';
      ring.style.left = leftVal;
      ring.style.top = item.topPct + '%';
      ring.classList.add('active');
    },

    syncPeekUI: (item) => {
      const { el, peekBtn } = TooltipManager.els;
      if (!el) return;
      el.classList.toggle('is-peeking', STATE.isPeeking);
      el.classList.toggle('is-peek-top', STATE.isPeeking && Boolean(item && item.topPct >= 66));
      if (peekBtn) {
        peekBtn.classList.toggle('is-active', STATE.isPeeking);
        peekBtn.textContent = STATE.isPeeking ? '📜 Κάρτα' : '👁️ Θέση';
      }
    },

    togglePeek: () => {
      if (!TooltipManager.isOpen) return;
      STATE.isPeeking = !STATE.isPeeking;
      const item = STATE.currentPlaceId ? MapManager.itemById.get(STATE.currentPlaceId) : null;
      TooltipManager.syncPeekUI(item);
      if (item) TooltipManager.positionTargetRing(item);
    },

    step: (dir) => {
      const list = STATE.activeItems;
      if (!list.length) return;
      let idx = list.findIndex(it => it.id === STATE.currentPlaceId);
      if (idx === -1) idx = 0;
      else idx = (idx + dir + list.length) % list.length;
      TooltipManager.show(list[idx].id, true);
    },

    show: (placeId, keepPeekMode = false) => {
      const data = PLACES_DB[placeId];
      const { el, title, desc, img, counter, ttsBtn, peekBtn, prevBtn, nextBtn } = TooltipManager.els;
      if (!data || !el) return;

      const item = MapManager.itemById.get(placeId);
      if (item?.el && !item.w) {
        item.w = item.el.offsetWidth || 84;
        item.h = item.el.offsetHeight || 24;
      }

      NarrationManager1.stop();
      if (ttsBtn && NarrationManager1.supported) ttsBtn.hidden = false;

      TooltipManager.clearTargetHighlight();

      if (!keepPeekMode) STATE.isPeeking = false;
      STATE.currentPlaceId = placeId;
      const isNewDiscovery = !STATE.visitedIds.has(placeId);
      STATE.visitedIds.add(placeId);
      if (isNewDiscovery) StorageManager1.save();

      if (item?.el) {
        item.el.classList.add('visited-banner', 'is-map-target');
      }
      MapManager.updateSubtitle();

      if (title) title.innerHTML = data.title || "";
      if (desc) {
        desc.innerHTML = data.desc || "";
        desc.scrollTop = 0;
      }

      const list = STATE.activeItems;
      const idx = list.findIndex(it => it.id === placeId);
      const canStep = idx !== -1 && list.length > 1;
      if (counter) {
        counter.textContent = idx !== -1 ? `🏘️ Οικισμός ${idx + 1} / ${list.length}` : '🏘️ Οικισμός';
      }
      if (prevBtn) prevBtn.hidden = !canStep;
      if (nextBtn) nextBtn.hidden = !canStep;
      if (peekBtn) peekBtn.hidden = !item;

      if (canStep) {
        MapManager.warmImage(list[(idx + 1) % list.length].id);
        MapManager.warmImage(list[(idx - 1 + list.length) % list.length].id);
      }

      if (data.img && img) {
        const fastUrl = toFastMapImg1(data.img);
        img.decoding = 'async';
        if (img.dataset.currentSrc !== fastUrl) {
          img.style.opacity = '0';
          const revealImg = () => {
            if (img.dataset.currentSrc === fastUrl) img.style.opacity = '1';
          };
          img.onload = () => {
            if (img.decode) img.decode().then(revealImg).catch(revealImg);
            else revealImg();
          };
          img.onerror = () => {
            img.onerror = () => {
              delete img.dataset.currentSrc;
              img.style.display = 'none';
            };
            img.src = data.img;
          };
          img.dataset.currentSrc = fastUrl;
          img.src = fastUrl;
          if (img.complete && img.naturalWidth > 0) revealImg();
        } else {
          img.style.opacity = '1';
        }
        img.style.display = 'block';
      } else if (img) {
        img.onload = null;
        img.onerror = null;
        delete img.dataset.currentSrc;
        img.removeAttribute('src');
        img.style.display = 'none';
      }

   TooltipManager.syncPeekUI(item);
      if (item) TooltipManager.positionTargetRing(item);

      el.classList.add('active');
      TooltipManager.isOpen = true;
      MotionManager.setTooltip(true);
    },

    hide: () => {
      NarrationManager1.stop();
      const { el, peekBtn } = TooltipManager.els;
      TooltipManager.clearTargetHighlight();
      STATE.currentPlaceId = null;
      STATE.isPeeking = false;
      if (el) el.classList.remove('active', 'is-peeking', 'is-peek-top');
      if (peekBtn) {
        peekBtn.classList.remove('is-active');
        peekBtn.textContent = '👁️ Θέση';
      }
    TooltipManager.isOpen = false;
      MotionManager.setTooltip(false);
    }
  };

  // ==========================================
  // 4β. MOTION MANAGER (Παύση κίνησης & Auto-Idle 25s)
  // ==========================================
  const MotionManager = (() => {
    const flags = {
      tabHidden: document.hidden,
      offScreen: false,
      scrolling: false,
      touchMoving: false,
      idle: false,
      tooltipOpen: false,
      codexOpen: false
    };

    let root = null;
    let scrollTimer = null;
    let idleTimer = null;
    let lastIdleReset = 0;
  let activeListeners = false;
    let isPaused = false;
    let isHardPaused = false;
    let tStartX = 0;
    let tStartY = 0;

    const update = () => {
      if (!root) return;
      const hardPause = flags.tabHidden || flags.offScreen || flags.scrolling || flags.touchMoving;
      const shouldPause = hardPause || flags.idle || flags.tooltipOpen || flags.codexOpen;
      if (hardPause !== isHardPaused) {
        isHardPaused = hardPause;
        root.classList.toggle('pt-hard-paused-1', hardPause);
      }
      if (shouldPause !== isPaused) {
        isPaused = shouldPause;
        root.classList.toggle('pt-anim-paused-1', shouldPause);
      }
    };

    const wakeIdle = (force = false) => {
      const now = performance.now();
      if (!force && !flags.idle && (now - lastIdleReset < 1500)) return;
      lastIdleReset = now;

      const wasIdle = flags.idle;
      flags.idle = false;
      clearTimeout(idleTimer);

      if (!flags.tabHidden && !flags.offScreen && !flags.tooltipOpen && !flags.codexOpen) {
        idleTimer = setTimeout(() => {
          flags.idle = true;
          update();
        }, CONFIG.idleTimeoutMs);
      }

      if (wasIdle) update();
    };

    const onScroll = (e) => {
      if (e && e.target && (e.target.id === 'tt-desc-1' || e.target.id === 'tcx-grid-1')) return;
      if (!flags.scrolling) {
        flags.scrolling = true;
        update();
      }
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        flags.scrolling = false;
        wakeIdle(true);
        update();
      }, 160);
    };

    const onTouchStart = (e) => {
      wakeIdle();
      if (e.target && e.target.closest && e.target.closest('#tolkien-tooltip-1, #tolkien-codex-1')) return;
      if (e.touches.length === 1) {
        tStartX = e.touches[0].clientX;
        tStartY = e.touches[0].clientY;
      } else if (e.touches.length > 1 && !flags.touchMoving) {
        flags.touchMoving = true;
        update();
      }
    };

    const onTouchMove = (e) => {
      if (flags.touchMoving) return;
      if (e.target && e.target.closest && e.target.closest('#tolkien-tooltip-1, #tolkien-codex-1')) return;
      if (e.touches.length > 1 ||
          Math.abs(e.touches[0].clientX - tStartX) > 7 ||
          Math.abs(e.touches[0].clientY - tStartY) > 7) {
        flags.touchMoving = true;
        update();
      }
    };

    const onTouchEnd = (e) => {
      if (!e.touches || e.touches.length === 0) {
        if (!flags.touchMoving) return;
        flags.touchMoving = false;
        onScroll();
      }
    };

    const onPointerWake = (e) => {
      if (e.pointerType !== 'touch') wakeIdle();
    };

    const syncListeners = (enable) => {
      if (enable && !activeListeners) {
        window.addEventListener('scroll', onScroll, { capture: true, passive: true });
        window.addEventListener('touchstart', onTouchStart, { capture: true, passive: true });
        window.addEventListener('touchmove', onTouchMove, { capture: true, passive: true });
        window.addEventListener('touchend', onTouchEnd, { capture: true, passive: true });
        window.addEventListener('touchcancel', onTouchEnd, { capture: true, passive: true });
        root.addEventListener('pointerdown', onPointerWake, { passive: true });
        root.addEventListener('pointermove', onPointerWake, { passive: true });
        activeListeners = true;
      } else if (!enable && activeListeners) {
        window.removeEventListener('scroll', onScroll, true);
        window.removeEventListener('touchstart', onTouchStart, true);
        window.removeEventListener('touchmove', onTouchMove, true);
        window.removeEventListener('touchend', onTouchEnd, true);
        window.removeEventListener('touchcancel', onTouchEnd, true);
        root.removeEventListener('pointerdown', onPointerWake);
        root.removeEventListener('pointermove', onPointerWake);
        activeListeners = false;
        clearTimeout(scrollTimer);
        clearTimeout(idleTimer);
        flags.scrolling = false;
        flags.touchMoving = false;
      }
    };

    return {
      setTooltip: (isOpen) => {
        flags.tooltipOpen = Boolean(isOpen);
        if (flags.tooltipOpen) {
          clearTimeout(scrollTimer);
          clearTimeout(idleTimer);
          flags.scrolling = false;
        } else {
          wakeIdle(true);
        }
        update();
      },
      setCodex: (isOpen) => {
        flags.codexOpen = Boolean(isOpen);
        if (flags.codexOpen) {
          clearTimeout(scrollTimer);
          clearTimeout(idleTimer);
          flags.scrolling = false;
        } else {
          wakeIdle(true);
        }
        update();
      },
      init: (widgetRoot) => {
        root = widgetRoot;
        if (!root) return;

    if (!document.getElementById('pt-motion-style-1')) {
          const style = document.createElement('style');
          style.id = 'pt-motion-style-1';
          style.textContent = `
            .pt-anim-paused-1 #map-area .t-boat,
            .pt-anim-paused-1 #map-area .t-dolphin,
            .pt-anim-paused-1 #map-area .t-bird,
            .pt-anim-paused-1 #map-area .compass-needle,
            .pt-anim-paused-1 #map-area .banner-peristasi .banner-label::after,
            .pt-hard-paused-1 #map-target-ring-1 {
              animation-play-state: paused !important;
            }
          `;
          document.head.appendChild(style);
        }

        document.addEventListener('visibilitychange', () => {
          flags.tabHidden = document.hidden;
          if (document.hidden) {
            AudioManager.stop();
            clearTimeout(idleTimer);
          } else {
            wakeIdle(true);
          }
          syncListeners(!flags.tabHidden && !flags.offScreen);
          update();
        });

        window.addEventListener('blur', () => {
          if (flags.touchMoving) {
            flags.touchMoving = false;
            update();
          }
        }, { passive: true });

        if ('IntersectionObserver' in window) {
          const io = new IntersectionObserver((entries) => {
            for (const entry of entries) {
              flags.offScreen = !entry.isIntersecting;
            }
            const shouldBeActive = !flags.tabHidden && !flags.offScreen;
            syncListeners(shouldBeActive);
            if (shouldBeActive) wakeIdle(true);
            else clearTimeout(idleTimer);
            update();
          }, { threshold: 0.05 });
          io.observe(root);
        } else {
          syncListeners(true);
          wakeIdle(true);
        }

        update();
      }
    };
  })();

 // ==========================================
  // 5. MAP MANAGER (Διαχείριση Χάρτη & Banners)
  // ==========================================
  const FILTER_TITLES_1 = Object.freeze({
    groupA: '⭐ Βασικοί Οικισμοί',
    groupB: '🧭 Ορεινά & Παραθαλάσσια',
    all:    '🗺️ Όλοι οι Οικισμοί'
  });

  const MapManager = {
    root: null,
    mapEl: null,
    subtitleEl: null,
    filterTabs: [],
    banners: [],
    itemById: new Map(),
    warmedUrls: new Set(),

    init: () => {
      const mapEl = document.getElementById('map-area');
      if (!mapEl) return;

      MapManager.mapEl = mapEl;
      MapManager.root = mapEl.closest('.pieria-tolkien-widget-1') || mapEl;
      MapManager.subtitleEl = document.getElementById('pt-subtitle-1') || MapManager.root.querySelector('.pt-subtitle-1');
      MapManager.filterTabs = Array.from(MapManager.root.querySelectorAll('.pt-filter-tab-1'));

      MapManager.banners = Array.from(mapEl.querySelectorAll('.t-banner'), el => {
        const id = MapManager.getPlaceId(el);
        if (id) el.dataset.place = id;
        const topPct = parseFloat(el.style.top) || 50;
        const leftPct = parseFloat(el.style.left) || 50;

        if (leftPct <= 18) el.classList.add('t-edge-left');
        else if (leftPct >= 84) el.classList.add('t-edge-right');

        const item = {
          el,
          id,
          topPct,
          leftPct,
          isGroupA: Boolean(id && CONFIG.groupA.has(id)),
          isGroupB: Boolean(id && CONFIG.groupB.has(id))
        };
        if (id) MapManager.itemById.set(id, item);
        return item;
      });

      // Γεωγραφική ταξινόμηση (Βορράς -> Νότος σε ζώνες, και Δύση -> Ανατολή)
      MapManager.banners.sort((a, b) => {
        const bandA = Math.round(a.topPct / 12);
        const bandB = Math.round(b.topPct / 12);
        return bandA !== bandB ? bandA - bandB : a.leftPct - b.leftPct;
      });

      MotionManager.init(MapManager.root);
      StorageManager1.load();
      MapManager.setFilter('groupA', true);
      MapManager.setupEvents();
    },

    getPlaceId: (banner) => {
      const rawId = banner.dataset.place || (banner.getAttribute('onclick') || '').match(/['"]([^'"]+)['"]/)?.[1];
      return rawId ? rawId.toLowerCase() : null;
    },

    setFilter: (mode, isFirstLoad = false) => {
      if (!FILTER_TITLES_1[mode]) return;
      if (STATE.isCodexOpen) CodexManager1.close();

      if (!isFirstLoad && STATE.filterMode === mode) {
        TooltipManager.hide();
        return;
      }

      TooltipManager.hide();
      if (!isFirstLoad) AudioManager.play();

      STATE.filterMode = mode;

      for (const tab of MapManager.filterTabs) {
        const active = tab.dataset.arg1 === mode;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      }

      const activeList = [];
      for (const b of MapManager.banners) {
        const isVis = mode === 'all'
          ? Boolean(b.id)
          : (mode === 'groupA' ? b.isGroupA : b.isGroupB);

        if (isVis) activeList.push(b);
        b.el.classList.toggle('visible-group', isVis);
        b.el.classList.toggle('hidden-group', !isVis);
      }

      STATE.activeItems = activeList;
      MapManager.updateSubtitle();
    },

    updateSubtitle: () => {
      const codexCnt = document.getElementById('pt-codex-cnt-1');
      if (codexCnt) {
        codexCnt.textContent = `${STATE.visitedIds.size}/${MapManager.banners.length}`;
      }
      if (!MapManager.subtitleEl) return;
      const label = FILTER_TITLES_1[STATE.filterMode] || 'Πιερία';
      const total = STATE.activeItems.length;
      let seen = 0;
      for (const it of STATE.activeItems) {
        if (STATE.visitedIds.has(it.id)) seen++;
      }
      MapManager.subtitleEl.textContent = `${label} · Ανακαλύψατε ${seen} από ${total}`;
    },

    setupEvents: () => {
      const isDesktop = window.matchMedia("(min-width: 1000px) and (pointer: fine)").matches;
      let lastWarmBanner = null;
      const onWarm = (e) => {
        const banner = e.target.closest('.t-banner');
        if (!banner || banner === lastWarmBanner) return;
        lastWarmBanner = banner;
        const placeId = banner.dataset.place;
        if (placeId) MapManager.warmImage(placeId);
      };
      MapManager.mapEl.addEventListener('pointerdown', onWarm, { passive: true });
      if (isDesktop) {
        MapManager.mapEl.addEventListener('pointerover', onWarm, { passive: true });
      }

      MapManager.root.addEventListener('click', (e) => {
        const cmdBtn = e.target.closest('[data-cmd1]');
        if (cmdBtn) {
          e.preventDefault();
          switch (cmdBtn.dataset.cmd1) {
            case 'setFilter1':          MapManager.setFilter(cmdBtn.dataset.arg1, false); break;
            case 'prevPlace1':          TooltipManager.step(-1); break;
            case 'nextPlace1':          TooltipManager.step(1); break;
            case 'peekPlace1':          TooltipManager.togglePeek(); break;
            case 'speakPlace1':         NarrationManager1.toggle(); break;
            case 'openCodex1':          STATE.isCodexOpen ? CodexManager1.close() : CodexManager1.open(); break;
            case 'closeCodex1':         CodexManager1.close(); break;
            case 'setCodexTab1':        CodexManager1.setTab(cmdBtn.dataset.arg1); break;
            case 'toggleCodexUnfound1': CodexManager1.toggleUnfound(); break;
            case 'jumpToPlace1':        CodexManager1.jumpTo(cmdBtn.dataset.arg1); break;
            case 'resetProgress1':      CodexManager1.handleReset(); break;
            case 'hidePlace1':          TooltipManager.hide(); break;
            case 'toggleSound1':        AudioManager.toggle(cmdBtn); break;
          }
          return;
        }

        const banner = e.target.closest('.t-banner');
        if (banner) {
          e.preventDefault();
          if (STATE.isCodexOpen) CodexManager1.close();
          const placeId = banner.dataset.place;
          if (placeId) TooltipManager.show(placeId, false);
          return;
        }

        const codexEl = CodexManager1.els.el;
        if (STATE.isCodexOpen && codexEl && !codexEl.contains(e.target)) {
          CodexManager1.close();
        }

        const tooltipEl = TooltipManager.els.el;
        if (TooltipManager.isOpen && tooltipEl && !tooltipEl.contains(e.target)) {
          TooltipManager.hide();
        }
      });

      const tooltipEl = TooltipManager.els.el;
      if (tooltipEl) {
        let swX = 0, swY = 0;
        tooltipEl.addEventListener('touchstart', (e) => {
          if (e.touches.length !== 1) return;
          swX = e.touches[0].clientX;
          swY = e.touches[0].clientY;
        }, { passive: true });

        tooltipEl.addEventListener('touchend', (e) => {
          if (!TooltipManager.isOpen || !e.changedTouches.length) return;
          const dx = e.changedTouches[0].clientX - swX;
          const dy = e.changedTouches[0].clientY - swY;
          if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4 && STATE.activeItems.length > 1) {
            TooltipManager.step(dx < 0 ? 1 : -1);
          }
        }, { passive: true });
      }

      document.addEventListener('click', (e) => {
        if (!MapManager.root.contains(e.target)) {
          if (STATE.isCodexOpen) CodexManager1.close();
          if (TooltipManager.isOpen) TooltipManager.hide();
          if (e.target.closest('[data-cmd]')) {
            AudioManager.stop();
            NarrationManager1.stop();
          }
        }
      }, true);

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          if (STATE.isCodexOpen) { e.preventDefault(); CodexManager1.close(); return; }
          if (TooltipManager.isOpen) { e.preventDefault(); TooltipManager.hide(); return; }
        }
        if (!TooltipManager.isOpen) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); TooltipManager.step(1); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); TooltipManager.step(-1); }
      });

    window.addEventListener('pt:audio-start', (e) => {
        if (e.detail !== AudioManager) AudioManager.stop();
        if (e.detail !== NarrationManager1) NarrationManager1.stop();
      });

      const resetBannerSizeCache = () => {
        for (const b of MapManager.banners) { b.w = 0; b.h = 0; }
        if (STATE.currentPlaceId && TooltipManager.els.ring?.classList.contains('active')) {
          const cur = MapManager.itemById.get(STATE.currentPlaceId);
          if (cur) TooltipManager.positionTargetRing(cur);
        }
      };
      window.addEventListener('resize', resetBannerSizeCache, { passive: true });
      document.fonts?.ready?.then(resetBannerSizeCache).catch(() => {});
    },

    warmImage: (placeId) => {
      const rawUrl = PLACES_DB[placeId]?.img;
      if (!rawUrl) return;
      const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (conn && (conn.saveData || /2g/.test(conn.effectiveType || ''))) return;
      const fastUrl = toFastMapImg1(rawUrl);
      if (!fastUrl || MapManager.warmedUrls.has(fastUrl)) return;
      MapManager.warmedUrls.add(fastUrl);
      const im = new Image();
      im.decoding = 'async';
      im.src = fastUrl;
      im.decode?.().catch(() => {});
    }
  };

// ==========================================
  // 5β. ΜΝΗΜΗ ΠΡΟΟΔΟΥ & ΒΙΒΛΙΟ ΟΙΚΙΣΜΩΝ
  // ==========================================
  const SAVE_KEY_1 = 'pieria_villages_save_v1';

  const StorageManager1 = {
    load() {
      try {
        const raw = localStorage.getItem(SAVE_KEY_1);
        if (!raw) return;
        const data = JSON.parse(raw);
        if (Array.isArray(data?.visited)) {
          for (const id of data.visited) {
            const item = MapManager.itemById.get(id);
            if (item) {
              STATE.visitedIds.add(id);
              item.el.classList.add('visited-banner');
            }
          }
        }
      } catch (_) {}
    },

    save() {
      try {
        localStorage.setItem(SAVE_KEY_1, JSON.stringify({
          visited: Array.from(STATE.visitedIds)
        }));
      } catch (_) {}
    },

    clear() {
      try { localStorage.removeItem(SAVE_KEY_1); } catch (_) {}
      STATE.visitedIds.clear();
      for (const b of MapManager.banners) {
        b.el.classList.remove('visited-banner');
      }
      MapManager.updateSubtitle();
    }
  };

  const EMOJI_RE_1 = /(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/gu;

  const CodexManager1 = {
    _els: null,
    metaCache: new Map(),

    get els() {
      if (!this._els) {
        this._els = {
          el: document.getElementById('tolkien-codex-1'),
          progFill: document.getElementById('tcx-prog-fill-1'),
          progTxt: document.getElementById('tcx-prog-txt-1'),
          tabs: Array.from(document.querySelectorAll('#tcx-tabs-1 .tcx-tab-1')),
          grid: document.getElementById('tcx-grid-1'),
          unfoundBtn: document.getElementById('tcx-filter-unfound-1'),
          resetBtn: document.getElementById('tcx-reset-btn-1')
        };
      }
      return this._els;
    },

    getParsedMeta(placeId) {
      if (this.metaCache.has(placeId)) return this.metaCache.get(placeId);
      const rawTitle = PLACES_DB[placeId]?.title || placeId;
      const matches = rawTitle.match(EMOJI_RE_1);
      const icon = matches ? matches[matches.length - 1] : '🏘️';
      const cleanTitle = rawTitle.replace(EMOJI_RE_1, '').replace(/[\uFE0E\uFE0F]/g, '').replace(/\s+/g, ' ').trim();
      const res = { icon, cleanTitle };
      this.metaCache.set(placeId, res);
      return res;
    },

    getGeoHint(item) {
      if (item.id === 'agiosdimitrios') return '🏔️ Στενό Πέτρας';
      if (item.leftPct >= 63) return '⚓ Ακτές Πιερίας';
      if (item.topPct <= 42 && item.leftPct <= 40) return '🌲 Πιέρια Όρη';
      if (item.topPct >= 60 && item.leftPct <= 38) return '🏔️ Όλυμπος';
      if (item.topPct >= 55 && item.leftPct <= 51) return '⛰️ Πρόποδες Ολύμπου';
      if (item.topPct <= 36) return '🌾 Βόρεια Πιερία';
      return '🏘️ Κάμπος Κατερίνης';
    },

    getTabItems(tab) {
      if (tab === 'groupA') return MapManager.banners.filter(b => b.isGroupA);
      if (tab === 'groupB') return MapManager.banners.filter(b => b.isGroupB);
      return MapManager.banners.filter(b => Boolean(b.id));
    },

    open() {
      const { el } = this.els;
      if (!el) return;
      TooltipManager.hide();

      STATE.codexTab = STATE.filterMode || 'all';
      STATE.isCodexOpen = true;
      this.clearResetConfirm();
      this.render();
      el.classList.add('active');
      el.setAttribute('aria-hidden', 'false');
      MotionManager.setCodex(true);
    },

    close() {
      const { el } = this.els;
      if (!STATE.isCodexOpen || !el) return;
      STATE.isCodexOpen = false;
      this.clearResetConfirm();
      el.classList.remove('active');
      el.setAttribute('aria-hidden', 'true');
      MotionManager.setCodex(false);
    },

    setTab(tab) {
      if (!tab || STATE.codexTab === tab) return;
      STATE.codexTab = tab;
      this.render();
      if (this.els.grid) this.els.grid.scrollTop = 0;
    },

    toggleUnfound() {
      STATE.codexOnlyUnfound = !STATE.codexOnlyUnfound;
      const { unfoundBtn } = this.els;
      if (unfoundBtn) {
        unfoundBtn.classList.toggle('is-active', STATE.codexOnlyUnfound);
        unfoundBtn.textContent = STATE.codexOnlyUnfound ? '📋 Εμφάνιση Όλων' : '🔍 Μόνο Ανεξερεύνητα';
      }
      this.render();
    },

    render() {
      const { progFill, progTxt, tabs, grid } = this.els;
      if (!grid) return;

      const totalAll = MapManager.banners.length || 1;
      const foundAll = STATE.visitedIds.size;
      const pct = Math.round((foundAll / totalAll) * 100);

      if (progFill) progFill.style.width = pct + '%';
      if (progTxt) progTxt.textContent = `${foundAll} / ${MapManager.banners.length} (${pct}%)`;

      const tabLabels = {
        all:    '🗺️ Όλα',
        groupA: '⭐ Βασικά',
        groupB: '🧭 Υπόλοιπα'
      };
      for (const btn of tabs) {
        const key = btn.dataset.arg1;
        const list = this.getTabItems(key);
        const done = list.reduce((acc, it) => acc + (STATE.visitedIds.has(it.id) ? 1 : 0), 0);
        btn.textContent = `${tabLabels[key]} ${done}/${list.length}`;
        btn.classList.toggle('is-active', key === STATE.codexTab);
      }

      const pool = this.getTabItems(STATE.codexTab);
      const visibleList = [];
      pool.forEach((item, idx) => {
        const found = STATE.visitedIds.has(item.id);
        if (STATE.codexOnlyUnfound && found) return;
        visibleList.push({ item, idx, found });
      });

      if (!visibleList.length) {
        grid.innerHTML = `<div class="tcx-empty-1">🎉 Συγχαρητήρια! Έχεις ανακαλύψει όλους τους οικισμούς αυτής της κατηγορίας!</div>`;
        return;
      }

      grid.innerHTML = visibleList.map(({ item, idx, found }) => {
        if (found) {
          const meta = this.getParsedMeta(item.id);
          return `<button type="button" class="tcx-card-1" data-cmd1="jumpToPlace1" data-arg1="${item.id}">` +
                   `<span class="tcx-ic-1">${meta.icon}</span>` +
                   `<span class="tcx-meta-1">` +
                     `<div class="tcx-name-1">${meta.cleanTitle}</div>` +
                     `<div class="tcx-sub-1">✓ Ανακαλύφθηκε · Προβολή</div>` +
                   `</span>` +
                 `</button>`;
        }
        return `<button type="button" class="tcx-card-1 is-unfound" data-cmd1="jumpToPlace1" data-arg1="${item.id}">` +
                 `<span class="tcx-ic-1">❔</span>` +
                 `<span class="tcx-meta-1">` +
                   `<div class="tcx-name-1">Οικισμός #${idx + 1}</div>` +
                   `<div class="tcx-sub-1">${this.getGeoHint(item)} · Εντόπισέ τον!</div>` +
                 `</span>` +
               `</button>`;
      }).join('');
    },

    pulseHint(item) {
      TooltipManager.clearTargetHighlight();
      STATE.currentPlaceId = item.id;
      item.el.classList.add('is-map-target');
      TooltipManager.positionTargetRing(item);
      TooltipManager.els.ring?.classList.add('is-hint-beacon');

      if (window.innerWidth <= 768) {
        item.el.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      }

      STATE.hintTimer = setTimeout(() => {
        if (!TooltipManager.isOpen) TooltipManager.clearTargetHighlight();
      }, 3800);
    },

    jumpTo(placeId) {
      const item = MapManager.itemById.get(placeId);
      if (!item) return;
      const isFound = STATE.visitedIds.has(placeId);
      this.close();

      const needsAll = (STATE.filterMode === 'groupA' && !item.isGroupA) ||
                       (STATE.filterMode === 'groupB' && !item.isGroupB);
      if (needsAll) {
        MapManager.setFilter('all', true);
      }

      if (isFound) {
        TooltipManager.show(placeId, false);
      } else {
        this.pulseHint(item);
      }
    },

    clearResetConfirm() {
      clearTimeout(STATE.resetConfirmTimer);
      STATE.resetConfirmTimer = null;
      const { resetBtn } = this.els;
      if (resetBtn) {
        resetBtn.classList.remove('is-confirming');
        resetBtn.textContent = '🔄 Μηδενισμός';
      }
    },

    handleReset() {
      const { resetBtn } = this.els;
      if (!resetBtn) return;
      if (!resetBtn.classList.contains('is-confirming')) {
        resetBtn.classList.add('is-confirming');
        resetBtn.textContent = '⚠️ Σίγουρα; Πάτα ξανά';
        STATE.resetConfirmTimer = setTimeout(() => this.clearResetConfirm(), 3500);
        return;
      }
      this.clearResetConfirm();
      StorageManager1.clear();
      this.render();
    }
  };

  // ==========================================
  // 6. ΕΚΚΙΝΗΣΗ (Άμεση εκτέλεση για Blogger)
  // ==========================================
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', MapManager.init);
  } else {
    MapManager.init();
  }

})();
