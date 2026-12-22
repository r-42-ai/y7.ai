# Pieks & Pirouette — Neas Mathe-Igel, sein Französisch-Eichhörnchen und sein Indonesisch-Otter

URL: https://y7.ai/pieks/ (seit November 2026; vorher https://42.ai/pieks/, davor
https://42.ai/nea/. Der Fortschritt auf 42.ai wurde nicht übernommen.)

Drei Freunde auf einer Lichtung: **Pieks**, der freche Igel, übt mit Nea Brüche, Volumen,
Dreisätze und Bilderrätsel. Seine Freundin **Pirouette**, ein Eichhörnchen aus Frankreich, bringt ihr
die 210 Französisch-Vokabeln aus dem Schulbuch bei (Unité 1 bis 4). Sein Freund
**Percik** («Spritzer»), ein Zwergotter aus einem Reisfeld auf Java, bringt ihr 223 Wörter
Indonesisch bei (Pelajaran 1 bis 6). Alle drei sprechen mit aufgenommenen Stimmen
(ElevenLabs: «Lucy Fennek», «Lucie» und «Kak Ceria»). Gebaut für das Tablet (quer und
hochkant), läuft auch am Computer und auf dem Handy. Der frühere Vokabeltrainer unter
`/fr/` ist hier aufgegangen; sein Fortschritt wurde nicht übernommen. Bis Dezember 2026
leitete `/fr/` noch hierher weiter, seither ist es gelöscht.

## Ablauf
- **Pieks wecken**: Beim Öffnen schläft Pieks als Stachelkugel. Der Tipp zum Wecken
  gibt im Browser auch den Ton frei. Danach begrüsst er Nea passend zur Tageszeit.
- **Erstes Treffen**: Beim ersten Mal fällt Pieks ein Apfel auf den Kopf, Pirouette hüpft
  herein und stellt sich vor. Ab dann steht sie rechts neben ihm, und über den Mathe-Karten
  liegt die Karte «Französisch».
- **Percik kommt** beim Wecken danach, nie beim selben wie sie: Er rutscht von links auf
  dem Bauch herein, schüttelt sich trocken und spritzt Pieks nass («Brrr!»), entschuldigt
  sich und stellt sich vor. Pieks erzählt, dass er mit dem Schiff bis Holland kam und den
  Rhein heraufschwamm; beim Witz mit seinem Namen schüttelt er sich gleich noch einmal. Ab
  dann steht er links von Pieks, und neben der Karte «Französisch» liegt «Indonesisch».
- Tippt Nea während eines ersten Treffens irgendwo hin, steht die Figur samt Karte sofort
  da. Hat Nea die Vorstellung so verpasst, kommt sie kurz zu Beginn der ersten Runde.
- **Lichtung** (Startseite): Französisch, Indonesisch oder ein Mathe-Thema wählen (Brüche,
  Volumen, Dreisätze, Bilderrätsel, Wald-Mix; pro Thema die Stufe Einfach / Mittel /
  Schwer). Der Wald-Mix mischt Brüche, Volumen und Dreisätze, ohne die Rätsel. Von hier
  aus geht's auch ins Album, in die Garderobe, zu den Erfolgen und in den Elternbereich.
  Zu dritt sind die Figuren etwas kleiner; auf dem Handy stehen sie in einer Reihe, die
  Blase darunter. Die beiden Sprach-Karten stehen nebeneinander, auf dem Handy
  untereinander.
- **Mathe-Training**: Antwort über die Tasten rechts eintippen (kein Textfeld, die
  Tablet-Tastatur geht nie auf). Bei Brüchen wechselt die Taste «Nenner» nach unten.
  Mit dem Haus oben links geht's jederzeit zurück zur Lichtung, mit dem Themen-Knopf
  daneben wechselt man Stufe oder Thema mitten in der Runde, oder in einen Sprachkurs.
- **Bilderrätsel** (seit 22.12.2026): dasselbe Spiel wie Yunas Rätsel bei Capy, nur viel
  schwerer. Jedes Bild ist eine Zahl, gleiche Bilder dieselbe Zahl; ein paar Zeilen
  verraten die Zahlen, die letzte fragt. Die Zeilen stehen immer durcheinander.
  - Einfach: drei Bilder bis 20, Zahlen bis 200, Plus, Minus, Mal, Gruppen (mehrere
    gleiche Bilder in einem Körbchen), Punkt vor Strich in der Frage.
  - Mittel: vier Bilder bis 30, Zahlen bis 500, dazu Geteilt, Quadrate und ein «Paar»:
    zwei Zeilen mit denselben zwei unbekannten Bildern (🍄 + 🫐 = 30, 🍄 − 🫐 = 6), keine
    verrät allein etwas. Die Frage hat vier Bilder.
  - Schwer: vier oder fünf Bilder bis 60, Zahlen bis 1000, ein «Dreieck» (drei Zeilen,
    drei unbekannte Bilder, je zwei in einer Zeile) oder ein Paar, und eine Klammer in
    der Frage.
  - Unter der Frage ein Kästchen je Bild: Nea schreibt hinein, was sie herausgefunden
    hat (antippen, Ziffern; ✓ oder das Antwortfeld führt zurück zur Antwort).
  - Der Tipp sieht zuerst in die Kästchen: Richtige Zahlen werden grün und bleiben,
    falsche orange, und die Zeile, aus der man die Zahl findet, leuchtet. Sonst zeigt er,
    welche Zeile(n) als Nächstes dran sind, beim zweiten Mal den Schritt im Lösungsweg mit
    der Zahl im Kästchen, am Schluss einen Satz zur Frage. Das Ergebnis verrät er nie.
    Jeder Tipp kostet einen Apfel wie sonst; Lösung, Serie und Tagesziel wie bei den
    Brüchen. Eine falsche Antwort, die von links gerechnet oder ohne Klammer gerechnet
    ist, erkennt Pieks und sagt es.
  - Jedes Rätsel hat genau eine Lösung in ganzen Zahlen: `pruefe.mjs` (Prüfung 23) baut
    1800 und probiert einen Teil davon zusätzlich ganz durch.
- **Französisch-Runde** (fünf bis sieben Minuten): Beim ersten Start fragt Pirouette,
  bei welcher Unité die Klasse gerade ist. Eine Runde hat höchstens 14 Aufgaben: zuerst
  Wiederholungen, dann höchstens vier neue Wörter, eines nach dem anderen. Was daneben
  ging, kommt in derselben Runde nochmal. Am Schluss wird ein Wort laut nachgesprochen,
  dann kommt das Paare-Finale und die **Ernte**: was gewachsen ist, die Äpfel der Runde
  und ein Fakt von Pieks. Mit dem Haus kann man jederzeit gehen, jede Antwort ist
  schon gespeichert.
- **Indonesisch-Runde**: genauso, nur ohne Frage nach der Schule. Percik beginnt mit
  Pelajaran 1 (Grüssen & Kennenlernen), weitere Lernziele wählt man im Album. Wer dort
  schon vor dem ersten Start selbst gewählt hat, beginnt mit dieser Wahl. Auf seiner
  Karte zeigt der zweite Chip die letzte Pelajaran, aus der gerade geübt wird (beim
  Französisch die Unité der Klasse), und öffnet sie im Album.
- **Zählen mit Percik**: Der dritte Chip auf seiner Karte öffnet jederzeit die
  Sonderlektion mit den Zahlen von null bis tausend (siehe unten).
- Auch hier gibt es kein Textfeld: Getippt wird auf Kacheln und einer eigenen Tastatur
  mit é è ê à â ç û œ (im Indonesisch ohne Akzente, dafür mit dem Bindestrich für Wörter
  wie kupu-kupu). Am Computer geht alles auch mit der echten Tastatur.
- Am Computer gehen im Mathe-Training Ziffern, Komma/Punkt, Backspace, Enter und Pfeil
  hoch/runter (oder `/`) für Zähler/Nenner.

## Die 14 Übungen im Französisch
| Übung | Was Nea tut | Äpfel |
|---|---|---|
| Kennenlernen | neues Wort sehen, hören (auch langsam), wer mag, sagt es nach | 0 |
| Was heisst das? | Französisch lesen, das Deutsche wählen | 1 |
| Was hörst du? | nur hören, das Deutsche wählen | 1 |
| Wie heisst das? | Deutsch lesen, das Französische wählen | 2 |
| Lauschen | hören, die richtige Schreibweise unter ähnlich klingenden wählen | 2 |
| Männlich oder weiblich? | den Artikel bestimmen | 2 |
| Lücke im Satz | das fehlende Wort wählen | 2 |
| Akzente setzen | die Lücken mit e é è ê, a à â … füllen | 3 |
| Buchstaben legen | das Wort mit Artikel aus Kacheln legen | 3 |
| Wörter ordnen | einen Satz oder ein langes Wort aus Wortkacheln ordnen | 3 |
| Frei schreiben | das Wort mit Artikel tippen, auch als Diktat | 4 |
| Satz bauen | den Satz aus Wortkacheln bauen, drei fremde liegen dabei | 4 |
| Nachsprechen | laut sagen; kann nicht schiefgehen | 1 |
| Paare (Finale) | Französisch und Deutsch der Runde zusammenführen | 1 pro Paar |

- Bei den Auswahl-Aufgaben gibt es einen Versuch, bei den gebauten zwei: Nach dem ersten
  gibt Pirouette einen genauen Tipp (Artikel fehlt, Akzent, ein Buchstabe …). Nach dem
  zweiten Fehler zeigt sie die Lösung, und Nea baut sie einmal nach.
- Beim Schreiben zählt nur ganz Richtiges: «la cousin» ist nicht «la cousine», «le oncle»
  nicht «un oncle». Ein anderer richtiger Artikel («une chaise» für «la chaise») gilt.
- Nach jeder Antwort ist das richtige Wort zu hören. Pirouette schimpft nie.
- Fehlt der Ton (Stimme aus, Aufnahme fehlt, kein Netz), werden Hör-Aufgaben durch
  Lese-Aufgaben ersetzt; alles steht dann als Text in der Sprechblase.

## Percik und das Indonesisch
- **223 Einträge**, jeder eine Karte, in sechs Pelajaran (Lektionen) und 25 Lernzielen:
  Grüssen & Kennenlernen, Zahlen & Rechnen, Familie & Zuhause, Schule, Tage & Hobbys,
  Essen & Trinken, Tiere, Natur & Farben. 24 davon sind Sätze. Ein Schulbuch gibt es dazu
  nicht: Die Liste ist für Nea zusammengestellt (Standard-Indonesisch, wie ein Kind es im
  Alltag spricht). `VOK_INDO.pruefen()` muss nach jeder Änderung leer bleiben.
- **Zwölf Übungen**, dieselben wie im Französisch und mit denselben Äpfeln, nur ohne
  «Männlich oder weiblich?» und «Akzente setzen»: Indonesisch kennt weder Artikel noch
  Akzente. Gelegt und geschrieben wird also ohne Artikel.
- Die Mehrzahl ist das doppelte Wort mit Bindestrich (anak-anak). Fehlt er beim Schreiben
  («kupu kupu», «kupukupu»), sagt Percik genau das.
- Kein «Für den Test üben», kein «Plus», keine Frage nach der Unité: Das gibt es nur zum
  Schulbuch.
- Die **Stufen** einer Karte sind Reis statt Erdbeeren: Reiskorn, Keimling, Pflänzchen,
  grüne Rispe, gelbe Rispe, goldener Reis.
- Percik schimpft nie, sagt nie «falsch» und tut nie so, als hätte er Nea gehört. Er ist
  immer ein bisschen nass, schüttelt sich, wenn man ihn fünfmal schnell kitzelt, und bei
  manchen Wörtern dreht er sich, jongliert mit seinem Kiesel oder schüttelt sich
  (Wortmomente in `indo-texte.js`).
- Seine Zeilen sind deutsch, mit kurzen indonesischen Ausrufen in geschweiften Klammern
  (`'{Wah!} Wie sehe ich aus?'`). Pieks spricht auch in diesem Kurs nur Deutsch.

## Zählen mit Percik
Eine Sonderlektion im Indonesisch, die immer geht: ohne Tagesgrenze und ohne eine Karte
des Kurses zu ändern.
- **Wo**: der dritte Chip «Zählen» auf Perciks Karte (mit rotem Punkt, bis Nea ihn einmal
  geöffnet hat), «Zählen» im Menü gleich unter «Indonesisch» und der Knopf auf seiner
  Karte, wenn für heute alles geübt ist.
- **Sechs Bereiche**: 0–10, 11–19, Zehner, 21–99, 100–999 und «Bis 1000» (alles
  gemischt), jeder mit bis zu drei Sternen. Die Wahl zeigt «Weiter hier» beim ersten
  Bereich ohne zwei Sterne; ab zwei Sternen bietet die Schlusskarte den nächsten an.
- **Eine Runde** (vier bis sechs Minuten): Beim ersten Mal in einem Bereich und nach einer
  Runde mit einem Stern zählt Percik zuerst vor und sagt die Regel; von 11–19 bis 100–999
  ist die erste Aufgabe danach eine Detektiv-Frage (eine Zahl nach derselben Regel, die
  nicht vorkam). Zehn Aufgaben vom Erkennen zum Schreiben, dann «Zähl laut weiter» (nur
  mit Ton) und die Paare. Alle zehn beim ersten Versuch geben drei Sterne, höchstens zwei
  Fehler zwei, sonst einen. Sterne gehen nie verloren.
- **Aufgaben**: zum Zahlwort die Ziffern wählen (gelesen oder gehört), zu den Ziffern das
  Zahlwort (auch nach Gehör), «Was kommt als Nächstes?» (auch rückwärts und in Zehner-
  oder Hunderterschritten), legen (0–10), aus Wortkacheln bauen, die Dreher-Falle (21–99:
  «siebenundvierzig» auf Indonesisch bauen), Pieks' Zettel (stimmt seine Zahl?), schreiben
  und Diktat. Äpfel wie im Kurs.
- **Tipps**: Percik erkennt die typischen Fehler: Zahlendreher (32 für 23), -zehn und
  Zehner verwechselt (30 für 13), satu statt der kurzen Silbe («satu belas»), eine
  mitgesagte Null («seratus nol lima»), die Reihenfolge, die fehlende Anzahl vor puluh
  oder ratus, eine verrutschte Stelle, knapp daneben. Sonst gelten die Tipps des Kurses.
  Eine verpasste Zahl kommt drei bis vier Aufgaben später nochmal, die kniffligen stehen
  auf der Schlusskarte.
- **Belohnungen**: Äpfel wie im Kurs, für die fertige Runde 3, mit drei Sternen 5 mehr.
  Jede Zahl zählt einmal pro Runde fürs Tagesziel. Dazu zwei Erfolge (unten).
- **Ohne Ton** wird Hören zu Lesen und das Diktat zum Schreiben nach Ziffern, «Zähl laut
  weiter» fällt weg. Eine Zahl ohne Aufnahme steht da, ist aber nie zu hören.
- **Speicher**: `nea.igel.zahlen`, nie der Lernstand des Kurses (unten). Ohne Netz geht
  das Zählen wie der Kurs (`KURS_FILES` in `sw.js`).
- `indo-zahlen.js` (`ZAHLEN_INDO`) rechnet alles ohne Bildschirm: die Zahlwörter hin und
  zurück, aus welchen Aufnahmen eine Zahl besteht, Planer, Aufgaben, Diagnose und Stand.
  `zaehlen.js` zeigt es auf Perciks Bühne. `node pieks/pruefe.mjs` prüft es in
  Prüfung 21 (von 23; die letzte gilt dem Service Worker).

## So lernt Nea die Wörter
1. Aus 210 Einträgen werden 209 **Karten** in 25 Lernzielen. Im Album, im Wörterheft des
   Kurses (Reiter «Französisch»; gibt es nur einen Kurs, heisst er «Wörter»), wählt man,
   welche Lernziele dran sind. Im Indonesisch sind es 223 Karten in 25 Lernzielen.
2. Jede Karte hat eine **Stufe** 0 bis 5, gezeichnet als Erdbeere: Samen, Knospe, Blüte,
   grüne, halbrote und reife Erdbeere. Bei Percik wächst Reis (siehe oben).
3. Pro Stufe entscheidet eine **Leitaufgabe** über Auf- und Abstieg: kennenlernen und
   zweimal wiedererkennen, dann hören, legen und ab Stufe 3 frei schreiben. Sätze
   werden gehört, geordnet und gebaut, aber nie getippt.
4. **Nebenaufgaben** (Artikel, Akzente, Lauschen, Diktat, Lücke; im Indonesisch ohne
   Artikel und Akzente) üben, was bei dieser Karte wackelt. Sie bewegen die Stufe nie.
5. Nach einem Aufstieg ist die Karte nach 1, 2, 4, 7 und 21 Tagen wieder fällig, eine
   reife nach 45 und dann nach 90 Tagen. Der schnellste Weg zur reifen Erdbeere dauert
   14 Tage, zum goldenen Reis ebenso.
6. Ein Fehler in der Leitaufgabe kostet eine Stufe (nie unter die Blüte, von reif auf
   Stufe 3), und die Karte ist morgen wieder dran. Pro Tag steigt eine Karte höchstens
   einmal auf und einmal ab.
7. Wiederholen kommt vor Neuem: höchstens 4 neue Wörter pro Runde und 6 pro Tag (im
   Elternbereich 4, 6, 9 oder 12), in jedem Kurs für sich.
8. Warten zu viele Wörter (mehr als 14 fällig oder mehr als 16 auf Stufe 1 und 2), gibt
   es vorerst keine neuen. Sätze kommen erst, wenn acht Karten gelernt sind.
9. Ist für heute alles geübt, gibt es keine Füll-Runden. «Frei üben» und im Französisch
   «Für den Test üben» (alles schriftlich, im Album bei jedem Lernziel) gehen immer und
   ändern keine Stufe.
10. Der Lernstand hängt an der Karte und am Datum, nicht an der Runde: Jede Antwort
    wird sofort verbucht und gespeichert.

Das alles rechnet `lernen.js`, ohne Bildschirm und ohne Uhr, für jede Sprache mit ihrem
Profil (`Lernen.kurs`); `node pieks/pruefe.mjs` prüft es für beide.

## Hilfe beim Rechnen
- **Tipp** (Glühbirne): Pieks sagt, wie man vorgeht. Weitere Tipps zeigen Schritt für
  Schritt den Lösungsweg, aber nie das Ergebnis. Bei Volumen erscheint die Liter-Treppe.
- **Fehler-Diagnose**: Pieks erkennt typische Fehler, z.B. «Nenner zusammengezählt»,
  «Kehrwert vergessen», «um eine Stelle verrutscht (Einheit)», «noch nicht gekürzt»,
  «knapp daneben».
- Nach dem 2. Fehlversuch gibt es den Knopf «Lösung», nach dem 3. erscheint der
  Lösungsweg automatisch. Dann tippt Nea das Ergebnis selbst ein.
- **Notizblock**: Häuschenpapier zum Mitrechnen mit Finger oder Stift.

## Belohnungen
Eine Kasse für alle Fächer: Äpfel, Serie, Tagesziel, Ränge und Erfolge zählen Mathe,
Französisch und Indonesisch zusammen.
- **Äpfel in Mathe** pro Aufgabe: Einfach 3, Mittel 4, Schwer 5. Jeder Fehler und jeder
  Tipp kostet einen Apfel, mindestens 1 gibt es immer.
- **Äpfel in den Sprachkursen**: je nach Übung 1 bis 4 (Tabelle oben); im zweiten Versuch,
  bei einer Wiederholung und beim freien Üben 1. Wird aus einer Karte eine Erdbeere oder
  eine Rispe (Stufe 3), gibt es 2 dazu, wird sie reif, 5. Eine fertige Runde bringt 3,
  eine ohne Fehler 5 mehr (beim Zählen eine mit drei Sternen).
- Bonus für Serien (5, 10, 15 … in Folge) und für das Tagesziel, in allen Fächern.
- **Garderobe**: 18 Teile (Krone, Zauberhut, Astronautenhelm, Brille …), von 30 bis 800
  Äpfel. Gekauftes gehört allen; Pieks, Pirouette und Percik haben je ihr eigenes Outfit
  und tragen es überall in der App. Ein Schalter über der Vorschau wählt, wer anprobiert.
  Sitzt ein Teil bei einer Figur nicht, rückt ihre Datei es zurecht (`ITEM_HOERNCHEN`,
  `ITEM_OTTER`).
- **Ränge**: 13 Ränge nach allen je gesammelten Äpfeln (Laub-Neuling bis Galaktische
  Igel-Meisterin).
- **Erfolge**: 62 Stück: 27 wie bisher (Serien, Fleiss, Nachteule, alle Tiere entdeckt …),
  16 fürs Französisch (Erstes Wort, Erste Ernte, Satzbaumeisterin, Partnerlook …) und 19
  fürs Indonesisch mit Percik (Erster Keimling, Ohne Spritzer, Doppelt hält besser,
  Dreierpack für Rechnen, Französisch und Indonesisch am selben Tag, Wie Drillinge, wenn
  alle drei dasselbe tragen …), darunter zwei fürs Zählen: Zahlenfischerin (in allen sechs
  Bereichen eine Runde, 20 Äpfel) und Tausendsassa (überall drei Sterne, 50 Äpfel). Die
  Erfolge eines Kurses stehen erst in der Liste, wenn seine Lehrerin oder sein Lehrer da
  ist; was nur mit Perciks Stimme geht (Gespitzte Ohren, Plaudertasche), erst mit seinen
  Aufnahmen, Dreierpack und Wie Drillinge nur mit Pirouette, die zwei des Zählens nur, wenn
  es das Zählen gibt. `node pieks/pruefe.mjs` hält die Zahlen fest (Prüfung 20).
- **Tagesziel**: Ring oben rechts, im Elternbereich einstellbar (5–30 Aufgaben oder
  Wörter). In den Sprachkursen zählt jede Karte einmal pro Runde.

## Waldbesucher und Album
- 19 Besucher ziehen über die Lichtung: Fuchs, Eichhörnchen, Dachs, Maus, Maulwurf,
  Eule, Fledermaus, Glühwürmchen, Wildgänse, Drachen … und ganz selten ein Goldkäfer
  oder ein UFO. Während einer Runde im Französisch oder Indonesisch kommt niemand vorbei.
- Antippen gibt Äpfel und beim ersten Mal einen Album-Eintrag. Danach erzählt Pieks bei
  jedem Tipp **einen anderen Fakt** zum Besucher. Keiner kommt doppelt, bis alle erzählt
  sind, auch über Tage hinweg; dann kommt immer der, der am längsten her ist. Das
  Schildchen am Tier zählt mit («Fakt 5 von 21»), der letzte fehlende bringt 10 Äpfel.
  Solange Pieks von einem Tier erzählt, reagiert auf weitere Tipps nur das Tier: So
  verbraucht schnelles Tippen keine Fakten, die Nea nicht gehört hat.
- Jeder Besucher hat mindestens zehn Fakten, die vom Winter um die zwanzig: Dann kommen
  nur wenige, jeder dafür oft. Es sind 229 eigene (`BESUCHER` in `texte.js`) und die aus dem
  Katalog, die zu ihm passen (`tier` in `fakten.js`). Igel-Cousin Stups bringt alle Igel-Fakten
  mit, das UFO alle übers Weltall.
- Manche kommen nur zu bestimmten Zeiten (Eule und Dachs nur abends, Glühwürmchen
  nur in Sommernächten, Wildgänse im Frühling und Herbst). Das Album verrät es.
- Tag/Nacht nach der echten Uhrzeit, Jahreszeiten nach dem Datum (Herbstlaub,
  Schnee im Winter, Blüten im Frühling).
- Im Album öffnet ein Tipp auf einen Besucher seine Seite: alle Fakten, die Nea zu ihm schon
  gehört hat, zum Nochmal-Anhören, und wann er vorbeikommt.
- Das Album hat Besucher, Fakten und für jeden Kurs ein **Wörterheft**: Mit einem Kurs
  heisst sein Reiter «Wörter», mit beiden «Französisch» und «Indonesisch». Dort liegen
  Pirouettes Erdbeerbeet mit allen 210 Wörtern und bei Percik das «Reisfeld von Nea» mit
  allen 223, nach Pelajaran. Jedes Wort lässt sich antippen und anhören (zweimal tippen:
  langsam), auch die, die noch nicht dran waren. «Wörter» und «Auswahl» auf der Karte
  eines Kurses öffnen sein Heft.

## Fakten
- 447 Fakten in 13 Kategorien (Igel, Wald, Tierwelt, Körper, Essen, Erde und Wetter,
  Weltall, Mathe, Messen und Liter, Schweiz mit Zug, Erfindungen, Geschichte, Kurioses).
- Nach jeder dritten richtigen Aufgabe erzählt Pieks einen, keiner doppelt, bis alle
  dran waren; in den Sprachkursen erst am Ende der Runde. Was ein Besucher daraus schon
  erzählt hat, zählt mit. Im Album lassen sich alle gehörten Fakten nochmal anhören.
  Sind alle erzählt, bleiben sie dort, und es kommt einer aus der Hälfte, die am längsten
  her ist.

## Dateien
- `index.html` Aufbau und Landschaft · `stil.css` Aussehen · `app.js` Ablauf, Stimme,
  Äpfel, Fenster, und wer da ist (`FIGUREN`, `KURSE`)
- `aufgaben.js` alle Mathe-Aufgaben (über 400 Vorlagen, mit Zufallszahlen)
- `raetsel-bau.js` baut und prüft die Bilderrätsel (läuft auch in Node) · `raetsel.js`
  zeigt sie, mit Kästchen und Tipp · `raetsel.css` ihr Aussehen
- `texte.js` alles, was Pieks sagt, Besucher, Garderobe, Ränge, Erfolge, die Namen der
  Lehrer und wie ihre Aufnahmen heissen
- `fakten.js` der Faktenkatalog · `grafik.js` Pieks und alle Tiere als SVG
- `vokabeln.js` die 210 Einträge aus dem Buch, was daraus abgeleitet wird, und der
  Baukasten dafür (`kursAufbereiten`), mit dem auch das Indonesisch gebaut ist
- `lernen.js` Lernstand, Runden-Planer, Aufgaben und Urteile, für jede Sprache
  (`Lernen.kurs`) · `pruefe.mjs` prüft sie
- `franz-texte.js` alles, was Pirouette sagt, und was Pieks im Französisch dazu sagt
- `hoernchen.js`, `hoernchen.css` Pirouette als SVG und ihre Bewegungen
- `uebungen.js`, `uebungen.css` die 14 Übungen und die Tastaturen
- `franz.js`, `franz.css` jeder Sprachkurs (`Kurs`): die Runde, die Karte auf der
  Lichtung, das erste Treffen, Album und Elternbereich, die Erfolge; dazu das
  Französisch selbst (`KURS_FRANZ`)
- `indo-vokabeln.js` die 223 indonesischen Einträge und ihr Sprachprofil (`VOK_INDO`)
- `indo-texte.js` alles, was Percik sagt, und was Pieks im Indonesisch dazu sagt
  (`INDO_TEXTE`)
- `otter.js`, `otter.css` Percik als SVG, seine Bewegungen (drehen, schütteln,
  jonglieren) und die Bilder vom Reis
- `indo.js` das Indonesisch (`KURS_INDO`): Perciks erstes Treffen, die Stufen als Reis,
  seine Tipps und Erfolge
- `indo-zahlen.js` die Zahlwörter bis tausend und das Zählen ohne Bildschirm
  (`ZAHLEN_INDO`) · `zaehlen.js`, `zaehlen.css` die Sonderlektion Zählen mit Percik
  (`Zaehlen`)
- `audio/` die Aufnahmen · `make-audio.mjs` erzeugt sie
- `sw.js` und `manifest.webmanifest`: installierbar und offline nutzbar

Kein Build-Schritt, keine Abhängigkeiten: Alles sind Skripte, die `index.html` der Reihe
nach lädt. Fehlt eine Datei, die nur ein Kurs braucht (beim Französisch `franz-texte.js`
und `hoernchen.js`, beim Indonesisch `indo-vokabeln.js`, `indo-texte.js`, `otter.js` und
`indo.js`), fehlt nur dieser Kurs: Mathe und der andere Kurs laufen wie immer, seine
Karte bleibt verborgen. Fehlt `indo-zahlen.js` oder `zaehlen.js`, fehlt nur das Zählen.
`vokabeln.js`, `lernen.js`, `uebungen.js` und `franz.js` brauchen beide. Im Code heisst
das Eichhörnchen `hoernchen` oder `h`, der Otter `otter` oder `o`;
ihre Namen stehen nur in `HOERNCHEN` und `OTTER` in `texte.js` (mit der Aussprache für
die deutsche Stimme: «Piruett», «Pertschik»), dazu von Hand in `index.html`, in
`manifest.webmanifest` und in dieser Datei. Die Kurse heissen im Code `franz` und `indo`
(nie `id`, das ist schon die Kennung jedes Eintrags).

## Wie ein Sprachkurs eingesteckt ist
Französisch und Indonesisch sind dieselbe Maschine mit einer anderen Beschreibung. Was
ein Kurs braucht:
- **Wörter**: ein Global mit denselben Namen wie in `vokabeln.js` (`VOKABELN`, `KARTEN`,
  `LERNZIELE` …), gebaut mit `kursAufbereiten`, dazu ein Sprachprofil `SPRACHE`: Artikel,
  Akzente, Nebenaufgaben, Zähler (beim Otter auch `doppel` und `echo`), Tastatur.
- **Lernen**: `Lernen.kurs(VOK_INDO)` baut daraus ein eigenes Lernmodell mit eigenen
  Zwischenspeichern. `Lernen` selbst ist das Französisch.
- **Kurs**: `Kurs(K)` in `franz.js` baut aus einer Beschreibung (`KURS_FRANZ`,
  `KURS_INDO`) den ganzen Kurs. Die Beschreibung nennt Schlüssel, Speicher, Sprache,
  Lehrer, die Szene des ersten Treffens, die Texte und ihre Vorsilben (`h_`/`p_` bei ihr,
  `o_`/`pi_` bei ihm), Stufen, Tipps und Erfolge. Den Kurs-Bildschirm gibt es nur einmal
  (`Buehne`): Er gehört dem Kurs, der gerade unterrichtet.
- **Sonderlektion**: `K.lektion` nennt eine Lektion, die auf der Bühne des Kurses läuft,
  mit seinem Lehrer und seinen Werkzeugen, aber ohne seinen Lernstand. Beim Otter ist es
  das Zählen (`Zaehlen`, ein Getter, der nachsieht, ob seine Dateien geladen sind), das
  Französisch hat keine. `Kurs(K)` gibt ihr den Chip, den Eintrag im Menü, den Knopf auf
  der leeren Karte, die Zeile für die Eltern, das Zurücksetzen und ihre Erfolge.
- **App**: `FIGUREN` (Pieks `p`, Pirouette `h`, Percik `o`) und `KURSE` (`fr`, `indo`) in
  `app.js`. Lichtung, Album, Garderobe, Erfolge, Elternbereich, Menü und Tasten gehen
  über diese Listen. `geladen()` nennt den letzten `const` jeder Datei des Kurses; fehlt
  einer, gibt es den Kurs nicht.
- Begrüsst wird in der Reihenfolge von `KURSE`, höchstens ein erstes Treffen je Wecken:
  So kommt Percik erst, wenn Pirouette sich vorgestellt hat.
- **Stimme**: `LEHRER` in `texte.js` nennt die Kürzel der Aufnahmen jedes Lehrers,
  `stimmeVon()` sagt, wessen eine Aufnahme ist. Danach richten sich der Klang in der App
  (`KLANG` in `app.js`) und die Stimme in `make-audio.mjs`.

## Als App installieren
- **iPad/iPhone (Safari)**: Teilen (Viereck mit Pfeil) → «Zum Home-Bildschirm».
- **Android, Chrome, Edge**: im Browser-Menü «App installieren», am Computer auch über
  das Symbol rechts in der Adresszeile. Im Elternbereich gibt es dafür einen Knopf,
  sobald der Browser die Installation anbietet.
- Die App heisst «Pieks & Pirouette», unter dem Symbol steht kurz «Pieks». Wer den
  Mathe-Igel schon installiert hat, bekommt das Französisch und das Indonesisch von
  selbst dazu.
- Installiert startet sie im Vollbild und läuft auch ohne Internet: Der Service Worker
  (`sw.js`) speichert die App und holt, solange sie offen ist, alles, was oft gebraucht
  wird: die Sätze von Pieks, den Besuchern, Pirouette und Percik, alle Vokabeln und die
  Zahlwörter des Zählens. Fakten kommen beim ersten Hören dazu.
- Er holt in Schüben: Nach 25 Sekunden beginnt er keinen neuen Abruf mehr, und er hält
  dafür kein Ereignis offen. Die App bittet nach dem Start, nach einem Update, wenn sie
  wieder vorn ist und dazu jede Dreiviertelminute um den nächsten Schub. Ein
  minutenlanger Auftrag an den Service Worker kann in Safari die Anfragen der App
  aufhalten: Bei Capy hingen so nach einem grossen Update die Aufnahmen. Die Bitte heisst
  `schub`; ältere Service Worker hielten auf `vorladen` ein Ereignis offen, bis alles
  geladen war, und liessen den neuen so lange nicht übernehmen.
- Ob eine Aufnahme schon da ist, schlägt er einzeln nach, nie mit `keys()`: Dafür liest
  Safari jede gespeicherte Aufnahme von der Platte, und so lange wartet jede gespeicherte
  Aufnahme, die die App abspielen will. Gemessen im iPhone-Simulator mit 2200 Aufnahmen:
  45 ms ohne, 7.5 bis 21 s während `keys()`, 20 bis 170 ms, während er einzeln
  nachschlägt. Ist alles da, legt er die Marke `vorgeladen.txt` in den Speicher, mit
  einem Prüfwert über alle Aufnahmen, die es zu holen gibt; beim nächsten Start genügen
  die Liste und ein Blick auf die Marke. Kommen Aufnahmen dazu, passt der Prüfwert nicht
  mehr, und er schlägt einmal alle nach. Weil Pieks auf dem iPad tagelang offen bleiben
  kann, sieht er so auch alle zehn Minuten nach, mit der Liste vom Server: Der Browser
  hielte sie sonst zehn Minuten lang für frisch und gäbe kurz nach einem Update noch die
  alte. Diese frische Liste speichert er auch, sonst fiele ein Nachsehen ohne Netz auf
  eine ältere zurück, und er schlüge wieder alle nach. Wird die Uhr des Geräts
  zurückgestellt, sieht er gleich nach. `pruefe.mjs` hält das in Prüfung 22 fest.
- Geholt wird nur, was in `audio/vorhanden.json` steht. Ohne Netz gilt eine Aufnahme,
  die nicht gespeichert ist, einfach als fehlend: Die App zeigt dann den Text.
- Seite, Skripte und `vorhanden.json` kommen zuerst aus dem Netz, damit Änderungen
  sofort ankommen. Aufnahmen kommen zuerst aus dem Speicher: Der Name einer Aufnahme
  ist ein Prüfwert über ihren Text, unter einem Namen ändert sich also nie der Inhalt.
  So wartet auf langsamem WLAN keine Hör-Aufgabe auf den Server.
- Scheitert beim Vorladen ein Abruf, kommt diese Aufnahme ans Ende der Reihe, und nach
  einer kurzen Pause geht es weiter. Erst fünf Fehlschläge in Folge (rund 15 s)
  gelten als «kein Netz», dann versucht es der nächste Schub wieder. Ein Abruf gilt als
  gescheitert, wenn 20 Sekunden lang nichts ankommt, weder die Antwort noch ein Stück
  davon: So hält einer, der hängt, das Vorladen nicht auf, solange die App offen ist, und
  über eine langsame, aber stetige Verbindung kommt auch die grösste Aufnahme an, Pieks'
  Begrüssung (148 KB), die unter 59 kbit/s länger als 20 Sekunden braucht. Fehlt eine
  Aufnahme auf dem Server (404), geht es gleich mit der nächsten weiter. Jede andere
  Antwort ohne Aufnahme (503 bei einer Störung, 429, wenn GitHub bremst) zählt als
  Fehlschlag, mit Pause: So fragt er bei einer Störung je Schub fünfmal, nicht nach allen,
  die fehlen. Ans Ende der Reihe kommt so eine Aufnahme aber nicht, er versucht sie beim
  nächsten Nachsehen wieder. So hält eine einzelne, die immer so antwortet, die anderen
  nicht auf, auch nicht in Chrome, das den Service Worker zwischen zwei Bitten beendet.
  Ist der Speicher voll, holt er bis zum nächsten Nachsehen nichts mehr, statt bei jeder
  Bitte Aufnahmen zu holen und wegzuwerfen.
- Die App selbst gibt eine Aufnahme ebenso erst auf, wenn 20 Sekunden lang kein Stück
  ankommt: So spielt ein langer Fakt auch über eine langsame Verbindung, und der Service
  Worker, dessen Abruf sonst mit ihrem abbräche, speichert ihn.
- Eine schon offene App zeigt Neues erst nach einem Neustart: Die Seite lädt sich nicht
  selbst neu, und auf dem iPad läuft Pieks oft tagelang weiter. Nach einem Update dort
  Pieks im App-Umschalter wegwischen und mit Internet neu öffnen.
- Eine neue Datei der App gehört auch in `FILES` in `sw.js`, sonst fehlt sie ohne Netz,
  bis sie einmal online geladen wurde. Aber erst, wenn es sie auf dem Server gibt: Fehlt
  eine, scheitert die ganze Installation. Die Dateien des Otters und seines Kurses mit dem
  Zählen stehen darum in `KURS_FILES`: Sie kommen einzeln in den Speicher, und fehlt eine,
  installiert sich der Service Worker trotzdem; die App lässt das Indonesisch dann weg,
  ohne `indo-zahlen.js` oder `zaehlen.js` nur das Zählen.

## Vertonung (ElevenLabs)
Gesprochen wird nur Aufgenommenes. `make-audio.mjs` kennt drei Stimmen:

| Stimme | Wer | Was |
|---|---|---|
| `p` | Pieks, «Lucy Fennek» | seine Sätze, Besucher, Fakten und was er im Französisch und im Indonesisch sagt |
| `h` | Pirouette, «Lucie – Jeune Fille Parisienne» | ihre Zeilen und alle französischen Vokabeln |
| `o` | Percik, «Kak Ceria – Cute Kids Storyteller» | seine Zeilen und alle indonesischen Vokabeln |

- Perciks Stimme hat Nea am 21.11.2026 nach Gehör gewählt: Die Männerstimmen waren ihr
  alle zu tief, also spricht eine helle junge Indonesierin den Buben, wie im Trickfilm.
- **Eine Aufnahme, eine Sprache.** Die Stimme entscheidet sich pro Text für eine
  Sprache. Pirouettes Zeilen werden darum in Stücke geteilt: Französische Ausrufe
  stehen in `franz-texte.js` in geschweiften Klammern (`'{Bravo !} Das war genau
  richtig.'`) und sind eigene Aufnahmen; die App fügt die Stücke beim Sprechen
  zusammen. Gleiche Stücke gibt es nur einmal. Vokabeln stehen nie in einer Zeile,
  sie kommen immer als eigene Aufnahme dazu. Bei Percik ebenso, mit indonesischen
  Ausrufen in `indo-texte.js`.
- **Dateinamen**: `audio/<kennung>.mp3`, die Kennung ist ein Prüfwert über den
  gesprochenen Text. Pieks' Dateien heissen nur so; bei Pirouette steht davor, was es
  ist: `hd-` deutsches Stück, `hf-` französisches Stück, `f-` Vokabel, `fl-` Vokabel
  langsam. Bei Percik ebenso `od-` deutsches Stück, `oi-` indonesisches Stück, `i-`
  Vokabel, `il-` Vokabel langsam. Am Kürzel erkennt `stimmeVon()` in `texte.js` die
  Stimme. Ändert sich ein Text, entsteht eine neue Datei, und die alte wird als
  verwaist gemeldet.
- **Gruppen**, in dieser Reihenfolge vertont: `pieks`, `besuch`, `hoernchen` (ihre
  Stücke), `otter` (seine), `wort` (209 Einträge, wie sie beim Kennenlernen klingen),
  `form` (78 einzelne Formen, nach denen die Aufgaben fragen), `langsam` (258 davon
  nochmal langsam: alles mit mehr als einem Wort), dann dasselbe auf Indonesisch:
  `iwort` (223), `iform` (2), `ilangsam` (55), dazu `izahl` (die Zahlwörter des Zählens),
  zuletzt `fakt`. Vokabeln und Zahlwörter werden mit Tempo 0.85 gesprochen, langsame mit
  0.7, alles andere mit 1.
- **Zahlen** sind alle am Stück aufgenommen, 0 bis 1000, zusammen 1001
  (`ZAHLEN_INDO.alleZahlClips`). 17 davon sind dieselbe Datei wie ihre Vokabel aus
  Pelajaran 2, die übrigen 984 sind `izahl`. Aus zwei Stücken zusammengesetzt («tiga ratus»
  und «empat puluh lima») klang 345 wie zwei Teile: Die Stimme sinkt am Ende des ersten
  Stücks ab. Langsam spielt die App eine Zahl aus denselben Aufnahmen Stück für Stück
  (`ZAHLEN_INDO.langsam`): Hunderter, Zehner und Einer einzeln.
- Jede Aufnahme bekommt einen gedachten Satz davor mit, der nicht gesprochen wird
  («Elle dit en français : …», «Dia berkata dalam bahasa Indonesia: …»). Er legt Sprache
  und Ton fest. Lehnt ElevenLabs ihn ab, wird einmal ohne ihn aufgenommen; das Skript
  nennt diese Aufnahmen am Schluss, damit man sie anhört.
- Einen gedachten Satz danach bekommen nur Pieks und Pirouette. Percik bekommt keinen: Seine
  Stimme hängte den ersten Laut dieses Satzes an die Aufnahme, mal deutlich hörbar («s»
  von «Sekarang …», «k» von «Kamu …»), mal leise nach einer Pause («h», «l»). Ohne Satz
  danach ist nichts davon messbar. Bei einer neuen Stimme zuerst ohne Satz danach probieren.
- Ab und zu bricht eine Aufnahme mitten im letzten Laut ab (zwei der 891 Zahlen über
  hundert, «tiga ratus dua» und «tiga ratus tujuh puluh satu»): Die Stimme bleibt bis
  zuletzt laut, danach kommt keine Stille. Bei langen Zahlen macht die Stimme manchmal
  mitten drin eine Pause (20 der 891, 0,17 bis 0,36 s, meist nach «ratus»); die
  Zahlwörter bis hundert haben höchstens 0,14 s. Nach jeder Aufnahme darum die Enden und
  die längste Pause messen; eine solche Datei löschen und das Skript nochmal starten. Die
  zweite Aufnahme war fast immer gut, eine Zahl brauchte drei.
- Zweimal stimmte der Inhalt nicht: «tujuh ratus tujuh puluh tujuh» endete auf einem
  verwaschenen «tiga», in «sembilan ratus tujuh puluh sembilan» steckte ein Laut zu viel.
  Gefunden hat das ein Vergleich jeder Zahl mit den anderen neuen Aufnahmen, die dieselben
  Wörter haben: gleiche Stimme, gleiches Tempo, also klingt dasselbe Wort überall gleich,
  und ein Wort, das seinen Geschwistern nicht gleicht, fällt auf.
- Zusammen sind das 3663 Aufnahmen: 1201 von Pieks, 855 von Pirouette (310 Stücke und 545
  Vokabeln: 209 + 78 + 258) und 1607 von Percik (343 Stücke und 1264 Vokabeln und Zahlen:
  223 + 2 + 55 + 984). Bis Percik dazukam, waren es 1776; mit ihm kamen 52 Sätze von Pieks
  dazu (was er im Indonesisch sagt und die Namen der neuen Erfolge), im Dezember 2026 noch
  196 (194 Fakten zu den Besuchern und zwei Sätze, wenn alle gesammelt sind), dann 151 mit
  dem Zählen (7 Sätze von Pieks, 51 Stücke von Percik, 93 Zahlwörter) und die 891 Zahlen
  über hundert, die bis dahin aus zwei Stücken zusammengesetzt waren. Mit den
  Bilderrätseln kamen 25 Sätze von Pieks dazu.

Ablauf:
1. Texte ergänzen: `texte.js`, `fakten.js`, `franz-texte.js`, `indo-texte.js`,
   `vokabeln.js` oder `indo-vokabeln.js`.
2. `node pieks/make-audio.mjs --dry` zeigt, was fehlt, wie viele Zeichen es sind und was
   es etwa kostet. Es schreibt und löscht nichts.
3. `ELEVENLABS_API_KEY=… node pieks/make-audio.mjs` vertont nur das Fehlende. Reicht das
   Kontingent nicht, bricht es sauber ab; nochmal starten macht weiter. Der Schlüssel
   steht nur in der Umgebung, nie im Repo.
4. Neue Aufnahmen anhören, vor allem die fremdsprachigen Stücke (`hf-`, `oi-`: richtige
   Sprache?) und die Vokabeln (Anfang nicht abgeschnitten?). Ab und zu kommt eine
   Aufnahme in einer fremden Stimme heraus: eine Oktave tiefer, geschrien oder schrill (im
   November 2026 16 von 905). Solche Dateien löschen und das Skript nochmal laufen lassen.
5. In `sw.js` die «Stand»-Zeile ändern, damit Geräte die neuen Aufnahmen holen, und
   `audio/` mit `vorhanden.json` committen. Wurden bestehende Aufnahmen neu gesprochen
   (`--force`, gleiche Dateinamen), dort stattdessen `CACHE` hochzählen. Das ist
   Pflicht: Die App spielt Aufnahmen zuerst aus dem Speicher des Geräts, ohne neuen
   `CACHE` bliebe dort für immer die alte Fassung. Der neue `CACHE` wirft alle
   gespeicherten Aufnahmen weg, der nächste Start holt sie neu. Auch am eigenen
   Rechner spielt die App die alte Fassung, bis `CACHE` hochgezählt ist; zum Anhören
   vorher in den Entwicklerwerkzeugen unter Application → Service Workers «Bypass for
   network» einschalten.

Optionen:
- `--dry` nur zeigen · `--aufraeumen` verwaiste Dateien löschen
- `--nur <gruppe>` nur eine Gruppe · `--stimme p|h|o` nur eine Stimme
- `--voice <id>` andere ElevenLabs-Stimme, nur zusammen mit `--stimme`
- `--speed <n>` anderes Tempo (0.7–1.2), nur zusammen mit `--nur`
- `--force` auch neu aufnehmen, was es schon gibt; nur zusammen mit `--nur` oder
  `--stimme`, damit nie aus Versehen alles neu gesprochen wird. Danach `CACHE` in
  `sw.js` hochzählen (Schritt 5)
- `--probe <n> --probe-ordner <pfad>` Hörprobe: n immer gleiche Aufnahmen von Pirouette,
  mit `--stimme o` von Percik (bei 20: zehn deutsche Stücke, vier fremde, vier Vokabeln,
  zwei langsame) nach `<pfad>/<voice-id>/`. `audio/` und `vorhanden.json` bleiben
  unberührt. So lässt sich eine andere Stimme anhören: `--probe 20 --probe-ordner ~/probe
  --stimme h --voice <id>`.

Fehlt eine Aufnahme, zeigt die App den Text trotzdem an; Fakten mit Ton kommen zuerst
(`audio/vorhanden.json`). Beim Abspielen bringt die App alle Aufnahmen auf dieselbe
Lautstärke und nimmt bei Pirouette das Rauschen weg. Perciks Stimme ist sauber: Bei ihm
drückt nur der Begrenzer die scharfen Spitzen, wie bei ihr (`KLANG` in `app.js`). Zahlen
in Fakten liest die Stimme automatisch als Wörter, Schweizer «ss» nach langem Vokal wird
für die Stimme zum scharfen S (siehe `texte.js`). Französischer und indonesischer Text
geht nie durch diese Regeln.

## Statistik und Fortschritt
- Die Tages-Statistik liegt unter `bruchrechnen_stats_v1` (Mathe und Sprachen zusammen,
  der Französisch-Anteil im Feld `fr`, der indonesische in `indo`; gerechnet ist, was
  übrig bleibt). Ansehen und löschen im Elternbereich.
- Äpfel, Album, Garderobe und Erfolge liegen unter `nea.igel.stand`, das Outfit jeder
  Figur in `an` (Pieks), `anH` (Pirouette) und `anO` (Percik).
- Der Französisch-Lernstand (Karten, Lernziele, Zähler) liegt für sich unter
  `nea.igel.franz`, der indonesische unter `nea.igel.indo`. Ein Fehler im einen Speicher
  lässt die anderen ganz. Im Elternbereich je Kurs: Übersicht nach Stufen, «Neue Wörter
  pro Tag» und «Französisch-Fortschritt löschen» oder «Indonesisch-Fortschritt löschen»
  (Äpfel, Auswahl und der andere Kurs bleiben).
- Das Zählen hat seinen eigenen Speicher `nea.igel.zahlen` (Sterne je Bereich, knifflige
  Zahlen, was Percik schon erklärt hat) und liest oder schreibt nie `nea.igel.indo` oder
  `nea.igel.franz`. Beim Indonesisch im Elternbereich steht eine Zeile dazu («Zählen mit
  Percik: 9 von 18 Sternen · zuletzt 21–99 · knifflig: 13, 30, 47»), und «Indonesisch-
  Fortschritt löschen» löscht auch ihn. In der Tages-Statistik zählt es zum Indonesisch.
- Alles nur im Browser (localStorage), pro Gerät & Browser, kein Cloud-Sync.
