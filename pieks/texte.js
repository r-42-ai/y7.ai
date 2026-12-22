'use strict';

/* =====================================================================
   TEXTE
   Alles, was Pieks sagt. Jeder Satz wird mit make-audio.mjs einmal bei
   ElevenLabs vertont und liegt dann als audio/<kennung>.mp3 im Ordner.

   Ein Eintrag ist entweder ein Text, der genau so angezeigt und
   gesprochen wird, oder { t: 'angezeigt', s: 'gesprochen' }, wenn die
   Stimme etwas anderes lesen soll (Zahlen ausgeschrieben, Zeichen als
   Wort …). Ziffern in Fakten liest die Stimme über zahlenSprechen()
   automatisch als Wörter.

   Neue Sätze einfach ergänzen und danach
     node pieks/make-audio.mjs
   laufen lassen: es vertont nur, was noch fehlt.
   Schweizer Schreibweise: ss statt ß.
   ===================================================================== */

// So spricht die Stimme Neas Namen aus
const SPRECHNAME = 'Nea';

// Pieks' Freundin, das Eichhörnchen aus Frankreich (ihre Texte: franz-texte.js).
// Einzige Stelle für ihren Namen: Texte schreiben {H}. Angezeigt wird name,
// gesprochen sprich, falls die Stimme einen Namen einmal anders lesen muss.
// «Pirouette» lesen die deutschen Stimmen deutsch (Pi-ru-et-te); so geschrieben sagen
// Pieks und sie den Namen französisch. Nach Gehör ausgewählt (Hörprobe, 15.11.2026).
const HOERNCHEN = { name: 'Pirouette', sprich: 'Piruett' };

// Pieks' Freund, der Zwergotter aus Java (seine Texte: indo-texte.js). Wie beim Hörnchen
// die einzige Stelle für seinen Namen: Texte schreiben {O}, angezeigt wird name, gesprochen
// sprich. «Percik» heisst «Spritzer»; das c ist indonesisch ein «tsch», die deutschen
// Stimmen läsen es als k. Darum sagen sie «Pertschik».
const OTTER = { name: 'Percik', sprich: 'Pertschik' };

const TEXTE = {
  /* ---------- Begrüssung nach dem Aufwecken ---------- */
  aufwachen: [
    'Huch! Bin ich eingeschlafen?',
    'Oh! Ich habe gerade von Brüchen geträumt.',
    'Hmm? Ah, ich bin wach, ich bin wach!',
    'Gähn! Oh, Besuch!',
    'Was? Wer? Ach so, du bist es!',
  ],
  gruss_morgen: [
    'Guten Morgen, Nea! Ich bin noch ganz verstrubbelt. Aber rechnen geht immer.',
    'Morgen, Nea! Eigentlich gehe ich um diese Zeit schlafen. Wir Igel sind ja nachtaktiv. Aber für dich bleibe ich wach!',
    'Hoi Nea! Ein frischer Morgen, ein frisches Hirn. Los geht\'s!',
    'Guten Morgen! Ich habe schon gefrühstückt: drei Käfer und einen Regenwurm. Und du?',
    'Hoi Nea! Früh übt sich, wer ein Mathe-Profi werden will.',
    'Guten Morgen, Nea! Der Tau glitzert, die Zahlen warten.',
  ],
  gruss_tag: [
    'Hoi Nea! Schön, dass du da bist.',
    'Da bist du ja! Ich habe die Äpfel schon gezählt. Zweimal.',
    'Hoi Nea! Bereit für ein paar Rechen-Abenteuer?',
    'Hallo Nea! Ich war gerade am Dösen. Jetzt bin ich hellwach!',
    'Hey Nea! Die Lichtung hat dich vermisst. Und ich auch.',
    'Hoi Nea! Lass uns ein paar Aufgaben knacken. Wie Nüsse, nur ohne Zähne.',
    'Hallo Nea! Schön, dich zu sehen. Was rechnen wir heute?',
    'Hoi Nea! Meine Stacheln kribbeln. Das heisst: Heute wird ein guter Rechentag!',
  ],
  gruss_abend: [
    'Guten Abend, Nea! Jetzt beginnt meine Lieblingszeit. Wir Igel sind ja Nachtschwärmer.',
    'Hoi Nea! Es wird dunkel, und ich werde wach. Perfekt zum Rechnen!',
    'Guten Abend! Der Mond schaut auch schon zu.',
    'Hallo Nea! Abends rechne ich am liebsten. Da sind meine Stacheln am spitzesten.',
    'Guten Abend, Nea! Noch ein paar Aufgaben vor dem Schlafen?',
    'Hoi Nea! Die Eule hat mir schon verraten, dass du kommst.',
  ],
  gruss_nacht: [
    'Nanu, Nea! So spät noch wach? Ich bin ja ein Igel, ich darf das.',
    'Psst, Nea! Mitten in der Nacht rechnen nur Igel und echte Profis.',
    'Hoi Nea! Es ist schon spät. Vielleicht nur ein paar Aufgaben, okay?',
    'Guten Abend, Nachteule! Äh, ich meine: Nacht-Nea!',
  ],
  gruss_wieder: [
    'Nea! Da bist du ja wieder! Ich dachte schon, du machst Winterschlaf.',
    'Endlich! Ich habe dich vermisst. Die Äpfel auch.',
    'Hoi Nea! Lange nicht gesehen! Mal schauen, ob du noch alles weisst.',
    'Willkommen zurück, Nea! Ich habe in der Zwischenzeit meine Stacheln poliert.',
  ],
  gruss_serie: [
    'Hoi Nea! Schon wieder da! Du bist ja richtig fleissig.',
    'Du kommst jeden Tag! Ich bin mächtig stolz auf dich.',
    'Hoi Nea! Deine Tages-Serie wächst und wächst. Weiter so!',
    'Hallo Nea! Wieder ein Tag, wieder ein Besuch. Super!',
  ],
  gruss_winter: [
    'Hoi Nea! Eigentlich sollte ich im Winterschlaf sein. Aber Mathe ist mir wichtiger!',
    'Brrr, ist das kalt! Gut, dass Rechnen warm hält.',
  ],

  // Allererstes Öffnen: Pieks stellt sich vor
  vorstellen: [
    'Hoi Nea! Ich bin Pieks, der Mathe-Igel. Ab heute rechnen wir zusammen: Brüche, Liter und Dreisätze. Für jede richtige Antwort sammeln wir Äpfel. Und mit den Äpfeln kannst du mir in der Garderobe coole Sachen kaufen. Ich hätte gern eine Krone. Nur so als Tipp.',
  ],
  // Erstes Training: wie man eintippt
  erstes_training: [
    { t: 'Tippe die Antwort mit den Tasten ein und drücke ✓. Bei Brüchen kommst du mit der Taste «Nenner» nach unten.',
      s: 'Tippe die Antwort mit den Tasten ein und drücke auf den grünen Haken. Bei Brüchen kommst du mit der Taste Nenner nach unten.' },
  ],
  erster_besuch: ['Psst, Nea! Da kommt Besuch. Tippe das Tier an!'],

  /* ---------- Thema gewählt ---------- */
  thema_brueche: [
    'Brüche! Mein Lieblingsthema. Ich teile nämlich gern. Ausser Käfer.',
    'Brüche, super! Pizza, Kuchen und Schoggi warten schon.',
    'Auf zu den Brüchen! Zähler oben, Nenner unten. Wie bei mir: Stacheln oben, Bauch unten.',
    'Brüche knacken? Gerne! Denk dran: Am Schluss immer kürzen.',
    'Brüche! Bist du bereit, ein paar Pizzas gerecht zu teilen?',
  ],
  thema_volumen: [
    'Volumen! Jetzt wird es flüssig.',
    'Liter, Deziliter, Zentiliter, Milliliter. Ich liebe diese Treppe!',
    'Auf zu den Hohlmassen! Achte immer gut auf die Einheit.',
    'Volumen, prima! Vom vielen Rechnen bekomme ich glatt Durst.',
    'Wie viel passt in den Krug? Das finden wir heraus!',
  ],
  thema_dreisatz: [
    'Dreisätze! Drei Sätze, und du bist ein Profi.',
    'Dreisatz, mein Freund! Zuerst auf eins, dann auf die gesuchte Zahl.',
    'Dreisätze! Nimm am besten den Notizblock dazu.',
    'Auf zu den Dreisätzen! Überleg immer zuerst: Gibt mehr auch mehr, oder gibt mehr weniger?',
    'Dreisätze, super! Damit rechnen sogar die Händler auf dem Markt.',
  ],
  thema_raetsel: [
    'Bilderrätsel! Jedes Bild ist eine Zahl. Gleiche Bilder, gleiche Zahl.',
    'Rätselzeit! Such zuerst die Zeile, mit der du anfangen kannst.',
    'Bilderrätsel! Die hier sind richtig knifflig. Ich bin gespannt.',
    'Auf zu den Bilderrätseln! Denk an Punkt vor Strich.',
  ],
  // Beim ersten Bilderrätsel: wozu die Kästchen unter der Frage da sind
  rz_kaestchen: ['Unten kannst du für jedes Bild aufschreiben, welche Zahl es ist. Tipp auf ein Kästchen!'],
  thema_mix: [
    'Der Wald-Mix! Brüche, Liter und Dreisätze, alles durcheinander.',
    'Gemischt? Mutig! Ich bin gespannt, was kommt.',
    'Überraschungs-Mix! Ich weiss selbst nicht, was als Nächstes kommt.',
    'Alles gemischt, wie ein Laubhaufen im Herbst!',
  ],
  start_schwer: [
    'Schwer? Wow, du traust dich was!',
    'Stufe Schwer! Dafür gibt es extra viele Äpfel.',
    'Schwer! Meine Stacheln stellen sich vor Aufregung auf.',
  ],

  /* ---------- Neue Aufgabe (nur ab und zu) ---------- */
  neue_aufgabe: [
    'Nächste Aufgabe!', 'Weiter geht\'s!', 'Und noch eine!', 'Schau mal, die hier!',
    'Neue Aufgabe, neues Glück!', 'Lies genau, Nea!', 'Die schaffst du!', 'Ich bin gespannt!',
    'Hier kommt Nachschub!', 'Diese habe ich extra für dich ausgesucht.',
    'Mal sehen, wie schnell du die löst!', 'Packen wir es an!', 'Die hier ist ein bisschen knifflig.',
  ],

  /* ---------- Richtig ---------- */
  richtig: [
    'Super!', 'Richtig!', 'Genau!', 'Stark!', 'Klasse!', 'Perfekt!', 'Bingo!', 'Volltreffer!',
    'Stachelstark!', 'Igelitastisch!', 'Sauber gerechnet!', 'Jawohl!', 'Hervorragend!',
    'Grossartig!', 'Wunderbar!', 'Ausgezeichnet!', 'Stimmt genau!', 'Läuft bei dir!',
    'Das sitzt!', 'Mega!', 'Wow, richtig!', { t: 'Bravo!', s: 'Brawo!' },
    'Spitze! Und ich muss es wissen, ich habe siebentausend Spitzen.',
    'Richtig! Mir stehen vor Freude die Stacheln zu Berge.',
    'Genau! Du rechnest schneller, als ich mich einrollen kann.',
    'Super! Das gibt einen Apfel-Regen.',
    'Richtig! Ich mache einen Freudensprung. Na ja, einen Igel-Hüpfer.',
    'Klasse! Dein Hirn ist heute auf Hochtouren.',
    'Stark! Sogar die Eule wäre beeindruckt.',
    'Perfekt! Ich würde ja klatschen, aber meine Pfoten sind zu kurz.',
    'Genau so! Das war sauber.',
    'Bingo! Du hast den Dreh raus.',
    'Super! Da staunt sogar der Fuchs.',
    'Wow! Das ging ja wie geschmiert.',
    'Richtig! Dafür bekommst du einen Stachel-Stern.',
    'Treffer! Du bist eine echte Rechen-Rakete.',
  ],
  richtig_nachfehler: [
    'Jetzt stimmt\'s!', 'Na also! Geschafft.', 'Siehst du, du kannst es!',
    'Gut, dass du drangeblieben bist!', 'Richtig! Nicht aufgeben lohnt sich.',
    'Jetzt passt es! Fehler sind zum Lernen da.', 'Genau! Beim zweiten Anlauf geklappt.',
    'Bravo, du hast nicht aufgegeben!',
  ],
  richtig_schwer: [
    'Und das auf Stufe Schwer! Wow!',
    'Schwer? Für dich offenbar nicht!',
    'Das war eine harte Nuss. Und du hast sie geknackt!',
    'Wahnsinn, sogar die schweren schaffst du!',
    'Profi-Niveau, Nea!',
  ],
  richtig_nachloesung: [
    'Genau so geht\'s. Merk dir den Weg!',
    'Richtig! Jetzt kennst du den Trick.',
    'Gut gemacht! Beim nächsten Mal schaffst du es allein.',
  ],

  /* ---------- Falsch ---------- */
  falsch: [
    'Hmm, das stimmt noch nicht. Probier es nochmal!',
    'Nicht ganz. Du schaffst das!',
    'Fast! Schau nochmal genau hin.',
    'Das war es noch nicht. Noch ein Versuch?',
    'Ups! Rechne nochmal in Ruhe.',
    'Hmm, da hat sich ein Fehler versteckt.',
    'Noch nicht. Aber Fehler sind zum Lernen da!',
    'Nicht schlimm! Atme kurz durch und probier es nochmal.',
    'Oh, das passt nicht ganz. Nochmal!',
    'Da stimmt was nicht. Prüf deine Rechnung!',
    'Noch nicht. Ich drücke dir die Pfoten!',
    'Hmm, nochmal überlegen!',
  ],
  falsch_zweimal: [
    'Noch nicht. Tipp auf die Glühbirne, dann helfe ich dir!',
    'Hmm, knifflig. Wie wäre es mit einem Tipp?',
    'Nicht aufgeben! Die Glühbirne hat einen Tipp für dich.',
    'Fast! Probier es doch mal mit einem Tipp.',
  ],
  falsch_kuerzen: [
    'Der Wert stimmt! Aber du kannst noch kürzen.',
    'Fast perfekt! Kürze den Bruch noch.',
    'Richtig gerechnet, aber noch nicht ganz gekürzt!',
    'Gut! Jetzt noch kürzen, so weit es geht.',
  ],
  falsch_nenner_fehlt: [
    'Vergiss den Nenner nicht!',
    'Da fehlt noch die Zahl unter dem Strich.',
    'Tippe auch den Nenner ein. Mit der Taste Nenner kommst du nach unten.',
  ],
  falsch_leer: ['Zuerst eine Zahl eintippen!', 'Hoppla, das Feld ist noch leer.'],
  falsch_zaehler_fehlt: ['Oben fehlt noch der Zähler!'],
  nenner_null: ['Durch null kann man nicht teilen! Der Nenner darf nicht null sein.'],
  falsch_nenner_addiert: [
    'Achtung: Die Nenner zählst du nicht zusammen! Mach sie zuerst gleich.',
    'Hmm, Nenner plus Nenner geht nicht. Zuerst gleichnamig machen!',
    'Fast! Bei Brüchen rechnest du nur mit den Zählern, und zwar mit gleichen Nennern.',
  ],
  falsch_kehrwert: [
    'Beim Teilen durch einen Bruch nimmst du mit dem Kehrwert mal!',
    'Achtung, beim Teilen musst du den zweiten Bruch umdrehen.',
  ],
  falsch_einheit: [
    'Die Ziffern stimmen, aber nicht die Grösse! Schau, ob du eine Null oder das Komma verschoben hast.',
    'Fast! Du bist um eine Stelle verrutscht. Achte auf die Einheit.',
    'Hmm, da fehlt eine Null oder es ist eine zu viel. Prüf die Umrechnung!',
    'Achtung Einheit! Ein Liter hat zehn Deziliter, hundert Zentiliter und tausend Milliliter.',
  ],
  falsch_knapp: [
    'Ganz knapp daneben!',
    'Huch, ganz nah dran! Rechne nochmal genau.',
    'Fast! Nur ein kleines bisschen daneben.',
  ],

  /* ---------- Tipps und Lösung ---------- */
  tipp_vor: ['Tipp:', 'Pass auf:', 'Hör mal:', 'Ein kleiner Trick:'],
  tipp_schritt: [
    'Schau, ich zeige dir den ersten Schritt.',
    'Hier ist ein Schritt vom Lösungsweg.',
    'Ich verrate dir noch einen Schritt.',
  ],
  tipp_genug: ['Mehr verrate ich nicht! Den Rest schaffst du.', 'Jetzt bist du dran!'],

  /* ---------- Bilderrätsel (raetsel.js) ---------- */
  // Der Tipp zeigt, wo es weitergeht: eine Zeile, zwei oder drei, die zusammengehören
  rz_tipp_zeile: [
    'Schau dir die leuchtende Zeile an. Dort ist nur ein Bild unbekannt.',
    'In der leuchtenden Zeile fehlt dir nur noch ein Bild.',
  ],
  rz_tipp_paar: [
    'Die zwei leuchtenden Zeilen gehören zusammen. Vergleiche sie: Was ist anders?',
    'Zwei Zeilen, zwei unbekannte Bilder. Rechne die leuchtenden Zeilen miteinander!',
  ],
  rz_tipp_dreieck: [
    'Die drei leuchtenden Zeilen gehören zusammen. Zähl sie einmal alle zusammen!',
    'Drei Zeilen, drei unbekannte Bilder. Ein Trick: Zähl alle drei Zeilen zusammen.',
  ],
  // Beim zweiten Tipp an derselben Stelle schreibt Pieks die Zahl ins Kästchen
  rz_tipp_wert: [
    'Schau, so findest du die Zahl. Ich habe sie dir unten aufgeschrieben.',
    'Hier ist der Schritt dazu. Die Zahl steht jetzt in deinem Kästchen.',
  ],
  rz_tipp_frage: [
    'Jetzt kennst du alle Bilder! Rechne die letzte Zeile aus, Punkt vor Strich.',
    'Alle Bilder geknackt! Jetzt nur noch die Frage. Mal und Geteilt kommen zuerst.',
  ],
  rz_tipp_klammer: ['Jetzt kennst du alle Bilder! Rechne zuerst die Klammer, dann Punkt vor Strich.'],
  // Der Tipp sieht in die Kästchen
  rz_notiz_richtig: ['Was du aufgeschrieben hast, stimmt!', 'Deine Zahlen stimmen, gut gemacht!'],
  rz_notiz_falsch: [
    'Eine deiner Zahlen stimmt noch nicht. Die leuchtende Zeile hilft dir.',
    'Das orange Kästchen stimmt noch nicht. Schau dir die leuchtende Zeile an.',
  ],
  rz_notiz_falsch_mehr: ['Die orangen Zahlen stimmen noch nicht. Fang bei der leuchtenden Zeile an!'],
  // Eine falsche Antwort, die verrät, was passiert ist
  rz_klammer: ['Fast! Was in der Klammer steht, rechnest du zuerst.', 'Achtung, Klammer! Die kommt noch vor Punkt vor Strich.'],
  rz_punkt: ['Fast! Denk an Punkt vor Strich: Mal und Geteilt kommen zuerst.', 'Hoppla, von links nach rechts geht hier nicht. Punkt vor Strich!'],
  loesung: [
    'Schau, so geht\'s. Tippe die Lösung ein!',
    'Hier ist der Lösungsweg. Rechne mit und tippe das Ergebnis ein.',
    'Kein Problem, ich zeige es dir. Danach tippst du die Lösung ein.',
    'So rechnet man das. Jetzt du!',
    'Schau dir den Weg genau an. Dann tippe die Lösung ein.',
  ],
  warten: [
    'Brauchst du Hilfe? Tipp auf die Glühbirne!',
    'Hmm, knifflig? Nimm ruhig den Notizblock.',
    'Ich warte gemütlich. Lass dir Zeit!',
    'Lies die Aufgabe nochmal langsam durch.',
    'Zzz… Oh! Ich bin wach, ich bin wach!',
    'Kein Stress. Gute Rechnungen brauchen Zeit.',
    'Weisst du was? Zeichne dir die Aufgabe im Notizblock auf!',
  ],

  /* ---------- Stufe vorschlagen ---------- */
  vorschlag_hoch: [
    'Das ist ja viel zu leicht für dich! Willst du eine Stufe höher?',
    'Du rechnest wie ein Profi. Probieren wir die nächste Stufe?',
    'Zu einfach? Die nächste Stufe wartet auf dich!',
  ],
  vorschlag_runter: [
    'Puh, das ist knifflig. Willst du kurz eine Stufe leichter üben?',
    'Kein Problem! Wollen wir eine Stufe leichter machen? Dann klappt es bestimmt.',
  ],
  stufe_gewechselt: ['Alles klar, neue Stufe!', 'Gut, dann so!', 'Abgemacht!'],

  /* ---------- Zurück auf der Lichtung ---------- */
  lichtung: [
    'Zurück auf der Lichtung! Was als Nächstes?',
    'Pause auf der Lichtung. Willst du etwas anderes üben?',
    'Willkommen zurück! Wohin geht die Reise?',
    'Na, was üben wir jetzt?',
    'Hier sind wir wieder. Such dir etwas aus!',
  ],

  /* ---------- Belohnungen ---------- */
  fakt_vor: [
    'Wusstest du?', 'Schon gewusst?', 'Zeit für einen Fakt!', 'Hör mal:', 'Spannend:', 'Stell dir vor:',
    'Achtung, Stachel-Wissen:', 'Weisst du was?', 'Ein Fakt für dein Album:', 'Pieks weiss Bescheid:',
  ],
  tagesziel: [
    'Tagesziel geschafft! Hurra, Nea!',
    'Das Tagesziel ist erreicht! Du bist super.',
    'Tagesziel erreicht! Ab jetzt ist alles Bonus.',
    'Juhu, Tagesziel geschafft! Ich bin stolz auf dich.',
  ],
  rang_vor: ['Neuer Rang! Du bist jetzt:', 'Aufgestiegen! Ab sofort bist du:', 'Wow, ein neuer Rang:'],
  erfolg_vor: ['Neuer Erfolg!', 'Erfolg freigeschaltet!', 'Du hast einen Erfolg geholt!'],
  album_neu: ['Neu im Album!'],
  // Nach dem letzten Fakt, der zu einem Besucher noch gefehlt hat. Nie «Tier»: auch das UFO ist einer.
  fakten_voll: ['Das war der letzte Fakt dazu. Jetzt weisst du genauso viel wie ich!', 'Alle Fakten gesammelt! Du bist eine echte Expertin.'],

  /* ---------- Garderobe, Album, Erfolge ---------- */
  garderobe_auf: ['Willkommen in meiner Garderobe! Was soll ich anziehen?', 'Mode-Zeit! Such mir etwas Schönes aus.'],
  album_auf: ['Unser Sammelalbum! Wen haben wir schon entdeckt?', 'Hier sammeln wir alle Tiere und Fakten.'],
  erfolge_auf: ['Deine Erfolge! Ich bin mächtig stolz.', 'Schau, was du schon alles geschafft hast!'],
  kaufen: ['Danke, Nea! Wie sehe ich aus?', 'Juhu, etwas Neues zum Anziehen!', 'Ich fühle mich wie ein neuer Igel!', 'Schick, oder?'],
  zu_teuer: [
    'Dafür brauchen wir noch ein paar Äpfel. Weiter rechnen!',
    'Noch nicht genug Äpfel. Aber bald!',
    'Spar noch ein bisschen. Jede Aufgabe bringt Äpfel!',
  ],
  ausziehen: ['Ab in den Schrank damit.', 'Gut, dann eben ohne.'],

  /* ---------- Pieks antippen ---------- */
  kitzeln: [
    'Hihi, das kitzelt!', 'Hey, nicht so stürmisch!', 'Achtung, ich pieks dich!', 'Huch!',
    'Hihi! Hör auf!', 'Ich bin kitzlig, das weiss doch jeder!', 'Noch einmal, und ich rolle mich ein!',
    'Hehe, gleich mache ich eine Kugel.', 'Hallo? Ich arbeite hier!', 'Stups mich nicht, rechne lieber!',
  ],
  einrollen: ['So, jetzt bin ich eine Kugel. Zufrieden?'],
  ausrollen: ['Na gut, ich komme wieder raus.'],

  notiz_auf: ['Kritzle ruhig drauf los!', 'Der Notizblock ist offen. Rechne mit!'],
  stimme_an: ['Ich lese dir wieder vor!'],
};

// Lob für Serien: genau bei diesen Zahlen richtig hintereinander
const SERIE = {
  3: 'Drei richtig hintereinander!',
  5: 'Fünf richtig in Folge! Dafür gibt es Bonus-Äpfel!',
  10: 'Zehn in Folge! Unglaublich, Nea!',
  15: 'Fünfzehn am Stück! Bist du ein Rechen-Roboter?',
  20: 'Zwanzig in Folge! Das schafft nicht mal die Eule.',
  25: 'Fünfundzwanzig! Ich muss mich kurz setzen. Ach, ich sitze ja schon.',
  30: 'Dreissig in Folge! Du bist eine Legende!',
  40: 'Vierzig! Ich bin sprachlos. Fast.',
  50: 'Fünfzig in Folge! Ich rolle mich vor Ehrfurcht ein!',
};

/* =====================================================================
   TIPPS: Schlüssel wie in aufgaben.js (hint)
   ===================================================================== */
const TIPPS = {
  addSame: 'Gleiche Nenner: Zähle nur die Zähler zusammen, der Nenner bleibt gleich.',
  subSame: 'Gleiche Nenner: Rechne nur mit den Zählern, der Nenner bleibt gleich.',
  addDiff: 'Verschiedene Nenner: Mach die Brüche zuerst gleichnamig. Suche dazu eine Zahl, in der beide Nenner aufgehen.',
  subDiff: 'Verschiedene Nenner: Mach die Brüche zuerst gleichnamig. Dann ziehst du die Zähler voneinander ab.',
  mulFrac: 'Mal rechnen ist bei Brüchen einfach: Zähler mal Zähler und Nenner mal Nenner.',
  divFrac: 'Durch einen Bruch teilen heisst: mit seinem Kehrwert malnehmen. Dreh den zweiten Bruch einfach um!',
  mixedAdd: 'Verwandle die gemischte Zahl zuerst in einen unechten Bruch: Ganze mal Nenner, plus Zähler.',
  mixedSub: 'Verwandle die gemischte Zahl zuerst in einen unechten Bruch: Ganze mal Nenner, plus Zähler.',
  simplifyFrac: 'Suche eine Zahl, durch die du Zähler und Nenner beide teilen kannst. Wiederhole das, bis es nicht mehr geht.',
  mulFracWhole: 'Bei Zahl mal Bruch nimmst du nur den Zähler mal. Der Nenner bleibt.',
  fracOfNumber: 'Teile die Zahl zuerst durch den Nenner. Dann nimmst du das Ergebnis mal den Zähler.',
  bruchText: 'Überlege: Was ist das Ganze? Der Nenner sagt, in wie viele Teile es geteilt ist, der Zähler, wie viele Teile gemeint sind. Und am Schluss kürzen!',
  bruchMenge: 'Rechne zuerst einen Teil aus: die Menge geteilt durch den Nenner. Dann rechnest du weiter mit dem Zähler.',
  vGleich: 'Gleiche Einheiten: Du kannst direkt rechnen, die Einheit bleibt gleich.',
  vMisch: 'Verschiedene Einheiten: Rechne zuerst alles in die Einheit der Antwort um.',
  vMal: 'Die Einheit bleibt gleich. Rechne einfach mit der Zahl.',
  vUmrechnen: { t: 'Die Liter-Treppe: 1 hl = 100 l, 1 l = 10 dl, 1 dl = 10 cl, 1 cl = 10 ml. Nach unten wird die Zahl grösser.',
    s: 'Die Liter-Treppe: Ein Hektoliter sind hundert Liter. Ein Liter sind zehn Deziliter. Ein Deziliter sind zehn Zentiliter. Ein Zentiliter sind zehn Milliliter. Nach unten wird die Zahl grösser.' },
  volumenText: { t: 'Rechne zuerst alles in die Einheit der Antwort um. 1 l = 10 dl = 100 cl = 1000 ml.',
    s: 'Rechne zuerst alles in die Einheit der Antwort um. Ein Liter sind zehn Deziliter, hundert Zentiliter oder tausend Milliliter.' },
  HD: { t: 'Rechne zuerst auf 1 herunter (÷), dann auf die gesuchte Anzahl hoch (·).',
    s: 'Rechne zuerst auf eins herunter, also teilen. Dann rechnest du auf die gesuchte Anzahl hoch, also mal.' },
  HI: { t: 'Umgekehrter Dreisatz: Mehr bedeutet hier weniger! Rechne zuerst das Ganze aus (Anzahl · Wert) und teile dann.',
    s: 'Umgekehrter Dreisatz: Mehr bedeutet hier weniger! Rechne zuerst das Ganze aus, also Anzahl mal Wert, und teile dann.' },
  HDF: { t: 'Rechne zuerst auf 1 ganze Einheit. Durch einen Bruch teilen heisst: mit dem Kehrwert malnehmen.',
    s: 'Rechne zuerst auf eine ganze Einheit. Durch einen Bruch teilen heisst: mit dem Kehrwert malnehmen.' },
  HZD: { t: 'Zusammengesetzter Dreisatz: Gehe Schritt für Schritt und rechne immer zuerst auf 1 herunter.',
    s: 'Zusammengesetzter Dreisatz: Gehe Schritt für Schritt und rechne immer zuerst auf eins herunter.' },
  zusammen_teilen: 'Zuerst alles zusammenzählen, dann durch die Anzahl teilen.',
  menge_tage: { t: 'Menge ÷ Anzahl Tage.', s: 'Rechne die Menge geteilt durch die Anzahl Tage.' },
  menge_gefaesse: { t: 'Menge ÷ Anzahl Gefässe.', s: 'Rechne die Menge geteilt durch die Anzahl Gefässe.' },
  menge_faesser: { t: 'Menge ÷ Anzahl Fässer.', s: 'Rechne die Menge geteilt durch die Anzahl Fässer.' },
  laenge_stuecke: { t: 'Länge ÷ Anzahl Stücke.', s: 'Rechne die Länge geteilt durch die Anzahl Stücke.' },
  menge_becher: { t: 'Gesamtmenge ÷ Anzahl Becher.', s: 'Rechne die ganze Menge geteilt durch die Anzahl Becher.' },
  anteil_pizzen: { t: 'Anteil = Anzahl Pizzen ÷ Anzahl Kinder.', s: 'Der Anteil ist: Anzahl Pizzen geteilt durch Anzahl Kinder.' },
  hl100: { t: '100 l = 1 hl.', s: 'Hundert Liter sind ein Hektoliter.' },
  hl1000dl: { t: '1 hl = 100 l = 1000 dl.', s: 'Ein Hektoliter sind hundert Liter, und das sind tausend Deziliter.' },
};

/* =====================================================================
   BESUCHER: Wer über die Lichtung zieht. Zeichnungen in grafik.js.
     spur     boden (läuft unten) · himmel (fliegt oben) · huegel (Maulwurf)
     zeit     wann er kommt: ['morgen','tag','abend','nacht'] (fehlt = immer)
     monate   in welchen Monaten (1 = Januar; fehlt = das ganze Jahr)
     selten   kommt nur ab und zu
     aepfel   Belohnung beim ersten Entdecken
     saetze   Sprüche: mit dem ersten stellt Pieks das Tier vor, danach kommt nur ab und zu einer
     fakten   was er sonst beim Antippen erzählt, bei jedem Tipp einen anderen (naechsterTierFakt in
              app.js). Dazu kommen die Fakten aus fakten.js mit tier: '…'. Mindestens zehn je Besucher,
              mehr für die, die auch im Winter da sind: Dann kommen nur wenige, jeder dafür oft.
              Neue hinten anhängen: Die ersten zwei gelten in einem alten Stand als erzählt (laden()).
   ===================================================================== */
const BESUCHER = {
  fuchs: { name: 'Fuchs', spur: 'boden', aepfel: 5,
    saetze: ['Ein Fuchs! Keine Sorge, wir Igel sind ihm zu pieksig.', 'Der Fuchs macht einen Mäusesprung!'],
    fakten: ['Füchse leben nicht nur im Wald. Auch mitten in Städten wie Zürich wohnen ziemlich viele.',
      'Ein Fuchs kann bis zu 50 Kilometer pro Stunde schnell rennen.',
      'Fuchskinder heissen Welpen. Sie kommen im Frühling in einem Bau unter der Erde zur Welt.',
      'Neugeborene Füchse sind gar nicht rot. Ihr erstes Fell ist wollig und graubraun.',
      'Füchse machen rund zwanzig verschiedene Laute. Im Winter klingen ihre heiseren Schreie nachts richtig gruselig.',
      'Füchse fressen fast alles: Mäuse, Regenwürmer, Käfer und im Herbst auch Beeren.',
      'Im Licht einer Taschenlampe leuchten Fuchsaugen. Eine Schicht hinten im Auge wirft das Licht zurück.',
      'Füchse graben ihren Bau nicht immer selbst. Manchmal ziehen sie einfach bei einem Dachs ein.',
      'Trabt ein Fuchs durch den Schnee, liegen seine Spuren hintereinander wie auf einer Schnur. Jäger sagen dann: Der Fuchs schnürt.',
      'Unter dem dicken Winterfell ist ein Fuchs ganz schön schlank. Er wiegt nur etwa 6 Kilogramm, kaum mehr als eine grosse Katze.',
      'Hat ein Fuchs zu viel Futter, vergräbt er den Rest. Er merkt sich das Versteck genau und findet es später meistens wieder.',
      'Der Rotfuchs lebt fast auf der ganzen Nordhalbkugel, von Kanada über die Schweiz bis nach Japan.',
      'Die meisten Polarfüchse wechseln ihre Farbe. Im Sommer sind sie braun, im Winter schneeweiss.',
      'Der Fennek ist der kleinste Fuchs der Welt. Über seine riesigen Ohren gibt er in der Wüste Wärme ab.',
      'Füchse können klettern. In der Stadt sonnen sie sich manchmal sogar auf einem Schuppendach.',
      'Forscher haben fast 600 Mäusesprünge von Füchsen beobachtet. Im hohen Gras und im Schnee klappte es am besten, wenn der Fuchs nach Nordosten sprang.',
      'Der Fuchs gehört zur Familie der Hunde. Aber seine Pupillen werden bei hellem Licht zu schmalen Schlitzen, wie bei einer Katze.',
      'Fuchseltern kümmern sich zusammen um ihre Welpen. In den ersten Wochen bleibt die Mutter im Bau, und der Vater bringt ihr das Futter.',
      'In alten Geschichten heisst der Fuchs Reineke. Dort ist er immer der schlaue Trickser.'] },
  eichhoernchen: { name: 'Eichhörnchen', spur: 'boden', zeit: ['morgen', 'tag', 'abend'], aepfel: 5,
    saetze: ['Das Eichhörnchen sucht seine Nüsse. Es hat schon wieder vergessen, wo sie sind!', 'Schau, wie flink es ist!'],
    fakten: ['Eichhörnchen bauen hoch oben in den Bäumen kugelrunde Nester aus Zweigen. Diese Nester heissen Kobel.',
      'Beim Springen von Ast zu Ast hält das Eichhörnchen mit seinem buschigen Schwanz das Gleichgewicht.',
      'Rote, braune und fast schwarze Eichhörnchen gehören alle zur gleichen Art.',
      'Eichhörnchen halten keinen Winterschlaf. Bei Kälte bleiben sie lange im Nest, aber zwischendurch holen sie sich ihre versteckten Nüsse.',
      'Von Baum zu Baum springt ein Eichhörnchen oft mehrere Meter weit.',
      'Seine Vorräte findet das Eichhörnchen sogar unter dem Schnee. Es riecht sie einfach.',
      'Ein Eichhörnchen wiegt nur etwa 300 Gramm, so viel wie zwei Äpfel. Ich bringe locker das Dreifache auf die Waage!',
      'Im Winter wachsen dem Eichhörnchen lange Haarpinsel an den Ohren. Im Sommer sind sie fast ganz weg.',
      'Eine Haselnuss öffnet ein Eichhörnchen in wenigen Sekunden. Zuerst nagt es ein kleines Loch hinein, dann knackt es die Schale auf.',
      'Ein Eichhörnchen hat meistens mehrere Nester. Wird es in einem ungemütlich, zieht es einfach um.',
      'Neugeborene Eichhörnchen sind nackt und blind. Erst nach etwa einem Monat machen sie die Augen auf.',
      'Liegen unter einer Fichte lauter abgenagte Zapfen, war wahrscheinlich ein Eichhörnchen da. Es holt sich die Samen zwischen den Schuppen heraus.',
      'Mit seinen spitzen Krallen hält sich das Eichhörnchen an der Rinde fest. So rennt es senkrecht den Stamm hinauf.',
      'Eichhörnchen haben an jeder Vorderpfote vier Finger und an jeder Hinterpfote fünf Zehen. Zusammen sind das 18.',
      'Beim Schlafen deckt sich das Eichhörnchen mit seinem eigenen Schwanz zu.',
      'Amerikanische Grauhörnchen tun manchmal nur so, als würden sie eine Nuss vergraben. So legen sie Diebe herein.',
      'Gleithörnchen haben eine Haut zwischen Vorderbeinen und Hinterbeinen. Damit segeln sie von Baum zu Baum.',
      'Auch das Murmeltier in den Schweizer Bergen gehört zur Familie der Hörnchen.',
      'Eichhörnchen fressen nicht nur Nüsse. Sie mögen auch Samen, Knospen, Beeren und sogar Pilze.'] },
  dachs: { name: 'Dachs', spur: 'boden', zeit: ['abend', 'nacht'], aepfel: 5,
    saetze: ['Herr Dachs! Er gräbt die besten Höhlen im ganzen Wald.', 'Der Dachs ist ein Ordnungs-Fan. Er wechselt sogar sein Bett aus Laub!'],
    fakten: ['Dachse polstern ihren Bau mit Gras und Laub und tauschen die Polster regelmässig aus.',
      'Manche Dachsbauten werden von vielen Dachs-Generationen bewohnt und sind über hundert Jahre alt.',
      'Dachse gehören zu den Mardern, genau wie Fischotter und Wiesel.',
      'Im Herbst frisst sich ein Dachs eine dicke Fettschicht an. Im Winter verschläft er dann viele Tage in seinem Bau.',
      'Am liebsten fressen Dachse Regenwürmer. In einer einzigen Nacht können es über hundert sein. Da bekomme ich glatt Hunger!',
      'Ein grosser Dachsbau kann zwanzig Eingänge und mehr haben. Da verläuft man sich leicht.',
      'Der Dachs tritt beim Laufen mit der ganzen Fusssohle auf, genau wie ein Bär. Und genau wie du!',
      'Das schwarz-weisse Gesicht des Dachses ist wahrscheinlich eine Warnung. Es sagt: Mit mir ist nicht zu spassen!',
      'Dachsbabys kommen am Ende des Winters zur Welt. Tief unten im warmen Bau merken sie vom Schnee gar nichts.',
      'Dachse sind fast nur nachts unterwegs. Darum sieht man sie so selten, obwohl es bei uns ziemlich viele gibt.',
      'Unter uns: Vor dem Dachs habe ich Respekt. Er ist einer der wenigen, die sogar einen eingerollten Igel aufbekommen.',
      'An den Vorderpfoten hat der Dachs lange, starke Krallen. Damit gräbt er Gänge, die zusammen über hundert Meter lang sein können.',
      'Dachse leben oft als Familie zusammen. So eine Gruppe nennt man Clan.',
      'Der Honigdachs aus Afrika ist berühmt für seinen Mut. Er legt sich sogar mit Löwen an.',
      'Dachse riechen viel besser, als sie sehen. Mit der Nase finden sie Würmer, Käfer und Wurzeln im Boden.',
      'In alten Fabeln hat der Dachs einen eigenen Namen: Er heisst Grimbart.',
      'Der Dackel heisst eigentlich Dachshund. Früher kroch er bei der Jagd in Dachsbauten hinein.',
      'Manchmal wohnen Dachs und Fuchs im gleichen Bau. Platz genug gibt es ja.',
      'Dachse graben sogar Wespennester aus, um an die Larven zu kommen. Ihr dickes Fell schützt sie vor vielen Stichen.'] },
  schnecke: { name: 'Weinbergschnecke', spur: 'boden', tempo: 0.12, monate: [3, 4, 5, 6, 7, 8, 9, 10], aepfel: 5,
    saetze: ['Die Schnecke ist schon seit Montag unterwegs.', 'Nur keine Eile, liebe Schnecke!'],
    fakten: ['Eine Weinbergschnecke schafft in einer Stunde nur wenige Meter.',
      'Schnecken haben auf ihrer Zunge tausende winzige Zähnchen. Damit raspeln sie Blätter ab.',
      'Dank ihrem Schleim kriecht eine Schnecke sogar über eine scharfe Kante, ohne sich zu verletzen.',
      'Im Winter macht die Weinbergschnecke ihr Haus mit einem Kalkdeckel zu und schläft bis zum Frühling.',
      'Weinbergschnecken sind Zwitter: Jede ist Männchen und Weibchen zugleich.',
      'Ihre Eier legt die Weinbergschnecke in ein selbst gegrabenes Erdloch, oft 40 bis 60 Stück auf einmal.',
      'In der Natur werden Weinbergschnecken etwa 8 Jahre alt, in Menschenobhut sogar 20 Jahre und mehr.',
      'Das Schneckenhaus wächst mit. Am Rand baut die Schnecke immer wieder ein Stückchen Kalk an.',
      'Fast alle Häuser der Weinbergschnecken drehen sich nach rechts. Dreht sich eines nach links, nennt man die Schnecke Schneckenkönig.',
      'An den Spitzen der langen Fühler hat die Schnecke winzige Augen. Berührt sie etwas, zieht sie die Fühler schnell ein.'] },
  igelkind: { name: 'Igel-Cousin Stups', spur: 'boden', aepfel: 5,
    saetze: ['Mein kleiner Cousin Stups! Hallo, Stups!', 'Stups übt Einrollen. Das klappt schon ganz gut.'],
    fakten: ['Junge Igel verlassen ihre Mama schon nach etwa sechs Wochen und gehen dann allein auf Käferjagd.',
      'Ein junger Igel sollte vor dem Winter mindestens 500 Gramm wiegen. Sonst reicht sein Fett nicht für den Winterschlaf.'] },
  maus: { name: 'Waldmaus', spur: 'boden', aepfel: 5,
    saetze: ['Eine Maus! Schnell wie der Blitz.', 'Piep! Die Maus hat es eilig.'],
    fakten: ['Die Nagezähne einer Maus wachsen ihr ganzes Leben lang. Durch das Nagen bleiben sie kurz.',
      'Eine Maus kann sich durch ein Loch quetschen, das nur so dick ist wie ein Bleistift.',
      'Waldmäuse sind fast nur nachts unterwegs. Darum haben sie so grosse Augen und Ohren. Für dich kommt unsere sogar am Tag!',
      'Packt ein Feind die Waldmaus am Schwanz, kann sie ein Stück der Haut abstreifen und davonflitzen.',
      'Hausmäuse können im Jahr bis zu zehn Mal Junge bekommen. Kein Wunder, dass es so viele von ihnen gibt!',
      'Mäusemännchen singen den Weibchen Lieder vor. Wir hören davon nichts, denn die Töne sind viel zu hoch für unsere Ohren.',
      'Die Zwergmaus flicht aus Gras ein kugelrundes Nest und hängt es hoch oben an die Halme.',
      'Die Zwergmaus ist das kleinste Nagetier Europas. Sie wiegt nur etwa 6 Gramm, weniger als ein Zweifränkler.',
      'Mit den langen Tasthaaren im Gesicht findet sich eine Maus auch im stockdunklen Gang zurecht.',
      'Waldmäuse legen sich aus Blättern und Zweigen kleine Wegweiser. So finden sie sich auf einem Feld besser zurecht.',
      'In ihren Gängen lagern Waldmäuse Eicheln, Nüsse und Samen. So kommen sie gut durch den Winter.',
      'Das Herz einer Maus schlägt etwa 600 Mal pro Minute. Deines schafft in Ruhe ungefähr 80.',
      'Mäuse sind gar keine grossen Käsefans. Körner, Nüsse und Süsses mögen sie meistens viel lieber.',
      'Mäuse sind sehr sauber. Sie putzen sich jeden Tag lange, vom Kopf bis zur Schwanzspitze.',
      'Eine neugeborene Maus ist nackt und rosa und etwa so gross wie ein Gummibärchen.',
      'Rotes Licht können Mäuse kaum sehen. Darum beobachten Forscher sie nachts mit roten Lampen.',
      'Waldmäuse klettern richtig gut. Manchmal ziehen sie sogar in einen leeren Nistkasten für Vögel ein.',
      'Die Haselmaus ist gar keine Maus, sondern eine kleine Verwandte des Siebenschläfers.',
      'Auch die Spitzmaus ist keine Maus. Sie ist mit dem Maulwurf verwandt, und mit mir!',
      'Mäuse waren schon auf der Raumstation ISS. Forscher wollten wissen, was die Schwerelosigkeit mit ihrem Körper macht.'] },
  frosch: { name: 'Grasfrosch', spur: 'boden', monate: [3, 4, 5, 6, 7, 8, 9, 10], aepfel: 5,
    saetze: ['Hops! Der Frosch springt davon.', 'Quaak! Ein Frosch auf der Wiese.'],
    fakten: ['Frösche trinken nicht mit dem Mund. Sie nehmen Wasser durch die Haut auf.',
      'Viele Grasfrösche verbringen den Winter im Schlamm am Grund eines Teichs.',
      'Ein Grasfroschweibchen legt im Frühling bis zu 4000 Eier auf einmal. Sie schwimmen als grosser Klumpen im Wasser und heissen Laich.',
      'Frösche sehen zuerst gar nicht aus wie Frösche. Aus dem Ei schlüpft eine Kaulquappe, und erst später wachsen ihr Beine.',
      'Beim Schlucken zieht ein Frosch seine Augen in den Kopf hinein. So drückt er das Futter in den Hals.',
      'Kaulquappen atmen mit Kiemen wie Fische. Frösche atmen mit Lungen und sogar durch die Haut.',
      'Frösche häuten sich immer wieder, und die alte Haut fressen sie meistens gleich auf. Igitt, das ist sogar mir zu viel!',
      'In Russland setzten Leute früher einen Frosch in die Milch, damit sie frisch blieb. Seine Haut wirkt gegen Bakterien. Bitte nicht nachmachen!',
      'Grasfrösche quaken gar nicht laut. Sie knurren nur leise, manchmal sogar unter Wasser.',
      'In Nordamerika gibt es Frösche, die im Winter halb einfrieren und im Frühling wieder auftauen.'] },
  kaefer: { name: 'Hirschkäfer', spur: 'boden', zeit: ['tag', 'abend'], monate: [5, 6, 7, 8, 9, 10], aepfel: 5,
    saetze: ['Mmmh, ein Käfer! Äh, ich meine: Hallo, Herr Käfer!', 'Keine Sorge, Herr Käfer, ich habe schon gegessen.'],
    fakten: ['Das Geweih eines Hirschkäfer-Männchens ist eigentlich ein riesiger Kiefer. Damit ringen die Männchen miteinander.',
      'Hirschkäfer brauchen altes, totes Holz. Weil es davon wenig gibt, sind sie in der Schweiz selten geworden.',
      'Hirschkäfer können fliegen. An warmen Sommerabenden brummen die Männchen durch die Luft und suchen ein Weibchen.',
      'Käfer haben vier Flügel. Die zwei harten Deckflügel schützen die zarten Flügel darunter wie ein Panzer.',
      'Etwa jede vierte bekannte Tierart ist ein Käfer. Fast 400\'000 Käferarten haben Forscher schon beschrieben.',
      'Hirschkäfer trinken am liebsten Baumsaft. Den schlecken sie an alten Eichen auf.',
      'Ein grosses Hirschkäfermännchen wird mit seinem Geweih rund 8 Zentimeter lang.'] },
  maulwurf: { name: 'Maulwurf', spur: 'huegel', aepfel: 5,
    saetze: ['Huch, der Maulwurf! Er sieht fast nichts, aber er riecht super.', 'Hallo, Maulwurf! Schöner Hügel!'],
    fakten: ['Maulwürfe graben mit ihren schaufelartigen Händen lange Tunnel. Dort fangen sie vor allem Regenwürmer.',
      'Maulwürfe sehen fast nichts. Dafür spüren sie mit Nase und Tasthaaren jede kleine Bewegung.',
      'Für den Winter legen Maulwürfe Vorratskammern mit Hunderten Regenwürmern an. Darauf bin ich richtig neidisch.',
      'Das Fell des Maulwurfs lässt sich in jede Richtung streichen. So flitzt er vorwärts und rückwärts durch seinen Gang.',
      'Unter einer Wiese kann ein einziger Maulwurf über hundert Meter Tunnel haben.',
      'Maulwurfshügel bestehen aus der Erde, die beim Graben übrig bleibt. Sie ist schön locker, perfekt zum Blumenpflanzen.',
      'Jeden Tag frisst ein Maulwurf mindestens die Hälfte seines eigenen Gewichts.',
      'Maulwürfe arbeiten in Schichten. Etwa vier Stunden graben und fressen sie, dann ruhen sie sich ungefähr vier Stunden aus.',
      'Winterschlaf hält der Maulwurf nicht. Wird es kalt, gräbt er einfach tiefer, dort gefriert der Boden nicht.',
      'Im Winter schrumpft das Gehirn des Maulwurfs um etwa ein Zehntel. So spart er Energie, wenn es kalt ist und es wenig zu fressen gibt.',
      'Der Maulwurf wirft nicht mit dem Maul. Sein Name kommt von einem alten Wort für Erde: Er ist der Erdwerfer.',
      'Der Sternmull ist ein Maulwurf aus Nordamerika mit einer Nase wie ein Stern. Damit findet und frisst er seine Beute in etwa einer Viertelsekunde.',
      'Maulwürfe sind Einzelgänger. Treffen sich zwei im gleichen Tunnel, gibt es meistens Streit.',
      'Maulwürfe können erstaunlich gut schwimmen. Ihre Schaufelhände sind dabei wie kleine Paddel.',
      'Ein Maulwurf wiegt ungefähr 100 Gramm, so viel wie eine Tafel Schokolade.',
      'Maulwürfe haben keine Ohrmuscheln. So kann beim Graben keine Erde daran hängen bleiben.',
      'Maulwürfe fressen viele Larven und lockern den Boden auf. Für eine Wiese sind sie also ziemlich nützlich.',
      'Der kleine Maulwurf aus dem Trickfilm war sogar im Weltall. Ein Astronaut nahm 2011 eine Plüschfigur von ihm mit.',
      'Maulwürfe in Nordamerika riechen in Stereo, hat ein Forscher entdeckt. Ihre zwei Nasenlöcher verraten ihnen, ob der Wurm links oder rechts liegt.'] },
  eule: { name: 'Waldohreule', spur: 'himmel', zeit: ['abend', 'nacht'], aepfel: 8,
    saetze: ['Huhu! Die Eule ist wach. Genau wie ich!', 'Schau, wie weit sie ihren Kopf drehen kann!'],
    fakten: ['Die Federohren der Waldohreule sind gar keine Ohren, sondern nur Federbüschel.',
      'Bei vielen Eulen sitzen die Ohren nicht gleich hoch am Kopf. So hören sie ganz genau, woher ein Geräusch kommt.',
      'Der Uhu ist die grösste Eule Europas. Er lebt auch in der Schweiz und misst mit offenen Flügeln über eineinhalb Meter.',
      'Der Sperlingskauz ist die kleinste Eule Europas. Er ist nur wenig grösser als ein Spatz.',
      'Eulen sehen im Dunkeln besser als wir. Ihre riesigen Augen fangen auch das kleinste bisschen Licht ein.',
      'Eulenaugen sind keine Kugeln, sondern eher Röhren. Sie sitzen ganz fest im Kopf.',
      'Im Winter schlafen Waldohreulen am Tag gern in Gruppen. Manchmal sitzen mehr als ein Dutzend auf demselben Baum.',
      'Waldohreulen bauen kein eigenes Nest. Sie ziehen einfach in ein altes Krähennest ein.',
      'Junge Waldohreulen klettern aus dem Nest, bevor sie fliegen können. Dann sitzen sie auf den Ästen und rufen laut nach Futter.',
      'Eulen haben an jedem Auge drei Lider. Das dritte wischt den Staub weg, fast wie ein Scheibenwischer.',
      'Bei den meisten Eulen sind die Weibchen grösser als die Männchen.',
      'Für die alten Griechen war die Eule das Zeichen für Klugheit. Darum ist sie heute auf der griechischen Euromünze.',
      'Eine Zehe können Eulen nach vorne und nach hinten drehen. So halten sie ihre Beute besonders gut fest.',
      'Auf der Welt gibt es über 200 Arten von Eulen.',
      'Das runde Gesicht einer Eule wirkt wie eine Satellitenschüssel. Die Federn lenken jedes Geräusch zu den Ohren.',
      'Der Ruf der Waldohreule ist ganz einfach: ein dumpfes Huh, alle paar Sekunden.',
      'Nicht alle Eulen jagen in der Nacht. Der Sperlingskauz ist in der Dämmerung und am Tag unterwegs. Nachts schläft er meistens.',
      'Fühlt sich die Waldohreule bedroht, macht sie sich ganz lang und schmal. Dann sieht sie aus wie ein Stück Ast.'] },
  fledermaus: { name: 'Fledermaus', spur: 'himmel', zeit: ['abend', 'nacht'], monate: [3, 4, 5, 6, 7, 8, 9, 10], aepfel: 8,
    saetze: ['Eine Fledermaus! Sie jagt Mücken im Dunkeln.', 'Hui, die Fledermaus fliegt einen Looping!'],
    fakten: ['Fledermäuse schlafen kopfüber hängend. Zum Losfliegen lassen sie sich einfach fallen.',
      'Eine kleine Zwergfledermaus kann in einer einzigen Nacht hunderte Mücken fangen.',
      'Beim Fliegen schlägt das Herz einer Fledermaus über 800 Mal pro Minute. Im Winterschlaf sind es nur noch ganz wenige Schläge.',
      'Eine Zwergfledermaus ist so klein, dass sie in eine Streichholzschachtel passt.',
      'Fledermäuse fliegen mit den Händen. Ihre Flügel sind eine dünne Haut zwischen ganz langen Fingern.',
      'Viele Fledermäuse wohnen bei uns im Dachstock oder hinter Fensterläden. Sie knabbern nichts an und machen nichts kaputt.',
      'Im Sommer bilden Fledermausmütter eine Wochenstube. Dort kuscheln sich die Babys aneinander, während die Mütter jagen.',
      'Manche Fledermäuse werden über 30 Jahre alt. Für ein so kleines Tier ist das unglaublich alt.'] },
  rotkehlchen: { name: 'Rotkehlchen', spur: 'himmel', zeit: ['morgen', 'tag', 'abend'], aepfel: 5,
    saetze: ['Ein Rotkehlchen! Es singt sogar im Winter.', 'Piep, piep! Hallo, kleiner Vogel!'],
    fakten: ['Rotkehlchen singen auch im Winter. Damit zeigen sie: Das hier ist mein Revier!',
      'Rotkehlchen folgen manchmal Leuten, die im Garten graben. Da kommen nämlich leckere Würmer zum Vorschein.',
      'Ein Rotkehlchen wiegt nur etwa 16 Gramm, wenig mehr als ein Fünfliber.',
      'Bei den Rotkehlchen singen im Herbst und Winter auch die Weibchen. Bei vielen anderen Singvögeln hört man fast nur die Männchen.',
      'Männchen und Weibchen haben beide die orangerote Brust. Junge Rotkehlchen sind zuerst braun gefleckt.',
      'In der Stadt singen Rotkehlchen manchmal mitten in der Nacht, wohl weil es am Tag so laut ist.',
      'Rotkehlchen können das Magnetfeld der Erde spüren. Bei ihnen haben Forscher diesen inneren Kompass zuerst entdeckt.',
      'Im Herbst fliegen die meisten Schweizer Rotkehlchen in den Süden. Nur wenige bleiben das ganze Jahr bei uns.',
      'Rotkehlchen bauen ihr Nest gern nahe am Boden, zwischen Wurzeln oder in einer Mauernische.',
      'Morgens ist das Rotkehlchen einer der ersten Sänger und abends einer der letzten.',
      'Bei Kälte plustert sich das Rotkehlchen auf. Zwischen den Federn bleibt warme Luft, wie in einer Daunenjacke.',
      'In England ist das Rotkehlchen ein Weihnachtsvogel. Man sieht es dort auf ganz vielen Weihnachtskarten.',
      'Rotkehlchen sehen niedlich aus, aber ihr Revier verteidigen sie mutig. Manchmal kämpfen sie sogar gegen ihr eigenes Spiegelbild!',
      'Im Jahr 2021 durften in Deutschland alle den Vogel des Jahres wählen. Gewonnen hat das Rotkehlchen.',
      'Im Nest eines Rotkehlchens liegen meistens vier bis sechs Eier. Nur zwei Wochen nach dem Schlüpfen fliegen die Jungen schon aus.',
      'Ein Forscher stellte einmal nur ein Büschel rote Federn ins Revier eines Rotkehlchens. Der Vogel griff sogar das an.',
      'Auf der Reise in den Süden fliegen Rotkehlchen in der Nacht. Dabei helfen ihnen auch die Sterne.',
      'Harte Sonnenblumenkerne kann das Rotkehlchen nicht knacken. Im Winter mag es lieber Haferflocken, Rosinen und Beeren.',
      'Das Rotkehlchen, das du im Winter siehst, kommt vielleicht aus Skandinavien. Viele verbringen die kalte Zeit lieber bei uns.'] },
  marienkaefer: { name: 'Marienkäfer', spur: 'himmel', zeit: ['morgen', 'tag', 'abend'], monate: [3, 4, 5, 6, 7, 8, 9, 10], aepfel: 5,
    saetze: ['Ein Marienkäfer! Der bringt Glück.', 'Flieg, kleiner Marienkäfer!'],
    fakten: ['Ein Marienkäfer frisst in seinem Leben tausende Blattläuse.',
      'Die Punkte eines Marienkäfers verraten nicht sein Alter, sondern zu welcher Art er gehört.',
      'Bei Gefahr drückt ein Marienkäfer gelbe, bittere Tröpfchen aus den Beinen. Da vergeht den meisten Vögeln der Appetit!',
      'Im Winter sitzen Marienkäfer oft zu Hunderten dicht zusammen, zum Beispiel in einer Mauerritze.',
      'Marienkäferlarven sehen aus wie winzige Krokodile und sind eifrige Blattlausjäger.',
      'Der bekannteste Marienkäfer bei uns hat genau sieben Punkte. Darum heisst er Siebenpunkt.',
      'Marienkäfer gibt es in Rot, Gelb, Orange und sogar in Schwarz mit roten Punkten.',
      'Weltweit gibt es etwa 6000 Arten von Marienkäfern.',
      'Mit Radar haben Forscher gemessen: Marienkäfer fliegen manchmal über tausend Meter hoch.',
      'Marienkäfer legen ihre Eier gern direkt neben Blattläuse. So haben die Larven gleich etwas zu futtern.',
      'Der Asiatische Marienkäfer wurde als Blattlausjäger nach Europa geholt. Heute macht er unseren eigenen Marienkäfern Konkurrenz.'] },
  schmetterling: { name: 'Zitronenfalter', spur: 'himmel', zeit: ['morgen', 'tag'], monate: [3, 4, 5, 6, 7, 8, 9, 10], aepfel: 5,
    saetze: ['Ein Zitronenfalter! Gelb wie eine Zitrone.', 'Der Schmetterling tanzt über die Wiese.'],
    fakten: ['Zitronenfalter überwintern als fertige Schmetterlinge draussen, oft einfach zwischen Blättern im Gebüsch.',
      'Ein Zitronenfalter kann etwa ein Jahr alt werden. Für einen Schmetterling ist das uralt.',
      'Schmetterlinge schmecken mit den Füssen. So merken sie schon beim Landen, worauf sie sitzen.',
      'Auf den Flügeln eines Schmetterlings liegen winzige Schuppen wie Dachziegel auf einem Dach. Sie geben ihm seine Farben.',
      'Schmetterlinge trinken mit einem langen Rüssel. Danach rollen sie ihn ein wie einen Gartenschlauch.',
      'Der Zitronenfalter hat eine Art Frostschutz im Körper. So übersteht er im Freien auch eisige Nächte.',
      'Nur die Männchen des Zitronenfalters sind zitronengelb. Die Weibchen sind blass grünlich.',
      'Der Schwalbenschwanz gehört zu den grössten Tagfaltern der Schweiz. Mit offenen Flügeln misst er bis zu 8 Zentimeter.',
      'Der Monarchfalter aus Nordamerika fliegt im Herbst bis nach Mexiko, oft über 3000 Kilometer weit.',
      'In der Puppe löst sich die Raupe zum grossen Teil auf. Daraus baut sich der fertige Schmetterling zusammen.'] },
  gaense: { name: 'Wildgänse', spur: 'himmel', zeit: ['morgen', 'tag', 'abend'], monate: [2, 3, 4, 9, 10, 11], aepfel: 8,
    saetze: ['Wildgänse! Sie fliegen in den Süden.', 'Schau, die Gänse fliegen in V-Form!'],
    fakten: ['Gänse fliegen in V-Form, weil jede den Aufwind der Gans vor ihr nutzt. Das spart Kraft.',
      'Bei den Wildgänsen wechselt sich die Gans an der Spitze ab. So wird keine zu müde.',
      'Gänsepaare bleiben meistens ein Leben lang zusammen.',
      'Beim Fliegen schnattern Wildgänse fast ständig. So weiss jede, wo die anderen sind.',
      'Die Streifengans fliegt sogar über den Himalaya, das höchste Gebirge der Welt.',
      'Gänseküken können schon am ersten Tag laufen und schwimmen.',
      'Im hohen Norden liegt im Winter viel Schnee, und die Seen frieren zu. Darum fliegen viele Wildgänse im Herbst in mildere Gegenden.',
      'Unsere Hausgänse stammen von der Graugans ab.',
      'Der Forscher Konrad Lorenz zog Graugänse auf. Sie hielten ihn für ihre Mama und watschelten ihm überall nach.'] },
  gluehwuermchen: { name: 'Glühwürmchen', spur: 'himmel', zeit: ['abend', 'nacht'], monate: [6, 7, 8], aepfel: 10,
    saetze: ['Glühwürmchen! Wie kleine Laternen.', 'Schau, wie sie leuchten!'],
    fakten: ['Glühwürmchen-Larven fressen am liebsten Schnecken.',
      'In der Schweiz sieht man Glühwürmchen vor allem in warmen Sommernächten im Juni und Juli.',
      'Das Licht der Glühwürmchen entsteht durch eine chemische Reaktion im Körper, ganz ohne Strom.',
      'Glühwürmchen können ihr Licht selbst anschalten und ausschalten, fast wie eine Taschenlampe.',
      'In manchen Ländern blinken Tausende Glühwürmchen im Takt, alle gleichzeitig.',
      'Glühwürmchen mögen es dunkel. Bei zu viel Strassenlicht finden sie einander nur noch schwer.',
      'Auf der Welt gibt es über 2000 Arten von Leuchtkäfern.',
      'Das Grosse Glühwürmchen lebt zwei bis drei Jahre als Larve am Boden. Als fertiger Käfer hat es dann nur noch ein paar Wochen.',
      'Ein erwachsenes Grosses Glühwürmchen frisst gar nichts mehr. Es lebt vom Vorrat, den es sich als Larve angefuttert hat.'] },
  drache: { name: 'Drachen', spur: 'himmel', zeit: ['tag'], monate: [9, 10, 11], aepfel: 8,
    saetze: ['Ein Drachen! Im Herbst ist der Wind perfekt dafür.', 'Der Drachen tanzt im Wind!'],
    fakten: ['Drachen gibt es schon seit über zweitausend Jahren. Erfunden wurden sie wahrscheinlich in China.',
      'Der Föhn ist ein warmer, starker Wind, der in der Schweiz oft von den Bergen herunterbläst.',
      'Früher liessen Forscher Drachen mit Messgeräten steigen. So fanden sie heraus, wie das Wetter hoch oben ist.',
      'Benjamin Franklin soll 1752 mit einem Drachen gezeigt haben, dass Blitze elektrisch sind. Bitte nie nachmachen, das ist lebensgefährlich!',
      'Ein Drachen fliegt, weil der Wind gegen seine schräge Fläche drückt und ihn nach oben schiebt.',
      'Auf Bali gibt es Drachen, die so gross sind, dass nur ein ganzes Team sie steigen lassen kann.',
      'Ein grosser Drachen zieht so stark, dass man damit über das Wasser flitzen kann. Das heisst Kitesurfen.',
      'Drachen darf man nie in der Nähe von Stromleitungen steigen lassen. Das ist sehr gefährlich.',
      'Bevor die Brüder Wright ihr erstes Flugzeug bauten, probierten sie ihre Ideen mit einem Drachen aus.'] },
  goldkaefer: { name: 'Goldkäfer', spur: 'boden', selten: true, aepfel: 25,
    saetze: ['Ein goldener Käfer! So einen sieht man fast nie. Extra-Äpfel für dich!', 'Wow, der glänzt wie ein Schatz!'],
    fakten: ['Der Rosenkäfer glänzt golden-grün. Seine Farbe kommt von winzigen Strukturen auf dem Panzer, nicht von Farbstoff.',
      'Der Rosenkäfer heisst so, weil er oft auf Rosen sitzt und an den Blüten knabbert.',
      'Rosenkäfer lassen beim Fliegen ihre glänzenden Deckflügel zu. Die Flügel darunter klappen sie einfach seitlich heraus.',
      'Im alten Ägypten war ein Mistkäfer heilig, der Skarabäus. Viele Menschen trugen ihn als Glücksbringer aus Stein.',
      'Aus einem einzigen Gramm Gold kann man eine hauchdünne Folie hämmern, die fast einen Quadratmeter gross ist.',
      'Viel Gold auf der Erde kam wahrscheinlich mit Meteoriten aus dem Weltall.',
      'Manche Käfer schillern wie Seifenblasen, weil ihr Panzer aus vielen hauchdünnen Schichten besteht.',
      'Gold rostet nie. Darum glänzen alte Goldschätze auch nach tausend Jahren noch wie neu.',
      'Auch in der Schweiz gibt es Gold. In den Bächen am Napf im Kanton Luzern kann man winzige Goldflitter waschen.',
      'Die Larven der Rosenkäfer leben oft im Kompost. Dort machen sie aus alten Pflanzen gute Erde.'] },
  ufo: { name: 'UFO', spur: 'himmel', selten: true, aepfel: 25,
    saetze: ['Ein UFO?! Hallo, ihr da oben! Könnt ihr Brüche?', 'Die Ausserirdischen winken! Wink zurück!'],
    fakten: ['Die Raumsonde Voyager 1 fliegt seit 1977 durchs All. Sie ist weiter weg als alles andere, was Menschen je gebaut haben.'] },
};

/* =====================================================================
   GARDEROBE: Zeichnungen in grafik.js (ITEM_SVG)
   ===================================================================== */
const ITEMS = {
  schleife: { name: 'Schleife', platz: 'kopf', preis: 30, spruch: 'Eine Schleife! Jetzt bin ich der schickste Igel im Wald.' },
  bleistift: { name: 'Bleistift', platz: 'pfote', preis: 40, spruch: 'Ein Bleistift! Jetzt kann ich mitrechnen.' },
  fliege: { name: 'Fliege', platz: 'hals', preis: 50, spruch: 'Eine Fliege! Keine Sorge, die fresse ich nicht.' },
  sonnenbrille: { name: 'Sonnenbrille', platz: 'augen', preis: 60, spruch: 'Sonnenbrille auf! Ich bin jetzt ein ziemlich cooler Igel.' },
  muetze: { name: 'Zipfelmütze', platz: 'kopf', preis: 90, spruch: 'Eine Zipfelmütze! Endlich keine kalten Ohren mehr.' },
  schal: { name: 'Schal', platz: 'hals', preis: 110, spruch: 'Ein Schal! Kuschelig warm für den Herbst.' },
  brille: { name: 'Professorenbrille', platz: 'augen', preis: 120, spruch: 'Mit dieser Brille sehe ich aus wie ein Professor. Professor Pieks!' },
  kranz: { name: 'Blumenkranz', platz: 'kopf', preis: 150, spruch: 'Ein Blumenkranz! Ich fühle mich wie ein Frühlingsigel.' },
  herzbrille: { name: 'Herzchenbrille', platz: 'augen', preis: 170, spruch: 'Eine Herzchenbrille! Jetzt sehe ich alles durch die rosa Brille.' },
  kopfhoerer: { name: 'Kopfhörer', platz: 'kopf', preis: 220, spruch: 'Kopfhörer! Jetzt höre ich Igel-Pop beim Rechnen.' },
  augenklappe: { name: 'Augenklappe', platz: 'augen', preis: 240, spruch: 'Arrr! Mit Augenklappe sehe ich nur noch halb so viel. Aber doppelt so cool.' },
  zauberhut: { name: 'Zauberhut', platz: 'kopf', preis: 300, spruch: 'Ein Zauberhut! Simsalabim, die Aufgabe ist gelöst! Ach nein, das musst ja du machen.' },
  zauberstab: { name: 'Zauberstab', platz: 'pfote', preis: 340, spruch: 'Ein Zauberstab! Hokuspokus, mehr Äpfel! Hm, klappt irgendwie nicht.' },
  piratenhut: { name: 'Piratenhut', platz: 'kopf', preis: 380, spruch: 'Ahoi! Kapitän Pieks sticht in See. Auf zum Schatz der Brüche!' },
  medaille: { name: 'Goldmedaille', platz: 'hals', preis: 420, spruch: 'Eine Goldmedaille! Eigentlich gehört sie dir. Ich trage sie nur für dich.' },
  krone: { name: 'Krone', platz: 'kopf', preis: 500, spruch: 'Eine Krone! Ab heute heisse ich König Pieks der Erste.' },
  astronaut: { name: 'Astronautenhelm', platz: 'kopf', preis: 650, spruch: 'Ein Astronautenhelm! Der erste Igel im Weltall. Drei, zwei, eins, Start!' },
  einhorn: { name: 'Einhorn-Horn', platz: 'kopf', preis: 800, spruch: 'Ein Einhorn-Horn! Bin ich jetzt ein Igelhorn oder ein Einigel?' },
};
const PLAETZE = { kopf: 'Kopf', augen: 'Augen', hals: 'Hals', pfote: 'Pfote' };

/* =====================================================================
   RÄNGE: je mehr Äpfel Nea insgesamt gesammelt hat (ausgegebene zählen mit)
   ===================================================================== */
const RAENGE = [
  { ab: 0, name: 'Laub-Neuling' },
  { ab: 40, name: 'Stachel-Lehrling' },
  { ab: 120, name: 'Pilz-Sammlerin' },
  { ab: 250, name: 'Bruch-Bezwingerin' },
  { ab: 450, name: 'Liter-Logikerin' },
  { ab: 700, name: 'Dreisatz-Detektivin' },
  { ab: 1000, name: 'Wald-Mathematikerin' },
  { ab: 1400, name: 'Stachel-Professorin' },
  { ab: 1900, name: 'Igel-Genie' },
  { ab: 2500, name: 'Rechen-Ritterin' },
  { ab: 3300, name: 'Mathe-Legende' },
  { ab: 4300, name: 'Königin der Lichtung' },
  { ab: 5600, name: 'Galaktische Igel-Meisterin' },
];

/* =====================================================================
   ERFOLGE: Bedingungen stehen in app.js (pruefeErfolge)
   ===================================================================== */
const ERFOLGE = {
  erste: { name: 'Erster Schritt', text: 'Die erste Aufgabe gelöst.', bonus: 5 },
  serie5: { name: 'Heisse Pfote', text: '5 richtig in Folge.', bonus: 10 },
  serie10: { name: 'Feuer-Igel', text: '10 richtig in Folge.', bonus: 20 },
  serie20: { name: 'Unaufhaltsam', text: '20 richtig in Folge.', bonus: 40 },
  auf50: { name: 'Fleissige Biene', text: '50 Aufgaben gelöst.', bonus: 20 },
  auf200: { name: 'Rechen-Marathon', text: '200 Aufgaben gelöst.', bonus: 50 },
  auf500: { name: 'Zahlen-Zauberin', text: '500 Aufgaben gelöst.', bonus: 100 },
  auf1000: { name: 'Tausendfüsslerin', text: '1000 Aufgaben gelöst.', bonus: 200 },
  alle3: { name: 'Allrounderin', text: 'Brüche, Volumen und Dreisätze geübt.', bonus: 15 },
  bruch50: { name: 'Pizza-Profi', text: '50 Brüche richtig.', bonus: 25 },
  liter50: { name: 'Liter-Profi', text: '50 Volumen-Aufgaben richtig.', bonus: 25 },
  drei50: { name: 'Dreisatz-Profi', text: '50 Dreisätze richtig.', bonus: 25 },
  schwer25: { name: 'Harte Nuss', text: '25 schwere Aufgaben richtig.', bonus: 40 },
  durchhalten: { name: 'Nicht aufgeben', text: 'Eine Aufgabe nach zwei Fehlern doch noch gelöst.', bonus: 10 },
  ziel: { name: 'Ziel erreicht', text: 'Das erste Tagesziel geschafft.', bonus: 15 },
  tage3: { name: 'Dranbleiberin', text: '3 Tage in Folge geübt.', bonus: 20 },
  tage7: { name: 'Wochen-Heldin', text: '7 Tage in Folge geübt.', bonus: 50 },
  nachteule: { name: 'Nachteule', text: 'Nach 19 Uhr geübt.', bonus: 10 },
  frueh: { name: 'Frühaufsteherin', text: 'Vor 8 Uhr geübt.', bonus: 10 },
  tiere5: { name: 'Tierfreundin', text: '5 Besucher entdeckt.', bonus: 15 },
  selten: { name: 'Glückspilz', text: 'Einen seltenen Besucher entdeckt.', bonus: 20 },
  tiereAlle: { name: 'Wald-Expertin', text: 'Alle Besucher entdeckt.', bonus: 100 },
  fakten50: { name: 'Fakten-Fan', text: '50 Fakten gesammelt.', bonus: 25 },
  fakten200: { name: 'Wandelndes Lexikon', text: '200 Fakten gesammelt.', bonus: 75 },
  mode: { name: 'Modebewusst', text: 'Das erste Teil für Pieks gekauft.', bonus: 10 },
  modeAlle: { name: 'Mode-Ikone', text: 'Die ganze Garderobe gekauft.', bonus: 0 },
  kitzel: { name: 'Kitzel-Alarm', text: 'Pieks zum Einrollen gebracht.', bonus: 5 },
  // Französisch: Bedingungen in franz.js (Franz.erfolgBedingungen). Die Namen spricht
  // Pieks, darum sind sie deutsch: kein französisches Wort, auch nicht «Unité».
  fr_erstes: { name: 'Erstes Wort', text: 'Das erste französische Wort kennengelernt.', bonus: 5 },
  fr_runden10: { name: 'Fleissige Sammlerin', text: '10 Französisch-Runden gespielt.', bonus: 20 },
  fr_25: { name: 'Wörter-Sammlerin', text: '25 Wörter mit Erdbeere.', bonus: 20 },
  fr_100: { name: 'Wörter-Schatz', text: '100 Wörter mit Erdbeere.', bonus: 50 },
  fr_reif1: { name: 'Erste Ernte', text: 'Das erste Wort ist reif.', bonus: 10 },
  fr_reif50: { name: 'Körbchen voll', text: '50 reife Wörter.', bonus: 50 },
  fr_reifAlle: { name: 'Wortschatz komplett', text: 'Alle 210 Wörter sind reif.', bonus: 200 },
  fr_unite: { name: 'Kapitel geschafft', text: 'Alle Grundwörter einer Unité mit Erdbeere.', bonus: 40 },
  fr_saetze10: { name: 'Satzbaumeisterin', text: '10 Sätze beim ersten Versuch gebaut.', bonus: 25 },
  fr_ohr25: { name: 'Feines Ohr', text: '25 Hör-Aufgaben beim ersten Versuch.', bonus: 20 },
  fr_lela20: { name: 'Artikel-Profi', text: '20 Artikel in Folge richtig.', bonus: 20 },
  fr_akzent20: { name: 'Akzent-Künstlerin', text: '20 Akzent-Aufgaben richtig.', bonus: 20 },
  fr_schreiben25: { name: 'Schreibmeisterin', text: '25 Wörter fehlerfrei geschrieben.', bonus: 25 },
  fr_perfekt: { name: 'Fehlerfrei', text: 'Eine Runde ohne Fehler.', bonus: 15 },
  fr_zwei: { name: 'Doppelstunde', text: 'An einem Tag gerechnet und Französisch geübt.', bonus: 10 },
  fr_partner: { name: 'Partnerlook', text: 'Pieks und seine Freundin tragen dasselbe.', bonus: 10 },
  // Indonesisch: Bedingungen in indo.js (wie Franz.erfolgBedingungen); INDO_TEXTE.ERFOLGE in
  // indo-texte.js liest diese Einträge von hier. Die Namen spricht Pieks, darum sind sie deutsch: kein
  // indonesisches Wort, auch nicht «Pelajaran», und kein Name, den es schon gibt. «Mit Rispe» heisst
  // Stufe 3 und mehr, «reif» Stufe 5 (goldener Reis). Gemeint ist Nea, darum die weiblichen Formen.
  indo_erstes: { name: 'Erster Keimling', text: 'Das erste indonesische Wort kennengelernt.', bonus: 5 },
  indo_runden10: { name: 'Fleissige Reisbäuerin', text: '10 Indonesisch-Runden gespielt.', bonus: 20 },
  indo_25: { name: 'Rispen-Sammlerin', text: '25 Wörter mit Rispe.', bonus: 20 },
  indo_100: { name: 'Hundert Rispen', text: '100 Wörter mit Rispe.', bonus: 50 },
  indo_reif1: { name: 'Erstes goldenes Korn', text: 'Das erste Wort ist reif.', bonus: 10 },
  indo_reif50: { name: 'Korb voll Reis', text: '50 reife Wörter.', bonus: 50 },
  // Ohne Zahl: So stimmt der Text auch, wenn die Wortliste wächst (bei ihr: «Alle 210 Wörter sind reif.»)
  indo_reifAlle: { name: 'Goldenes Reisfeld', text: 'Alle Wörter sind reif.', bonus: 200 },
  // Wie fr_unite, aber ohne Grundwörter: Es gibt kein Plus
  indo_pelajaran: { name: 'Lektion geschafft', text: 'Alle Wörter einer Pelajaran mit Rispe.', bonus: 40 },
  indo_saetze10: { name: 'Satzfischerin', text: '10 Sätze beim ersten Versuch gebaut.', bonus: 25 },
  // Ohne seine Aufnahmen nicht zu erreichen: Hör-Aufgaben werden dann zu Lese-Aufgaben. Bis es seine
  // Aufnahmen gibt, in der Erfolgsliste ausblenden (wie indo_plauder).
  indo_ohr25: { name: 'Gespitzte Ohren', text: '25 Hör-Aufgaben beim ersten Versuch.', bonus: 20 },
  indo_schreiben25: { name: 'Tastenkünstlerin', text: '25 Wörter fehlerfrei geschrieben.', bonus: 25 },
  // Ein Sprung ohne Spritzer: ein Wortspiel mit seinem Namen. Gezählt wird wie bei fr_perfekt jede Runde
  // ohne «falsch» (lernen.js rundeFertig): Ein zweiter Versuch oder ein Fehlgriff bei den Paaren darf
  // dabei sein, und die Ernte zeigt dann «4 von 5 beim ersten Versuch». Darum nicht «ohne Fehler».
  indo_perfekt: { name: 'Ohne Spritzer', text: 'Eine Indonesisch-Runde, in der jede Aufgabe geklappt hat.', bonus: 15 },
  // Heute gerechnet und Indonesisch geübt. Gerechnet ist, was in der Tages-Statistik nach Abzug
  // beider Sprachen bleibt: indo > 0 && total - fr - indo > 0.
  indo_zwei: { name: 'Reis und Rechnen', text: 'An einem Tag gerechnet und Indonesisch geübt.', bonus: 10 },
  // Ohne Zähler, die Oberfläche rechnet es aus: heute fr > 0, indo > 0 und total - fr - indo > 0
  indo_drei: { name: 'Dreierpack', text: 'An einem Tag gerechnet, Französisch und Indonesisch geübt.', bonus: 15 },
  // Ohne Zähler, die Oberfläche rechnet es aus: Alle drei tragen auf einem Platz dasselbe Teil (an,
  // anH und anO)
  indo_partner: { name: 'Wie Drillinge', text: 'Pieks und seine beiden Freunde tragen dasselbe.', bonus: 10 },
  // Nur beim Otter, Zähler doppel im Lernmodell: verschiedene Karten, deren Wort ein Doppelwort ist
  // und beim ersten Versuch richtig geschrieben wurde. lernen.js zählt jedes Wort mit Bindestrich
  // (tidak apa-apa sind zwei Wörter und zählt nicht); in der Wortliste sind das sechs, alle aus zwei
  // gleichen Hälften wie anak-anak oder kupu-kupu. pruefe.mjs hält fest, dass jedes so gebaut ist und
  // dass es mindestens fünf gibt.
  indo_doppel: { name: 'Doppelt hält besser', text: '5 verschiedene Doppelwörter fehlerfrei geschrieben.', bonus: 20 },
  // Nur beim Otter, Zähler echo im Lernmodell: jedes «Gesagt!» beim Nachsprechen (ob Nea laut
  // gesprochen hat, weiss die App nicht). Nachsprechen gibt es nur mit seinen Aufnahmen, vorher ist
  // der Erfolg nicht zu erreichen: bis dahin ausblenden.
  indo_plauder: { name: 'Plaudertasche', text: '20-mal beim Nachsprechen mitgemacht.', bonus: 15 },
  // Sonderlektion Zählen (zaehlen.js): jeder Zahlenbereich einmal fertig gezählt. Ohne die Lektion nicht in der
  // Liste (KURS_INDO.erfolge.versteckt).
  indo_zahlen: { name: 'Zahlenfischerin', text: 'In allen sechs Zahlenbereichen eine Zählrunde geschafft.', bonus: 20 },
  // Jeder Zahlenbereich mit drei Sternen: eine Runde, in der jede der zehn Aufgaben beim ersten Versuch klappte
  indo_tausend: { name: 'Tausendsassa', text: 'In allen sechs Zahlenbereichen drei Sterne.', bonus: 50 },
};

/* =====================================================================
   HILFSFUNKTIONEN (gelten in der App, in make-audio.mjs und in sw.js)
   ===================================================================== */
// Die Namen der Lehrer stehen in den Texten nur als Platzhalter: {H} das Hörnchen, {O} der
// Otter. wie ist 'name' für die Anzeige oder 'sprich' für die Stimme. Nur in deutschen
// Teilen: In einer fremden Stelle steht der Name ausgeschrieben, so sagt ihn die Stimme in
// jener Sprache.
const FIGUR_NAMEN = { H: HOERNCHEN, O: OTTER };
const namenEinsetzen = (s, wie) => s.replace(/\{([HO])\}/g, (m, k) => FIGUR_NAMEN[k][wie]);

// Angezeigt wird der Name statt {H} oder {O}. Fremde Stellen stehen in den Texten der
// Lehrer in geschweiften Klammern, geschrieben wie aufgenommen («{Bravo !} Genau.»). In der
// Blase fallen die Klammern weg und mit ihnen das französische Leerzeichen vor ! und ?
// (indonesisch steht dort keines).
const anzeigetext = e => namenEinsetzen(typeof e === 'string' ? e : e.t, 'name')
  .replace(/\{([^{}]*)\}/g, (m, fremd) => fremd.replace(/\s+([!?])/g, '$1'));

// Die Schweizer Schreibweise hat ss, wo im Hochdeutschen ß steht. Nach langem
// Vokal liest die Stimme ss aber kurz («Grossartig» wie «Ross»). Für die Stimme
// darum ß, angezeigt wird weiter ss. Wörter mit kurzem Vokal (Wasser, dass,
// Fluss, Nuss) bleiben, wie sie sind. Neue Wörter dieser Art hier ergänzen.
const SCHARFES_S = [
  [/([Gg])ross/g, '$1roß'],       // gross, grosse, Grossartig
  [/([Gg])röss/g, '$1röß'],       // grösser, grösste, Grösse
  [/([Ff])üss/g, '$1üß'],         // Füsse, Hinterfüsse
  [/\b([Ff])uss/g, '$1uß'],       // Fuss, Fussball, Fussabdruck
  [/([Ss])pass/g, '$1paß'],       // Spass
  [/([Ss])trass/g, '$1traß'],     // Strasse
  [/([Gg])rüss/g, '$1rüß'],       // Grüsse
  [/\b([Gg])russ/g, '$1ruß'],     // Gruss
  [/([Ss])trauss/g, '$1trauß'],   // Strauss
  [/([Hh])ohlmass/g, '$1ohlmaß'], // Hohlmasse
  [/([Mm])assstab/g, '$1aßstab'], // Massstab
  [/\b([Aa])ussen/g, '$1ußen'],   // aussen
  [/draussen/g, 'draußen'],
  [/([Ss])üss/g, '$1üß'],         // süss, Süssigkeiten
  [/([Gg])efäss/g, '$1efäß'],     // Gefäss
  [/\b([Bb])loss/g, '$1loß'],     // bloss
  [/\b([Ss])toss/g, '$1toß'],     // Stoss, Stosszahn
  [/iess/g, 'ieß'],               // schliessen, giessen, fliessen
  [/eiss/g, 'eiß'],               // heisst, weiss, dreissig, fleissig
  [/([Ää])usserst/g, '$1ußerst'], // äusserst
  [/\b([Aa])usser/g, '$1ußer'],   // ausser, Ausserirdische (nicht: aussehen)
];
// Französische Wörter in deutschen Sätzen: So geschrieben liest die deutsche Stimme sie
// französisch. Nach Gehör ausgewählt (Hörprobe, 15.11.2026). Nur für die Stimme.
const FREMDWOERTER = [
  [/Unité/g, 'Ünité'],
];
const aussprache = s => FREMDWOERTER.concat(SCHARFES_S).reduce((t, [muster, ersatz]) => t.replace(muster, ersatz), s);

// Zahlen als Wörter, für die Stimme. Wird nie angezeigt, darum mit ß.
const EINER = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun',
  'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const ZEHNER = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
function unterTausend(n) {
  // 1 … 999, «eins» am Ende bleibt (hunderteins), davor «ein» (einundzwanzig)
  let s = '';
  const h = Math.floor(n / 100), r = n % 100;
  if (h) s += (h === 1 ? '' : EINER[h]) + 'hundert';
  if (r) {
    if (r < 20) s += EINER[r];
    else {
      const z = Math.floor(r / 10), e = r % 10;
      s += (e ? (e === 1 ? 'ein' : EINER[e]) + 'und' : '') + ZEHNER[z];
    }
  }
  return s;
}
function zahlwortGross(n) {
  if (n === 0) return 'null';
  const teile = [];
  const mrd = Math.floor(n / 1e9), mio = Math.floor((n % 1e9) / 1e6), tsd = Math.floor((n % 1e6) / 1000), rest = n % 1000;
  if (mrd) teile.push(mrd === 1 ? 'eine Milliarde' : unterTausend(mrd) + ' Milliarden');
  if (mio) teile.push(mio === 1 ? 'eine Million' : unterTausend(mio) + ' Millionen');
  let s = '';
  if (tsd) s += (tsd === 1 ? '' : unterTausend(tsd)) + 'tausend';
  if (rest) s += unterTausend(rest);
  if (s) teile.push(s);
  return teile.join(' ');
}
// Ziffern im gesprochenen Text: 7000 → siebentausend, 1969 → neunzehnhundert…,
// 10'000 → zehntausend, 3,5 → drei Komma fünf, 1 Meter → ein Meter
function zahlenSprechen(s) {
  // «Z3» als «Z drei», nicht «Zdrei»
  return s.replace(/\b([A-Z])(\d)/g, '$1 $2').replace(/\d{1,3}(?:'\d{3})+|\d+(?:,\d+)?/g, (m, pos, ganz) => {
    if (m.includes(',')) {
      const [g, k] = m.split(',');
      return zahlwortGross(parseInt(g, 10)) + ' Komma ' + [...k].map(z => EINER[+z]).join(' ');
    }
    const n = parseInt(m.replace(/'/g, ''), 10);
    if (!m.includes("'") && m.length === 4 && n >= 1100 && n <= 1999) {
      // wie Jahreszahlen: neunzehnhundertneunundsechzig
      return unterTausend(Math.floor(n / 100)) + 'hundert' + (n % 100 ? unterTausend(n % 100) : '');
    }
    // vor einem Nomen «ein Meter», sonst «eins bis zwei»
    if (n === 1 && /^ [A-ZÄÖÜ]/.test(ganz.slice(pos + m.length))) return 'ein';
    return zahlwortGross(n);
  });
}
// Bindestrich-Wörter («Stachel-Wissen», «Mode-Zeit») liest die Stimme wie zwei
// Wörter und betont dann den zweiten Teil. Für die Stimme darum zusammengeschrieben
// («Stachelwissen»), angezeigt wird weiter mit Bindestrich. Nicht bei den Fakten
// (Objekte mit k), dort stehen Namen wie «Berners-Lee» oder «Pi-Tag». Und nicht
// zwischen zwei Vokalen: aus «Mathe-Igel» würde sonst «Matheigel» mit «ei» wie in «Eis».
const zusammenschreiben = s => s.replace(/([a-zäöüß])-([A-ZÄÖÜ])(?=[a-zäöü])/g,
  (m, a, b) => (/[aeiouäöü]/.test(a) && /[AEIOUÄÖÜ]/.test(b) ? m : a + b.toLowerCase()));
const sprechtext = e => {
  let s = namenEinsetzen(typeof e === 'string' ? e : e.s || e.t, 'sprich').replace(/Nea/g, SPRECHNAME);
  if (!(e && typeof e === 'object' && e.k)) s = zusammenschreiben(s);
  return aussprache(zahlenSprechen(s));
};

// Eine Zeile eines Lehrers in ihre Aufnahmen teilen. Die Stimme entscheidet sich pro Text
// für eine Sprache (ein «Salut» mitten im deutschen Satz kam deutsch heraus), darum ist
// jedes Stück in einer Sprache eine eigene Aufnahme: {…} in seiner Sprache und wörtlich
// (fremd: 'fr' beim Hörnchen, 'id' beim Otter, LEHRER unten), der Rest deutsch und durch
// sprechtext(). Eine Zeile ohne Klammern ist ein deutsches Stück. Die Namen kommen vor dem
// Teilen hinein, sonst wäre {H} ein fremdes Stück «H».
function segmente(e, fremd = 'fr') {
  const zeile = namenEinsetzen(typeof e === 'string' ? e : e.s || e.t, 'sprich');
  const liste = [];
  // split mit Fanggruppe: an den ungeraden Stellen stehen die Klammern
  zeile.split(/(\{[^{}]*\})/).forEach((stueck, i) => {
    const klammer = i % 2 === 1;
    const s = klammer ? stueck.slice(1, -1).trim() : sprechtext(stueck.trim());
    if (s) liste.push({ s, sprache: klammer ? fremd : 'de' });
  });
  return liste;
}

// Kennung einer Aufnahme: FNV-1a über den gesprochenen Text
function kennung(s) {
  let h = 0x811c9dc5;
  for (const ch of s.normalize('NFC')) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

// Dateiname einer Aufnahme ohne Endung. Ein Clip ist ein Text (Pieks) oder { s, v } mit der
// Stimme v: 'p' Pieks, sonst ein Kürzel aus LEHRER: 'hd' und 'hf' das Hörnchen deutsch und
// französisch, 'f' und 'fl' ihre Vokabeln normal und langsam, beim Otter ebenso 'od', 'oi',
// 'i' und 'il'. Pieks' Dateien heissen weiter nur nach der Kennung; alle anderen tragen die
// Stimme vorn, damit derselbe Text in zwei Sprachen, Stimmen oder Tempi nie dieselbe Datei
// trifft.
function clipDatei(c) {
  if (typeof c === 'string') return kennung(c);
  return (c.v && c.v !== 'p' ? c.v + '-' : '') + kennung(c.s);
}
const clipText = c => (typeof c === 'string' ? c : c.s);

// Wer was aufnimmt, je Lehrer: seine Sprache (für segmente() und lang="…") und die Kürzel
// v seiner Aufnahmen: deutsche und fremde Stücke seiner Zeilen, Vokabeln normal und
// langsam. Die eine Tabelle dafür, für make-audio.mjs, die App und pruefe.mjs. Pieks steht
// nicht darin: Er spricht nur Deutsch, als Text oder mit v 'p'.
const LEHRER = {
  h: { sprache: 'fr', de: 'hd', fremd: 'hf', wort: 'f', langsam: 'fl' },
  o: { sprache: 'id', de: 'od', fremd: 'oi', wort: 'i', langsam: 'il' },
};
// Wessen Stimme ein Clip braucht: 'p' Pieks (ein Text, v 'p' oder kein v, wie bei
// clipDatei), sonst der Lehrer, dem das Kürzel gehört ('h', 'o'). null: kein Clip oder ein
// unbekanntes Kürzel, so etwas nimmt make-audio.mjs nie auf.
const stimmeVon = c => {
  if (typeof c === 'string') return 'p';
  if (!c || typeof c !== 'object') return null;
  if (!c.v || c.v === 'p') return 'p';
  for (const [wer, l] of Object.entries(LEHRER)) if ([l.de, l.fremd, l.wort, l.langsam].includes(c.v)) return wer;
  return null;
};

// Listen, die jubeln und loben (lebhaft); der Rest erklärt und darf ruhiger sein
const LEBHAFT = ['aufwachen', 'gruss_morgen', 'gruss_tag', 'gruss_abend', 'gruss_nacht', 'gruss_wieder', 'gruss_serie', 'gruss_winter',
  'thema_brueche', 'thema_volumen', 'thema_dreisatz', 'thema_raetsel', 'thema_mix', 'start_schwer', 'neue_aufgabe', 'rz_notiz_richtig',
  'richtig', 'richtig_nachfehler', 'richtig_schwer', 'richtig_nachloesung', 'tagesziel', 'rang_vor', 'erfolg_vor',
  'album_neu', 'fakten_voll', 'kaufen', 'kitzeln', 'einrollen', 'ausrollen', 'stimme_an', 'garderobe_auf', 'erfolge_auf'];

// Wichtig zuerst: was oft gebraucht wird, wird zuerst vertont und geladen
function alleSaetze() {
  const liste = [];
  // Ganz kurze Ausrufe («Prima!», «Super!») hält die Stimme sonst leicht für
  // Italienisch oder Englisch. Ein gedachter deutscher Satz drumherum (nicht
  // mitgesprochen) sagt ihr, welche Sprache gemeint ist.
  const DEUTSCH = ['Nea hat die Aufgabe richtig gelöst, und Pieks, der Igel, ruft begeistert:', 'Das hast du wirklich toll gemacht.'];
  const dazu = (s, gruppe, vorher, nachher, lebhaft) => {
    const kurz = !!lebhaft && !vorher && !nachher && s.split(/\s+/).length <= 3;
    liste.push({ s, gruppe, vorher: kurz ? DEUTSCH[0] : vorher || '', nachher: kurz ? DEUTSCH[1] : nachher || '', lebhaft: !!lebhaft, kurz });
  };
  const umfeld = { tipp_vor: ['', 'Zuerst rechnest du auf eins herunter.'], rang_vor: ['', 'Stachel-Lehrling!'], erfolg_vor: ['', 'Nachteule!'], fakt_vor: ['', 'Igel haben etwa siebentausend Stacheln.'] };
  for (const [name, pool] of Object.entries(TEXTE)) {
    const [vorher, nachher] = umfeld[name] || [];
    for (const e of pool) dazu(sprechtext(e), 'pieks', vorher, nachher, LEBHAFT.includes(name));
  }
  for (const s of Object.values(SERIE)) dazu(sprechtext(s), 'pieks', '', '', true);
  for (const e of Object.values(TIPPS)) dazu(sprechtext(e), 'pieks', 'Tipp:');
  for (const r of RAENGE) dazu(sprechtext(r.name + '!'), 'pieks', 'Neuer Rang! Du bist jetzt:', '', true);
  for (const e of Object.values(ERFOLGE)) dazu(sprechtext(e.name + '!'), 'pieks', 'Neuer Erfolg!', '', true);
  for (const it of Object.values(ITEMS)) dazu(sprechtext(it.spruch), 'pieks', '', '', true);
  for (const b of Object.values(BESUCHER)) {
    for (const s of b.saetze) dazu(sprechtext(s), 'besuch', '', '', true);
    for (const f of b.fakten) dazu(sprechtext(f), 'besuch', 'Wusstest du?');
  }
  if (typeof FAKTEN !== 'undefined') for (const f of FAKTEN) dazu(sprechtext(f), 'fakt', 'Wusstest du?');
  return liste;
}

if (typeof module !== 'undefined') {
  module.exports = { TEXTE, SERIE, TIPPS, BESUCHER, ITEMS, PLAETZE, RAENGE, ERFOLGE, SPRECHNAME, HOERNCHEN, OTTER,
    FIGUR_NAMEN, namenEinsetzen, anzeigetext, sprechtext, segmente, aussprache, zahlenSprechen, zahlwortGross, kennung,
    clipDatei, clipText, LEHRER, stimmeVon, alleSaetze, LEBHAFT,
    setFakten: f => { FAKTEN = f; } };
}
// In Node kommen die Fakten über setFakten() herein, im Browser aus fakten.js
var FAKTEN;
