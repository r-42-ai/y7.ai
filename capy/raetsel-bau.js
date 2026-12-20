'use strict';

/* =====================================================================
   BILDERRÄTSEL: bauen und prüfen
   Jedes Bild steht für eine ganze Zahl, gleiche Bilder für dieselbe Zahl.
   Ein paar Zeilen verraten die Zahlen, die letzte Zeile fragt:
     🍎 + 🍎 + 🍎 = 21 · 🍎 + 🍌 = 9 · 🍌 + 🍎 = ?

   Hier steht nur die Rechnerei, ohne Bildschirm. Sie läuft im Browser (vor
   raetsel.js) und in Node (pruefe.mjs prüft damit Tausende Rätsel). Welche
   Bilder gezeigt werden, entscheidet raetsel.js; hier heissen sie 0, 1, 2 …

   Ein Term ist { b: Bild, n: Anzahl }. n > 1 ist eine Gruppe, z.B. drei
   Bananen als Bündel: sie zählt n-mal. Ein Ausdruck ist { terme, ops } mit
   den Zeichen zwischen den Termen ('+', '−', '×'). Gerechnet wird Punkt vor
   Strich. Eine Zeile ist { a: Ausdruck, r: Ergebnis }.

   Jedes Rätsel hat genau eine Lösung in ganzen Zahlen (auch mit 0 geprüft),
   und ein Kind kommt Zeile für Zeile drauf: Es gibt immer eine Zeile, in der
   nur ein Bild noch unbekannt ist, und die verrät genau eine Zahl.
   ===================================================================== */

/* =====================================================================
   STUFEN. Felder:
     titel   steht klein unter «Stufe 3»
     k       wie viele verschiedene Bilder [mindestens, höchstens]
     wert    so viel darf ein Bild sein [kleinste, grösste Zahl]
     max     grösste Zahl, die irgendwo vorkommt (Ergebnis oder Zwischenschritt)
     erste   so oft steht das erste Bild in der ersten Zeile [min, max]
     neu     wie jede weitere Zeile ein neues Bild bringt:
               plus  X + Y          plus2  X + X + Y, Y + Y + X …
               minus X − Y / Y − X  mal    X × Y
             (X das neue Bild, Y eines, das man schon kennt)
     frage   bild    nach dem letzten Bild allein
             anzahl  nach dem Bild in anderer Anzahl (nur ein Bild)
             mix     zwei, drei Bilder mit den Zeichen aus fops
             punkt   «X + Y × Z»: Mal kommt zuerst
     fops    Zeichen in der Frage (Standard: nur +)
     gruppen manche Bilder kommen als Gruppe (drei Bananen auf einmal)
     muss    dieses Zeichen kommt in jedem Rätsel der Stufe vor
     gemischt die Zeilen stehen durcheinander: wo fängt man an?
   ===================================================================== */
const RAETSEL_STUFEN = [
  { titel: 'Zwei gleiche',     k: [1, 1], wert: [2, 10], max: 20,  erste: [2, 2], neu: [],                       frage: 'bild' },
  { titel: 'Drei gleiche',     k: [1, 1], wert: [1, 9],  max: 20,  erste: [2, 3], neu: [],                       frage: 'anzahl' },
  { titel: 'Zwei Bilder',      k: [2, 2], wert: [1, 10], max: 20,  erste: [2, 3], neu: ['plus'],                 frage: 'bild' },
  { titel: 'Bilder mischen',   k: [2, 2], wert: [1, 10], max: 20,  erste: [2, 3], neu: ['plus', 'plus2'],        frage: 'mix' },
  { titel: 'Drei Bilder',      k: [3, 3], wert: [1, 9],  max: 20,  erste: [2, 3], neu: ['plus', 'plus2'],        frage: 'mix' },
  { titel: 'Bis 50',           k: [2, 3], wert: [3, 25], max: 50,  erste: [2, 3], neu: ['plus', 'plus2'],        frage: 'mix' },
  { titel: 'Minus',            k: [2, 2], wert: [1, 15], max: 20,  erste: [2, 2], neu: ['minus'],                frage: 'mix', fops: ['+', '−'], muss: '−' },
  { titel: 'Minus bis 50',     k: [3, 3], wert: [2, 25], max: 50,  erste: [2, 3], neu: ['plus', 'minus'],        frage: 'mix', fops: ['+', '−'], muss: '−' },
  { titel: 'Mal',              k: [2, 2], wert: [2, 10], max: 50,  erste: [2, 3], neu: ['mal'],                  frage: 'mix', muss: '×' },
  { titel: 'Mal bis 100',      k: [3, 3], wert: [2, 10], max: 100, erste: [2, 3], neu: ['mal', 'plus'],          frage: 'mix', fops: ['+', '×'], muss: '×', gemischt: true },
  { titel: 'Gruppen',          k: [2, 3], wert: [1, 10], max: 50,  erste: [2, 3], neu: ['plus', 'plus', 'minus'], frage: 'mix', gruppen: true, gemischt: true },
  { titel: 'Punkt vor Strich', k: [3, 3], wert: [1, 10], max: 100, erste: [2, 3], neu: ['mal', 'plus', 'minus'], frage: 'punkt', gruppen: true, gemischt: true },
];

/* ---------- Rechnen ---------- */
const RZ_ZEICHEN = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b };

// Wert eines Ausdrucks mit Punkt vor Strich. Dazu die kleinste und grösste Zahl, die
// unterwegs vorkommt (Gruppen, Produkte, Zwischensummen): kein Schritt darf unter 0
// fallen oder über die grösste Zahl der Stufe steigen.
function rzRechnen(a, werte) {
  const v = a.terme.map(t => t.n * werte[t.b]);
  const zahlen = [v[0]], striche = [];
  for (let i = 0; i < a.ops.length; i++) {
    if (a.ops[i] === '×') zahlen[zahlen.length - 1] *= v[i + 1];
    else { striche.push(a.ops[i]); zahlen.push(v[i + 1]); }
  }
  const unterwegs = v.concat(zahlen);
  let wert = zahlen[0];
  for (let i = 0; i < striche.length; i++) {
    wert = RZ_ZEICHEN[striche[i]](wert, zahlen[i + 1]);
    unterwegs.push(wert);
  }
  return { wert, min: Math.min(...unterwegs), max: Math.max(...unterwegs) };
}
// So rechnet, wer Punkt vor Strich vergisst: einfach von links nach rechts
function rzVonLinks(a, werte) {
  const v = a.terme.map(t => t.n * werte[t.b]);
  return a.ops.reduce((w, op, i) => RZ_ZEICHEN[op](w, v[i + 1]), v[0]);
}
// So rechnet, wer eine Gruppe für ein einzelnes Bild hält
const rzEinzeln = a => ({ terme: a.terme.map(t => ({ b: t.b, n: 1 })), ops: a.ops });
const rzHatGruppe = a => a.terme.some(t => t.n > 1);
const rzBilderIn = a => [...new Set(a.terme.map(t => t.b))];
// Kurzform zum Vergleichen: «0+0+1», Gruppen als «3*0»
const rzSchluessel = a => a.terme.map((t, i) => (i ? a.ops[i - 1] : '') + (t.n > 1 ? t.n + '*' : '') + t.b).join('');
// Dasselbe, nur anders hingeschrieben? Bei reinem Plus zählt die Reihenfolge nicht (A + B wie B + A)
const nurPlus = a => a.ops.every(o => o === '+');
const sortiert = a => a.terme.map(t => t.n + '*' + t.b).sort().join('+');
const rzGleich = (a, b) => rzSchluessel(a) === rzSchluessel(b) || (nurPlus(a) && nurPlus(b) && sortiert(a) === sortiert(b));
// Hebt sich etwas auf? Ein Bild, das dazu- und wieder weggezählt wird (A + B − A)
function rzHebtAuf(a) {
  const dazu = new Set([a.terme[0].b]), weg = new Set();
  a.ops.forEach((op, i) => (op === '−' ? weg : dazu).add(a.terme[i + 1].b));
  return [...weg].some(b => dazu.has(b));
}
// So viele Ziffern braucht die grösste Antwort einer Stufe
const rzStellen = stufe => String(RAETSEL_STUFEN[stufe].max).length;

/* ---------- Prüfen ---------- */
// Alle Lösungen in ganzen Zahlen von 0 bis grenze (höchstens so viele, wie gefragt).
// Probiert Bild für Bild jede Zahl; eine Zeile wird geprüft, sobald alle ihre Bilder
// eine Zahl haben. Hängt nicht davon ab, wie das Rätsel gebaut wurde.
function rzLoesungen(r, grenze = 200, hoechstens = 2) {
  const werte = new Array(r.k).fill(0), gefunden = [];
  const fertigBei = r.zeilen.map(z => Math.max(...z.a.terme.map(t => t.b)));
  (function setze(b) {
    if (b === r.k) { gefunden.push(werte.slice()); return; }
    for (let x = 0; x <= grenze && gefunden.length < hoechstens; x++) {
      werte[b] = x;
      if (r.zeilen.every((z, i) => fertigBei[i] !== b || rzRechnen(z.a, werte).wert === z.r)) setze(b + 1);
    }
  })(0);
  return gefunden;
}

// So löst es ein Kind: immer die erste Zeile (von oben), in der nur ein Bild noch
// unbekannt ist. Diese Zeile muss genau eine Zahl zulassen. Liefert die Schritte
// { zeile, b, wert } oder null, wenn man irgendwo raten müsste.
function rzSchritte(r, grenze = 200) {
  const werte = new Array(r.k).fill(null), schritte = [];
  while (schritte.length < r.k) {
    const i = r.zeilen.findIndex(z => rzBilderIn(z.a).filter(b => werte[b] === null).length === 1);
    if (i < 0) return null;
    const z = r.zeilen[i], b = rzBilderIn(z.a).find(x => werte[x] === null), passt = [];
    for (let x = 0; x <= grenze && passt.length < 2; x++) {
      werte[b] = x;
      if (rzRechnen(z.a, werte).wert === z.r) passt.push(x);
    }
    if (passt.length !== 1) return null;
    werte[b] = passt[0];
    schritte.push({ zeile: i, b, wert: passt[0] });
  }
  return schritte;
}

/* ---------- Bauen ---------- */
// zufall: eine Funktion wie Math.random (für die Prüfung mit festem Startwert)
function rzWuerfel(zufall) {
  const int = (a, b) => a + Math.floor(zufall() * (b - a + 1));
  const pick = arr => arr[Math.floor(zufall() * arr.length)];
  const shuffle = arr => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(zufall() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  return { int, pick, shuffle, ja: p => zufall() < p };
}

// Passt ein Ausdruck in die Stufe? Kein Schritt unter 0 oder über max, Ergebnis ab 1
function rzPasst(a, werte, L) {
  const e = rzRechnen(a, werte);
  return e.min >= 0 && e.max <= L.max && e.wert >= 1 ? e.wert : null;
}

const einzeln = b => ({ b, n: 1 });

// Die erste Zeile: nur das erste Bild, mehrmals (oder als Gruppe)
function rzErsteZeile(L, w) {
  if (L.gruppen && w.ja(0.6)) {
    const g = w.int(2, 3), gruppe = { b: 0, n: g };
    return w.pick([
      { terme: [gruppe, gruppe], ops: ['+'] },
      { terme: [gruppe, einzeln(0)], ops: ['+'] },
      { terme: [einzeln(0), gruppe], ops: ['+'] },
    ]);
  }
  const n = w.int(L.erste[0], L.erste[1]);
  return { terme: Array.from({ length: n }, () => einzeln(0)), ops: new Array(n - 1).fill('+') };
}

// Eine Zeile, die das neue Bild x bringt, zusammen mit dem bekannten Bild y
function rzNeueZeile(L, w, x, y, werte) {
  const art = w.pick(L.neu);
  const gruppe = b => (L.gruppen && art !== 'mal' && w.ja(0.35) ? { b, n: w.int(2, 3) } : einzeln(b));
  const X = gruppe(x), Y = gruppe(y);
  if (art === 'plus') return w.ja(0.5) ? { terme: [Y, X], ops: ['+'] } : { terme: [X, Y], ops: ['+'] };
  if (art === 'plus2') {
    const terme = w.pick([[X, X, Y], [Y, X, X], [X, Y, X], [Y, Y, X], [X, Y, Y]]);
    return { terme: terme.map(t => ({ ...t })), ops: ['+', '+'] };
  }
  if (art === 'minus') {
    const vx = X.n * werte[x], vy = Y.n * werte[y];
    if (vx === vy) return null;
    return vx > vy ? { terme: [X, Y], ops: ['−'] } : { terme: [Y, X], ops: ['−'] };
  }
  if (art === 'mal') return w.ja(0.5) ? { terme: [Y, X], ops: ['×'] } : { terme: [X, Y], ops: ['×'] };
  return null;
}

// Die Frage-Zeile
function rzFrage(L, w, k, erste) {
  const letztes = k - 1;
  if (L.frage === 'bild') return { terme: [einzeln(letztes)], ops: [] };
  if (L.frage === 'anzahl') {
    const n = w.pick([1, 2, 3].filter(m => m !== erste.terme.length));
    return { terme: Array.from({ length: n }, () => einzeln(0)), ops: new Array(n - 1).fill('+') };
  }
  if (L.frage === 'punkt') {
    // «P + Q × R»: Wer von links rechnet, kommt auf etwas anderes (R ist nie 1, siehe rzBaue)
    const bilder = w.shuffle([letztes, w.int(0, k - 1), w.int(0, k - 1)]);
    return { terme: bilder.map(einzeln), ops: [w.pick(['+', '−']), '×'] };
  }
  // mix: zwei oder drei Bilder, das letzte ist immer dabei (sonst bräuchte es nicht alle Zeilen)
  const bilder = [letztes];
  const anzahl = w.int(2, 3);
  while (bilder.length < anzahl) bilder.push(w.int(0, k - 1));
  w.shuffle(bilder);
  const fops = L.fops || ['+'];
  return { terme: bilder.map(einzeln), ops: bilder.slice(1).map(() => w.pick(fops)) };
}

// Ein ganzes Rätsel für eine Stufe. Würfelt so lange, bis alles passt: die Zahlen in
// der Stufe, genau eine Lösung, Zeile für Zeile lösbar. Liefert
// { stufe, k, werte, zeilen, frage, antwort, schritte, arten }.
function rzBaue(stufe, zufall = Math.random) {
  const L = RAETSEL_STUFEN[stufe], w = rzWuerfel(zufall);
  for (let versuch = 0; versuch < 5000; versuch++) {
    const k = w.int(L.k[0], L.k[1]);
    // Verschiedene Bilder haben verschiedene Zahlen, sonst wäre es langweilig
    const werte = [];
    while (werte.length < k) {
      const v = w.int(L.wert[0], L.wert[1]);
      if (!werte.includes(v)) werte.push(v);
    }
    const zeilen = [];
    const erste = rzErsteZeile(L, w);
    let r1 = rzPasst(erste, werte, L);
    if (r1 === null) continue;
    zeilen.push({ a: erste, r: r1 });
    let gut = true;
    for (let x = 1; x < k && gut; x++) {
      // Meist mit dem Bild davor (eine Kette), sonst mit irgendeinem bekannten
      const y = w.ja(0.7) ? x - 1 : w.int(0, x - 1);
      const a = rzNeueZeile(L, w, x, y, werte);
      const r = a && rzPasst(a, werte, L);
      if (!r) gut = false;
      else zeilen.push({ a, r });
    }
    if (!gut) continue;
    const frage = rzFrage(L, w, k, erste);
    const antwort = rzPasst(frage, werte, L);
    if (antwort === null) continue;
    // Die Frage darf keine Zeile abschreiben, und nichts darf sich aufheben
    if (zeilen.some(z => rzGleich(z.a, frage)) || rzHebtAuf(frage)) continue;
    if (L.frage === 'punkt') {
      const R = werte[frage.terme[2].b];
      if (R < 2 || rzVonLinks(frage, werte) === antwort) continue;
    }
    const alle = zeilen.map(z => z.a).concat([frage]);
    if (L.muss && !alle.some(a => a.ops.includes(L.muss))) continue;
    if (L.gruppen && !zeilen.some(z => rzHatGruppe(z.a))) continue;
    if (L.gemischt) w.shuffle(zeilen);
    const raetsel = { stufe, k, werte, zeilen, frage, antwort };
    const schritte = rzSchritte(raetsel);
    if (!schritte || rzLoesungen(raetsel).length !== 1) continue;
    const arten = [...new Set(alle.flatMap(a => a.ops))];
    if (L.gruppen) arten.push('gruppe');
    if (L.frage === 'punkt') arten.push('punkt');
    return Object.assign(raetsel, { schritte, arten });
  }
  // Kommt nie vor (pruefe.mjs baut Tausende): dann eben das einfachste Rätsel
  const v = w.int(1, 10);
  const raetsel = { stufe, k: 1, werte: [v], zeilen: [{ a: { terme: [einzeln(0), einzeln(0)], ops: ['+'] }, r: 2 * v }],
    frage: { terme: [einzeln(0)], ops: [] }, antwort: v, arten: ['+'] };
  raetsel.schritte = rzSchritte(raetsel);
  return raetsel;
}

if (typeof module !== 'undefined') {
  module.exports = { RAETSEL_STUFEN, rzRechnen, rzVonLinks, rzEinzeln, rzHatGruppe, rzBilderIn, rzSchluessel, rzGleich, rzHebtAuf, rzStellen,
    rzLoesungen, rzSchritte, rzBaue, rzWuerfel };
}
