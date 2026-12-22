'use strict';

/* =====================================================================
   BILDERRÄTSEL FÜR NEA: bauen und prüfen
   Dasselbe Spiel wie Yunas Bilderrätsel bei Capy (capy/raetsel-bau.js),
   nur viel schwerer. Jedes Bild steht für eine ganze Zahl, gleiche
   Bilder für dieselbe Zahl. Ein paar Zeilen verraten die Zahlen, die
   letzte Zeile fragt:
     🍄 × 🍄 = 144 · 🌰 + 🍄 − 🍓 = … · 🍓 + 🌰 = … · 🍄 + 🌰 × 🍓 = ?

   Hier steht nur die Rechnerei, ohne Bildschirm. Sie läuft im Browser
   (vor raetsel.js) und in Node (pruefe.mjs baut damit Tausende Rätsel).
   Alles steckt in einem Namen, RaetselBau: Die Skripte der Seite teilen
   sich einen Bereich, und Capys Namen (rzRechnen …) kennt Pieks nicht.

   Ein Term ist { b: Bild, n: Anzahl }. n > 1 ist eine Gruppe (drei Pilze
   auf einmal), die n-mal zählt. Ein Ausdruck ist { terme, ops } mit den
   Zeichen zwischen den Termen ('+', '−', '×', ':'), dazu vielleicht
   klammer: [i, j], die Terme i bis j stehen in einer Klammer. Gerechnet
   wird Klammer vor Punkt vor Strich. Eine Zeile ist { a: Ausdruck, r }.

   Schwerer als bei Yuna:
     - Die Zeilen stehen immer durcheinander: Wo fängt man an?
     - Grössere Zahlen, Mal und Geteilt, Quadrate (🍄 × 🍄), Gruppen.
     - Mittel: zwei Zeilen mit denselben zwei neuen Bildern («Paar»), etwa
       🍄 + 🌰 = 30 und 🍄 − 🌰 = 6. Keine allein verrät eine Zahl.
     - Schwer: drei Zeilen mit drei neuen Bildern («Dreieck»), etwa
       🍄 + 🌰 = 30, 🌰 + 🍓 = 25, 🍄 + 🍓 = 27, und Klammern in der Frage.

   Jedes Rätsel hat genau eine Lösung in ganzen Zahlen ab 0. Beweis über
   die Schritte (schritte): Man löst es wie ein Kind, immer die erste Zeile
   von oben mit nur einem unbekannten Bild, sonst zwei oder drei Zeilen mit
   genau so vielen unbekannten Bildern. Jede einzelne Zeile lässt genau
   eine Zahl zu (ausprobiert, und jede ist in ihrem Bild monoton), jede
   Gruppe von Zeilen ist ein lineares Gleichungssystem mit Determinante
   ungleich 0, hat also genau eine Lösung. Jede Lösung des ganzen Rätsels
   muss Schritt für Schritt dieselben Zahlen haben.
   ===================================================================== */

const RaetselBau = (() => {
  /* ---------- Stufen ----------
     plaene  wie die Bilder dazukommen, je Schritt: e (eine Zeile, ein neues Bild),
             p (Paar: zwei Zeilen, zwei neue Bilder), d (Dreieck: drei und drei)
     wert    so viel darf ein Bild sein [kleinste, grösste Zahl]
     max     grösste Zahl, die irgendwo vorkommt (Ergebnis oder Zwischenschritt)
     erste   wie eine Zeile aussieht, die ein Bild ganz allein verrät
     neu     wie eine Zeile ein neues Bild mit bekannten zusammen bringt
     koeff   Anzahlen in Paar und Dreieck (1 ein Bild, 2 oder 3 eine Gruppe)
     frage   wie viele Terme die Frage hat; klammer: die Frage hat eine Klammer
     fops    Zeichen in der Frage */
  const STUFEN = {
    easy: {
      plaene: [['e', 'e', 'e']], wert: [2, 20], max: 200,
      erste: ['viele', 'gruppe'], neu: ['plus', 'plus2', 'minus', 'mal', 'mal'],
      frage: 3, fops: ['+', '−', '×'],
    },
    medium: {
      plaene: [['e', 'p', 'e'], ['p', 'e', 'e'], ['e', 'e', 'p']], wert: [2, 30], max: 500,
      erste: ['viele', 'gruppe', 'quadrat'], neu: ['plus', 'minus', 'mal', 'geteilt', 'quadrat', 'mal2'], koeff: [1, 1, 2],
      frage: 4, fops: ['+', '−', '×', ':'],
    },
    hard: {
      plaene: [['e', 'd'], ['d', 'e'], ['e', 'd', 'e'], ['p', 'd'], ['e', 'p', 'e']], wert: [3, 60], max: 1000,
      erste: ['viele', 'gruppe', 'quadrat'], neu: ['minus', 'mal', 'geteilt', 'quadrat', 'mal2', 'mal2'], koeff: [1, 2, 3],
      frage: 4, klammer: true, fops: ['+', '−', '×', ':'],
    },
  };
  const GROESSE = { e: 1, p: 2, d: 3 };
  const STRICH = ['+', '−'], PUNKT = ['×', ':'];

  /* ---------- Rechnen ---------- */
  const OP = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, ':': (a, b) => a / b };
  // Punkt vor Strich über Zahlen v mit Zeichen ops; legt jede Zwischenzahl in unterwegs
  function punktVorStrich(v, ops, unterwegs) {
    const zahlen = [v[0]], striche = [];
    for (let i = 0; i < ops.length; i++) {
      if (PUNKT.includes(ops[i])) {
        zahlen[zahlen.length - 1] = OP[ops[i]](zahlen[zahlen.length - 1], v[i + 1]);
        unterwegs.push(zahlen[zahlen.length - 1]);
      } else {
        striche.push(ops[i]);
        zahlen.push(v[i + 1]);
      }
    }
    let w = zahlen[0];
    for (let i = 0; i < striche.length; i++) {
      w = OP[striche[i]](w, zahlen[i + 1]);
      unterwegs.push(w);
    }
    return w;
  }
  // So rechnet, wer Punkt vor Strich vergisst: von links nach rechts
  function vonLinks(v, ops, unterwegs) {
    let w = v[0];
    for (let i = 0; i < ops.length; i++) {
      w = OP[ops[i]](w, v[i + 1]);
      unterwegs.push(w);
    }
    return w;
  }
  // Der Wert eines Ausdrucks, dazu die kleinste und grösste Zahl unterwegs und ob alles ganz bleibt.
  // wie: { links } ohne Punkt vor Strich, { ohneKlammer } die Klammer übersehen, { einzeln } jede
  // Gruppe als ein Bild. Die drei sind die Fehler, die diagnose() erkennt.
  function rechnen(a, werte, wie = {}) {
    let v = a.terme.map(t => (wie.einzeln ? 1 : t.n) * werte[t.b]);
    let ops = a.ops.slice();
    const unterwegs = v.slice(), rechne = wie.links ? vonLinks : punktVorStrich;
    if (a.klammer && !wie.ohneKlammer) {
      const [i, j] = a.klammer;
      const innen = rechne(v.slice(i, j + 1), ops.slice(i, j), unterwegs);
      v = [...v.slice(0, i), innen, ...v.slice(j + 1)];
      ops = [...ops.slice(0, i), ...ops.slice(j)];
    }
    const wert = rechne(v, ops, unterwegs);
    unterwegs.push(wert);
    return { wert, min: Math.min(...unterwegs), max: Math.max(...unterwegs), ganz: unterwegs.every(Number.isInteger) };
  }
  const bilderIn = a => [...new Set(a.terme.map(t => t.b))];
  const hatGruppe = a => a.terme.some(t => t.n > 1);
  // Kurzform zum Vergleichen: «0+3*1», Klammer als [ ]
  const schluessel = a => a.terme.map((t, i) => (i ? a.ops[i - 1] : '') + (a.klammer && a.klammer[0] === i ? '[' : '')
    + (t.n > 1 ? t.n + '*' : '') + t.b + (a.klammer && a.klammer[1] === i ? ']' : '')).join('');
  // Dasselbe, nur anders hingeschrieben? Bei reinem Plus zählt die Reihenfolge nicht
  const nurPlus = a => a.ops.every(o => o === '+') && !a.klammer;
  const summe = a => a.terme.map(t => t.n + '*' + t.b).sort().join('+');
  const gleich = (a, b) => schluessel(a) === schluessel(b) || (nurPlus(a) && nurPlus(b) && summe(a) === summe(b));
  // Hebt sich etwas auf? Ein Bild, das dazu- und wieder weggezählt wird (🍄 + 🌰 − 🍄)
  function hebtAuf(a) {
    if (a.ops.some(o => PUNKT.includes(o)) || a.klammer) return false;
    const dazu = new Set([a.terme[0].b]), weg = new Set();
    a.ops.forEach((op, i) => (op === '−' ? weg : dazu).add(a.terme[i + 1].b));
    return [...weg].some(b => dazu.has(b));
  }

  /* ---------- Lösen wie ein Kind ---------- */
  // Die eine Zahl für Bild b, die Zeile z wahr macht (alle anderen Bilder bekannt), sonst null
  function eineZahl(z, werte, b, grenze) {
    const w = werte.slice();
    let gefunden = null;
    for (let x = 0; x <= grenze; x++) {
      w[b] = x;
      if (rechnen(z.a, w).wert === z.r) {
        if (gefunden !== null) return null;
        gefunden = x;
      }
    }
    return gefunden;
  }
  // m Zeilen mit genau den m unbekannten Bildern U: ein lineares Gleichungssystem? Dann seine eine Lösung
  // (ganze Zahlen ab 0), sonst null. Linear heisst: Jede Zeile ist c0 + Σ ci·ui, an zwei weiteren Stellen geprüft.
  function linear(zeilen, werte, U) {
    const f = (a, us) => {
      const w = werte.slice();
      U.forEach((b, i) => { w[b] = us[i]; });
      return rechnen(a, w).wert;
    };
    const M = [], rechts = [];
    for (const z of zeilen) {
      const c0 = f(z.a, U.map(() => 0));
      const c = U.map((_, i) => f(z.a, U.map((__, j) => (i === j ? 1 : 0))) - c0);
      if (![c0, ...c].every(Number.isFinite)) return null;
      for (const p of [U.map((_, i) => i + 2), U.map((_, i) => 7 - 2 * i)]) {
        const soll = c0 + c.reduce((s, ci, i) => s + ci * p[i], 0);
        if (!(Math.abs(f(z.a, p) - soll) <= 1e-9)) return null;
      }
      M.push(c);
      rechts.push(z.r - c0);
    }
    // Gauss mit Pivot; die Zahlen sind klein und ganz, der Rest wird unten genau nachgeprüft
    const n = U.length, A = M.map((zeile, i) => [...zeile, rechts[i]]);
    for (let s = 0; s < n; s++) {
      let p = s;
      for (let i = s + 1; i < n; i++) if (Math.abs(A[i][s]) > Math.abs(A[p][s])) p = i;
      if (Math.abs(A[p][s]) < 1e-9) return null;           // Determinante 0: keine oder viele Lösungen
      [A[s], A[p]] = [A[p], A[s]];
      for (let i = 0; i < n; i++) {
        if (i === s) continue;
        const q = A[i][s] / A[s][s];
        for (let j = s; j <= n; j++) A[i][j] -= q * A[s][j];
      }
    }
    const loesung = A.map((zeile, i) => Math.round(zeile[n] / zeile[i]));
    if (loesung.some(x => x < 0)) return null;
    const w = werte.slice();
    U.forEach((b, i) => { w[b] = loesung[i]; });
    if (zeilen.some(z => rechnen(z.a, w).wert !== z.r)) return null;
    return loesung;
  }
  function* auswahl(liste, m, ab = 0, bisher = []) {
    if (bisher.length === m) { yield bisher; return; }
    for (let i = ab; i < liste.length; i++) yield* auswahl(liste, m, i + 1, [...bisher, liste[i]]);
  }
  // Die Schritte, wie ein Kind sie geht: { zeilen, bilder, werte } (je eine, zwei oder drei), oder null, wenn
  // man irgendwo raten müsste. Hängt nicht davon ab, wie das Rätsel gebaut wurde.
  function schritte(r) {
    const grenze = 3 * r.max, werte = new Array(r.k).fill(null), weg = [];
    const offen = z => bilderIn(z.a).filter(b => werte[b] === null);
    while (werte.some(v => v === null)) {
      let schritt = null;
      for (let i = 0; i < r.zeilen.length && !schritt; i++) {
        const o = offen(r.zeilen[i]);
        if (o.length !== 1) continue;
        const x = eineZahl(r.zeilen[i], werte, o[0], grenze);
        if (x === null) return null;
        schritt = { zeilen: [i], bilder: o, werte: [x] };
      }
      for (let m = 2; m <= 3 && !schritt; m++) {
        const kandidaten = r.zeilen.map((z, i) => i).filter(i => { const n = offen(r.zeilen[i]).length; return n >= 2 && n <= m; });
        for (const satz of auswahl(kandidaten, m)) {
          const U = [...new Set(satz.flatMap(i => offen(r.zeilen[i])))].sort((a, b) => a - b);
          if (U.length !== m) continue;
          const loesung = linear(satz.map(i => r.zeilen[i]), werte, U);
          if (loesung) { schritt = { zeilen: satz, bilder: U, werte: loesung }; break; }
        }
      }
      if (!schritt) return null;
      schritt.bilder.forEach((b, i) => { werte[b] = schritt.werte[i]; });
      weg.push(schritt);
    }
    return weg;
  }

  /* ---------- Bauen ---------- */
  // zufall: eine Funktion wie Math.random (für die Prüfung mit festem Startwert)
  function wuerfel(zufall) {
    const int = (a, b) => a + Math.floor(zufall() * (b - a + 1));
    const pick = arr => arr[Math.floor(zufall() * arr.length)];
    const mischen = arr => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(zufall() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    };
    return { int, pick, mischen, ja: p => zufall() < p };
  }
  const T = (b, n = 1) => ({ b, n });
  const kette = (terme, op) => ({ terme, ops: new Array(terme.length - 1).fill(op) });

  // Ein neuer Wert für ein Bild: in der Stufe, anders als alle bisherigen, und passt zu bedingung
  function neuerWert(L, w, werte, bedingung = () => true) {
    const frei = [];
    for (let v = L.wert[0]; v <= L.wert[1]; v++) if (!werte.includes(v) && bedingung(v)) frei.push(v);
    return frei.length ? w.pick(frei) : null;
  }

  // Eine Zeile, die Bild x ganz allein verrät
  function ersteZeile(L, w, x, werte) {
    const art = w.pick(L.erste);
    if (art === 'quadrat') {
      const v = neuerWert(L, w, werte, u => u * u <= L.max && u >= 3);
      if (v === null) return null;
      werte[x] = v;
      return [w.ja(0.75) ? kette([T(x), T(x)], '×') : { terme: [T(x), T(x), T(x)], ops: ['×', '−'] }];
    }
    const v = neuerWert(L, w, werte);
    if (v === null) return null;
    werte[x] = v;
    if (art === 'gruppe') {
      const g = w.int(2, 4);
      return [w.pick([kette([T(x, g), T(x)], '+'), kette([T(x), T(x, g)], '+'), kette([T(x, g), T(x, g)], '+'), { terme: [T(x, g + 1), T(x)], ops: ['−'] }])];
    }
    return [kette(Array.from({ length: w.int(2, 4) }, () => T(x)), '+')];
  }

  // Eine Zeile, die das neue Bild x mit bekannten Bildern (0 … bekannt − 1) bringt
  function neueZeile(L, w, x, bekannt, werte) {
    const art = w.pick(L.neu);
    // Meist das Bild davor, sonst irgendein bekanntes; z ein zweites bekanntes, wenn es eins gibt
    const y = w.ja(0.6) ? bekannt - 1 : w.int(0, bekannt - 1);
    const z = bekannt > 1 ? w.pick([...Array(bekannt).keys()].filter(b => b !== y)) : null;
    const g = () => (w.ja(0.3) ? w.int(2, 3) : 1);
    if (art === 'geteilt') {
      // 🍄 : 🌰 (🍄 ein Vielfaches von 🌰) oder 🌰 : 🍄 (🍄 ein Teiler von 🌰)
      if (w.ja(0.5)) {
        const v = neuerWert(L, w, werte, u => u % werte[y] === 0 && u / werte[y] >= 2);
        if (v === null) return null;
        werte[x] = v;
        return [w.ja(0.6) || z === null ? kette([T(x), T(y)], ':') : { terme: [T(x), T(y), T(z)], ops: [':', w.pick(STRICH)] }];
      }
      const v = neuerWert(L, w, werte, u => werte[y] % u === 0 && werte[y] / u >= 2);
      if (v === null) return null;
      werte[x] = v;
      return [w.ja(0.6) || z === null ? kette([T(y), T(x)], ':') : { terme: [T(z), T(y), T(x)], ops: [w.pick(STRICH), ':'] }];
    }
    if (art === 'quadrat') {
      const v = neuerWert(L, w, werte, u => u * u <= L.max);
      if (v === null) return null;
      werte[x] = v;
      return [w.pick([{ terme: [T(x), T(x), T(y)], ops: ['×', w.pick(STRICH)] }, { terme: [T(y), T(x), T(x)], ops: ['+', '×'] }])];
    }
    const v = neuerWert(L, w, werte);
    if (v === null) return null;
    werte[x] = v;
    if (art === 'plus') return [w.ja(0.5) ? kette([T(y, g()), T(x, g())], '+') : kette([T(x, g()), T(y, g())], '+')];
    if (art === 'plus2') return [kette(w.pick([[T(x), T(x), T(y)], [T(y), T(x), T(x)], [T(x), T(y), T(x)], [T(y), T(y), T(x)], [T(x), T(y), T(y)]]), '+')];
    if (art === 'minus') {
      const X = T(x, g()), Y = T(y, g());
      const vx = X.n * werte[x], vy = Y.n * werte[y];
      if (vx === vy) return null;
      return [vx > vy ? kette([X, Y], '−') : kette([Y, X], '−')];
    }
    if (art === 'mal') return [w.ja(0.5) ? kette([T(y), T(x)], '×') : kette([T(x), T(y)], '×')];
    if (art === 'mal2' && z !== null) {
      // 🍄 × 🌰 − 🍓, 🍓 + 🍄 × 🌰, 🌰 × 🍓 + 🍄 …: Mal kommt zuerst
      return [w.pick([
        { terme: [T(x), T(y), T(z)], ops: ['×', w.pick(STRICH)] },
        { terme: [T(z), T(x), T(y)], ops: [w.pick(STRICH), '×'] },
        { terme: [T(y), T(z), T(x)], ops: ['×', w.pick(STRICH)] },
        { terme: [T(x), T(y), T(z)], ops: [w.pick(STRICH), '×'] },
      ])];
    }
    return [kette([T(x), T(y)], '×')];
  }

  // Zwei Zeilen mit denselben zwei neuen Bildern: 🍄 + 🌰 = 30 und 🍄 − 🌰 = 6, oder mit Gruppen
  function paarZeilen(L, w, [x1, x2], bekannt, werte) {
    const v1 = neuerWert(L, w, werte);
    if (v1 === null) return null;
    werte[x1] = v1;
    const v2 = neuerWert(L, w, werte);
    if (v2 === null) return null;
    werte[x2] = v2;
    const k = () => w.pick(L.koeff);
    const summeVon = (a, b) => (w.ja(0.5) ? kette([T(x1, a), T(x2, b)], '+') : kette([T(x2, b), T(x1, a)], '+'));
    const erste = summeVon(k(), k());
    let zweite;
    if (w.ja(0.55)) {
      const a = k(), b = k();
      if (a * v1 === b * v2) return null;
      zweite = a * v1 > b * v2 ? kette([T(x1, a), T(x2, b)], '−') : kette([T(x2, b), T(x1, a)], '−');
    } else zweite = summeVon(k(), k());
    // Manchmal kommt ein bekanntes Bild dazu, damit man es auch hier noch braucht
    if (bekannt && w.ja(0.4)) {
      const ziel = w.ja(0.5) ? erste : zweite;
      ziel.terme.push(T(w.int(0, bekannt - 1)));
      ziel.ops.push('+');
    }
    return w.mischen([erste, zweite]);
  }

  // Drei Zeilen mit drei neuen Bildern, je zwei in einer Zeile: 🍄 + 🌰, 🌰 + 🍓, 🍄 + 🍓.
  // Zählt man alle drei zusammen, hat man jedes Bild zweimal.
  function dreieckZeilen(L, w, neu, bekannt, werte) {
    for (const x of neu) {
      const v = neuerWert(L, w, werte);
      if (v === null) return null;
      werte[x] = v;
    }
    const [a, b, c] = neu;
    const zeilen = [[a, b], [b, c], [a, c]].map(([p, q]) => (w.ja(0.5) ? kette([T(p), T(q)], '+') : kette([T(q), T(p)], '+')));
    // Ein bisschen schwerer: eine Gruppe in einer Zeile, ein bekanntes Bild in einer anderen
    if (w.ja(0.35)) {
      const z = w.pick(zeilen);
      z.terme[w.int(0, 1)].n = 2;
    }
    if (bekannt && w.ja(0.5)) {
      const z = w.pick(zeilen);
      z.terme.push(T(w.int(0, bekannt - 1)));
      z.ops.push('+');
    }
    return w.mischen(zeilen);
  }

  // Passt ein Ausdruck in die Stufe? Alles ganz, kein Schritt unter 0 oder über max, Ergebnis ab 1
  function passt(a, werte, L) {
    const e = rechnen(a, werte);
    return e.ganz && e.min >= 0 && e.max <= L.max && e.wert >= 1 ? e.wert : null;
  }

  // Die Frage: L.frage Terme mit Punkt und Strich, das zuletzt gefundene Bild ist immer dabei. Punkt vor
  // Strich (und die Klammer) muss etwas ändern: Wer von links rechnet, kommt auf etwas anderes.
  function frageBauen(L, w, k, werte, zeilen, letzte) {
    for (let versuch = 0; versuch < 60; versuch++) {
      const bilder = [w.pick(letzte)];
      while (bilder.length < L.frage) bilder.push(w.int(0, k - 1));
      w.mischen(bilder);
      if (new Set(bilder).size < Math.min(3, k)) continue;
      const ops = bilder.slice(1).map(() => w.pick(L.fops));
      if (!ops.some(o => PUNKT.includes(o)) || !ops.some(o => STRICH.includes(o))) continue;
      const a = { terme: bilder.map(b => T(b)), ops };
      if (L.klammer) {
        // Zwei Terme mit Strich in der Klammer, daneben ein Punkt: (🍄 + 🌰) × 🍓, 🍓 : (🍄 − 🌰)
        const i = w.int(0, bilder.length - 2);
        if (!STRICH.includes(ops[i])) continue;
        if (!PUNKT.includes(ops[i - 1]) && !PUNKT.includes(ops[i + 1])) continue;
        a.klammer = [i, i + 1];
      }
      const antwort = passt(a, werte, L);
      if (antwort === null || hebtAuf(a) || zeilen.some(z => gleich(z.a, a))) continue;
      // Nichts Leeres: kein Bild minus sich selbst, unterwegs nie 0 (sonst wäre ein Teil der Frage egal)
      if (bilder.some((b, i) => i && ops[i - 1] === '−' && b === bilder[i - 1]) || rechnen(a, werte).min < 1) continue;
      if (rechnen(a, werte, { links: true }).wert === antwort) continue;
      if (a.klammer && rechnen(a, werte, { ohneKlammer: true }).wert === antwort) continue;
      return { a, antwort };
    }
    return null;
  }

  // Ein ganzes Rätsel für eine Stufe (easy, medium, hard). Würfelt so lange, bis alles passt: die Zahlen in
  // der Stufe, Schritt für Schritt lösbar, genau eine Lösung. Liefert
  // { stufe, k, max, werte, zeilen, frage, antwort, schritte, arten }.
  function baue(stufe, zufall = Math.random) {
    const L = STUFEN[stufe] || STUFEN.easy, w = wuerfel(zufall);
    for (let versuch = 0; versuch < 20000; versuch++) {
      const plan = w.pick(L.plaene);
      const k = plan.reduce((n, s) => n + GROESSE[s], 0);
      const werte = [], zeilen = [];
      let bekannt = 0, gut = true, letzte = [];
      for (const s of plan) {
        const neu = Array.from({ length: GROESSE[s] }, (_, i) => bekannt + i);
        const ausdruecke = s === 'p' ? paarZeilen(L, w, neu, bekannt, werte)
          : s === 'd' ? dreieckZeilen(L, w, neu, bekannt, werte)
            : bekannt === 0 ? ersteZeile(L, w, neu[0], werte) : neueZeile(L, w, neu[0], bekannt, werte);
        if (!ausdruecke) { gut = false; break; }
        for (const a of ausdruecke) {
          const r = passt(a, werte, L);
          if (r === null || zeilen.some(z => gleich(z.a, a))) { gut = false; break; }
          zeilen.push({ a, r });
        }
        if (!gut) break;
        bekannt += GROESSE[s];
        letzte = neu;
      }
      if (!gut) continue;
      const f = frageBauen(L, w, k, werte, zeilen, letzte);
      if (!f) continue;
      w.mischen(zeilen);
      const raetsel = { stufe, k, max: L.max, werte, zeilen, frage: f.a, antwort: f.antwort };
      const weg = schritte(raetsel);
      if (!weg) continue;
      // Was die Stufe verspricht, braucht es auch: ein Paar (Mittel) oder ein Dreieck (Schwer)
      const groesster = Math.max(...weg.map(x => x.bilder.length));
      if (groesster !== Math.max(...plan.map(s => GROESSE[s]))) continue;
      const alle = zeilen.map(z => z.a).concat([f.a]);
      const arten = [...new Set(alle.flatMap(a => a.ops))];
      if (alle.some(hatGruppe)) arten.push('gruppe');
      if (f.a.klammer) arten.push('klammer');
      if (weg.some(x => x.bilder.length === 2)) arten.push('paar');
      if (weg.some(x => x.bilder.length === 3)) arten.push('dreieck');
      return Object.assign(raetsel, { schritte: weg, arten });
    }
    // Kommt nie vor (pruefe.mjs baut Tausende): dann eben ein einfaches Rätsel
    const raetsel = { stufe, k: 2, max: L.max, werte: [12, 7], zeilen: [{ a: kette([T(0), T(0)], '+'), r: 24 }, { a: kette([T(0), T(1)], '−'), r: 5 }],
      frage: { terme: [T(0), T(1), T(0)], ops: ['+', '×'] }, antwort: 96, arten: ['+', '−', '×'] };
    raetsel.schritte = schritte(raetsel);
    return raetsel;
  }

  // Was eine falsche Antwort verrät: 'klammer' (Klammer übersehen), 'punkt' (von links gerechnet), sonst
  // null. Nie für die richtige Antwort. Gruppen stehen nur in den Zeilen, nie in der Frage.
  function diagnose(r, antwort) {
    if (!Number.isFinite(antwort) || antwort === r.antwort) return null;
    const a = r.frage;
    if (a.klammer && rechnen(a, r.werte, { ohneKlammer: true }).wert === antwort) return 'klammer';
    if (rechnen(a, r.werte, { links: true }).wert === antwort) return 'punkt';
    if (a.klammer && rechnen(a, r.werte, { links: true, ohneKlammer: true }).wert === antwort) return 'punkt';
    return null;
  }

  return { STUFEN, rechnen, bilderIn, hatGruppe, gleich, hebtAuf, schritte, baue, diagnose, wuerfel };
})();

if (typeof module !== 'undefined') module.exports = { RaetselBau };
