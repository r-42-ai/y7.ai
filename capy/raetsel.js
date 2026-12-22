'use strict';

/* =====================================================================
   RÄTSEL-ECKE: Bilderrätsel mit Capy
   Jedes Bild ist eine Zahl, gleiche Bilder sind gleich viel:
     🍎 + 🍎 + 🍎 = 21 · 🍎 + 🍌 = 9 · 🍌 + 🍎 = ?
   Die Rätsel baut raetsel-bau.js (zwölf Stufen, jedes Rätsel hat genau eine
   Lösung), was Capy sagt, steht in raetsel-texte.js, das Aussehen in
   raetsel.css.

   Läuft nach dem Hauptskript in index.html und nutzt dessen Stimme, Ton,
   stand, speichern(), konfetti(), meldung() … Fehlen diese Dateien, läuft
   Capy wie immer.

   Die Stufe passt sich an wie bei den Pyramiden (drei Rätsel ohne Fehler:
   eine Stufe höher), und Yuna kann sie jederzeit selbst umstellen:
   «leichter» und «schwerer» über dem Rätsel wirken sofort.
   Jedes gelöste Rätsel bringt eine Mandarine.

   Unter dem Rätsel hat jedes Bild einen Zettel (Stift, Bild = __): Dort
   schreibt Yuna auf, wie viel sie für das Bild herausgefunden hat. Die
   Glühbirne schaut zuerst ihre Zahlen an: Richtige werden grün und bleiben,
   eine falsche wird orange, und die Zeile, aus der die Zahl folgt, leuchtet.
   ===================================================================== */
(() => {
  if (typeof RAETSEL_STUFEN === 'undefined' || typeof RAETSEL_TEXTE === 'undefined' || typeof Stimme === 'undefined') return;
  const N = RAETSEL_STUFEN.length;

  /* ---------- Lernstand ----------
     skill: Stufe mit Fortschritt (2.4 = Stufe 3, fast halb geschafft) · geloest: so viele Rätsel ·
     begruesst: Capy hat die Ecke erklärt · neu: was Capy schon angekündigt hat (Minus, Mal …) */
  const SPEICHER = 'y7.capy.raetsel';
  const rz = (() => {
    const s = { skill: 0, geloest: 0, begruesst: false, neu: [] };
    try {
      const raw = JSON.parse(localStorage.getItem(SPEICHER) || 'null');
      if (raw && typeof raw === 'object') {
        if (Number.isFinite(raw.skill)) s.skill = clamp(raw.skill, 0, N - 0.01);
        if (Number.isInteger(raw.geloest) && raw.geloest >= 0) s.geloest = raw.geloest;
        s.begruesst = raw.begruesst === true;
        if (Array.isArray(raw.neu)) s.neu = raw.neu.filter(x => typeof x === 'string' && x.length < 12).slice(0, 20);
      }
    } catch (e) { /* privater Modus o.ä. */ }
    return s;
  })();
  const sichern = () => { try { localStorage.setItem(SPEICHER, JSON.stringify(rz)); } catch (e) { /* privater Modus o.ä. */ } };
  const stufeR = () => Math.min(N - 1, Math.floor(rz.skill));

  /* =====================================================================
     BILDER: was es in index.html schon gibt (Früchte, Freunde, Hüte),
     dazu Formen und ein paar Früchte im selben Stil. [Symbol, Bildausschnitt]
     ===================================================================== */
  const NEUE_BILDER = `
    <symbol id="rz-kreis" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16.5" fill="#FF7A59"/><circle cx="20" cy="20" r="16.5" fill="none" stroke="#E85F3E" stroke-width="2"/><ellipse cx="13.5" cy="13" rx="5" ry="3.2" fill="#fff" opacity=".45" transform="rotate(-35 13.5 13)"/></symbol>
    <symbol id="rz-quadrat" viewBox="0 0 40 40"><rect x="4.5" y="4.5" width="31" height="31" rx="6" fill="#4DA3FF" stroke="#2F86E0" stroke-width="2"/><path d="M10 11 H19" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".5"/></symbol>
    <symbol id="rz-dreieck" viewBox="0 0 40 40"><path d="M20 5 L36 33.5 H4 Z" fill="#6CC955" stroke="#4EA63A" stroke-width="2.4" stroke-linejoin="round"/><path d="M17 13 L12.5 21" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/></symbol>
    <symbol id="rz-raute" viewBox="0 0 40 40"><path d="M20 3 L36.5 20 L20 37 L3.5 20 Z" fill="#B07CFF" stroke="#8F5BE6" stroke-width="2.2" stroke-linejoin="round"/><path d="M15 12 L10.5 17" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".5"/></symbol>
    <symbol id="rz-apfel" viewBox="0 0 40 40">
      <path d="M20 12 C14 7.5 4.5 9.5 4.5 20.5 C4.5 30.5 11.5 37.5 16.5 37.5 C18 37.5 18.8 36.6 20 36.6 C21.2 36.6 22 37.5 23.5 37.5 C28.5 37.5 35.5 30.5 35.5 20.5 C35.5 9.5 26 7.5 20 12 Z" fill="#F0455A"/>
      <ellipse cx="11.5" cy="19" rx="3" ry="5.4" fill="#fff" opacity=".35" transform="rotate(18 11.5 19)"/>
      <path d="M20 12 C20 8.5 20.8 6 22.6 4" stroke="#7A4B22" stroke-width="2.4" stroke-linecap="round" fill="none"/>
      <path d="M22 8.5 C24 3.5 31 2.5 34.5 5 C31.5 9.5 26 10.5 22 8.5 Z" fill="#5DBB4A"/></symbol>
    <symbol id="rz-banane" viewBox="0 0 40 40">
      <path d="M7.5 9.5 C4.5 22 12 34.5 26.5 35.5 C31 35.8 34.5 34 36 31.5 C32.5 32 28.5 31.3 24.5 29.6 C15.5 25.6 11 17.5 11 9.5 Z" fill="#FFD43B" stroke="#E8B400" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M11 15 C12.5 22 17 27.5 24 30.5" stroke="#FFF2A8" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M7 10.5 L7.6 5.5 L11.4 6.2 L11 10 Z" fill="#7A5A2B"/><path d="M35.6 31.3 L38 31.6 L36.8 33.6 Z" fill="#7A5A2B"/></symbol>
    <symbol id="rz-kirschen" viewBox="0 0 40 40">
      <path d="M13 27 C14 17 18.5 10 26 5 M28 28 C27 19 26.5 11.5 26 5" stroke="#5E8A2E" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <path d="M26 5 C29.5 2.5 35 3.5 37.5 6.5 C33.5 9 29 8.5 26 5 Z" fill="#5DBB4A"/>
      <circle cx="12.5" cy="30" r="7.8" fill="#E0304A"/><circle cx="28" cy="30.5" r="7.8" fill="#C8243C"/>
      <circle cx="10" cy="27.5" r="2.2" fill="#fff" opacity=".5"/><circle cx="25.5" cy="28" r="2.2" fill="#fff" opacity=".5"/></symbol>
    <symbol id="rz-birne" viewBox="0 0 40 40">
      <path d="M20 9.5 C16 9.5 15 13 15 16 C15 19.5 9 22 9 29 C9 34.5 14 38 20 38 C26 38 31 34.5 31 29 C31 22 25 19.5 25 16 C25 13 24 9.5 20 9.5 Z" fill="#B5D94A"/>
      <ellipse cx="14.5" cy="28" rx="2.6" ry="4.6" fill="#fff" opacity=".35"/>
      <path d="M20 10.5 C20 8 20.5 6.2 22 4.5" stroke="#7A4B22" stroke-width="2.2" stroke-linecap="round" fill="none"/>
      <path d="M21.2 7.8 C23 3.8 28.5 3 31.5 5.5 C28.5 8.8 24.5 9.3 21.2 7.8 Z" fill="#5DBB4A"/></symbol>
    <symbol id="rz-ball" viewBox="0 0 40 40">
      <circle cx="20" cy="20" r="16.5" fill="#fff"/>
      <path d="M20 20 L8.3 8.3 A16.5 16.5 0 0 1 31.7 8.3 Z" fill="#FF5C5C"/>
      <path d="M20 20 L31.7 8.3 A16.5 16.5 0 0 1 31.7 31.7 Z" fill="#FFD43B"/>
      <path d="M20 20 L31.7 31.7 A16.5 16.5 0 0 1 8.3 31.7 Z" fill="#4DA3FF"/>
      <circle cx="20" cy="20" r="16.5" fill="none" stroke="#E2DCCF" stroke-width="1.6"/>
      <circle cx="20" cy="20" r="3" fill="#fff"/><ellipse cx="13" cy="12.5" rx="3.6" ry="2.2" fill="#fff" opacity=".5" transform="rotate(-40 13 12.5)"/></symbol>`;
  const svgDefs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svgDefs.setAttribute('width', '0');
  svgDefs.setAttribute('height', '0');
  svgDefs.setAttribute('aria-hidden', 'true');
  svgDefs.style.position = 'absolute';
  svgDefs.innerHTML = '<defs>' + NEUE_BILDER + '</defs>';
  document.body.appendChild(svgDefs);

  const BILD = {
    kreis: ['rz-kreis', '0 0 40 40'], quadrat: ['rz-quadrat', '0 0 40 40'], dreieck: ['rz-dreieck', '0 0 40 40'],
    stern: ['stern', '0 0 40 40'], herz: ['herz', '0 0 30 30'], raute: ['rz-raute', '0 0 40 40'],
    mandarine: ['mandarine', '0 0 40 40'], erdbeere: ['h-erdbeere', '0 0 40 40'], apfel: ['rz-apfel', '0 0 40 40'],
    banane: ['rz-banane', '0 0 40 40'], kirschen: ['rz-kirschen', '0 0 40 40'], birne: ['rz-birne', '0 0 40 40'],
    yuzu: ['h-yuzu', '0 0 40 40'],
    frosch: ['f-frosch', '0 0 60 50'], ente: ['f-ente', '0 0 58 48'], vogel: ['f-vogel', '0 0 44 36'],
    schildkroete: ['f-schildkroete', '0 0 72 46'], schmetterling: ['f-schmetterling', '0 0 60 50'], baby: ['f-baby', '0 0 80 74'],
    ball: ['rz-ball', '0 0 40 40'], blume: ['bluete', '0 0 30 30'], pilz: ['pilz', '0 0 30 30'],
    partyhut: ['h-partyhut', '0 0 40 44'], krone: ['h-krone', '0 0 44 36'], schleife: ['h-schleife', '0 0 40 40'],
  };
  const bildSvg = (id, extra = '') => `<svg viewBox="${BILD[id][1]}" aria-hidden="true"${extra}><use href="#${BILD[id][0]}"/></svg>`;
  const bildName = id => Object.values(RAETSEL_BILDER).flat().find(b => b.id === id).name;

  const ICON = {
    haus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5 L12 4.5 L20 11.5 V19.5 A1.5 1.5 0 0 1 18.5 21 H14.5 V15 H9.5 V21 H5.5 A1.5 1.5 0 0 1 4 19.5 Z" fill="currentColor"/></svg>',
    // Das Zeichen der Ecke: Kreis + Quadrat
    raetsel: '<svg viewBox="0 0 28 24" aria-hidden="true" class="rz-icon"><circle cx="6.5" cy="12" r="5.5" fill="#FF7A59"/><path d="M14 8.6 V15.4 M10.6 12 H17.4" stroke="#E07B00" stroke-width="2.6" stroke-linecap="round"/><rect x="19.5" y="6.5" width="8" height="11" rx="2" fill="#4DA3FF"/></svg>',
    weiter: '<svg viewBox="0 0 32 32" aria-hidden="true"><use href="#i-weiter"/></svg>',
    ok: '<svg viewBox="0 0 32 32" aria-hidden="true"><use href="#i-ok"/></svg>',
    back: '<svg viewBox="0 0 32 32" aria-hidden="true"><use href="#i-back"/></svg>',
    birne: '<svg viewBox="0 0 32 32" aria-hidden="true"><use href="#i-birne"/></svg>',
    mandarine: '<svg viewBox="0 0 40 40" aria-hidden="true"><use href="#mandarine"/></svg>',
    minus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12 H19" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12 H19 M12 5 V19" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/></svg>',
    // Der Stift vor Yunas Zetteln
    stift: '<svg viewBox="0 0 32 32" aria-hidden="true" class="rz-stift"><g transform="rotate(40 16 16)"><rect x="12" y="1.5" width="8" height="5.5" rx="2.2" fill="#F59E95"/><rect x="12" y="6.5" width="8" height="2.6" fill="#C9C2B4"/><rect x="12" y="9" width="8" height="14" fill="#FFC21F"/><rect x="12" y="9" width="2.6" height="14" fill="#FFD95E"/><path d="M12 23 H20 L16 30.5 Z" fill="#F3D9B1"/><path d="M14.5 27.6 H17.5 L16 30.5 Z" fill="#5A4636"/></g></svg>',
  };
  const CAPY_SVG = `<svg class="capy capy-r" viewBox="0 -10 140 144" aria-hidden="true">
      <g class="bob">
        <ellipse cx="38" cy="34" rx="11" ry="9" fill="#A86E40"/><ellipse cx="102" cy="34" rx="11" ry="9" fill="#A86E40"/>
        <ellipse cx="38" cy="35" rx="5.5" ry="4.2" fill="#7A4A28"/><ellipse cx="102" cy="35" rx="5.5" ry="4.2" fill="#7A4A28"/>
        <path d="M70 29 C104 29 124 47 124 79 L124 104 C124 122 110 132 90 132 L50 132 C30 132 16 122 16 104 L16 79 C16 47 36 29 70 29 Z" fill="#C88D5A"/>
        <path d="M38 47 C47 39 58 36 69 35.5" stroke="#DCA877" stroke-width="5" stroke-linecap="round" fill="none" opacity=".75"/>
        <g class="eyes-open">
          <ellipse cx="48" cy="66" rx="4.6" ry="5.6" fill="#2B1A10"/><ellipse cx="92" cy="66" rx="4.6" ry="5.6" fill="#2B1A10"/>
          <circle cx="49.6" cy="64" r="1.6" fill="#fff"/><circle cx="93.6" cy="64" r="1.6" fill="#fff"/>
        </g>
        <g class="eyes-happy" fill="none" stroke="#2B1A10" stroke-width="3.2" stroke-linecap="round"><path d="M42 68 Q48 60 54 68"/><path d="M86 68 Q92 60 98 68"/></g>
        <rect x="46" y="74" width="48" height="32" rx="16" fill="#A86E40"/>
        <ellipse cx="62" cy="83" rx="3.6" ry="2.8" fill="#3B2415"/><ellipse cx="78" cy="83" rx="3.6" ry="2.8" fill="#3B2415"/>
        <path d="M64 96 Q70 100.5 76 96" stroke="#3B2415" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <ellipse cx="31" cy="84" rx="8" ry="5" fill="#F59E95" opacity=".55"/><ellipse cx="109" cy="84" rx="8" ry="5" fill="#F59E95" opacity=".55"/>
        <use class="hut" href="#mandarine" x="52" y="-1" width="36" height="36"/>
      </g>
    </svg>`;

  /* =====================================================================
     DIE ECKE: Kopfzeile, Capy mit Sprechblase und Glühbirne, darunter die
     Karte mit Stufe, Rätsel und Tasten
     ===================================================================== */
  const ecke = document.createElement('section');
  ecke.className = 'rz-ecke';
  ecke.id = 'raetsel';
  ecke.hidden = true;
  ecke.setAttribute('aria-label', 'Bilderrätsel');
  ecke.innerHTML = `
    <header class="rz-bar">
      <button class="round pill" id="rzZu" type="button" aria-label="Zurück zu Capy">${ICON.haus}</button>
      <div class="rz-titel pill">${ICON.raetsel}<span>Bilderrätsel</span></div>
      <div class="count pill rz-m" aria-label="Mandarinen"><svg viewBox="0 0 40 40" id="rzMIcon" aria-hidden="true"><use href="#mandarine"/></svg><span id="rzM">0</span></div>
      <button class="round pill" id="rzTon" type="button" aria-label="Ton"></button>
    </header>
    <div class="rz-haupt">
      <div class="rz-buddy">
        ${CAPY_SVG}
        <div class="rz-blase" id="rzBlase" role="button" tabindex="0" aria-label="Nochmal hören"><span id="rzSagt" aria-live="polite"></span></div>
        <button class="tipp rz-tipp" id="rzTipp" type="button" aria-label="Tipp">${ICON.birne}Tipp</button>
      </div>
      <div class="rz-karte">
        <div class="rz-stufe" role="group" aria-label="Schwierigkeit">
          <button class="sw-knopf leichter" type="button" data-aktion="leichter">${ICON.minus}<span>leichter</span></button>
          <div class="rz-stufe-mitte" id="rzStufeBox">
            <span class="num" id="rzStufe">1</span>
            <span class="rz-stufe-lbl"><small>Stufe</small><b id="rzStufeName"></b><span class="track"><i id="rzBalken"></i></span></span>
          </div>
          <button class="sw-knopf schwerer" type="button" data-aktion="schwerer"><span>schwerer</span>${ICON.plus}</button>
        </div>
        <div class="rz-mitte">
          <div class="rz-platz" id="rzPlatz">
            <div class="rz-raetsel" id="rzRaetsel" role="group" aria-label="Rätsel"></div>
            <div class="rz-notizen" id="rzNotizen" role="group" aria-label="Deine Zahlen"></div>
          </div>
          <div class="rz-tasten">
            <div class="pad" id="rzPad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(k => `<button class="key" type="button" data-k="${k}">${k}</button>`).join('')}
              <button class="key back" type="button" data-k="back" aria-label="Löschen">${ICON.back}</button>
              <button class="key ok" type="button" data-k="ok" aria-label="Prüfen">${ICON.ok}</button></div>
            <button class="go rz-weiter" id="rzWeiter" type="button">Nächstes Rätsel ${ICON.weiter}</button>
          </div>
        </div>
      </div>
    </div>`;
  document.body.appendChild(ecke);
  const eckeCapy = ecke.querySelector('.capy-r'), raetselEl = $('rzRaetsel'), platzEl = $('rzPlatz'), notizenEl = $('rzNotizen'), kartenEl = ecke.querySelector('.rz-karte');

  /* ---------- Sprechen ----------
     Ein Teil ist { html, s: [Aufnahmen] }. Alles geht über Capys Stimme
     (index.html) als Zwischenruf; ein Tipp auf die Blase wiederholt. */
  let letzteTeile = [];
  const txt = e => ({ html: esc(anzeigetext(e)), s: [sprechtext(e)] });
  function sagR(...teile) {
    const t = teile.filter(Boolean);
    $('rzSagt').innerHTML = t.map(x => x.html).join(' ');
    const blase = $('rzBlase');
    blase.classList.toggle('lang', $('rzSagt').textContent.length > 72);
    blase.classList.remove('pop');
    void blase.offsetWidth;
    blase.classList.add('pop');
    letzteTeile = t.flatMap(x => x.s);
    return Stimme.einwurf(letzteTeile);
  }
  $('rzBlase').addEventListener('click', () => { if (letzteTeile.length) Stimme.einwurf(letzteTeile); });
  $('rzBlase').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('rzBlase').click(); } });

  // Aus jeder Liste zufällig, ohne gleich zu wiederholen
  const beutelR = {};
  function ziehR(name) {
    if (!beutelR[name] || !beutelR[name].length) beutelR[name] = shuffle(RAETSEL_TEXTE[name].slice());
    return beutelR[name].pop();
  }

  // So sieht ein Rechenzeichen aus: Mal als Malpunkt wie in der Schule («3 · 2»), intern bleibt es ×
  const ZEICHEN_BILD = { '+': '+', '−': '−', '×': '·' };

  // Eine Zeile mit Zahlen statt Bildern: «3 · 2 + 4 = 10», gesprochen aus Zahlen und Rechenwörtern.
  // Das Bild unbekannt steht als «?» da und heisst «wie viel»: «5 + ? = 9».
  function rechnungVon(a, werte, ergebnis, unbekannt) {
    const html = [], teile = [];
    a.terme.forEach((t, i) => {
      if (i) { html.push(ZEICHEN_BILD[a.ops[i - 1]]); teile.push(RECHENWORT[a.ops[i - 1]]); }
      const frag = t.b === unbekannt, v = frag ? '?' : String(werte[t.b]), w = frag ? RZ_WIEVIEL : zahlwort(werte[t.b]);
      if (t.n > 1) { html.push(t.n + ' · ' + v); teile.push(zahlwort(t.n), RECHENWORT['×'], w); }
      else { html.push(v); teile.push(w); }
    });
    if (ergebnis !== undefined) { html.push('=', String(ergebnis)); teile.push(RECHENWORT['='], zahlwort(ergebnis)); }
    return { html: '<span class="op">' + html.join(' ') + '</span>', s: teile };
  }

  let capyTimer = 0;
  function capyMag(art, ms = 1000) {
    eckeCapy.classList.remove('happy', 'oops');
    void eckeCapy.getBoundingClientRect();
    clearTimeout(capyTimer);
    eckeCapy.classList.add(art);
    capyTimer = setTimeout(() => eckeCapy.classList.remove(art), ms);
  }
  function tonKnopf() {
    $('rzTon').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="${stand.stimme ? '#i-stimme' : '#i-stimme-aus'}"/></svg>`;
    $('rzTon').setAttribute('aria-label', stand.stimme ? 'Vorlesen ausschalten' : 'Vorlesen einschalten');
  }
  const mandarinenZeigen = () => { $('rzM').textContent = stand.mandarinen; };

  /* =====================================================================
     STUFE: anzeigen, selbst umstellen, nach jedem Rätsel anpassen
     ===================================================================== */
  function stufeAnzeigen() {
    const s = stufeR();
    $('rzStufe').textContent = s + 1;
    $('rzStufeName').textContent = RAETSEL_STUFEN[s].titel;
    $('rzStufeBox').setAttribute('aria-label', 'Stufe ' + (s + 1) + ' von ' + N + ': ' + RAETSEL_STUFEN[s].titel);
    const anteil = s === N - 1 && rz.skill >= N - 0.02 ? 1 : rz.skill - s;
    $('rzBalken').style.width = Math.round(clamp(anteil, 0, 1) * 100) + '%';
    ecke.querySelector('[data-aktion=leichter]').disabled = s === 0;
    ecke.querySelector('[data-aktion=schwerer]').disabled = s === N - 1;
  }
  // Yuna will es leichter (−1) oder schwerer (+1): sofort ein neues Rätsel auf der neuen Stufe
  function stufeWechseln(d) {
    const alt = stufeR(), neu = clamp(alt + d, 0, N - 1);
    if (neu === alt) return;
    rz.skill = neu + 0.35;
    sichern();
    Ton.tipp();
    const box = $('rzStufeBox');
    box.classList.remove('bump');
    void box.offsetWidth;
    box.classList.add('bump');
    neuesRaetsel(d < 0 ? 'leichter' : 'schwerer');
  }
  // Wie bei den Pyramiden: drei Rätsel ohne Fehler und ohne Tipp heben die Stufe, ein Ausrutscher
  // kostet wenig, zwei und mehr etwas mehr. Frisch aufgestiegen mit kleinem Puffer, zurückgestuft
  // bald wieder hoch. Liefert +1, 0 oder −1.
  function anpassen(patzer) {
    const vorher = stufeR();
    let s = rz.skill + (patzer === 0 ? 0.34 : patzer === 1 ? -0.1 : -0.4);
    s = clamp(s, 0, N - 0.01);
    const nachher = Math.min(N - 1, Math.floor(s));
    if (nachher > vorher) s = nachher + 0.1;
    else if (nachher < vorher) s = nachher + 0.6;
    rz.skill = s;
    return nachher - vorher;
  }

  /* =====================================================================
     DAS RÄTSEL
     R: { p (aus rzBaue), bilder (Bild-id je Nummer), getippt, fehler, tipps,
          angedeutet (Schritt, dessen Zeile schon mit «?» gezeigt wurde),
          offen (Bilder, deren Zahl Capy gezeigt hat: sie steht an den Bildern),
          notiz (was Yuna je Bild aufgeschrieben hat, '' = nichts), feld ('a' = die Antwort, sonst
          die Nummer des Bildes, dessen Zettel die Tasten füllen), ersetzen (die nächste Ziffer
          ersetzt die Zahl auf dem Zettel), bestaetigt (Zettel, die die Glühbirne richtig fand),
          falsch (Bild → die falsche Zahl, die Capy gezeigt hat), leuchtet (Zeile oder 'frage'),
          fertig, bereit }
     Ein Schritt aus p.schritte verrät ein Bild; der nächste Tipp gilt dem ersten Schritt, dessen
     Bild noch nicht sicher ist (offen oder bestaetigt). Seine Zeile enthält nur Bilder aus
     früheren Schritten, die also schon sicher sind: Ein Tipp verrät nie eine Zahl, die Yuna
     noch nicht hat.
     ===================================================================== */
  let R = null, letzteForm = '', letztesThema = '', warteR = 0;
  const THEMEN = Object.keys(RAETSEL_BILDER);

  function neuesRaetsel(grund) {
    const s = stufeR();
    let p, form, n = 0;
    do {
      p = rzBaue(s);
      form = p.zeilen.map(z => rzSchluessel(z.a) + '=' + z.r).join('|') + '|' + rzSchluessel(p.frage);
    } while (form === letzteForm && ++n < 20);
    letzteForm = form;
    // Jedes Rätsel nimmt seine Bilder aus einem Thema, möglichst nicht dasselbe wie eben
    const thema = pick(THEMEN.filter(t => t !== letztesThema));
    letztesThema = thema;
    const bilder = shuffle(RAETSEL_BILDER[thema].map(b => b.id)).slice(0, p.k);
    R = { p, bilder, getippt: '', fehler: 0, tipps: 0, angedeutet: -1, offen: new Set(), notiz: bilder.map(() => ''), feld: 'a',
      ersetzen: false, bestaetigt: new Set(), falsch: new Map(), leuchtet: null, fertig: false, bereit: false, gewartet: false };
    ecke.classList.remove('fertig');
    stufeAnzeigen();
    zeichnen(true);

    // Was Capy dazu sagt: die neue Stufe, etwas Neues im Rätsel oder einfach «los»
    const teile = [];
    if (grund) teile.push(txt(zieh(grund)));
    const neues = ['gruppe', 'punkt', '×', '−'].find(a => p.arten.includes(a) && !rz.neu.includes(a));
    const gemischt = RAETSEL_STUFEN[s].gemischt && !rz.neu.includes('gemischt');
    if (!rz.begruesst) {
      rz.begruesst = true;
      teile.push(txt(RAETSEL_TEXTE.willkommen[0]), txt(RAETSEL_TEXTE.erste[0]));
    } else if (!rz.neu.includes('notiz')) {
      // Die Kästchen unter dem Rätsel: beim ersten Rätsel nach der Begrüssung einmal erklären
      rz.neu.push('notiz');
      teile.push(txt(RAETSEL_TEXTE.start_notiz[0]));
    } else if (neues) {
      rz.neu.push(neues);
      teile.push(txt(RAETSEL_TEXTE['start_' + { gruppe: 'gruppe', punkt: 'punkt', '×': 'mal', '−': 'minus' }[neues]][0]));
    } else if (gemischt) {
      rz.neu.push('gemischt');
      teile.push(txt(RAETSEL_TEXTE.start_gemischt[0]));
    } else if (rz.geloest < 2) teile.push(txt(RAETSEL_TEXTE.erste[0]));
    else if (!grund) teile.push(txt(ziehR('start')));
    sichern();
    sagR(...teile);
    wachR();

    // Was die Tipps brauchen, schon mal holen
    const zahlen = new Set([...p.werte, ...p.zeilen.map(z => z.r), p.antwort, ...p.zeilen.flatMap(z => z.a.terme.map(t => t.n))]);
    Stimme.vorladen([...zahlen].filter(x => x <= 100).map(zahlwort).concat(['plus', 'minus', 'mal', 'gibt'],
      [...RAETSEL_TEXTE.tipp_vor, ...RAETSEL_TEXTE.rechne].map(sprechtext)));
  }

  // Nach einer Weile ohne Tippen bietet Capy einmal Hilfe an
  function wachR() {
    clearTimeout(warteR);
    if (!R || R.fertig || R.gewartet || ecke.hidden) return;
    warteR = setTimeout(() => {
      if (!R || R.fertig || ecke.hidden || document.querySelector('.overlay:not([hidden])')) return;
      R.gewartet = true;
      sagR(txt(ziehR('warten')));
    }, 45000);
  }

  /* ---------- Zeichnen ---------- */
  const termHtml = (t, i) => {
    const id = R.bilder[t.b], name = bildName(id);
    if (t.n === 1) return `<span class="rz-bild" data-b="${t.b}" role="img" aria-label="${esc(name)}">${bildSvg(id)}</span>`;
    const minis = Array.from({ length: t.n }, (_, k) => bildSvg(id, ` class="mini" style="--i:${k}"`)).join('');
    return `<span class="rz-bild rz-gruppe" data-b="${t.b}" data-n="${t.n}" style="--n:${t.n}" role="img" aria-label="${t.n} mal ${esc(name)}">${minis}</span>`;
  };
  const ausdruckHtml = a => a.terme.map((t, i) => (i ? `<span class="rz-op${a.ops[i - 1] === '×' ? ' mal' : ''}" aria-label="${RECHENWORT[a.ops[i - 1]]}">${ZEICHEN_BILD[a.ops[i - 1]]}</span>` : '') + termHtml(t, i)).join('');

  function zeichnen(neu) {
    const p = R.p;
    raetselEl.innerHTML = p.zeilen.map((z, i) => `
      <div class="rz-zeile" data-z="${i}" style="--d:${(i * 0.09).toFixed(2)}s">
        <div class="rz-links">${ausdruckHtml(z.a)}</div><span class="rz-gleich">=</span><span class="rz-zahl">${z.r}</span>
      </div>`).join('') + `
      <div class="rz-zeile frage" data-z="frage" style="--d:${(p.zeilen.length * 0.09).toFixed(2)}s">
        <div class="rz-links">${ausdruckHtml(p.frage)}</div><span class="rz-gleich">=</span>
        <button class="rz-zahl rz-antwort sel" type="button" id="rzAntwort" aria-label="Antwort"></button>
      </div>`;
    if (neu && !reduce) raetselEl.querySelectorAll('.rz-zeile').forEach(z => {
      z.classList.add('build');
      z.addEventListener('animationend', () => z.classList.remove('build'), { once: true });
    });
    // Yunas Zettel: einer je Bild, in der Reihenfolge, in der die Bilder zum ersten Mal vorkommen
    const reihe = [...new Set(p.zeilen.flatMap(z => z.a.terme.map(t => t.b)).concat(p.frage.terme.map(t => t.b)))];
    notizenEl.innerHTML = ICON.stift + reihe.map(b => `<button class="rz-notiz" type="button" data-nb="${b}">
        <span class="rz-nbild">${bildSvg(R.bilder[b])}</span><span class="rz-ngleich">=</span><span class="rz-nfeld"></span></button>`).join('');
    R.offen.forEach(b => bildWert(b, true));
    notizenZeigen();
    if (R.leuchtet !== null) leuchten(R.leuchtet);
    einpassen();
    antwortZeichnen();
  }

  // Grösse der Bilder an den Platz anpassen: die breiteste Zeile und alle Zeilen
  // übereinander müssen hineinpassen. Masse in Bildbreiten (B). Yunas Kästchen darunter
  // haben ihre eigene Grösse (kaestchenEinpassen), ihr Platz geht vorher weg.
  const breite = t => (t.n > 1 ? 0.86 + 0.44 * (t.n - 1) : 1);
  const LUECKE = 0.12, ZEICHEN = 0.42;
  const linksBreite = a => a.terme.reduce((s, t) => s + breite(t), 0) + a.ops.length * (ZEICHEN + 2 * LUECKE);
  // Die Kästchen möglichst in einer Reihe: so gross wie es geht (--rz-n), sonst etwas kleiner,
  // dann ohne Stift; erst wenn auch das nicht reicht, brechen sie um
  function kaestchenEinpassen() {
    const quer = innerWidth > innerHeight && innerHeight <= 520;
    const max = quer ? 42 : Math.round(clamp(Math.min(innerWidth, innerHeight) * 0.076, 46, 64)), min = quer ? 30 : 40;
    const stift = notizenEl.querySelector('.rz-stift'), teile = [...notizenEl.children];
    const eineReihe = () => {
      const r0 = teile[teile.length - 1].getBoundingClientRect();
      return teile.every(t => { const r = t.getBoundingClientRect(); return !r.height || Math.abs((r.top + r.bottom) / 2 - (r0.top + r0.bottom) / 2) < 2; });
    };
    if (stift) stift.style.display = '';
    for (const mitStift of [true, false]) {
      if (!mitStift) { if (!stift) break; stift.style.display = 'none'; }
      for (let n = max; n >= min; n -= 2) {
        notizenEl.style.setProperty('--rz-n', n + 'px');
        if (eineReihe()) return;
      }
    }
    if (stift) stift.style.display = '';
    notizenEl.style.setProperty('--rz-n', min + 'px');
  }
  function einpassen() {
    if (!R || ecke.hidden) return;
    kaestchenEinpassen();
    const p = R.p, W = platzEl.clientWidth;
    const H = platzEl.clientHeight - notizenEl.offsetHeight - (parseFloat(getComputedStyle(platzEl).rowGap) || 0);
    if (!W || !H) return;
    const alle = p.zeilen.map(z => z.a).concat([p.frage]);
    const links = Math.max(...alle.map(linksBreite));
    const zahl = rzStellen(p.stufe) > 2 ? 1.45 : 1.15;
    const zeile = links + 2 * LUECKE + ZEICHEN + 2 * LUECKE + zahl + 0.4;
    const hoehe = alle.length * 1.2 + (alle.length - 1) * 0.2 + 0.25;
    const b = Math.floor(clamp(Math.min(W / zeile, H / hoehe, 118), 30, 118));
    raetselEl.style.setProperty('--rz-b', b + 'px');
    raetselEl.style.setProperty('--rz-links', Math.ceil(links * b) + 'px');
  }
  if (window.ResizeObserver) new ResizeObserver(einpassen).observe(platzEl);
  else window.addEventListener('resize', einpassen);

  function antwortZeichnen() {
    const el = $('rzAntwort');
    if (!el) return;
    const aktiv = !R.fertig && R.feld === 'a';
    el.classList.toggle('solved', R.fertig);
    el.classList.toggle('sel', aktiv);
    el.classList.toggle('lang', (R.fertig ? String(R.p.antwort) : R.getippt).length > 2);
    if (R.fertig) { el.textContent = R.p.antwort; el.setAttribute('aria-label', 'Antwort: ' + R.p.antwort); return; }
    el.innerHTML = '';
    const t = document.createElement('span');
    t.className = 'typed';
    t.textContent = R.getippt || '';
    if (!R.getippt) t.innerHTML = '<span class="rz-frage-z">?</span>';
    if (aktiv && R.getippt.length < rzStellen(R.p.stufe)) {
      const k = document.createElement('span');
      k.className = 'caret';
      t.appendChild(k);
    }
    el.appendChild(t);
    el.setAttribute('aria-label', 'Antwort' + (R.getippt ? ': ' + R.getippt : ''));
  }

  // Die Zahl eines Bildes überall dazuschreiben (Tipp oder gelöst), wie bisher; dazu steht sie
  // grün und fest auf Yunas Zettel
  function wertZeigen(b, still) {
    R.offen.add(b);
    R.notiz[b] = String(R.p.werte[b]);
    if (R.feld === b) R.feld = 'a';
    bildWert(b, still);
    notizenZeigen();
    antwortZeichnen();
  }
  function bildWert(b, still) {
    raetselEl.querySelectorAll(`.rz-bild[data-b="${b}"]`).forEach(el => {
      if (el.querySelector('.rz-wert')) return;
      const n = +el.dataset.n || 1, v = R.p.werte[b];
      el.insertAdjacentHTML('beforeend', `<i class="rz-wert${still ? '' : ' neu'}">${n > 1 ? n + '·' + v : v}</i>`);
    });
  }

  /* ---------- Yunas Zettel: je Bild ein Platz für seine Zahl ----------
     Sicher ist eine Zahl, wenn Capy sie gezeigt hat (offen) oder die Glühbirne sie bestätigt hat
     (bestaetigt): dann ist der Zettel grün und bleibt so. Eine falsche Zahl, die Capy schon gezeigt
     hat und die noch dasteht, ist orange. An die Bilder selbst schreibt der Zettel nichts. */
  const sicher = b => R.offen.has(b) || R.bestaetigt.has(b);
  const markiert = b => !sicher(b) && R.notiz[b] !== '' && R.falsch.get(b) === R.notiz[b];
  const notizKnopf = b => notizenEl.querySelector(`.rz-notiz[data-nb="${b}"]`);
  function notizenZeigen() {
    notizenEl.querySelectorAll('.rz-notiz').forEach(k => {
      const b = +k.dataset.nb, fest = sicher(b), aktiv = !R.fertig && R.feld === b, v = R.notiz[b];
      k.classList.toggle('sicher', fest);
      k.classList.toggle('sel', aktiv);
      k.classList.toggle('falsch', markiert(b));
      const feld = k.querySelector('.rz-nfeld');
      feld.textContent = v;
      if (aktiv && (v.length < 2 || R.ersetzen)) feld.insertAdjacentHTML('beforeend', '<span class="caret"></span>');
      k.setAttribute('aria-label', bildName(R.bilder[b]) + (v ? ' ist ' + v : ', Zahl aufschreiben') + (fest ? ', stimmt' : markiert(b) ? ', stimmt noch nicht' : ''));
      k.setAttribute('aria-pressed', aktiv ? 'true' : 'false');
    });
  }
  // Wohin die Tasten schreiben: 'a' die Antwort, eine Zahl den Zettel dieses Bildes.
  // Steht auf dem Zettel schon etwas, ersetzt es die nächste Ziffer (wie markiert).
  function feldWaehlen(f) {
    if (!R || R.fertig) return;
    if (f !== 'a' && sicher(f)) { Ton.tipp(); wackeln(notizKnopf(f), 'pop'); return; }
    R.feld = f;
    R.ersetzen = f !== 'a' && R.notiz[f] !== '';
    Ton.tipp();
    notizenZeigen();
    antwortZeichnen();
    wackeln(f === 'a' ? $('rzAntwort') : notizKnopf(f), 'pop');
  }
  function notizSetzen(b, v) {
    R.notiz[b] = v;
    notizenZeigen();
  }
  function leuchten(z) {
    R.leuchtet = z;
    raetselEl.querySelectorAll('.rz-zeile').forEach(el => el.classList.toggle('hint', el.dataset.z === String(z)));
  }
  const nichtLeuchten = () => { R.leuchtet = null; raetselEl.querySelectorAll('.rz-zeile.hint').forEach(el => el.classList.remove('hint')); };

  /* ---------- Eingabe ---------- */
  function ziffer(d) {
    if (!R || R.fertig) return;
    if (R.feld !== 'a') {
      // Auf einen Zettel: höchstens zwei Ziffern (kein Bild ist mehr als 25 wert)
      const b = R.feld, alt = R.ersetzen ? '' : R.notiz[b];
      R.ersetzen = false;
      if (alt.length >= 2) return;
      Ton.tipp();
      notizSetzen(b, alt === '0' ? d : alt + d);
      return;
    }
    if (R.getippt.length >= rzStellen(R.p.stufe)) return;
    if (R.getippt === '0') R.getippt = '';
    R.getippt += d;
    Ton.tipp();
    antwortZeichnen();
  }
  function loeschen() {
    if (!R || R.fertig) return;
    if (R.feld !== 'a') {
      const b = R.feld;
      R.ersetzen = false;
      if (!R.notiz[b]) return;
      Ton.tipp();
      notizSetzen(b, R.notiz[b].slice(0, -1));
      return;
    }
    if (!R.getippt) return;
    R.getippt = R.getippt.slice(0, -1);
    Ton.tipp();
    antwortZeichnen();
  }
  function wackeln(el, klasse = 'shake') {
    el.classList.remove('shake', 'pop', 'wrong');
    void el.offsetWidth;
    el.classList.add(klasse);
  }

  function pruefen() {
    if (!R || R.fertig) return;
    // ✓ auf einem Zettel: fertig aufgeschrieben, die Tasten gehen wieder zur Antwort.
    // Geprüft wird ein Zettel nur mit der Glühbirne.
    if (R.feld !== 'a') { feldWaehlen('a'); return; }
    const el = $('rzAntwort');
    if (!R.getippt) { wackeln(el); return; }
    const zahl = parseInt(R.getippt, 10), p = R.p;
    R.getippt = '';
    if (zahl === p.antwort) { geloest(); return; }
    // Falsch
    const f = ++R.fehler;
    Ton.falsch();
    capyMag('oops', 800);
    wackeln(el);
    el.classList.add('wrong');
    setTimeout(() => el.classList.remove('wrong'), 450);
    antwortZeichnen();
    if (f >= 2) { tippGeben(f >= 3); return; }
    // Beim ersten Mal: freundlich sagen, was los ist, und eine Zeile leuchten lassen, bei der man anfangen kann
    const naechster = naechsterSchritt();
    const grund = fehlerGrund(zahl);
    if (grund) { leuchten('frage'); sagR(txt(ziehR(grund))); return; }
    if (naechster < 0) { leuchten('frage'); sagR(txt(ziehR('falsch_frage'))); return; }
    leuchten(p.schritte[naechster].zeile);
    sagR(txt(Math.abs(zahl - p.antwort) <= 2 ? zieh('falsch_knapp') : ziehR('falsch')));
  }

  // Typische Verwechslungen: Gruppe wie ein Bild gezählt, von links gerechnet, Plus statt Minus
  function fehlerGrund(zahl) {
    const p = R.p;
    if (p.arten.includes('gruppe')) {
      const ohne = { k: p.k, zeilen: p.zeilen.map(z => ({ a: rzEinzeln(z.a), r: z.r })) };
      const st = rzSchritte(ohne);
      if (st) {
        const w = [];
        st.forEach(x => { w[x.b] = x.wert; });
        if (rzRechnen(p.frage, w).wert === zahl) return 'falsch_gruppe';
      }
    }
    if (p.arten.includes('punkt') && rzVonLinks(p.frage, p.werte) === zahl) return 'falsch_punkt';
    if (p.frage.ops.includes('−')) {
      const plus = { terme: p.frage.terme, ops: p.frage.ops.map(() => '+') };
      if (rzRechnen(plus, p.werte).wert === zahl) return 'falsch_zeichen';
    }
    return null;
  }

  // Der erste Schritt, dessen Bild noch nicht sicher ist (-1: alle sicher)
  const naechsterSchritt = () => R.p.schritte.findIndex(x => !sicher(x.b));

  // Ein Schritt mehr Hilfe. Zuerst schaut Capy Yunas Zettel an: Richtige Zahlen werden grün und
  // bleiben (davor ein Lob). Ist eine falsch, wird ihr Zettel orange und die Zeile leuchtet, aus der
  // die Zahl folgt; mehr sagt Capy dann nicht. Jede falsche Zahl zeigt Capy nur einmal: Steht sie
  // beim nächsten Tipp noch da, geht es weiter wie ohne Zettel.
  // Dann wie bei den Pyramiden zuerst ohne Ergebnis: die Zeile, aus der das nächste Bild folgt,
  // mit «?» dafür («Schau mal: ? + ? = 10»). Beim nächsten Mal bekommt das Bild seine Zahl
  // («Schau mal: 5 + 5 = 10»); mit loesung (dritter Fehlversuch) gleich.
  // Haben alle Bilder eine Zahl, die Rechnung der Frage, mit loesung auch das Ergebnis.
  function tippGeben(loesung) {
    const p = R.p, richtig = [], falsch = [];
    for (let b = 0; b < p.k; b++) {
      if (sicher(b) || R.notiz[b] === '') continue;
      (+R.notiz[b] === p.werte[b] ? richtig : falsch).push(b);
    }
    if (richtig.length || falsch.length) {
      if (R.feld !== 'a') R.feld = 'a';
      richtig.forEach(b => R.bestaetigt.add(b));
      const neuFalsch = falsch.filter(b => R.falsch.get(b) !== R.notiz[b]);
      falsch.forEach(b => R.falsch.set(b, R.notiz[b]));
      notizenZeigen();
      antwortZeichnen();
      richtig.forEach(b => wackeln(notizKnopf(b), 'pop'));
      if (neuFalsch.length) {
        neuFalsch.forEach(b => wackeln(notizKnopf(b)));
        leuchten(p.schritte.find(x => falsch.includes(x.b)).zeile);
        sagR(txt(ziehR(falsch.length > 1 ? 'notiz_falsch_mehr' : 'notiz_falsch')));
        return;
      }
    }
    // Gelobt wird nur, wenn nichts Falsches mehr dasteht
    const lob = richtig.length && !falsch.length ? txt(ziehR('notiz_richtig')) : null;
    const i = naechsterSchritt();
    if (i >= 0) {
      const st = p.schritte[i], z = p.zeilen[st.zeile];
      leuchten(st.zeile);
      if (!loesung && R.angedeutet !== i) {
        R.angedeutet = i;
        sagR(lob, txt(ziehR('tipp_vor')), rechnungVon(z.a, p.werte, z.r, st.b));
        return;
      }
      wertZeigen(st.b);
      sagR(lob, txt(ziehR('tipp_vor')), rechnungVon(z.a, p.werte, z.r));
      return;
    }
    leuchten('frage');
    if (loesung) sagR(lob, rechnungVon(p.frage, p.werte, p.antwort), txt(ziehR('loesung_nach')));
    else sagR(lob, txt(RAETSEL_TEXTE.rechne[0]), rechnungVon(p.frage, p.werte));
  }
  function tipp() {
    if (!R || R.fertig) return;
    R.tipps++;
    Ton.tipp();
    tippGeben(false);
  }

  /* ---------- Gelöst ---------- */
  function geloest() {
    const p = R.p, diese = R;
    R.fertig = true;
    clearTimeout(warteR);
    nichtLeuchten();
    for (let b = 0; b < p.k; b++) wertZeigen(b);
    antwortZeichnen();
    wackeln($('rzAntwort'), 'pop');
    Ton.richtig();
    Ton.fertig();
    konfetti();
    capyMag('happy', 1800);
    // Ein Tipp zählt wie ein Fehler; mehr als zwei Fehler zählen nicht mehr
    const patzer = Math.min(2, R.fehler) + R.tipps;
    const sprung = anpassen(patzer);
    rz.geloest++;
    sichern();
    stand.mandarinen++;
    speichern();
    mandarineFliegt();
    stufeAnzeigen();
    // «Weiter» erst nach einem Moment, damit ein Doppeltipp die Feier nicht überspringt
    setTimeout(() => { if (R === diese) { R.bereit = true; ecke.classList.add('fertig'); } }, 700);
    const lob = patzer === 0 ? ziehR('fertig_perfekt') : R.fehler >= 2 ? zieh('fertig_muehsam') : ziehR('fertig');
    feiern(diese, lob, sprung > 0);
  }
  async function feiern(diese, lob, aufgestiegen) {
    if (!(await sagR(txt(lob))) || R !== diese || ecke.hidden) return;
    if (aufgestiegen) {
      const unter = zieh('stufe_auf'), titel = stufentext(stufeR() + 1);
      Ton.stufe();
      await meldung(STERN_BILD, titel, anzeigetext(unter), [titel, sprechtext(unter)]);
    }
  }
  function weiter() {
    if (!R || !R.bereit) return;
    Ton.tipp();
    neuesRaetsel();
  }

  // Die Mandarine fliegt von der Antwort zum Zähler oben
  function mandarineFliegt() {
    const von = $('rzAntwort'), ziel = $('rzMIcon');
    const fertig = () => {
      mandarinenZeigen();
      const k = ecke.querySelector('.rz-m');
      k.classList.remove('bump');
      void k.offsetWidth;
      k.classList.add('bump');
    };
    if (reduce || !von || !ziel) { fertig(); return; }
    const a = von.getBoundingClientRect(), z = ziel.getBoundingClientRect(), g = Math.min(a.width, a.height) * 0.8;
    if (!a.width) { fertig(); return; }
    const f = document.createElementNS(SVGNS, 'svg');
    f.setAttribute('viewBox', '0 0 40 40');
    f.innerHTML = '<use href="#mandarine"/>';
    Object.assign(f.style, { position: 'fixed', left: (a.left + a.width / 2 - g / 2) + 'px', top: (a.top + a.height / 2 - g / 2) + 'px', width: g + 'px', height: g + 'px', zIndex: 26, pointerEvents: 'none' });
    document.body.appendChild(f);
    const dx = z.left + z.width / 2 - (a.left + a.width / 2), dy = z.top + z.height / 2 - (a.top + a.height / 2);
    const notfalls = setTimeout(() => { f.remove(); fertig(); }, 1600);   // falls die Animation hängt (Tab im Hintergrund)
    f.animate([
      { transform: 'translate(0, 0) scale(1) rotate(0deg)' },
      { transform: `translate(${dx * 0.35}px, ${dy * 0.35 - 60}px) scale(1.3) rotate(160deg)`, offset: 0.45 },
      { transform: `translate(${dx}px, ${dy}px) scale(${z.width / g}) rotate(360deg)` },
    ], { duration: 950, delay: 250, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => { clearTimeout(notfalls); f.remove(); fertig(); };
  }

  /* ---------- Auf und zu ---------- */
  function auf() {
    Stimme.stopp();
    audio();
    ecke.hidden = false;
    document.body.classList.add('raetsel-offen');
    hutZeigen(stand.hut);
    tonKnopf();
    mandarinenZeigen();
    stufeAnzeigen();
    // Ein angefangenes Rätsel wartet; sonst ein neues
    if (R && !R.fertig && R.p.stufe === stufeR()) { einpassen(); sagR(txt(ziehR('start'))); wachR(); }
    else neuesRaetsel();
  }
  function zu() {
    Stimme.stopp();
    clearTimeout(warteR);
    ecke.hidden = true;
    document.body.classList.remove('raetsel-offen');
    zaehlen();
    wachHalten();      // bei den Pyramiden (index.html)
  }

  /* ---------- Tippen in der Ecke ---------- */
  $('rzZu').addEventListener('click', zu);
  $('rzTon').addEventListener('click', () => {
    stand.stimme = !stand.stimme;
    speichern();
    tonZeigen();
    tonKnopf();
    if (stand.stimme) { audio(); sagR(txt(zieh('stimme_an'))); } else Stimme.stopp();
  });
  $('rzTipp').addEventListener('click', tipp);
  $('rzWeiter').addEventListener('click', weiter);
  $('rzPad').addEventListener('click', e => {
    const k = e.target.closest('.key');
    if (!k) return;
    const v = k.dataset.k;
    if (v === 'back') loeschen();
    else if (v === 'ok') pruefen();
    else ziffer(v);
  });
  ecke.querySelector('.rz-stufe').addEventListener('click', e => {
    const b = e.target.closest('[data-aktion]');
    if (!b || b.disabled) return;
    stufeWechseln(b.dataset.aktion === 'leichter' ? -1 : 1);
  });
  // Tipp auf die Antwort: die Tasten schreiben wieder dorthin; sie wackelt kurz und zeigt, wo die Zahl hinkommt
  raetselEl.addEventListener('click', e => { if (e.target.closest('#rzAntwort')) feldWaehlen('a'); });
  // Tipp auf einen Zettel: die Tasten schreiben dorthin
  notizenEl.addEventListener('click', e => {
    const k = e.target.closest('.rz-notiz');
    if (k) feldWaehlen(+k.dataset.nb);
  });
  ecke.addEventListener('pointerdown', () => wachR(), { passive: true });

  /* =====================================================================
     BEI CAPY: Knopf oben und auf der Begrüssung
     ===================================================================== */
  const kopfKnopf = $('raetselKnopf');
  if (kopfKnopf) {
    kopfKnopf.hidden = false;
    kopfKnopf.innerHTML = ICON.raetsel;
    kopfKnopf.addEventListener('click', auf);
  }
  const los = $('losRaetsel');
  if (los) {
    los.hidden = false;
    los.innerHTML = `${ICON.raetsel} Bilderrätsel`;
    los.addEventListener('click', () => {
      karte(null);                  // die Begrüssungskarte (index.html) schliessen
      Besuch.start();
      auf();
    });
  }

  /* ---------- Elternbereich: Rätsel für sich löschen ---------- */
  const parents = document.querySelector('#regeln .parents');
  if (parents) {
    const knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.id = 'raetselReset';
    parents.appendChild(knopf);
    let scharf = false;
    const beschriften = () => {
      knopf.textContent = scharf ? 'Rätsel wirklich löschen? Nochmal tippen.' : 'Rätsel-Fortschritt löschen';
      knopf.hidden = !rz.geloest && rz.skill < 1;
    };
    beschriften();
    $('help').addEventListener('click', () => { scharf = false; beschriften(); });
    knopf.addEventListener('click', () => {
      if (!scharf) { scharf = true; beschriften(); return; }
      Object.assign(rz, { skill: 0, geloest: 0, begruesst: false, neu: [] });
      sichern();
      R = null;
      scharf = false;
      knopf.textContent = 'Rätsel gelöscht.';   // verschwindet beim nächsten Öffnen des Elternbereichs
    });
  }

  // Nur zum Nachschauen (Tests, Fehlersuche): zustand() ändert nichts, stufe(n) springt auf Stufe n (1 … 12)
  const zustand = () => (!R ? null : {
    stufe: R.p.stufe + 1, skill: rz.skill, werte: R.p.werte.slice(), antwort: R.p.antwort, bilder: R.bilder.slice(),
    fehler: R.fehler, tipps: R.tipps, offen: [...R.offen], bestaetigt: [...R.bestaetigt], notiz: R.notiz.slice(), feld: R.feld, angedeutet: R.angedeutet, fertig: R.fertig, leuchtet: R.leuchtet,
  });
  const stufeSetzen = n => { rz.skill = clamp(n - 1, 0, N - 1) + 0.35; sichern(); if (!ecke.hidden) neuesRaetsel(); };
  window.Raetsel = { auf, zu, zustand, stufe: stufeSetzen };
})();
