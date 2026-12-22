'use strict';

/* =====================================================================
   BILDERRÄTSEL: alles, was Capy in der Rätsel-Ecke sagt, und die Bilder.
   Die Rechnerei steht in raetsel-bau.js, die Ecke in raetsel.js, das
   Aussehen in raetsel.css.

   Gesprochen wird mit Capys Stimme (wie texte.js). Ein Eintrag ist ein
   Text oder { t: 'angezeigt', s: 'gesprochen' }. Schweizer Schreibweise
   (ss), die Stimme bekommt ß über sprechtext() aus texte.js.
   Wo ein Satz schon in texte.js steht (z.B. «Schau mal:»), heisst er hier
   genau gleich: dann gibt es die Aufnahme schon.

   Rechnungen sagt Capy aus Stücken, die es schon gibt: die Zahlen 0 bis 100,
   «plus», «minus», «mal» und «gibt» (texte.js). Die Bilder nennt Capy nie
   beim Namen; die Namen hier sind für Vorleseprogramme.
   ===================================================================== */

// Capys Hilfsfunktionen aus texte.js: im Browser schon geladen, in Node von dort holen
const RZ_TX = typeof kennung === 'undefined' ? require('./texte.js') : { sprechtext, kennung, anzeigetext };

// Die Bilder, nach Thema. Ein Rätsel nimmt seine Bilder aus einem Thema.
// id: die Zeichnung in raetsel.js (BILD) · name: für Vorleseprogramme
const RAETSEL_BILDER = {
  formen: [
    { id: 'kreis', name: 'Kreis' }, { id: 'quadrat', name: 'Quadrat' }, { id: 'dreieck', name: 'Dreieck' },
    { id: 'stern', name: 'Stern' }, { id: 'herz', name: 'Herz' }, { id: 'raute', name: 'Raute' },
  ],
  fruechte: [
    { id: 'mandarine', name: 'Mandarine' }, { id: 'erdbeere', name: 'Erdbeere' }, { id: 'apfel', name: 'Apfel' },
    { id: 'banane', name: 'Banane' }, { id: 'kirschen', name: 'Kirschen' }, { id: 'birne', name: 'Birne' },
    { id: 'yuzu', name: 'Yuzu' },
  ],
  tiere: [
    { id: 'frosch', name: 'Frosch' }, { id: 'ente', name: 'Ente' }, { id: 'vogel', name: 'Vogel' },
    { id: 'schildkroete', name: 'Schildkröte' }, { id: 'schmetterling', name: 'Schmetterling' },
    { id: 'baby', name: 'Capybara-Baby' },
  ],
  sachen: [
    { id: 'ball', name: 'Ball' }, { id: 'blume', name: 'Blume' }, { id: 'pilz', name: 'Pilz' },
    { id: 'partyhut', name: 'Partyhut' }, { id: 'krone', name: 'Krone' }, { id: 'schleife', name: 'Schleife' },
  ],
};

const RAETSEL_TEXTE = {
  // Zum allerersten Mal in der Ecke
  willkommen: ['Hier gibt es Bilderrätsel! Jedes Bild ist eine Zahl. Gleiche Bilder sind immer gleich viel.'],
  // Die ersten Rätsel: wie es geht
  erste: [{ t: 'Welche Zahl gehört zum Fragezeichen? Tippe sie ein und drücke ✓.',
    s: 'Welche Zahl gehört zum Fragezeichen? Tippe sie ein und drücke auf den grünen Haken.' }],
  // Ein neues Rätsel
  start: [
    'Hier kommt ein neues Rätsel!',
    'Welche Zahl versteckt sich beim Fragezeichen?',
    'Gleiche Bilder, gleiche Zahl!',
    'Ein neues Rätsel, nur für dich!',
    'Kannst du dieses Rätsel knacken?',
    'Wie viel ist jedes Bild wohl?',
    'Fang bei der Zeile an, die du schon lösen kannst.',
    'Rätselzeit!',
  ],
  // Zum ersten Mal etwas Neues im Rätsel
  start_minus: ['In diesem Rätsel gibt es auch Minus.'],
  start_mal: ['Jetzt kommt auch Mal dazu!'],
  start_gruppe: ['Schau genau hin: Manchmal sind mehrere Bilder zusammen!'],
  start_punkt: ['Achtung: Mal rechnest du immer zuerst, dann Plus und Minus!'],
  start_gemischt: ['Diesmal stehen die Zeilen durcheinander. Wo fängst du an?'],
  // Zum ersten Mal die Kästchen unter dem Rätsel
  start_notiz: ['Unten kannst du aufschreiben, wie viel jedes Bild ist. Tipp auf ein Kästchen!'],

  // Falsch: davon leuchtet eine Zeile, bei der man anfangen kann
  falsch: [
    'Hmm, noch nicht. Fang bei der leuchtenden Zeile an!',
    'Nicht ganz. Die leuchtende Zeile hilft dir.',
    'Fast! Schau dir zuerst die leuchtende Zeile an.',
  ],
  // Falsch, obwohl schon alle Bilder eine Zahl haben: die Frage leuchtet
  falsch_frage: ['Nicht schlimm! Rechne nochmal in Ruhe.', 'Hmm, schau nochmal genau hin.'],
  // Eine Gruppe wie ein einzelnes Bild gezählt
  falsch_gruppe: ['Zähl genau: Wie viele Bilder sind es hier?'],
  // Von links nach rechts gerechnet statt zuerst Mal
  falsch_punkt: ['Achtung: Zuerst Mal, dann Plus und Minus!'],
  // Plus gerechnet, wo Minus steht (oder umgekehrt)
  falsch_zeichen: ['Schau genau, ob da Plus oder Minus steht!'],

  // Tipps: davor kommt eine Zeile mit Zahlen statt Bildern, zuerst mit «?» für das gesuchte Bild
  // («Schau mal: ? + ? = 10»), beim nächsten Tipp mit seiner Zahl («Schau mal: 5 + 5 = 10»)
  tipp_vor: ['Schau mal:', 'Tipp:'],
  // Alle Bilder haben eine Zahl: dann die Frage rechnen («Rechne: 5 + 4»)
  rechne: ['Rechne:'],
  // Nach dem dritten Fehlversuch steht die Lösung da: «5 + 4 = 9. Tippe es ein!»
  loesung_nach: ['Tippe es ein!', 'Tipp das ein!'],
  // Glühbirne und Yunas Kästchen unter dem Rätsel (je Bild ein Platz für seine Zahl).
  // Alles, was sie aufgeschrieben hat, stimmt: davor ein Lob, dann kommt der nächste Tipp
  notiz_richtig: ['Was du aufgeschrieben hast, stimmt!', 'Stimmt, gut aufgeschrieben!'],
  // Eine Zahl stimmt nicht: Ihr Kästchen wird orange, die Zeile, aus der die Zahl folgt, leuchtet
  notiz_falsch: ['Diese Zahl stimmt noch nicht. Die leuchtende Zeile hilft dir.',
    'Hier stimmt etwas noch nicht. Schau dir die leuchtende Zeile an.'],
  // Mehrere stimmen nicht
  notiz_falsch_mehr: ['Die orangen Zahlen stimmen noch nicht. Fang bei der leuchtenden Zeile an!'],
  // Lange nichts getippt
  warten: ['Brauchst du Hilfe? Tipp auf die Glühbirne!', 'Schau, wo nur ein Bild ist, das du noch nicht kennst.'],

  // Gelöst
  fertig: [
    'Rätsel gelöst!', 'Du hast es herausgefunden!', 'Geknackt! Super, Yuna!', 'Juhu, gelöst!',
    'Du bist ein Rätsel-Profi!', 'Geschafft, Yuna!', 'Super gemacht!', 'Hurra, geschafft!', 'Die Mandarine gehört dir!',
  ],
  fertig_perfekt: ['Gleich beim ersten Mal richtig!', 'Sofort gelöst! Du bist ein Rätsel-Profi.', 'Perfekt! Alles richtig!', 'Null Fehler! Spitze!'],
  // fertig_muehsam: aus texte.js
};
// Ein Bild, dessen Zahl noch fehlt, in einer gesprochenen Rechnung: «fünf plus wie viel gibt neun»
const RZ_WIEVIEL = 'wie viel';
// Was davon jubelt (für make-audio.mjs, wie LEBHAFT in texte.js)
const RAETSEL_LEBHAFT = ['willkommen', 'start', 'fertig', 'fertig_perfekt', 'notiz_richtig'];

/* =====================================================================
   AUFNAHMEN: alles, was die Rätsel-Ecke abspielen kann, mit Capys Stimme
   (wie uhrAufnahmen() in uhr-texte.js). Die Rechnungen kommen aus den
   Zahlen und Rechenwörtern von texte.js, die stehen dort.
   ===================================================================== */
function raetselAufnahmen() {
  const liste = [];
  const dazu = (e, lebhaft) => {
    const s = RZ_TX.sprechtext(e);
    const kurz = lebhaft && s.split(/\s+/).length <= 3;
    liste.push({ s, stimme: 'c', datei: RZ_TX.kennung(s), vorher: kurz ? 'Juna hat das Rätsel gelöst, und Capy ruft fröhlich:' : '',
      nachher: '', lebhaft, kurz, tempo: 1 });
  };
  for (const [name, pool] of Object.entries(RAETSEL_TEXTE)) for (const e of pool) dazu(e, RAETSEL_LEBHAFT.includes(name));
  // Ein Stück aus einer Rechnung: mit gedachten Zahlen davor und danach, wie «plus» in texte.js
  liste.push({ s: RZ_WIEVIEL, stimme: 'c', datei: RZ_TX.kennung(RZ_WIEVIEL), vorher: 'Rechne mal: fünf plus',
    nachher: 'gibt neun.', lebhaft: false, kurz: false, tempo: 1 });
  return [...new Map(liste.map(x => [x.datei, x])).values()];
}

if (typeof module !== 'undefined') {
  module.exports = { RAETSEL_BILDER, RAETSEL_TEXTE, RAETSEL_LEBHAFT, RZ_WIEVIEL, raetselAufnahmen };
}
