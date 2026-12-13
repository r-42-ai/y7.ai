'use strict';

/* =====================================================================
   ZÄHLEN MIT PERCIK: die Sonderlektion des Indonesisch (Zaehlen)
   Nea zählt auf Indonesisch von null bis tausend, in sechs Bereichen
   mit je bis zu drei Sternen, wann immer sie will: über den Chip
   «Zählen» auf der Karte des Otters, das Menü oder die leere Karte des
   Kurses.

   Sie steht auf der Bühne des Kurses (Kurs in franz.js) und bekommt von
   ihm nur Werkzeuge (api, siehe lektionStarten dort). Ihr Stand liegt
   für sich unter nea.igel.zahlen: Den des Kurses und den des
   Französisch liest und schreibt sie nie. Was gezählt wird, steht in
   indo-zahlen.js (ZAHLEN_INDO: Zahlwörter, Pläne, Aufgaben, Diagnosen,
   Sterne), wie es aussieht in zaehlen.css. Hier steht, was auf der
   Karte geschieht und wer wann etwas sagt.

   Eine Runde läuft wie eine Runde des Kurses: dieselben Übungen
   (uebungen.js), dieselben Rückmeldungen, Äpfel und Meldungen, dasselbe
   Weiter von selbst. Die Abläufe sind aus franz.js übernommen, wo es
   geht unter ihrem Namen (sagZu, einleiten, urteilen, rueckmeldung,
   nachUrteil, versuchen, nachbauen, fertigMelden, warteUhr; ende ist
   dort die Ernte). Was franz.js an der Runde ändert, hier prüfen.

   Jeder Ablauf, der wartet (eine Ansage, ein Fenster, Stimme.bereit),
   fragt danach mit seinem zug und api.dran(), ob er noch dran ist:
   Dasselbe Objekt kommt bei jedem Start wieder, und ein Satz von vorhin
   darf die Karte von jetzt nicht treffen.
   ===================================================================== */

const Zaehlen = (() => {
  const SPEICHER = 'nea.igel.zahlen';
  // Ohne Urteil: die Einführung, «Zähl laut weiter» und die Paare. Nur die übrigen tragen eine Perle.
  const OHNE_URTEIL = ['kennen', 'mitzaehlen', 'paare'];
  // Gebaute Antworten: Nach «falsch» wird nachgebaut, und erst dann sagt der Otter etwas (o_loesung)
  const GEBAUT = ['legen', 'bauen', 'dreher', 'schreiben'];
  // Hier war die Bedeutung gefragt: Die Rückmeldung nennt die Ziffern mit («tiga belas = 13»)
  const SINN = ['bedeutung', 'hoeren', 'zettel'];
  const STERNE_WORT = ['', 'ein neuer Stern', 'zwei neue Sterne', 'drei neue Sterne'];

  /* ---------- Zustand ---------- */

  let zs = null;          // der Stand des Zählens (nie stand: Das ist der von app.js)
  let api = null;         // die Werkzeuge des Kurses aus start; bleibt nach dem Ende, tut dann aber nichts mehr
  let R = null;           // die laufende Runde
  let lauf = null;        // die Aufgabe, die gerade auf der Karte steht
  let zustand = 'aus';    // 'aus' | 'wahl' | 'runde' | 'ende'
  // Jeder Wechsel auf der Karte zählt hoch. Ein Ablauf, der auf etwas wartet, sieht daran, ob er noch dran ist.
  let zug = 0;
  let uhren = [];         // eigene Uhren (Weiter beim Kennenlernen); aufhoeren hält sie alle an
  let warteId = 0;        // «Lass dir Zeit» nach einer Minute
  let chipDran = false;   // der Chip hört nur einmal zu, auch wenn einrichten zweimal käme
  // Das Lernmodell über die Zahlwörter (ZAHLEN_INDO.lernen), einmal gebaut. ADAPTER urteilt wie es und merkt
  // sich dabei, was getippt oder gelegt wurde: Die Diagnose braucht den Text, uebungen.js reicht ihn nicht weiter.
  let LZ = null, ADAPTER = null, MERK = null;
  let zuletztGelegt = [];

  // Was uebungen.js vom Zählen braucht. Ein Objekt für die ganze Sitzung: Uebungen merkt sich die Tastatur je Kurs.
  const UE_Z = {
    key: 'indo', lang: 'id', sprache: 'Indonesisch', stufen: 'padi-',
    lernen: () => ADAPTER,
    get tastatur() { return VOK_INDO.SPRACHE.tastatur; },
    merkhilfen: () => MERK || {},
    uebungen: ['kennen', 'bedeutung', 'hoeren', 'finden', 'lauschen', 'luecke', 'legen', 'bauen', 'schreiben', 'echo', 'paare'],
  };

  /* ---------- Kleinzeug ---------- */

  // Die Aufnahmen einer Zahl (teile): eine, langsam bis zu drei Stücke, in einer Zählreihe eine je Zahl
  // (ZAHLEN_INDO.clipVon und reiheClip)
  const teileVon = c => (c ? c.teile || [c] : []);
  const frB = text => '<b lang="id">' + esc(text) + '</b>';
  // Eine Zahl in der Blase: einmal das Wort, gesprochen aus ihren Aufnahmen (normal eine, langsam und in einer
  // Zählreihe mehrere; Stimme.sprechen hält die Pausen). Ohne Ton steht nur das Wort da.
  function zahlTeile(html, clip) {
    const t = teileVon(clip);
    return t.length ? t.map((c, i) => ({ html: i ? '' : html, clip: c })) : [{ html, clip: null }];
  }
  const beurteilt = s => !!s && !OHNE_URTEIL.includes(s.art);
  const brauchtTon = s => ZAHLEN_INDO.BRAUCHT_TON.includes(ZAHLEN_INDO.artVon(s));
  const imBereich = id => ZAHLEN_INDO.REIHE.includes(id);
  const dran = () => !!api && api.dran();
  // Die Aufgabe steht noch da, unverändert, und die Lektion hat die Bühne
  const aktuell = l => !!l && l === lauf && l.zug === zug && dran();
  // Ist ein Fenster offen (die Garderobe über die Äpfel), wartet, was die Aufgabe sagen will
  const imFreien = l => api.fensterAbwarten(() => aktuell(l));
  // Eine Zeile mit Ausruf ({Hebat!} und Deutsch), deren deutsches Stück noch nicht aufgenommen ist: Sonst spielte
  // nur der Ausruf, und der ganze Satz stünde nur so lange in der Blase, wie der Ausruf dauert. Dann bleibt sie
  // still und steht so lange da, wie man zum Lesen braucht (Stimme.sprechen ohne Aufnahme).
  function sagZeile(e) {
    const clips = e ? clipVon(e, api.wer) : [], deutsch = clips.filter(c => c.v === LEHRER[api.wer].de);
    if (deutsch.length === clips.length || !deutsch.some(c => Stimme.hat(c) === false)) return sagAls(api.wer, e);
    return sagMehrAls(api.wer, deutsch.map((c, i) => ({ html: i ? '' : esc(anzeigetext(e)), clip: c })));
  }
  // Er sagt etwas zur Aufgabe; ist die schon weg, schweigt er. Ist ein Fenster offen, erst danach.
  function sagZu(l, teile, wer) {
    if (!aktuell(l)) return Promise.resolve(false);
    if ($('fenster').hidden) return sagMehrAls(wer || api.wer, teile);
    return imFreien(l).then(ja => (ja ? sagMehrAls(wer || api.wer, teile) : false));
  }
  function uhr(fn, ms) {
    const id = setTimeout(() => {
      uhren = uhren.filter(x => x !== id);
      fn();
    }, ms);
    uhren.push(id);
  }
  function uhrenWeg() {
    uhren.forEach(clearTimeout);
    uhren = [];
    clearTimeout(warteId);
  }

  /* ---------- Stand (nea.igel.zahlen) ---------- */

  // standPruefen wirft nie; localStorage und JSON.parse schon (privater Modus, kaputter Text)
  function laden() {
    let roh = null;
    try { roh = JSON.parse(localStorage.getItem(SPEICHER)); } catch (e) { /* frisch */ }
    zs = ZAHLEN_INDO.standPruefen(roh);
    return zs;
  }
  const standJetzt = () => zs || laden();
  function sichern() {
    if (!zs) return;
    try { localStorage.setItem(SPEICHER, JSON.stringify(zs)); } catch (e) { /* privater Modus o.ä. */ }
  }
  const sterneIn = id => (standJetzt().bereiche[id] || {}).sterne || 0;

  /* ---------- Vertrag mit dem Kurs ---------- */

  // Gibt es die Lektion? Fragt der Kurs bei jedem Menü, jeder leeren Karte und jedem Erfolg: nur nachsehen.
  // Bricht eine Datei beim Laden ab, steht ihr const in der toten Zone, wo schon typeof wirft: darum im try.
  function da() {
    try {
      return typeof ZAHLEN_INDO !== 'undefined' && typeof ZAHLEN_INDO.planen === 'function'
        && typeof INDO_TEXTE !== 'undefined' && Array.isArray(INDO_TEXTE.OTEXTE.o_zahl_regel)
        && typeof VOK_INDO !== 'undefined' && typeof Lernen !== 'undefined' && typeof Lernen.kurs === 'function';
    } catch (e) {
      return false;
    }
  }

  // Der rote Punkt, bis Nea das Zählen einmal geöffnet hat. Nicht nur als Farbe: Das Label sagt «neu».
  function chipZeigen() {
    const b = $('indoZaehlenBtn');
    if (!b || !zs) return;
    b.classList.toggle('neu', !zs.offen);
    b.setAttribute('aria-label', zs.offen ? 'Zählen üben' : 'Zählen üben, neu');
  }
  // Einmal beim Start der App: Chip zeigen und mit dem Kurs verbinden (öffnen kann nur er, es ist seine Bühne)
  function einrichten({ oeffnen } = {}) {
    standJetzt();
    const b = $('indoZaehlenBtn');
    if (!b) return;
    b.hidden = false;
    chipZeigen();
    const karte = $('indoKarte');
    if (karte) karte.classList.add('drei-chips');
    if (!chipDran && typeof oeffnen === 'function') {
      chipDran = true;
      b.addEventListener('click', () => oeffnen());
    }
  }

  // Das Lernmodell und die Merkhilfen der Einführung, beim ersten Start gebaut (V() hat 1001 Einträge)
  function vorbereiten() {
    if (!LZ) {
      LZ = ZAHLEN_INDO.lernen(Lernen, VOK_INDO);
      ADAPTER = Object.assign({}, LZ, {
        urteil: (ein, e, teil, opt) => Object.assign({}, LZ.urteil(ein, e, teil, opt), { eingabe: ein }),
        reihenUrteil: (gelegt, plaetze) => {
          zuletztGelegt = gelegt.slice();
          return LZ.reihenUrteil(gelegt, plaetze);
        },
      });
    }
    if (!MERK) {
      // Die Regel eines Bereichs steht auf seiner Einführungskarte im Kasten mit der Birne
      const regeln = api.liste('o_zahl_regel') || [];
      MERK = {};
      for (const id of ZAHLEN_INDO.REIHE) {
        const z = regeln[ZAHLEN_INDO.BEREICHE[id].regel];
        if (typeof z === 'string') MERK['zahl:' + id] = z;
      }
    }
  }

  // Der Kurs hat aufgeräumt, die Bühne übernommen und Percik vorgestellt (rede). wahl: ein Bereich oder null.
  function start(a, wahl, rede) {
    api = a;
    zug++;
    uhrenWeg();
    R = lauf = null;
    zuletztGelegt = [];
    standJetzt();
    vorbereiten();
    // Das erste Öffnen, egal woher: Der rote Punkt ist weg, und der Otter begrüsst sie einmal
    const hallo = !zs.offen;
    if (hallo) {
      zs.offen = true;
      sichern();
    }
    chipZeigen();
    if (wahl && imBereich(wahl)) rundeBeginnen(wahl, rede);
    else wahlZeigen(rede, hallo);
  }

  // Einmal je Start, vom Kurs. Danach ist api.dran() falsch; was noch wartet, sieht es am zug.
  function aufhoeren() {
    zug++;
    uhrenWeg();
    sichern();
    lauf = null;
    R = null;
    zustand = 'aus';
  }

  /* ---------- Bereichswahl ---------- */

  function sterneHTML(n, neu = 0) {
    let h = '';
    for (let i = 1; i <= 3; i++) {
      const k = i > n ? 'aus' : i > n - neu ? 'an neu' : 'an';
      h += '<svg class="' + k + '" viewBox="0 0 40 40" aria-hidden="true"><use href="#stern"/></svg>';
    }
    return '<span class="zl-sterne" role="img" aria-label="' + n + ' von 3 Sternen">' + h + '</span>';
  }

  // Wie die Unité-Frage des Kurses: sechs Knöpfe, zwei Spalten (auf dem Handy eine), die Tasten 1 bis 6
  function wahlZeigen(rede, hallo) {
    zustand = 'wahl';
    R = lauf = null;
    uhrenWeg();
    Buehne.sperren();
    const meins = ++zug;
    api.karteLeeren('frage');
    $('frEingabe').hidden = true;
    api.kopf({ titel: 'Zählen' });
    $('frVorgabe').innerHTML = '<div class="fr-frage">Wie weit zählen wir?</div>';
    const rat = ZAHLEN_INDO.empfohlen(standJetzt());
    $('frAntwort').innerHTML = '<div class="fr-unite-wahl zl-wahl">' + ZAHLEN_INDO.REIHE.map(id => {
      const b = ZAHLEN_INDO.BEREICHE[id], n = sterneIn(id), hier = id === rat;
      const label = b.name + ', ' + b.titel + ', ' + n + ' von 3 Sternen' + (hier ? ', weiter hier' : '');
      return '<button type="button" class="fr-unite-knopf zl-bereich' + (hier ? ' zl-empfohlen' : '') + '" data-bereich="' + id
        + '" style="--unite:' + b.farbe + '" aria-label="' + esc(label) + '">'
        + '<span class="zl-marke">' + esc(b.name) + '</span>'
        + '<span class="zl-bereich-text"><b>' + esc(b.titel) + '</b><small lang="id">' + esc(b.beispiel) + '</small>'
        + '<span class="zl-fuss">' + sterneHTML(n) + (hier ? '<span class="zl-hier">Weiter hier</span>' : '') + '</span></span>'
        + '</button>';
    }).join('') + '</div>';
    kopfZeigen();
    (rede || Promise.resolve(true))
      .then(() => api.fensterAbwarten(() => zug === meins && dran()))
      .then(ja => { if (ja && zug === meins && dran()) sagZeile(api.hz(hallo ? 'o_zahl_hallo' : 'o_zahl_wahl')); });
  }
  function bereichWaehlen(id) {
    if (zustand !== 'wahl' || !imBereich(id) || !dran()) return;
    Buehne.sperren();
    Ton.tipp();
    // Sein Satz zur Wahl ist erledigt: Die Runde beginnt mit ihrem eigenen
    Stimme.stopp();
    rundeBeginnen(id, null);
    kopfZeigen();
  }

  /* ---------- Eine Runde ---------- */

  // Eine Runde planen und beginnen. rede: was er gerade sagt; ohne Einführung kommt der Eröffnungssatz danach.
  function rundeBeginnen(id, rede) {
    uhrenWeg();
    lauf = null;
    const plan = ZAHLEN_INDO.planen(id, standJetzt(), { mitTon: stand.stimme !== false });
    if (!plan) return wahlZeigen(null, false);
    const r = {
      bereich: id, b: ZAHLEN_INDO.BEREICHE[id], plan,
      schritte: plan.schritte.map(s => ({ ...s })), i: 0,
      // plan/erst: die zehn geplanten Aufgaben und wie viele davon beim ersten Versuch stimmten (die Sterne)
      bilanz: { plan: 0, erst: 0, geurteilt: 0, richtig: 0, fast: 0, falsch: 0, fehlpaare: 0 },
      gezaehlt: new Set(),    // Zahlen, die in dieser Runde schon fürs Tagesziel zählten
      wdh: 0,                 // eingereihte Wiederholungen, höchstens zwei
      verpasst: [],           // falsch beantwortet: zuerst in die Paare
      knifflig: [],           // falsch oder erst im zweiten Versuch: auf die Schlusskarte
      offen: { rangNeu: false, neueErfolge: [] },   // Meldungen, die «Weiter» abgeschnitten hat
      gesamtVorher: stand.gesamt, vorrede: null,
    };
    R = r;
    zustand = 'runde';
    vorladen(r.schritte);
    if (plan.intro) r.vorrede = rede || null;
    else {
      // Ist Nea schon dabei (die erste Aufgabe beantwortet), bleibt der Eröffnungssatz weg
      const still = () => R !== r || !dran() || (!!lauf && lauf.geurteilt);
      r.vorrede = (rede || Promise.resolve(true))
        .then(ganz => (ganz && !still() ? api.fensterAbwarten(() => !still()) : false))
        .then(ja => (ja && !still() ? sagZeile(api.hz('o_zahl_start')) : false));
    }
    schrittStarten();
  }

  // Alle Aufnahmen der Runde schon holen (nur holen; vorbereitet wird je Aufgabe mit Stimme.bereit)
  function vorladen(schritte) {
    if (stand.stimme === false) return;
    const Z = ZAHLEN_INDO, clips = [];
    for (const s of schritte) {
      if (Number.isInteger(s.n)) clips.push(Z.clipVon(s.n), Z.clipVon(s.n, true));
      if (s.art === 'kennen' || s.art === 'mitzaehlen') clips.push(Z.reiheClip(s.zahlen, 0.3));
      if (s.art === 'mitzaehlen') clips.push(Z.reiheClip(s.weiter, 0.3));
      if (s.art === 'paare') for (const m of s.zahlen) clips.push(Z.clipVon(m));
    }
    Stimme.vorladen(clips.flatMap(teileVon));
  }

  // Welche Aufnahmen der Aufgabe spielen können. Eine Zahl (oder Reihe) gilt nur, wenn jedes ihrer Stücke
  // bereit ist: Fehlte eines, hörte Nea eine andere Zahl. Nie länger als anderthalb Sekunden (Stimme.bereit).
  async function tonBereit(a) {
    const spielbar = new Set();
    const clips = [a.clip, a.clipLangsam, a.weiterClip, ...(a.paare || []).map(p => p.clip)].filter(Boolean);
    if (stand.stimme !== false && clips.length) {
      const stuecke = clips.map(teileVon), ok = await Stimme.bereit(stuecke.flat());
      let i = 0;
      stuecke.forEach((t, j) => {
        if (t.length && ok.slice(i, i + t.length).every(Boolean)) spielbar.add(clips[j]);
        i += t.length;
      });
    }
    return {
      spielbar,
      // Die Paare haben keinen eigenen Clip: Ton gibt es, sobald eine ihrer Zahlen spielen kann
      ton: a.clip ? spielbar.has(a.clip) : spielbar.size > 0,
      tonL: !!a.clipLangsam && spielbar.has(a.clipLangsam),
      tonW: !!a.weiterClip && spielbar.has(a.weiterClip),
    };
  }

  // Eine Aufgabe aus ZAHLEN_INDO. Lässt sie sich nicht bauen, fällt der Schritt weg; der Fehler wird sichtbar.
  function aufgabeVon(s) {
    try {
      return ZAHLEN_INDO.aufgabe(s, LZ);
    } catch (err) {
      setTimeout(() => { throw err; });
      return null;
    }
  }

  // Den Schritt an der Stelle R.i bauen: Aufgabe, Ton prüfen, sonst Ersatz ohne Ton, dann zeigen
  async function schrittStarten() {
    const r = R;
    if (!r || !dran()) return;
    let s = r.schritte[r.i];
    if (!s) return ende();
    const meins = ++zug;
    const weg = () => {
      r.schritte.splice(r.i, 1);
      return schrittStarten();
    };
    // Die Paare nehmen die verpassten Zahlen zuerst
    if (s.art === 'paare') s = r.schritte[r.i] = { ...s, zahlen: [...new Set([...r.verpasst, ...s.zahlen])].slice(0, 4) };
    let a = aufgabeVon(s);
    if (!a) return weg();
    const t = await tonBereit(a);
    if (zug !== meins || R !== r || !dran()) return;
    a.ton = t.ton && stand.stimme !== false;
    // Hören ohne Ton geht nicht: dieselbe Zahl zum Lesen, «Zähl laut weiter» fällt weg
    if (!a.ton && brauchtTon(s)) {
      const ersatz = ZAHLEN_INDO.ohneTon(s);
      if (!ersatz) return weg();
      s = r.schritte[r.i] = ersatz;
      a = aufgabeVon(s);
      if (!a) return weg();
      a.ton = false;
    }
    aufgabeZeigen(r, s, a, t);
  }

  function aufgabeZeigen(r, s, a, t) {
    // Kann die langsame Zahl nicht ganz spielen, gibt es den Knopf dafür nicht: Ein halbes langsames Wort
    // klänge nach einer anderen Zahl
    if (!a.ton || !t.tonL) a.clipLangsam = null;
    let fertigOk;
    const l = {
      r, s, a, zug, tonL: !!a.clipLangsam, tonW: a.ton && t.tonW, spielbar: a.ton ? t.spielbar : new Set(),
      geurteilt: false, fertig: false, erg: null, belohnt: null,
      rede: Promise.resolve(true), nachbau: false, t0: 0, gewartet: false, getippt: false, kennenFrei: false, angetippt: false,
      vorher: r.vorrede,
      fertigDa: new Promise(ok => { fertigOk = ok; }),
    };
    l.fertigOk = fertigOk;
    // Die Aufgabe steht erst nach Stimme.bereit da: Die Sperre gilt ab jetzt
    Buehne.sperren();
    r.vorrede = null;
    lauf = l;
    zustand = 'runde';
    // Die drei festen Knöpfe verschwinden vor dem Aufbau: zeigen() meldet schon pruefbar(false)
    api.knoepfeAus();
    api.eingabeKlasse('');
    api.karteKlasse('');
    api.loesungWeg();
    $('frFaktKarte').hidden = true;
    kopfZeichnen(r, a);
    try {
      Uebungen.zeigen(a, gastgeber(l), UE_Z);
    } catch (err) {
      // Eine Aufgabe, die sich nicht zeigen lässt, hält die Runde nicht auf
      setTimeout(() => { throw err; });
      lauf = null;
      r.schritte.splice(r.i, 1);
      schrittStarten();
      return;
    }
    // Beim Weiterzählen steht jede Zahl davor für sich. Mit .zl-reihe (zaehlen.css) bricht eine, die breiter als
    // die Karte ist, in sich um, statt herauszuragen. Hat eine mehr als 27 Zeichen (über einen Hunderter hinweg,
    // «sembilan ratus sembilan puluh delapan,»), heisst die Reihe auch .lang: Auf dem Handy wird sie so klein, dass
    // jede Zahl eine Zeile hat. Umgebrochen stünde die Lücke auf dem kleinen Handy unter der Karte.
    const reihe = s.art === 'weiter' && $('frAntwort').querySelector('.fr-plaetze');
    if (reihe) reihe.classList.add('zl-reihe');
    if (reihe && s.vorher.some(m => ZAHLEN_INDO.wort(m).length > 27)) reihe.classList.add('lang');
    kopfZeigen();
    // «Weiter» nach dem Vorzählen: sobald die Reihe gesagt ist, ohne Ton nach anderthalb Sekunden, spätestens
    // nach zwanzig (falls eine Aufnahme hängt)
    if (s.art === 'kennen') uhr(() => kennenFrei(l), a.ton ? 20000 : 1500);
    einleiten(l);
    warteUhr(l);
  }

  // Was uebungen.js meldet (Kopf von uebungen.js)
  function gastgeber(l) {
    return {
      geurteilt: erg => urteilen(l, erg),
      fertig: () => fertigMelden(l),
      versuch: tipp => versuchen(l, tipp),
      nachbau: () => nachbauen(l),
      spielen: clip => spielen(l, clip),
      ichSags: () => ichSags(l),
      pruefbar: an => {
        if (!aktuell(l) || l.geurteilt) return;
        $('frPruefen').hidden = false;
        $('frPruefen').disabled = !an;
      },
      weissNicht: an => {
        if (!aktuell(l)) return;
        $('frWeissNicht').hidden = !an || l.geurteilt;
      },
    };
  }

  // Ein Clip der Aufgabe als Einwurf: Hör-Knöpfe, Paar-Kacheln, Tab. Bei den Paaren spielt nur eine Zahl,
  // deren Aufnahme bereit ist.
  function spielen(l, clip) {
    if (!aktuell(l) || !clip) return;
    if (l.s.art === 'paare' ? !l.spielbar.has(clip) : !l.a.ton) return;
    l.angetippt = true;
    Stimme.einwurf(teileVon(clip), api.svg.buehne);
  }
  // «Ich sag’s!»: die Reihe langsam, wo es das gibt, dann «Jetzt du!». Der Ring läuft danach.
  function ichSags(l) {
    if (!aktuell(l)) return Promise.resolve(false);
    l.angetippt = true;
    const a = l.a, c = l.tonL && a.clipLangsam ? a.clipLangsam : a.clip;
    const teile = a.ton && c ? zahlTeile(frB(c.s), c) : [];
    teile.push(api.hz('o_jetzt_du'));
    const p = sagMehrAls(api.wer, teile);
    p.then(() => kennenFrei(l));
    return p;
  }
  // «Weiter» nach dem Vorzählen. Eine Uhr einer Aufgabe, die schon vorbei ist, ändert nichts.
  function kennenFrei(l) {
    l.kennenFrei = true;
    if (aktuell(l) && l.fertig) $('frWeiter').disabled = false;
  }

  // Was er zu Beginn einer Aufgabe sagt: Wiederholung, Erklärung beim ersten Mal, Vorzählen, Detektiv,
  // Pieks' Zettel, «Zähl laut weiter», Paare; Hör-Aufgaben spielen ihre Zahl einmal von selbst
  async function einleiten(l) {
    // Kam etwas anderes dazwischen (ein Tipp, sein Eröffnungssatz wurde unterbrochen), fängt er nicht von vorn an
    const ruhig = l.vorher ? !(await l.vorher) : false;
    const a = l.a, s = l.s, art = ZAHLEN_INDO.artVon(s);
    if (!$('fenster').hidden && !(await imFreien(l))) return;
    if (!aktuell(l) || (l.geurteilt && s.art !== 'kennen')) return;
    // Hat Nea schon selbst etwas angetippt, fällt er ihr nicht ins Wort
    if (l.angetippt || ruhig) {
      if (s.art === 'kennen') kennenFrei(l);
      return;
    }
    zielAuf(api.wer);
    const teile = [];
    if (s.rolle === 'wdh') teile.push(api.hz('o_wieder'));
    // Beim ersten Auftritt einer Art erklärt er sie mit einem Satz, einmal für immer
    const erklaer = ZAHLEN_INDO.ERKLAER[art];
    if (erklaer && !zs.erklaert[art] && api.liste(erklaer)) {
      zs.erklaert[art] = true;
      sichern();
      teile.push(api.hz(erklaer));
    }
    if (s.art === 'kennen') return kennenEinleiten(l, teile);
    if (s.variante === 'detektiv') teile.push(api.hz('o_zahl_detektiv'));
    if (s.art === 'mitzaehlen') {
      // Der Vorspann steht nie ohne seine Zahlen da
      if (a.ton) teile.push(api.hz('o_zahl_mit_vor'), ...zahlTeile(frB(a.clip.s), a.clip), api.hz('o_jetzt_du'));
      if (!teile.length) blaseLeeren();
      return teile.length ? sagZu(l, teile) : undefined;
    }
    if (s.art === 'paare') return sagZu(l, [...teile, api.hz('o_paare')]);
    if (s.art === 'zettel') {
      // Zuerst der Otter (Wiederholung, Erklärung), dann reicht Pieks seinen Zettel
      if (!teile.length) blaseLeeren();
      const ganz = teile.length ? await sagZu(l, teile) : true;
      if (ganz && aktuell(l) && !l.angetippt && !l.geurteilt) await sagZu(l, [api.pz('pi_zahl_zettel')], 'p');
      return;
    }
    // Hör-Aufgaben spielen ihre Zahl einmal von selbst; die Blase verrät sie nicht
    const hoeren = a.ton && a.clip && (s.art === 'hoeren' || s.art === 'lauschen' || a.vorgabe === 'ton');
    if (!teile.length) blaseLeeren();
    if (hoeren) {
      if (teile.length) teile.push(...teileVon(a.clip).map(c => ({ html: '', clip: c })));
      else return Stimme.einwurf(teileVon(a.clip), api.svg.buehne);
    }
    if (teile.length) return sagZu(l, teile);
  }

  // Die Einführung (2.5): [o_zahl_vor, die Reihe], dann die Regel, die auch im Kasten mit der Birne steht.
  // «Weiter» geht, sobald die Reihe gesagt ist, ohne Ton nach anderthalb Sekunden.
  async function kennenEinleiten(l, teile) {
    const a = l.a, r = l.r;
    if (a.ton) teile.push(api.hz('o_zahl_vor'), ...zahlTeile(frB(a.clip.s), a.clip));
    if (!teile.length) blaseLeeren();
    const erste = teile.length ? sagZu(l, teile) : Promise.resolve(true);
    if (a.ton) erste.then(() => kennenFrei(l));
    const ganz = await erste;
    const regel = (api.liste('o_zahl_regel') || [])[r.b.regel];
    if (ganz && regel && aktuell(l) && (await imFreien(l))) await sagAls(api.wer, regel);
  }

  /* ---------- Urteil ---------- */

  // Im Augenblick des Urteils (host.geurteilt): verbuchen, zahlen, speichern, antworten
  function urteilen(l, erg) {
    if (!aktuell(l) || l.geurteilt) return;
    l.geurteilt = true;
    l.erg = erg = erg || { art: 'ohne' };
    l.t0 = Date.now();
    clearTimeout(warteId);
    $('frPruefen').hidden = true;
    $('frWeissNicht').hidden = true;
    const r = l.r, s = l.s, a = l.a, art = erg.art;
    if (s.art === 'kennen') return;
    if (s.art === 'mitzaehlen') {
      // Gesagt: Ein Apfel, und unten steht, wie es weitergeht. Er hat nicht zugehört: Nea vergleicht selbst.
      l.belohnt = aepfelGeben(1, $('frGesagt') || $('frAntwort'));
      stimmung(api.svg.buehne, 'froh', 1400);
      weiterZeigen(l);
      const w = a.weiterClip;
      l.rede = sagZu(l, l.tonW ? [api.hz('o_zahl_weiter_vor'), ...zahlTeile(frB(w.s), w)]
        : [{ html: frB(w.s) + ' = ' + esc(a.weiterZahlen.join(', ')), clip: null }]);
      nachUrteil(l);
      return;
    }
    if (s.art === 'paare') {
      const fehl = erg.fehlpaare || 0;
      r.bilanz.fehlpaare += fehl;
      l.belohnt = aepfelGeben(Math.max(1, (a.paare || []).length - fehl), $('frAntwort'));
      stimmung(api.svg.buehne, 'froh', 1400);
      l.rede = sagZu(l, [api.hz('o_paare_fertig')]);
      nachUrteil(l);
      return;
    }
    if (!['richtig', 'fast', 'falsch'].includes(art)) return;

    const n = a.zahl, geplant = s.rolle === 'plan';
    r.bilanz.geurteilt++;
    r.bilanz[art]++;
    // Die Sterne zählen nur die zehn geplanten Aufgaben, nicht die Wiederholungen
    if (geplant) {
      r.bilanz.plan++;
      if (art === 'richtig') r.bilanz.erst++;
    }
    s.status = art;
    if (art !== 'richtig' && !r.knifflig.includes(n)) r.knifflig.push(n);
    if (art === 'falsch' && !r.verpasst.includes(n)) r.verpasst.push(n);
    ZAHLEN_INDO.merken(zs, n, art);
    // Äpfel: was die Art zahlt (APFEL), einer im zweiten Versuch und bei einer Wiederholung, einer mehr,
    // wenn Nea Pieks' falschen Zettel erwischt
    let aepfel = art === 'fast' || s.rolle === 'wdh' ? 1 : a.aepfel;
    if (s.art === 'zettel' && art === 'richtig' && s.behauptet !== n) aepfel++;
    if (art === 'falsch') verfehlt(api.fach);
    else {
      // Jede Zahl zählt einmal je Runde fürs Tagesziel
      const zaehlt = !r.gezaehlt.has(n);
      r.gezaehlt.add(n);
      l.belohnt = belohnen({ aepfel, von: api.apfelVon(), ersterVersuch: art === 'richtig', fach: api.fach, zaehlt });
    }
    sichern();
    if (art === 'falsch') wiederholungEinreihen(r, s);
    kopfZeichnen(r, a);
    loesungZeigen(l);
    l.rede = rueckmeldung(l);
    nachUrteil(l);
    kopfZeigen();
  }

  // Nach «falsch» kommt dieselbe Zahl drei, vier Aufgaben später in anderer Form wieder (2.4), spätestens vor
  // «Zähl laut weiter» und den Paaren. Höchstens zwei je Runde, und eine Wiederholung kommt nicht wieder.
  function wiederholungEinreihen(r, s) {
    if (s.rolle !== 'plan' || s.wiederholt || r.wdh >= 2) return;
    s.wiederholt = true;
    r.wdh++;
    let ende = r.schritte.findIndex((x, i) => i > r.i && (x.art === 'mitzaehlen' || x.art === 'paare'));
    if (ende < 0) ende = r.schritte.length;
    const weit = 3 + Math.floor(Math.random() * 2);
    r.schritte.splice(Math.min(r.i + weit, ende), 0, ZAHLEN_INDO.wiederholung(s));
  }

  // Was die falsche Wahl verrät (2.6): die Liste des passenden Tipps oder null
  function tippNachWahl(l) {
    const { s, a, erg } = l, Z = ZAHLEN_INDO;
    let m = null;
    if (s.art === 'zettel') {
      // «Stimmt» zu falschen Ziffern: Sie hielt seine Zahl für richtig. «Stimmt nicht» zu richtigen verrät nichts.
      if (s.behauptet !== a.zahl) m = s.behauptet;
    } else {
      const o = (a.optionen || [])[erg.wahl];
      if (o) m = /^\d+$/.test(o.text) ? +o.text : Z.baca(o.text).zahl;
    }
    if (!Number.isInteger(m)) return null;
    return Z.tippListe(Z.diagnose(a.zahl, { zahl: m }), { ziffern: Z.mitZiffern(s) });
  }

  // Die Rückmeldung nach dem Urteil (2.6). Erfüllt sich wie jede Ansage.
  function rueckmeldung(l) {
    const { s, a, erg } = l, art = erg.art;
    const ton = a.ton ? a.clip : null;
    if (art === 'richtig' || art === 'fast') {
      Ton.richtig();
      stimmung(api.svg.buehne, 'froh', 1400);
      let vor = null;
      if (art === 'fast' || s.rolle === 'wdh') vor = api.hz('o_richtig_nachfehler');
      else if (s.art === 'schreiben' && Math.random() < 0.5) vor = api.hz('o_richtig_schreiben');
      else if (Math.random() < 0.35) vor = api.hz('o_richtig');
      return sagZu(l, [vor, ...zahlTeile(frB(a.fr), ton)]);
    }
    // falsch
    Ton.falsch();
    stimmung(api.svg.buehne, 'oops', 1200);
    // Bei gebauten Antworten sagt er o_loesung, sobald das Nachbauen beginnt
    if (GEBAUT.includes(s.art)) return Promise.resolve(true);
    const sinn = SINN.includes(s.art);
    const html = frB(a.fr) + (sinn ? ' = ' + a.zahl : '');
    // Verrät die Wahl eine Regel (Zahlendreher, -zehn gegen Zehner …), kommt genau deren Tipp
    const tipp = tippNachWahl(l);
    if (tipp) return sagZu(l, [api.hz(tipp), ...zahlTeile(html, ton)]);
    // Ohne Aufnahme ein Satz, der allein steht; die Blase trägt trotzdem alles
    if (!a.ton) return sagZu(l, [api.hz('o_ohne_clip'), { html, clip: null }]);
    const langsam = l.tonL && (s.art === 'hoeren' || s.art === 'lauschen') ? teileVon(a.clipLangsam).map(c => ({ html: '', clip: c })) : [];
    if (sinn) return sagZu(l, [api.hz('o_bedeutet'), ...zahlTeile(html, a.clip), ...langsam]);
    if (s.art === 'lauschen') return sagZu(l, [api.hz('o_falsch_hoeren'), ...zahlTeile(html, a.clip), ...langsam]);
    return sagZu(l, [api.hz('o_es_heisst'), ...zahlTeile(html, a.clip)]);
  }

  // Was Pieks zu seinem Zettel sagt (2.6): wie beim Raten im Kurs, nur dass sein Tipp die Ziffern sind
  function zettelZeile(l) {
    const n = l.a.zahl, m = l.s.behauptet, nea = l.erg.art === 'richtig';
    if (m === n) return nea ? 'pi_rat_richtig' : 'pi_rat_glueck';
    if (!nea) return 'pi_rat_beide';
    return ZAHLEN_INDO.diagnose(n, { zahl: m }) === 'dreher' ? 'pi_zahl_dreher' : 'pi_rat_falsch';
  }

  // Nach der Rückmeldung: Pieks zu seinem Zettel, die Meldungen, und nach «richtig» weiter von selbst
  async function nachUrteil(l) {
    let ganz = await l.rede;
    // Ein offenes Fenster hält Pieks und die Meldungen an, bis es zu ist; danach wartet «Weiter»
    let gewartet = false;
    const frei = () => {
      if ($('fenster').hidden) return true;
      gewartet = true;
      return imFreien(l);
    };
    // Ging es schon weiter, warten Rang und Erfolge auf die Schlusskarte
    if (!aktuell(l) || !(await frei())) return api.offenMerken(l.r, l.belohnt);
    if (l.s.art === 'zettel' && ganz) {
      ganz = await sagAls('p', api.pz(zettelZeile(l)));
      if (!aktuell(l)) return api.offenMerken(l.r, l.belohnt);
    }
    const f = l.belohnt;
    if (f && ganz && (SERIE[f.serie] || f.zielJetzt || f.rangNeu || (f.neueErfolge || []).length)) {
      if (!(await frei())) return api.offenMerken(l.r, f);
      // Zur Serie dreht er sich, Pieks liest die Meldung vor
      if (SERIE[f.serie]) api.bewegung(api.svg.buehne, 'dreht');
      const rest = await meldungenFeiern(f, () => aktuell(l) && $('fenster').hidden);
      if (rest) {
        api.offenMerken(l.r, rest);
        ganz = false;
      }
    } else if (f && !ganz) api.offenMerken(l.r, f);
    if (!aktuell(l) || l.erg.art !== 'richtig' || !ganz || gewartet) return;
    // Weiter von selbst: frühestens 900 ms nach dem Tipp, nur wenn alles gesagt ist und kein Fenster offen
    await l.fertigDa;
    const warten = 900 - (Date.now() - l.t0);
    if (warten > 0) await pause(warten);
    if (aktuell(l) && $('fenster').hidden && !$('frWeiter').hidden && !$('frWeiter').disabled) weiter();
  }

  // Was gelegt ist, als Text, wie uebungen.js es liest (lesbar): Die Lücken zwischen den Wörtern sind beim Legen
  // feste Plätze, beim Bauen steht zwischen zwei Wort-Kacheln ein Leerzeichen. Ohne sie läse baca «limapuluh».
  function gelegterText(a) {
    let i = 0, aus = '';
    for (const p of a.plaetze || []) {
      if (p.art === 'wort' && aus) aus += ' ';
      aus += p.art === 'fest' ? p.text : zuletztGelegt[i++] || '';
    }
    return aus.trim();
  }
  // Erster Versuch daneben (Legen, Bauen, Schreiben): ein Hinweis, keine Lösung. Ist das Getippte oder Gelegte
  // eine andere echte Zahl, sagt der Streifen, welche (wie «Dein Wort:» im Kurs).
  function versuchen(l, tipp) {
    if (!aktuell(l) || l.geurteilt) return;
    // Ab jetzt steht ein Hinweis in der Blase: «Lass dir Zeit» darf ihn nicht verdrängen (warteUhr)
    l.getippt = true;
    // Die Form von oben noch einmal getippt: Zahlen haben nur eine, also kein Versuch und nichts zu sagen
    if (tipp && tipp.ganz === 'gleiche_form') return;
    Ton.falsch();
    stimmung(api.svg.buehne, 'oops', 1200);
    const a = l.a, n = a.zahl;
    const text = tipp && typeof tipp.eingabe === 'string' ? tipp.eingabe : gelegterText(a);
    const m = ZAHLEN_INDO.baca(text).zahl;
    if (Number.isInteger(m) && m !== n) {
      const box = $('frLoesung');
      box.innerHTML = zeileHTML(ZAHLEN_INDO.wort(m), String(m), false, 'Deine Zahl:');
      box.classList.add('hinweis');
      box.hidden = false;
      api.einblenden(box);
    }
    const liste = ZAHLEN_INDO.tippListe(ZAHLEN_INDO.diagnose(n, { text }), { ziffern: ZAHLEN_INDO.mitZiffern(l.s) });
    sagZu(l, liste ? [api.hz(liste)] : api.tippZeilen(tipp));
  }
  // Die Lösung steht da, jetzt wird einmal nachgebaut. «Weiter» hält seinen Platz, geht aber noch nicht.
  function nachbauen(l) {
    if (!aktuell(l)) return;
    l.nachbau = true;
    $('frWeiter').hidden = false;
    $('frWeiter').disabled = true;
    l.rede = sagZu(l, [api.hz('o_loesung')]);
  }
  // Die Aufgabe darf verlassen werden (host.fertig)
  function fertigMelden(l) {
    if (!aktuell(l) || l.fertig) return;
    l.fertig = true;
    l.fertigOk();
    if (l.nachbau) {
      // Nachgebaut: ein Apfel, dann die Zahl, wie sie richtig heisst
      api.offenMerken(l.r, aepfelGeben(1, $('frAntwort')));
      Ton.richtig();
      stimmung(api.svg.buehne, 'froh', 1400);
      const a = l.a;
      l.rede = sagZu(l, a.ton ? [api.hz('o_nachgebaut'), ...zahlTeile(frB(a.fr), a.clip)] : [{ html: frB(a.fr), clip: null }]);
    }
    const w = $('frWeiter');
    // «Weiter» erscheint oft genau dort, wo eben «Prüfen» stand: Der zweite Tipp schnitte die Zahl ab
    if (w.hidden || w.disabled) Buehne.sperren();
    w.hidden = false;
    w.disabled = l.s.art === 'kennen' && !l.kennenFrei;
  }

  /* ---------- Lösungsstreifen ---------- */

  const PLAY = '<button type="button" class="play fr-loesung-play" aria-label="Nochmal anhören"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-ton"/></svg></button>';
  // Eine Zeile wie im Kurs: Wort = Ziffern, rechts der Hör-Knopf (nur wenn die Zahl ganz spielen kann)
  function zeileHTML(fr, de, ton, was) {
    return '<div class="fr-loesung-zeile"><span class="fr-loesung-text">' + (was ? '<span class="fr-loesung-was">' + esc(was) + '</span>' : '')
      + '<span class="fr-loesung-fr" lang="id">' + esc(fr) + '</span><span class="fr-loesung-gleich">=</span>'
      + '<span class="fr-loesung-de">' + esc(de) + '</span></span>' + (ton ? PLAY : '') + '</div>';
  }
  // Der Bauplan: jedes Stück, Wort über Rechnung («lima puluh · dua» über «5 × 10 + 2»). Unter zehn gibt es keinen.
  function bauplanHTML(n) {
    const plan = ZAHLEN_INDO.bauplan(n);
    if (!plan.length) return '';
    return '<div class="zl-bauplan">' + plan.map((x, i) => (i ? '<span class="zl-plus" aria-hidden="true"><b>·</b><small>+</small></span>' : '')
      + '<span class="zl-stueck"><b lang="id">' + esc(x.wort) + '</b><small>' + esc(x.rechnung) + '</small></span>').join('') + '</div>';
  }
  function loesungZeigen(l) {
    const a = l.a, n = a.zahl;
    if (!Number.isInteger(n)) return;
    const box = $('frLoesung');
    box.classList.remove('hinweis');
    box.innerHTML = zeileHTML(a.fr, String(n), a.ton && !!a.clip) + bauplanHTML(n);
    box.hidden = false;
    api.einblenden(box);
  }
  // «Zähl laut weiter»: Unten steht, wie es weitergeht
  function weiterZeigen(l) {
    const a = l.a, box = $('frLoesung');
    box.classList.remove('hinweis');
    box.innerHTML = zeileHTML(a.weiterClip.s, a.weiterZahlen.join(', '), l.tonW);
    box.hidden = false;
    api.einblenden(box);
  }

  // «Weiter»: die nächste Aufgabe
  function weiter() {
    const l = lauf, w = $('frWeiter');
    if (!l || !l.fertig || !R || !dran() || w.hidden || w.disabled) return;
    Stimme.stopp();
    w.disabled = true;
    lauf = null;
    clearTimeout(warteId);
    Uebungen.aufraeumen();
    R.i++;
    schrittStarten();
  }

  /* ---------- Kopf der Karte ---------- */

  // Eine Perle je beurteilte Aufgabe, «3/10» daneben (auf dem Handy nur das)
  function kette(r) {
    const perlen = [];
    let nr = 0;
    r.schritte.forEach((x, i) => {
      if (!beurteilt(x)) return;
      perlen.push(x.status || (i === r.i && zustand === 'runde' ? 'jetzt' : null));
      if (i <= r.i) nr = perlen.length;
    });
    return { perlen, nr };
  }
  function kopfZeichnen(r, a) {
    const { perlen, nr } = kette(r);
    api.kopf({ titel: 'Zählen · ' + r.b.name, perlen, nr, aepfel: a ? a.aepfel : 0 });
  }

  // Die Kopfzeile oben (kopfZeigen in app.js). Billig, wirft nie.
  function chip() {
    const c = klein => ({ name: 'Zählen', klein, icon: 't-indo' });
    try {
      if (zustand === 'wahl') return c('Bereich wählen');
      if (zustand === 'ende') return c('Geschafft');
      if (zustand !== 'runde' || !R) return c('');
      const { perlen, nr } = kette(R);
      return c(R.b.name + (nr ? ' · ' + nr + '/' + perlen.length : ''));
    } catch (e) {
      return c('');
    }
  }

  /* ---------- Schlusskarte ---------- */

  // Wie die Ernte des Kurses (2.3, Zeile 15; Reihenfolge 2.7): zuerst Sterne und Stand, dann die Äpfel des
  // Abschlusses, damit deren Erfolge schon die neuen Sterne sehen
  async function ende() {
    const r = R;
    if (!r) return;
    lauf = null;
    zustand = 'ende';
    Buehne.sperren();
    const meins = ++zug;
    clearTimeout(warteId);
    api.karteLeeren('ernte');
    const rf = ZAHLEN_INDO.rundeFertig(zs, r.bereich, { plan: r.bilanz.plan, erst: r.bilanz.erst })
      || { sterne: 1, neu: 0, perfekt: false, weiter: null };
    sichern();
    // Rundenbonus: drei Äpfel, fünf mehr für drei Sterne (wie eine fertige Runde des Kurses)
    const g = aepfelGeben(3 + (rf.perfekt ? 5 : 0), $('frVorgabe'));
    const { perlen } = kette(r);
    api.kopf({ titel: 'Zählen · ' + r.b.name, perlen, nr: perlen.length, aepfel: 0 });
    const b = r.bilanz, aepfel = Math.max(0, stand.gesamt - r.gesamtVorher), n = sterneIn(r.bereich);
    $('frVorgabe').innerHTML = '<div class="fr-ernte-kopf"><div><div class="fr-ernte-titel">Geschafft!</div>'
      + '<div class="fr-klein">' + b.erst + ' von ' + b.plan + ' beim ersten Versuch</div></div>'
      + (aepfel ? '<span class="fr-ernte-aepfel"><svg viewBox="0 0 40 40" aria-hidden="true"><use href="#apfel"/></svg><b>+' + aepfel + '</b><span class="weg">Äpfel</span></span>' : '')
      + '</div>'
      + '<div class="zl-ende-sterne"><span class="zl-ende-bereich">' + esc(r.b.name) + '</span>' + sterneHTML(n, rf.neu)
      + (rf.neu > 0 ? '<small class="zl-sterne-neu">' + STERNE_WORT[Math.min(3, rf.neu)] + '</small>' : '') + '</div>';
    // Die kniffligen Zahlen dieser Runde. Antippen spielt sie, aber nur, wenn ihre Aufnahme da ist.
    const hoerbar = z => stand.stimme !== false && teileVon(ZAHLEN_INDO.clipVon(z)).every(c => Stimme.hat(c) !== false);
    $('frAntwort').innerHTML = r.knifflig.length ? '<div class="fr-ernte-liste">' + r.knifflig.map(z => {
      const knopf = hoerbar(z), tag = knopf ? 'button' : 'div';
      return '<' + tag + (knopf ? ' type="button"' : '') + ' class="fakt-eintrag fr-ernte-zeile wackelig zl-zeile" data-n="' + z + '">'
        + '<span class="fr-ernte-text"><span lang="id">' + esc(ZAHLEN_INDO.wort(z)) + '</span><small>' + z + ' · <em>war knifflig</em></small></span>'
        + (knopf ? '<span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><use href="#i-ton"/></svg></span>' : '')
        + '</' + tag + '>';
    }).join('') + '</div>' : '';
    $('frFeld').innerHTML = '<button type="button" class="fr-knopf" id="zlNochmal">Noch eine Runde</button>'
      + (rf.weiter ? '<button type="button" class="fr-knopf" id="zlWeiter" data-bereich="' + rf.weiter + '">Weiter: '
        + esc(ZAHLEN_INDO.BEREICHE[rf.weiter].name) + '</button>' : '')
      + '<button type="button" class="fr-knopf leise" id="zlWahl">Bereiche</button>'
      + '<button type="button" class="fr-knopf leise" id="frHeim">Zur Lichtung</button>';
    api.eingabeKlasse('ende');
    kopfZeigen();

    // Er sagt etwas zur Runde, zum neuen Stern und zum nächsten Bereich; dann kommen die offenen Meldungen,
    // dann vielleicht ein Fakt. Tippt Nea dazwischen eine Zahl an, geht es weiter, sobald es still ist.
    const gilt = () => zug === meins && dran();
    const zeile = !b.falsch && !b.fast && !b.fehlpaare && b.geurteilt ? 'o_ende_perfekt' : b.falsch >= 3 ? 'o_ende_muehsam' : 'o_ende';
    stimmung(api.svg.buehne, 'froh', 1400);
    let ganz = (await api.fensterAbwarten(gilt)) && (await sagAls(api.wer, api.hz(zeile)));
    if (!gilt()) return;
    api.offenMerken(r, g);
    const danach = async (gibt, liste, vorher) => {
      if (!gibt || !gilt()) return;
      if (!ganz) ganz = await api.stilleAbwarten(gilt);
      if (!ganz || !(await api.fensterAbwarten(gilt))) return;
      if (vorher) vorher();
      ganz = await sagZeile(api.hz(liste));
    };
    // Ein neuer dritter Stern: Er jongliert dazu (ohne Bewegung ein Standbild mit Kiesel). Zwei oder drei neue
    // auf einmal haben ihre eigene Zeile.
    await danach(rf.neu > 0, rf.neu > 1 ? 'o_zahl_sterne' : 'o_zahl_stern', () => { if (rf.sterne === 3) api.bewegung(api.svg.buehne, 'jongliert'); });
    await danach(!!rf.weiter, 'o_zahl_naechster');
    if (!gilt()) return;
    if (!ganz) ganz = await api.stilleAbwarten(gilt);
    // Hinter einem Fenster sähe sie niemand: Öffnet Nea eines, kommen die übrigen, sobald es zu ist
    let offen = r.offen;
    while (ganz && offen && (offen.rangNeu || offen.neueErfolge.length)) {
      if (!(await api.fensterAbwarten(gilt))) return;
      offen = await meldungenFeiern(offen, () => gilt() && $('fenster').hidden);
      if (offen && $('fenster').hidden) ganz = false;
    }
    if (!ganz || !gilt() || stand.nachRichtig < 3 || !(await api.fensterAbwarten(gilt))) return;
    // Höchstens ein Fakt je Runde, erzählt von Pieks, genau wie nach einer Runde des Kurses
    stand.nachRichtig = 0;
    speichern();
    await pause(250);
    if (gilt()) faktErzaehlen({ karte: 'frFaktKarte', kat: 'frFaktKat', text: 'frFaktText', neu: 'frFaktNeu', vor: api.pz('p_fakt_franz') });
  }

  // Eine knifflige Zahl auf der Schlusskarte: Sie spielt nur, wenn ihre Aufnahme bereit ist
  function zahlVorlesen(z) {
    if (zustand !== 'ende' || !dran() || stand.stimme === false || !Number.isInteger(z)) return;
    const meins = zug, t = teileVon(ZAHLEN_INDO.clipVon(z));
    Stimme.bereit(t).then(ok => {
      if (zug === meins && dran() && ok.every(Boolean)) Stimme.einwurf(t, api.svg.buehne);
    });
  }
  // «Noch eine Runde» (derselbe Bereich; die Einführung nur nach einer Runde mit einem Stern) und «Weiter: …»
  function neueRunde(id) {
    if (zustand !== 'ende' || !imBereich(id) || !dran()) return;
    Buehne.sperren();
    Ton.tipp();
    Stimme.stopp();
    rundeBeginnen(id, null);
    kopfZeigen();
  }

  /* ---------- Knöpfe auf der Karte und im Feld ---------- */

  function karteKlick(e) {
    if (!dran()) return;
    const b = e.target.closest('.zl-bereich');
    if (b) return bereichWaehlen(b.dataset.bereich);
    const z = e.target.closest('button.zl-zeile');
    if (z) return zahlVorlesen(+z.dataset.n);
    if (e.target.closest('.fr-loesung-play') && lauf) spielen(lauf, lauf.s.art === 'mitzaehlen' ? lauf.a.weiterClip : lauf.a.clip);
  }
  // Der Kurs hört hier nicht mit: Jeder Knopf im Feld der Schlusskarte gehört der Lektion, auch «Zur Lichtung»
  function feldKlick(e) {
    const b = e.target.closest('button');
    if (!b || !dran()) return;
    if (b.id === 'frHeim') {
      Ton.tipp();
      api.verlassen();
    } else if (b.id === 'zlNochmal' && R) neueRunde(R.bereich);
    else if (b.id === 'zlWeiter') neueRunde(b.dataset.bereich);
    else if (b.id === 'zlWahl' && zustand === 'ende') {
      Ton.tipp();
      Stimme.stopp();
      wahlZeigen(null, false);
    }
  }
  function pruefen() {
    if (lauf && !lauf.geurteilt && dran()) Uebungen.pruefen();
  }
  function weissNicht() {
    if (lauf && !lauf.geurteilt && dran()) Uebungen.weissNicht();
  }

  /* ---------- Tasten, Wachsein, Stimme ---------- */

  // Physische Tastatur (2.9). true nur für eine benutzte Taste.
  function taste(e) {
    if (!dran() || !e) return false;
    if (zustand === 'wahl') {
      // 1 bis 6 wählen den Bereich, auch vom Ziffernblock
      const m = /^(?:Digit|Numpad)([1-9])$/.exec(e.code || '');
      const n = /^[1-9]$/.test(e.key) ? +e.key : m ? +m[1] : 0;
      if (!n || n > ZAHLEN_INDO.REIHE.length) return false;
      bereichWaehlen(ZAHLEN_INDO.REIHE[n - 1]);
      return true;
    }
    const l = lauf;
    // Schlusskarte: Die Tasten bleiben beim Browser (Tab, Enter auf dem Knopf mit Fokus)
    if (!l) return false;
    if ((!l.fertig || l.s.art === 'kennen') && Uebungen.taste(e)) return true;
    if (!l.fertig) return false;
    const k = e.key;
    if (k === 'Enter' || k === ' ') {
      const f = document.activeElement;
      if (f && f.tagName === 'BUTTON') return false;
      if (!e.repeat) weiter();
      return true;
    }
    // Nach dem Urteil gehört Tab ihr: noch einmal die Zahl (bei «Zähl laut weiter» die zwei danach)
    if (k === 'Tab') {
      if (l.s.art === 'mitzaehlen') {
        if (l.tonW) spielen(l, l.a.weiterClip);
      } else if (l.a.ton) spielen(l, l.a.clip);
      return true;
    }
    if (k === 'ArrowDown' && l.a.ton && l.tonL && l.a.clipLangsam) {
      spielen(l, l.a.clipLangsam);
      return true;
    }
    return false;
  }

  // Nach einer Minute ohne Tipp auf einer offenen Aufgabe: «Lass dir Zeit», einmal je Aufgabe.
  // Nicht nach einem Fehlversuch: Dann steht sein Hinweis in der Blase, und den braucht Nea jetzt.
  function warteUhr(l) {
    clearTimeout(warteId);
    if (!l || l.gewartet || l.geurteilt || l.getippt || !beurteilt(l.s)) return;
    warteId = setTimeout(function nachsehen() {
      if (!aktuell(l) || l.geurteilt || l.gewartet || l.getippt) return;
      if (!$('fenster').hidden || !Stimme.istStill()) {
        warteId = setTimeout(nachsehen, 5000);
        return;
      }
      l.gewartet = true;
      sagAls(api.wer, api.hz('o_warten'));
    }, 60000);
  }
  // Jeder Fingertipp im Dokument und jede Taste auf dem Kurs-Bildschirm
  function wach() {
    if (lauf && !lauf.geurteilt && dran()) warteUhr(lauf);
  }

  // #stimmeBtn auf dem Kurs-Bildschirm, nachdem app.js umgeschaltet hat
  function stimmeUm() {
    if (!dran()) return;
    const l = lauf;
    if (stand.stimme) {
      sagAls(api.wer, api.hz('o_stimme_an'));
      // Die offene Aufgabe bekommt ihren Ton zurück, sobald ihre Zahl ganz bereit ist
      if (l) {
        tonBereit(l.a).then(t => {
          if (!aktuell(l) || !stand.stimme) return;
          l.a.ton = t.ton;
          l.tonL = l.a.ton && t.tonL && !!l.a.clipLangsam;
          l.tonW = l.a.ton && t.tonW;
          l.spielbar = l.a.ton ? t.spielbar : new Set();
          api.hoerKnoepfe(l.a.ton);
        });
      }
      return;
    }
    if (!l) return;
    // Eine offene Hör-Aufgabe geht ohne Ton nicht: dieselbe Zahl zum Lesen (3.9), «Zähl laut weiter» fällt weg
    if (!l.geurteilt && brauchtTon(l.s)) {
      const r = l.r, ersatz = ZAHLEN_INDO.ohneTon(l.s);
      lauf = null;
      clearTimeout(warteId);
      Uebungen.aufraeumen();
      if (ersatz) r.schritte[r.i] = ersatz;
      else r.schritte.splice(r.i, 1);
      schrittStarten();
      return;
    }
    l.a.ton = false;
    l.tonL = l.tonW = false;
    api.hoerKnoepfe(false);
  }

  /* ---------- Für Eltern, Zurücksetzen, Erfolge ---------- */

  // Im Indonesisch-Block des Elternfensters, auch wenn die Lektion gerade nicht läuft
  function elternHTML() {
    try {
      return '<p class="klein">' + esc(ZAHLEN_INDO.elternZeile(standJetzt())) + '</p>';
    } catch (e) {
      return '';
    }
  }
  // «Indonesisch-Fortschritt löschen»: Sterne, Knifflige und Erklärungen weg, der Chip bleibt ohne roten
  // Punkt. Derselbe zs, den aufhoeren gleich danach speichert: Eine Kopie schriebe die alten Sterne zurück.
  function zuruecksetzen() {
    const offen = standJetzt().offen;
    zs = Object.assign(ZAHLEN_INDO.standNeu(), { offen });
    sichern();
    chipZeigen();
  }
  // Nur indo_zahlen und indo_tausend zählen (indo.js nimmt keine anderen)
  const erfolge = () => ZAHLEN_INDO.erfolge(standJetzt());
  const fortschritt = () => ZAHLEN_INDO.fortschritt(standJetzt());

  return {
    name: 'Zählen', da, einrichten, start, aufhoeren, taste, wach, stimmeUm, chip, pruefen, weissNicht, weiter,
    karteKlick, feldKlick, elternHTML, zuruecksetzen, erfolge, fortschritt,
    // Für Prüfskripte: was gerade läuft
    probe: () => ({ R, lauf, zustand, zs, zug }),
  };
})();
