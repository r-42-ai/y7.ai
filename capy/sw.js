// Service Worker der Zahlenpyramiden: macht die App installierbar und
// ohne Internet spielbar. Immer zuerst das Netz, damit Änderungen sofort
// ankommen; nur wenn das nicht klappt, kommt die gespeicherte Kopie.
'use strict';

// Liefern alleAufnahmen(), uhrAufnahmen() und raetselAufnahmen(), um alle Aufnahmen zu kennen (Capy, das Lama,
// die Uhr, die Bilderrätsel), und kennung() für den Prüfwert der Marke (siehe unten)
importScripts('texte.js', 'russisch-texte.js', 'uhr-texte.js', 'raetsel-texte.js');

// Bei neuen Texten genügt es, die «Stand»-Zeile zu ändern: dann holt der neue
// Service Worker die fehlenden Aufnahmen nach, ohne alles neu zu laden.
// Wurden bestehende Aufnahmen neu gesprochen (gleiche Dateinamen, z.B. andere
// Stimme), stattdessen CACHE hochzählen, damit alte Aufnahmen verschwinden.
// Stand: Bilderrätsel, Kästchen für die Zahl jedes Bildes
const CACHE = 'capy-v1';
const FILES = [
  './',
  'texte.js',
  'russisch-texte.js',
  'russisch.js',
  'russisch.css',
  'uhr-texte.js',
  'uhr.js',
  'uhr.css',
  'raetsel-bau.js',
  'raetsel-texte.js',
  'raetsel.js',
  'raetsel.css',
  'manifest.webmanifest',
  'favicon.svg',
  'apple-touch-icon.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
];
const AUDIO = [...new Set(alleAufnahmen().concat(uhrAufnahmen(), raetselAufnahmen()).map(x => 'audio/' + x.datei + '.mp3'))];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Nur eigene, ältere Speicher aufräumen (auch die von früher unter /pyr/);
  // die anderen Apps auf y7.ai nicht anfassen
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => /^(capy|pyr)-/.test(k) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Die App bittet darum: nach dem Start, wenn ein neuer Service Worker übernimmt, wenn
// das Netz zurück ist, wenn sie wieder vorn ist, und dazu jede Dreiviertelminute, solange
// sie vorn ist. Dann holt er die Aufnahmen, die noch fehlen, in einem Schub: Nach SCHUB
// beginnt er keinen neuen Abruf mehr, und er hält dafür kein Ereignis offen (kein
// waitUntil). Ein minutenlanger Auftrag kann in Safari die Anfragen der App aufhalten
// (dann schweigen Capy und das Lama). In Schüben ist nach einer Weile trotzdem alles da,
// und wird der Service Worker dazwischen beendet, macht die nächste Bitte einfach weiter.
// Scheitert ein Abruf, kommt diese Aufnahme ans Ende der Reihe, und nach einer Pause geht
// es weiter. Erst fünf Fehlschläge in Folge heissen «kein Netz»: dann still Schluss bis
// zur nächsten Bitte. Ein Abruf, der hängt (die Verbindung schweigt, ohne zu scheitern),
// gilt nach FRIST als gescheitert: Sonst wartete jede weitere Bitte auf ihn, solange der
// Service Worker lebt, und in Safari lebt er, solange die App offen ist.
//
// Ob eine Aufnahme schon da ist, schlägt er einzeln nach (c.match), nie mit c.keys():
// Dafür liest Safari jede gespeicherte Aufnahme von der Platte, im Simulator 1.3 bis 2.5 s,
// und so lange wartet jede gespeicherte Aufnahme, die die App abspielen will: 1.2 bis 2.4 s
// statt 7 bis 12 ms (einzeln nachgeschlagen blieb es bei 3 bis 8 ms). Früher
// tat er das hier bei jeder Bitte, also jede Dreiviertelminute. Ist alles da, legt er eine
// Marke in den Speicher, mit einem Prüfwert über alle Aufnahmen: Danach genügt ein Blick
// auf die Marke. Kommen Aufnahmen dazu (neue «Stand»-Zeile), passt der Prüfwert nicht
// mehr, und er schlägt einmal alle nach. Weil die App tagelang offen bleiben kann, sieht
// er alle NACHSEHEN wieder nach: So holt er auch, was beim letzten Mal nicht kam.
const SCHUB = 25000;
const FRIST = 20000;
const NACHSEHEN = 600000;
let laedt = null;
let reihe = null; // was noch nachzuschlagen oder zu holen ist; null: von vorn anfangen
let pruefwert = null; // über alle Aufnahmen (kennung wie bei den Dateinamen)
let luecke = false; // eine Aufnahme kam nicht (kein 200): dann keine Marke
let fertig = 0; // wann die Reihe zuletzt leer war
// fetch, das aufgibt, wenn FRIST lang nichts ankommt, weder die Antwort noch ein Stück ihres
// Inhalts. Die Frist gilt fürs Schweigen, nicht für den ganzen Abruf: Über eine langsame,
// aber stetige Verbindung (64 kbit/s, ein gedrosselter Hotspot) braucht die grösste Aufnahme
// (176 KB) über 20 s; mit einer Frist für alles käme sie nie an und würde bei jeder Bitte
// zweimal fast ganz geholt und weggeworfen. Den Inhalt liest abrufen ganz, bevor lesen ihn
// bekommt (zum Speichern): Scheitert dann das Speichern, liegt es am Speicher, nicht am Netz.
// Der Abbruch beendet auch das Lesen, und die Verbindung ist wieder frei.
function abrufen(url, lesen) {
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
  return Promise.race([fetch(url, { signal: ab.signal }).then(ganz).then(lesen), frist]).finally(() => clearTimeout(uhr));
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
    const alle = AUDIO.map(ort);
    pruefwert = kennung(alle.join(' '));
    const m = await c.match(marke);
    if (m && (await m.text()) === pruefwert) {
      reihe = [];
      fertig = Date.now();
      return;
    }
    reihe = alle;
    luecke = false;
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
      const fehlt = await abrufen(url, r => (r.ok ? c.put(url, r).then(() => null, () => 'voll') : r.status));
      reihe.shift();
      if (fehlt === 'voll') {
        // Ist der Speicher voll, bis zum nächsten Nachsehen nichts mehr holen: Sonst holte er je
        // Bitte fünf Aufnahmen und würfe sie weg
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
// lasen auf 'vorladen' jedes Mal den ganzen Speicher (c.keys()), und nach einem Update
// ginge die erste Bitte der neuen App noch an den alten. 'vorladen' kommt noch von einer
// App, die schon vor einem Update offen war.
self.addEventListener('message', e => {
  if (e.data !== 'schub' && e.data !== 'vorladen') return;
  if (!laedt) laedt = audioVorladen().catch(() => {}).finally(() => { laedt = null; });
});

// waitUntil wird gleich beim Ereignis aufgerufen, nicht erst später in einem then().
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // Aufnahmen ändern sich nie (der Name ist ein Prüfwert über den Text): zuerst aus dem Speicher.
  // Fehlt eine und klappt das Netz nicht, gibt es einen Fehler, nie die Startseite statt Ton.
  if (url.pathname.includes('/audio/')) {
    const antwort = caches.match(req, { ignoreSearch: true })
      .then(hit => (hit ? { res: hit } : fetch(req).then(res => ({ res, kopie: res.ok ? res.clone() : null }))));
    e.respondWith(antwort.then(x => x.res));
    e.waitUntil(antwort.then(x => x.kopie && caches.open(CACHE).then(c => c.put(req, x.kopie))).catch(() => {}));
    return;
  }
  // Alles andere: zuerst das Netz, damit Änderungen sofort ankommen; ohne Netz die gespeicherte Kopie
  const netz = fetch(req).then(res => ({ res, kopie: res.ok ? res.clone() : null }));
  e.respondWith(netz.then(x => x.res).catch(() => caches.match(req, { ignoreSearch: true })
    .then(hit => hit || (req.mode === 'navigate' ? caches.match('./') : Response.error()))));
  e.waitUntil(netz.then(x => x.kopie && caches.open(CACHE).then(c => c.put(req, x.kopie))).catch(() => {}));
});
