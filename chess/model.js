// Repertoire logic shared by the views. No DOM.
import { parsePgn } from './pgn.js';
import { isDue } from './srs.js';

// chapter id -> { pgn, games, errors, indexes: { w?: Index, b?: Index } }
const memo = new Map();

export function cardKey(color, positionKey) {
  return `${color}|${positionKey}`;
}

function entry(chapter) {
  const id = chapter && chapter.id != null ? String(chapter.id) : '';
  const pgn = chapter && typeof chapter.pgn === 'string' ? chapter.pgn : '';
  let e = memo.get(id);
  if (!e || e.pgn !== pgn) {
    const games = parsePgn(pgn);
    const errors = [];
    for (const g of games) errors.push(...g.errors);
    e = { pgn, games, errors, indexes: {} };
    memo.set(id, e);
  }
  return e;
}

export function loadChapter(chapter) {
  const e = entry(chapter);
  return { chapter, games: e.games, errors: e.errors };
}

function pathOf(node) {
  const out = [];
  for (let n = node; n.parent; n = n.parent) {
    out.push({
      san: n.san, uci: n.uci, from: n.from, to: n.to, promotion: n.promotion,
      color: n.color, fenAfter: n.fen,
    });
  }
  return out.reverse();
}

export function buildIndex(chapter) {
  const e = entry(chapter);
  const color = chapter && chapter.color === 'b' ? 'b' : 'w';
  if (e.indexes[color]) return e.indexes[color];

  const chapterId = chapter ? chapter.id : undefined;
  const cards = new Map();
  const mainLines = [];
  const otherLines = [];
  const moveOf = new Map();   // node -> line move, shared by the lines through it

  const lineMove = (node) => {
    let m = moveOf.get(node);
    if (!m) {
      const p = node.parent;
      m = {
        san: node.san, uci: node.uci, from: node.from, to: node.to, promotion: node.promotion,
        color: node.color, fenBefore: p.fen, fenAfter: node.fen, keyBefore: p.key,
        comment: node.comment, nags: node.nags.slice(),
        cardKey: node.color === color ? cardKey(color, p.key) : null,
      };
      moveOf.set(node, m);
    }
    return m;
  };

  const addCard = (node, startFen) => {
    const key = cardKey(color, node.key);
    let card = cards.get(key);
    if (!card) {
      card = {
        cardKey: key, chapterId, color, fenBefore: node.fen, keyBefore: node.key,
        answers: [], path: pathOf(node), startFen,
      };
      cards.set(key, card);
    } else if (node.ply < card.path.length) {
      card.path = pathOf(node);
      card.fenBefore = node.fen;
      card.startFen = startFen;
    }
    node.children.forEach((c, i) => {
      const a = card.answers.find((x) => x.uci === c.uci);
      if (!a) {
        card.answers.push({
          san: c.san, uci: c.uci, from: c.from, to: c.to, promotion: c.promotion,
          comment: c.comment, nags: c.nags.slice(), main: i === 0,
        });
      } else {
        if (i === 0) a.main = true;
        if (!a.comment && c.comment) a.comment = c.comment;
        for (const n of c.nags) if (!a.nags.includes(n)) a.nags.push(n);
      }
    });
  };

  for (const game of e.games) {
    const startFen = game.root.fen;
    let first = true;
    const stack = [game.root];
    while (stack.length) {
      const node = stack.pop();
      if (node.children.length) {
        const turn = node.parent ? (node.color === 'w' ? 'b' : 'w') : node.fen.split(' ')[1];
        if (turn === color) addCard(node, startFen);
        for (let i = node.children.length - 1; i >= 0; i--) stack.push(node.children[i]);
      } else if (node.parent) {
        const moves = [];
        for (let n = node; n.parent; n = n.parent) moves.push(lineMove(n));
        moves.reverse();
        (first ? mainLines : otherLines).push({ chapterId, moves, startFen });
        first = false;
      }
    }
  }
  for (const card of cards.values()) {
    card.answers.sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0));
  }

  const index = { chapterId, color, cards, lines: [...mainLines, ...otherLines], errors: e.errors };
  e.indexes[color] = index;
  return index;
}

export function summarize(state, now = Date.now()) {
  const cardState = (state && state.cards) || {};
  const total = { due: 0, fresh: 0, learned: 0, total: 0 };
  const seen = new Set();
  const chapters = [];
  const count = (bucket, card) => {
    bucket.total++;
    if (!card) bucket.fresh++;
    else {
      if (card.reps > 0) bucket.learned++;
      if (isDue(card, now)) bucket.due++;
    }
  };
  for (const ch of (state && state.chapters) || []) {
    const index = buildIndex(ch);
    const enabled = ch.enabled !== false;
    const row = {
      id: ch.id, name: ch.name, color: index.color, enabled,
      total: 0, learned: 0, due: 0, fresh: 0, errors: index.errors,
    };
    for (const key of index.cards.keys()) {
      const card = cardState[key];
      count(row, card);
      if (enabled && !seen.has(key)) {
        seen.add(key);
        count(total, card);
      }
    }
    chapters.push(row);
  }
  return { ...total, chapters };
}
