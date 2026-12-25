import test from 'node:test';
import assert from 'node:assert/strict';
import { STARTERS } from '../starter.js';
import { parsePgn } from '../pgn.js';

// model.js is optional for this test: the tree checks below do not need it.
let buildIndex = null;
try { ({ buildIndex } = await import('../model.js')); } catch { /* not available */ }

const IDS = ['w-italian', 'w-ruy-lopez', 'w-queens-gambit', 'w-london',
  'b-e5', 'b-caro-kann', 'b-french', 'b-sicilian',
  'b-qgd', 'b-kings-indian', 'b-slav'];

// Every node of the tree, root included.
function allNodes(root) {
  const out = [];
  const stack = [root];
  while (stack.length) {
    const n = stack.pop();
    out.push(n);
    for (const c of n.children) stack.push(c);
  }
  return out;
}

// Side to move in the position a node stands for.
function turnAt(node) {
  if (node.parent) return node.color === 'w' ? 'b' : 'w';
  return node.fen.split(' ')[1];
}

function lineOf(node) {
  const sans = [];
  for (let n = node; n && n.parent; n = n.parent) sans.unshift(n.san);
  return sans.join(' ') || '(start)';
}

test('the list has the expected entries with unique ids', () => {
  const ids = STARTERS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, 'duplicate ids');
  assert.deepEqual([...ids].sort(), [...IDS].sort());
});

for (const s of STARTERS) {
  test(`${s.id}: fields`, () => {
    assert.ok(typeof s.name === 'string' && s.name.length > 0, 'name');
    assert.ok(s.color === 'w' || s.color === 'b', `colour is ${s.color}`);
    assert.ok(typeof s.description === 'string' && s.description.length > 0, 'description');
    assert.ok(s.description.length <= 110, `description has ${s.description.length} characters`);
    assert.ok(typeof s.pgn === 'string' && s.pgn.length > 0, 'pgn');
    assert.ok(/^[\x20-\x7e\n]*$/.test(s.pgn), 'pgn must be plain ASCII');
    assert.ok(!s.pgn.includes('\\'), 'no backslashes in the pgn');
  });

  test(`${s.id}: parses as one clean game`, () => {
    const games = parsePgn(s.pgn);
    assert.equal(games.length, 1, 'exactly one game per entry');
    const game = games[0];
    assert.deepEqual(game.errors, [], 'parse errors');
    assert.ok(game.root.children.length > 0, 'no moves');
    assert.equal(game.headers.Event, s.name);
    assert.equal(game.headers.White, s.color === 'w' ? 'Repertoire' : 'Opponent');
    assert.equal(game.headers.Black, s.color === 'b' ? 'Repertoire' : 'Opponent');
    assert.equal(game.headers.Result, '*');
  });

  test(`${s.id}: the user's side never branches, also across transpositions`, () => {
    const [game] = parsePgn(s.pgn);
    const nodes = allNodes(game.root);
    const byKey = new Map();   // position key -> Map(san -> line)
    let userMoves = 0;
    let leaves = 0;
    for (const n of nodes) {
      if (n.children.length === 0) leaves++;
      if (n.parent) {
        assert.ok(n.comment.length <= 130, `comment too long after ${lineOf(n)}`);
        assert.ok(!/[{}]/.test(n.comment), `brace in comment after ${lineOf(n)}`);
      }
      if (turnAt(n) !== s.color) continue;
      assert.ok(n.children.length <= 1,
        `user has ${n.children.length} moves after ${lineOf(n)}: ${n.children.map((c) => c.san).join(', ')}`);
      if (n.children.length === 0) continue;
      userMoves++;
      if (!byKey.has(n.key)) byKey.set(n.key, new Map());
      byKey.get(n.key).set(n.children[0].san, lineOf(n));
    }
    for (const [key, sans] of byKey) {
      assert.equal(sans.size, 1,
        `different user moves in the same position (${key}): ` +
        [...sans].map(([san, line]) => `${san} after ${line}`).join(' / '));
    }
    assert.ok(leaves >= 4, `only ${leaves} lines`);
    assert.ok(userMoves >= 20, `only ${userMoves} user moves`);
  });

  test(`${s.id}: a comment that claims a transposition stands on a position reached twice`, () => {
    const [game] = parsePgn(s.pgn);
    const nodes = allNodes(game.root);
    const count = new Map();
    for (const n of nodes) count.set(n.key, (count.get(n.key) || 0) + 1);
    for (const n of nodes) {
      if (!n.parent || !/\bBack in\b|same position|\b(line|Najdorf) again\b/.test(n.comment)) continue;
      assert.ok(count.get(n.key) >= 2,
        `"${n.comment}" after ${lineOf(n)}, but no other line reaches this position`);
    }
  });

  test(`${s.id}: every card has exactly one answer`, { skip: !buildIndex && 'model.js not available' }, () => {
    const chapter = { id: `starter-${s.id}`, name: s.name, color: s.color, pgn: s.pgn,
      enabled: true, created: 0, source: 'starter', starterId: s.id };
    const index = buildIndex(chapter);
    assert.deepEqual(index.errors, [], 'index errors');
    assert.equal(index.color, s.color);
    assert.ok(index.cards.size > 0, 'no cards');
    assert.ok(index.lines.length >= 4, `only ${index.lines.length} lines`);
    for (const card of index.cards.values()) {
      assert.equal(card.answers.length, 1,
        `card ${card.keyBefore} has answers ${card.answers.map((a) => a.san).join(', ')}`);
    }
  });
}
