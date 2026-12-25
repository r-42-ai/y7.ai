// Board vision drills: a menu at #/vision and one timed run per drill at #/vision/<id>.
import { Board } from './board.js';
import { squareColor, FILES } from './rules.js';
import { icon } from './icons.js';

const DRILLS = [
  { id: 'find', title: 'Find the square', art: 'art/drill-find.svg',
    text: 'A square name appears. Tap that square on a board without coordinates.' },
  { id: 'name', title: 'Name the square', art: 'art/drill-name.svg',
    text: 'One square is marked. Give its file and its rank.' },
  { id: 'color', title: 'Light or dark', art: 'art/drill-color.svg',
    text: 'Only a square name, no board. Say which colour the square has.' },
  { id: 'knight', title: 'Knight distance', art: 'art/drill-knight.svg',
    text: 'How many moves does the knight need to reach the marked square?' },
];
const RANKS = '12345678';
const PENALTY_MS = 2000;      // a wrong answer costs this much time
const SHOW_MS = 800;          // how long the right answer stays on screen
const ROUTE_MS = 550;         // knight route after a right answer (clock stopped meanwhile)
const COUNT_STEP_MS = 650;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function withIcon(node, name, size = 20) {
  const svg = icon(name, { size });
  if (svg) node.prepend(svg);
  return node;
}

function randInt(n) {
  return Math.floor(Math.random() * n);
}

function randomSquare(not) {
  let sq;
  do { sq = FILES[randInt(8)] + RANKS[randInt(8)]; } while (sq === not);
  return sq;
}

function knightMoves(sq) {
  const f = sq.charCodeAt(0) - 97;
  const r = sq.charCodeAt(1) - 49;
  const out = [];
  for (const [df, dr] of [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]) {
    const nf = f + df;
    const nr = r + dr;
    if (nf >= 0 && nf < 8 && nr >= 0 && nr < 8) out.push(FILES[nf] + RANKS[nr]);
  }
  return out;
}

// Breadth-first search over knight moves: one shortest route from -> to, both ends included.
export function knightRoute(from, to) {
  const prev = new Map([[from, null]]);
  const queue = [from];
  for (let i = 0; i < queue.length; i++) {
    const sq = queue[i];
    if (sq === to) break;
    for (const next of knightMoves(sq)) {
      if (!prev.has(next)) { prev.set(next, sq); queue.push(next); }
    }
  }
  const route = [];
  for (let sq = to; sq != null; sq = prev.get(sq)) route.unshift(sq);
  return route;
}

function bestKey(id, seconds) {
  return seconds === 60 ? id + '60' : id;
}

function visionState(state) {
  if (!state.vision || typeof state.vision !== 'object') state.vision = {};
  const v = state.vision;
  if (!v.best || typeof v.best !== 'object') v.best = {};
  if (!v.plays || typeof v.plays !== 'object') v.plays = {};
  if (v.seconds !== 60) v.seconds = 30;
  if (!['w', 'b', 'r'].includes(v.side)) v.side = 'w';
  return v;
}

// Segmented control. options: [[value, label], …]
function seg(label, options, value, onChange) {
  const box = el('div', 'seg');
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', label);
  const buttons = options.map(([val, text]) => {
    const b = el('button', '', text);
    b.type = 'button';
    b.dataset.value = String(val);
    b.setAttribute('aria-pressed', String(val === value));
    b.addEventListener('click', () => {
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === b));
      onChange(val);
    });
    return b;
  });
  box.append(...buttons);
  return box;
}

// ---------- menu ----------

function mountMenu(root, ctx) {
  const v = visionState(ctx.state);

  const head = el('header', 'page-head');
  head.append(
    el('h1', '', 'Vision'),
    el('p', 'muted', 'Short timed drills that make the board familiar, so you see squares, colours and knight paths without counting.'),
  );

  const bar = el('div', 'row between vz-bar');
  bar.append(el('span', 'soft', 'Length of a run'));
  const grid = el('div', 'vz-grid');

  function fill() {
    grid.replaceChildren();
    for (const d of DRILLS) {
      const key = bestKey(d.id, v.seconds);
      const best = v.best[key] || 0;
      const plays = v.plays[key] || 0;
      const a = el('a', 'card tap vz-card');
      a.href = '#/vision/' + d.id;
      a.dataset.drill = d.id;
      const pic = el('div', 'vz-card-art');
      const img = el('img');
      img.src = d.art; img.alt = ''; img.width = 320; img.height = 200;
      img.decoding = 'async';
      pic.append(img);
      const body = el('div', 'vz-card-body');
      body.append(el('h2', '', d.title), el('p', 'soft', d.text));
      const meta = el('div', 'row vz-card-meta');
      const bestPill = withIcon(el('span', 'pill' + (best ? ' accent' : ''), best ? `Best ${best}` : 'No score yet'), 'star', 14);
      bestPill.dataset.best = String(best);
      meta.append(bestPill);
      if (plays) meta.append(el('span', 'muted small', plays === 1 ? 'Played once' : `Played ${plays} times`));
      body.append(meta);
      a.append(pic, body);
      grid.append(a);
    }
  }

  bar.append(seg('Length of a run', [[30, '30 s'], [60, '60 s']], v.seconds, (val) => {
    v.seconds = val;
    ctx.save();
    fill();
  }));
  fill();
  root.append(head, bar, grid);
  return () => {};
}

// ---------- one drill ----------

function mountDrill(root, ctx, drill) {
  const v = visionState(ctx.state);
  const hook = Number(ctx.query.get('seconds'));
  const practice = Number.isFinite(hook) && hook >= 1 && hook <= 600;   // test hook: not saved

  let dead = false;
  let board = null;
  let raf = 0;
  let last = 0;
  let tasks = [];            // { left, fn } — delays counted by the animation clock
  let onTick = null;
  let keyHandler = null;

  // One clock for everything in a run. It stops while the page is hidden, and cleanup
  // only has to cancel one animation frame.
  function frame(t) {
    raf = 0;
    if (dead) return;
    const dt = Math.min(250, Math.max(0, t - last));
    last = t;
    if (tasks.length) {
      const due = [];
      for (const task of tasks) { task.left -= dt; if (task.left <= 0) due.push(task); }
      if (due.length) {
        tasks = tasks.filter((task) => !due.includes(task));
        for (const task of due) { if (!dead) task.fn(); }
      }
    }
    if (dead) return;
    if (onTick) onTick(dt);
    schedule();
  }
  function schedule() {
    if (dead || raf || document.hidden || (!onTick && !tasks.length)) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function after(ms, fn) {
    tasks.push({ left: ms, fn });
    schedule();
  }
  function stopClock() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    tasks = [];
    onTick = null;
  }
  function onVisibility() {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else {
      schedule();
    }
  }
  function onKey(e) {
    if (keyHandler && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) keyHandler(e);
  }
  document.addEventListener('visibilitychange', onVisibility);
  document.addEventListener('keydown', onKey);

  function dropBoard() {
    if (board) board.destroy();
    board = null;
  }

  // ----- frame of the page: a compact head and a body that changes with the phase -----
  const head = el('header', 'row nowrap vz-head');
  const back = withIcon(el('a', 'btn icon ghost'), 'back');
  back.href = '#/vision';
  back.setAttribute('aria-label', 'Back to the drills');
  const h1 = el('h1', 'grow', drill.title);
  head.append(back, h1);
  if (practice) head.append(el('span', 'pill warn', `Practice ${hook} s`));
  const body = el('div', 'vz-body');
  root.append(head, body);

  function seconds() {
    return practice ? hook : v.seconds;
  }

  // ----- phase 1: get ready -----
  function showSetup() {
    stopClock();
    dropBoard();
    keyHandler = (e) => { if (e.key === 'Enter' && e.target === document.body) start(); };
    const card = el('section', 'card vz-panel');
    const img = el('img', 'vz-panel-art');
    img.src = drill.art; img.alt = ''; img.width = 320; img.height = 200;
    const text = el('p', 'soft vz-panel-text', drill.text);
    const opts = el('div', 'vz-options');

    const bestLine = el('p', 'muted small vz-panel-best');
    const showBest = () => {
      const best = v.best[bestKey(drill.id, v.seconds)] || 0;
      bestLine.textContent = practice ? 'Practice run: the score is not saved.'
        : best ? `Your best in ${v.seconds} seconds: ${best}` : `No score yet for ${v.seconds} seconds.`;
    };
    if (!practice) {
      const row = el('div', 'vz-option');
      row.append(el('span', 'soft', 'Length'), seg('Length of a run', [[30, '30 s'], [60, '60 s']], v.seconds, (val) => {
        v.seconds = val; ctx.save(); showBest();
      }));
      opts.append(row);
    }
    if (drill.id === 'find' || drill.id === 'name') {
      const row = el('div', 'vz-option');
      row.append(el('span', 'soft', 'Board seen from'), seg('Board seen from', [['w', 'White'], ['b', 'Black'], ['r', 'Random']], v.side, (val) => {
        v.side = val; ctx.save();
      }));
      opts.append(row);
    }
    showBest();
    const go = withIcon(el('button', 'btn primary block vz-start', 'Start'), 'play');
    go.type = 'button';
    go.addEventListener('click', start);
    const rules = el('p', 'muted small', 'Every right answer is a point. A wrong answer costs two seconds.');
    card.append(img, text, opts, go, bestLine, rules);
    body.replaceChildren(card);
  }

  // ----- phase 2: the run -----
  function start() {
    stopClock();
    dropBoard();
    keyHandler = null;

    const total = seconds() * 1000;
    const side = drill.id === 'find' || drill.id === 'name'
      ? (v.side === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : v.side) : 'w';
    const run = { left: total, score: 0, tries: 0, locked: true, frozen: true, over: false, q: null, prev: null, guard: 0 };
    // An accidental double tap must not count as an answer to the next question.
    const busy = () => run.locked || run.over || performance.now() < run.guard;

    const solo = drill.id === 'color';
    const stage = el('div', solo ? 'vz-stage vz-solo' : 'split vz-stage');
    stage.dataset.drill = drill.id;
    stage.dataset.side = side;

    // head-up display: timer, score, prompt
    const hud = el('div', 'card vz-hud');
    const timer = el('div', 'vz-timer');
    timer.setAttribute('role', 'timer');
    timer.setAttribute('aria-label', 'Time left');
    const timerFill = el('i');
    timer.append(timerFill);
    const nums = el('div', 'vz-nums');
    const scoreBox = el('div', 'vz-num');
    const scoreNum = el('b', 'vz-score', '0');
    scoreBox.append(scoreNum, el('span', '', 'Score'));
    const timeBox = el('div', 'vz-num vz-num-time');
    const timeNum = el('b', 'vz-time', String(Math.ceil(total / 1000)));
    timeBox.append(timeNum, el('span', '', 'Seconds'));
    const prompt = el('div', 'vz-prompt');
    prompt.setAttribute('aria-live', 'assertive');
    const promptLabel = el('span', 'vz-prompt-label');
    const promptMain = el('strong', 'vz-prompt-main');
    prompt.append(promptLabel, promptMain);
    nums.append(scoreBox, prompt, timeBox);
    hud.append(timer, nums);

    const boardCol = el('div', 'vz-board');
    const wrap = el('div', 'boardwrap');
    const holder = el('div', 'vz-board-holder');
    wrap.append(holder);
    boardCol.append(wrap);
    const controls = el('div', 'vz-controls');
    const count = el('div', 'vz-count');
    count.setAttribute('aria-live', 'assertive');

    if (solo) {
      // No board: the square name is the picture. A small board appears after a miss.
      hud.append(boardCol);
      boardCol.classList.add('vz-mini');
      boardCol.hidden = true;
      hud.append(count);
      stage.append(hud, controls);
    } else {
      wrap.append(count);
      stage.append(hud, boardCol, controls);
    }
    body.replaceChildren(stage);

    function paint() {
      const frac = Math.max(0, run.left / total);
      timerFill.style.transform = `scaleX(${frac.toFixed(4)})`;
      timer.classList.toggle('is-low', run.left <= 5000);
      timeNum.textContent = String(Math.max(0, Math.ceil(run.left / 1000)));
      scoreNum.textContent = String(run.score);
    }

    function setPrompt(label, main, square) {
      promptLabel.textContent = label;
      promptMain.textContent = main;
      promptMain.classList.remove('is-good', 'is-bad');
      if (square) prompt.dataset.square = square; else delete prompt.dataset.square;
    }

    function pulse(node, kind) {
      node.classList.remove('is-good', 'is-bad');
      void node.offsetWidth;
      node.classList.add(kind === 'good' ? 'is-good' : 'is-bad');
    }

    function finish() {
      if (run.over) return;
      run.over = true;
      run.locked = true;
      stopClock();
      keyHandler = null;
      showResult(run.score, run.tries, seconds());
    }

    // Every drill reports an answer here. show() paints the right answer; hold = how long.
    function settle(ok, hold, freeze, then) {
      run.tries += 1;
      if (ok) {
        run.score += 1;
        pulse(scoreNum, 'good');
      } else {
        run.left -= PENALTY_MS;
        pulse(timeNum, 'bad');
      }
      paint();
      if (run.left <= 0) { finish(); return; }
      if (!hold) { run.guard = performance.now() + 220; then(); return; }
      run.locked = true;
      run.frozen = !!freeze;
      after(hold, () => {
        run.locked = false;
        run.frozen = false;
        then();
      });
    }

    let ask = () => {};

    if (drill.id === 'find') {
      board = new Board(holder, {
        orientation: side, coordinates: false, interactive: false,
        onSquare(sq) {
          if (busy()) return;
          const want = run.q;
          if (sq === want) {
            board.flash(sq, 'good');
            settle(true, 0, false, ask);
          } else {
            board.flash(sq, 'bad');
            board.mark(want, 'good');
            promptMain.classList.add('is-bad');
            settle(false, SHOW_MS, false, () => { board.clearMarks(); ask(); });
          }
        },
      });
      board.setPosition({});
      ask = () => {
        run.q = randomSquare(run.q);
        setPrompt('Tap this square', run.q, run.q);
      };
    }

    if (drill.id === 'name') {
      board = new Board(holder, { orientation: side, coordinates: false, interactive: false });
      board.setPosition({});
      let file = null;
      let rank = null;
      const rows = { file: el('div', 'vz-keys'), rank: el('div', 'vz-keys') };
      rows.file.setAttribute('role', 'group');
      rows.file.setAttribute('aria-label', 'File');
      rows.rank.setAttribute('role', 'group');
      rows.rank.setAttribute('aria-label', 'Rank');
      const keys = new Map();
      const reset = () => {
        file = null; rank = null;
        for (const b of keys.values()) { b.setAttribute('aria-pressed', 'false'); b.classList.remove('is-good', 'is-bad'); }
      };
      const shown = () => (file || '·') + (rank || '·');
      const choose = (ch) => {
        if (busy()) return;
        const isFile = FILES.includes(ch);
        if (isFile) file = file === ch ? null : ch; else rank = rank === ch ? null : ch;
        for (const [k, b] of keys) {
          if (FILES.includes(k) === isFile) b.setAttribute('aria-pressed', String(k === (isFile ? file : rank)));
        }
        promptMain.textContent = shown();
        if (!file || !rank) return;
        const want = run.q;
        const given = file + rank;
        if (given === want) {
          board.flash(want, 'good');
          settle(true, 0, false, ask);
        } else {
          board.flash(want, 'bad');
          if (file !== want[0]) keys.get(file).classList.add('is-bad');
          if (rank !== want[1]) keys.get(rank).classList.add('is-bad');
          keys.get(want[0]).classList.add('is-good');
          keys.get(want[1]).classList.add('is-good');
          promptLabel.textContent = 'It is';
          promptMain.textContent = want;
          promptMain.classList.add('is-bad');
          settle(false, SHOW_MS, false, ask);
        }
      };
      for (const ch of FILES + RANKS) {
        const b = el('button', 'btn vz-key', ch);
        b.type = 'button';
        b.dataset.key = ch;
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', () => choose(ch));
        keys.set(ch, b);
        (FILES.includes(ch) ? rows.file : rows.rank).append(b);
      }
      controls.append(rows.file, rows.rank);
      keyHandler = (e) => {
        const ch = e.key.length === 1 ? e.key.toLowerCase() : '';
        if (ch && (FILES + RANKS).includes(ch)) { e.preventDefault(); choose(ch); }
      };
      ask = () => {
        reset();
        board.clearMarks();
        run.q = randomSquare(run.q);
        board.mark(run.q, 'target');
        setPrompt('Which square?', shown(), run.q);
      };
    }

    if (drill.id === 'color') {
      board = new Board(holder, { orientation: 'w', coordinates: true, interactive: false });
      board.setPosition({});
      const buttons = {};
      const answer = (given) => {
        if (busy()) return;
        const want = squareColor(run.q);
        if (given === want) {
          pulse(buttons[given], 'good');
          settle(true, 0, false, ask);
        } else {
          pulse(buttons[given], 'bad');
          buttons[want].classList.add('is-right');
          board.clearMarks();
          board.mark(run.q, 'target');
          boardCol.hidden = false;
          prompt.classList.add('is-aside');
          promptLabel.textContent = `${run.q} is ${want}`;
          promptMain.classList.add('is-bad');
          settle(false, SHOW_MS, false, () => {
            boardCol.hidden = true;
            prompt.classList.remove('is-aside');
            buttons[want].classList.remove('is-right');
            ask();
          });
        }
      };
      for (const [value, label, key] of [['light', 'Light', 'L'], ['dark', 'Dark', 'D']]) {
        const b = el('button', 'vz-shade vz-shade-' + value);
        b.type = 'button';
        b.dataset.answer = value;
        b.append(el('span', 'vz-shade-name', label), el('span', 'vz-shade-key', key));
        b.addEventListener('click', () => answer(value));
        b.addEventListener('animationend', () => b.classList.remove('is-good', 'is-bad'));
        buttons[value] = b;
        controls.append(b);
      }
      controls.classList.add('vz-shades');
      keyHandler = (e) => {
        const k = e.key.toLowerCase();
        if (k === 'l') { e.preventDefault(); answer('light'); }
        if (k === 'd') { e.preventDefault(); answer('dark'); }
      };
      ask = () => {
        run.q = randomSquare(run.q);
        setPrompt('Light or dark?', run.q, run.q);
      };
    }

    if (drill.id === 'knight') {
      board = new Board(holder, { orientation: 'w', coordinates: true, interactive: false });
      const keys = new Map();
      const row = el('div', 'vz-keys vz-keys-6');
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', 'Number of knight moves');
      const answer = (n) => {
        if (run.locked || run.over) return;
        const { from, to, route } = run.q;
        const want = route.length - 1;
        const ok = n === want;
        for (let i = 1; i < route.length; i++) board.arrow(route[i - 1], route[i], ok ? 'good' : 'hint');
        keys.get(want).classList.add('is-good');
        if (!ok) {
          keys.get(n).classList.add('is-bad');
          promptLabel.textContent = 'Shortest way';
          promptMain.textContent = `${want} ${want === 1 ? 'move' : 'moves'}`;
          promptMain.classList.add('is-bad');
        }
        board.flash(to, ok ? 'good' : 'bad');
        run.prev = from + to;
        settle(ok, ok ? ROUTE_MS : SHOW_MS, ok, ask);
      };
      for (let n = 1; n <= 6; n++) {
        const b = el('button', 'btn vz-key', String(n));
        b.type = 'button';
        b.dataset.key = String(n);
        b.addEventListener('click', () => answer(n));
        keys.set(n, b);
        row.append(b);
      }
      controls.append(row);
      keyHandler = (e) => {
        if (e.key >= '1' && e.key <= '6') { e.preventDefault(); answer(Number(e.key)); }
      };
      ask = () => {
        for (const b of keys.values()) b.classList.remove('is-good', 'is-bad');
        let from;
        let to;
        do { from = randomSquare(); to = randomSquare(from); } while (from + to === run.prev);
        const route = knightRoute(from, to);
        run.q = { from, to, route };
        board.clearArrows();
        board.clearMarks();
        board.setPosition({ [from]: 'wN' }, { animate: false });
        board.mark(to, 'target');
        setPrompt('Knight moves needed', `${from} to ${to}`, null);
        prompt.dataset.from = from;
        prompt.dataset.to = to;
      };
    }

    // 3-2-1, then the clock starts.
    setPrompt('Get ready', '', null);
    paint();
    stage.classList.add('is-counting');
    let n = 3;
    const step = () => {
      if (n > 0) {
        count.textContent = String(n);
        count.classList.remove('is-pop');
        void count.offsetWidth;
        count.classList.add('is-pop');
        n -= 1;
        after(COUNT_STEP_MS, step);
        return;
      }
      count.remove();
      stage.classList.remove('is-counting');
      run.locked = false;
      run.frozen = false;
      ask();
      stage.dataset.running = '1';
      onTick = (dt) => {
        if (run.over) return;
        if (!run.frozen) run.left -= dt;
        paint();
        if (run.left <= 0) finish();
      };
      schedule();
    };
    step();
  }

  // ----- phase 3: the result -----
  function showResult(score, tries, secs) {
    dropBoard();
    const key = bestKey(drill.id, secs);
    const before = v.best[key] || 0;
    const isBest = !practice && score > before;
    if (!practice) {
      v.plays[key] = (v.plays[key] || 0) + 1;
      if (isBest) v.best[key] = score;
      ctx.save();
    }
    const best = practice ? before : Math.max(before, score);
    const accuracy = tries ? Math.round((score / tries) * 100) : 0;

    const card = el('section', 'card vz-panel vz-result');
    card.dataset.score = String(score);
    const img = el('img', 'vz-panel-art');
    img.src = drill.art; img.alt = ''; img.width = 320; img.height = 200;
    const title = el('h2', 'vz-result-title', 'Time is up');
    title.setAttribute('tabindex', '-1');
    const big = el('div', 'vz-result-score');
    big.append(el('b', '', String(score)), el('span', '', score === 1 ? 'right answer' : 'right answers'));
    const stats = el('div', 'stats vz-result-stats');
    const stat = (num, label, cls) => {
      const s = el('div', 'stat' + (cls ? ' ' + cls : ''));
      s.append(el('b', '', num), el('span', '', label));
      return s;
    };
    stats.append(
      stat(tries ? accuracy + '%' : '–', 'Accuracy'),
      stat(String(tries - score), tries - score === 1 ? 'Mistake' : 'Mistakes'),
      stat(String(best), `Best, ${secs} s`, isBest ? 'accent' : ''),
    );
    card.append(img, title);
    if (isBest) card.append(withIcon(el('span', 'pill accent vz-newbest', 'New best'), 'star', 14));
    card.append(big, stats);
    if (practice) card.append(el('p', 'muted small', 'Practice run: this score is not saved.'));
    const actions = el('div', 'vz-result-actions');
    const again = withIcon(el('button', 'btn primary', 'Again'), 'play');
    again.type = 'button';
    again.dataset.action = 'again';
    again.addEventListener('click', start);
    const menu = el('a', 'btn', 'Back to the drills');
    menu.href = '#/vision';
    menu.dataset.action = 'back';
    actions.append(again, menu);
    card.append(actions);
    body.replaceChildren(card);
    keyHandler = (e) => { if (e.key === 'Enter' && e.target === document.body) start(); };
    title.focus({ preventScroll: true });
  }

  showSetup();

  return () => {
    dead = true;
    stopClock();
    keyHandler = null;
    document.removeEventListener('visibilitychange', onVisibility);
    document.removeEventListener('keydown', onKey);
    dropBoard();
  };
}

export default {
  id: 'vision',
  title: 'Vision',
  mount(root, ctx) {
    const id = ctx.params[0];
    const drill = DRILLS.find((d) => d.id === id);
    if (id && !drill) {
      // Unknown drill: show the menu under its proper address.
      history.replaceState(null, '', location.pathname + location.search + '#/vision');
    }
    return drill ? mountDrill(root, ctx, drill) : mountMenu(root, ctx);
  },
};
