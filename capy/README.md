# Zahlen-Capy — Yunas Zahlenpyramiden, mit Bilderrätseln, der Uhr und Russisch vom Lama

URL: https://y7.ai/capy/ (vorher /pyr/). Gebaut für das Tablet (quer und hochkant),
läuft auch auf dem Handy und am Computer. Installierbar und ohne Internet spielbar.

## Zahlenpyramiden mit Capy
- Zwei Steine nebeneinander ergeben den Stein darüber. 18 Stufen, von drei Stockwerken
  bis 10 bis zu sechs Stockwerken bis 100; die Stufe passt sich an, wie gut es läuft.
- Ein Tipp auf «Stufe» oben links öffnet **leichter / schwerer**: Das gilt sofort, mit einer
  neuen Pyramide, und bleibt gespeichert. Danach passt sich die Stufe wieder an.
- Jede Pyramide bringt eine Mandarine. In der **Schatzkiste** (Tipp auf den Zähler) holt
  Yuna damit Hüte für Capy, schaut das Tier-Album an und hört alle Fakten nochmal.
- Freunde kommen nach 2, 4, 7, 11, 16, 22, 30, 40, 55, 75 und 100 Pyramiden.
- Die Landschaft folgt Jahreszeit und Sonne in Zug. Zum Ausprobieren:
  `?jz=winter` (fruehling, sommer, herbst) und `?zeit=nacht` (tag, abend).

## Bilderrätsel
Jedes Bild ist eine Zahl, gleiche Bilder sind gleich viel: «🍎 + 🍎 = 10, 🍎 + 🍌 = 9,
🍌 = ?». Der Knopf mit Kreis und Quadrat oben in der Kopfzeile (oder «Bilderrätsel» auf der
Begrüssungskarte) öffnet die **Rätsel-Ecke**. Bilder: Formen, Früchte, Tiere und Sachen, je
Rätsel aus einem Thema, gezeichnet wie der Rest des Spiels.

- **12 Stufen**: 1 zwei gleiche · 2 drei gleiche · 3 zwei Bilder · 4 Bilder mischen · 5 drei
  Bilder · 6 bis 50 · 7 Minus · 8 Minus bis 50 · 9 Mal · 10 Mal bis 100 (Zeilen durcheinander) ·
  11 Gruppen (drei Bananen auf einem Kärtchen sind dreimal eine Banane) · 12 Punkt vor Strich.
  Mal steht als Malpunkt da, wie in der Schule.
- **Stufe**: Oben in der Karte stehen **leichter** und **schwerer**, sie gelten sofort mit
  einem neuen Rätsel und bleiben gespeichert. Sonst: ohne Fehler eine Drittelstufe hinauf,
  mit vielen Fehlern oder Tipps etwas hinunter.
- **Eingabe**: grosse Zahlentasten und ✓, wie bei den Pyramiden.
- **Falsch**: Beim ersten Mal sagt Capy, was wohl los ist (Gruppe wie ein Bild gezählt, von
  links gerechnet statt zuerst Mal, Plus statt Minus) oder lässt die Zeile leuchten, mit der
  man anfangen kann. Ab dem zweiten Mal kommen Tipps von selbst, beim dritten Mal Zahlen.
- **Kästchen**: Unter dem Rätsel hat jedes Bild ein Kästchen (Stift, Bild = __), dort schreibt
  Yuna auf, wie viel das Bild ist. Ein Tipp auf ein Kästchen, und die Zahlentasten schreiben
  dorthin; ✓ oder ein Tipp auf die Antwort geht zurück zur Antwort. In einem vollen Kästchen
  ersetzt die nächste Ziffer die alte Zahl. Die Zahlen stehen nur im Kästchen, nicht an den
  Bildern. Beim ersten Rätsel erklärt Capy es einmal.
- **Tipp** (Glühbirne): Zuerst schaut Capy die Kästchen an. Richtige werden grün mit Häkchen
  und bleiben so («Was du aufgeschrieben hast, stimmt!», dann der nächste Tipp). Ist eine Zahl
  falsch, wird ihr Kästchen orange und die Zeile leuchtet, aus der sie folgt («Diese Zahl stimmt
  noch nicht. Die leuchtende Zeile hilft dir.»). Leere Kästchen sind kein Fehler; eine falsche
  Zahl zeigt Capy einmal, steht sie beim nächsten Tipp noch da, geht es weiter wie sonst.
  Dann: die Zeile mit «?» für das nächste Bild, das noch nicht grün ist («Schau mal: ? + ? =
  10»), dann bekommt das Bild seine Zahl («5 + 5 = 10»), Bild für Bild; am Ende die Frage
  («Rechne: 5 + 4»). Ab dem zweiten Fehlversuch kommen diese Tipps von selbst, mit den Kästchen.
- Jedes Rätsel bringt eine Mandarine, wie eine Pyramide.

Die Rätsel baut `raetsel-bau.js`, ohne Browser. Jedes Rätsel hat genau eine Lösung in ganzen
Zahlen (nachgerechnet von 0 bis 200), lässt sich Zeile für Zeile lösen, ohne zu raten, und
bleibt in Zahlen, die zur Stufe passen. `node capy/pruefe.mjs` rechnet je Stufe 400 Rätsel
mit einem eigenen Löser nach. Texte und Bilder: `raetsel-texte.js`.

## Die Uhr mit Capys Kuckucksuhr
Die Uhr oben in der Kopfzeile zeigt die echte Zeit; ein Tipp darauf (oder «Uhr lernen» auf
der Begrüssungskarte) öffnet die **Uhr-Ecke**. Capy erklärt, Yuna liest, stellt und tippt.
Einmal am Tag, wenn noch keine Uhr dran war, erinnert Capy nach einer Pyramide daran.

- **Karte**: zuerst die Zeigeruhr, dann die Digitaluhr, je Station eine kleine Uhr mit Sternen.
  1 volle Stunden · 2 halb · 3 Viertel nach · 4 Viertel vor · 5 alle Viertel · 6 fünf, zehn,
  zwanzig nach/vor · 7 fünf vor/nach halb · 8 alles gemischt (ohne Hilfen) ·
  9 Digitaluhr mit vollen und halben Stunden · 10 Digitaluhr genau · 11 Tag und Nacht
  (24 Stunden, «plus zwölf») · 12 jede Minute. Die nächste Station geht auf, wenn die davor geschafft ist.
- **Eine Runde**: Capy erklärt mit der Uhr (die Zeiger bewegen sich mit), dann acht bis zehn
  Aufgaben und zum Schluss Paare. Was daneben geht, kommt in derselben Runde nochmal.
- **Aufgaben**: Uhr lesen (drei Zeiten zur Wahl, die falschen sind typische Verwechslungen
  wie halb vier ↔ halb drei oder nach ↔ vor), Uhr stellen (Zeiger mit dem Finger drehen, der
  kurze wandert mit wie bei einer echten Uhr), hören und die passende Uhr finden, Digitaluhr
  lesen, Zeit eintippen, Zeiger nach der Digitaluhr stellen, Tag und Nacht, jede Minute.
- **Hilfen**: kurzer Zeiger und Stunden blau, langer Zeiger und Minuten lila, auch auf der
  Digitaluhr. Je nach Station zeigt das Zifferblatt die vergangenen Minuten als Kuchenstück,
  rechts «nach» und links «vor», und die Minutenzahlen. Die Glühbirne zeigt alle Hilfen und
  gibt einen Tipp. Zweimal falsch gestellt: gestrichelte Zeiger zeigen, wo es hingehört.
- **Kuckuck**: Bei jeder vollen Stunde ruft er so oft, wie es Uhr ist, am Ende der Runde einmal pro Stern.
- **Capys Tag**: kleine Geschichten («Am Abend geht Capy schlafen.») zu passenden Zeiten.
- **Uhr spielen**: frei drehen, Capy liest die Zeit vor, «Jetzt» zeigt die echte Zeit. Ab
  der Digitaluhr steht sie daneben, ab «Tag und Nacht» läuft sie über 24 Stunden.
- **Üben** nimmt, was am wackligsten ist und am längsten her. Mandarinen gibt es wie beim Lama.

Inhalte und alles, was Capy dort sagt: `uhr-texte.js`. Die Zeiten in Worten («fünf vor halb
vier») baut `uhrZeitwort()`; jede Fünf-Minuten-Zeit ist als ganzer Satz vertont («Es ist …»,
«Stell die Uhr auf …»), die Digitaluhr aus Stunde und Zahl («fünfzehn Uhr» + «dreissig»).

## Russisch mit dem Lama
Capys Freundin ist ein Lama aus Russland und heisst **Пупок** (Pupok, «Bauchnabel»), so
hat es Yuna ausgesucht. Es kommt nach der dritten Pyramide und stellt sich vor (ein Tipp
auf den Namen oben in der Russisch-Ecke, und es sagt ihn nochmal). Danach steht es auf
der Wiese, jubelt manchmal auf Russisch
mit, und ein Tipp darauf (oder der Lama-Knopf oben, oder der blaue Knopf auf der
Begrüssungskarte) öffnet die **Russisch-Ecke**.

- **Karte**: 14 Matrjoschkas, eine pro Station. Jede Station bringt zwei bis fünf
  Buchstaben, in einer Reihenfolge, mit der man früh ganze Wörter lesen kann
  (А О К Т М → МАМА, ТОМАТ, КАКАО; dann Э Л → «Это лама.»). Nach Station 14 kennt Yuna alle 33.
- **Buchstaben** sind «wie bei uns» (А, О, К, Т, М: sehen aus und klingen wie bei
  uns), «Schwindler» (Н, С, Р, В, У, Е, Х: sehen aus wie unsere, sagen aber etwas
  anderes) oder neu. Jeder hat ein Merkwort mit Bild und einen eigenen kurzen Satz.
- **Eine Runde** (5–7 Minuten): neue Buchstaben, dann Wörter, die sich damit lesen
  lassen, Zauberwörter zum Nachsprechen (Привет, Спасибо …), die Zahlen 1 bis 10, ein
  kleiner Satz, zwei Wiederholungen und zum Schluss Paare. Was daneben geht, kommt in
  derselben Runde nochmal. Sterne nach Fehlern, Mandarinen fürs Mitmachen.
- **Aufgaben**: Buchstaben hören und finden, «Wie klingt er?», Bild zum Buchstaben,
  Wort lesen → Bild, Bild → Wort, Wort hören, Wort aus Buchstaben legen, Satz lesen,
  Satz aus Wörtern bauen, Zauberwort hören, Zahl hören, Paare. Alles mit Tippen.
- **Wiederholen** nimmt, was am wackligsten ist und am längsten her. **Alphabet** und
  **Wörter** zeigen alles, was schon dran war, zum Antippen und Anhören (zweimal tippen:
  langsam).
- Ohne Ton fallen die reinen Hör-Aufgaben weg.

Inhalte und alles, was das Lama sagt: `russisch-texte.js`. `node capy/pruefe.mjs` prüft,
dass jedes Wort und jeder Satz mit den bis dahin gelernten Buchstaben lesbar ist, kein
Bild doppelt vorkommt und Deutsch und Russisch sauber getrennt sind.

## Dateien
- `index.html` Pyramiden, Capy, Schatzkiste, Landschaft, Stimme
- `texte.js` alles, was Capy sagt, Freunde, Tiere, Hüte, Fakten
- `russisch-texte.js` Buchstaben, Stationen, Wörter, Sätze, Zauberwörter, Sätze des Lamas
- `russisch.js`, `russisch.css` das Lama, seine Ankunft und die Russisch-Ecke
- `uhr-texte.js` Stationen, Zeiten in Worten, Geschichten, alles, was Capy in der Uhr-Ecke sagt
- `uhr.js`, `uhr.css` die Kuckucksuhr, die Digitaluhr und die Uhr-Ecke
- `raetsel-bau.js` Stufen, Rätsel bauen und lösen (auch für `pruefe.mjs`)
- `raetsel-texte.js` Bilder je Thema, alles, was Capy in der Rätsel-Ecke sagt
- `raetsel.js`, `raetsel.css` die Rätsel-Ecke
- `pruefe.mjs` prüft die Russisch-, Uhr- und Rätsel-Inhalte und den Service Worker · `make-audio.mjs` vertont alles
- `sw.js`, `manifest.webmanifest` installierbar und offline
Fehlen die Russisch-, Uhr- oder Rätsel-Dateien, läuft Capy wie immer.

## Offline
- Der Service Worker (`sw.js`) speichert die App und holt, solange sie offen ist, alle
  knapp 1500 Aufnahmen (rund 30 MB). Seite und Skripte kommen zuerst aus dem Netz, damit
  Änderungen sofort ankommen, Aufnahmen zuerst aus dem Speicher: Ihr Name ist ein
  Prüfwert über den Text, unter einem Namen ändert sich also nie der Inhalt.
- Er holt in Schüben: Nach 25 Sekunden beginnt er keinen neuen Abruf mehr, und er hält
  dafür kein Ereignis offen. Die App bittet nach dem Start, nach einem Update, wenn das
  Netz zurück ist, wenn sie wieder vorn ist und dazu jede Dreiviertelminute um den nächsten
  Schub. Die Bitte heisst `schub`: Ältere Service Worker lasen auf `vorladen` jedes Mal
  den ganzen Speicher.
- Ob eine Aufnahme schon da ist, schlägt er einzeln nach, nie mit `keys()`: Dafür liest
  Safari jede gespeicherte Aufnahme von der Platte, und so lange warten die Aufnahmen, die
  die App abspielen will. Gemessen im iPhone-Simulator: `keys()` braucht 1.3 bis 2.5 s, und
  eine gespeicherte Aufnahme kommt so erst nach 1.2 bis 2.4 s statt nach 7 bis 12 ms;
  schlägt er einzeln nach, bleibt es bei 3 bis 8 ms. Ist alles da, legt er die Marke
  `vorgeladen.txt` in den Speicher, mit einem Prüfwert über alle Aufnahmen; beim nächsten
  Start genügt ein Blick darauf. Kommen Aufnahmen dazu, passt der Prüfwert nicht mehr, und
  er schlägt einmal alle nach. Solange die App offen ist, sieht er alle zehn Minuten wieder
  nach, so holt er auch, was beim letzten Mal nicht kam.
- Scheitert ein Abruf, kommt die Aufnahme ans Ende der Reihe; erst fünf Fehlschläge in
  Folge (rund 15 s) gelten als «kein Netz», dann versucht es der nächste Schub. Ein Abruf
  gilt als gescheitert, wenn 20 Sekunden lang nichts ankommt, weder die Antwort noch ein
  Stück davon: So hält einer, der hängt, nichts auf, und über eine langsame, aber stetige
  Verbindung kommt auch die grösste Aufnahme (176 KB) an, wenn sie länger braucht. Bei 404
  geht es gleich weiter; jede andere Antwort ohne Aufnahme (503 bei einer Störung, 429,
  wenn der Server bremst) zählt als Fehlschlag, mit Pause, und die Aufnahme kommt erst beim
  nächsten Nachsehen wieder dran. So fragt er bei einer Störung je Schub nur fünfmal. Ist
  der Speicher voll, holt er bis zum nächsten Nachsehen nichts mehr. `pruefe.mjs` hält das
  fest.
- Eine schon offene App zeigt Neues erst nach einem Neustart: Nach einem Update auf dem
  iPad Capy im App-Umschalter wegwischen und mit Internet neu öffnen.

## Speicher (nur im Browser, pro Gerät)
- `y7.pyr.stand`: Stufe, Pyramiden, Mandarinen, Hüte, Album, Fakten, Einstellungen
- `y7.capy.russisch`: ob das Lama schon da ist, geschaffte Stationen, Stärke jedes
  Buchstabens, Worts und Satzes. «Russisch-Fortschritt löschen» im Elternbereich
  (Fragezeichen) löscht nur das Gelernte; das Lama bleibt.
- `y7.capy.uhr`: geschaffte Stationen mit Sternen, Stärke je Art von Zeit (halb, Viertel vor,
  Digitaluhr …), Tag der letzten Runde. «Uhr-Fortschritt löschen» im Elternbereich.
- `y7.capy.raetsel`: Stufe, gelöste Rätsel, was schon angekündigt wurde (Minus, Mal, Gruppen …).
  «Rätsel-Fortschritt löschen» im Elternbereich.

## Vertonung (ElevenLabs)
| Stimme | Wer | Dateien |
|---|---|---|
| `c` | Capy, «Sandra Squirrel – Quirky Explorer» (auch in der Uhr- und Rätsel-Ecke) | `audio/<prüfwert>.mp3` |
| `l` | das Lama, «Kate – Multilingual Storyteller» (Russisch und Deutsch) | `audio/l-<prüfwert>.mp3`, langsam `audio/ll-…` |

- Der Dateiname ist ein Prüfwert über den gesprochenen Text: Ändert sich ein Satz,
  entsteht eine neue Datei.
- Zeilen des Lamas mischen Sprachen: `'{Молодец!} Das war richtig.'`. Russisches in
  geschweiften Klammern ist eine eigene Aufnahme; die App hängt die Stücke aneinander.
  Wörter und Sätze gibt es normal (Tempo 0.9) und langsam (0.7).
- Die App bringt die Aufnahmen des Lamas auf Capys Lautstärke, bevor sie die Stille am
  Rand abschneidet (sonst gingen leise Anfänge wie с, ф, х verloren).

Ablauf:
1. Texte ändern, `node capy/pruefe.mjs`.
2. `node capy/make-audio.mjs --dry` zeigt, was fehlt.
3. `ELEVENLABS_API_KEY=… node capy/make-audio.mjs` vertont das Fehlende (in der
   Cloud-Umgebung zusätzlich `NODE_USE_ENV_PROXY=1`). Der Schlüssel steht nie im Repo.
4. In `sw.js` die «Stand»-Zeile ändern und `audio/` committen. Wurden bestehende
   Aufnahmen neu gesprochen (`--force --stimme l`, z.B. nach einem Stimmwechsel), dort
   stattdessen `CACHE` hochzählen.

Optionen: `--stimme c|l`, `--force` (nur mit `--stimme`), `--voice <id>` (nur mit
`--stimme`), `--aufraeumen` (verwaiste Dateien löschen), `--dry`.
