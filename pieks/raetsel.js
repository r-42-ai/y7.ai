'use strict';

/* =====================================================================
   BILDERRÄTSEL: das fünfte Mathe-Thema, für Nea
   Dasselbe Spiel wie Yunas Bilderrätsel bei Capy, viel schwerer (das
   Bauen und Prüfen steht in raetsel-bau.js). Es läuft als ganz normale
   Aufgabe im Training: Äpfel, Serie, Tagesziel, Tipp, Lösung und
   Lösungsweg wie bei den Brüchen. app.js fragt hier nur nach, wo das
   Rätsel etwas anders macht (Raetsel.… in neueAufgabe, ziffer, loeschen,
   pruefen, diagnose, tipp, loesungZeigen und geloest).

   Die Kästchen: Unter der Frage steht für jedes Bild ein Kästchen, in
   das Nea seine Zahl schreibt, sobald sie sie herausgefunden hat. Tippt
   sie auf ein Kästchen, gehen die Ziffern dorthin; ✓ oder ein Tipp aufs
   Antwortfeld bringt sie zurück zur Antwort.
   Der Tipp sieht zuerst in die Kästchen: Eine richtige Zahl wird grün und
   bleibt, eine falsche wird orange, und die Zeile, aus der man sie findet,
   leuchtet. Stimmt alles (oder ist noch nichts aufgeschrieben), zeigt der
   Tipp die Zeile(n) für das nächste Bild, beim zweiten Mal den Schritt
   im Lösungsweg mit der Zahl im Kästchen. Das Ergebnis verrät er nie.

   Die Bilder stammen aus index.html (#apfel und die rz-… im Sprite).
   Nur ein Name auf oberster Ebene: Raetsel. Was app.js liefert (A, sag,
   zieh, Ton, wegZeigen …), wird erst beim Aufruf gelesen.
   ===================================================================== */

const Raetsel = (() => {
  const BILDER = [
    { id: 'apfel', name: 'Apfel' }, { id: 'rz-pilz', name: 'Pilz' }, { id: 'rz-eichel', name: 'Eichel' },
    { id: 'rz-ahorn', name: 'Ahornblatt' }, { id: 'rz-beeren', name: 'Heidelbeeren' }, { id: 'rz-schnecke', name: 'Schnecke' },
    { id: 'rz-klee', name: 'Kleeblatt' },
  ];
  const NAME = Object.fromEntries(BILDER.map(b => [b.id, b.name]));
  // So stehen die Zeichen da: Mal als Punkt wie in Neas Schulheft
  const ZEICHEN = { '+': '+', '−': '−', '×': '·', ':': ':' };
  const STIFT = '<svg viewBox="0 0 32 32" aria-hidden="true" class="rz-stift"><g transform="rotate(40 16 16)"><rect x="12" y="1.5" width="8" height="5.5" rx="2.2" fill="#F59E95"/><rect x="12" y="6.5" width="8" height="2.6" fill="#C9C2B4"/><rect x="12" y="9" width="8" height="14" fill="#FFC21F"/><rect x="12" y="9" width="2.6" height="14" fill="#FFD95E"/><path d="M12 23 H20 L16 30.5 Z" fill="#F3D9B1"/><path d="M14.5 27.6 H17.5 L16 30.5 Z" fill="#5A4636"/></g></svg>';

  const el = id => document.getElementById(id);
  // Der Stand der offenen Rätselaufgabe, null bei jeder anderen Aufgabe:
  //   notiz       was in jedem Kästchen steht (Text, '' leer)
  //   feld        wohin die Ziffern gehen: 'a' die Antwort, sonst die Nummer eines Bildes
  //   ersetzen    die nächste Ziffer ersetzt die Zahl im Kästchen (gerade angetippt)
  //   offen       Bilder, deren Zahl Pieks verraten hat; bestaetigt: von Nea, vom Tipp als richtig erkannt
  //   falsch      Bild → die Zahl, die der Tipp als falsch erkannt hat (orange, bis Nea sie ändert)
  //   angedeutet  der Schritt, dessen Zeilen der Tipp zuletzt gezeigt hat; frageTipp: Tipp zur Frage gegeben
  let R = null;

  /* ---------- Zeichnen ---------- */
  const bildSvg = id => `<svg class="rz-bild" viewBox="0 0 40 40" aria-hidden="true"><use href="#${id}"/></svg>`;
  const mehrzahl = { Apfel: 'Äpfel', Pilz: 'Pilze', Eichel: 'Eicheln', Ahornblatt: 'Ahornblätter', Heidelbeeren: 'Heidelbeeren', Schnecke: 'Schnecken', Kleeblatt: 'Kleeblätter' };
  function termHTML(t, bilder) {
    const id = bilder[t.b];
    if (t.n === 1) return `<span class="rz-term" role="img" aria-label="${NAME[id]}">${bildSvg(id)}</span>`;
    return `<span class="rz-term rz-gruppe" role="img" aria-label="${t.n} ${mehrzahl[NAME[id]]}">${bildSvg(id).repeat(t.n)}</span>`;
  }
  // Ein Ausdruck mit Bildern. zahl(t): statt des Bildes eine Zahl (im Lösungsweg), sonst null
  function ausdruckHTML(a, bilder, zahl = () => null) {
    return a.terme.map((t, i) => {
      const z = zahl(t);
      let s = z === null ? termHTML(t, bilder) : `<span class="rz-zahl">${z}</span>`;
      if (a.klammer && a.klammer[0] === i) s = '<span class="rz-kl">(</span>' + s;
      if (a.klammer && a.klammer[1] === i) s += '<span class="rz-kl">)</span>';
      return (i ? `<span class="rz-op">${ZEICHEN[a.ops[i - 1]]}</span>` : '') + s;
    }).join('');
  }
  const zeileHTML = (z, i, bilder) =>
    `<div class="rz-zeile" data-z="${i}"><span class="rz-ausdruck">${ausdruckHTML(z.a, bilder)}</span><span class="rz-op">=</span><span class="rz-erg">${z.r}</span></div>`;

  // Im Lösungsweg: bekannte Bilder als Zahl, eine Gruppe als «3 · 7» (in Klammern, wo ein Punkt daneben steht)
  function mitZahlen(a, bilder, werte, bekannt) {
    const zahl = t => {
      if (!bekannt.has(t.b)) return null;
      if (t.n === 1) return werte[t.b];
      const i = a.terme.indexOf(t), punkt = ['×', ':'].includes(a.ops[i - 1]) || ['×', ':'].includes(a.ops[i]);
      return (punkt ? '(' : '') + t.n + ' · ' + werte[t.b] + (punkt ? ')' : '');
    };
    return ausdruckHTML(a, bilder, zahl);
  }
  // Die Schritte für den Lösungsweg (app.js: wegZeigen): je Schritt die Zeile(n) mit den Zahlen, die man
  // schon kennt, und was herauskommt; als letzter Schritt die Frage. Tipps zeigen nie den letzten.
  function wegSchritte(p, bilder) {
    const bekannt = new Set(), weg = [];
    for (const s of p.schritte) {
      const zeilen = s.zeilen.map(i => `<span class="rz-wegzeile">${mitZahlen(p.zeilen[i].a, bilder, p.werte, bekannt)} <span class="rz-op">=</span> ${p.zeilen[i].r}</span>`);
      const was = s.bilder.map((b, j) => `<span class="rz-wert">${bildSvg(bilder[b])} = ${s.werte[j]}</span>`).join(' ');
      const txt = s.bilder.length === 1 ? `Hier ist nur ${bildSvg(bilder[s.bilder[0]])} unbekannt:`
        : s.bilder.length === 2 ? 'Diese zwei Zeilen gehören zusammen:' : 'Diese drei Zeilen gehören zusammen. Zähl sie alle zusammen:';
      weg.push({ txt, math: `<span class="rz-math">${zeilen.join('')}<span class="rz-pfeil">→</span>${was}</span>` });
      s.bilder.forEach(b => bekannt.add(b));
    }
    weg.push({
      txt: p.frage.klammer ? 'Jetzt die Frage: zuerst die Klammer, dann Punkt vor Strich.' : 'Jetzt die Frage: Punkt vor Strich!',
      math: `<span class="rz-math"><span class="rz-wegzeile">${mitZahlen(p.frage, bilder, p.werte, bekannt)} <span class="rz-op">=</span> ?</span></span>`,
    });
    return weg;
  }

  // Eine neue Aufgabe im Format von aufgaben.js (dazu rz: das Rätsel und seine Bilder)
  function aufgabe(stufe) {
    const p = RaetselBau.baue(stufe);
    const bilder = shuffle(BILDER.map(b => b.id)).slice(0, p.k);
    return {
      topic: 'raetsel', level: stufe, kind: 'raetsel', hint: 'raetsel', answerType: 'whole', correctValue: p.antwort,
      text: '<p class="rz-titel">Jedes Bild ist eine Zahl. Gleiche Bilder, gleiche Zahl.</p><div class="rz-zeilen">'
        + p.zeilen.map((z, i) => zeileHTML(z, i, bilder)).join('') + '</div>',
      equation: `<span class="rz-ausdruck">${ausdruckHTML(p.frage, bilder)}</span> <span class="op">=</span>`,
      steps: wegSchritte(p, bilder),
      rz: { p, bilder },
    };
  }

  /* ---------- Die Kästchen ---------- */
  const sicher = b => R.offen.has(b) || R.bestaetigt.has(b);
  // Orange, solange die als falsch erkannte Zahl noch drinsteht
  const markiert = b => !sicher(b) && R.notiz[b] !== '' && R.falsch.get(b) === R.notiz[b];
  const knopf = b => document.querySelector(`#rzNotizen .rz-notiz[data-nb="${b}"]`);
  function wackeln(k, art = 'shake') {
    if (!k) return;
    k.classList.remove('shake', 'pop');
    void k.offsetWidth;
    k.classList.add(art);
  }

  // Nach jeder neuen Aufgabe (app.js: neueAufgabe): Kästchen für ein Rätsel, sonst keine
  function start() {
    const box = el('rzNotizen');
    if (!A || !A.t.rz) {
      R = null;
      if (box) { box.hidden = true; box.innerHTML = ''; }
      return;
    }
    const { p, bilder } = A.t.rz;
    R = { t: A.t, p, bilder, notiz: bilder.map(() => ''), feld: 'a', ersetzen: false, offen: new Set(), bestaetigt: new Set(),
      falsch: new Map(), angedeutet: -1, frageTipp: false };
    // Die Kästchen in der Reihenfolge, in der die Bilder oben zuerst vorkommen: So verraten sie nicht, wo man anfängt
    const reihe = [...new Set([...p.zeilen.map(z => z.a), p.frage].flatMap(a => a.terme.map(t => t.b)))];
    box.innerHTML = STIFT + reihe.map(b => `<button type="button" class="rz-notiz" data-nb="${b}">${bildSvg(bilder[b])}`
      + '<span class="rz-ngleich">=</span><span class="rz-nfeld"><span class="wert"></span><i class="caret"></i></span></button>').join('');
    box.hidden = false;
    zeigen();
  }
  const aktiv = () => !!R && !!A && A.t === R.t;

  function zeigen() {
    if (!aktiv()) return;
    document.querySelectorAll('#rzNotizen .rz-notiz').forEach(k => {
      const b = +k.dataset.nb, sel = R.feld === b && !A.geloest;
      k.classList.toggle('sicher', sicher(b));
      k.classList.toggle('falsch', markiert(b));
      k.classList.toggle('sel', sel);
      k.querySelector('.wert').textContent = R.notiz[b];
      const name = NAME[R.bilder[b]];
      k.setAttribute('aria-label', `${name}: ${R.notiz[b] || 'noch leer'}${sicher(b) ? ', stimmt' : markiert(b) ? ', stimmt noch nicht' : ''}`);
      k.setAttribute('aria-pressed', sel ? 'true' : 'false');
    });
  }
  // Wohin die Ziffern gehen: 'a' die Antwort, sonst ein Kästchen. Ein grünes Kästchen steht fest.
  function feldWaehlen(f) {
    if (!aktiv() || A.geloest) return;
    if (f !== 'a' && sicher(f)) { wackeln(knopf(f), 'pop'); return; }
    R.feld = f;
    R.ersetzen = f !== 'a' && R.notiz[f] !== '';
    A.aktiv = f === 'a' ? 0 : -1;
    Ton.tipp();
    zeigen();
    felderZeigen();
  }
  // Eine Ziffer für ein Kästchen: true, wenn sie hierhin ging (app.js: ziffer)
  function ziffer(d) {
    if (!aktiv() || R.feld === 'a' || A.geloest) return false;
    if (d === '.') return true;
    const b = R.feld;
    let w = R.ersetzen ? '' : R.notiz[b];
    R.ersetzen = false;
    if (w === '0') w = '';
    if (w.length >= 3) { wackeln(knopf(b)); return true; }
    R.notiz[b] = w + d;
    Ton.taste();
    zeigen();
    wachHalten();
    return true;
  }
  function loeschen() {
    if (!aktiv() || R.feld === 'a' || A.geloest) return false;
    const b = R.feld;
    R.notiz[b] = R.ersetzen ? '' : R.notiz[b].slice(0, -1);
    R.ersetzen = false;
    Ton.taste();
    zeigen();
    return true;
  }
  // ✓ mit einem Kästchen: zurück zur Antwort, geprüft wird nichts (app.js: pruefen)
  function zurAntwort() {
    if (!aktiv() || R.feld === 'a') return false;
    feldWaehlen('a');
    return true;
  }
  // Pieks schreibt die Zahl eines Bildes ins Kästchen: grün, fest
  function wertZeigen(b) {
    R.offen.add(b);
    R.notiz[b] = String(R.p.werte[b]);
    if (R.feld === b) { R.feld = 'a'; A.aktiv = 0; felderZeigen(); }
  }
  function leuchten(zeilen) {
    let erste = null;
    document.querySelectorAll('#frage .rz-zeile').forEach(z => {
      const an = zeilen.includes(+z.dataset.z);
      z.classList.remove('leuchtet');
      if (an) { void z.offsetWidth; z.classList.add('leuchtet'); if (!erste) erste = z; }
    });
    if (erste) erste.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }
  // Ein Tipp kostet einen Apfel wie bei jeder Aufgabe
  function zaehlen() {
    A.tipps++;
    belohnungZeigen();
  }

  /* ---------- Tipp ---------- */
  function tipp() {
    if (!aktiv() || A.geloest) return;
    Ton.tipp();
    const p = R.p, richtig = [], falsch = [];
    for (let b = 0; b < p.k; b++) {
      if (sicher(b) || R.notiz[b] === '') continue;
      (+R.notiz[b] === p.werte[b] ? richtig : falsch).push(b);
    }
    let lob = null;
    if (richtig.length || falsch.length) {
      if (R.feld !== 'a') { R.feld = 'a'; A.aktiv = 0; felderZeigen(); }
      richtig.forEach(b => R.bestaetigt.add(b));
      const neuFalsch = falsch.filter(b => R.falsch.get(b) !== R.notiz[b]);
      falsch.forEach(b => R.falsch.set(b, R.notiz[b]));
      zeigen();
      richtig.forEach(b => wackeln(knopf(b), 'pop'));
      if (neuFalsch.length) {
        zaehlen();
        neuFalsch.forEach(b => wackeln(knopf(b)));
        leuchten(p.schritte.find(s => s.bilder.some(b => falsch.includes(b))).zeilen);
        sag(zieh(falsch.length > 1 ? 'rz_notiz_falsch_mehr' : 'rz_notiz_falsch'));
        return;
      }
      if (richtig.length && !falsch.length) lob = zieh('rz_notiz_richtig');
    }
    const i = p.schritte.findIndex(s => s.bilder.some(b => !sicher(b)));
    if (i < 0) {
      // Alle Bilder bekannt: nur noch die Frage, einmal mit Tipp, danach verrät Pieks nichts mehr
      if (R.frageTipp) { sagMehr([lob, zieh('tipp_genug')]); return; }
      R.frageTipp = true;
      zaehlen();
      leuchten([]);
      sagMehr([lob, zieh(p.frage.klammer ? 'rz_tipp_klammer' : 'rz_tipp_frage')]);
      return;
    }
    const s = p.schritte[i];
    if (R.angedeutet !== i) {
      // Zuerst nur zeigen, wo es weitergeht
      R.angedeutet = i;
      zaehlen();
      leuchten(s.zeilen);
      s.bilder.filter(b => !sicher(b)).forEach(b => wackeln(knopf(b), 'pop'));
      sagMehr([lob, zieh(['', 'rz_tipp_zeile', 'rz_tipp_paar', 'rz_tipp_dreieck'][s.bilder.length])]);
      return;
    }
    // Zum zweiten Mal an derselben Stelle: Pieks zeigt den Schritt und schreibt die Zahl(en) ins Kästchen
    zaehlen();
    s.bilder.forEach(wertZeigen);
    A.schritte = i + 1;
    wegZeigen(i + 1, false);
    zeigen();
    s.bilder.forEach(b => wackeln(knopf(b), 'pop'));
    sagMehr([lob, zieh('rz_tipp_wert')]);
  }

  // Lösung gezeigt oder Aufgabe gelöst: alle Zahlen stehen grün in den Kästchen
  function alleZeigen() {
    if (!aktiv()) return;
    for (let b = 0; b < R.p.k; b++) if (!sicher(b)) wertZeigen(b);
    R.feld = 'a';
    zeigen();
  }

  // Eine falsche Antwort: Klammer übersehen oder von links gerechnet? Der Name einer Liste in TEXTE oder null
  function diagnose(v) {
    if (!aktiv()) return null;
    const d = RaetselBau.diagnose(R.p, v);
    return d ? 'rz_' + d : null;
  }

  // Ein Kästchen antippen
  document.addEventListener('click', e => {
    const k = e.target.closest && e.target.closest('#rzNotizen .rz-notiz');
    if (k && aktiv()) feldWaehlen(+k.dataset.nb);
  });

  return { BILDER, aufgabe, start, aktiv, feldWaehlen, ziffer, loeschen, zurAntwort, tipp, alleZeigen, diagnose,
    // für Tests im Browser
    zustand: () => R && { notiz: R.notiz.slice(), feld: R.feld, offen: [...R.offen], bestaetigt: [...R.bestaetigt], falsch: [...R.falsch], werte: R.p.werte.slice(), p: R.p } };
})();
