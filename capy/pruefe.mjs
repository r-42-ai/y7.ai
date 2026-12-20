#!/usr/bin/env node
/**
 * Prüft die Russisch-Ecke (russisch-texte.js), ohne Bildschirm:
 *   node capy/pruefe.mjs
 * - jeder der 33 Buchstaben kommt in genau einer Station vor
 * - jedes Wort und jeder Satz lässt sich mit den bis zu seiner Station
 *   gelernten Buchstaben lesen
 * - jedes Merkwort gibt es, kein Bild kommt doppelt vor
 * - in deutschen Stücken steht nichts Kyrillisches und umgekehrt
 * Und die Uhr-Ecke (uhr-texte.js):
 * - jede Fünf-Minuten-Zeit hat ihre eigenen Worte, jede Station gültige Arten
 * - jede Geschichte aus Capys Tag passt zu mindestens einer Viertelstunde
 * - angezeigte Texte in Schweizer Schreibweise (ss statt ß)
 * Und die Bilderrätsel (raetsel-bau.js, raetsel-texte.js), mit eigenem Rechner:
 * - je Stufe werden Hunderte Rätsel gebaut (mit festem Startwert, also jedes Mal
 *   dieselben), und jedes hat genau eine Lösung in ganzen Zahlen von 0 bis 150,
 *   gefunden durch rohes Durchprobieren ohne die Rechnerei aus raetsel-bau.js
 * - ein Kind kommt Zeile für Zeile drauf, ohne zu raten
 * - alle Zahlen passen in die Stufe (nichts unter 0, nichts über ihr Maximum),
 *   und jede Stufe hat, was sie verspricht (Minus, Mal, Gruppen, Punkt vor Strich)
 * - die Frage schreibt keine Zeile ab, und nichts hebt sich auf
 * - Rätsel mit zwei Lösungen oder nur mit Raten erkennt die Prüfung auch
 * Und den Service Worker (sw.js), in einer nachgebauten Umgebung mit Uhr:
 * - er lädt alle Aufnahmen in Schüben von rund 25 s vor, ohne ein Ereignis offen
 *   zu halten und ohne je den ganzen Speicher zu lesen (keys()); ist alles da,
 *   genügt ein Blick auf seine Marke
 * - hängende Abrufe, eine langsame Verbindung, Ausfälle, Störungen beim Server,
 *   ein voller Speicher und eine zurückgestellte Uhr halten ihn nicht auf und
 *   kosten nicht mehr Abrufe als nötig, und index.html bittet ihn richtig darum
 * Bei einem Fehler endet es mit Code 1.
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const DIR = dirname(fileURLToPath(import.meta.url));
const TX = createRequire(import.meta.url)('./texte.js');
const R = createRequire(import.meta.url)('./russisch-texte.js');
const U = createRequire(import.meta.url)('./uhr-texte.js');
const RB = createRequire(import.meta.url)('./raetsel-bau.js');
const RT = createRequire(import.meta.url)('./raetsel-texte.js');
const fehler = [];
const KYR = /[А-Яа-яЁё]/;
const nurBuchstaben = s => s.toUpperCase().replace(/[^А-ЯЁ]/g, '').split('');

// Buchstaben und Stationen
const inStation = R.STATIONEN.flatMap(s => s.b);
if (R.BUCHSTABEN.length !== 33) fehler.push('Es sind ' + R.BUCHSTABEN.length + ' Buchstaben statt 33.');
if (R.ALPHABET.length !== 33) fehler.push('Das Alphabet hat ' + R.ALPHABET.length + ' Zeichen.');
for (const b of R.ALPHABET) {
  if (!R.buchstabe(b)) fehler.push(b + ' fehlt in BUCHSTABEN.');
  const n = inStation.filter(x => x === b).length;
  if (n !== 1) fehler.push(b + ' steht in ' + n + ' Stationen.');
}
R.STATIONEN.forEach((s, i) => { if (s.nr !== i + 1) fehler.push('Station ' + s.nr + ' steht an Platz ' + (i + 1) + '.'); });

// Lesbar ab der eigenen Station?
const bekanntBis = st => new Set(R.STATIONEN.filter(s => s.nr <= st).flatMap(s => s.b));
const lesbar = (text, st, was) => {
  if (!(st >= 1 && st <= R.STATIONEN.length)) { fehler.push(was + ' «' + text + '» hat keine gültige Station.'); return; }
  const k = bekanntBis(st);
  const fehlt = [...new Set(nurBuchstaben(text).filter(b => !k.has(b)))];
  if (fehlt.length) fehler.push(was + ' «' + text + '» (Station ' + st + ') braucht noch ' + fehlt.join(' '));
};
for (const w of R.WOERTER) if (!w.merk) lesbar(w.ru, w.st, 'Wort');
for (const s of R.SAETZE) lesbar(s.ru, s.st, 'Satz');
for (const b of R.BUCHSTABEN) {
  if (b.wort && !R.WOERTER.some(w => w.ru === b.wort)) fehler.push('Merkwort «' + b.wort + '» von ' + b.b + ' fehlt in WOERTER.');
  if (b.wort && !nurBuchstaben(b.wort).includes(b.b)) fehler.push('Merkwort «' + b.wort + '» enthält ' + b.b + ' nicht.');
}

// Bilder: jedes nur einmal (sonst wären zwei Antworten richtig)
const bilder = new Map();
for (const w of R.WOERTER) {
  if (bilder.has(w.bild)) fehler.push('Bild ' + w.bild + ' gehört zu «' + bilder.get(w.bild) + '» und «' + w.ru + '».');
  bilder.set(w.bild, w.ru);
}
for (const st of R.STATIONEN) {
  const n = R.WOERTER.filter(w => !w.merk && w.st === st.nr).length;
  if (n < 2) fehler.push('Station ' + st.nr + ' hat nur ' + n + ' Wort.');
}
const zahlen = R.ZAUBERWOERTER.filter(z => z.zahl).map(z => z.zahl).sort((a, b) => a - b);
if (zahlen.join() !== '1,2,3,4,5,6,7,8,9,10') fehler.push('Zahlwörter: ' + zahlen.join());

// Sprachen sauber getrennt
const alleZeilen = [];
for (const v of Object.values(R.LAMA_TEXTE)) alleZeilen.push(...(Array.isArray(v) ? v : Object.values(v)));
alleZeilen.push(...R.BUCHSTABEN.map(b => b.text), ...R.STATIONEN.map(s => s.start), R.LAMA.name.satz);
for (const z of alleZeilen) {
  for (const x of R.stuecke(z)) {
    if (x.ru && /[A-Za-zÄÖÜäöü]/.test(x.t)) fehler.push('Russisches Stück mit lateinischen Buchstaben: «' + x.t + '»');
    if (!x.ru && KYR.test(x.t)) fehler.push('Deutsches Stück mit kyrillischen Buchstaben: «' + x.t + '»');
  }
}
for (const x of [...R.WOERTER, ...R.SAETZE, ...R.ZAUBERWOERTER]) {
  if (/[A-Za-z]/.test(x.ru)) fehler.push('«' + x.ru + '» enthält lateinische Buchstaben.');
}

// Uhr
const worte = new Set();
for (let t = 0; t < 720; t += 5) {
  const w = U.uhrZeitwort(t);
  if (!w) fehler.push('Uhr: keine Worte für ' + U.uhrDigital(t));
  if (worte.has(w)) fehler.push('Uhr: «' + w + '» kommt zweimal vor.');
  worte.add(w);
  if (U.uhrArt(t) === 'minute') fehler.push('Uhr: ' + U.uhrDigital(t) + ' hat keine Art.');
}
U.UHR_STATIONEN.forEach((st, i) => {
  if (st.nr !== i + 1) fehler.push('Uhr: Station ' + st.nr + ' steht an Platz ' + (i + 1) + '.');
  for (const a of [...st.arten, ...(st.wdh || [])]) if (a !== 'minute' && !U.UHR_ARTEN[a]) fehler.push('Uhr: Station ' + st.nr + ' hat die unbekannte Art «' + a + '».');
  if (!st.lern.length) fehler.push('Uhr: Station ' + st.nr + ' erklärt nichts.');
});
for (const sz of U.UHR_SZENEN) {
  const viertel = sz.zeit.some(([von, bis]) => { for (let t = von; t <= bis; t++) if (t % 15 === 0) return true; return false; });
  if (!viertel) fehler.push('Uhr: «' + sz.t + '» passt zu keiner Viertelstunde.');
}
const uhrAnzeige = [...Object.values(U.UHR_TEXTE).flatMap(v => (Array.isArray(v) ? v : Object.values(v))), ...U.UHR_STATIONEN.flatMap(st => st.lern),
  ...U.UHR_SZENEN, ...Object.values(U.UHR_CAPY).flat()].map(e => (typeof e === 'string' ? e : e.t));
for (const t of uhrAnzeige) if (/ß/.test(t)) fehler.push('Uhr: «' + t + '» hat ein ß (Schweizer Schreibweise: ss).');

// Bilderrätsel: bauen mit festem Startwert und unabhängig nachrechnen. Der Rechner hier ist ein eigener
// (nicht rzRechnen aus raetsel-bau.js), damit ein Fehler dort nicht sich selbst bestätigt.
const raetselStand = (() => {
  const melde = t => fehler.push('Rätsel: ' + t);
  // Punkt vor Strich: zuerst alle × zusammenfassen, dann von links nach rechts
  const auswerten = (a, w) => {
    const zahlen = a.terme.map(t => t.n * w[t.b]), ops = a.ops.slice();
    for (let i = 0; i < ops.length;) {
      if (ops[i] === '×') { zahlen.splice(i, 2, zahlen[i] * zahlen[i + 1]); ops.splice(i, 1); } else i++;
    }
    return ops.reduce((x, op, i) => (op === '+' ? x + zahlen[i + 1] : x - zahlen[i + 1]), zahlen[0]);
  };
  const bilderIn = a => [...new Set(a.terme.map(t => t.b))];
  const GRENZE = 150;
  // Rohes Durchprobieren: jede Zahl 0 … GRENZE für jedes Bild; eine Zeile wird geprüft, sobald alle ihre Bilder eine Zahl haben
  function loesungen(r) {
    const w = new Array(r.k).fill(null), alle = [];
    (function weiter(b) {
      if (alle.length > 1) return;
      if (b === r.k) { alle.push(w.slice()); return; }
      for (let x = 0; x <= GRENZE; x++) {
        w[b] = x;
        if (r.zeilen.every(z => bilderIn(z.a).some(c => w[c] === null || c > b) || auswerten(z.a, w) === z.r)) weiter(b + 1);
      }
      w[b] = null;
    })(0);
    return alle;
  }
  // Wie ein Kind: irgendeine Zeile mit nur einem unbekannten Bild, und sie lässt genau eine Zahl zu
  function zeileFuerZeile(r) {
    const w = new Array(r.k).fill(null);
    for (let schritt = 0; schritt < r.k; schritt++) {
      const z = r.zeilen.find(z => bilderIn(z.a).filter(c => w[c] === null).length === 1);
      if (!z) return false;
      const b = bilderIn(z.a).find(c => w[c] === null), passt = [];
      for (let x = 0; x <= GRENZE; x++) { w[b] = x; if (auswerten(z.a, w) === z.r) passt.push(x); }
      if (passt.length !== 1) return false;
      w[b] = passt[0];
    }
    return w;
  }
  // Fester Startwert: jede Prüfung baut dieselben Rätsel
  const zufallVon = start => () => { start = (start + 0x6D2B79F5) | 0; let t = Math.imul(start ^ (start >>> 15), 1 | start); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const text = a => a.terme.map((t, i) => (i ? ' ' + a.ops[i - 1] + ' ' : '') + (t.n > 1 ? '[' + t.n + '×' + 'ABC'[t.b] + ']' : 'ABC'[t.b])).join('');
  const zeigen = r => r.zeilen.map(z => text(z.a) + ' = ' + z.r).join(' | ') + ' | ' + text(r.frage) + ' = ?';
  const JE_STUFE = 400;
  let gebaut = 0;
  RB.RAETSEL_STUFEN.forEach((L, s) => {
    const zufall = zufallVon(1000 + s), arten = new Set(), formen = new Set();
    let falsch = 0;
    for (let i = 0; i < JE_STUFE && falsch < 3; i++) {
      const r = RB.rzBaue(s, zufall), was = 'Stufe ' + (s + 1) + ' «' + zeigen(r) + '»: ';
      const vorher = fehler.length;
      gebaut++;
      formen.add(zeigen(r));
      if (r.stufe !== s || r.k < L.k[0] || r.k > L.k[1]) melde(was + r.k + ' Bilder statt ' + L.k.join('–') + ' (Notlösung?)');
      if (new Set(r.werte).size !== r.k) melde(was + 'zwei Bilder haben dieselbe Zahl ' + r.werte.join(', '));
      if (r.werte.some(v => v < L.wert[0] || v > L.wert[1])) melde(was + 'Zahlen ' + r.werte.join(', ') + ' ausserhalb ' + L.wert.join('–'));
      for (const z of r.zeilen) if (auswerten(z.a, r.werte) !== z.r) melde(was + 'die Zeile «' + text(z.a) + '» gibt nicht ' + z.r);
      if (auswerten(r.frage, r.werte) !== r.antwort) melde(was + 'die Antwort ' + r.antwort + ' stimmt nicht');
      // Genau eine Lösung, und zwar die, mit der gebaut wurde
      const l = loesungen(r);
      if (l.length !== 1) melde(was + (l.length ? 'mehr als eine Lösung: ' + l.map(x => x.join(',')).join(' / ') : 'keine Lösung'));
      else if (l[0].join() !== r.werte.join()) melde(was + 'die Lösung ' + l[0].join(',') + ' ist nicht ' + r.werte.join(','));
      const w = zeileFuerZeile(r);
      if (!w) melde(was + 'lässt sich nicht Zeile für Zeile lösen');
      // Die Schritte für die Tipps: jede Zeile hat beim Tipp nur noch dieses Bild offen
      const bekannt = new Set();
      if (!r.schritte || r.schritte.length !== r.k) melde(was + 'Schritte für die Tipps fehlen');
      else for (const st of r.schritte) {
        const offen = bilderIn(r.zeilen[st.zeile].a).filter(c => !bekannt.has(c));
        if (offen.length !== 1 || offen[0] !== st.b || st.wert !== r.werte[st.b]) melde(was + 'Tipp-Schritt ' + JSON.stringify(st) + ' passt nicht');
        bekannt.add(st.b);
      }
      // Alles in der Stufe: jeder Teil, jedes Produkt, jeder Zwischenschritt von 0 bis max, Antwort ab 1
      for (const a of r.zeilen.map(z => z.a).concat([r.frage])) {
        const zahlen = a.terme.map(t => t.n * r.werte[t.b]);
        let x = zahlen[0];
        const unterwegs = [...zahlen];
        const ops = a.ops.slice(), z2 = zahlen.slice();
        for (let i = 0; i < ops.length;) { if (ops[i] === '×') { z2.splice(i, 2, z2[i] * z2[i + 1]); ops.splice(i, 1); unterwegs.push(z2[i]); } else i++; }
        x = z2[0];
        ops.forEach((op, i) => { x = op === '+' ? x + z2[i + 1] : x - z2[i + 1]; unterwegs.push(x); });
        if (Math.min(...unterwegs) < 0 || Math.max(...unterwegs) > L.max) melde(was + '«' + text(a) + '» geht unterwegs aus 0 bis ' + L.max + ' hinaus');
        if (x < 1) melde(was + '«' + text(a) + '» ergibt ' + x);
        // Mal nie mit einer Gruppe (drei Bananen mal …): zu verwirrend
        a.ops.forEach((op, i) => { if (op === '×' && (a.terme[i].n > 1 || a.terme[i + 1].n > 1)) melde(was + 'Mal mit einer Gruppe'); });
        if (a.terme.length > 3) melde(was + 'mehr als drei Teile in «' + text(a) + '»');
        a.ops.forEach(op => arten.add(op));
        if (a.terme.some(t => t.n > 1)) arten.add('gruppe');
      }
      if (String(r.antwort).length > RB.rzStellen(s)) melde(was + 'die Antwort hat mehr Ziffern, als man tippen kann');
      // Die Frage
      if (r.zeilen.some(z => RB.rzGleich(z.a, r.frage))) melde(was + 'die Frage schreibt eine Zeile ab');
      if (RB.rzHebtAuf(r.frage)) melde(was + 'in der Frage hebt sich etwas auf');
      if (L.frage === 'bild' && (r.frage.terme.length !== 1 || r.frage.terme[0].b !== r.k - 1)) melde(was + 'fragt nicht nach dem letzten Bild');
      if (r.k > 1 && !r.frage.terme.some(t => t.b === r.k - 1)) melde(was + 'die Frage braucht nicht alle Bilder');
      if (L.frage === 'punkt') {
        if (!r.frage.ops.includes('×') || !r.frage.ops.some(op => op !== '×')) melde(was + 'Punkt vor Strich ohne Mal und Plus/Minus');
        if (RB.rzVonLinks(r.frage, r.werte) === r.antwort) melde(was + 'von links gerechnet kommt dasselbe heraus');
      }
      if (L.muss && !r.zeilen.some(z => z.a.ops.includes(L.muss)) && !r.frage.ops.includes(L.muss)) melde(was + 'ohne «' + L.muss + '»');
      if (L.gruppen && !r.zeilen.some(z => RB.rzHatGruppe(z.a))) melde(was + 'ohne Gruppe');
      if (!L.gruppen && [...r.zeilen.map(z => z.a), r.frage].some(RB.rzHatGruppe)) melde(was + 'Gruppe zu früh');
      const erlaubt = new Set(['+', ...L.neu.map(n => ({ minus: '−', mal: '×' }[n])).filter(Boolean), ...(L.fops || [])]);
      for (const op of [...r.zeilen.flatMap(z => z.a.ops), ...r.frage.ops]) if (!erlaubt.has(op)) melde(was + '«' + op + '» gehört nicht in diese Stufe');
      if (fehler.length > vorher) falsch++;
    }
    // Stufe 1 kennt nur neun Rätsel (2 + 2 bis 10 + 10, dazu wechseln die Bilder), die anderen viele
    if (formen.size < Math.min(JE_STUFE * 0.2, 9)) melde('Stufe ' + (s + 1) + ': nur ' + formen.size + ' verschiedene Rätsel von ' + JE_STUFE);
    if (L.muss && !arten.has(L.muss)) melde('Stufe ' + (s + 1) + ': nie «' + L.muss + '»');
  });
  // Die Stufen werden schwerer: grösste Zahl und Zahl der Bilder sinken nie
  RB.RAETSEL_STUFEN.forEach((L, s) => { if (s && L.k[1] < RB.RAETSEL_STUFEN[s - 1].k[1] - 1) melde('Stufe ' + (s + 1) + ' hat weniger Bilder als die davor'); });

  // Die Prüfung selbst: Rätsel mit zwei Lösungen, mit 0 als Falle oder nur mit Raten muss sie erkennen
  const plus = (...bs) => ({ terme: bs.map(b => ({ b, n: 1 })), ops: new Array(bs.length - 1).fill('+') });
  const mal = (x, y) => ({ terme: [{ b: x, n: 1 }, { b: y, n: 1 }], ops: ['×'] });
  const minus = (x, y) => ({ terme: [{ b: x, n: 1 }, { b: y, n: 1 }], ops: ['−'] });
  const faelle = [
    { was: 'A + B = 10 allein', r: { k: 2, zeilen: [{ a: plus(0, 1), r: 10 }] }, eine: false, schritt: false },
    { was: 'A × B = 12 allein', r: { k: 2, zeilen: [{ a: mal(0, 1), r: 12 }] }, eine: false, schritt: false },
    { was: 'A + A = 0, A × B = 0 (0 als Falle)', r: { k: 2, zeilen: [{ a: plus(0, 0), r: 0 }, { a: mal(0, 1), r: 0 }] }, eine: false, schritt: false },
    { was: 'A + B = 10, A − B = 2 (nur mit Raten)', r: { k: 2, zeilen: [{ a: plus(0, 1), r: 10 }, { a: minus(0, 1), r: 2 }] }, eine: true, schritt: false },
    { was: 'A + A = 10, A + B = 9', r: { k: 2, zeilen: [{ a: plus(0, 0), r: 10 }, { a: plus(0, 1), r: 9 }] }, eine: true, schritt: true },
    { was: 'A + A = 7 (keine ganze Zahl)', r: { k: 1, zeilen: [{ a: plus(0, 0), r: 7 }] }, keine: true, schritt: false },
  ];
  for (const f of faelle) {
    const l = loesungen(f.r), lb = RB.rzLoesungen(f.r);
    if (f.keine ? l.length !== 0 : (l.length === 1) !== f.eine) melde('Prüfung: «' + f.was + '» falsch erkannt (' + l.length + ' Lösungen)');
    if (lb.length !== Math.min(l.length, 2)) melde('Prüfung: rzLoesungen findet bei «' + f.was + '» ' + lb.length + ' statt ' + Math.min(l.length, 2));
    if (!!zeileFuerZeile(f.r) !== f.schritt || !!RB.rzSchritte(f.r) !== f.schritt) melde('Prüfung: «' + f.was + '» Zeile für Zeile falsch erkannt');
  }
  const punkt = { terme: [{ b: 0, n: 1 }, { b: 1, n: 1 }, { b: 2, n: 1 }], ops: ['+', '×'] };
  if (RB.rzRechnen(punkt, [2, 3, 4]).wert !== 14 || RB.rzVonLinks(punkt, [2, 3, 4]) !== 20 || auswerten(punkt, [2, 3, 4]) !== 14) melde('Prüfung: 2 + 3 × 4 falsch gerechnet');
  const gruppe = { terme: [{ b: 0, n: 3 }, { b: 1, n: 1 }], ops: ['+'] };
  if (RB.rzRechnen(gruppe, [2, 5]).wert !== 11 || RB.rzRechnen(RB.rzEinzeln(gruppe), [2, 5]).wert !== 7) melde('Prüfung: Gruppe aus drei Bildern falsch gerechnet');

  // Texte: Schweizer Schreibweise, jede Liste hat etwas, jedes Bild hat einen Namen
  for (const [name, pool] of Object.entries(RT.RAETSEL_TEXTE)) {
    if (!pool.length) melde('«' + name + '» ist leer');
    for (const e of pool) if (/ß/.test(typeof e === 'string' ? e : e.t)) melde('«' + (e.t || e) + '» hat ein ß (Schweizer Schreibweise: ss)');
  }
  const ids = Object.values(RT.RAETSEL_BILDER).flat().map(b => b.id);
  if (new Set(ids).size !== ids.length) melde('ein Bild steht zweimal in RAETSEL_BILDER');
  const groesstes = Math.max(...RB.RAETSEL_STUFEN.map(L => L.k[1]));
  for (const [thema, bilder] of Object.entries(RT.RAETSEL_BILDER)) if (bilder.length < groesstes) melde('Thema ' + thema + ' hat zu wenige Bilder');
  for (const t of ['leichter', 'schwerer', 'fertig_muehsam']) if (!TX.TEXTE[t] || !TX.TEXTE[t].length) melde('texte.js: «' + t + '» fehlt');
  if (TX.RECHENWORT['×'] !== 'mal') melde('texte.js: «mal» fehlt in RECHENWORT');
  // «wie viel» steht in Tipps für das gesuchte Bild («fünf plus wie viel gibt neun») und braucht eine Aufnahme
  if (!RT.raetselAufnahmen().some(a => a.s === RT.RZ_WIEVIEL)) melde('«' + RT.RZ_WIEVIEL + '» fehlt in raetselAufnahmen()');
  return gebaut + ' Rätsel in ' + RB.RAETSEL_STUFEN.length + ' Stufen nachgerechnet, ' + RT.raetselAufnahmen().length + ' Aufnahmen';
})();

// Service Worker: sw.js läuft in einer nachgebauten Umgebung, Speicher, Netz und Uhr sind Attrappen. Die Uhr
// springt zum nächsten Termin (ein Abruf ist fertig, eine Pause oder eine Frist um), sobald sonst nichts mehr
// geschieht. Geprüft wird, was Safari nicht mag: Das Vorladen hält kein Ereignis offen, beginnt nach SCHUB keinen
// neuen Abruf mehr und macht bei der nächsten Bitte dort weiter. Den ganzen Speicher liest es nie (keys()):
// Solange Safari das tut, wartet jede gespeicherte Aufnahme der App (im Simulator 1.2 bis 2.4 s statt 7 bis
// 12 ms). Es schlägt einzeln nach, und ist alles da, genügt ein Blick auf die Marke. Ein Abruf, der hängt,
// hält es nicht auf, eine langsame, aber stetige Verbindung bringt auch die grösste Aufnahme, eine Störung beim
// Server (503, 429) und ein voller Speicher bremsen es, und was es speichert, liefert der fetch-Handler zuerst.
async function swPruefen() {
  const melde = t => fehler.push('Service Worker: ' + t);
  const SCOPE = 'https://y7.ai/capy/';
  const ort = f => new URL(f, SCOPE).href;
  const MARKE = ort('vorgeladen.txt');
  let jetzt = Date.UTC(2026, 11, 14);
  let uhrVersatz = 0; // so weit geht die Uhr des Geräts anders als jetzt (zurückgestellt: negativ)
  let dauer = 1000; // so lange dauert der Abruf einer Aufnahme
  let netzWeg = false;
  let stoerung = 0; // ausser 0: jede Aufnahme antwortet mit diesem Status (503, 429)
  const kaputt = new Set(); // diese Aufnahmen antworten mit 404
  const gesperrt = new Map(); // URL → Status, mit dem diese Aufnahme immer antwortet (etwa ein Filter: 403)
  const haengt = new Set(); // diese Abrufe hängen: keine Antwort, kein Fehler
  const stockt = new Set(); // bei diesen kommt die Antwort, aber ihr Inhalt bleibt stecken
  const taub = new Set(); // wie stockt, und auch ein Abbruch beendet das Lesen nicht
  const bricht = new Set(); // bei diesen reisst die Verbindung mitten im Inhalt ab, ohne Abbruch
  const langsam = new Set(); // diese kommen langsam, aber stetig: 176 KB zu 8 KB je Sekunde, also 22 s lang
  const halb = new Set(); // wie langsam, aber nach zehn Stücken kommt nichts mehr
  const wackelt = new Set(); // diese Abrufe scheitern sofort, wie ohne Netz
  const speichernKlemmt = new Set(); // bei diesen kommt das Speichern nie zu Ende (der Inhalt ist ganz da)
  let voll = false; // der Speicher ist voll: put einer Aufnahme scheitert (nachdem es ihren Inhalt gelesen hat)
  const zaehler = { keys: 0, match: 0, put: 0, open: 0, abgebrochen: 0 };
  const abrufe = [];
  const speicher = new Map(); // URL → gespeicherter Text (die Marke hat einen)
  const fremdeSpeicher = new Set(); // Namen anderer Speicher als CACHE, die geöffnet wurden
  let cacheName = null;
  // Die Uhr: Termine kommen der Reihe nach dran, sobald sonst nichts mehr geschieht
  let termine = [];
  let terminNr = 0;
  const planen = (ms, fn) => { const nr = ++terminNr; termine.push({ wann: jetzt + Math.max(0, ms || 0), nr, fn }); return nr; };
  const streichen = nr => { termine = termine.filter(t => t.nr !== nr); };
  const ruhig = () => new Promise(weiter => setImmediate(weiter));
  // Lässt die Uhr laufen, bis fertig() stimmt; false, wenn nichts mehr geplant ist, also alles hängt
  const laufen = async fertig => {
    for (let i = 0; i < 1e6; i++) {
      await ruhig();
      await ruhig();
      if (fertig()) return true;
      if (!termine.length) return false;
      termine.sort((x, y) => x.wann - y.wann || x.nr - y.nr);
      const t = termine.shift();
      jetzt = Math.max(jetzt, t.wann);
      t.fn();
    }
    return false;
  };
  const wo = w => (typeof w === 'string' ? w : w.url);
  // Wartet, bis der Abruf abgebrochen wird; ohne Signal für immer
  const bisAbbruch = signal => {
    const p = new Promise((_, nein) => {
      if (signal) signal.addEventListener('abort', () => { zaehler.abgebrochen++; nein(new DOMException('abgebrochen', 'AbortError')); });
    });
    p.catch(() => {});
    return p;
  };
  const cache = {
    keys: async () => { zaehler.keys++; return [...speicher.keys()].map(url => ({ url })); },
    // Gespeichert wird bei einer Aufnahme ihre Grösse. Eine Antwort vom Netz liest put selbst ganz (so tat es
    // sw.js früher); eine gebaute (new Response) bringt ihren Inhalt mit.
    put: async (w, antwort) => {
      zaehler.put++;
      let inhalt = antwort && antwort.inhalt;
      if (antwort && antwort.body) {
        const leser = antwort.body.getReader();
        inhalt = 0;
        for (let s = await leser.read(); !s.done; s = await leser.read()) inhalt += s.value.length;
      } else if (inhalt instanceof Blob) inhalt = inhalt.size;
      if (voll && wo(w).endsWith('.mp3')) throw new DOMException('Speicher voll', 'QuotaExceededError');
      if (speichernKlemmt.has(wo(w))) await new Promise(() => {});
      speicher.set(wo(w), inhalt);
    },
    match: async w => {
      zaehler.match++;
      const u = wo(w);
      if (!speicher.has(u)) return undefined;
      return { ok: true, text: async () => String(speicher.get(u) ?? '') };
    },
  };
  // Der Inhalt reisst nach 300 ms ab (TypeError wie im Browser), ohne dass jemand abbricht
  const abgerissen = () => {
    const p = new Promise((_, nein) => planen(300, () => nein(new TypeError('Verbindung weg'))));
    p.catch(() => {});
    return p;
  };
  // Ein Stück des Inhalts kommt nach ms an; ein Abbruch vorher lässt das Lesen scheitern
  const spaeter = (ms, signal, stueck) => new Promise((ja, nein) => {
    const weg = () => { streichen(nr); zaehler.abgebrochen++; nein(new DOMException('abgebrochen', 'AbortError')); };
    const nr = planen(ms, () => { if (signal) signal.removeEventListener('abort', weg); ja(stueck()); });
    if (signal) signal.addEventListener('abort', weg);
  });
  // Der Inhalt einer Aufnahme, wie ihn der Browser liefert: in Stücken über body.getReader(). Sonst kommt er auf
  // einmal (50 KB); langsam: 176 KB in Stücken zu 8 KB, eines je Sekunde; halb: so, aber nach zehn Stücken nichts
  // mehr; stockt: gar nichts bis zum Abbruch; taub: nichts, auch nach dem Abbruch nicht; bricht: die Verbindung
  // reisst nach 300 ms ab.
  const strom = (url, signal) => {
    const stetig = langsam.has(url) || halb.has(url);
    const groesse = stetig ? 176212 : 50000;
    let gelesen = 0;
    const stueck = () => {
      const n = stetig ? Math.min(8192, groesse - gelesen) : groesse;
      gelesen += n;
      return { done: false, value: new Uint8Array(n) };
    };
    const read = () => {
      if (signal && signal.aborted) return Promise.reject(new DOMException('abgebrochen', 'AbortError'));
      if (gelesen >= groesse) return Promise.resolve({ done: true, value: undefined });
      if (stockt.has(url) || (halb.has(url) && gelesen >= 10 * 8192)) return bisAbbruch(signal);
      if (taub.has(url)) return new Promise(() => {});
      if (bricht.has(url)) return abgerissen();
      return stetig ? spaeter(1000, signal, stueck) : Promise.resolve(stueck());
    };
    return { getReader: () => ({ read }) };
  };
  class Response {
    constructor(inhalt, init = {}) { this.inhalt = inhalt; this.status = init.status ?? 200; this.ok = this.status >= 200 && this.status < 300; }
    static error() { return { ok: false, type: 'error' }; }
  }
  // Nur CACHE ist der Speicher, den der fetch-Handler liest; ein anderer bleibt leer und wird gemeldet
  const caches = {
    open: async name => {
      zaehler.open++;
      if (name === cacheName) return cache;
      fremdeSpeicher.add(name);
      return { keys: async () => [], match: async () => undefined, put: async () => {} };
    },
    match: (w, o) => cache.match(w, o),
  };
  const netz = (w, init = {}) => {
    const url = wo(w);
    abrufe.push(url);
    const signal = init.signal;
    // Ist das Signal schon abgebrochen, scheitert fetch sofort (Fetch-Standard)
    if (signal && signal.aborted) return Promise.reject(new DOMException('abgebrochen', 'AbortError'));
    if (netzWeg) return Promise.reject(new TypeError('kein Netz'));
    if (wackelt.has(url)) return Promise.reject(new TypeError('Netz wackelt'));
    if (haengt.has(url)) return bisAbbruch(signal);
    return new Promise((ja, nein) => {
      let da = false;
      const nr = planen(dauer, () => {
        da = true;
        if (kaputt.has(url)) ja({ ok: false, status: 404 });
        else if (gesperrt.has(url)) ja({ ok: false, status: gesperrt.get(url) });
        else if (stoerung) ja({ ok: false, status: stoerung });
        else ja({ ok: true, status: 200, body: strom(url, signal) });
      });
      if (signal) signal.addEventListener('abort', () => { if (da) return; streichen(nr); zaehler.abgebrochen++; nein(new DOMException('abgebrochen', 'AbortError')); });
    });
  };
  // Startet sw.js frisch, wie der Browser es tut (Chrome beendet ihn eine halbe Minute nach dem letzten Ereignis):
  // Er weiss dann nichts mehr. anpassen ändert die Listen der Aufnahmen (Capy und Lama, Uhr), wie es geänderte
  // Texte täten.
  let w = null;
  const starte = (anpassen = null) => {
    const ctx = vm.createContext({ URL, TextEncoder, TextDecoder, console, Response, AbortController, DOMException, Blob });
    const g = vm.runInContext('this', ctx);
    const auf = {};
    Object.assign(g, {
      self: g,
      registration: { scope: SCOPE },
      location: { origin: 'https://y7.ai' },
      addEventListener: (typ, fn) => { (auf[typ] = auf[typ] || []).push(fn); },
      importScripts: (...dateien) => {
        for (const d of dateien) vm.runInContext(readFileSync(join(DIR, d), 'utf8'), ctx, { filename: d });
        if (anpassen) for (const f of ['alleAufnahmen', 'uhrAufnahmen']) { const vorher = g[f]; g[f] = () => anpassen(vorher()); }
      },
      caches,
      fetch: netz,
      setTimeout: (fn, ms) => planen(ms, fn),
      clearTimeout: nr => streichen(nr),
      jetztFuerPruefung: () => jetzt + uhrVersatz,
    });
    vm.runInContext('Date.now = () => jetztFuerPruefung();', ctx);
    vm.runInContext(readFileSync(join(DIR, 'sw.js'), 'utf8'), ctx, { filename: 'sw.js' });
    w = { auf, lies: was => vm.runInContext(was, ctx) };
  };
  starte();
  cacheName = w.lies('CACHE');
  const AUDIO = w.lies('AUDIO');
  const [SCHUB, FRIST, NACHSEHEN] = ['SCHUB', 'FRIST', 'NACHSEHEN'].map(n => w.lies('typeof ' + n + " === 'number' ? " + n + ' : NaN'));
  // Höchstens eine halbe Minute, und mindestens 16 s: Fünf Fehlschläge mit ihren Pausen (1, 2, 4, 8 s) dauern gut
  // 15 s, so lange muss ein Schub reichen (Prüfung 12)
  if (!(SCHUB >= 16000 && SCHUB <= 30000)) melde('SCHUB ist ' + SCHUB + ' ms, nicht 16 s bis eine halbe Minute (fünf Fehlschläge mit ihren Pausen dauern gut 15 s)');
  // Unter SCHUB, sonst holt ein Schub nach einem hängenden Abruf nichts mehr. Und nicht zu knapp: So lange darf
  // die Verbindung schweigen (etwa beim Wechsel des WLANs), bevor er aufgibt.
  if (!(FRIST >= 10000 && FRIST <= SCHUB - 2000)) melde('FRIST ist ' + FRIST + ' ms, nicht 10 s bis SCHUB − 2 s');
  if (!(NACHSEHEN >= 60000 && NACHSEHEN <= 3600000)) melde('NACHSEHEN ist ' + NACHSEHEN + ' ms, nicht eine Minute bis eine Stunde');
  // Er lädt genau die Aufnahmen vor, die es gibt: keine fehlt, keine zu viel. Die Liste dafür entsteht wie in
  // make-audio.mjs, aber aus den einzelnen Listen (Capys Sätze, die des Lamas, der Uhr und der Rätsel), nicht aus sw.js.
  const soll = new Set([...TX.alleSaetze().map(x => TX.kennung(x.s)), ...R.russischAufnahmen().map(x => x.datei),
    ...U.uhrAufnahmen().map(x => x.datei), ...RT.raetselAufnahmen().map(x => x.datei)].map(d => 'audio/' + d + '.mp3'));
  const ohne = [...soll].filter(f => !AUDIO.includes(f));
  const zuViel = AUDIO.filter(f => !soll.has(f));
  if (ohne.length) melde('sw.js lädt ' + ohne.length + ' der ' + soll.size + ' Aufnahmen nicht vor, zuerst ' + ohne[0]);
  if (zuViel.length) melde('sw.js lädt ' + zuViel.length + ' Aufnahmen vor, die es nicht gibt, zuerst ' + zuViel[0]);
  if (new Set(AUDIO).size !== AUDIO.length) melde('AUDIO nennt Aufnahmen doppelt');
  const alle = AUDIO.map(ort);
  const ton = u => u.endsWith('.mp3');
  const marken = () => [...speicher.keys()].filter(u => !ton(u));
  const allesDa = () => { speicher.clear(); for (const u of alle) speicher.set(u); };
  const fehlen = () => alle.filter(u => !speicher.has(u));
  // Bitten schicken (mehrere auf einmal), wie die App es tut, und die Uhr laufen lassen, bis der Schub fertig ist.
  // Hängt er, kann keine Bitte mehr etwas tun: Dann bricht die Prüfung hier ab.
  let laengster = 0;
  const bitte = async (namen = ['schub']) => {
    const vorher = abrufe.length;
    const beginn = jetzt;
    let offen = 0;
    for (const data of namen) for (const fn of w.auf.message || []) fn({ data, waitUntil: () => { offen++; } });
    if (offen) melde('das Vorladen hält mit waitUntil ein Ereignis offen');
    if (!(await laufen(() => w.lies('laedt') === null))) throw new Error('ein Schub hängt (laedt wird nie wieder frei, keine Bitte kann mehr etwas tun); zuletzt geholt: ' + abrufe.at(-1));
    if (termine.length) melde('nach einem Schub sind noch ' + termine.length + ' Uhren gestellt (eine Frist, die nicht abgestellt wird?)');
    termine = [];
    laengster = Math.max(laengster, jetzt - beginn);
    return abrufe.slice(vorher);
  };
  const stand = () => ({ ...zaehler });
  const seit = (vorher, was) => zaehler[was] - vorher[was];
  // 0. Eine fremde Nachricht tut nichts
  let neu = await bitte(['hallo']);
  if (neu.length || zaehler.open) melde('eine fremde Nachricht löst Abrufe aus oder öffnet den Speicher');
  // 1. Alles gespeichert (das hat der alte Service Worker geholt), noch keine Marke: jede Aufnahme einzeln
  // nachschlagen, nichts holen, die Marke setzen. Danach kostet eine Bitte nichts mehr, und nach einem Neustart
  // genügt ein Blick auf die Marke.
  allesDa();
  let vorher = stand();
  neu = await bitte();
  if (neu.length) melde('alles gespeichert: ' + neu.length + ' Abrufe statt keinem');
  if (seit(vorher, 'match') !== alle.length + 1) melde('alles gespeichert: ' + seit(vorher, 'match') + '-mal nachgeschlagen statt einmal je Aufnahme und einmal die Marke');
  if (marken().length !== 1 || speicher.get(MARKE) !== w.lies('pruefwert')) melde('alles gespeichert, aber ' + marken().length + ' Marken statt einer passenden');
  vorher = stand();
  neu = [...await bitte(), ...await bitte(['vorladen'])];
  if (neu.length || seit(vorher, 'open') || seit(vorher, 'match')) melde('alles da und festgestellt, trotzdem ' + neu.length + ' Abrufe, ' + seit(vorher, 'open') + '-mal den Speicher geöffnet');
  starte();
  vorher = stand();
  neu = await bitte();
  if (neu.length || seit(vorher, 'match') !== 1 || seit(vorher, 'put')) melde('Neustart mit Marke: ' + neu.length + ' Abrufe, ' + seit(vorher, 'match') + '-mal nachgeschlagen, ' + seit(vorher, 'put') + '-mal gespeichert statt nur ein Blick auf die Marke');
  vorher = stand();
  neu = [...await bitte(), ...await bitte()];
  if (neu.length || seit(vorher, 'open')) melde('Neustart mit Marke, danach trotzdem ' + neu.length + ' Abrufe und ' + seit(vorher, 'open') + '-mal den Speicher geöffnet');
  // 2. Nichts gespeichert, jede Aufnahme braucht 1 s: Nach SCHUB beginnt kein neuer Abruf mehr, und zwei Bitten
  // auf einmal ('schub' und 'vorladen') geben einen Schub
  speicher.clear();
  starte();
  const start = jetzt;
  vorher = stand();
  neu = await bitte(['schub', 'vorladen']);
  const erster = neu.filter(ton);
  if (seit(vorher, 'open') !== 1 || new Set(neu).size !== neu.length) melde('zwei Bitten auf einmal: ' + seit(vorher, 'open') + ' Schübe statt einem');
  if (jetzt - start > SCHUB + dauer) melde('ein Schub dauerte ' + (jetzt - start) + ' ms');
  if (erster.length < SCHUB / dauer - 1) melde('ein Schub holte nur ' + erster.length + ' Aufnahmen');
  // 3. Die nächsten Schübe machen weiter, wo der letzte aufgehört hat, in der Reihenfolge von AUDIO, bis alles da
  // ist; dann setzt der letzte die Marke, und es bleibt still. Was die App inzwischen selbst gespeichert hat (beim
  // ersten Hören), holt er nicht noch einmal. Gebeten wird abwechselnd mit 'vorladen' (eine App, die schon vor dem
  // Update offen war) und 'schub'.
  dauer = 50;
  const gehoert = fehlen().slice(100, 103);
  for (const u of gehoert) speicher.set(u);
  const geholt = new Set(erster);
  let schuebe = 1;
  while (schuebe < 1000 && fehlen().length) {
    const t = (await bitte([schuebe % 2 ? 'vorladen' : 'schub'])).filter(ton);
    if (!t.length) { melde('ein Schub holte nichts, obwohl ' + fehlen().length + ' Aufnahmen fehlen'); break; }
    for (const u of t) { if (geholt.has(u)) melde('zweimal geholt: ' + u); geholt.add(u); }
    schuebe++;
  }
  if (fehlen().length) melde(fehlen().length + ' Aufnahmen nach ' + schuebe + ' Schüben nicht gespeichert, zuerst ' + fehlen()[0]);
  if (gehoert.some(u => geholt.has(u))) melde('holt Aufnahmen, die die App schon gespeichert hat');
  if ([...geholt].join() !== alle.filter(u => !gehoert.includes(u)).join()) melde('die Schübe holen nicht in der Reihenfolge von AUDIO');
  if (marken().length !== 1) melde('alles geholt, aber ' + marken().length + ' Marken statt einer');
  vorher = stand();
  neu = [...await bitte(), ...await bitte()];
  if (neu.length || seit(vorher, 'open')) melde('alles geholt, trotzdem noch ' + neu.length + ' Abrufe und ' + seit(vorher, 'open') + '-mal den Speicher geöffnet');
  // 4. Kein Netz: nach fünf Fehlschlägen in Folge Schluss bis zur nächsten Bitte, nach Pausen von 1, 2, 4 und 8 s.
  // Die nächste Bitte versucht es wieder, und ist das Netz zurück, kommt alles, auch was vorher scheiterte (es kam
  // ans Ende der Reihe).
  speicher.clear();
  starte();
  netzWeg = true;
  const ohneNetz = jetzt;
  const versuche = (await bitte()).filter(ton).length;
  if (versuche !== 5) melde('ohne Netz ' + versuche + ' Versuche statt 5');
  if (jetzt - ohneNetz !== 15000) melde('ohne Netz nach ' + (jetzt - ohneNetz) / 1000 + ' s Schluss statt nach 15 s (Pausen 1, 2, 4, 8 s)');
  const nochmal = (await bitte()).filter(ton).length;
  if (nochmal !== 5) melde('ohne Netz, zweite Bitte: ' + nochmal + ' Versuche statt 5');
  netzWeg = false;
  for (let i = 0; i < 1000 && fehlen().length; i++) await bitte();
  if (fehlen().length) melde('nach dem Ausfall fehlen ' + fehlen().length + ' Aufnahmen: was scheiterte, kam nicht ans Ende der Reihe');
  if (marken().length !== 1) melde('nach dem Ausfall ' + marken().length + ' Marken statt einer');
  // 5. Ist alles da, sieht er erst nach NACHSEHEN wieder nach, und das kostet einen Blick auf die Marke. Hat der
  // Browser den Speicher inzwischen geräumt, holt er dann alles wieder.
  allesDa();
  starte();
  await bitte();
  if (marken().length !== 1) melde('alles da, aber ' + marken().length + ' Marken statt einer');
  jetzt += NACHSEHEN / 2;
  vorher = stand();
  neu = await bitte();
  if (neu.length || seit(vorher, 'open')) melde('sieht schon nach ' + NACHSEHEN / 2000 + ' s wieder nach');
  jetzt += NACHSEHEN / 2;
  vorher = stand();
  neu = await bitte();
  if (neu.length || seit(vorher, 'match') !== 1 || seit(vorher, 'put')) melde('Nachsehen ohne Neues: ' + neu.length + ' Abrufe, ' + seit(vorher, 'match') + '-mal nachgeschlagen, ' + seit(vorher, 'put') + '-mal gespeichert statt nur ein Blick auf die Marke');
  speicher.clear();
  neu = await bitte();
  if (neu.length) melde('Speicher geräumt: schon vor NACHSEHEN ' + neu.length + ' Abrufe');
  jetzt += NACHSEHEN;
  dauer = 50;
  for (let i = 0; i < 100 && (fehlen().length || !marken().length); i++) await bitte();
  if (fehlen().length || marken().length !== 1) melde('Speicher geräumt: nach NACHSEHEN fehlen ' + fehlen().length + ' Aufnahmen, ' + marken().length + ' Marken');
  // 6. Eine Aufnahme kommt nicht (404): keine Marke, der nächste Start versucht sie wieder, und ohne Neustart das
  // Nachsehen; ist sie dann da, kommt die Marke
  const fehlend = alle[0];
  allesDa();
  speicher.delete(fehlend);
  kaputt.add(fehlend);
  starte();
  neu = (await bitte()).filter(ton);
  if (neu.join() !== fehlend || marken().length) melde('eine Aufnahme kam nicht: ' + neu.length + ' Abrufe, ' + marken().length + ' Marken (soll: einmal versucht, keine Marke)');
  starte();
  neu = (await bitte()).filter(ton);
  if (neu.join() !== fehlend) melde('nach einem Neustart nicht wieder versucht: ' + neu.length + ' Abrufe');
  kaputt.clear();
  neu = await bitte();
  if (neu.length) melde('nach einer Lücke vor NACHSEHEN schon wieder ' + neu.length + ' Abrufe');
  jetzt += NACHSEHEN;
  neu = (await bitte()).filter(ton);
  if (neu.join() !== fehlend || marken().length !== 1) melde('nach einer Lücke und NACHSEHEN: ' + neu.length + ' Aufnahmen geholt, ' + marken().length + ' Marken (soll: sie, dann die Marke)');
  // 7. Ein Abruf hängt (keine Antwort, kein Fehler): Nach FRIST bricht er ihn ab, die Aufnahme kommt ans Ende der
  // Reihe, und es geht weiter. Keine Marke, solange sie fehlt; kommt sie, dann die Marke.
  speicher.clear();
  starte();
  dauer = 50;
  laengster = 0;
  const klemmt = alle[0];
  haengt.add(klemmt);
  let abgebrochen = zaehler.abgebrochen;
  neu = (await bitte()).filter(ton);
  if (neu[0] !== klemmt || neu.length < 2) melde('ein hängender Abruf hält den Schub auf: ' + neu.length + ' Abrufe');
  if (alle.filter(u => speicher.has(u)).length < 2) melde('nach dem hängenden Abruf speichert der Schub nichts mehr (nur Versuche)');
  if (zaehler.abgebrochen !== abgebrochen + 1) melde('der hängende Abruf wurde ' + (zaehler.abgebrochen - abgebrochen) + '-mal statt einmal abgebrochen (die Verbindung bliebe besetzt)');
  for (let i = 0; i < 1000 && alle.some(u => u !== klemmt && !speicher.has(u)); i++) await bitte();
  const ohneKlemmt = alle.filter(u => u !== klemmt && !speicher.has(u)).length;
  if (ohneKlemmt) melde('neben dem hängenden Abruf fehlen ' + ohneKlemmt + ' Aufnahmen');
  await bitte();
  if (marken().length) melde('Marke gesetzt, obwohl eine Aufnahme hängt');
  haengt.clear();
  for (let i = 0; i < 5 && !marken().length; i++) await bitte();
  if (!speicher.has(klemmt) || marken().length !== 1) melde('hängt sie nicht mehr: ' + (speicher.has(klemmt) ? 'da' : 'nicht da') + ', ' + marken().length + ' Marken');
  if (laengster > SCHUB + FRIST + 8000) melde('mit einem hängenden Abruf dauerte ein Schub ' + laengster / 1000 + ' s, mehr als SCHUB, FRIST und eine Pause');
  // 8. Die Antwort kommt, aber ihr Inhalt bleibt stecken: Auch das Speichern bricht nach FRIST ab
  const stockend = alle[5];
  allesDa();
  speicher.delete(stockend);
  speicher.delete(alle[6]);
  stockt.add(stockend);
  starte();
  abgebrochen = zaehler.abgebrochen;
  await bitte();
  if (zaehler.abgebrochen === abgebrochen) melde('ein steckender Inhalt wurde nicht abgebrochen');
  if (!speicher.has(alle[6]) || speicher.has(stockend) || marken().length) melde('steckender Inhalt: die nächste Aufnahme ' + (speicher.has(alle[6]) ? 'da' : 'nicht da') + ', ' + marken().length + ' Marken');
  stockt.clear();
  for (let i = 0; i < 5 && !marken().length; i++) await bitte();
  if (!speicher.has(stockend) || marken().length !== 1) melde('steckt der Inhalt nicht mehr: ' + (speicher.has(stockend) ? 'da' : 'nicht da') + ', ' + marken().length + ' Marken');
  // Und beendet auch der Abbruch das Speichern nicht (ein Browser, der es trotzdem offen hielte), gibt er nach FRIST
  // trotzdem auf und macht weiter
  const ohneEnde = alle[7];
  allesDa();
  speicher.delete(ohneEnde);
  speicher.delete(alle[8]);
  taub.add(ohneEnde);
  starte();
  await bitte();
  if (!speicher.has(alle[8]) || speicher.has(ohneEnde) || marken().length) melde('Speichern ohne Ende: die nächste Aufnahme ' + (speicher.has(alle[8]) ? 'da' : 'nicht da') + ', ' + marken().length + ' Marken');
  taub.clear();
  for (let i = 0; i < 5 && !marken().length; i++) await bitte();
  if (!speicher.has(ohneEnde) || marken().length !== 1) melde('endet das Speichern wieder: ' + (speicher.has(ohneEnde) ? 'da' : 'nicht da') + ', ' + marken().length + ' Marken');
  // 8b. Eine langsame, aber stetige Verbindung (8 KB/s, etwa ein gedrosselter Hotspot): Die grösste Aufnahme
  // braucht 22 s, länger als FRIST. Sie kommt trotzdem ganz in den Speicher, ohne Abbruch, denn die Frist gilt
  // fürs Schweigen. Sonst käme sie nie an, und jede Bitte holte sie zweimal fast ganz und würfe sie weg.
  const zaeh = alle[11];
  allesDa();
  speicher.delete(zaeh);
  langsam.add(zaeh);
  starte();
  abgebrochen = zaehler.abgebrochen;
  neu = (await bitte()).filter(ton);
  // Dauert der Abruf länger als ein Schub, setzt erst die nächste Bitte die Marke
  if (!marken().length) neu.push(...(await bitte()).filter(ton));
  langsam.clear();
  if (neu.join() !== zaeh || speicher.get(zaeh) !== 176212 || zaehler.abgebrochen !== abgebrochen || marken().length !== 1) melde('langsame, stetige Verbindung (22 s für die grösste Aufnahme): ' + neu.length + ' Abrufe, gespeichert ' + (speicher.get(zaeh) ?? 'nichts') + ' statt 176212 Bytes, ' + (zaehler.abgebrochen - abgebrochen) + '-mal abgebrochen, ' + marken().length + ' Marken');
  // 8c. Kommt nach einigen Stücken nichts mehr, bricht er FRIST nach dem letzten ab und macht weiter
  const halbe = alle[12];
  allesDa();
  speicher.delete(halbe);
  speicher.delete(alle[13]);
  halb.add(halbe);
  starte();
  abgebrochen = zaehler.abgebrochen;
  const vorHalb = jetzt;
  await bitte();
  const halbDauer = jetzt - vorHalb;
  halb.clear();
  if (zaehler.abgebrochen === abgebrochen || speicher.has(halbe) || marken().length) melde('Inhalt bleibt nach zehn Stücken stecken: ' + (zaehler.abgebrochen - abgebrochen) + '-mal abgebrochen, ' + (speicher.has(halbe) ? 'gespeichert' : 'nicht gespeichert') + ', ' + marken().length + ' Marken');
  if (halbDauer > 10000 + FRIST + 5000) melde('Inhalt bleibt nach zehn Stücken stecken: der Schub lief ' + halbDauer / 1000 + ' s');
  for (let i = 0; i < 5 && !marken().length; i++) await bitte();
  if (!speicher.has(halbe) || !speicher.has(alle[13]) || marken().length !== 1) melde('steckt der Inhalt nicht mehr: ' + (speicher.has(halbe) ? 'da' : 'nicht da') + ', die nächste ' + (speicher.has(alle[13]) ? 'da' : 'nicht da') + ', ' + marken().length + ' Marken');
  // 8d. Klemmt das Speichern selbst (der Inhalt ist ganz da), gibt er FRIST danach auf und macht weiter
  const klemmend = alle[14];
  allesDa();
  speicher.delete(klemmend);
  speicher.delete(alle[15]);
  speichernKlemmt.add(klemmend);
  starte();
  await bitte();
  speichernKlemmt.clear();
  if (speicher.has(klemmend) || !speicher.has(alle[15]) || marken().length) melde('Speichern klemmt: die nächste Aufnahme ' + (speicher.has(alle[15]) ? 'da' : 'nicht da') + ', ' + marken().length + ' Marken (soll: sie da, keine Marke)');
  for (let i = 0; i < 5 && !marken().length; i++) await bitte();
  if (!speicher.has(klemmend) || marken().length !== 1) melde('klemmt das Speichern nicht mehr: ' + (speicher.has(klemmend) ? 'da' : 'nicht da') + ', ' + marken().length + ' Marken');
  const haengtHoechstens = laengster;
  // 9. Die Verbindung reisst mitten im Inhalt ab (das Lesen scheitert, ohne Abbruch): ein Fehlschlag wie ohne Netz.
  // Die Aufnahme kommt ans Ende der Reihe, und keine Marke, bis sie da ist.
  const weg = alle[9];
  allesDa();
  speicher.delete(weg);
  bricht.add(weg);
  starte();
  await bitte();
  if (speicher.has(weg) || marken().length) melde('abgerissener Inhalt: ' + (speicher.has(weg) ? 'gespeichert' : 'nicht gespeichert') + ', ' + marken().length + ' Marken (soll: keine, solange sie fehlt)');
  bricht.clear();
  for (let i = 0; i < 5 && !marken().length; i++) await bitte();
  if (!speicher.has(weg) || marken().length !== 1) melde('reisst der Inhalt nicht mehr ab: ' + (speicher.has(weg) ? 'da' : 'nicht da') + ', ' + marken().length + ' Marken');
  // 9b. Der Speicher ist voll (put scheitert, nachdem der Inhalt ganz da ist): Er hört nach dieser einen Aufnahme
  // auf und holt bis zum nächsten Nachsehen nichts mehr, statt bei jeder Bitte fünf zu holen und wegzuwerfen. Ein
  // frisch gestarteter Service Worker (Chrome) versucht es einmal. Ist wieder Platz, kommt nach NACHSEHEN alles.
  const ohnePlatz = alle.slice(20, 30);
  allesDa();
  for (const u of ohnePlatz) speicher.delete(u);
  voll = true;
  starte();
  neu = (await bitte()).filter(ton);
  const vollDanach = [...await bitte(), ...await bitte()].filter(ton);
  starte();
  const vollNeustart = (await bitte()).filter(ton);
  voll = false;
  if (neu.length !== 1 || vollDanach.length || vollNeustart.length !== 1 || marken().length) melde('Speicher voll: ' + neu.length + ' Abrufe, danach ' + vollDanach.length + ', nach einem Neustart ' + vollNeustart.length + ' (soll: einer, dann keiner bis NACHSEHEN, nach einem Neustart einer), ' + marken().length + ' Marken');
  jetzt += NACHSEHEN;
  for (let i = 0; i < 5 && !marken().length; i++) await bitte();
  if (ohnePlatz.some(u => !speicher.has(u)) || marken().length !== 1) melde('wieder Platz im Speicher: nach NACHSEHEN fehlen ' + ohnePlatz.filter(u => !speicher.has(u)).length + ' Aufnahmen, ' + marken().length + ' Marken');
  // 10. Fehlschläge zwischen gelungenen Abrufen (wackliges WLAN) beenden den Schub nicht: Erst fünf in Folge
  // heissen «kein Netz»
  speicher.clear();
  starte();
  dauer = 50;
  for (let i = 0; i < 10; i += 2) wackelt.add(alle[i]);
  neu = (await bitte()).filter(ton);
  wackelt.clear();
  if (neu.length < 50) melde('fünf Fehlschläge, nicht in Folge, beenden den Schub schon nach ' + neu.length + ' Abrufen');
  // 11. Gleich viele Aufnahmen, aber eine andere (ein Text wurde geändert; sein Dateiname ist ein Prüfwert über
  // ihn): Beim neuen Service Worker passt die Marke nicht mehr, und er holt genau die neue. Einmal bei einem Satz
  // von Capy, einmal bei einem der Uhr.
  for (const [quelle, ersatz] of [['alleAufnahmen()[1]', 'feedbeef'], ['uhrAufnahmen().at(-1)', 'feedface']]) {
    allesDa();
    starte();
    const getauscht = w.lies(quelle + '.datei');
    await bitte();
    starte(liste => liste.map(x => (x.datei === getauscht ? { ...x, datei: ersatz } : x)));
    const getauschtesAudio = w.lies('AUDIO');
    const neuerName = 'audio/' + ersatz + '.mp3';
    if (getauschtesAudio.length !== AUDIO.length || getauschtesAudio.includes('audio/' + getauscht + '.mp3') || !getauschtesAudio.includes(neuerName)) melde('Prüfung: die getauschte Aufnahme (' + quelle + ') ist nicht in AUDIO angekommen');
    neu = (await bitte()).filter(ton);
    if (neu.join() !== ort(neuerName) || marken().length !== 1 || speicher.get(MARKE) !== w.lies('pruefwert')) melde('eine Aufnahme gegen eine andere getauscht (' + quelle + ', gleich viele): ' + neu.length + ' Aufnahmen geholt statt der neuen, ' + marken().length + ' Marken');
  }
  starte();
  // 12. Ein 404 beendet den Schub nicht und kostet keine Pause, auch mehrere hintereinander nicht (die nächste
  // Aufnahme kann es geben). Jede andere Antwort ohne Aufnahme (503 bei einer Störung, 429, wenn der Server bremst,
  // 502 …) zählt als Fehlschlag wie ohne Netz: Pausen von 1, 2, 4 und 8 s, nach fünf in Folge Schluss, statt nach
  // allen zu fragen, die fehlen. Diese Aufnahmen fehlen dann bis NACHSEHEN, der Rest kommt mit den nächsten Bitten.
  speicher.clear();
  starte();
  dauer = 50;
  for (let i = 0; i < 6; i++) kaputt.add(alle[i]);
  neu = (await bitte()).filter(ton);
  kaputt.clear();
  if (neu.slice(0, 6).join() !== alle.slice(0, 6).join() || neu.length < (SCHUB - 2000) / dauer) melde('sechs 404 hintereinander bremsen den Schub: ' + neu.length + ' Abrufe');
  const gestoert = alle.slice(0, 6);
  for (const status of [503, 429, 502]) {
    stoerung = status;
    const vorStoerung = jetzt;
    neu = (await bitte()).filter(ton);
    stoerung = 0;
    if (neu.length !== 5 || jetzt - vorStoerung < 15000) melde('bei einer Störung (' + status + ') ' + neu.length + ' Abrufe in ' + (jetzt - vorStoerung) / 1000 + ' s statt fünf mit Pausen (1, 2, 4, 8 s)');
    gestoert.push(...neu);
  }
  gestoert.sort();
  for (let i = 0; i < 1000 && w.lies('reihe.length'); i++) await bitte();
  const luecken = fehlen().sort();
  if (luecken.join() !== gestoert.join() || marken().length) melde('nach der Störung fehlen ' + luecken.length + ' Aufnahmen statt der ' + gestoert.length + ' gestörten, ' + marken().length + ' Marken');
  neu = await bitte();
  if (neu.length) melde('nach der Störung vor NACHSEHEN schon wieder ' + neu.length + ' Abrufe');
  jetzt += NACHSEHEN;
  neu = (await bitte()).filter(ton).sort();
  if (neu.join() !== gestoert.join() || marken().length !== 1) melde('nach der Störung und NACHSEHEN: ' + neu.length + ' Aufnahmen geholt statt der ' + gestoert.length + ' gestörten, ' + marken().length + ' Marken');
  // Eine einzelne Aufnahme antwortet immer so (etwa ein Filter, der sie sperrt): Sie hält die anderen nicht auf, auch
  // nicht, wenn jede Bitte einen frisch gestarteten Service Worker trifft (Chrome beendet ihn eine halbe Minute nach
  // dem letzten Ereignis, dann beginnt jede Bitte vorn). Lebt er weiter (Safari), wird die Reihe leer, ohne Marke,
  // und er versucht sie erst beim Nachsehen wieder.
  const gesperrte = alle[10];
  gesperrt.set(gesperrte, 403);
  speicher.clear();
  let gesperrtBitten = 0;
  for (; gesperrtBitten < 100 && alle.some(u => u !== gesperrte && !speicher.has(u)); gesperrtBitten++) {
    starte();
    await bitte();
  }
  const aufgehalten = alle.filter(u => u !== gesperrte && !speicher.has(u)).length;
  if (aufgehalten) melde('eine gesperrte Aufnahme (403) hält bei frisch gestarteten Service Workern ' + aufgehalten + ' andere auf, nach ' + gesperrtBitten + ' Bitten');
  starte();
  const reiheOffen = () => w.lies('reihe === null || reihe.length > 0');
  for (let i = 0; i < 5 && reiheOffen(); i++) await bitte();
  if (reiheOffen() || marken().length) melde('eine gesperrte Aufnahme: ' + (reiheOffen() ? 'die Reihe wird nicht leer' : 'eine Marke trotz Lücke'));
  gesperrt.clear();
  // Trifft die Störung die letzten fünf Aufnahmen der Reihe, ist die Reihe danach leer: Auch dann still bis NACHSEHEN
  const letzteFuenf = alle.slice(-5);
  allesDa();
  for (const u of letzteFuenf) speicher.delete(u);
  starte();
  stoerung = 503;
  neu = (await bitte()).filter(ton);
  const danach = [...await bitte(), ...await bitte()];
  stoerung = 0;
  if (neu.join() !== letzteFuenf.join() || danach.length) melde('Störung bei den letzten fünf Aufnahmen: ' + neu.length + ' Abrufe, danach ' + danach.length + ' (soll: still bis NACHSEHEN)');
  jetzt += NACHSEHEN;
  neu = (await bitte()).filter(ton);
  if (neu.join() !== letzteFuenf.join() || marken().length !== 1) melde('nach einer Störung bei den letzten fünf Aufnahmen und NACHSEHEN: ' + neu.length + ' Aufnahmen, ' + marken().length + ' Marken');
  // 13. Was das Vorladen gespeichert hat (eben die letzte), liefert der fetch-Handler ohne Netz aus dem Speicher
  const letzte = letzteFuenf.at(-1);
  netzWeg = true;
  let geliefert = null;
  for (const fn of w.auf.fetch || []) fn({ request: { url: letzte, method: 'GET' }, respondWith: p => { geliefert = p; }, waitUntil: p => { Promise.resolve(p).catch(() => {}); } });
  geliefert = await Promise.resolve(geliefert).catch(() => null);
  netzWeg = false;
  if (!geliefert || !geliefert.ok) melde('eine vorgeladene Aufnahme kommt ohne Netz nicht aus dem Speicher');
  // Und mit Netz, auch wenn der Server lahmt: gleich aus dem Speicher, ohne ihn zu fragen (die App wartet auf eine
  // Ansage höchstens 5 s)
  dauer = 6000;
  const abrufeVorher = abrufe.length;
  let sofort = null;
  for (const fn of w.auf.fetch || []) fn({ request: { url: letzte, method: 'GET' }, respondWith: p => { Promise.resolve(p).then(x => { sofort = x; }, () => {}); }, waitUntil: p => { Promise.resolve(p).catch(() => {}); } });
  for (let i = 0; i < 10 && !sofort; i++) await ruhig();
  termine = [];
  dauer = 50;
  if (!sofort || !sofort.ok || abrufe.length !== abrufeVorher) melde('eine vorgeladene Aufnahme kommt mit Netz nicht gleich aus dem Speicher (' + (abrufe.length - abrufeVorher) + ' Abrufe beim Server)');
  if (fremdeSpeicher.size) melde('öffnet ' + [...fremdeSpeicher].join(', ') + ' statt nur CACHE, den der fetch-Handler liest');
  // 14. Die Uhr des Geräts wird zurückgestellt, während die App offen ist. Mitten in einem Schub: Er endet, statt zu
  // laufen, bis alles da ist. Nachdem alles da war: Er sieht gleich nach, statt zu warten, bis die Uhr wieder so
  // weit ist, und danach wieder alle NACHSEHEN.
  speicher.clear();
  starte();
  dauer = 1000;
  const vorUhr = jetzt;
  planen(5000, () => { uhrVersatz -= 3600000; });
  await bitte();
  if (jetzt - vorUhr > 5000 + 2 * dauer) melde('Uhr mitten im Schub zurückgestellt: der Schub lief ' + (jetzt - vorUhr) / 1000 + ' s');
  allesDa();
  starte();
  await bitte();
  uhrVersatz -= 86400000;
  vorher = stand();
  neu = await bitte();
  if (neu.length || seit(vorher, 'match') !== 1) melde('Uhr einen Tag zurückgestellt, nachdem alles da war: ' + seit(vorher, 'match') + '-mal nachgeschlagen statt gleich nach der Marke zu sehen');
  vorher = stand();
  neu = await bitte();
  if (neu.length || seit(vorher, 'open')) melde('Uhr zurückgestellt: danach nicht wieder still (' + neu.length + ' Abrufe, ' + seit(vorher, 'open') + '-mal den Speicher geöffnet)');
  jetzt += NACHSEHEN;
  vorher = stand();
  neu = await bitte();
  if (neu.length || seit(vorher, 'match') !== 1) melde('Uhr zurückgestellt: nach NACHSEHEN ' + seit(vorher, 'match') + '-mal nachgeschlagen statt einmal (die Marke)');
  // Nie den ganzen Speicher gelesen
  if (zaehler.keys) melde('liest ' + zaehler.keys + '-mal den ganzen Speicher (keys()); so lange wartet in Safari jede gespeicherte Aufnahme der App');
  // 15. index.html bittet mit 'schub', nie mit 'vorladen' (das läse bei einem älteren Service Worker den ganzen
  // Speicher): nach dem Start, wenn ein neuer Service Worker übernimmt, wenn das Netz zurück ist, wenn die App
  // wieder vorn ist, und jede Dreiviertelminute, solange sie vorn ist
  const html = readFileSync(join(DIR, 'index.html'), 'utf8');
  const von = html.indexOf("if ('serviceWorker' in navigator)");
  // Der Teil endet bei seiner schliessenden Klammer: der ersten, bis zu der er sich übersetzen lässt
  let bis = -1;
  for (let i = html.indexOf('}', von), ende = html.indexOf('</script>', von); von >= 0 && i >= 0 && i < ende; i = html.indexOf('}', i + 1)) {
    try { new vm.Script(html.slice(von, i + 1)); bis = i + 1; break; } catch (e) { /* noch nicht zu Ende */ }
  }
  if (von < 0 || bis < 0) melde('index.html: der Teil, der den Service Worker anmeldet, fehlt');
  else {
    const gesendet = [];
    const angemeldet = [];
    const hoerer = {};
    const takte = [];
    let versteckt = false;
    const arbeiter = name => ({ postMessage: data => gesendet.push(name + ':' + data) });
    let aktiv = arbeiter('alt');
    const reg = { get active() { return aktiv; } };
    // Hörer von window (w.), document (d.) und navigator.serviceWorker (sw.) getrennt, wie im Browser: load und
    // online kommen nur bei window an, visibilitychange bei document und dann bei window (es steigt auf)
    const merke = vorne => (typ, fn) => { (hoerer[vorne + typ] = hoerer[vorne + typ] || []).push(fn); };
    const feuern = async (...typen) => { for (const typ of typen) for (const fn of hoerer[typ] || []) fn({}); await ruhig(); await ruhig(); };
    const gehoert = () => { const g = gesendet.join(', ') || 'keine Bitte'; gesendet.length = 0; return g; };
    // Die Seite läuft streng ('use strict' steht am Anfang ihres Skripts); Fehler nennen die Zeile in index.html
    vm.runInContext("'use strict'; " + html.slice(von, bis), vm.createContext({
      navigator: { serviceWorker: { register: async (url, optionen) => { angemeldet.push({ url, optionen }); return reg; }, ready: Promise.resolve(reg), get controller() { return aktiv; }, addEventListener: merke('sw.') } },
      window: { addEventListener: merke('w.') },
      document: { get hidden() { return versteckt; }, addEventListener: merke('d.') },
      setInterval: (fn, ms) => { takte.push({ fn, ms }); return takte.length; },
    }), { filename: 'index.html', lineOffset: html.slice(0, von).split('\n').length - 1 });
    await feuern('d.DOMContentLoaded');
    await feuern('w.load');
    // Angemeldet wird /capy/sw.js, für /capy/ (ein Bereich darüber ginge auf GitHub Pages nicht)
    const anm = angemeldet[0];
    const bereich = anm && anm.optionen && anm.optionen.scope ? new URL(anm.optionen.scope, SCOPE).href : SCOPE;
    if (angemeldet.length !== 1 || new URL(anm.url, SCOPE).href !== SCOPE + 'sw.js' || !bereich.startsWith(SCOPE)) melde('index.html meldet den Service Worker nicht als ' + SCOPE + 'sw.js an: ' + (angemeldet.map(x => x.url + (x.optionen ? ' ' + JSON.stringify(x.optionen) : '')).join(', ') || 'gar nicht'));
    let g = gehoert();
    if (g !== 'alt:schub') melde('index.html nach dem Start: ' + g + ' statt einer Bitte «schub»');
    aktiv = arbeiter('neu');
    await feuern('sw.controllerchange');
    g = gehoert();
    if (g !== 'neu:schub') melde('index.html, wenn ein neuer Service Worker übernimmt: ' + g + ' statt «schub» an ihn');
    await feuern('w.online');
    g = gehoert();
    if (g !== 'neu:schub') melde('index.html, wenn das Netz zurück ist: ' + g + ' statt «schub»');
    versteckt = true;
    await feuern('d.visibilitychange', 'w.visibilitychange');
    for (const t of takte) t.fn();
    await ruhig();
    g = gehoert();
    if (g !== 'keine Bitte') melde('index.html bittet, während die App versteckt ist: ' + g);
    versteckt = false;
    await feuern('d.visibilitychange', 'w.visibilitychange');
    g = gehoert();
    if (g !== 'neu:schub') melde('index.html, wenn die App wieder vorn ist: ' + g + ' statt «schub»');
    const takt = takte.filter(t => t.ms <= 45000);
    for (const t of takt) t.fn();
    await ruhig();
    g = gehoert();
    if (!takt.length || g.split(', ').some(x => x !== 'neu:schub')) melde('index.html bittet nicht jede Dreiviertelminute um «schub» (Takte: ' + (takte.map(t => t.ms + ' ms').join(', ') || 'keiner') + '; ' + g + ')');
  }
  return alle.length + ' Aufnahmen in ' + schuebe + ' Schüben, ' + erster.length + ' im ersten bei 1 s je Abruf; ein hängender Abruf kostet höchstens ' + haengtHoechstens / 1000 + ' s';
}
const swStand = await swPruefen().catch(err => { fehler.push('Service Worker: bricht ab: ' + ((err && err.stack) || err)); return null; });

const a = R.russischAufnahmen();
console.log(`${R.BUCHSTABEN.length} Buchstaben, ${R.WOERTER.filter(w => !w.merk).length} Wörter (+${R.WOERTER.filter(w => w.merk).length} Merkwörter), ` +
  `${R.SAETZE.length} Sätze, ${R.ZAUBERWOERTER.length} Zauberwörter, ${a.length} Aufnahmen.`);
console.log(`Uhr: ${U.UHR_STATIONEN.length} Stationen, ${worte.size} Zeiten in Worten, ${U.UHR_SZENEN.length} Geschichten, ${U.uhrAufnahmen().length} Aufnahmen.`);
console.log('Bilderrätsel: ' + raetselStand + '.');
if (swStand) console.log('Service Worker: ' + swStand + '.');
if (fehler.length) {
  console.error(fehler.length + ' Fehler:\n  ' + fehler.join('\n  '));
  process.exit(1);
}
console.log('Alles in Ordnung.');
