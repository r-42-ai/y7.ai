import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Position, START_FEN, FILES, squareColor, isSquare } from '../rules.js';

const KIWI = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';

const PERFT = [
  [START_FEN, [20, 400, 8902, 197281]],
  [KIWI, [48, 2039, 97862]],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
  ['r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', [46, 2079, 89890]],
];

function sans(p, square) {
  return p.moves(square ? { square } : undefined).map((m) => m.san).sort();
}

// Small seeded generator (mulberry32) so the random games are the same every run.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('perft gate', () => {
  for (const [fen, counts] of PERFT) {
    const p = new Position(fen);
    counts.forEach((n, i) => assert.equal(p.perft(i + 1), n, `${fen} depth ${i + 1}`));
    assert.equal(p.fen(), fen, 'perft leaves the position untouched');
    assert.equal(p.perft(0), 1);
  }
});

test('perft of the start position to depth 4 is fast', () => {
  const t0 = Date.now();
  assert.equal(new Position().perft(4), 197281);
  assert.ok(Date.now() - t0 < 2000);
});

test('constants and square helpers', () => {
  assert.equal(START_FEN, 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  assert.equal(FILES, 'abcdefgh');
  assert.equal(squareColor('a1'), 'dark');
  assert.equal(squareColor('h1'), 'light');
  assert.equal(squareColor('a8'), 'light');
  assert.equal(squareColor('h8'), 'dark');
  assert.equal(squareColor('d1'), 'light');
  assert.equal(squareColor('e4'), 'light');
  assert.equal(squareColor('d4'), 'dark');
  assert.ok(isSquare('a1') && isSquare('h8') && isSquare('e4'));
  for (const s of ['', 'a0', 'a9', 'i1', 'A1', 'e44', 'e', null, undefined, 12, {}]) {
    assert.equal(isSquare(s), false, String(s));
  }
});

test('start position basics', () => {
  const p = new Position();
  assert.equal(p.fen(), START_FEN);
  assert.equal(p.key(), 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -');
  assert.equal(p.turn, 'w');
  assert.deepEqual(p.get('e1'), { color: 'w', type: 'k' });
  assert.deepEqual(p.get('d8'), { color: 'b', type: 'q' });
  assert.equal(p.get('e4'), null);
  assert.equal(p.get('z9'), null);
  const pieces = p.pieces();
  assert.equal(Object.keys(pieces).length, 32);
  assert.equal(pieces.e1, 'wK');
  assert.equal(pieces.d8, 'bQ');
  assert.equal(pieces.a2, 'wP');
  assert.equal(pieces.g8, 'bN');
  assert.equal(p.kingSquare('w'), 'e1');
  assert.equal(p.kingSquare('b'), 'e8');
  assert.equal(p.kingSquare('x'), null);
  assert.equal(p.moves().length, 20);
  assert.deepEqual(sans(p, 'g1'), ['Nf3', 'Nh3']);
  assert.deepEqual(sans(p, 'e2'), ['e3', 'e4']);
  assert.deepEqual(p.moves({ square: 'e4' }), []);
  assert.deepEqual(p.moves({ square: 'e7' }), []);
  assert.equal(p.inCheck(), false);
  assert.equal(p.isCheckmate(), false);
  assert.equal(p.isStalemate(), false);
  assert.equal(p.isDraw(), false);
  assert.equal(p.isGameOver(), false);
  assert.deepEqual(p.history(), []);
  assert.equal(p.undo(), null);
});

test('Move object shape', () => {
  const p = new Position();
  const m = p.move('e4');
  assert.deepEqual(m, {
    color: 'w', piece: 'p', from: 'e2', to: 'e4', flags: 'b', san: 'e4', uci: 'e2e4',
    keyBefore: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
    keyAfter: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq -',
    fenAfter: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1',
  });
  assert.equal(p.fen(), m.fenAfter);
  assert.equal(p.key(), m.keyAfter);
  assert.equal(p.turn, 'b');
  p.move('d5');
  const x = p.move('exd5');
  assert.equal(x.captured, 'p');
  assert.equal(x.flags, 'c');
  assert.equal(x.san, 'exd5');
  assert.equal('promotion' in x, false);
  const n = p.move('Nf6');
  assert.equal(n.flags, '');
  assert.equal('captured' in n, false);
  assert.deepEqual(p.history().map((h) => h.san), ['e4', 'd5', 'exd5', 'Nf6']);
  assert.equal(p.fen(), 'rnbqkb1r/ppp1pppp/5n2/3P4/8/8/PPPP1PPP/RNBQKBNR w KQkq - 1 3');
});

test('FEN validation', () => {
  const badFens = [
    '', 'hello', 42, null,
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP w KQkq - 0 1',            // seven rows
    'rnbqkbnr/pppppppp/9/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',   // bad digit
    'rnbqkbnr/pppppppp/7/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',   // short row
    'rnbqkbnr/ppppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',  // long row
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQXBNR w KQkq - 0 1',   // unknown piece
    'rnbq1bnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',   // no black king
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQ1BNR w KQkq - 0 1',   // no white king
    'rnbqkbnr/pppppppp/8/4K3/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', // two white kings
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR x KQkq - 0 1',   // side to move
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQxq - 0 1',   // castling
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq e9 0 1',  // en passant
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq e4 0 1',  // en passant rank
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - x 1',   // clock
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 -1',  // move number
    'P3k3/8/8/8/8/8/8/4K3 w - - 0 1',                             // pawn on the last rank
    '4k3/8/8/8/8/8/8/p3K3 w - - 0 1',                             // pawn on the first rank
    '4k3/8/8/8/8/8/4R3/4K3 w - - 0 1',                            // side not to move in check
    '8/8/8/8/8/8/8/3kK3 w - - 0 1',                               // kings next to each other
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1 extra',
  ];
  for (const fen of badFens) {
    assert.throws(() => new Position(fen), /^Error: Invalid FEN: /, String(fen));
  }
});

test('FEN reading is forgiving where it is safe', () => {
  // Missing clocks get defaults.
  assert.equal(new Position('4k3/8/8/8/8/8/8/4K3 w - -').fen(), '4k3/8/8/8/8/8/8/4K3 w - - 0 1');
  assert.equal(new Position('  4k3/8/8/8/8/8/8/4K3   b  -  -  7  30 ').fen(), '4k3/8/8/8/8/8/8/4K3 b - - 7 30');
  // Castling rights that do not fit the pieces are dropped.
  assert.equal(new Position('4k3/8/8/8/8/8/8/4K2R w KQkq - 0 1').fen(), '4k3/8/8/8/8/8/8/4K2R w K - 0 1');
  // An en-passant square that does not fit the position is dropped.
  assert.equal(new Position('4k3/8/8/8/8/8/8/4K3 w - e6 0 1').fen(), '4k3/8/8/8/8/8/8/4K3 w - - 0 1');
  // A proper one is kept in fen() even when no pawn can take.
  const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
  assert.equal(new Position(fen).fen(), fen);
  for (const [f] of PERFT) assert.equal(new Position(f).fen(), f);
});

test('SAN, UCI and object round trips over seeded random games', () => {
  const rand = rng(20261225);
  let positions = 0;
  let checked = 0;
  const seen = { capture: 0, ep: 0, castle: 0, promo: 0, check: 0, mate: 0, disamb: 0 };
  for (let game = 0; game < 14; game++) {
    const p = new Position(game % 4 === 3 ? KIWI : START_FEN);
    for (let ply = 0; ply < 90; ply++) {
      const moves = p.moves();
      if (moves.length === 0 || p.isInsufficientMaterial()) break;
      const fen = p.fen();
      const key = p.key();
      positions++;
      assert.equal(new Set(moves.map((m) => m.san)).size, moves.length, `unique SAN in ${fen}`);
      assert.equal(new Set(moves.map((m) => m.uci)).size, moves.length, `unique UCI in ${fen}`);
      for (const m of moves) {
        assert.equal(m.keyBefore, key);
        for (const input of [m.san, m.uci, { from: m.from, to: m.to, promotion: m.promotion }]) {
          const played = p.move(input);
          assert.deepEqual(played, m, `${JSON.stringify(input)} in ${fen}`);
          assert.equal(p.fen(), m.fenAfter);
          assert.equal(p.key(), m.keyAfter);
          assert.deepEqual(p.undo(), m);
          assert.equal(p.fen(), fen, `undo after ${m.san} in ${fen}`);
          checked++;
        }
        if (m.flags.includes('c')) seen.capture++;
        if (m.flags.includes('e')) seen.ep++;
        if (m.flags.includes('k') || m.flags.includes('q')) seen.castle++;
        if (m.flags.includes('p')) seen.promo++;
        if (m.san.endsWith('+')) seen.check++;
        if (m.san.endsWith('#')) seen.mate++;
        if (/^[NBRQ][a-h1-8]x?[a-h][1-8]/.test(m.san)) seen.disamb++;
      }
      // Prefer the interesting moves now and then so the games reach rich positions.
      const special = moves.filter((m) => /[ekqp]/.test(m.flags));
      const pool = special.length && rand() < 0.5 ? special : moves;
      const pick = pool[Math.floor(rand() * pool.length)];
      // fenAfter must describe a position that reads back identically.
      assert.equal(new Position(pick.fenAfter).fen(), pick.fenAfter);
      assert.equal(new Position(pick.fenAfter).key(), pick.keyAfter);
      assert.deepEqual(p.move(pick.san), pick);
    }
    // Take the whole game back: every undo restores the exact FEN.
    const hist = p.history();
    for (let i = hist.length - 1; i >= 0; i--) {
      assert.equal(p.fen(), hist[i].fenAfter);
      assert.deepEqual(p.undo(), hist[i]);
    }
    assert.equal(p.fen(), game % 4 === 3 ? KIWI : START_FEN);
    assert.equal(p.undo(), null);
  }
  assert.ok(positions > 500, `positions ${positions}`);
  assert.ok(checked > 30000, `moves checked ${checked}`);
  for (const [name, n] of Object.entries(seen)) {
    if (name !== 'mate') assert.ok(n > 0, `random games never produced: ${name}`);
  }
});

test('legal move count equals perft(1) along random games', () => {
  const rand = rng(7);
  for (let game = 0; game < 6; game++) {
    const p = new Position();
    for (let ply = 0; ply < 60; ply++) {
      const moves = p.moves();
      assert.equal(moves.length, p.perft(1));
      if (!moves.length) break;
      let sum = 0;
      for (const m of moves) sum += new Position(m.fenAfter).perft(1);
      assert.equal(sum, p.perft(2), p.fen());
      p.move(moves[Math.floor(rand() * moves.length)]);
    }
  }
});

test('SAN disambiguation', () => {
  // Two knights, different files.
  let p = new Position('4k3/8/8/8/8/8/8/1N2KN2 w - - 0 1');
  assert.ok(sans(p).includes('Nbd2') && sans(p).includes('Nfd2'));
  assert.equal(p.clone().move('Nd2'), null, 'ambiguous SAN is refused');
  assert.equal(p.clone().move('Nbd2').from, 'b1');
  // Two rooks on the same file: rank is used.
  p = new Position('R7/4k3/8/8/8/8/8/R3K3 w - - 0 1');
  assert.ok(sans(p).includes('R1a4') && sans(p).includes('R8a4'));
  // Two rooks on the same rank: file is used.
  p = new Position('4k3/8/8/8/8/8/4K3/R6R w - - 0 1');
  assert.ok(sans(p).includes('Rad1') && sans(p).includes('Rhf1'));
  assert.equal(sans(p).includes('Rd1'), false);
  // Three queens: file and rank needed for the one on h4.
  p = new Position('1k6/8/8/8/4Q2Q/8/8/K6Q w - - 0 1');
  const s = sans(p);
  assert.ok(s.includes('Qh4e1'), s.join(' '));
  assert.ok(s.includes('Qee1'), s.join(' '));
  assert.ok(s.includes('Q1e1'), s.join(' '));
  assert.ok(!s.includes('Qhe1') && !s.includes('Qh1e1') && !s.includes('Qe1'));
  // A pinned knight cannot move, so the other one needs no disambiguation.
  p = new Position('4k3/8/8/8/1b6/8/3N4/4K1N1 w - - 0 1');
  assert.ok(sans(p).includes('Nf3'), sans(p).join(' '));
  assert.equal(sans(p).some((x) => /^N[a-h1-8]f3/.test(x)), false);
  assert.deepEqual(sans(p, 'd2'), []);
  // Needlessly disambiguated input is still accepted.
  assert.equal(p.clone().move('Ngf3').uci, 'g1f3');
  assert.equal(p.clone().move('N1f3').uci, 'g1f3');
  assert.equal(p.clone().move('Ng1f3').uci, 'g1f3');
  assert.equal(p.clone().move('Ndf3'), null);
  // Pawn captures always name the file; captures with disambiguation.
  p = new Position('4k3/8/8/3p4/2P1P3/8/8/4K3 w - - 0 1');
  assert.ok(sans(p).includes('cxd5') && sans(p).includes('exd5'));
  p = new Position('4k3/8/8/3p4/8/2N1N3/8/4K3 w - - 0 1');
  assert.ok(sans(p).includes('Ncxd5') && sans(p).includes('Nexd5'));
});

test('lenient move input', () => {
  const p = new Position();
  for (const input of ['e4', 'e4!', 'e4?!', 'e4+', 'e4#', ' e4 ', 'e2e4', 'e2-e4', 'Pe4', 'e4 $1', 'e4!!']) {
    const c = p.clone();
    assert.equal(c.move(input)?.uci, 'e2e4', input);
  }
  for (const input of ['Nf3', 'Ng1f3', 'Ng1-f3', 'g1f3', 'Ngf3', 'N1f3', 'Nf3+', 'nf3']) {
    assert.equal(p.clone().move(input)?.uci, 'g1f3', input);
  }
  const c = new Position('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  for (const input of ['O-O', '0-0', 'O-O+', 'OO', 'e1g1', 'O-O!']) {
    assert.equal(c.clone().move(input)?.san, 'O-O', input);
  }
  for (const input of ['O-O-O', '0-0-0', 'e1c1', 'O-O-O?']) {
    assert.equal(c.clone().move(input)?.san, 'O-O-O', input);
  }
  const pr = new Position('8/4P1k1/8/8/8/8/8/4K3 w - - 0 1');
  for (const input of ['e8=Q', 'e8Q', 'e7e8q', 'e8=Q+', 'e8(Q)', 'e7e8Q', 'e7-e8=Q']) {
    assert.equal(pr.clone().move(input)?.uci, 'e7e8q', input);
  }
  assert.equal(pr.clone().move('e8=N').promotion, 'n');
  assert.equal(pr.clone().move('e7e8r').san, 'e8=R');
});

test('move() returns null and changes nothing for bad input', () => {
  const p = new Position();
  p.move('e4');
  p.move('e5');
  const fen = p.fen();
  const hist = p.history();
  const badInputs = [
    'e5', 'Ke3', 'Nf6', 'O-O', 'O-O-O', 'e9', 'xx', '', '   ', 'Qh6', 'e2e4', 'd7d5', 'Bb4', 'exd5',
    null, undefined, 0, 17, true, {}, [], { from: 'e2' }, { to: 'e4' }, { from: 'e4', to: 'e6' },
    { from: 'z1', to: 'e4' }, { from: 'e7', to: 'e6' }, { from: 'd2', to: 'd4', promotion: 'x' },
    { from: 'd2', to: 'd4', promotion: 5 },
  ];
  for (const input of badInputs) {
    assert.equal(p.move(input), null, JSON.stringify(input));
    assert.equal(p.fen(), fen);
    assert.deepEqual(p.history(), hist);
  }
  // A promotion letter on a move that does not promote is ignored.
  assert.equal(p.clone().move({ from: 'd2', to: 'd4', promotion: 'q' }).san, 'd4');
  assert.equal(p.clone().move({ from: 'd2', to: 'd4', promotion: undefined }).san, 'd4');
  assert.equal(p.clone().move({ from: 'd2', to: 'd4', promotion: null }).san, 'd4');
});

test('en passant', () => {
  const p = new Position();
  for (const s of ['e4', 'a6', 'e5', 'd5']) assert.ok(p.move(s), s);
  assert.equal(p.fen(), 'rnbqkbnr/1pp1pppp/p7/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3');
  assert.equal(p.key(), 'rnbqkbnr/1pp1pppp/p7/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6');
  const ep = p.moves({ square: 'e5' }).find((m) => m.to === 'd6');
  assert.equal(ep.san, 'exd6');
  assert.equal(ep.flags, 'ce');
  assert.equal(ep.captured, 'p');
  const fen = p.fen();
  assert.deepEqual(p.move('exd6'), ep);
  assert.equal(p.get('d5'), null);
  assert.deepEqual(p.get('d6'), { color: 'w', type: 'p' });
  assert.equal(p.fen(), 'rnbqkbnr/1pp1pppp/p2P4/8/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 3');
  p.undo();
  assert.equal(p.fen(), fen);
  assert.deepEqual(p.get('d5'), { color: 'b', type: 'p' });
  // The right lapses after one move.
  p.move('Nf3');
  p.move('h6');
  assert.equal(p.move('exd6'), null);
  assert.equal(p.moves({ square: 'e5' }).some((m) => m.to === 'd6'), false);
});

test('pinned en passant is illegal', () => {
  // Taking would remove both pawns from the fourth rank and expose the king to the queen.
  let p = new Position('8/8/8/8/k2Pp2Q/8/8/3K4 b - d3 0 1');
  assert.equal(p.fen(), '8/8/8/8/k2Pp2Q/8/8/3K4 b - d3 0 1');
  assert.equal(p.moves().some((m) => m.flags.includes('e')), false);
  assert.equal(p.move('exd3'), null);
  assert.equal(p.move({ from: 'e4', to: 'd3' }), null);
  assert.equal(p.move('e4d3'), null);
  assert.equal(p.fen(), '8/8/8/8/k2Pp2Q/8/8/3K4 b - d3 0 1');
  assert.equal(p.key(), '8/8/8/8/k2Pp2Q/8/8/3K4 b - -');
  assert.deepEqual(sans(p, 'e4'), ['e3']);
  // Same idea for White (perft position 3 after ...c5 style).
  p = new Position('8/8/8/K2pP2r/8/8/8/7k w - d6 0 1');
  assert.equal(p.move('exd6'), null);
  assert.equal(p.key(), '8/8/8/K2pP2r/8/8/8/7k w - -');
  // Pawn pinned on a diagonal that the capture leaves.
  p = new Position('4k3/8/8/2pP4/8/8/6b1/7K w - c6 0 1');
  assert.equal(p.move('dxc6'), null);
  // A legal one for comparison, and en passant that gives check.
  p = new Position('4k3/8/8/2pP4/8/8/8/4K3 w - c6 0 1');
  assert.equal(p.move('dxc6').flags, 'ce');
  p = new Position('8/8/3k4/2pP4/8/8/8/4K3 w - c6 0 1');
  assert.equal(p.key(), '8/8/3k4/2pP4/8/8/8/4K3 w - c6');
  // En passant as the only way out of check.
  p = new Position('8/8/8/2k5/3Pp3/8/8/4K3 b - d3 0 1');
  assert.ok(p.inCheck());
  assert.ok(sans(p).includes('exd3'));
});

test('key() shows the en-passant square only when the capture is legal', () => {
  const a = new Position();
  a.move('e4');
  assert.equal(a.fen().split(' ')[3], 'e3');
  assert.equal(a.key().split(' ')[3], '-');
  // Transposition: 1.e4 e5 2.Nf3 Nc6 and 1.Nf3 Nc6 2.e4 e5 give the same key.
  const b = new Position();
  const x = new Position();
  for (const s of ['e4', 'e5', 'Nf3', 'Nc6']) x.move(s);
  for (const s of ['Nf3', 'Nc6', 'e4', 'e5']) b.move(s);
  assert.notEqual(x.fen(), b.fen());
  assert.equal(x.key(), b.key());
  assert.equal(b.fen().split(' ')[3], 'e6');
  assert.equal(b.key().split(' ')[3], '-');
  // A pawn stands next to the pushed pawn and may take: the square is part of the key.
  const c = new Position();
  for (const s of ['e4', 'a6', 'e5', 'd5']) c.move(s);
  assert.equal(c.key().split(' ')[3], 'd6');
  assert.equal(c.history().at(-1).keyAfter, c.key());
  // key() is the first four fields of fen() otherwise.
  assert.equal(new Position(KIWI).key(), KIWI.split(' ').slice(0, 4).join(' '));
  assert.equal(new Position(KIWI).key().split(' ').length, 4);
});

test('castling moves and rights', () => {
  const fen = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';
  let p = new Position(fen);
  const k = p.move('O-O');
  assert.equal(k.flags, 'k');
  assert.equal(k.uci, 'e1g1');
  assert.equal(k.piece, 'k');
  assert.equal(p.fen(), 'r3k2r/8/8/8/8/8/8/R4RK1 b kq - 1 1');
  const q = p.move('O-O-O');
  assert.equal(q.flags, 'q');
  assert.equal(q.uci, 'e8c8');
  assert.equal(p.fen(), '2kr3r/8/8/8/8/8/8/R4RK1 w - - 2 2');
  p.undo();
  p.undo();
  assert.equal(p.fen(), fen);
  assert.equal(p.kingSquare('w'), 'e1');
  assert.deepEqual(p.get('h1'), { color: 'w', type: 'r' });
  assert.equal(p.get('f1'), null);
  // Castling via the object form gives the same move.
  assert.equal(p.clone().move({ from: 'e1', to: 'c1' }).san, 'O-O-O');

  // King move loses both rights, rook move one.
  p = new Position(fen);
  p.move('Ke2');
  assert.equal(p.fen().split(' ')[2], 'kq');
  p = new Position(fen);
  p.move('Rh2');
  assert.equal(p.fen().split(' ')[2], 'Qkq');
  p.move('Ra7');
  assert.equal(p.fen().split(' ')[2], 'Qk');
  p.move('Rh1');
  assert.equal(p.fen().split(' ')[2], 'Qk', 'moving the rook back does not restore the right');
  assert.equal(p.move('Kd8') && p.move('O-O'), null);

  // Rook captured on its home square: the right is gone even if another rook arrives.
  p = new Position('r3k2r/8/8/8/8/8/6b1/R3K2R b KQkq - 0 1');
  assert.equal(p.move('Bxh1').captured, 'r');
  assert.equal(p.fen().split(' ')[2], 'Qkq');
  assert.equal(sans(p).includes('O-O'), false);
  assert.equal(sans(p).includes('O-O-O'), true);
  p = new Position('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  assert.equal(p.move('Rxh8+').san, 'Rxh8+');
  assert.equal(p.fen().split(' ')[2], 'Qq');
  p = new Position('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  p.move('Rxa8+');
  assert.equal(p.fen().split(' ')[2], 'Kk');
});

test('no castling out of, through or into check', () => {
  // Out of check.
  let p = new Position('4k3/8/8/8/8/8/4r3/R3K2R w KQ - 0 1');
  assert.ok(p.inCheck());
  assert.equal(sans(p).some((s) => s.startsWith('O-O')), false);
  assert.equal(p.move('O-O'), null);
  assert.equal(p.move('e1g1'), null);
  // Through check on f1: no king side, queen side is fine.
  p = new Position('4k3/8/8/8/8/8/5r2/R3K2R w KQ - 0 1');
  assert.equal(sans(p).includes('O-O'), false);
  assert.equal(sans(p).includes('O-O-O'), true);
  // Through check on d1: no queen side.
  p = new Position('4k3/8/8/8/8/8/3r4/R3K2R w KQ - 0 1');
  assert.equal(sans(p).includes('O-O'), true);
  assert.equal(sans(p).includes('O-O-O'), false);
  // Into check on g1 / c1.
  p = new Position('4k3/8/8/8/8/8/6r1/R3K2R w KQ - 0 1');
  assert.equal(sans(p).includes('O-O'), false);
  p = new Position('4k3/8/8/8/8/8/2r5/R3K2R w KQ - 0 1');
  assert.equal(sans(p).includes('O-O-O'), false);
  // Only b1 attacked, or the rook attacked: castling is still legal.
  p = new Position('4k3/8/8/8/8/8/1r6/R3K2R w KQ - 0 1');
  assert.equal(sans(p).includes('O-O-O'), true);
  p = new Position('4k3/8/8/8/8/8/7r/R3K2R w KQ - 0 1');
  assert.equal(sans(p).includes('O-O'), true);
  // Pieces in the way.
  p = new Position();
  assert.equal(p.move('O-O'), null);
  p = new Position('4k3/8/8/8/8/8/8/RN2K1NR w KQ - 0 1');
  assert.equal(sans(p).some((s) => s.startsWith('O-O')), false);
  // No right, no castling.
  p = new Position('4k3/8/8/8/8/8/8/R3K2R w - - 0 1');
  assert.equal(sans(p).some((s) => s.startsWith('O-O')), false);
  // Black, and castling that gives check.
  p = new Position('r3k2r/8/8/8/8/8/8/3K4 b kq - 0 1');
  assert.equal(p.move('O-O-O').san, 'O-O-O+');
  p = new Position('r3k2r/8/8/8/8/8/8/5K2 b kq - 0 1');
  assert.equal(p.move('0-0').san, 'O-O+');
});

test('promotion', () => {
  const fen = '3r1n2/4P1k1/8/8/8/8/8/4K3 w - - 0 1';
  const p = new Position(fen);
  const e7 = p.moves({ square: 'e7' });
  assert.equal(e7.length, 12);
  assert.ok(e7.every((m) => m.promotion && m.flags.includes('p')));
  assert.deepEqual(e7.map((m) => m.san).sort(), [
    'e8=B', 'e8=N+', 'e8=Q', 'e8=R',
    'exd8=B', 'exd8=N', 'exd8=Q', 'exd8=R',
    'exf8=B+', 'exf8=N', 'exf8=Q+', 'exf8=R',
  ].sort());
  // Without a promotion piece the move is not legal.
  assert.equal(p.move({ from: 'e7', to: 'e8' }), null);
  assert.equal(p.move('e8'), null);
  assert.equal(p.move('e7e8'), null);
  assert.equal(p.move('exd8'), null);
  assert.equal(p.move({ from: 'e7', to: 'e8', promotion: 'k' }), null);
  assert.equal(p.move({ from: 'e7', to: 'e8', promotion: 'p' }), null);
  assert.equal(p.fen(), fen);
  const m = p.move({ from: 'e7', to: 'd8', promotion: 'N' });
  assert.equal(m.san, 'exd8=N');
  assert.equal(m.uci, 'e7d8n');
  assert.equal(m.flags, 'cp');
  assert.equal(m.captured, 'r');
  assert.equal(m.piece, 'p');
  assert.deepEqual(p.get('d8'), { color: 'w', type: 'n' });
  assert.equal(p.undo().san, 'exd8=N');
  assert.equal(p.fen(), fen);
  assert.deepEqual(p.get('e7'), { color: 'w', type: 'p' });
  assert.deepEqual(p.get('d8'), { color: 'b', type: 'r' });

  // Promotion with check, with mate, and under-promotion with check.
  assert.equal(new Position('8/4P1k1/8/8/8/8/8/4K3 w - - 0 1').move('e8=N').san, 'e8=N+');
  assert.equal(new Position('7k/4P3/8/8/8/8/8/4K3 w - - 0 1').move('e8=Q').san, 'e8=Q+');
  assert.equal(new Position('7k/4P1pp/8/8/8/8/8/4K3 w - - 0 1').move('e8=R').san, 'e8=R#');
  // Black promotes on the first rank.
  const b = new Position('4k3/8/8/8/8/8/p7/4K2R b K - 0 1');
  assert.equal(b.move('a1=Q+').san, 'a1=Q+');
  assert.equal(b.fen(), '4k3/8/8/8/8/8/8/q3K2R w K - 0 2');
});

test('checkmate, stalemate and draws', () => {
  let p = new Position();
  for (const s of ['f3', 'e5', 'g4']) p.move(s);
  const mate = p.move('Qh4');
  assert.equal(mate.san, 'Qh4#');
  assert.ok(p.inCheck() && p.isCheckmate() && p.isGameOver());
  assert.equal(p.isStalemate(), false);
  assert.equal(p.isDraw(), false);
  assert.deepEqual(p.moves(), []);
  assert.equal(p.perft(1), 0);

  p = new Position('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  assert.ok(p.isStalemate() && p.isDraw() && p.isGameOver());
  assert.equal(p.inCheck(), false);
  assert.equal(p.isCheckmate(), false);
  assert.deepEqual(p.moves(), []);

  // Check that is not mate.
  p = new Position('4k3/8/8/8/8/8/4q3/4K3 w - - 0 1');
  assert.ok(p.inCheck());
  assert.equal(p.isCheckmate(), false);
  assert.deepEqual(sans(p), ['Kxe2']);
  // Double check: only the king may move.
  p = new Position('4r1k1/8/8/8/8/5n2/6P1/R3K2R w KQ - 0 1');
  assert.ok(p.inCheck());
  assert.ok(p.moves().length > 0 && p.moves().every((m) => m.piece === 'k' && !/[kq]/.test(m.flags)));
  // Back-rank mate and smothered mate suffixes.
  assert.equal(new Position('6k1/5ppp/8/8/8/8/8/R3K3 w Q - 0 1').move('Ra8').san, 'Ra8#');
  assert.equal(new Position('6rk/6pp/8/6N1/8/8/8/4K3 w - - 0 1').move('Nf7').san, 'Nf7#');

  const insufficient = [
    '4k3/8/8/8/8/8/8/4K3 w - - 0 1',
    '4k3/8/8/8/8/8/8/4KN2 w - - 0 1',
    '4k3/8/8/8/8/8/8/4KB2 w - - 0 1',
    '4kb2/8/8/8/8/8/8/4K3 w - - 0 1',
    '4k1b1/8/8/8/8/8/8/4KB2 w - - 0 1', // bishops on the same colour
  ];
  for (const fen of insufficient) {
    const q = new Position(fen);
    assert.ok(q.isInsufficientMaterial(), fen);
    assert.ok(q.isDraw() && q.isGameOver(), fen);
  }
  const sufficient = [
    START_FEN,
    '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1',
    '4k3/8/8/8/8/8/8/4KR2 w - - 0 1',
    '4k3/8/8/8/8/8/8/3QK3 w - - 0 1',
    '4k3/8/8/8/8/8/8/3NKN2 w - - 0 1',
    '4kn2/8/8/8/8/8/8/4KN2 w - - 0 1',
    '4kb2/8/8/8/8/8/8/4KB2 w - - 0 1', // bishops on opposite colours
    '4k3/8/8/8/8/8/8/3BKN2 w - - 0 1',
  ];
  for (const fen of sufficient) {
    const q = new Position(fen);
    assert.equal(q.isInsufficientMaterial(), false, fen);
    assert.equal(q.isDraw(), false, fen);
  }

  // Fifty-move rule.
  assert.equal(new Position('4k3/8/8/8/8/8/8/R3K3 w - - 99 80').isDraw(), false);
  p = new Position('4k3/8/8/8/8/8/8/R3K3 w - - 99 80');
  p.move('Ra2');
  assert.equal(p.fen().split(' ')[4], '100');
  assert.ok(p.isDraw() && p.isGameOver());

  // Threefold repetition inside one object.
  p = new Position();
  for (let i = 0; i < 2; i++) for (const s of ['Nf3', 'Nf6', 'Ng1', 'Ng8']) {
    assert.equal(p.isDraw(), false);
    p.move(s);
  }
  assert.ok(p.isDraw() && p.isGameOver());
  p.undo();
  assert.equal(p.isDraw(), false);
});

test('a real game in SAN (Morphy, Paris 1858)', () => {
  const game = ('e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 ' +
    'Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#').split(' ');
  const p = new Position();
  for (const san of game) {
    const m = p.move(san);
    assert.ok(m, san);
    assert.equal(m.san, san);
  }
  assert.equal(p.fen(), '1n1Rkb1r/p4ppp/4q3/4p1B1/4P3/8/PPP2PPP/2K5 b k - 1 17');
  assert.ok(p.isCheckmate() && p.isGameOver());
  assert.equal(p.kingSquare('w'), 'c1');
});

test('clocks and undo', () => {
  const p = new Position();
  const fens = [p.fen()];
  for (const s of ['Nf3', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'd4', 'O-O', 'Bf4', 'd5', 'cxd5', 'Nxd5']) {
    assert.ok(p.move(s), s);
    fens.push(p.fen());
  }
  assert.equal(p.fen(), 'rnbq1rk1/ppp1ppbp/6p1/3n4/3P1B2/2N2N2/PP2PPPP/R2QKB1R w KQ - 0 7');
  assert.equal(fens[2], 'rnbqkb1r/pppppppp/5n2/8/8/5N2/PPPPPPPP/RNBQKB1R w KQkq - 2 2');
  assert.equal(fens[3], 'rnbqkb1r/pppppppp/5n2/8/2P5/5N2/PP1PPPPP/RNBQKB1R b KQkq c3 0 2');
  assert.equal(p.history().length, 12);
  for (let i = fens.length - 2; i >= 0; i--) {
    assert.ok(p.undo());
    assert.equal(p.fen(), fens[i]);
  }
  assert.equal(p.undo(), null);
  assert.equal(p.fen(), START_FEN);
  assert.deepEqual(p.history(), []);
});

test('clone is independent', () => {
  const p = new Position();
  p.move('e4');
  const c = p.clone();
  assert.equal(c.fen(), p.fen());
  assert.equal(c.key(), p.key());
  c.move('e5');
  assert.equal(p.fen(), 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1');
  assert.equal(p.history().length, 1);
  p.move('c5');
  assert.equal(c.fen(), 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2');
  assert.deepEqual(c.pieces().e5, 'bP');
  assert.equal(p.pieces().e5, undefined);
});
