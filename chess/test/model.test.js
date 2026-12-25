import test from 'node:test';
import assert from 'node:assert/strict';
import { Position, START_FEN } from '../rules.js';
import { cardKey, loadChapter, buildIndex, summarize } from '../model.js';

const WHITE_PGN = '1. e4 e5 (1... c5 2. Nf3 d6 3. d4) 2. Nf3 Nc6 3. Bc4 {Italian} Bc5 (3... Nf6 4. d3 $1) 4. c3 *';
const BLACK_PGN = '1. e4 (1. d4 d5 2. c4 e6) 1... c5 2. Nf3 (2. Nc3 Nc6) 2... d6 *';

const chapter = (id, color, pgn, extra = {}) => ({
  id, name: `Chapter ${id}`, color, pgn, enabled: true, created: 0, source: 'manual', ...extra,
});
const keyAfter = (...sans) => {
  const pos = new Position();
  for (const s of sans) assert.ok(pos.move(s), `setup move ${s}`);
  return pos.key();
};
const lineSans = (line) => line.moves.map((m) => m.san);

test('cardKey', () => {
  assert.equal(cardKey('w', 'abc w KQkq -'), 'w|abc w KQkq -');
});

test('loadChapter parses and is memoised on id + pgn', () => {
  const ch = chapter('load-1', 'w', WHITE_PGN);
  const a = loadChapter(ch);
  assert.equal(a.chapter, ch);
  assert.equal(a.games.length, 1);
  assert.deepEqual(a.errors, []);
  assert.equal(loadChapter(ch).games, a.games, 'same games for the same text');
  assert.equal(loadChapter({ ...ch }).games, a.games);
  ch.pgn = '1. d4 d5 *';
  const b = loadChapter(ch);
  assert.notEqual(b.games, a.games);
  assert.equal(b.games[0].root.children[0].san, 'd4');
  const bad = loadChapter(chapter('load-2', 'w', '1. e4 e5 2. Ke3 *'));
  assert.equal(bad.errors.length, 1);
  assert.match(bad.errors[0], /Game 1, move 2 "Ke3"/);
  assert.deepEqual(loadChapter(chapter('load-3', 'w', '')).games, []);
  assert.doesNotThrow(() => loadChapter({ id: 'load-4' }));
});

test('white repertoire: cards, answers, paths, lines', () => {
  const ch = chapter('white-1', 'w', WHITE_PGN);
  const index = buildIndex(ch);
  assert.equal(index.chapterId, 'white-1');
  assert.equal(index.color, 'w');
  assert.deepEqual(index.errors, []);
  assert.equal(buildIndex(ch), index, 'memoised');
  assert.equal(index.cards.size, 7);

  const start = index.cards.get(cardKey('w', new Position().key()));
  assert.ok(start);
  assert.equal(start.cardKey, cardKey('w', new Position().key()));
  assert.equal(start.chapterId, 'white-1');
  assert.equal(start.color, 'w');
  assert.equal(start.fenBefore, START_FEN);
  assert.equal(start.keyBefore, new Position().key());
  assert.equal(start.startFen, START_FEN);
  assert.deepEqual(start.path, []);
  assert.deepEqual(start.answers, [
    { san: 'e4', uci: 'e2e4', from: 'e2', to: 'e4', promotion: null, comment: '', nags: [], main: true },
  ]);

  const italian = index.cards.get(cardKey('w', keyAfter('e4', 'e5', 'Nf3', 'Nc6')));
  assert.deepEqual(italian.answers.map((a) => [a.san, a.comment, a.main]), [['Bc4', 'Italian', true]]);
  assert.deepEqual(italian.path.map((m) => m.san), ['e4', 'e5', 'Nf3', 'Nc6']);
  assert.deepEqual(italian.path.map((m) => m.color), ['w', 'b', 'w', 'b']);
  assert.equal(italian.path[0].uci, 'e2e4');
  assert.equal(italian.path[0].from, 'e2');
  assert.equal(italian.path[0].to, 'e4');
  assert.equal(italian.path[0].promotion, null);
  assert.equal(italian.path.at(-1).fenAfter, italian.fenBefore);
  assert.equal(new Position(italian.fenBefore).key(), italian.keyBefore);

  const two = index.cards.get(cardKey('w', keyAfter('e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6')));
  assert.deepEqual(two.answers.map((a) => [a.san, a.nags]), [['d3', [1]]]);

  // every position with Black to move is not a card
  for (const card of index.cards.values()) assert.equal(card.fenBefore.split(' ')[1], 'w');

  assert.deepEqual(index.lines.map(lineSans), [
    ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3'],       // main line first, ends on a user move
    ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6', 'd3'],
    ['e4', 'c5', 'Nf3', 'd6', 'd4'],
  ]);
  for (const line of index.lines) {
    assert.equal(line.chapterId, 'white-1');
    assert.equal(line.startFen, START_FEN);
    let fen = line.startFen;
    for (const m of line.moves) {
      assert.equal(m.fenBefore, fen);
      assert.equal(m.keyBefore, new Position(fen).key());
      if (m.color === 'w') {
        assert.equal(m.cardKey, cardKey('w', m.keyBefore));
        const card = index.cards.get(m.cardKey);
        assert.ok(card.answers.some((a) => a.uci === m.uci));
      } else {
        assert.equal(m.cardKey, null);
      }
      const pos = new Position(fen);
      assert.equal(pos.move(m.san).uci, m.uci);
      assert.equal(pos.fen(), m.fenAfter);
      fen = m.fenAfter;
    }
  }
  assert.equal(index.lines[0].moves[4].comment, 'Italian');
  assert.deepEqual(Object.keys(index.lines[0].moves[0]).sort(), [
    'cardKey', 'color', 'comment', 'fenAfter', 'fenBefore', 'from', 'keyBefore', 'nags',
    'promotion', 'san', 'to', 'uci',
  ]);
});

test('black repertoire: the start is not a card, White branches make lines', () => {
  const index = buildIndex(chapter('black-1', 'b', BLACK_PGN));
  assert.equal(index.color, 'b');
  assert.equal(index.cards.size, 5);
  assert.equal(index.cards.has(cardKey('b', new Position().key())), false);
  assert.equal(index.cards.has(cardKey('w', new Position().key())), false);
  const afterE4 = index.cards.get(cardKey('b', keyAfter('e4')));
  assert.deepEqual(afterE4.answers.map((a) => a.san), ['c5']);
  assert.deepEqual(afterE4.path.map((m) => m.san), ['e4']);
  assert.deepEqual(index.cards.get(cardKey('b', keyAfter('d4', 'd5', 'c4'))).answers.map((a) => a.san), ['e6']);
  assert.deepEqual(index.lines.map(lineSans), [
    ['e4', 'c5', 'Nf3', 'd6'],
    ['e4', 'c5', 'Nc3', 'Nc6'],
    ['d4', 'd5', 'c4', 'e6'],
  ]);
  for (const line of index.lines) {
    assert.deepEqual(line.moves.map((m) => m.cardKey !== null), [false, true, false, true]);
  }
});

test('the same pgn indexed for the other colour gives other cards', () => {
  const asWhite = buildIndex(chapter('both-1', 'w', BLACK_PGN));
  const asBlack = buildIndex(chapter('both-1', 'b', BLACK_PGN));
  assert.equal(asWhite.color, 'w');
  assert.equal(asBlack.color, 'b');
  assert.equal(asBlack.cards.size, 5);
  // White: start (e4, d4), after 1. e4 c5 (Nf3, Nc3), after 1. d4 d5 (c4)
  assert.equal(asWhite.cards.size, 3);
  const start = asWhite.cards.get(cardKey('w', new Position().key()));
  assert.deepEqual(start.answers.map((a) => [a.san, a.main]), [['e4', true], ['d4', false]]);
});

test('a line ending on an opponent move leaves no card for the final position', () => {
  const index = buildIndex(chapter('ends-opp', 'w', '1. e4 e5 2. Nf3 Nc6 *'));
  assert.equal(index.cards.size, 2);
  assert.equal(index.cards.has(cardKey('w', keyAfter('e4', 'e5', 'Nf3', 'Nc6'))), false);
  assert.equal(index.lines.length, 1);
  const last = index.lines[0].moves.at(-1);
  assert.equal(last.san, 'Nc6');
  assert.equal(last.cardKey, null);
  // and as Black the same line ends on a user move
  const black = buildIndex(chapter('ends-user', 'b', '1. e4 e5 2. Nf3 Nc6 *'));
  assert.equal(black.cards.size, 2);
  assert.equal(black.lines[0].moves.at(-1).cardKey, cardKey('b', keyAfter('e4', 'e5', 'Nf3')));
});

test('transpositions merge into one card, main answers first', () => {
  const pgn = '1. d4 Nf6 (1... d5 2. c4 Nf6 3. Nc3 {via d5}) 2. c4 d5 3. Nf3 (3. cxd5 $5) *';
  const index = buildIndex(chapter('transpo', 'w', pgn));
  const key = keyAfter('d4', 'Nf6', 'c4', 'd5');
  assert.equal(key, keyAfter('d4', 'd5', 'c4', 'Nf6'));
  assert.equal(index.cards.size, 4);
  const card = index.cards.get(cardKey('w', key));
  assert.deepEqual(card.answers.map((a) => [a.san, a.main]), [['Nf3', true], ['Nc3', true], ['cxd5', false]]);
  assert.equal(card.answers[1].comment, 'via d5');
  assert.deepEqual(card.answers[2].nags, [5]);
  assert.deepEqual(card.path.map((m) => m.san), ['d4', 'Nf6', 'c4', 'd5']);
  assert.equal(index.lines.length, 3);
  const keys = index.lines.map((l) => l.moves.at(-1).cardKey);
  assert.deepEqual(keys, [card.cardKey, card.cardKey, card.cardKey]);
});

test('multi-game chapter: main lines first, shortest path, FEN start', () => {
  const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3';
  const pgn = `[Event "A"]

1. e4 e5 (1... c5 2. Nf3) 2. Nf3 Nc6 3. Bc4 *

[Event "B"]

1. d4 d5 (1... Nf6 2. c4) 2. c4 *

[Event "C"]
[SetUp "1"]
[FEN "${fen}"]

3. Bb5 a6 4. Ba4 *
`;
  const ch = chapter('multi', 'w', pgn);
  assert.equal(loadChapter(ch).games.length, 3);
  const index = buildIndex(ch);
  assert.deepEqual(index.lines.map(lineSans), [
    ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'],
    ['d4', 'd5', 'c4'],
    ['Bb5', 'a6', 'Ba4'],
    ['e4', 'c5', 'Nf3'],
    ['d4', 'Nf6', 'c4'],
  ]);
  assert.equal(index.lines[2].startFen, fen);
  assert.equal(index.lines[2].moves[0].fenBefore, fen);
  const key = keyAfter('e4', 'e5', 'Nf3', 'Nc6');
  assert.equal(key, new Position(fen).key());
  const card = index.cards.get(cardKey('w', key));
  assert.deepEqual(card.answers.map((a) => a.san), ['Bc4', 'Bb5']);
  assert.deepEqual(card.path, [], 'the game that starts in this position gives the shortest path');
  assert.equal(card.startFen, fen);
  assert.equal(card.fenBefore, fen);
  // start: e4 and d4 from two games; total: start, e4 e5, e4 c5, the merged one, d4 d5, d4 Nf6, after a6
  const start = index.cards.get(cardKey('w', new Position().key()));
  assert.deepEqual(start.answers.map((a) => a.san), ['e4', 'd4']);
  assert.equal(index.cards.size, 7);
});

test('errors of a chapter are passed on and an empty chapter gives an empty index', () => {
  const bad = buildIndex(chapter('bad', 'w', '1. e4 e5 2. Nf3 (2. Qh8 Nc6) 2... Nc6 *'));
  assert.equal(bad.errors.length, 1);
  assert.match(bad.errors[0], /Game 1, move 2 "Qh8": not legal here/);
  assert.equal(bad.cards.size, 2);
  assert.equal(bad.lines.length, 1);
  const empty = buildIndex(chapter('empty', 'b', ''));
  assert.equal(empty.cards.size, 0);
  assert.deepEqual(empty.lines, []);
  assert.deepEqual(empty.errors, []);
});

test('summarize counts fresh, learned and due cards, shared cards once', () => {
  const now = Date.UTC(2025, 0, 15, 12);
  const DAY = 86400000;
  const kStart = cardKey('w', new Position().key());
  const kE5 = cardKey('w', keyAfter('e4', 'e5'));
  const kC5 = cardKey('w', keyAfter('e4', 'c5'));
  const kBlack = cardKey('b', keyAfter('e4'));
  const kOff = cardKey('w', keyAfter('c4', 'e5'));
  const state = {
    v: 1,
    chapters: [
      chapter('s-white', 'w', WHITE_PGN),
      chapter('s-black', 'b', BLACK_PGN),
      chapter('s-copy', 'w', '1. e4 e5 2. Nf3 Nc6 3. Bb5 *'),          // shares three positions with s-white
      chapter('s-off', 'w', '1. c4 e5 2. Nc3 *', { enabled: false }),
      chapter('s-bad', 'w', '1. e4 e5 2. Ke3 *', { enabled: false }),
    ],
    cards: {
      [kStart]: { due: now + 5 * DAY, interval: 6, ease: 2.5, reps: 3, lapses: 0, last: now - DAY },   // learned
      [kE5]: { due: now - DAY, interval: 1, ease: 2.5, reps: 1, lapses: 0, last: now - 2 * DAY },       // learned + due
      [kC5]: { due: now - 1000, interval: 0, ease: 2.3, reps: 0, lapses: 1, last: now - 60000 },        // missed, due
      [kBlack]: { due: now, interval: 1, ease: 2.5, reps: 2, lapses: 0, last: now - DAY },              // learned + due
      [kOff]: { due: now - DAY, interval: 1, ease: 2.5, reps: 1, lapses: 0, last: now - 2 * DAY },      // disabled chapter
      'w|some old position w - -': { due: now - DAY, interval: 1, ease: 2.5, reps: 1, lapses: 0, last: 0 },
    },
    days: {}, vision: { best: {}, plays: {} }, settings: {},
  };
  const s = summarize(state, now);
  assert.equal(s.chapters.length, 5);
  const [w, b, copy, off, bad] = s.chapters;

  assert.deepEqual(
    { id: w.id, name: w.name, color: w.color, total: w.total, learned: w.learned, due: w.due, fresh: w.fresh, errors: w.errors },
    { id: 's-white', name: 'Chapter s-white', color: 'w', total: 7, learned: 2, due: 2, fresh: 4, errors: [] },
  );
  assert.deepEqual([b.color, b.total, b.learned, b.due, b.fresh], ['b', 5, 1, 1, 4]);
  // s-copy: start, after e4 e5, after ... Nc6 (answer Bb5): two of them have state
  assert.deepEqual([copy.total, copy.learned, copy.due, copy.fresh], [3, 2, 1, 1]);
  // s-off: the start position (shared, learned) and the position after 1. c4 e5 (learned + due)
  assert.deepEqual([off.total, off.learned, off.due, off.fresh], [2, 2, 1, 0]);
  assert.equal(off.enabled, false);
  assert.equal(bad.errors.length, 1);
  assert.match(bad.errors[0], /Game 1, move 2 "Ke3"/);
  assert.equal(bad.total, 1, 'only the start position: the line stops before the illegal move');

  // totals: enabled chapters only, the three shared positions counted once
  assert.equal(s.total, 7 + 5);
  assert.equal(s.learned, 3);
  assert.equal(s.due, 3);
  assert.equal(s.fresh, 8);

  // later the well-known card becomes due as well
  assert.equal(summarize(state, now + 6 * DAY).due, 4);
  // nothing reviewed yet
  const blank = summarize({ ...state, cards: {} }, now);
  assert.deepEqual([blank.total, blank.fresh, blank.learned, blank.due], [12, 12, 0, 0]);
  // no chapters at all
  assert.deepEqual(summarize({ chapters: [], cards: {} }, now), { due: 0, fresh: 0, learned: 0, total: 0, chapters: [] });
  assert.doesNotThrow(() => summarize({}, now));
});

// ---- review round ----
import { toPgn, addMove } from '../pgn.js';

test('transposition between two games merges into one card with both answers', () => {
  const ch = chapter('rv-transpose', 'w', '1. Nf3 Nf6 2. Nc3 Nc6 3. e4 *\n\n1. Nc3 Nc6 2. Nf3 Nf6 3. d4 *');
  const index = buildIndex(ch);
  assert.equal(index.cards.size, 4);
  const card = index.cards.get(cardKey('w', keyAfter('Nf3', 'Nf6', 'Nc3', 'Nc6')));
  assert.deepEqual(card.answers.map((a) => a.san).sort(), ['d4', 'e4']);
  assert.equal(card.path.length, 4);
  const root = index.cards.get(cardKey('w', new Position(START_FEN).key()));
  assert.deepEqual(root.answers.map((a) => a.san).sort(), ['Nc3', 'Nf3']);
  assert.deepEqual(root.path, []);
  assert.equal(index.lines.length, 2);
});

test('a Black chapter: no card at the start, lines may end on either side', () => {
  const a = buildIndex(chapter('rv-black-a', 'b', '1. e4 c5 2. Nf3 d6 *'));
  assert.deepEqual([...a.cards.values()].map((c) => c.answers[0].san), ['c5', 'd6']);
  const b = buildIndex(chapter('rv-black-b', 'b', '1. e4 c5 2. Nf3 *'));
  assert.deepEqual([...b.cards.values()].map((c) => c.answers[0].san), ['c5']);
  assert.deepEqual(b.lines[0].moves.map((m) => m.cardKey !== null), [false, true, false]);
  for (const c of a.cards.values()) assert.equal(new Position(c.fenBefore).turn, 'b');
});

test('a chapter that starts from a FEN with the user to move has a card at the start', () => {
  const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 3 23';
  const index = buildIndex(chapter('rv-fen', 'b', `[SetUp "1"]\n[FEN "${fen}"]\n\n23... Nf6 24. Nc3 Bb4 *`));
  const first = [...index.cards.values()][0];
  assert.equal(first.startFen, fen);
  assert.equal(first.fenBefore, fen);
  assert.deepEqual(first.path, []);
  assert.equal(index.cards.size, 2);
  assert.equal(index.lines[0].startFen, fen);
});

test('editing the tree in place and writing chapter.pgn back never serves a stale index', () => {
  const ch = chapter('rv-edit', 'w', '1. e4 e5 *');
  assert.equal(buildIndex(ch).cards.size, 1);
  assert.equal(summarize({ chapters: [ch], cards: {} }, 0).total, 1);
  const { games } = loadChapter(ch);
  const e5 = games[0].root.children[0].children[0];
  addMove(addMove(addMove(e5, 'Nf3'), 'Nc6'), 'Bb5');
  ch.pgn = toPgn(games);
  const index = buildIndex(ch);
  assert.equal(index.cards.size, 3);
  assert.deepEqual(lineSans(index.lines[0]), ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5']);
  assert.equal(summarize({ chapters: [ch], cards: {} }, 0).total, 3);
  // and back again (undo)
  ch.pgn = '1. e4 e5 *';
  assert.equal(buildIndex(ch).cards.size, 1);
  assert.equal(summarize({ chapters: [ch], cards: {} }, 0).total, 1);
});

test('summarize: shared positions count once, disabled chapters and orphan cards do not count', () => {
  const k0 = cardKey('w', new Position(START_FEN).key());
  const k1 = cardKey('w', keyAfter('e4', 'e5'));
  const state = {
    chapters: [
      chapter('rv-s1', 'w', '1. e4 e5 2. Nf3 *'),
      chapter('rv-s2', 'w', '1. e4 e5 2. Nf3 Nc6 3. Bb5 *'),
      chapter('rv-s3', 'w', '1. d4 d5 2. c4 *', { enabled: false }),
    ],
    cards: {
      [k0]: { due: 50, interval: 1, ease: 2.5, reps: 1, lapses: 0, last: 1 },
      [k1]: { due: 500, interval: 3, ease: 2.5, reps: 2, lapses: 0, last: 1 },
      'w|gone': { due: 1, interval: 1, ease: 2.5, reps: 5, lapses: 0, last: 1 },
      'b|gone too': { due: 1, interval: 0, ease: 2.5, reps: 1, lapses: 1, last: 1 },
    },
  };
  const s = summarize(state, 100);
  assert.deepEqual({ due: s.due, fresh: s.fresh, learned: s.learned, total: s.total }, { due: 1, fresh: 1, learned: 2, total: 3 });
  assert.deepEqual(s.chapters.map((c) => [c.id, c.enabled, c.total, c.due, c.fresh, c.learned]), [
    ['rv-s1', true, 2, 1, 0, 2],
    ['rv-s2', true, 3, 1, 1, 2],
    ['rv-s3', false, 2, 1, 1, 1],
  ]);
  assert.equal(Object.keys(state.cards).length, 4, 'summarize must not touch the cards');
});

test('summarize: 300 games in one chapter stay fast, the second call is served from the memo', () => {
  const openings = ['e4 e5', 'e4 c5', 'd4 d5', 'd4 Nf6', 'c4 e5', 'Nf3 d5'];
  const games = [];
  for (let i = 0; i < 300; i++) {
    const [a, b] = openings[i % openings.length].split(' ');
    games.push(`[Event "g${i}"]\n\n1. ${a} ${b} 2. ${i % 2 ? 'Nc3' : 'g3'} ${i % 3 ? 'Nc6' : 'g6'} 3. ${i % 5 ? 'Bg2' : 'b3'} *`);
  }
  const state = { chapters: [chapter('rv-300', 'w', games.join('\n\n'))], cards: {} };
  let t = Date.now();
  const first = summarize(state, 0);
  const cold = Date.now() - t;
  t = Date.now();
  for (let i = 0; i < 50; i++) summarize(state, 0);
  const warm = (Date.now() - t) / 50;
  assert.ok(first.total > 5 && first.total === first.fresh);
  assert.ok(cold < 2000, `cold ${cold} ms`);
  assert.ok(warm < 20, `warm ${warm} ms`);
});
