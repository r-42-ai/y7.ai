'use strict';

/* =====================================================================
   INDO-ZAHLEN
   Die Sonderlektion Zählen ohne Bühne: die indonesischen Zahlwörter
   von null bis tausend (wort und zurück baca), die sechs Bereiche, der
   Planer einer Runde und ihre Aufgaben für Uebungen.zeigen, Ablenker
   und Kacheln, die Diagnose einer falschen Antwort, Sterne, Erfolge und
   der eigene Stand (nea.igel.zahlen, nie im Stand des Kurses). Was auf
   der Bühne geschieht (Karte, Stimme, Äpfel, Speichern), macht
   zaehlen.js; welche Listen von Percik und Pieks es dazu ruft, steht in
   LISTEN.

   Ein einziges Global, ZAHLEN_INDO. texte.js hat schon EINER (die
   deutschen Zahlwörter), und alle Skripte der Seite teilen sich einen
   Bereich: Ein zweites const gleichen Namens bräche die ganze Datei ab.
   Darum steht alles in einer Klammer.

   Die Datei läuft im Browser, in Node (require) und im Service Worker
   (importScripts). Sie fasst weder die Seite noch einen Speicher noch
   die Uhr an. Was sie von den Nachbarn braucht (kursAufbereiten aus
   vokabeln.js, VOK_INDO, Lernen, zahlwortGross und OTTER aus texte.js,
   INDO_TEXTE), holt sie erst beim Aufruf: Der Service Worker lädt sie
   nur für alleZahlClips, und indo-texte.js fragt erst in alleIndoClips
   nach ihr.

   Jede Zahl von 0 bis 1000 ist am Stück aufgenommen, 1001 Aufnahmen.
   Aus zwei Stücken zusammengesetzt (tiga ratus · empat puluh lima)
   klang sie wie zwei Teile: Die Stimme senkt sich am Ende des ersten.
   17 davon sind Karten aus Pelajaran 2: gleicher Text, gleiche Stimme,
   also dieselbe Datei. Langsam spielt eine Zahl Stück für Stück
   (Hunderter, Zehner, Einer) aus denselben Aufnahmen.

   Nach jeder Änderung muss ZAHLEN_INDO.pruefen() eine leere Liste geben.
   pruefe.mjs (Prüfung 21) prüft dazu Planer, Aufgaben, Diagnose, Stand
   und die Namen, die zaehlen.js ruft.
   ===================================================================== */

const ZAHLEN_INDO = (() => {
  // Die Nachbarn: in Node über require, im Browser und im Service Worker ihre Globalen. Erst beim Aufruf
  // gefragt, darum genügt dem Service Worker diese Datei allein.
  const NODE = typeof module !== 'undefined' && typeof require === 'function';
  const nachbar = (datei, globale) => (NODE ? require(datei) : globale());
  const texte = () => nachbar('./texte.js', () => ({ zahlwortGross, OTTER }));
  const baukasten = () => nachbar('./vokabeln.js', () => ({ kursAufbereiten, kursStrukturPruefen, ohneKlammern }));
  const vokIndo = () => nachbar('./indo-vokabeln.js', () => VOK_INDO);
  // Sein Name steht nur in texte.js (OTTER). Fehlt er, bleibt die Zeile ohne.
  const otterName = () => {
    try {
      return texte().OTTER.name || '';
    } catch (err) {
      return '';
    }
  };

  // Zufall wie Lernen.zufall: austauschbar, damit pruefe.mjs jeden Lauf gleich würfelt
  const zufall = () => self.zufall();
  const mische = (liste, zuf) => {
    for (let i = liste.length - 1; i > 0; i--) {
      const j = Math.floor(zuf() * (i + 1));
      [liste[i], liste[j]] = [liste[j], liste[i]];
    }
    return liste;
  };
  const eins = (liste, zuf) => liste[Math.floor(zuf() * liste.length)];
  const bis = (von, nach, schritt = 1) => {
    const liste = [];
    for (let x = von; x <= nach; x += schritt) liste.push(x);
    return liste;
  };

  /* =====================================================================
     Zahlwörter
     ===================================================================== */

  const EINER = ['nol', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan'];
  const gueltig = n => Number.isInteger(n) && n >= 0 && n <= 1000;

  // Vorne an einem Wort wird satu zur Silbe se- (sepuluh, sebelas). Von elf bis neunzehn hängt belas hinten
  // an wie im Deutschen das -zehn; sonst kommen die Zehner zuerst, so wie die Ziffern stehen.
  function unterHundert(n) {
    if (n < 10) return EINER[n];
    if (n === 10) return 'sepuluh';
    if (n === 11) return 'sebelas';
    if (n < 20) return EINER[n - 10] + ' belas';
    const z = Math.floor(n / 10), e = n % 10;
    return EINER[z] + ' puluh' + (e ? ' ' + EINER[e] : '');
  }
  // Hunderter gehen wie die Zehner (dua ratus, seratus), leere Zehner sagt man nicht mit (tiga ratus lima).
  // Ausserhalb von 0 bis 1000: null.
  function wort(n) {
    if (!gueltig(n)) return null;
    if (n === 1000) return 'seribu';
    if (n < 100) return unterHundert(n);
    const h = Math.floor(n / 100), r = n % 100;
    return (h === 1 ? 'seratus' : EINER[h] + ' ratus') + (r ? ' ' + unterHundert(r) : '');
  }

  // Indonesisch zurück zur Zahl, von links nach rechts gelesen wie gesprochen: ein Zahlwort, dann sein
  // Stellenwort, die grossen Stellen zuerst. Gibt { zahl } oder { fehler }, und der Fehler sagt der Diagnose,
  // welche Regel fehlte: 'se' (satu vor belas, puluh, ratus, ribu), 'nol' (nol neben anderen Wörtern),
  // 'reihe' (eine Stelle nach einer kleineren), 'unbekannt' (kein Zahlwort, über tausend), 'leer'.
  const stelleVon = w => (w === 'ribu' ? 1000 : w === 'ratus' ? 100 : w === 'puluh' ? 10 : 0);
  function baca(text) {
    const w = String(text == null ? '' : text).toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!w.length) return { fehler: 'leer' };
    if (w.length === 1 && w[0] === 'nol') return { zahl: 0 };
    let summe = 0, i = 0, zuletzt = Infinity;
    while (i < w.length) {
      const a = w[i], b = w[i + 1], ziffer = EINER.indexOf(a);
      let wert, stelle = 1;
      if (a === 'nol') return { fehler: 'nol' };
      if (a === 'sepuluh') wert = 10;
      else if (a === 'sebelas') wert = 11;
      else if (a === 'seratus') [wert, stelle] = [1, 100];
      else if (a === 'seribu') [wert, stelle] = [1, 1000];
      else if (stelleVon(a) || a === 'belas') return { fehler: 'reihe' };
      else if (ziffer < 1) return { fehler: 'unbekannt' };
      else if (b === 'belas' || stelleVon(b)) {
        if (a === 'satu') return { fehler: 'se' };
        if (b === 'belas') wert = 10 + ziffer;
        else [wert, stelle] = [ziffer, stelleVon(b)];
        i++;
      } else wert = ziffer;
      i++;
      // Die Stelle dieses Stücks: Elf bis neunzehn füllen Zehner und Einer zugleich
      const platz = stelle === 1 ? (wert >= 10 ? 10 : 1) : stelle;
      if (platz >= zuletzt) return { fehler: 'reihe' };
      zuletzt = stelle === 1 && wert >= 10 ? 1 : platz;
      summe += wert * stelle;
    }
    return summe <= 1000 ? { zahl: summe } : { fehler: 'unbekannt' };
  }

  // Unter der Lösung: aus welchen Stücken die Zahl gebaut ist, Wort über Rechnung. 345: tiga ratus 3 × 100,
  // empat puluh 4 × 10, lima 5; 13: tiga belas 3 + 10. Unter zehn ist nichts gebaut.
  function bauplan(n) {
    if (!gueltig(n) || n < 10) return [];
    if (n === 1000) return [{ wort: 'seribu', rechnung: '1 × 1000' }];
    const teile = [], h = Math.floor(n / 100), r = n % 100, e = r % 10;
    if (h) teile.push({ wort: wort(h * 100), rechnung: h + ' × 100' });
    if (r === 10) teile.push({ wort: 'sepuluh', rechnung: '1 × 10' });
    else if (r > 10 && r < 20) teile.push({ wort: unterHundert(r), rechnung: (r - 10) + ' + 10' });
    else if (r >= 20) {
      teile.push({ wort: unterHundert(r - e), rechnung: Math.floor(r / 10) + ' × 10' });
      if (e) teile.push({ wort: EINER[e], rechnung: String(e) });
    } else if (r) teile.push({ wort: EINER[r], rechnung: String(r) });
    return teile;
  }

  // Das deutsche Zahlwort für die Dreher-Falle, in Schweizer Schreibung: zahlwortGross schreibt das Eszett
  const deutsch = n => texte().zahlwortGross(n).replace(/ß/g, 'ss');

  /* =====================================================================
     Aufnahmen
     ===================================================================== */

  // Normal spielt jede Zahl ihre eigene Aufnahme. Langsam: Hunderter, Zehner, Einer einzeln (tiga ratus ·
  // empat puluh · lima). Elf bis neunzehn und die Wörter mit se- bleiben ganz, denn ein belas oder puluh
  // allein gibt es nicht als Aufnahme.
  function langsam(n) {
    if (n === 1000) return ['seribu'];
    const aus = [], h = n >= 100 ? Math.floor(n / 100) * 100 : 0, r = n % 100;
    if (h) aus.push(wort(h));
    if (r >= 20 && r % 10) aus.push(unterHundert(r - (r % 10)), EINER[r % 10]);
    else if (r || !h) aus.push(unterHundert(r));
    return aus;
  }

  // Wie die Karten des Kurses (alleIndoClips in indo-texte.js): derselbe gedachte Satz davor, damit die Stimme
  // Indonesisch spricht, und keiner danach, denn dessen ersten Laut hängte sie an die Zahl. So sind die 17
  // Zahlen aus Pelajaran 2 dieselbe Datei wie ihre Karte.
  const VORHER = 'Dengarkan baik-baik, kata berikutnya adalah: ';
  function alleZahlClips() {
    return bis(0, 1000).map(n => ({ s: wort(n), v: 'i', gruppe: 'izahl', vorher: VORHER, nachher: '', tempo: 0.85, lebhaft: false }));
  }

  // Eine Zahl zum Abspielen: s ist das ganze Wort (für den Text), teile sind die Aufnahmen, die
  // Stimme.sprechen der Reihe nach spielt (pause: die Lücke davor, in Sekunden). Normal ist das eine,
  // langsam bis zu drei mit PAUSE_LANGSAM dazwischen.
  const PAUSE_LANGSAM = 0.35;
  function clipVon(n, lang) {
    const st = lang ? langsam(n) : [wort(n)];
    return { s: wort(n), v: 'i', teile: st.map((s, i) => (i ? { s, v: 'i', pause: PAUSE_LANGSAM } : { s, v: 'i' })) };
  }
  // Eine Zählreihe: Zahl um Zahl, jede ihre eigene Aufnahme, mit pause dazwischen (0,3 s, langsam 0,7 s)
  function reiheClip(zahlen, pause) {
    return { s: zahlen.map(wort).join(', '), v: 'i', teile: zahlen.map((n, i) => (i ? { s: wort(n), v: 'i', pause } : { s: wort(n), v: 'i' })) };
  }

  /* =====================================================================
     Die Bereiche. pool: die Zahlen einer Runde. raum: woher Ablenker und
     Pieks' Zettel kommen dürfen. reihe: die Zählreihe der Einführung.
     regel: ihre Zeile in o_zahl_regel (auch die Merkhilfe der Karte).
     besonders: zwei davon kommen in jede Runde. detektiv: Zahlen nach
     derselben Regel, aber nicht in der Reihe, mit zwei Beispielen aus
     ihr. weiter: Ziele beim Weiterzählen mit ihrem Schritt, eines davon
     über eine Grenze. mit: Reihen für «Zähl laut weiter».
     Jede Farbe hat zu Weiss mindestens 6,1:1 Kontrast (wie UNITES).
     ===================================================================== */

  const BEREICHE = {
    b1: { name: '0–10', titel: 'Null bis zehn', beispiel: 'nol, satu, dua …', farbe: '#0B6A85',
      pool: bis(0, 10), raum: [0, 10], reihe: bis(0, 10), regel: 0, besonders: [0, 4, 6, 9, 10], detektiv: null,
      weiter: [{ schritt: 1, ziele: bis(3, 10) }, { schritt: -1, ziele: bis(0, 7) }],
      mit: [[3, 4, 5, 6], [10, 9, 8, 7], [5, 6, 7, 8]] },
    b2: { name: '11–19', titel: 'Elf bis neunzehn', beispiel: 'sebelas, dua belas …', farbe: '#6D28D9',
      pool: bis(10, 19), raum: [0, 99], reihe: bis(10, 14), regel: 1, besonders: [11, 12, 17],
      detektiv: { zahlen: [16, 17, 18, 19], beispiele: [11, 12] },
      weiter: [{ schritt: 1, ziele: [20] }, { schritt: 1, ziele: bis(14, 19) }],
      mit: [[13, 14, 15, 16], [17, 18, 19, 20], [11, 12, 13, 14]] },
    b3: { name: 'Zehner', titel: 'Zehn, zwanzig, dreissig …', beispiel: 'sepuluh, dua puluh …', farbe: '#92400E',
      pool: bis(10, 100, 10), raum: [0, 100], reihe: bis(10, 50, 10), regel: 2, besonders: [10, 70, 100],
      detektiv: { zahlen: [60, 70, 80, 90], beispiele: [20, 30] },
      weiter: [{ schritt: 10, ziele: [100] }, { schritt: 10, ziele: bis(40, 90, 10) }],
      mit: [[30, 40, 50, 60], [70, 80, 90, 100], [10, 20, 30, 40]] },
    b4: { name: '21–99', titel: 'Zehner und Einer', beispiel: 'dua puluh satu …', farbe: '#1D4ED8',
      pool: bis(21, 99).filter(n => n % 10), raum: [0, 100], reihe: [20, 21, 22, 23], regel: 3, besonders: [21, 31, 47, 74, 89, 98],
      detektiv: { zahlen: [47, 52, 68, 85], beispiele: [21, 22] },
      weiter: [{ schritt: 1, ziele: bis(30, 90, 10) }, { schritt: 1, ziele: bis(24, 99).filter(n => n % 10) }],
      mit: [[37, 38, 39, 40], [58, 59, 60, 61], [77, 78, 79, 80]] },
    b5: { name: '100–999', titel: 'Die Hunderter', beispiel: 'seratus, dua ratus …', farbe: '#B91C1C',
      pool: bis(100, 999), raum: [0, 1000], reihe: bis(100, 400, 100), regel: 4, besonders: [101, 110, 115, 305, 315, 470, 999],
      detektiv: { zahlen: [450, 620, 830], beispiele: [100, 200] },
      weiter: [{ schritt: 100, ziele: bis(400, 900, 100) }, { schritt: 1, ziele: bis(200, 900, 100) }, { schritt: 10, ziele: [370, 480, 520, 650] }],
      mit: [[300, 400, 500, 600], [198, 199, 200, 201], [497, 498, 499, 500]] },
    // Alles gemischt, gezogen aus allen Stufen (planen). Tausend und die Zahl davor kommen in jede Runde.
    b6: { name: 'Bis 1000', titel: 'Alles bis tausend', beispiel: '… seribu', farbe: '#456B0F',
      pool: bis(0, 1000), raum: [0, 1000], reihe: [998, 999, 1000], regel: 5, besonders: [1000, 999], detektiv: null,
      weiter: [{ schritt: 1, ziele: [1000] }, { schritt: 100, ziele: [1000] }, { schritt: 1, ziele: bis(103, 999).filter(n => n % 100 < 3) }],
      mit: [[997, 998, 999, 1000], [700, 800, 900, 1000]] },
  };
  const REIHE = Object.keys(BEREICHE);
  const bereich = id => (REIHE.includes(id) ? BEREICHE[id] : null);
  const imRaum = (raum, m) => gueltig(m) && m >= raum[0] && m <= raum[1];

  /* =====================================================================
     Aufgabenarten. Eine Art ist die des Schritts, nur das Diktat (ein
     schreiben mit vorgabe 'ton') heisst hier diktat: Es hat seinen
     eigenen Lohn, seine eigene Erklärung und braucht den Ton.
     ===================================================================== */

  // Länger tippt niemand gern (sembilan ratus sembilan puluh sembilan); Buchstabe für Buchstabe gelegt wird
  // nur ein Wort, so lang wie im Kurs
  const SCHREIB_MAX = 24, LEGEN_MAX = 14;
  const woerterVon = n => wort(n).split(' ').length;
  const PASST = {
    bedeutung: () => true, finden: () => true, zettel: () => true,
    hoeren: () => true, lauschen: () => true,
    bauen: n => woerterVon(n) >= 2,
    // Der Dreher steckt in Zehnern mit Einern: 21 bis 99 ohne die vollen Zehner
    dreher: n => woerterVon(n) >= 2 && n % 10 > 0 && n % 100 > 20,
    legen: n => woerterVon(n) === 1 && wort(n).length <= LEGEN_MAX,
    schreiben: n => wort(n).length <= SCHREIB_MAX,
    diktat: n => wort(n).length <= SCHREIB_MAX,
  };
  const OHNE_TON = { hoeren: 'bedeutung', lauschen: 'finden', diktat: 'schreiben' };
  const BRAUCHT_TON = ['hoeren', 'lauschen', 'diktat', 'mitzaehlen'];
  const artVon = s => (s && s.art === 'schreiben' && s.vorgabe === 'ton' ? 'diktat' : s ? s.art : undefined);
  // Wo Ziffern auf der Karte stehen: Nur dort stimmt «Zähl die Ziffern noch einmal» (o_tipp_zahl_stelle)
  const ZIFFERN = ['bedeutung', 'hoeren', 'finden', 'zettel', 'legen', 'bauen', 'schreiben'];
  const mitZiffern = s => ZIFFERN.includes(artVon(s));
  // Was jede Art beim ersten Mal erklärt. Hören nach der Schreibweise und Legen sind wie im Kurs.
  const ERKLAER = {
    bedeutung: 'o_erklaer_zahl_bedeutung', hoeren: 'o_erklaer_zahl_hoeren', finden: 'o_erklaer_zahl_finden',
    weiter: 'o_erklaer_zahl_weiter', lauschen: 'o_erklaer_lauschen', legen: 'o_erklaer_legen', bauen: 'o_erklaer_zahl_bauen',
    dreher: 'o_erklaer_zahl_dreher', zettel: 'o_erklaer_zahl_zettel', schreiben: 'o_erklaer_zahl_schreiben',
    diktat: 'o_erklaer_zahl_diktat', mitzaehlen: 'o_erklaer_zahl_mitzaehlen', paare: 'o_erklaer_zahl_paare',
  };
  // Äpfel beim ersten Versuch, wie im Kurs. Zweiter Versuch, Nachbauen und Wiederholung zahlen einen.
  const APFEL = { kennen: 0, bedeutung: 1, hoeren: 1, finden: 2, lauschen: 2, weiter: 2, zettel: 2, legen: 3,
    bauen: 4, dreher: 4, schreiben: 4, diktat: 4, mitzaehlen: 1, paare: 1 };

  /* =====================================================================
     Ablenker und fremde Kacheln: die typischen Verwechslungen zuerst,
     damit jede falsche Wahl genau die Regel bringt, die gefehlt hat
     ===================================================================== */

  // Ähnlicher Klang: sembilan, sepuluh, sebelas
  const KLANG = { 9: [10, 11], 10: [11, 9], 11: [10] };
  function kandidaten(n) {
    const k = [];
    const dazu = m => {
      if (gueltig(m) && m !== n && !k.includes(m)) k.push(m);
    };
    if (!gueltig(n)) return k;
    const h = Math.floor(n / 100), r = n % 100, z = Math.floor(r / 10), e = r % 10, ab = h * 100;
    if (n < 1000) {
      // Der Zahlendreher, auch hinter den Hundertern
      if (z >= 2 && e >= 1 && z !== e) dazu(ab + e * 10 + z);
      // Elf bis neunzehn gegen die Zehner: 13 gegen 30 und 31, 30 gegen 13
      if (r >= 12 && r <= 19) {
        dazu(ab + (r - 10) * 10);
        dazu(ab + (r - 10) * 10 + 1);
      }
      if (r >= 20 && e === 0) dazu(ab + 10 + z);
      // Die stummen leeren Zehner: 305 gegen 350 und 35
      if (n >= 100 && z === 0 && e > 0) {
        dazu(h * 100 + e * 10);
        dazu(h * 10 + e);
      }
      // empat und enam an jeder Stelle
      const ziffern = String(n).split('');
      ziffern.forEach((d, i) => {
        if (d !== '4' && d !== '6') return;
        const neu = ziffern.slice();
        neu[i] = d === '4' ? '6' : '4';
        dazu(+neu.join(''));
      });
    }
    for (const m of KLANG[n] || []) dazu(m);
    if (n === 1000) [100, 999, 900].forEach(dazu);
    if (n === 100) [10, 1000, 200].forEach(dazu);
    for (const d of [1, -1, 10, -10]) dazu(n + d);
    // Ein Hunderter daneben erst über hundert: Bei hundert selbst wäre es die Null, und nach «tujuh puluh,
    // delapan puluh, sembilan puluh» stünde dann jedes Mal nol zur Wahl
    if (n > 100) for (const d of [100, -100]) dazu(n + d);
    return k;
  }
  // Drei verschiedene Ablenker im Raum des Bereichs: die ersten drei typischen, sonst zufällige.
  // verboten: was schon dasteht (beim Weiterzählen die Zahlen davor)
  function ablenker(n, raum, zuf = zufall, verboten = []) {
    const passt = m => imRaum(raum, m) && m !== n && !verboten.includes(m);
    const aus = [];
    for (const m of kandidaten(n)) if (aus.length < 3 && passt(m) && !aus.includes(m)) aus.push(m);
    for (let i = 0; aus.length < 3 && i < 500; i++) {
      const m = raum[0] + Math.floor(zuf() * (raum[1] - raum[0] + 1));
      if (passt(m) && !aus.includes(m)) aus.push(m);
    }
    return aus;
  }
  // Bis drei Kacheln, die nicht dazugehören, nie ein Wort der Zahl selbst: zuerst die klassische
  // Verwechslung (belas gegen puluh), satu statt se-, nol für die leeren Zehner, dann Wörter der Kandidaten.
  // 47: belas, enam, delapan. 305: nol, puluh, enam.
  function fremdeKacheln(n) {
    const eigene = new Set(wort(n).split(' ')), aus = [];
    const dazu = w => {
      if (w && !eigene.has(w) && !aus.includes(w)) aus.push(w);
    };
    if (eigene.has('puluh')) dazu('belas');
    else if (eigene.has('belas')) dazu('puluh');
    if (['sepuluh', 'sebelas', 'seratus', 'seribu'].some(w => eigene.has(w))) dazu('satu');
    if (n >= 100 && n < 1000 && Math.floor(n / 10) % 10 === 0 && n % 10) dazu('nol');
    for (const m of kandidaten(n)) for (const w of wort(m).split(' ')) dazu(w);
    return aus.slice(0, 3);
  }

  /* =====================================================================
     Diagnose: Was an einer falschen Antwort zu sehen ist, wählt die Liste
     des Tipps. antwort ist { zahl } (gewählt) oder { text } (getippt oder
     gelegt). null heisst: keine eigene, dann gelten die Tipps des Kurses.
     ===================================================================== */

  // Die Zehner und Einer in deutscher Reihenfolge: «tujuh empat puluh» für 47, auch hinter den Hundertern.
  // Vorne steht dann das ganze Wort der Hunderter: bei 347 zwei Wörter (tiga ratus), bei 147 nur seratus.
  function deutschGedacht(text, n) {
    const r = n % 100, z = Math.floor(r / 10), e = r % 10;
    if (r < 21 || !e) return false;
    const w = text.split(' '), soll = wort(n).split(' ');
    const vorne = n >= 100 ? wort(n - r).split(' ') : [], rest = w.slice(vorne.length);
    return [...w].sort().join() === [...soll].sort().join() && vorne.every((x, i) => w[i] === x)
      && rest[0] === EINER[e] && rest.slice(1).join(' ') === EINER[z] + ' puluh';
  }
  function diagnose(n, antwort) {
    if (!gueltig(n) || !antwort) return null;
    // Die Ziffern einer Antwort dürfen auch als Text kommen, wie sie auf dem Knopf stehen
    let m = typeof antwort.zahl === 'string' && /^\d{1,4}$/.test(antwort.zahl) ? +antwort.zahl : antwort.zahl;
    if (antwort.text !== undefined) {
      const t = String(antwort.text).toLowerCase().trim().replace(/\s+/g, ' '), soll = wort(n);
      if (t === soll) return null;
      // Nur Abstand oder Bindestrich: «duapuluh», «se puluh», «dua-puluh»
      if (t.replace(/[ -]/g, '') === soll.replace(/ /g, '')) return 'zeichen';
      if (deutschGedacht(t, n)) return 'dreher';
      const g = baca(t);
      // satu statt der kurzen Silbe ist nur dann der Fehler, wenn es mit ihr die gesuchte Zahl wäre. «satu belas»
      // für 12 ist vor allem eine andere Zahl (sebelas): Die zählt, wie wenn sie richtig geschrieben wäre.
      if (g.fehler === 'se') {
        const kurz = t.replace(/(^| )satu (belas|puluh|ratus|ribu)(?= |$)/g, '$1se$2');
        return baca(kurz).zahl === n ? 'se' : diagnose(n, { text: kurz });
      }
      // Der Tipp spricht von leeren Zehnern: Er passt nur, wo die Zahl drei Ziffern und keine Zehner hat (105, 305).
      // «dua puluh nol» für 20 oder «satu nol» für 10 bekommen die Tipps des Kurses.
      if (g.fehler === 'nol') return n >= 100 && n < 1000 && Math.floor(n / 10) % 10 === 0 ? 'null' : null;
      if (g.fehler === 'reihe') {
        // Nur wenn genau die richtigen Wörter daliegen. Fehlt vor puluh oder ratus, wie viele es sind («puluh
        // empat» für 40), ist das eine eigene Regel. Stehen die Hunderter vorn, liegt es am Teen am Schluss
        // (315: lima belas, nicht belas lima).
        const w = t.split(' ');
        if ([...w].sort().join() !== soll.split(' ').sort().join()) return null;
        if (w.some((x, i) => (x === 'puluh' || x === 'ratus') && EINER.indexOf(w[i - 1]) < 1)) return 'wieviele';
        const vorn = n >= 100 && n < 1000 ? wort(Math.floor(n / 100) * 100) : '';
        if (vorn && !t.startsWith(vorn + ' ')) return 'reihe';
        return n % 100 > 10 && n % 100 < 20 ? 'reihe_belas' : 'reihe';
      }
      if (g.fehler) return null;
      m = g.zahl;
    }
    if (!gueltig(m) || m === n) return null;
    const h = Math.floor(n / 100), r = n % 100, z = Math.floor(r / 10), e = r % 10;
    const hm = Math.floor(m / 100), rm = m % 100;
    if (hm === h && n < 1000 && m < 1000) {
      if (z >= 2 && e >= 1 && z !== e && rm === e * 10 + z) return 'dreher';
      // 31 für 13: die Ziffern wie gesprochen, aber elf bis neunzehn hängt die Zehn hinten an
      if (r >= 12 && r <= 19 && rm === (r - 10) * 10 + 1) return 'reihe_belas';
      if (r >= 12 && r <= 19 && rm === (r - 10) * 10) return 'belas';
      if (r >= 20 && e === 0 && rm === 10 + z) return 'belas';
      if (n >= 21 && Math.floor(rm / 10) === z && Math.abs(rm - r) === 1) return 'nah';
    }
    // 305 als 35 oder 350: Leere Zehner sagt man nicht mit
    if (n >= 100 && n < 1000 && z === 0 && e > 0 && (m === h * 10 + e || m === h * 100 + e * 10)) return 'null';
    if (m * 10 === n || n * 10 === m) return 'stelle';
    return null;
  }
  // Die Liste des Tipps zu einer Diagnose. zeichen ist der Tipp des Kurses (Lernen.urteil sagt kern 'zeichen').
  // stelle nur, wo Ziffern dastehen (opt.ziffern, siehe mitZiffern): im Diktat, beim Dreher, beim
  // Weiterzählen und beim Hören nach der Schreibweise gibt es keine.
  const TIPP = { dreher: 'o_tipp_zahl_dreher', belas: 'o_tipp_zahl_belas', reihe_belas: 'o_tipp_zahl_reihe_belas',
    se: 'o_tipp_zahl_se', null: 'o_tipp_zahl_null', reihe: 'o_tipp_zahl_reihe', wieviele: 'o_tipp_zahl_wieviele',
    stelle: 'o_tipp_zahl_stelle', nah: 'o_tipp_zahl_nah', zeichen: 'o_tipp_zeichen' };
  function tippListe(art, opt = {}) {
    if (typeof art !== 'string' || !Object.prototype.hasOwnProperty.call(TIPP, art)) return null;
    if (art === 'stelle' && !opt.ziffern) return null;
    return TIPP[art];
  }

  /* =====================================================================
     Planer einer Runde: Einführung (beim ersten Mal und nach einer Runde
     mit einem Stern), zehn beurteilte Aufgaben vom Erkennen zum Schreiben,
     «Zähl laut weiter» (nur mit Ton), Paare.
     Ein Schritt: { art, n, bereich, rolle } und je nach Art
       kennen       zahlen (die Reihe)
       bedeutung    variante 'detektiv' und beispiele bei der Detektiv-Frage
       weiter       schritt (+1, -1, 10, 100) und vorher (die drei Zahlen davor)
       zettel       behauptet (Pieks' Ziffern, 40 % stimmen)
       schreiben    vorgabe 'ton' beim Diktat
       mitzaehlen   zahlen (vorgespielt) und weiter (die zwei, die Nea sagt)
       paare        zahlen
     rolle: 'kennen', 'plan' (eine der zehn, die für die Sterne zählen),
     'mit', 'paare', 'wdh' (Wiederholung, setzt zaehlen.js ein).
     ===================================================================== */

  function planen(id, zs, opt = {}) {
    const b = bereich(id);
    if (!b) return null;
    const zuf = opt.zufall || zufall, mitTon = opt.mitTon !== false;
    const z = zs && typeof zs === 'object' ? zs : standNeu();
    const st = (z.bereiche && z.bereiche[id]) || {};
    const intro = !(z.eingefuehrt || []).includes(id) || st.letzte === 1;
    const schritte = [];
    if (intro) schritte.push({ art: 'kennen', bereich: id, zahlen: b.reihe.slice(), rolle: 'kennen' });

    // Gezogen wird ohne Wiederholung: die kniffligen zuerst (höchstens drei, die schwersten), zwei besondere,
    // dann der Rest gemischt. Bis tausend zieht aus allen Stufen.
    const imPool = new Set(b.pool);
    const knifflig = Object.entries(z.knifflig || {}).map(([n, w]) => [+n, w]).filter(([n]) => imPool.has(n))
      .sort((x, y) => y[1] - x[1]).slice(0, 3).map(([n]) => n);
    const rest = id === 'b6'
      ? [...mische(bis(0, 19), zuf).slice(0, 2), ...mische(bis(20, 99), zuf).slice(0, 2), ...mische(bis(100, 999), zuf).slice(0, 12)]
      : mische(b.pool.slice(), zuf);
    const wahl = [...new Set([...knifflig, ...mische(b.besonders.slice(), zuf).slice(0, 2), ...rest])];

    const folge = [intro && b.detektiv ? 'detektiv' : 'bedeutung', 'hoeren', 'finden', 'weiter', 'lauschen',
      id === 'b1' ? 'legen' : 'bauen', 'zettel', 'schreiben', id === 'b4' ? 'dreher' : id === 'b1' ? 'legen' : 'bauen', 'diktat'];
    // Das Ziel von «weiter» steht zuerst fest, und keine Aufgabe davor nimmt es: Bis 1000 zählt meist auf 1000,
    // das auch unter den besonderen steht, und kam sonst in zwei von drei Runden doppelt
    const w = eins(b.weiter, zuf);
    const weiterZiel = eins(w.ziele.filter(x => [0, 1, 2, 3].every(k => imRaum(b.raum, x - k * w.schritt))), zuf);
    const genommen = [];
    for (const vorher of folge) {
      const art = mitTon ? vorher : OHNE_TON[vorher] || vorher;
      if (art === 'detektiv') {
        const zahlen = b.detektiv.zahlen.filter(x => x !== weiterZiel);
        const n = eins(zahlen.length ? zahlen : b.detektiv.zahlen, zuf);
        genommen.push(n);
        schritte.push({ art: 'bedeutung', variante: 'detektiv', n, beispiele: b.detektiv.beispiele.slice(), bereich: id, rolle: 'plan' });
        continue;
      }
      if (art === 'weiter') {
        const n = weiterZiel;
        genommen.push(n);
        schritte.push({ art: 'weiter', n, schritt: w.schritt, vorher: [3, 2, 1].map(k => n - k * w.schritt), bereich: id, rolle: 'plan' });
        continue;
      }
      // Erst eine freie Zahl aus der Ziehung, dann irgendeine freie des Bereichs; nur wenn keine mehr passt, eine
      // zweimal (in den kleinen Bereichen mit zehn Zahlen)
      const passt = PASST[art], frei = x => passt(x) && !genommen.includes(x) && x !== weiterZiel;
      let n = wahl.find(frei);
      if (n === undefined) n = eins(b.pool.filter(frei), zuf);
      if (n === undefined) n = eins(b.pool.filter(x => passt(x) && !genommen.includes(x)), zuf);
      if (n === undefined) n = eins(b.pool.filter(passt), zuf);
      genommen.push(n);
      if (art === 'zettel') schritte.push({ art, n, behauptet: zettelZahl(id, n, zuf), bereich: id, rolle: 'plan' });
      else if (art === 'diktat') schritte.push({ art: 'schreiben', n, vorgabe: 'ton', bereich: id, rolle: 'plan' });
      else schritte.push({ art, n, bereich: id, rolle: 'plan' });
    }
    if (mitTon) {
      const m = eins(b.mit, zuf);
      schritte.push({ art: 'mitzaehlen', zahlen: m.slice(0, 2), weiter: m.slice(2), bereich: id, rolle: 'mit' });
    }
    const paare = mische([...new Set(genommen)].slice(0, 6), zuf).slice(0, 4);
    schritte.push({ art: 'paare', zahlen: paare, bereich: id, rolle: 'paare' });
    return { bereich: id, intro, schritte };
  }

  // Was Pieks aufgeschrieben hat: in 40 % der Fälle die richtigen Ziffern, sonst eine typische Verwechslung
  // im Raum des Bereichs, bei 21–99 meist (70 %) der Zahlendreher. Das Wort darüber ist immer echt.
  function zettelZahl(id, n, zuf) {
    if (zuf() < 0.4) return n;
    const typisch = kandidaten(n).filter(m => imRaum(BEREICHE[id].raum, m));
    if (!typisch.length) return n;
    const dreher = typisch.find(m => diagnose(n, { zahl: m }) === 'dreher');
    if (id === 'b4' && dreher !== undefined) {
      if (zuf() < 0.7) return dreher;
      const andere = typisch.filter(m => m !== dreher);
      if (andere.length) return eins(andere.slice(0, 3), zuf);
      return dreher;
    }
    return eins(typisch.slice(0, 3), zuf);
  }

  // Nach einem Fehler kommt dieselbe Zahl drei, vier Aufgaben später in anderer Form: So erinnert sich Nea an
  // die Zahl, nicht an den Platz auf der Karte. Das Diktat kommt getippt wieder, mit den Ziffern.
  const WDH = { bedeutung: 'finden', hoeren: 'bedeutung', finden: 'bedeutung', weiter: 'finden', lauschen: 'finden',
    zettel: 'bedeutung', legen: 'finden', bauen: 'schreiben', dreher: 'bauen', schreiben: 'bauen', diktat: 'schreiben' };
  function wiederholung(s) {
    let art = WDH[artVon(s)] || 'bedeutung';
    if (art === 'schreiben' && !PASST.schreiben(s.n)) art = 'bedeutung';
    if (art === 'bauen' && !PASST.bauen(s.n)) art = 'finden';
    return { art, n: s.n, bereich: s.bereich, rolle: 'wdh' };
  }
  // Ohne Ton: Hören wird Lesen, das Diktat wird mit den Ziffern getippt, «Zähl laut weiter» entfällt (null)
  function ohneTon(s) {
    if (!s || s.art === 'mitzaehlen') return null;
    if (artVon(s) === 'diktat') return { ...s, vorgabe: 'de' };
    return OHNE_TON[s.art] ? { ...s, art: OHNE_TON[s.art] } : s;
  }

  /* =====================================================================
     Aufgaben für Uebungen.zeigen: dieselben Felder wie Lernen.aufgabe
     (Vertrag oben in lernen.js), dazu zahl, art, variante und, was die
     Karte des Zählens mitbringt (cap, klein, behauptet, weiterClip,
     weiterZahlen). Was getippt, gelegt oder gebaut wird, beurteilt LZ
     (lernen), das Lernmodell über den Wortschatz der Zahlen (V).
     ===================================================================== */

  function aufgabe(s, LZ, zuf = zufall) {
    const art = artVon(s);
    if (!s || !Object.prototype.hasOwnProperty.call(APFEL, art)) return null;
    const b = bereich(s.bereich) || BEREICHE.b6, n = s.n, mitZahl = gueltig(n);
    if (!mitZahl && !['kennen', 'mitzaehlen', 'paare'].includes(art)) return null;
    const clip = mitZahl ? clipVon(n) : null;
    const basis = {
      schritt: s, e: mitZahl ? eintrag(n) : null, art, zahl: mitZahl ? n : null, uebung: null, vorgabe: null, teil: 0, form: 0,
      fr: mitZahl ? wort(n) : null, de: mitZahl ? String(n) : null,
      clip, clipLangsam: mitZahl && langsam(n).length > 1 ? clipVon(n, true) : null, clipEintrag: clip,
      ton: null, aepfel: s.rolle === 'wdh' ? 1 : APFEL[art],
    };
    if (s.variante) basis.variante = s.variante;
    // Vier Antworten, eine richtig. Unter einer falschen steht, was sie bedeutet: «tiga puluh = 30».
    const wahl = (ziffern, verboten = []) => mische([n, ...ablenker(n, b.raum, zuf, verboten)].map(m => ({
      text: ziffern ? String(m) : wort(m), richtig: m === n, sub: wort(m) + ' = ' + m })), zuf);
    const zeile = (zahlen, mehr) => {
      const fr = zahlen.map(wort).join(', ') + mehr, de = zahlen.join(', ') + mehr;
      return { fr, de, teile: [{ fr: [fr], zeigeDe: de }] };
    };
    switch (art) {
      case 'kennen': {
        const z = zeile(s.zahlen, ''), reihe = reiheClip(s.zahlen, 0.3), name = otterName();
        return { ...basis, uebung: 'kennen', vorgabe: 'fr', fr: z.fr, de: z.de, cap: name ? name + ' zählt vor' : 'Zum Kennenlernen',
          e: { id: 'zahl:' + s.bereich, fr: z.fr, de: z.de, art: 'wort', artikel: null, teile: z.teile },
          clip: reihe, clipLangsam: reiheClip(s.zahlen, 0.7), clipEintrag: reihe };
      }
      case 'bedeutung': case 'hoeren':
        return { ...basis, uebung: art, vorgabe: art === 'hoeren' ? 'ton' : 'fr', optionen: wahl(true),
          ...(s.variante === 'detektiv' ? { cap: 'Detektiv-Frage', klein: s.beispiele.map(m => wort(m) + ' = ' + m).join(' · ') } : {}) };
      case 'finden': case 'lauschen':
        return { ...basis, uebung: art, vorgabe: art === 'lauschen' ? 'ton' : 'de', optionen: wahl(false) };
      case 'weiter': {
        // Die Zahlen davor stehen fest da, jede für sich: Umbrechen darf eine nur, wenn sie allein keine Zeile hat
        // (zaehlen.js gibt der Reihe dafür .zl-reihe). Die Antworten sind nie eine von ihnen.
        const plaetze = [];
        s.vorher.forEach((m, i) => plaetze.push({ art: 'fest', text: wort(m) + ',', wort: i }, { art: 'fest', text: ' ', wort: i }));
        plaetze.push({ art: 'luecke', soll: wort(n), wort: s.vorher.length });
        return { ...basis, uebung: 'luecke', vorgabe: 'de', de: '', plaetze, optionen: wahl(false, s.vorher),
          cap: s.schritt < 0 ? 'Was kommt beim Rückwärtszählen?' : 'Was kommt als Nächstes?' };
      }
      case 'zettel': {
        const m = s.behauptet, wahr = wort(n) + ' = ' + n;
        return { ...basis, uebung: 'bedeutung', vorgabe: 'fr', cap: 'Pieks hat aufgeschrieben:', klein: '= ' + m, behauptet: m,
          optionen: [{ text: 'Stimmt', richtig: m === n, sub: wahr }, { text: 'Stimmt nicht', richtig: m !== n, sub: wahr }] };
      }
      case 'legen':
        return { ...basis, uebung: 'legen', vorgabe: 'de', cap: 'Lege die Zahl', ...LZ.buchstaben(wort(n), LZ.zustand(null, ''), basis.e) };
      case 'bauen': case 'dreher':
        return { ...basis, uebung: 'bauen', vorgabe: 'de', de: art === 'dreher' ? deutsch(n) : String(n), cap: 'Baue die Zahl',
          ...LZ.wortkacheln(wort(n), fremdeKacheln(n)) };
      case 'schreiben': case 'diktat':
        return { ...basis, uebung: 'schreiben', vorgabe: art === 'diktat' ? 'ton' : 'de', ziel: wort(n), formen: [wort(n)], andersAls: [] };
      case 'mitzaehlen': {
        const z = zeile(s.zahlen, ', …'), reihe = reiheClip(s.zahlen, 0.3);
        // Abwärts (10, 9 → 8, 7) sagt es die Überschrift, wie beim Weiterzählen
        return { ...basis, uebung: 'echo', vorgabe: 'fr', fr: z.fr, de: z.de,
          cap: s.zahlen[1] < s.zahlen[0] ? 'Zähl laut rückwärts weiter' : 'Zähl laut weiter',
          e: { id: 'zahl:mit', fr: z.fr, de: z.de, art: 'wort', artikel: null, teile: z.teile },
          clip: reihe, clipLangsam: null, clipEintrag: reihe, weiterZahlen: s.weiter.slice(), weiterClip: reiheClip(s.weiter, 0.3) };
      }
      case 'paare':
        return { ...basis, uebung: 'paare', aepfel: s.zahlen.length, paare: s.zahlen.map(m => ({ fr: wort(m), de: String(m), clip: clipVon(m) })) };
    }
    return null;
  }

  /* =====================================================================
     Der Stand (nea.igel.zahlen), getrennt vom Kurs: Lernen.pruefen baut
     nea.igel.indo Feld für Feld neu und liesse fremde Felder fallen.
       offen        der Chip wurde einmal geöffnet (der rote Punkt ist weg)
       zuletzt      der zuletzt gespielte Bereich (für die Eltern)
       bereiche     je Bereich { runden, sterne, letzte, best }: sterne
                    sinken nie, letzte sind die der letzten Runde, best
                    die meisten beim ersten Versuch richtig
       eingefuehrt  Bereiche, deren Einführung durch ist
       erklaert     Arten, die schon einmal erklärt wurden
       knifflig     Zahl → Gewicht 1 bis 3, höchstens 30
     Kein Datum: Ein Sprung der Uhr schadet nichts.
     ===================================================================== */

  const KNIFFLIG_MAX = 30, RUNDEN_MAX = 1e6;
  function standNeu() {
    return { v: 1, offen: false, zuletzt: null, bereiche: {}, eingefuehrt: [], erklaert: {}, knifflig: {} };
  }
  const objekt = x => !!x && typeof x === 'object' && !Array.isArray(x);
  // Höchstens die schwersten: bei gleichem Gewicht die kleinere Zahl, so bleibt es bei jedem Lesen gleich
  const schwersteZuerst = (x, y) => y[1] - x[1] || +x[0] - +y[0];
  // Liest, was im Speicher steht, Feld für Feld. Wirft nie; Unbekanntes fällt weg, Zahlen werden begrenzt,
  // v ungleich 1 gibt einen frischen Stand.
  function standPruefen(roh) {
    const z = standNeu();
    try {
      if (!objekt(roh) || roh.v !== 1) return z;
      const zahl = (x, max) => (typeof x === 'number' && isFinite(x) && x >= 0 ? Math.min(Math.floor(x), max) : 0);
      z.offen = roh.offen === true;
      if (REIHE.includes(roh.zuletzt)) z.zuletzt = roh.zuletzt;
      const b = objekt(roh.bereiche) ? roh.bereiche : {};
      for (const id of REIHE) {
        if (!objekt(b[id])) continue;
        const x = { runden: zahl(b[id].runden, RUNDEN_MAX), sterne: zahl(b[id].sterne, 3), letzte: zahl(b[id].letzte, 3), best: zahl(b[id].best, 10) };
        // Ein Stern heisst: Eine Runde ist fertig, und die besten Sterne sind mindestens die letzten
        x.sterne = Math.max(x.sterne, x.letzte);
        if (x.sterne && !x.runden) x.runden = 1;
        z.bereiche[id] = x;
      }
      if (Array.isArray(roh.eingefuehrt)) z.eingefuehrt = REIHE.filter(id => roh.eingefuehrt.includes(id));
      const e = objekt(roh.erklaert) ? roh.erklaert : {};
      for (const art of Object.keys(ERKLAER)) if (e[art] === true) z.erklaert[art] = true;
      const k = objekt(roh.knifflig) ? roh.knifflig : {};
      const liste = new Map();
      for (const [n, w] of Object.entries(k)) if (/^\d{1,4}$/.test(n) && +n <= 1000 && zahl(w, 3) > 0) liste.set(String(+n), zahl(w, 3));
      for (const [n, w] of [...liste].sort(schwersteZuerst).slice(0, KNIFFLIG_MAX)) z.knifflig[n] = w;
    } catch (err) {
      return standNeu();
    }
    return z;
  }
  // Nach jedem Urteil: falsch macht eine Zahl knifflig (+2), der zweite Versuch ein wenig (+1), richtig beim
  // ersten Versuch weniger (-1, bei null ist sie draussen). Gibt ihr neues Gewicht.
  function merken(zs, n, art) {
    if (!zs || !objekt(zs.knifflig) || !gueltig(n)) return 0;
    const k = String(n), plus = art === 'falsch' ? 2 : art === 'fast' ? 1 : art === 'richtig' ? -1 : 0;
    const w = Math.max(0, Math.min(3, (zs.knifflig[k] || 0) + plus));
    if (w) zs.knifflig[k] = w;
    else delete zs.knifflig[k];
    // Zu viele: Die leichtesten gehen, nie die eben gemerkte
    const liste = Object.entries(zs.knifflig).filter(([x]) => x !== k).sort(schwersteZuerst);
    for (const [x] of liste.slice(KNIFFLIG_MAX - (w ? 1 : 0))) delete zs.knifflig[x];
    return w;
  }
  // Sterne einer Runde aus ihren geplanten Aufgaben (Wiederholungen zählen nicht): fertig ★,
  // höchstens zwei verpasst ★★, keine ★★★
  const sterneVon = (plan, erst) => (plan && erst >= plan ? 3 : plan && erst >= plan - 2 ? 2 : 1);
  // Am Ende einer Runde, vor den Äpfeln des Abschlusses (deren Erfolge sehen schon die neuen Sterne).
  // bilanz: { plan, erst } (geplante Aufgaben, davon beim ersten Versuch richtig). Gibt { sterne, neu (wie
  // viele Sterne dazukamen), perfekt, weiter (der nächste Bereich, ab zwei Sternen) }.
  function rundeFertig(zs, id, bilanz) {
    if (!zs || !bereich(id)) return null;
    if (!objekt(zs.bereiche)) zs.bereiche = {};
    if (!Array.isArray(zs.eingefuehrt)) zs.eingefuehrt = [];
    const b = zs.bereiche[id] || (zs.bereiche[id] = { runden: 0, sterne: 0, letzte: 0, best: 0 });
    const plan = (bilanz && bilanz.plan) || 0, erst = (bilanz && bilanz.erst) || 0;
    const sterne = sterneVon(plan, erst), vorher = b.sterne;
    b.runden = Math.min(b.runden + 1, RUNDEN_MAX);
    b.letzte = sterne;
    b.sterne = Math.max(vorher, sterne);
    b.best = Math.max(b.best, Math.min(10, erst));
    if (!zs.eingefuehrt.includes(id)) zs.eingefuehrt.push(id);
    zs.zuletzt = id;
    const naechster = REIHE[REIHE.indexOf(id) + 1];
    return { sterne, neu: b.sterne - vorher, perfekt: sterne === 3, weiter: sterne >= 2 && naechster ? naechster : null };
  }
  // Weiter hier: der erste Bereich ohne zwei Sterne, sonst der erste ohne drei, sonst Bis 1000
  const sterneIn = (zs, id) => ((zs && zs.bereiche && zs.bereiche[id]) || {}).sterne || 0;
  const rundenIn = (zs, id) => ((zs && zs.bereiche && zs.bereiche[id]) || {}).runden || 0;
  const empfohlen = zs => REIHE.find(id => sterneIn(zs, id) < 2) || REIHE.find(id => sterneIn(zs, id) < 3) || 'b6';
  const erfolge = zs => ({ indo_zahlen: REIHE.every(id => rundenIn(zs, id) > 0), indo_tausend: REIHE.every(id => sterneIn(zs, id) === 3) });
  const fortschritt = zs => ({ indo_zahlen: [REIHE.filter(id => rundenIn(zs, id) > 0).length, REIHE.length],
    indo_tausend: [REIHE.filter(id => sterneIn(zs, id) === 3).length, REIHE.length] });
  // Für die Eltern: «Zählen mit Percik: 9 von 18 Sternen · zuletzt 21–99 · knifflig: 13, 30, 47». Nur Text
  // ohne Zeichen, die in HTML etwas bedeuten.
  function elternZeile(zs) {
    const teile = [];
    const sterne = REIHE.reduce((summe, id) => summe + sterneIn(zs, id), 0);
    teile.push(REIHE.some(id => rundenIn(zs, id) > 0) ? sterne + ' von ' + REIHE.length * 3 + ' Sternen' : 'noch keine Runde gezählt');
    if (zs && bereich(zs.zuletzt)) teile.push('zuletzt ' + bereich(zs.zuletzt).name);
    const schwer = Object.entries((zs && objekt(zs.knifflig) && zs.knifflig) || {}).sort(schwersteZuerst).slice(0, 3).map(([n]) => n);
    if (schwer.length) teile.push('knifflig: ' + schwer.join(', '));
    const name = otterName();
    return 'Zählen' + (name ? ' mit ' + name : '') + ': ' + teile.join(' · ');
  }

  /* =====================================================================
     Wortschatz der Zahlen für das Lernmodell: jede Zahl von 0 bis 1000
     ein Eintrag (cat 'zahl', de die Ziffern, wert die Zahl), gebaut mit
     kursAufbereiten wie VOK_INDO, mit dessen Sprachprofil und Clips. So
     urteilt Lernen über Getipptes und Gelegtes wie im Kurs und erkennt
     eine andere Zahl. Erst beim ersten Aufruf gebaut, dann behalten.
     ===================================================================== */

  // Die Gruppen folgen den Bereichen: wo eine Zahl zum ersten Mal vorkommt
  const gruppe = n => (n <= 10 ? 'z1' : n < 20 ? 'z2' : n <= 100 && n % 10 === 0 ? 'z3' : n < 100 ? 'z4' : n < 1000 ? 'z5' : 'z6');
  let wortschatz = null, nachWert = null;
  function V() {
    if (wortschatz) return wortschatz;
    const B = baukasten(), VI = vokIndo();
    const UNITES = {}, LERNZIEL_NAMEN = {};
    REIHE.forEach((id, i) => {
      const un = 'z' + (i + 1), b = BEREICHE[id];
      UNITES[un] = { name: b.name, titel: b.titel, farbe: b.farbe };
      LERNZIEL_NAMEN[un + '-1'] = b.titel;
    });
    const UNITE_REIHE = Object.keys(UNITES);
    const VOKABELN = [];
    for (const un of UNITE_REIHE) for (let n = 0; n <= 1000; n++) if (gruppe(n) === un) VOKABELN.push({ un, lz: '1', cat: 'zahl', fr: wort(n), de: String(n), wert: n });
    const kurs = {
      UNITES, UNITE_REIHE, VOKABELN, LERNZIELE: {}, LERNZIEL_REIHE: [], KARTEN: [], KARTE: {},
      TEILE_VON_HAND: {}, SPRICH_VON_HAND: {}, KEIN_ARTIKEL: new Set(), GLEICHE_KARTE: {}, KLANGGRUPPEN: [], GLEICHKLANG: new Set(),
      NIE_ZUSAMMEN: [], EIGENNAMEN: [], LERNZIEL_NAMEN,
      ohneKlammern: B.ohneKlammern, langsamGibt: VI.langsamGibt, vokabelClip: VI.vokabelClip, SPRACHE: VI.SPRACHE,
    };
    B.kursAufbereiten(kurs, { artikel: null, genus: null, genusVon: {} });
    nachWert = new Map(VOKABELN.map(e => [e.wert, e]));
    wortschatz = kurs;
    return kurs;
  }
  function eintrag(n) {
    V();
    return nachWert.get(n) || null;
  }
  // Das Lernmodell über V(), einmal je Lernen (in Node: Lernen.kurs braucht 4 ms)
  let lernModell = null, lernVon = null;
  function lernen(L, VI) {
    const l = L || nachbar('./lernen.js', () => ({ Lernen })).Lernen;
    if (!lernModell || lernVon !== l) {
      lernModell = l.kurs(V(), (VI || vokIndo()).SPRACHE);
      lernVon = l;
    }
    return lernModell;
  }

  /* =====================================================================
     Was zaehlen.js von Percik (o_…) und Pieks (pi_…) sagen lässt: die
     neuen Listen mit ihrer Zahl Zeilen, die des Kurses mit null (ihre
     Zeilen zählt indo-texte.js). Jede steht in INDO_TEXTE; pruefe.mjs
     sucht dazu jeden Namen, den zaehlen.js nennt, hier.
     ===================================================================== */

  const LISTEN = {
    // Percik, nur im Zählen
    o_zahl_hallo: 1, o_zahl_wahl: 3, o_zahl_start: 3, o_zahl_vor: 2, o_zahl_regel: 6, o_zahl_detektiv: 2,
    o_zahl_mit_vor: 2, o_zahl_weiter_vor: 2, o_zahl_stern: 2, o_zahl_sterne: 1, o_zahl_naechster: 2,
    o_erklaer_zahl_bedeutung: 1, o_erklaer_zahl_hoeren: 1, o_erklaer_zahl_finden: 1, o_erklaer_zahl_weiter: 1,
    o_erklaer_zahl_bauen: 1, o_erklaer_zahl_dreher: 1, o_erklaer_zahl_zettel: 1, o_erklaer_zahl_schreiben: 1,
    o_erklaer_zahl_diktat: 1, o_erklaer_zahl_mitzaehlen: 1, o_erklaer_zahl_paare: 1,
    o_tipp_zahl_dreher: 3, o_tipp_zahl_belas: 2, o_tipp_zahl_se: 2, o_tipp_zahl_null: 2, o_tipp_zahl_stelle: 1,
    o_tipp_zahl_reihe: 1, o_tipp_zahl_wieviele: 1, o_tipp_zahl_reihe_belas: 1, o_tipp_zahl_nah: 1,
    // Pieks, nur im Zählen: sein Zettel und wie er reagiert, wenn Nea den Dreher erwischt
    pi_zahl_zettel: 3, pi_zahl_dreher: 2,
    // Percik, aus dem Kurs: jede davon stimmt auch beim Zählen. o_lichtung sagt er, wenn er heimgeht (franz.js).
    o_richtig: null, o_richtig_nachfehler: null, o_richtig_schreiben: null, o_bedeutet: null, o_es_heisst: null,
    o_falsch_hoeren: null, o_ohne_clip: null, o_loesung: null, o_nachgebaut: null, o_wieder: null, o_warten: null,
    o_jetzt_du: null, o_paare: null, o_paare_fertig: null, o_ende: null, o_ende_perfekt: null, o_ende_muehsam: null,
    o_stimme_an: null, o_erklaer_lauschen: null, o_erklaer_legen: null, o_tipp_buchstabe: null, o_tipp_legen: null,
    o_tipp_reihenfolge: null, o_tipp_zeichen: null, o_tipp_verwechselt: null, o_tipp_anders: null, o_lichtung: null,
    // Pieks, aus dem Kurs: was er zu seinem Zettel sagt (wie beim Raten im Kurs) und sein Fakt am Ende
    pi_rat_richtig: null, pi_rat_falsch: null, pi_rat_glueck: null, pi_rat_beide: null, pi_fakt: null,
  };

  /* =====================================================================
     Selbstkontrolle. Gibt eine Liste von Fehlertexten zurück, leer heisst
     alles stimmt. Die Listen in INDO_TEXTE vergleicht sie nur, wo es die
     Datei gibt.
     ===================================================================== */

  function pruefen() {
    const fehler = [];
    const f = s => fehler.push(s);
    // Die Zahlwörter: eine feste Tafel, dann jede Zahl hin und zurück
    const TAFEL = { 0: 'nol', 10: 'sepuluh', 11: 'sebelas', 12: 'dua belas', 19: 'sembilan belas', 20: 'dua puluh',
      21: 'dua puluh satu', 99: 'sembilan puluh sembilan', 100: 'seratus', 101: 'seratus satu', 110: 'seratus sepuluh',
      111: 'seratus sebelas', 115: 'seratus lima belas', 200: 'dua ratus', 305: 'tiga ratus lima', 315: 'tiga ratus lima belas',
      909: 'sembilan ratus sembilan', 999: 'sembilan ratus sembilan puluh sembilan', 1000: 'seribu' };
    for (const [n, s] of Object.entries(TAFEL)) if (wort(+n) !== s) f('wort(' + n + '): ' + wort(+n) + ' statt ' + s);
    const ganz = new Set(alleZahlClips().map(c => c.s)), woerter = new Set();
    for (let n = 0; n <= 1000; n++) {
      const s = wort(n);
      woerter.add(s);
      if (!/^[a-z]+( [a-z]+)*$/.test(s)) f('Zeichen in ' + n + ': ' + s);
      if (baca(s).zahl !== n) f('baca(' + s + '): ' + JSON.stringify(baca(s)) + ' statt ' + n);
      if (/(^| )satu (belas|puluh|ratus|ribu)/.test(s)) f('satu vor einer Stelle: ' + s);
      if (n && /(^| )nol( |$)/.test(s)) f('nol neben anderen Wörtern: ' + s);
      if (!ganz.has(s)) f('nicht am Stück aufgenommen: ' + s);
      const st = langsam(n);
      if (st.join(' ') !== s || st.length > 3) f('langsame Stücke ergeben nicht ' + s + ': ' + st.join(' | '));
      for (const x of st) if (!ganz.has(x)) f('nicht aufgenommen: ' + x + ' (in ' + s + ')');
      // Normal spielt die Zahl ihre eine Aufnahme; langsam genau die Stücke des Bauplans unter der Lösung
      // (unter zehn das ganze Wort), mit PAUSE_LANGSAM dazwischen
      const c = clipVon(n).teile, cl = clipVon(n, true).teile, plan = n < 10 ? [s] : bauplan(n).map(x => x.wort);
      if (c.length !== 1 || c[0].s !== s || c[0].pause !== undefined) f('nicht am Stück gespielt: ' + s);
      if (cl.map(t => t.s).join('|') !== plan.join('|') || cl.some((t, i) => (i ? t.pause !== PAUSE_LANGSAM : t.pause !== undefined))) f('langsam nicht wie der Bauplan: ' + s + ': ' + cl.map(t => t.s).join(' | '));
    }
    if (woerter.size !== 1001) f(woerter.size + ' verschiedene Zahlwörter statt 1001');
    if (ganz.size !== 1001) f(ganz.size + ' Aufnahmen statt 1001');
    // Eine Zählreihe spielt Zahl um Zahl ihre eigene Aufnahme, mit der Pause davor
    const reihe = reiheClip([98, 99, 100, 101, 102], 0.3).teile;
    if (reihe.length !== 5 || reihe.some((t, i) => t.s !== wort(98 + i) || (i ? t.pause !== 0.3 : t.pause !== undefined))) f('Zählreihe 98 bis 102 nicht eine Aufnahme je Zahl');
    for (const n of [-1, 1001, 2.5, '7', NaN, null]) if (wort(n) !== null) f('wort(' + n + ') ist nicht null');

    // Die Bereiche passen zu ihren Regeln
    REIHE.forEach((id, i) => {
      const b = BEREICHE[id], wo = id + ': ';
      if (!b.name || !b.titel || !b.beispiel || !/^#[0-9A-F]{6}$/.test(b.farbe) || /ß/.test(b.titel)) f(wo + 'Name, Titel, Beispiel oder Farbe');
      if (b.regel !== i) f(wo + 'Regel ' + b.regel);
      const drin = m => imRaum(b.raum, m);
      if (!b.pool.length || !b.pool.every(drin) || !b.reihe.every(drin)) f(wo + 'Pool oder Reihe ausserhalb des Raums');
      if (new Set(b.pool).size !== b.pool.length) f(wo + 'Zahl doppelt im Pool');
      if (b.besonders.length < 2 || !b.besonders.every(m => b.pool.includes(m))) f(wo + 'besondere Zahlen nicht im Pool');
      if (b.detektiv && (!b.detektiv.zahlen.every(m => drin(m) && !b.reihe.includes(m)) || b.detektiv.beispiele.length !== 2
        || !b.detektiv.beispiele.every(m => b.reihe.includes(m)))) f(wo + 'Detektiv: Zahlen in der Reihe oder Beispiele nicht');
      for (const w of b.weiter) {
        if (![1, -1, 10, 100].includes(w.schritt)) f(wo + 'Schritt ' + w.schritt);
        if (!w.ziele.some(x => [0, 1, 2, 3].every(k => drin(x - k * w.schritt)))) f(wo + 'kein Ziel zum Weiterzählen bei Schritt ' + w.schritt);
      }
      for (const m of b.mit) {
        const schritt = m[1] - m[0];
        if (m.length !== 4 || !m.every(drin) || !m.every((x, j) => !j || x - m[j - 1] === schritt)) f(wo + '«Zähl laut weiter» ' + m.join(', '));
      }
      for (const art of ['bedeutung', 'finden', 'zettel', 'hoeren', 'lauschen', 'schreiben', 'diktat', id === 'b1' ? 'legen' : 'bauen']) {
        if (b.pool.filter(PASST[art]).length < 2) f(wo + 'zu wenig Zahlen für ' + art);
      }
    });
    if (REIHE.join() !== 'b1,b2,b3,b4,b5,b6') f('Reihe der Bereiche: ' + REIHE.join());

    // Der Wortschatz trägt das Lernmodell wie jeder Kurs
    try {
      for (const x of baukasten().kursStrukturPruefen(V())) f('Wortschatz: ' + x);
      if (V().VOKABELN.length !== 1001 || !V().VOKABELN.every(e => wort(e.wert) === e.fr)) f('Wortschatz: nicht jede Zahl genau einmal');
    } catch (err) {
      f('Wortschatz: ' + err.message);
    }

    // Jede Liste, die hier steht, gibt es bei ihm, die neuen mit ihrer Zahl Zeilen
    for (const name of [...Object.values(ERKLAER), ...Object.values(TIPP)]) if (!(name in LISTEN)) f(name + ' fehlt in LISTEN');
    let I = null;
    try {
      const m = nachbar('./indo-texte.js', () => INDO_TEXTE);
      I = m.INDO_TEXTE || m;
    } catch (err) {
      if (NODE && err.code !== 'MODULE_NOT_FOUND') f('indo-texte.js: ' + err.message);
    }
    if (I) {
      for (const [name, n] of Object.entries(LISTEN)) {
        const pool = (name.startsWith('pi_') ? I.PTEXTE : I.OTEXTE)[name];
        if (!Array.isArray(pool) || !pool.length) f('LISTEN: ' + name + ' fehlt in INDO_TEXTE');
        else if (n !== null && pool.length !== n) f('LISTEN: ' + name + ' hat ' + pool.length + ' Zeilen statt ' + n);
      }
      const regeln = I.OTEXTE.o_zahl_regel;
      if (Array.isArray(regeln) && regeln.length !== REIHE.length) f('o_zahl_regel: ' + regeln.length + ' Regeln für ' + REIHE.length + ' Bereiche');
    }
    return fehler;
  }

  const self = {
    // Zahlwörter
    EINER, unterHundert, wort, baca, bauplan, deutsch,
    // Aufnahmen
    langsam, clipVon, reiheClip, alleZahlClips,
    // Bereiche und Aufgabenarten
    BEREICHE, REIHE, PASST, SCHREIB_MAX, LEGEN_MAX, BRAUCHT_TON, ERKLAER, APFEL, artVon, mitZiffern,
    // Planer und Aufgaben
    planen, aufgabe, wiederholung, ohneTon,
    // Ablenker, Kacheln, Diagnose
    kandidaten, ablenker, fremdeKacheln, diagnose, tippListe,
    // Stand, Sterne, Erfolge
    standNeu, standPruefen, merken, sterneVon, rundeFertig, empfohlen, erfolge, fortschritt, elternZeile,
    // Wortschatz und Lernmodell
    V, lernen,
    LISTEN, pruefen,
    zufall: Math.random,
  };
  return self;
})();

if (typeof module !== 'undefined') module.exports = ZAHLEN_INDO;
