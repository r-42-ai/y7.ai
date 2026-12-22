// Service Worker von Pieks: macht die App installierbar und ohne
// Internet nutzbar. Seite, Skripte und audio/vorhanden.json kommen zuerst
// aus dem Netz, damit Änderungen sofort ankommen; nur wenn das nicht klappt,
// kommt die gespeicherte Kopie. Aufnahmen kommen zuerst aus dem Speicher.
'use strict';

// Liefert alleSaetze(), alleFranzClips(), kennung() und clipDatei(), um alle Aufnahmen zu kennen
importScripts('texte.js', 'fakten.js', 'vokabeln.js', 'franz-texte.js');
// Der Otter darf fehlen oder kaputt sein: Pieks und das Französisch laufen dann wie bisher.
// Erst die Vokabeln, seine Texte bauen beim Laden darauf auf. Liefert INDO_TEXTE.
try {
  importScripts('indo-vokabeln.js', 'indo-texte.js');
} catch (e) {
  // ohne den Otter
}
// Die Zahlwörter des Zählens für INDO_TEXTE.alleIndoClips(), in einem eigenen try: Fehlt die Datei oder
// bricht sie ab, fehlt nur das Zählen, der Otter und sein Kurs bleiben. Liefert ZAHLEN_INDO.
try {
  importScripts('indo-zahlen.js');
} catch (e) {
  // ohne das Zählen
}

// Bei neuen Texten genügt es, die «Stand»-Zeile zu ändern: dann holt der neue
// Service Worker die fehlenden Aufnahmen nach, ohne alles neu zu laden.
// Wurden bestehende Aufnahmen neu gesprochen (--force, gleiche Dateinamen, z.B.
// andere Stimme), stattdessen CACHE hochzählen: Aufnahmen kommen zuerst aus dem
// Speicher, ohne neuen CACHE spielten Geräte für immer die alte Fassung. Das wirft
// alle vorgeladenen Aufnahmen weg; der nächste Start holt sie neu.
// Stand: Bilderrätsel mit Kästchen, 3663 Aufnahmen (Lucy Fennek, Lucie und Kak Ceria)
const CACHE = 'pieks-v1';
// Die Seite und alles, was sie lädt, in der Reihenfolge von index.html, ohne den Otter (KURS_FILES). addAll
// ist ganz oder gar nicht: Fehlt eine dieser Dateien auf dem Server, scheitert die Installation, darum steht
// hier nur, was es gibt.
const FILES = [
  './',
  'stil.css',
  'hoernchen.css',
  'uebungen.css',
  'franz.css',
  'raetsel.css',
  'aufgaben.js',
  'texte.js',
  'fakten.js',
  'vokabeln.js',
  'franz-texte.js',
  'lernen.js',
  'grafik.js',
  'hoernchen.js',
  'uebungen.js',
  'franz.js',
  'raetsel-bau.js',
  'raetsel.js',
  'app.js',
  'manifest.webmanifest',
  'icon.svg',
  'favicon.ico',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'audio/vorhanden.json',
];
// Der Otter und sein Kurs mit dem Zählen, auch in der Reihenfolge von index.html. Sie dürfen fehlen wie
// oben beim importScripts: Jede kommt einzeln in den Speicher, und fehlt eine (oder ist sie nicht mit
// hochgeladen), installiert sich der Service Worker trotzdem. Die Seite lässt das Indonesisch dann weg
// (KURSE.indo.geladen in app.js), ohne indo-zahlen.js oder zaehlen.js nur das Zählen; Pieks und das
// Französisch laufen wie bisher, auch ohne Netz.
const KURS_FILES = ['otter.css', 'zaehlen.css', 'indo-vokabeln.js', 'indo-texte.js', 'indo-zahlen.js', 'otter.js', 'indo.js',
  'zaehlen.js'];
// Vorab nur, was oft gebraucht wird, das Wichtigste zuerst: Pieks, die Besucher, das
// Hörnchen und der Otter, dann die Vokabeln, erst die französischen (Einträge, Formen,
// langsame Fassungen), dann die indonesischen und die Zahlwörter des Zählens. Fakten kommen
// beim ersten Hören in den Speicher. Die Gruppen wie REIHE in make-audio.mjs, ohne die
// Fakten: Eine Gruppe, die hier fehlt, käme vor alle anderen (indexOf −1).
const AUDIO = (() => {
  const reihe = ['pieks', 'besuch', 'hoernchen', 'otter', 'wort', 'form', 'langsam', 'iwort', 'iform', 'ilangsam', 'izahl'];
  // Die Aufnahmen des Otters nur, wenn indo-texte.js ganz geladen ist: Erst dann gibt es
  // INDO_TEXTE (eine function gäbe es auch nach einem Abbruch), sonst wirft schon das Lesen
  let otter = [];
  try {
    otter = INDO_TEXTE.alleIndoClips().map(c => ({ gruppe: c.gruppe, datei: clipDatei(c) }));
  } catch (e) {
    otter = [];
  }
  const clips = alleSaetze().filter(x => x.gruppe !== 'fakt').map(x => ({ gruppe: x.gruppe, datei: kennung(x.s) }))
    .concat(alleFranzClips().map(c => ({ gruppe: c.gruppe, datei: clipDatei(c) })), otter);
  clips.sort((a, b) => reihe.indexOf(a.gruppe) - reihe.indexOf(b.gruppe));
  return [...new Set(clips.map(x => 'audio/' + x.datei + '.mp3'))];
})();

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES).then(() => Promise.all(KURS_FILES.map(f => c.add(f).catch(() => { /* fehlt: ohne den Otter */ })))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Nur eigene, ältere Speicher aufräumen; die anderen Apps auf y7.ai nicht anfassen
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('pieks-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Die App bittet darum: nach dem Start, wenn ein neuer Service Worker übernimmt, wenn
// das Netz zurück ist, wenn sie wieder vorn ist, und dazu jede Dreiviertelminute, solange
// sie vorn ist. Dann holt er die wichtigen Aufnahmen, die noch fehlen, in einem Schub:
// Nach SCHUB beginnt er keinen neuen Abruf mehr, und er hält dafür kein Ereignis offen
// (kein waitUntil). Ein minutenlanger Auftrag kann in Safari die Anfragen der App
// aufhalten, so hingen bei Capy nach einem grossen Update die Aufnahmen (capy/sw.js). In
// Schüben ist nach einer Weile trotzdem alles da, und wird der Service Worker dazwischen
// beendet, macht die nächste Bitte einfach weiter. Scheitert ein Abruf, kommt diese
// Aufnahme ans Ende der Reihe, und nach einer Pause geht es weiter. Erst fünf
// Fehlschläge in Folge heissen «kein Netz»: dann still Schluss bis zur nächsten Bitte.
// Ein Abruf, der hängt (die Verbindung schweigt, ohne zu scheitern), gilt nach FRIST als
// gescheitert (siehe abrufen): Sonst wartete jede weitere Bitte auf ihn, solange der
// Service Worker lebt, und in Safari lebt er, solange die App offen ist. Ist der Speicher
// voll, holt er bis zum nächsten Nachsehen (siehe unten) nichts mehr.
//
// Ob eine Aufnahme schon da ist, schlägt er einzeln nach (c.match), nie mit c.keys():
// Dafür liest Safari jede gespeicherte Aufnahme von der Platte, im Simulator bei 2200 bis
// 2900 Aufnahmen 5 bis 85 s, und so lange wartet jede gespeicherte Aufnahme, die die App
// abspielen will (gemessen: 45 ms ohne, 7.5 bis 21 s während keys()). Schlägt er einzeln
// nach, wartet sie kaum (gemessen: 20 bis 170 ms). Ist alles da, legt er eine Marke
// in den Speicher, mit einem Prüfwert über alle Aufnahmen, die es zu holen gibt: Beim
// nächsten Start genügen die Liste und ein Blick auf die Marke. Kommen Aufnahmen dazu,
// passt der Prüfwert nicht mehr, und er schlägt einmal alle nach. Weil die App tagelang
// offen bleiben kann, sieht er so auch alle NACHSEHEN wieder nach, mit der Liste vom
// Server: Der Browser hielte sie sonst zehn Minuten lang für frisch (max-age=600 bei
// GitHub Pages) und gäbe kurz nach einem Update noch die alte.
const SCHUB = 25000;
const FRIST = 20000;
const NACHSEHEN = 600000;
let laedt = null;
let reihe = null; // was noch nachzuschlagen oder zu holen ist; null: mit der Liste neu anfangen
let pruefwert = null; // über alle Aufnahmen, die es zu holen gibt (kennung wie bei den Dateinamen)
let luecke = false; // eine Aufnahme aus der Liste kam nicht (kein 200): dann keine Marke
let fertig = 0; // wann die Reihe zuletzt leer war
// fetch, das aufgibt, wenn FRIST lang nichts ankommt, weder die Antwort noch ein Stück ihres
// Inhalts. Die Frist gilt fürs Schweigen, nicht für den ganzen Abruf: Über eine langsame, aber
// stetige Verbindung (unter 59 kbit/s, etwa ein gedrosseltes Abo oder schwacher Empfang)
// braucht die grösste Aufnahme, Pieks' Begrüssung (148 KB), über 20 s; mit einer Frist für
// alles käme sie nie an, und jede Bitte holte einen grossen Teil davon und würfe ihn weg. Den
// Inhalt liest abrufen ganz, bevor lesen ihn bekommt (c.put, json()): Scheitert dann das
// Speichern, liegt es am Speicher, nicht am Netz. Der Abbruch beendet auch das Lesen, und die
// Verbindung ist wieder frei.
function abrufen(url, cache, lesen) {
  const ab = new AbortController();
  let uhr = 0;
  let nein;
  const frist = new Promise((_, n) => { nein = n; });
  const stellen = () => {
    clearTimeout(uhr);
    uhr = setTimeout(() => { ab.abort(); nein(new Error(FRIST + ' ms lang nichts angekommen')); }, FRIST);
  };
  const ganz = async r => {
    stellen();
    if (!r.ok || !r.body) return r;
    const leser = r.body.getReader();
    const teile = [];
    for (let s = await leser.read(); !s.done; s = await leser.read()) {
      teile.push(s.value);
      stellen();
    }
    return new Response(new Blob(teile), r);
  };
  stellen();
  return Promise.race([fetch(url, { cache, signal: ab.signal }).then(ganz).then(lesen), frist]).finally(() => clearTimeout(uhr));
}
async function audioVorladen() {
  // Die Uhr kann zurückgestellt werden, während die App offen ist: Liegt fertig dann in der
  // Zukunft, sieht er gleich nach, statt zu warten, bis die Uhr wieder so weit ist.
  const beginn = Date.now();
  if (reihe && !reihe.length) {
    if (beginn >= fertig && beginn - fertig < NACHSEHEN) return;
    reihe = null;
  }
  const schluss = beginn + SCHUB;
  const c = await caches.open(CACHE);
  const ort = f => new URL(f, self.registration.scope).href;
  const marke = ort('vorgeladen.txt');
  if (!reihe) {
    // Geholt wird nur, was es laut audio/vorhanden.json gibt. Ein 404 landet nicht im
    // Speicher: Ohne die Liste würde jeder Start wieder nach jeder Aufnahme fragen, die
    // noch nicht gesprochen ist. Zuerst das Netz ('no-cache': beim Server nachgefragt),
    // sonst die gespeicherte Liste.
    const vorhanden = ort('audio/vorhanden.json');
    let gibt;
    let frisch = null;
    try {
      frisch = await abrufen(vorhanden, 'no-cache', r => (r.ok ? r.json() : null)).catch(() => null);
      const liste = frisch || await c.match(vorhanden).then(r => (r ? r.json() : null));
      if (!Array.isArray(liste)) return;
      gibt = new Set(liste);
    } catch (e) {
      return;
    }
    // 'audio/1a2b3c4d.mp3' → '1a2b3c4d', wie es in der Liste steht
    const holbar = AUDIO.filter(f => gibt.has(f.slice(6, -4))).map(ort);
    pruefwert = kennung(holbar.join(' '));
    const m = await c.match(marke);
    if (m && (await m.text()) === pruefwert) {
      reihe = [];
      fertig = Date.now();
      return;
    }
    reihe = holbar;
    luecke = false;
    // Die frische Liste auch speichern. Sonst speichert sie nur die App, wenn sie lädt, und
    // fiele ein späteres Nachsehen auf eine ältere zurück (kein Netz), passte die Marke
    // nicht mehr: Er schlüge wieder alle nach, und mit Netz noch einmal.
    if (frisch) {
      const kopie = new Response(JSON.stringify(frisch), { headers: { 'Content-Type': 'application/json' } });
      await c.put(vorhanden, kopie).catch(() => {});
    }
  }
  // Die Pausen wachsen (1, 2, 4, 8 s), so übersteht das Vorladen auch einen kurzen
  // Ausfall, etwa beim Wechsel des WLANs. Ein 404 zählt nicht: Da ist das Netz ja da, und
  // die nächste Aufnahme kann es geben. Jede andere Antwort ohne Aufnahme (503 bei einer
  // Störung, 429, wenn der Server bremst) zählt als Fehlschlag, mit Pause: Sonst fragte er
  // bei einer Störung in einem Zug nach allen, die fehlen, und nach jedem Nachsehen wieder.
  // Ans Ende der Reihe kommt sie aber nicht, sie fehlt bis zum nächsten Nachsehen: So hält
  // eine einzelne, die immer so antwortet, die anderen nicht auf, auch nicht in Chrome, das
  // den Service Worker zwischen zwei Bitten beendet (dann beginnt jede Bitte vorn).
  let wackler = 0;
  while (reihe.length) {
    const jetzt = Date.now();
    if (jetzt > schluss || jetzt < beginn) return;
    const url = reihe[0];
    if (await c.match(url)) {
      reihe.shift();
      continue;
    }
    try {
      // null: gespeichert, 'voll': geholt, aber der Speicher nimmt sie nicht, sonst der Status,
      // mit dem sie fehlt
      const fehlt = await abrufen(url, undefined, r => (r.ok ? c.put(url, r).then(() => null, () => 'voll') : r.status));
      reihe.shift();
      if (fehlt === 'voll') {
        // Ist der Speicher voll, bis zum nächsten Nachsehen nichts mehr holen: Sonst holte er je
        // Bitte fünf Aufnahmen und würfe sie weg (fünf Fehlschläge in Folge, siehe oben)
        reihe = [];
        fertig = Date.now();
        return;
      }
      if (fehlt === null || fehlt === 404) {
        if (fehlt === 404) luecke = true;
        wackler = 0;
        continue;
      }
      luecke = true;
      if (++wackler >= 5) break;
    } catch (e) {
      reihe.push(reihe.shift());
      if (++wackler >= 5) return;
    }
    await new Promise(weiter => setTimeout(weiter, 1000 * 2 ** (wackler - 1)));
  }
  // Auch wenn ein Schub so endet, kann die Reihe leer sein: Dann zählt das Nachsehen ab jetzt
  if (reihe.length) return;
  fertig = Date.now();
  if (!luecke) await c.put(marke, new Response(pruefwert));
}
// Ohne waitUntil (siehe oben); ein Schub zur Zeit, eine Bitte währenddessen fällt weg.
// Die App bittet mit 'schub', einem Namen, den ältere Service Worker nicht kennen: Die
// hielten auf 'vorladen' ein Ereignis offen, bis alles geladen war, und ein neuer Service
// Worker übernimmt erst, wenn beim alten kein Ereignis mehr offen ist. 'vorladen' kommt
// noch von einer App, die schon vor einem Update offen war.
self.addEventListener('message', e => {
  if (e.data !== 'schub' && e.data !== 'vorladen') return;
  if (!laedt) laedt = audioVorladen().catch(() => {}).finally(() => { laedt = null; });
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // Eine Aufnahme ändert unter ihrem Namen nie den Inhalt (er ist ein Prüfwert über den
  // Text): zuerst der Speicher. Sonst wartete auf langsamem Netz jede vorgeladene
  // Aufnahme auf den Server, und die App gäbe sie nach 1.5 s als stumm auf. Die App holt
  // ohne Range-Kopfzeile, darum passt die ganze gespeicherte Antwort immer.
  if (url.pathname.includes('/audio/') && url.pathname.endsWith('.mp3')) {
    e.respondWith(
      caches.open(CACHE)
        .then(c => c.match(req, { ignoreSearch: true }))
        .catch(() => undefined)
        .then(hit => hit || fetch(req).then(res => {
          if (res.ok) {
            const copy = res.clone();
            e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)));
          }
          return res;
        }, () => new Response('', { status: 504 })))   // nicht gespeichert, kein Netz: fehlt (siehe unten)
    );
    return;
  }
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) {
          const copy = res.clone();
          e.waitUntil(caches.open(CACHE).then(c => c.put(req, copy)));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => {
        if (hit) return hit;
        // Was unter audio/ nicht gespeichert ist, fehlt einfach (504). Käme hier die
        // gespeicherte Seite zurück, hielte die App sie für Ton oder für die Liste.
        if (url.pathname.includes('/audio/')) return new Response('', { status: 504 });
        return caches.match('./');
      }))
  );
});
