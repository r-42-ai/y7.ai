// Repertoire trainer: plans a session of lines, plays the opponent's moves, checks the
// user's moves and schedules every card with spaced repetition.
import { Position } from './rules.js';
import { buildIndex } from './model.js';
import { newCard, review, isDue, dayKey, DAY } from './srs.js';
import { Board } from './board.js';
import { icon } from './icons.js';

const OPP_DELAY = 520;      // before an opponent move
const AUTO_DELAY = 400;     // before a user move that is played for them
const NEXT_DELAY = 620;     // after a correct answer
const LINE_DELAY = 1000;    // between two lines
const READ_DELAY = 2800;    // the same, while a comment is on screen (Space skips it)
const PRACTICE_CARDS = 20;

function h(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function button(className, label, iconName) {
  const b = h('button', className);
  b.type = 'button';
  const svg = iconName ? icon(iconName, { size: 20 }) : null;
  if (svg) b.append(svg);
  b.append(h('span', '', label));
  return b;
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

// "in 10 minutes", "today at 14:30", "tomorrow", "in 3 days", "on 12 Mar"
export function whenText(due, now) {
  const diff = due - now;
  if (diff <= 0) return 'now';
  const minutes = Math.max(1, Math.round(diff / 60000));
  if (minutes < 60) return `in ${plural(minutes, 'minute')}`;
  const d = new Date(due);
  const n = new Date(now);
  const midnight = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((midnight(d) - midnight(n)) / DAY);
  if (days <= 0) return `today at ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  if (days === 1) return 'tomorrow';
  if (days < 7) return `in ${days} days`;
  return `on ${d.toLocaleDateString([], { day: 'numeric', month: 'short' })}`;
}

// Chooses what a session asks. Pure: reads state, changes nothing.
export function planSession(state, now, { chapterId = null, practice = false } = {}) {
  const all = Array.isArray(state.chapters) ? state.chapters.filter(Boolean) : [];
  let chapters = all.filter((c) => c.enabled !== false);
  const only = chapterId != null ? all.find((c) => String(c.id) === String(chapterId)) : null;
  if (only) chapters = [only];

  const settings = state.settings || {};
  const cardState = state.cards || {};
  const day = (state.days || {})[dayKey(now)];
  const perDay = Number.isFinite(Number(settings.newPerDay)) ? Math.max(0, Number(settings.newPerDay)) : 15;
  const allowance = Math.max(0, perDay - ((day && Number(day.learned)) || 0));

  const entries = [];
  let errorChapters = 0;
  for (const chapter of chapters) {
    let index;
    try { index = buildIndex(chapter); } catch { errorChapters++; continue; }
    if (index.errors && index.errors.length) errorChapters++;
    entries.push({ chapter, index });
  }

  // Cards in the order the lines introduce them (main lines first).
  const seen = new Set();
  const due = [];
  const fresh = [];
  let nextDue = null;
  for (const { index } of entries) {
    for (const line of index.lines) {
      for (const m of line.moves) {
        const key = m.cardKey;
        if (!key || seen.has(key)) continue;
        seen.add(key);
        const card = cardState[key];
        if (!card) fresh.push(key);
        else if (isDue(card, now)) due.push(key);
        else if (nextDue === null || card.due < nextDue) nextDue = card.due;
      }
    }
  }

  let targets;
  if (practice) {
    const known = [...seen].filter((k) => cardState[k]).sort((a, b) => cardState[a].due - cardState[b].due);
    targets = new Set((known.length ? known : [...seen]).slice(0, PRACTICE_CARDS));
  } else {
    targets = new Set([...due, ...fresh.slice(0, allowance)]);
  }

  // Greedy cover: the line that asks the most open cards, cut after its last one.
  const candidates = [];
  for (const entry of entries) for (const line of entry.index.lines) candidates.push({ entry, line });
  const open = new Set(targets);
  const queue = [];
  while (open.size) {
    let best = null;
    let bestCount = 0;
    let bestEnd = Infinity;
    for (const c of candidates) {
      let count = 0;
      let end = 0;
      const mine = new Set();
      c.line.moves.forEach((m, i) => {
        if (m.cardKey && open.has(m.cardKey) && !mine.has(m.cardKey)) { mine.add(m.cardKey); count++; end = i + 1; }
      });
      if (count > bestCount || (count === bestCount && count > 0 && end < bestEnd)) {
        best = c; bestCount = count; bestEnd = end;
      }
    }
    if (!best) break;
    for (let i = 0; i < bestEnd; i++) open.delete(best.line.moves[i].cardKey);
    queue.push({ entry: best.entry, line: best.line, end: bestEnd, retry: new Set() });
  }
  queue.sort((a, b) => a.end - b.end);   // shortest lines first (stable)

  return {
    entries, targets, queue, practice,
    total: seen.size, due: due.length, fresh: fresh.length, allowance, perDay,
    nextDue, errorChapters, chapterCount: chapters.length, only: only || null,
  };
}

export default {
  id: 'train',
  title: 'Train',
  mount(root, ctx) {
    const { state } = ctx;
    if (!state.settings || typeof state.settings !== 'object') state.settings = {};
    if (!state.cards || typeof state.cards !== 'object') state.cards = {};
    if (!state.days || typeof state.days !== 'object') state.days = {};
    const settings = state.settings;
    const chapterId = ctx.query && ctx.query.get('chapter');

    const wrap = h('div', 'train');
    root.append(wrap);

    let alive = true;
    let board = null;
    let S = null;               // the running session
    let pending = null;         // { id, fn } the one timer that Space may fast-forward
    let audio = null;
    let gesture = false;
    const timers = new Set();

    const wait = (fn, ms) => {
      const run = () => {
        timers.delete(id);
        if (pending && pending.id === id) pending = null;
        if (alive) fn();
      };
      const id = setTimeout(run, ms);
      timers.add(id);
      pending = { id, run };
      return id;
    };
    const clearTimers = () => {
      for (const id of timers) clearTimeout(id);
      timers.clear();
      pending = null;
    };
    const dropBoard = () => {
      if (board) { board.destroy(); board = null; }
    };

    // ---- sound: tiny WebAudio blips, only after a user gesture, only when switched on ----
    const onGesture = () => { gesture = true; };
    root.addEventListener('pointerdown', onGesture, true);
    root.addEventListener('keydown', onGesture, true);

    function tone(kind) {
      if (!gesture || settings.sound !== true) return;
      try {
        if (!audio) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          audio = new AC();
        }
        if (audio.state === 'suspended') audio.resume().catch(() => {});
        const t = audio.currentTime;
        const voice = (type, f0, f1, dur, vol, at = 0) => {
          const osc = audio.createOscillator();
          const gain = audio.createGain();
          osc.type = type;
          osc.frequency.setValueAtTime(f0, t + at);
          osc.frequency.exponentialRampToValueAtTime(f1, t + at + dur);
          gain.gain.setValueAtTime(0.0001, t + at);
          gain.gain.exponentialRampToValueAtTime(vol, t + at + 0.006);
          gain.gain.exponentialRampToValueAtTime(0.0001, t + at + dur);
          osc.connect(gain).connect(audio.destination);
          osc.start(t + at);
          osc.stop(t + at + dur + 0.02);
        };
        if (kind === 'move') { voice('triangle', 520, 170, 0.07, 0.22); voice('sine', 190, 110, 0.09, 0.2); }
        else if (kind === 'good') { voice('triangle', 520, 170, 0.07, 0.2); voice('sine', 660, 664, 0.16, 0.07, 0.03); voice('sine', 990, 994, 0.2, 0.05, 0.1); }
        else if (kind === 'bad') { voice('sine', 196, 123, 0.26, 0.2); }
        else if (kind === 'done') { voice('sine', 523, 525, 0.2, 0.07); voice('sine', 659, 661, 0.2, 0.07, 0.12); voice('sine', 784, 786, 0.34, 0.07, 0.24); }
      } catch { /* sound is optional */ }
    }

    // ---- screens without a board ----
    function screen(art, title, text) {
      clearTimers();
      dropBoard();
      S = null;
      wrap.replaceChildren();
      const box = h('section', 'empty train-screen');
      const img = h('img');
      img.src = art;
      img.alt = '';
      img.width = 480;
      img.height = 320;
      box.append(img, h('h1', '', title));
      for (const t of [].concat(text || [])) box.append(h('p', '', t));
      wrap.append(box);
      return box;
    }

    function actions(box, ...nodes) {
      const row = h('div', 'row train-screen-actions');
      row.append(...nodes.filter(Boolean));
      box.append(row);
      return row;
    }

    function link(className, label, href) {
      const a = h('a', className, label);
      a.href = href;
      return a;
    }

    function errorNote(plan) {
      if (!plan.errorChapters) return null;
      const p = h('p', 'train-note small');
      const svg = icon('warning', { size: 16 });
      if (svg) p.append(svg);
      p.append(h('span', '', plan.errorChapters === 1
        ? 'One chapter has moves that could not be read. The readable part is trained.'
        : `${plan.errorChapters} chapters have moves that could not be read. The readable parts are trained.`));
      return p;
    }

    function start(practice) {
      const now = ctx.now();
      if (chapterId != null) {
        const all = Array.isArray(state.chapters) ? state.chapters.filter(Boolean) : [];
        const ch = all.find((c) => String(c.id) === String(chapterId));
        if (!ch) {
          const box = screen('art/empty.svg', 'Chapter not found',
            'This chapter is not in your repertoire any more. You can train everything else instead.');
          actions(box, all.length ? link('btn primary', 'Train all chapters', '#/train') : null,
            link(all.length ? 'btn' : 'btn primary', 'Open repertoire', '#/repertoire'));
          return;
        }
        if (ch.enabled === false) {
          const box = screen('art/empty.svg', 'Chapter switched off', []);
          const p = h('p');
          p.append(h('strong', '', ch.name || 'This chapter'), ' is switched off. Switch it on in Repertoire to train it.');
          box.append(p);
          actions(box, link('btn primary', 'Open repertoire', '#/repertoire'), link('btn', 'Train all chapters', '#/train'));
          return;
        }
      }
      const plan = planSession(state, now, { chapterId, practice });

      if (!plan.total) {
        const none = !(state.chapters && state.chapters.length);
        const box = screen('art/empty.svg',
          none ? 'No repertoire yet' : 'Nothing to train here',
          none
            ? 'Add starter lines, import a PGN or build your own lines on the board. Then come back to drill them.'
            : (plan.only
              ? 'This chapter has no moves for your side yet.'
              : 'Your chapters are switched off or have no moves for your side yet.'));
        const note = errorNote(plan);
        if (note) box.append(note);
        actions(box, link('btn primary', none ? 'Set up your repertoire' : 'Open repertoire', '#/repertoire'));
        return;
      }

      if (!plan.queue.length) {
        const lines = [];
        if (plan.fresh > 0 && plan.perDay > 0) {
          lines.push(`You have learned today's ${plan.perDay} new moves. ${plural(plan.fresh, 'more new move')} will follow in the coming days.`);
        } else if (plan.fresh > 0) {
          lines.push(`${plural(plan.fresh, 'new move')} waiting, but new moves per day is set to 0 in Settings.`);
        } else {
          lines.push('Every move of your repertoire is learned and nothing is due.');
        }
        if (plan.nextDue !== null) lines.push(`Next review: ${whenText(plan.nextDue, now)}.`);
        const box = screen('art/done.svg', 'All caught up', lines);
        const note = errorNote(plan);
        if (note) box.append(note);
        const go = button('btn primary', 'Practise anyway', 'play');
        go.addEventListener('click', () => start(true));
        actions(box, go, link('btn', 'Home', '#/home'));
        box.append(h('p', 'muted small', 'Practice repeats learned lines and does not change the schedule.'));
        return;
      }

      runSession(plan);
    }

    // ---- the session ----
    function runSession(plan) {
      clearTimers();
      dropBoard();
      wrap.replaceChildren();

      S = {
        plan, practice: plan.practice, queue: plan.queue.slice(), targets: plan.targets,
        asked: new Set(), stats: { reviewed: 0, correct: 0, learned: 0, missed: 0 },
        item: null, pos: null, i: 0, waiting: null, flipped: false, color: 'w', busy: false,
      };

      // head: title, counter, progress
      const head = h('header', 'train-head');
      const top = h('div', 'row between nowrap');
      const h1 = h('h1', '', plan.practice ? 'Practice' : 'Train');
      const count = h('span', 'train-count');
      top.append(h1, count);
      const bar = h('div', 'progress train-progress');
      const fill = h('i');
      bar.append(fill);
      bar.setAttribute('role', 'progressbar');
      bar.setAttribute('aria-label', 'Session progress');
      bar.setAttribute('aria-valuemin', '0');
      head.append(top, bar);

      const split = h('div', 'split train-split');
      const boardCol = h('div', 'train-boardcol');
      const boardWrap = h('div', 'boardwrap train-boardwrap');
      const boardHost = h('div', 'train-board');
      boardWrap.append(boardHost);
      boardCol.append(boardWrap);

      const side = h('aside', 'train-side');
      const prompt = h('section', 'card train-prompt');
      prompt.dataset.tone = 'idle';
      const eyebrow = h('div', 'train-eyebrow');
      const chapterName = h('span', 'train-chapter');
      const badge = h('span', 'pill train-badge');
      badge.hidden = true;
      eyebrow.append(chapterName, badge);
      const status = h('div', 'train-status');
      status.setAttribute('role', 'status');
      status.setAttribute('aria-live', 'polite');
      const statusIcon = h('span', 'train-status-icon');
      statusIcon.setAttribute('aria-hidden', 'true');
      const statusText = h('strong', 'train-status-text');
      status.append(statusIcon, statusText);
      const comment = h('p', 'train-comment');
      const sanRow = h('div', 'train-line');
      sanRow.setAttribute('aria-label', 'Moves so far');
      sanRow.tabIndex = 0;
      prompt.append(eyebrow, status, comment, sanRow);

      const tools = h('div', 'train-tools');
      const bShow = button('btn train-tool', 'Show answer', 'hint');
      const bSkip = button('btn train-tool', 'Skip line', 'skip');
      const bFlip = button('btn train-tool', 'Flip board', 'flip');
      const bEnd = button('btn train-tool', 'End session', 'cross');
      tools.append(bShow, bSkip, bFlip, bEnd);

      const optRow = h('div', 'train-option');
      const optLabel = h('span', 'train-option-label', 'Play every move myself');
      optLabel.id = 'train-playall-label';
      const sw = h('button', 'switch');
      sw.type = 'button';
      sw.setAttribute('role', 'switch');
      sw.setAttribute('aria-labelledby', optLabel.id);
      sw.setAttribute('aria-checked', settings.playAll === true ? 'true' : 'false');
      optRow.append(optLabel, sw);

      side.append(prompt, tools, optRow);
      const note = errorNote(plan);
      if (note) side.append(note);
      if (plan.practice) side.append(h('p', 'muted small train-practice-note', 'Practice: the schedule is not changed.'));
      split.append(boardCol, side);
      wrap.append(head, split);

      const userColor = () => S.item.entry.index.color;
      const orientation = () => {
        const base = settings.autoFlip === false ? 'w' : S.color;
        return S.flipped ? (base === 'w' ? 'b' : 'w') : base;
      };

      board = new Board(boardHost, {
        orientation: orientation(),
        coordinates: settings.showCoordinates !== false,
        movable: (sq) => {
          if (!S || !S.waiting || S.busy || !S.pos) return false;
          const p = S.pos.get(sq);
          return !!p && p.color === S.pos.turn;
        },
        targets: (sq) => {
          if (!S || !S.waiting || S.busy || !S.pos) return [];
          return [...new Set(S.pos.moves({ square: sq }).map((m) => m.to))];
        },
        onMove: (from, to) => { onUserMove(from, to); },
      });

      // ---- small view helpers ----
      const setStatus = (tone, text, iconName) => {
        prompt.dataset.tone = tone;
        statusText.textContent = text;
        const svg = iconName ? icon(iconName, { size: 20 }) : null;
        statusIcon.replaceChildren(...(svg ? [svg] : []));
      };
      // A hint is app text in the place of a comment; it never replaces a real comment.
      const setComment = (text, hint = false) => {
        comment.textContent = text || '';
        comment.classList.toggle('is-hint', hint && !!text);
        comment.scrollTop = 0;
      };
      const hasComment = () => !!comment.textContent && !comment.classList.contains('is-hint');
      const setBadge = (text, kind) => {
        badge.hidden = !text;
        badge.textContent = text || '';
        badge.className = 'pill train-badge' + (kind ? ' ' + kind : '');
      };
      const updateProgress = () => {
        const total = S.targets.size;
        let done = 0;
        for (const k of S.targets) if (S.asked.has(k)) done++;
        count.textContent = `${done} / ${total}`;
        count.setAttribute('aria-label', `${done} of ${total} cards done`);
        fill.style.width = `${total ? Math.round((done / total) * 100) : 0}%`;
        bar.setAttribute('aria-valuemax', String(total));
        bar.setAttribute('aria-valuenow', String(done));
      };
      const updateTools = () => {
        bShow.disabled = !S.waiting || S.waiting.shown || !!S.busy;
        // While the promotion picker is open nothing else may change the board.
        bSkip.disabled = bFlip.disabled = bEnd.disabled = !!S.busy;
      };
      const addSan = (m) => {
        const n = Number(String(m.fenBefore).split(' ')[5]) || 1;
        if (m.color === 'w') sanRow.append(h('span', 'train-num', `${n}.`));
        else if (!sanRow.childElementCount) sanRow.append(h('span', 'train-num', `${n}…`));
        sanRow.append(h('span', 'train-san' + (m.cardKey ? ' mine' : ''), m.san));
        sanRow.scrollLeft = sanRow.scrollWidth;
        sanRow.scrollTop = sanRow.scrollHeight;
      };
      const showPosition = (animate) => {
        board.setPosition(S.pos.pieces(), { animate });
        board.setCheck(S.pos.inCheck() ? S.pos.kingSquare(S.pos.turn) : null);
      };
      const play = (m, sound) => {
        const made = S.pos.move({ from: m.from, to: m.to, promotion: m.promotion || undefined });
        if (!made) return false;
        board.clearArrows();
        board.clearMarks();
        showPosition(true);
        board.setLastMove(m.from, m.to);
        addSan(m);
        if (sound) tone(sound);
        return true;
      };

      // A card is scheduled once per session, at its first attempt, and only when it
      // was due or new at that moment.
      const record = (key, ok) => {
        if (S.asked.has(key)) return;
        S.asked.add(key);
        updateProgress();
        if (S.practice) return;
        const now = ctx.now();
        const old = state.cards[key];
        if (old && !isDue(old, now)) return;
        state.cards[key] = review(old ?? newCard(now), ok, now);
        const dk = dayKey(now);
        const day = state.days[dk] && typeof state.days[dk] === 'object'
          ? state.days[dk] : (state.days[dk] = { reviews: 0, correct: 0, learned: 0 });
        day.reviews = (Number(day.reviews) || 0) + 1;
        if (ok) day.correct = (Number(day.correct) || 0) + 1;
        if (!old) day.learned = (Number(day.learned) || 0) + 1;
        S.stats.reviewed++;
        if (ok) S.stats.correct++;
        if (!old) S.stats.learned++;
        ctx.save();
      };

      const mustAsk = (item, m) => {
        if (!m.cardKey) return false;
        if (item.retry.has(m.cardKey)) return true;
        if (item.recall && item.recall.has(m.cardKey)) return true;
        if (settings.playAll === true) return true;
        return S.targets.has(m.cardKey) && !S.asked.has(m.cardKey);
      };

      // Last index (+1) of the line that still has something to ask.
      const lineEnd = (item) => {
        let end = 0;
        item.line.moves.forEach((m, i) => {
          if (!m.cardKey) return;
          if (item.retry.has(m.cardKey) || (item.recall && item.recall.has(m.cardKey))
            || (S.targets.has(m.cardKey) && !S.asked.has(m.cardKey))) end = i + 1;
        });
        return end;
      };

      function nextLine() {
        if (!S) return;
        S.waiting = null;
        S.busy = false;
        let item = null;
        while (S.queue.length) {
          const cand = S.queue.shift();
          const end = lineEnd(cand);
          if (end > 0) { cand.end = end; item = cand; break; }
        }
        if (!item) { finish(); return; }
        S.item = item;
        S.i = 0;
        S.color = userColor();
        try { S.pos = new Position(item.line.startFen); } catch { nextLine(); return; }
        chapterName.textContent = item.entry.chapter.name || 'Chapter';
        sanRow.replaceChildren();
        board.clearArrows();
        board.clearMarks();
        board.setLastMove(null, null);
        board.setOrientation(orientation());
        showPosition(true);
        setComment('');
        const recalling = !!(item.recall && item.recall.size);
        setBadge(item.retry.size ? 'Again' : (recalling ? 'Recall' : ''), item.retry.size ? 'warn' : 'accent');
        setStatus('idle', item.retry.size ? 'Once more: the line you missed'
          : (recalling ? 'Once more, without arrows' : 'Watch the moves'), 'clock');
        updateProgress();
        updateTools();
        step();
      }

      function step() {
        if (!S) return;
        const item = S.item;
        if (S.i >= item.end) {
          S.waiting = null;
          updateTools();
          setBadge('');
          const learned = !!(item.learnKeys && item.learnKeys.size);
          setStatus('good', item.missed ? 'Line finished. It comes back later.'
            : (learned ? 'Line learned. It comes back once more.' : 'Line complete'), 'check');
          if (item.missed) {
            S.queue.push({ entry: item.entry, line: item.line, end: item.end, retry: new Set(item.missedKeys) });
          }
          // New moves were shown with an arrow: ask them once more at the end, without help.
          if (learned) {
            S.queue.push({ entry: item.entry, line: item.line, end: item.end, retry: new Set(), recall: new Set(item.learnKeys) });
          }
          wait(nextLine, hasComment() ? READ_DELAY : LINE_DELAY);
          return;
        }
        const m = item.line.moves[S.i];
        if (mustAsk(item, m)) {
          const card = item.entry.index.cards.get(m.cardKey);
          const again = item.retry.has(m.cardKey);
          // A card without an entry is new: it is shown first and played with the arrow.
          const fresh = !S.practice && !state.cards[m.cardKey] && !S.asked.has(m.cardKey);
          const recall = !again && !fresh && !!item.recall && item.recall.has(m.cardKey);
          S.waiting = { m, card, attempts: 0, shown: fresh, missed: false, learn: fresh, recall };
          if (fresh) {
            const a = card.answers.find((x) => x.uci === m.uci) || card.answers[0];
            board.clearArrows();
            board.arrow(a.from, a.to, 'hint');
            setBadge('New', 'accent');
            setStatus('hint', `New move: play ${a.san}`, 'hint');
            setComment(a.comment || 'Play it on the board. It is asked once more at the end, without the arrow.', !a.comment);
          } else {
            setBadge(again ? 'Again' : (recall ? 'Recall' : ''), again ? 'warn' : 'accent');
            setStatus('idle', `Your move as ${S.color === 'w' ? 'White' : 'Black'}`, 'knight');
            if (!hasComment()) {
              if (again) setComment('You missed this move earlier. Play it once more.', true);
              else if (recall) setComment('You just learned this move. Play it from memory.', true);
              else setComment('');
            }
          }
          updateTools();
          return;
        }
        S.waiting = null;
        updateTools();
        wait(() => {
          if (!S) return;
          if (!play(m, 'move')) { nextLine(); return; }
          if (m.cardKey && m.comment) setComment(m.comment);
          S.i++;
          step();
        }, m.cardKey ? AUTO_DELAY : OPP_DELAY);
      }

      function miss(w) {
        if (!w.missed) {
          w.missed = true;
          S.stats.missed++;
          const item = S.item;
          item.missed = true;
          (item.missedKeys || (item.missedKeys = new Set())).add(w.m.cardKey);
          if (w.recall) lapse(w.m.cardKey);
          else record(w.m.cardKey, false);
        }
      }

      // A move learned in this session and missed in its recall pass: one more review, failed.
      function lapse(key) {
        const old = state.cards[key];
        if (S.practice || !old) return;
        const now = ctx.now();
        state.cards[key] = review(old, false, now);
        const dk = dayKey(now);
        const day = state.days[dk] && typeof state.days[dk] === 'object'
          ? state.days[dk] : (state.days[dk] = { reviews: 0, correct: 0, learned: 0 });
        day.reviews = (Number(day.reviews) || 0) + 1;
        S.stats.reviewed++;
        ctx.save();
      }

      function showAnswer() {
        if (!S || !S.waiting || S.busy) return;
        const w = S.waiting;
        if (w.shown) return;
        w.shown = true;
        miss(w);
        const a = w.card.answers.find((x) => x.uci === w.m.uci) || w.card.answers[0];
        board.clearArrows();
        board.arrow(a.from, a.to, 'hint');
        setStatus('hint', `The move is ${a.san}. Play it on the board.`, 'hint');
        if (!hasComment()) setComment(a.comment || '');
        updateTools();
      }

      async function onUserMove(from, to) {
        if (!S || !S.waiting || S.busy) return;
        const w = S.waiting;
        const session = S;
        let promotion;
        if (S.pos.moves({ square: from }).some((x) => x.to === to && x.promotion)) {
          S.busy = true;
          updateTools();
          const choice = await board.askPromotion(S.pos.turn, to);
          if (!alive || S !== session || S.waiting !== w) return;
          S.busy = false;
          updateTools();
          if (!choice) { showPosition(true); return; }
          promotion = choice;
        }
        const uci = from + to + (promotion || '');
        const answer = w.card.answers.find((a) => a.uci === uci);

        if (!answer) {
          w.attempts++;
          if (!w.learn) miss(w);
          tone('bad');
          board.flash(to, 'bad');
          board.flash(from, 'bad');
          if (promotion) showPosition(true);   // otherwise the board slides the piece back itself
          if (w.attempts >= 2 && !w.shown) {
            showAnswer();
          } else if (w.shown) {
            const a = w.card.answers.find((x) => x.uci === w.m.uci) || w.card.answers[0];
            setStatus('hint', `Not quite. Follow the arrow: ${a.san}.`, 'hint');
          } else {
            setStatus('bad', 'Not your repertoire move — try again', 'cross');
          }
          return;
        }

        // Correct.
        const item = S.item;
        const first = !w.missed;
        if (first) record(w.m.cardKey, true);
        if (w.learn) (item.learnKeys || (item.learnKeys = new Set())).add(w.m.cardKey);
        item.retry.delete(w.m.cardKey);
        if (item.recall) item.recall.delete(w.m.cardKey);
        S.waiting = null;

        let m = w.m;
        if (answer.uci !== m.uci) {
          // Another repertoire move in this position: carry on along a line that has it.
          const other = findLine(item, m, answer.uci);
          if (other) {
            if (S.i + 1 < item.end) S.queue.push({ entry: item.entry, line: item.line, end: item.end, retry: new Set(item.retry) });
            item.line = other.line;
            S.i = other.i;
            item.end = Math.max(lineEnd(item), other.i + 1);
            m = other.line.moves[other.i];
          } else {
            m = { ...m, ...answer, fenBefore: m.fenBefore, color: m.color, cardKey: m.cardKey };
            item.end = S.i + 1;
          }
        }
        if (!play(m, first ? 'good' : 'move')) { nextLine(); return; }
        board.flash(m.to, 'good');
        setBadge('');
        setStatus('good', w.learn ? `Learned: ${answer.san}` : (first ? `Correct: ${answer.san}` : `${answer.san} it is`), 'check');
        setComment(answer.comment || m.comment || '');
        updateTools();
        S.i++;
        wait(step, NEXT_DELAY);
      }

      function findLine(item, m, uci) {
        for (const line of item.entry.index.lines) {
          const i = line.moves.findIndex((x) => x.keyBefore === m.keyBefore && x.uci === uci && x.cardKey === m.cardKey);
          if (i >= 0) {
            // Only usable when the moves before it are the ones already on the board.
            const here = S.pos.key();
            let ok;
            try {
              const p = new Position(line.startFen);
              for (let k = 0; k < i; k++) p.move({ from: line.moves[k].from, to: line.moves[k].to, promotion: line.moves[k].promotion || undefined });
              ok = p.key() === here;
            } catch { ok = false; }
            if (ok) return { line, i };
          }
        }
        return null;
      }

      function finish() {
        const stats = S.stats;
        const practice = S.practice;
        const asked = S.asked.size;
        tone('done');
        const now = ctx.now();
        const again = planSession(state, now, { chapterId, practice: false });
        let title = practice ? 'Practice finished' : 'Session complete';
        if (!practice && !stats.reviewed) title = 'Session ended';
        const box = screen('art/done.svg', title, []);
        if (practice) {
          box.append(h('p', '', `${plural(asked, 'move')} repeated. The schedule was not changed.`));
        } else {
          const grid = h('div', 'stats train-stats');
          const stat = (n, label, cls) => {
            const s = h('div', 'stat' + (cls ? ' ' + cls : ''));
            s.append(h('b', '', String(n)), h('span', '', label));
            return s;
          };
          grid.append(
            stat(stats.reviewed, 'Reviewed'),
            stat(stats.correct, 'Right first try', 'accent'),
            stat(stats.learned, 'New learned'),
          );
          box.append(grid);
        }
        let nextDue = again.nextDue;
        if (again.due > 0) box.append(h('p', '', `${plural(again.due, 'card')} still due now.`));
        else if (nextDue !== null) box.append(h('p', '', `Next review: ${whenText(nextDue, now)}.`));
        const more = again.queue.length ? button('btn primary', 'Train more', 'play') : null;
        if (more) more.addEventListener('click', () => start(false));
        actions(box, more, link(more ? 'btn' : 'btn primary', 'Home', '#/home'));
      }

      // ---- controls ----
      bShow.addEventListener('click', showAnswer);
      bSkip.addEventListener('click', () => {
        if (!S || S.busy) return;
        clearTimers();
        S.busy = false;
        nextLine();
      });
      bFlip.addEventListener('click', () => {
        if (!S || S.busy) return;
        S.flipped = !S.flipped;
        board.setOrientation(orientation());
      });
      bEnd.addEventListener('click', () => {
        if (!S || S.busy) return;
        clearTimers();
        finish();
      });
      sw.addEventListener('click', () => {
        settings.playAll = !(settings.playAll === true);
        sw.setAttribute('aria-checked', settings.playAll ? 'true' : 'false');
        ctx.save();
      });

      nextLine();
    }

    // Space: show the answer while a move is expected, otherwise skip the short pause.
    const onKey = (e) => {
      if (e.key !== ' ' && e.code !== 'Space') return;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target;
      if (t && t.closest && t.closest('button, a, input, select, textarea, dialog, [role="switch"], .cb')) return;
      if (!S) return;
      e.preventDefault();
      if (S.waiting && !S.busy) {
        const b = wrap.querySelector('.train-tool');
        if (b && !b.disabled) b.click();
      } else if (pending) {
        const p = pending;
        clearTimeout(p.id);
        p.run();
      }
    };
    document.addEventListener('keydown', onKey);

    start(false);

    return () => {
      alive = false;
      clearTimers();
      document.removeEventListener('keydown', onKey);
      root.removeEventListener('pointerdown', onGesture, true);
      root.removeEventListener('keydown', onGesture, true);
      dropBoard();
      S = null;
      if (audio) { try { audio.close(); } catch { /* ignore */ } audio = null; }
    };
  },
};
