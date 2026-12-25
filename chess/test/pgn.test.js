import test from 'node:test';
import assert from 'node:assert/strict';
import { Position, START_FEN } from '../rules.js';
import {
  parsePgn, toPgn, newGame, addMove, removeNode, promoteNode, pathTo, positionAt,
  walk, mainLine, nagSymbol,
} from '../pgn.js';

const STUDY = `\uFEFF[Event "My Study: Chapter 1 - Italian"]\r
[Site "https://lichess.org/study/abcd1234/efgh5678"]\r
[Result "*"]\r
[Variant "Standard"]\r
[ECO "C50"]\r
[Opening "Italian \\"Quiet\\" Game"]\r
[Annotator "https://lichess.org/@/someone"]\r
[UTCDate "2024.01.01"]\r
\r
{ Start here. } 1. e4 { [%cal Ge2e4,Ge7e5] The king pawn. } 1... e5 2. Nf3 Nc6 3. Bc4 { [%csl Gf7][%cal Rc4f7] Eyeing
f7. } (3. Bb5 a6 (3... Nf6 4. O-O (4. d3 Bc5 $5) 4... Nxe4 $1) 4. Ba4 Nf6) 3... Bc5 (3... Nf6 $6 4. Ng5 d5 5. exd5 Na5 $2 $14) 4. c3 Nf6! 5. d4?! exd4 6. cxd4 Bb4+ *\r
\r
[Event "My Study: Chapter 2 - Sicilian"]
[Site "https://lichess.org/study/abcd1234/ijkl9012"]
[Result "*"]

1. e4 c5 2. Nf3 d6 (2... Nc6 3. d4 cxd4 4. Nxd4 g6 { [%eval 0.3] [%clk 0:05:00] }) 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 *

[Event "My Study: Chapter 3 - Empty"]
[Result "*"]

*

[Event "My Study: Chapter 4 - Endgame"]
[SetUp "1"]
[FEN "8/8/8/4k3/8/4K3/4P3/8 w - - 0 1"]
[Result "1/2-1/2"]

1. Kd3 { opposition } Kd5 2. e4+ Ke5 1/2-1/2
`;

const sans = (nodes) => nodes.map((n) => n.san);

// Plain copy of a tree without ids and parent links.
function plain(node) {
  return {
    san: node.san, uci: node.uci, from: node.from, to: node.to, promotion: node.promotion,
    color: node.color, ply: node.ply, fen: node.fen, key: node.key,
    comment: node.comment, nags: node.nags, children: node.children.map(plain),
  };
}
const plainGames = (games) => games.map((g) => ({ headers: { ...g.headers }, root: plain(g.root) }));

test('Lichess study export: chapters, headers, comments, NAGs, nested variations', () => {
  const games = parsePgn(STUDY);
  assert.equal(games.length, 3, 'the chapter without moves is dropped');
  for (const g of games) assert.deepEqual(g.errors, []);
  const [g1, g2, g4] = games;

  assert.equal(g1.headers.Event, 'My Study: Chapter 1 - Italian');
  assert.equal(g1.headers.Opening, 'Italian "Quiet" Game');
  assert.equal(g1.root.fen, START_FEN);
  assert.equal(g1.root.key, new Position().key());
  assert.equal(g1.root.comment, 'Start here.');
  assert.equal(g1.root.ply, 0);
  assert.equal(g1.root.parent, null);

  const main = mainLine(g1.root);
  assert.deepEqual(sans(main), ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd4', 'exd4', 'cxd4', 'Bb4+']);
  assert.equal(main[0].comment, 'The king pawn.');
  assert.equal(main[4].comment, 'Eyeing f7.');
  assert.deepEqual(main[7].nags, [1]);
  assert.deepEqual(main[8].nags, [6]);
  assert.equal(main[0].color, 'w');
  assert.equal(main[1].color, 'b');
  assert.equal(main[4].ply, 5);
  assert.equal(main[0].uci, 'e2e4');
  assert.equal(main[0].from, 'e2');
  assert.equal(main[0].to, 'e4');
  const afterE4 = new Position();
  afterE4.move('e4');
  assert.equal(main[0].fen, afterE4.fen());
  assert.equal(main[0].key, afterE4.key());
  assert.equal(main[0].key, 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq -');

  // 3. Bb5 is a variation of 3. Bc4
  const nc6 = main[3];
  assert.deepEqual(sans(nc6.children), ['Bc4', 'Bb5']);
  const bb5 = nc6.children[1];
  assert.deepEqual(sans(bb5.children), ['a6', 'Nf6']);
  assert.deepEqual(sans(mainLine(bb5)), ['a6', 'Ba4', 'Nf6']);
  const nf6 = bb5.children[1];
  assert.deepEqual(sans(nf6.children), ['O-O', 'd3']);            // three deep
  assert.deepEqual(sans(nf6.children[0].children), ['Nxe4']);
  assert.deepEqual(nf6.children[0].children[0].nags, [1]);
  assert.deepEqual(nf6.children[1].children[0].nags, [5]);
  // 3... Nf6 as a variation of 3... Bc5
  const bc4 = main[4];
  assert.deepEqual(sans(bc4.children), ['Bc5', 'Nf6']);
  assert.deepEqual(bc4.children[1].nags, [6]);
  const na5 = mainLine(bc4.children[1]).at(-1);
  assert.equal(na5.san, 'Na5');
  assert.deepEqual(na5.nags, [2, 14]);

  assert.deepEqual(sans(mainLine(g2.root)), ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6']);
  const nc6b = mainLine(g2.root)[2].children[1];
  assert.equal(nc6b.san, 'Nc6');
  assert.equal(mainLine(nc6b).at(-1).san, 'g6');
  assert.equal(mainLine(nc6b).at(-1).comment, '', 'command-only comments leave no text');

  assert.equal(g4.headers.Event, 'My Study: Chapter 4 - Endgame');
  assert.equal(g4.root.fen, '8/8/8/4k3/8/4K3/4P3/8 w - - 0 1');
  assert.equal(g4.headers.FEN, g4.root.fen);
  assert.deepEqual(sans(mainLine(g4.root)), ['Kd3', 'Kd5', 'e4+', 'Ke5']);
  assert.equal(mainLine(g4.root)[0].comment, 'opposition');
});

test('game from a FEN start with Black to move', () => {
  const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 3 3';
  const [g] = parsePgn(`[FEN "${fen}"]\n[SetUp "1"]\n\n3... Nf6 4. Nc3 (4. d4 exd4) 4... Bb4 *`);
  assert.deepEqual(g.errors, []);
  assert.equal(g.root.fen, fen);
  assert.deepEqual(sans(mainLine(g.root)), ['Nf6', 'Nc3', 'Bb4']);
  assert.equal(mainLine(g.root)[0].color, 'b');
  const out = toPgn(g);
  assert.match(out, /\[FEN "r1bqkbnr\/pppp1ppp\/2n5\/4p3\/4P3\/5N2\/PPPP1PPP\/RNBQKB1R b KQkq - 3 3"\]/);
  assert.match(out, /\[SetUp "1"\]/);
  assert.match(out, /3\.\.\. Nf6 4\. Nc3 \(4\. d4 exd4\) 4\.\.\. Bb4 \*/);
  assert.deepEqual(plainGames(parsePgn(out)), plainGames([g]));
});

test('an invalid FEN header is reported and does not throw', () => {
  const games = parsePgn('[FEN "not a fen"]\n\n1. e4 e5 *');
  assert.equal(games.length, 1);
  assert.equal(games[0].root.fen, START_FEN);
  assert.equal(games[0].errors.length, 1);
  assert.match(games[0].errors[0], /Game 1/);
  assert.deepEqual(sans(mainLine(games[0].root)), ['e4', 'e5']);
});

test('castling written with zeros, glued move numbers, movetext only', () => {
  const [g] = parsePgn('1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.0-0 Nf6 5.d3 d6 6.Bg5 Be6 7.Nc3 Qd7 8.a3 0-0-0 1-0');
  assert.deepEqual(g.errors, []);
  const line = sans(mainLine(g.root));
  assert.equal(line[6], 'O-O');
  assert.equal(line[15], 'O-O-O');
  assert.equal(g.headers.Result, '1-0');
  assert.match(toPgn(g), /4\. O-O Nf6/);
  assert.match(toPgn(g), /O-O-O 1-0\n$/);
});

test('comment styles, glyphs, escape lines, odd move numbers', () => {
  const text = [
    '% this line is an escape line and is ignored',
    '1. e4 !! ; rest of line comment',
    '1… e5 ?? 2. Nf3!? Nc6?! 3. Bb5 $10 $10 {multi',
    'line   comment} {second} 3. ... a6 4. Bxc6 e.p. dxc6 *',
  ].join('\n');
  const [g] = parsePgn(text);
  assert.deepEqual(g.errors, []);
  const m = mainLine(g.root);
  assert.deepEqual(sans(m), ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6']);
  assert.deepEqual(m[0].nags, [3]);
  assert.equal(m[0].comment, 'rest of line comment');
  assert.deepEqual(m[1].nags, [4]);
  assert.deepEqual(m[2].nags, [5]);
  assert.deepEqual(m[3].nags, [6]);
  assert.deepEqual(m[4].nags, [10]);
  assert.equal(m[4].comment, 'multi line comment second');
});

test('a comment at the start of a variation goes to its first move', () => {
  const [g] = parsePgn('1. e4 e5 ({Sicilian} 1... c5 {sharp}) 2. Nf3 *');
  const c5 = g.root.children[0].children[1];
  assert.equal(c5.san, 'c5');
  assert.equal(c5.comment, 'Sicilian sharp');
});

test('an illegal move ends only its own variation', () => {
  const text = `[Event "One"]

1. d4 d5 *

[Event "Two"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 (3. Bc4 Bc5 4. Qxf7 Nf6 (4... d6) 5. d3) 3... a6 (3... Nf6 4. O-O) 4. Ba4 *

[Event "Three"]

1. c4 e5 2. Nc3 Ke3 3. g3 *

[Event "Four"]

1. Nf3 d5 *
`;
  const games = parsePgn(text);
  assert.equal(games.length, 4);
  assert.deepEqual(games[0].errors, []);
  const g = games[1];
  assert.equal(g.errors.length, 1);
  assert.equal(g.errors[0], 'Game 2, move 4 "Qxf7": not legal here');
  assert.deepEqual(sans(mainLine(g.root)), ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4']);
  const nc6 = mainLine(g.root)[3];
  assert.deepEqual(sans(nc6.children), ['Bb5', 'Bc4']);
  assert.deepEqual(sans(mainLine(nc6.children[1])), ['Bc5']);
  assert.deepEqual(sans(mainLine(g.root)[4].children), ['a6', 'Nf6']);
  // illegal move on the main line: the rest of that game is skipped, the next game is read
  assert.deepEqual(sans(mainLine(games[2].root)), ['c4', 'e5', 'Nc3']);
  assert.equal(games[2].errors.length, 1);
  assert.match(games[2].errors[0], /^Game 3, move 2\.\.\. "Ke3": not legal here$/);
  assert.deepEqual(sans(mainLine(games[3].root)), ['Nf3', 'd5']);
  assert.deepEqual(games[3].errors, []);
});

test('garbage and empty input never throw', () => {
  assert.deepEqual(parsePgn(''), []);
  assert.deepEqual(parsePgn('   \n\r\n  '), []);
  assert.deepEqual(parsePgn(undefined), []);
  assert.deepEqual(parsePgn(null), []);
  const samples = [
    'hello world, this is not chess',
    '((((((((',
    '))))) 1. e4 )',
    '{ never closed 1. e4 e5',
    '[Event "x',
    '[[[]]] "" $ $x !!?? -- 0000 Z0 1. -- e5',
    '1. e4 (1. d4 (1. c4 (1. Nf3',
    '\u0000\u0001\u0002 ½-½ … ... 1... 1-0 0-1 * * *',
    '[Event "only headers"]\n[White "A"]\n',
    '('.repeat(5000) + '1. e4' + ')'.repeat(5000),
    42, {}, [],
  ];
  for (const s of samples) {
    let games;
    assert.doesNotThrow(() => { games = parsePgn(s); });
    assert.ok(Array.isArray(games));
    for (const g of games) {
      assert.ok(g.root && Array.isArray(g.errors) && g.headers);
      assert.doesNotThrow(() => parsePgn(toPgn(g)));
    }
  }
  const [g] = parsePgn('hello world');
  assert.equal(g.root.children.length, 0);
  assert.equal(g.errors.length, 1);
  assert.match(g.errors[0], /Game 1, move 1 "hello"/);
  const only = parsePgn('[Event "only headers"]\n[White "A"]\n');
  assert.equal(only.length, 1);
  assert.equal(only[0].headers.White, 'A');
  assert.deepEqual(sans(mainLine(parsePgn('1. e4 (1. d4 (1. c4 (1. Nf3')[0].root)), ['e4']);
});

test('round trip: parse -> toPgn -> parse gives the identical tree', () => {
  const games = parsePgn(STUDY);
  const text = toPgn(games);
  const again = parsePgn(text);
  assert.deepEqual(plainGames(again), plainGames(games));
  assert.equal(toPgn(again), text);
  for (const line of text.split('\n')) {
    if (!line.startsWith('[')) assert.ok(line.length <= 80, `line too long: ${line}`);
  }
  // move numbers after comments and at variation starts
  const flat = text.replace(/\s+/g, ' ');
  assert.match(flat, /\{Start here\.\} 1\. e4 \{The king pawn\.\} 1\.\.\. e5 2\. Nf3 Nc6 3\. Bc4 \{Eyeing f7\.\} \(3\. Bb5 a6 \(3\.\.\. Nf6 4\. O-O \(4\. d3 Bc5 \$5\) 4\.\.\. Nxe4 \$1\) 4\. Ba4 Nf6\) 3\.\.\. Bc5 \(3\.\.\. Nf6 \$6 4\. Ng5 d5 5\. exd5 Na5 \$2 \$14\) 4\. c3 Nf6 \$1 5\. d4 \$6 exd4 6\. cxd4 Bb4\+ \*/);
  assert.match(text, /\[Opening "Italian \\"Quiet\\" Game"\]/);
  assert.match(text, /Ke5 1\/2-1\/2\n$/);
});

test('toPgn sanitises braces in comments and wraps long text', () => {
  const g = newGame({ Event: 'Test', White: 'Me' });
  const e4 = addMove(g.root, 'e4');
  e4.comment = 'a {nested} brace } and\n\n a very long comment ' + 'word '.repeat(60);
  addMove(e4, 'e5').comment = '}{';
  g.root.comment = 'intro';
  const text = toPgn(g);
  for (const line of text.split('\n')) assert.ok(line.length <= 80);
  const [back] = parsePgn(text);
  assert.deepEqual(back.errors, []);
  assert.deepEqual(sans(mainLine(back.root)), ['e4', 'e5']);
  assert.equal(back.root.comment, 'intro');
  assert.ok(back.root.children[0].comment.startsWith('a (nested) brace ) and a very long comment word word'));
  assert.equal(back.root.children[0].children[0].comment, ')(');
  assert.deepEqual(back.headers, { Event: 'Test', White: 'Me' });
  assert.equal(toPgn(back), text);
});

test('toPgn of several games without headers reads back as several games', () => {
  const a = newGame();
  addMove(addMove(a.root, 'e4'), 'e5');
  const b = newGame();
  addMove(b.root, 'd4');
  const back = parsePgn(toPgn([a, b]));
  assert.equal(back.length, 2);
  assert.deepEqual(plainGames(back), plainGames([a, b]));
  assert.equal(toPgn([]), '');
});

test('newGame, addMove, removeNode, promoteNode, pathTo, positionAt, walk', () => {
  const g = newGame({ Event: 'Mine' });
  assert.deepEqual(g.headers, { Event: 'Mine' });
  assert.deepEqual(g.errors, []);
  assert.equal(g.root.fen, START_FEN);
  assert.equal(g.root.san, null);
  assert.deepEqual(g.root.children, []);

  const e4 = addMove(g.root, 'e4');
  assert.equal(e4.san, 'e4');
  assert.equal(e4.parent, g.root);
  assert.equal(addMove(g.root, 'e4'), e4, 'same SAN returns the existing child');
  assert.equal(addMove(g.root, { from: 'e2', to: 'e4' }), e4, 'same move object returns the existing child');
  assert.equal(addMove(g.root, 'e2e4'), e4);
  assert.equal(g.root.children.length, 1);
  assert.equal(addMove(g.root, 'e5'), null, 'illegal move');
  assert.equal(addMove(g.root, 'nonsense'), null);
  assert.equal(addMove(g.root, { from: 'e2', to: 'e5' }), null);
  assert.equal(addMove(g.root, null), null);
  assert.equal(g.root.children.length, 1);

  const d4 = addMove(g.root, { from: 'd2', to: 'd4' });
  assert.equal(d4.san, 'd4');
  const e5 = addMove(e4, 'e5');
  const nf3 = addMove(e5, 'Nf3');
  const c5 = addMove(e4, 'c5');
  assert.deepEqual(sans(g.root.children), ['e4', 'd4']);
  assert.deepEqual(sans(e4.children), ['e5', 'c5']);
  assert.equal(nf3.ply, 3);
  assert.equal(nf3.color, 'w');
  assert.equal(new Set([g.root.id, e4.id, d4.id, e5.id, nf3.id, c5.id]).size, 6);

  assert.deepEqual(pathTo(nf3), [e4, e5, nf3]);
  assert.deepEqual(pathTo(g.root), []);
  assert.deepEqual(mainLine(g.root), [e4, e5, nf3]);
  assert.deepEqual(mainLine(newGame().root), []);
  assert.equal(positionAt(nf3).fen(), nf3.fen);
  assert.equal(positionAt(g.root).turn, 'w');

  const seen = [];
  walk(g.root, (n) => seen.push(n.san));
  assert.deepEqual(seen, ['e4', 'e5', 'Nf3', 'c5', 'd4']);

  promoteNode(c5);
  assert.deepEqual(sans(e4.children), ['c5', 'e5']);
  promoteNode(c5);
  assert.deepEqual(sans(e4.children), ['c5', 'e5']);
  promoteNode(g.root);
  assert.deepEqual(sans(mainLine(g.root)), ['e4', 'c5']);

  removeNode(e5);
  assert.deepEqual(sans(e4.children), ['c5']);
  assert.equal(e5.parent, null);
  removeNode(g.root);
  assert.equal(g.root.children.length, 2);
  removeNode(d4);
  assert.deepEqual(sans(g.root.children), ['e4']);
  assert.match(toPgn(g), /1\. e4 c5 \*/);

  // promotion through a move object
  const p = newGame({}, '8/4P1k1/8/8/8/8/8/4K3 w - - 0 1');
  assert.equal(p.headers.FEN, '8/4P1k1/8/8/8/8/8/4K3 w - - 0 1');
  assert.equal(addMove(p.root, { from: 'e7', to: 'e8' }), null);
  const q = addMove(p.root, { from: 'e7', to: 'e8', promotion: 'q' });
  assert.equal(q.san, 'e8=Q');
  assert.equal(q.promotion, 'q');
  assert.equal(q.uci, 'e7e8q');
  assert.deepEqual(plainGames(parsePgn(toPgn(p))), plainGames([p]));
});

test('nagSymbol', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(nagSymbol), ['!', '?', '!!', '??', '!?', '?!']);
  assert.equal(nagSymbol(0), '');
  assert.equal(nagSymbol(14), '');
  assert.equal(nagSymbol(undefined), '');
});

test('performance: 300 games of 40 moves parse quickly', () => {
  // deterministic pseudo-random legal games
  let seed = 12345;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  const parts = [];
  let plies = 0;
  for (let g = 0; g < 300; g++) {
    const pos = new Position();
    const words = [];
    for (let ply = 0; ply < 80; ply++) {
      const moves = pos.moves();
      if (!moves.length) break;
      const mv = pos.move(moves[rnd(moves.length)].san);
      if (ply % 2 === 0) words.push(`${ply / 2 + 1}.`);
      words.push(mv.san);
      plies++;
    }
    parts.push(`[Event "Game ${g + 1}"]\n[White "A"]\n[Black "B"]\n[Result "*"]\n\n${words.join(' ')} *\n`);
  }
  const text = parts.join('\n');
  const t0 = performance.now();
  const games = parsePgn(text);
  const ms = performance.now() - t0;
  assert.equal(games.length, 300);
  let count = 0;
  for (const g of games) {
    assert.deepEqual(g.errors, []);
    count += mainLine(g.root).length;
  }
  assert.equal(count, plies);
  assert.ok(ms < 2000, `parsing took ${ms.toFixed(0)} ms`);
  const t1 = performance.now();
  const out = toPgn(games);
  assert.ok(performance.now() - t1 < 1000);
  assert.equal(parsePgn(out).length, 300);
});

// ---- review round: real-world oddities ----

const ODD = {
  preComment: '{before} 1. e4 {after} e5 *',
  commentBetweenVars: '1. e4 (1. d4 d5) {between} (1. c4) e5 *',
  varAfterComment: '1. e4 {c} (1. d4) e5 *',
  manyVars: '1. e4 (1. d4) (1. c4) (1. Nf3) e5 (1... c5) (1... e6) 2. Nf3 *',
  blackVar: '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 ( 3... Nf6 ) 4. Ba4 *',
  whiteVar: '1. e4 e5 2. Nf3 (2. f4 exf4) 2... Nc6 *',
  nested4: '1. e4 (1. d4 d5 (1... Nf6 2. c4 (2. Nf3 g6 (2... e6 3. c4)))) e5 *',
  nags: '1. e4 $1 {c} $14 e5 {x} $2 $6 2. Nf3!? {y} Nc6?! *',
  ep: '1. e4 a6 2. e5 d5 3. exd6 e.p. cxd6 4. d4 *',
  noSpace: '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6',
  dots: '1. e4 1. ... e5 2. Nf3 2... Nc6 3.Bb5 3\u2026 a6',
  nullMove: '1. e4 -- 2. d4 *',
  z0: '1. e4 e5 (1... Z0 2. d4) 2. Nf3 *',
  unbalancedOpen: '1. e4 (1. d4 d5 2. c4 *\n\n[Event "next"]\n\n1. c4 *',
  unbalancedClose: '1. e4 e5) 2. Nf3) Nc6 *',
  unclosedBrace: '1. e4 e5 {never closed 2. Nf3 Nc6',
  tabs: '1.\te4\te5\t2.\tNf3\t*',
  nbsp: '1.\u00a0e4\u00a0e5 2.\u00a0Nf3 *',
  headerEscapes: '[Event "a \\"quoted\\" name"]\n[Site "C:\\\\dir\\\\x"]\n\n1. e4 *',
  headerBareQuotes: '[Event "My "great" event"]\n[White "A"]\n\n1. e4 e5 *',
  headerOddName: '[Event "x"]\n[Weird-Name "y"]\n1. e4 *',
  fenBlack: '[SetUp "1"]\n[FEN "r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 3 23"]\n\n23... Nf6 24. Nc3 (24. d4 exd4) 24... Bb4 *',
  promoBare: '[FEN "8/4P1k1/8/8/8/8/6K1/8 w - - 0 1"]\n\n1. e8Q Kf6 *',
  promoCheck: '[FEN "8/4P3/8/8/8/8/6K1/1k6 w - - 0 1"]\n\n1. e8=Q+ Kb2 2. Qe5+ *',
  noBlankLine: '[Event "A"]\n1. e4 e5 1-0\n[Event "B"]\n1. d4 d5 0-1\n[Event "C"]\n1. c4 *',
  noHeaders: '1. e4 e5 1-0 1. d4 d5 0-1',
  braceInComment: '1. e4 {a { nested } e5 *',
  commandOutsideBraces: '1. e4 [%clk 0:01:00] e5 *',
  textNovelty: '1. e4 e5 2. Nf3 N 2... Nc6 3. Bb5 D *',
  resultInVariation: '1. e4 e5 (1... c5 1-0) 2. Nf3 *',
  trickyComment: '1. e4 {' + 'word '.repeat(40) + '\n% percent ; semi [Event "x"] ( paren ) 1-0 * $3} e5 *',
};

test('odd PGN: every sample survives parse -> toPgn -> parse unchanged', () => {
  for (const [name, text] of Object.entries(ODD)) {
    const a = parsePgn(text);
    assert.ok(a.length >= 1, name);
    const b = parsePgn(toPgn(a));
    assert.deepEqual(plainGames(b), plainGames(a), name);
    assert.deepEqual(b.flatMap((g) => g.errors), [], name + ': the written PGN must be clean');
  }
});

test('odd PGN: what each sample is read as', () => {
  const one = (name) => parsePgn(ODD[name]);
  const line = (name) => sans(mainLine(one(name)[0].root));
  assert.deepEqual(line('noSpace'), ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6']);
  assert.deepEqual(line('dots'), ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6']);
  assert.deepEqual(line('ep'), ['e4', 'a6', 'e5', 'd5', 'exd6', 'cxd6', 'd4']);
  assert.deepEqual(line('tabs'), ['e4', 'e5', 'Nf3']);
  assert.deepEqual(line('nbsp'), ['e4', 'e5', 'Nf3']);
  assert.deepEqual(line('unbalancedClose'), ['e4', 'e5', 'Nf3', 'Nc6']);
  assert.deepEqual(line('whiteVar'), ['e4', 'e5', 'Nf3', 'Nc6']);
  assert.deepEqual(line('promoBare'), ['e8=Q', 'Kf6']);
  assert.deepEqual(line('promoCheck'), ['e8=Q', 'Kb2', 'Qe5+']);
  assert.deepEqual(line('fenBlack'), ['Nf6', 'Nc3', 'Bb4']);
  assert.match(toPgn(one('fenBlack')), /\n23\.\.\. Nf6 24\. Nc3 \(24\. d4 exd4\) 24\.\.\. Bb4 \*/);
  assert.equal(one('noBlankLine').length, 3);
  assert.equal(one('noHeaders').length, 2);
  assert.equal(one('unbalancedOpen').length, 2);
  assert.equal(one('unclosedBrace')[0].root.children[0].children[0].comment, 'never closed 2. Nf3 Nc6');
  // a null move cannot be trained: it ends its line with a message, nothing else is lost
  assert.deepEqual(line('z0'), ['e4', 'e5', 'Nf3']);
  assert.equal(one('z0')[0].errors.length, 1);
  assert.deepEqual(one('nags')[0].root.children[0].nags, [1, 14]);
});

test('a header with bare quotes or an odd tag name does not cost the game its moves', () => {
  const [a] = parsePgn(ODD.headerBareQuotes);
  assert.equal(a.headers.Event, 'My "great" event');
  assert.equal(a.headers.White, 'A');
  assert.deepEqual(sans(mainLine(a.root)), ['e4', 'e5']);
  assert.deepEqual(a.errors, []);
  const [b] = parsePgn(ODD.headerOddName);
  assert.equal(b.headers.Event, 'x');
  assert.equal(b.headers.Weird_Name, 'y');
  assert.deepEqual(sans(mainLine(b.root)), ['e4']);
  assert.deepEqual(b.errors, []);
  const [c] = parsePgn(ODD.headerEscapes);
  assert.equal(c.headers.Event, 'a "quoted" name');
  assert.equal(c.headers.Site, 'C:\\dir\\x');
});

test('stray annotations between moves do not end the line', () => {
  const [a] = parsePgn(ODD.commandOutsideBraces);
  assert.deepEqual(sans(mainLine(a.root)), ['e4', 'e5']);
  assert.deepEqual(a.errors, []);
  const [b] = parsePgn(ODD.textNovelty);
  assert.deepEqual(sans(mainLine(b.root)), ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5']);
  assert.deepEqual(b.root.children[0].children[0].children[0].nags, [146]);
  assert.deepEqual(b.errors, []);
});

test('toPgn never lets a comment or header change the meaning of the text', () => {
  const g = newGame({ Event: 'say "hi" \\ bye', White: 'line\nbreak' });
  const e4 = addMove(g.root, 'e4');
  e4.comment = 'ends } here 2. Qh5 (2. d4) 1-0 [Event "fake"]';
  addMove(e4, 'e5').comment = 'open { only';
  const [back] = parsePgn(toPgn(g));
  assert.equal(back.headers.Event, 'say "hi" \\ bye');
  assert.equal(back.headers.White, 'line break');
  assert.deepEqual(sans(mainLine(back.root)), ['e4', 'e5']);
  assert.equal(back.root.children[0].children.length, 1);
  assert.equal(back.root.children[0].comment, 'ends ) here 2. Qh5 (2. d4) 1-0 [Event "fake"]');
  assert.equal(back.root.children[0].children[0].comment, 'open { only');
  assert.deepEqual(back.errors, []);
});

test('figurine notation is read as pieces, never as pawn moves', () => {
  const [g] = parsePgn('1. e4 e5 2. \u2658f3 \u265ec6 3. \u2657b5 a6 4. \u2657xc6 dxc6 5. O-O \u265bd6 *');
  assert.deepEqual(sans(mainLine(g.root)), ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6', 'O-O', 'Qd6']);
  assert.deepEqual(g.errors, []);
  // inside a comment the symbols are text and stay
  const [c] = parsePgn('1. e4 {the \u2658 goes to f3} e5 *');
  assert.equal(c.root.children[0].comment, 'the \u2658 goes to f3');
});

test('evaluation signs and "e.p." glued to a move do not end the line', () => {
  const [a] = parsePgn('1. e4 e5 2. Nf3= Nc6 3. Bb5+- a6 4. Ba4 +/= Nf6-+ 5. O-O = *');
  assert.deepEqual(sans(mainLine(a.root)), ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O']);
  assert.deepEqual(a.errors, []);
  for (const text of ['3. exd6e.p. cxd6', '3. exd6ep cxd6', '3. exd6 ep cxd6', '3. exd6 e.p. cxd6', '3. exd6 e.p cxd6']) {
    const [b] = parsePgn('1. e4 a6 2. e5 d5 ' + text + ' 4. d4 *');
    assert.deepEqual(sans(mainLine(b.root)), ['e4', 'a6', 'e5', 'd5', 'exd6', 'cxd6', 'd4'], text);
    assert.deepEqual(b.errors, [], text);
  }
  // promotions, checks, castling and long notation are untouched by this
  const [p] = parsePgn('[FEN "8/4P3/8/8/8/8/6K1/1k6 w - - 0 1"]\n\n1. e8=Q+ Kb2 2. Qe5+ *');
  assert.deepEqual(sans(mainLine(p.root)), ['e8=Q', 'Kb2', 'Qe5+']);
  const [l] = parsePgn('1. e2-e4 e7-e5 2. Ng1-f3 Nb8-c6 3. Bf1-c4 Bf8-c5 4. 0-0 Ng8-f6 5. d2-d3 O-O *');
  assert.equal(mainLine(l.root).length, 10);
  assert.deepEqual(l.errors, []);
});
