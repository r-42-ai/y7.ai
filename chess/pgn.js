// PGN text <-> move tree. No DOM.
import { Position, START_FEN } from './rules.js';

const NAG_GLYPH = ['', '!', '?', '!!', '??', '!?', '?!'];
const GLYPH_NAG = { '!': 1, '?': 2, '!!': 3, '??': 4, '!?': 5, '?!': 6 };
const RESULTS = new Set(['1-0', '0-1', '1/2-1/2', '*']);
const ROSTER = ['Event', 'Site', 'Date', 'Round', 'White', 'Black', 'Result'];
const MAX_DEPTH = 200;

let seq = 0;
const nextId = () => 'n' + (++seq).toString(36);

export function nagSymbol(n) {
  return NAG_GLYPH[n] || '';
}

// ---------- tree ----------

function makeRoot(fen) {
  const pos = new Position(fen);
  return {
    id: nextId(), parent: null, children: [],
    san: null, uci: null, from: null, to: null, promotion: null, color: null,
    ply: 0, fen: pos.fen(), key: pos.key(), comment: '', nags: [],
  };
}

// pos must stand at `node`; it is advanced when the move is legal.
function play(node, pos, m) {
  const mv = pos.move(m);
  if (!mv) return null;
  for (const c of node.children) if (c.uci === mv.uci) return c;
  const child = {
    id: nextId(), parent: node, children: [],
    san: mv.san, uci: mv.uci, from: mv.from, to: mv.to,
    promotion: mv.promotion || null, color: mv.color,
    ply: node.ply + 1,
    fen: mv.fenAfter || pos.fen(), key: mv.keyAfter || pos.key(),
    comment: '', nags: [],
  };
  node.children.push(child);
  return child;
}

export function newGame(headers = {}, fen = START_FEN) {
  const root = makeRoot(fen || START_FEN);
  const h = { ...headers };
  if (root.fen !== START_FEN) {
    h.SetUp = '1';
    h.FEN = root.fen;
  } else {
    delete h.SetUp;
    delete h.FEN;
  }
  return { headers: h, root, errors: [] };
}

export function addMove(node, sanOrMove) {
  if (!node || sanOrMove == null) return null;
  let m = sanOrMove;
  if (typeof m !== 'string') {
    if (!m.from || !m.to) return null;
    m = m.promotion ? { from: m.from, to: m.to, promotion: m.promotion } : { from: m.from, to: m.to };
  }
  let pos;
  try {
    pos = new Position(node.fen);
  } catch {
    return null;
  }
  return play(node, pos, m);
}

export function removeNode(node) {
  const parent = node && node.parent;
  if (!parent) return null;
  const i = parent.children.indexOf(node);
  if (i >= 0) parent.children.splice(i, 1);
  node.parent = null;
  return parent;
}

export function promoteNode(node) {
  const parent = node && node.parent;
  if (!parent) return node;
  const i = parent.children.indexOf(node);
  if (i > 0) {
    parent.children.splice(i, 1);
    parent.children.unshift(node);
  }
  return node;
}

export function pathTo(node) {
  const out = [];
  for (let n = node; n && n.parent; n = n.parent) out.push(n);
  return out.reverse();
}

export function positionAt(node) {
  return new Position(node.fen);
}

export function walk(root, fn) {
  const stack = [];
  for (let i = root.children.length - 1; i >= 0; i--) stack.push(root.children[i]);
  while (stack.length) {
    const node = stack.pop();
    const kids = node.children.slice();
    fn(node);
    for (let i = kids.length - 1; i >= 0; i--) stack.push(kids[i]);
  }
}

export function mainLine(root) {
  const out = [];
  for (let n = root.children[0]; n; n = n.children[0]) out.push(n);
  return out;
}

// ---------- tokenizer ----------

const HEADER_RE = /\[\s*([A-Za-z0-9_]+)\s*"((?:\\.|[^"\\\r\n])*)"\s*\]/y;
// Fallback for sloppy exports: odd tag names, unescaped quotes inside the value.
const LOOSE_HEADER_RE = /\[[ \t]*([^\s"\[\]{}()]+)[ \t]*"([^\r\n]*)"[ \t]*\]/y;
const COMMAND_RE = /\[%[^\]\r\n]*\]/y;
const RESULT_RE = /(?:1-0|0-1|1\/2-1\/2|½-½)(?![\w/-])/y;
const ZERO_CASTLE_RE = /(0-0-0|0-0)([+#]?)([!?]*)/y;
const NUMBER_RE = /\d+/y;
const NAG_RE = /\$(\d+)/y;
const GLYPH_RE = /[!?]+/y;
const EP_RE = /e\.\s?p\.?/y;
const MOVE_RE = /([A-Za-z][A-Za-z0-9=:+#@-]*)([!?]*)/y;

function cleanComment(raw) {
  return raw.replace(/\[%[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
}

// An evaluation sign glued to a move ("Bb5+-", "Nf3=") is not part of the move.
function stripEval(san) {
  return san.length > 2 ? san.replace(/(?:\+-|-\+|\+=|=\+|=|-)$/, '') : san;
}

function glyphNags(glyph) {
  if (!glyph) return [];
  const two = glyph.slice(0, 2);
  if (GLYPH_NAG[two]) return [GLYPH_NAG[two]];
  return [GLYPH_NAG[glyph[0]]];
}

function lineEnd(text, i) {
  let j = i;
  while (j < text.length && text[j] !== '\n' && text[j] !== '\r') j++;
  return j;
}

// Tokens: {t:'h',name,value} {t:'c',text} {t:'n',nag} {t:'('} {t:')'} {t:'r',value}
//         {t:'m',text,nags}. Move numbers and unknown characters are dropped.
function tokenize(text) {
  const out = [];
  const n = text.length;
  let i = 0;
  while (i < n) {
    const ch = text[i];
    if (ch <= ' ' || ch === '\u00a0' || ch === '\ufeff') { i++; continue; }
    if (ch === '%' && (i === 0 || text[i - 1] === '\n' || text[i - 1] === '\r')) {
      i = lineEnd(text, i);
      continue;
    }
    if (ch === '{') {
      const end = text.indexOf('}', i + 1);
      const raw = end < 0 ? text.slice(i + 1) : text.slice(i + 1, end);
      i = end < 0 ? n : end + 1;
      out.push({ t: 'c', text: cleanComment(raw) });
      continue;
    }
    if (ch === ';') {
      const end = lineEnd(text, i);
      out.push({ t: 'c', text: cleanComment(text.slice(i + 1, end)) });
      i = end;
      continue;
    }
    if (ch === '[') {
      HEADER_RE.lastIndex = i;
      const m = HEADER_RE.exec(text);
      if (m) {
        out.push({ t: 'h', name: m[1], value: m[2].replace(/\\(.)/g, '$1') });
        i = HEADER_RE.lastIndex;
        continue;
      }
      // A [%clk …] command that lost its braces must not be read as a move.
      COMMAND_RE.lastIndex = i;
      if (COMMAND_RE.exec(text)) { i = COMMAND_RE.lastIndex; continue; }
      LOOSE_HEADER_RE.lastIndex = i;
      const loose = LOOSE_HEADER_RE.exec(text);
      if (loose) {
        out.push({
          t: 'h',
          name: loose[1].replace(/[^A-Za-z0-9_]/g, '_'),
          value: loose[2].replace(/\\(.)/g, '$1'),
        });
        i = LOOSE_HEADER_RE.lastIndex;
      } else {
        i++;
      }
      continue;
    }
    if (ch === '(' || ch === ')') { out.push({ t: ch }); i++; continue; }
    if (ch === '*') { out.push({ t: 'r', value: '*' }); i++; continue; }
    if (ch === '$') {
      NAG_RE.lastIndex = i;
      const m = NAG_RE.exec(text);
      if (m) {
        out.push({ t: 'n', nag: Number(m[1]) });
        i = NAG_RE.lastIndex;
      } else {
        i++;
      }
      continue;
    }
    if (ch === '!' || ch === '?') {
      GLYPH_RE.lastIndex = i;
      const m = GLYPH_RE.exec(text);
      for (const nag of glyphNags(m[0])) out.push({ t: 'n', nag });
      i = GLYPH_RE.lastIndex;
      continue;
    }
    if ((ch >= '0' && ch <= '9') || ch === '½') {
      RESULT_RE.lastIndex = i;
      let m = RESULT_RE.exec(text);
      if (m) {
        out.push({ t: 'r', value: m[0] === '½-½' ? '1/2-1/2' : m[0] });
        i = RESULT_RE.lastIndex;
        continue;
      }
      ZERO_CASTLE_RE.lastIndex = i;
      m = ZERO_CASTLE_RE.exec(text);
      if (m) {
        out.push({ t: 'm', text: (m[1] === '0-0' ? 'O-O' : 'O-O-O') + m[2], nags: glyphNags(m[3]) });
        i = ZERO_CASTLE_RE.lastIndex;
        continue;
      }
      if (text.startsWith('0000', i)) { out.push({ t: 'm', text: '0000', nags: [] }); i += 4; continue; }
      NUMBER_RE.lastIndex = i;
      m = NUMBER_RE.exec(text);
      i = m ? NUMBER_RE.lastIndex : i + 1;
      continue;
    }
    if (ch === '-' && text[i + 1] === '-') { out.push({ t: 'm', text: '--', nags: [] }); i += 2; continue; }
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      EP_RE.lastIndex = i;
      if (ch === 'e' && EP_RE.exec(text)) { i = EP_RE.lastIndex; continue; }
      MOVE_RE.lastIndex = i;
      const m = MOVE_RE.exec(text);
      i = MOVE_RE.lastIndex;
      // Text annotations some editors write between moves: novelty, diagram.
      if (m[1] === 'N' || m[1] === 'TN' || m[1] === 'D') {
        if (m[1] !== 'D') out.push({ t: 'n', nag: 146 });
        continue;
      }
      if (m[1] === 'ep') continue;
      let san = m[1];
      // "exd6e.p." and "exd6ep" written without a space
      if (/\de$/.test(san) && text.startsWith('.p', i)) {
        san = san.slice(0, -1);
        i += text[i + 2] === '.' ? 3 : 2;
      } else if (/\dep$/.test(san)) {
        san = san.slice(0, -2);
      }
      out.push({ t: 'm', text: stripEval(san), nags: glyphNags(m[2]) });
      continue;
    }
    // Figurine notation: the piece symbol stands for its letter.
    if (ch >= '\u2654' && ch <= '\u265f') {
      const letter = 'KQRBN'[(ch.charCodeAt(0) - 0x2654) % 6] || '';
      MOVE_RE.lastIndex = i + 1;
      const m = MOVE_RE.exec(text);
      if (m) {
        out.push({ t: 'm', text: stripEval(letter + m[1]), nags: glyphNags(m[2]) });
        i = MOVE_RE.lastIndex;
      } else {
        i++;
      }
      continue;
    }
    i++;
  }
  return out;
}

// ---------- parser ----------

function joinText(a, b) {
  return a ? (b ? a + ' ' + b : a) : b;
}

function addNag(node, nag) {
  if (Number.isFinite(nag) && !node.nags.includes(nag)) node.nags.push(nag);
}

// Skips the rest of the current line of play: up to and including its ')' in a
// variation, up to (not including) the result or the next header on the main line.
function skipLine(st, depth) {
  const toks = st.toks;
  let nest = 0;
  while (st.i < toks.length) {
    const t = toks[st.i].t;
    if (t === 'h') return;
    if (t === '(') nest++;
    else if (t === ')') {
      if (nest > 0) nest--;
      else if (depth > 0) { st.i++; return; }
    } else if (t === 'r' && depth === 0 && nest === 0) return;
    st.i++;
  }
}

// Reads one line of play starting at `start`. Returns after its ')' in a variation;
// on the main line it stops in front of the result token or the next header.
function parseLine(st, start, depth) {
  const toks = st.toks;
  let cur = start;
  let pos = null;      // Position standing at cur, created when first needed
  let moved = false;
  let pending = '';    // comment before the first move of a variation
  while (st.i < toks.length) {
    const tk = toks[st.i];
    switch (tk.t) {
      case 'h':
        return;
      case 'r':
        if (depth === 0) return;
        st.i++;
        break;
      case ')':
        st.i++;
        if (depth > 0) return;
        break;
      case '(':
        st.i++;
        if (depth >= MAX_DEPTH) skipLine(st, depth + 1);
        else parseLine(st, moved ? cur.parent : cur, depth + 1);
        break;
      case 'c':
        st.i++;
        if (!tk.text) break;
        if (depth > 0 && !moved) pending = joinText(pending, tk.text);
        else cur.comment = joinText(cur.comment, tk.text);
        break;
      case 'n':
        st.i++;
        if (moved) addNag(cur, tk.nag);
        break;
      default: {
        st.i++;
        if (!pos) pos = new Position(cur.fen);
        const child = play(cur, pos, tk.text);
        if (!child) {
          const parts = cur.fen.split(' ');
          const num = (parts[5] || '1') + (parts[1] === 'b' ? '...' : '');
          st.game.errors.push(`Game ${st.number}, move ${num} "${tk.text.slice(0, 24)}": not legal here`);
          skipLine(st, depth);
          return;
        }
        cur = child;
        moved = true;
        if (pending) { cur.comment = joinText(pending, cur.comment); pending = ''; }
        for (const nag of tk.nags) addNag(cur, nag);
      }
    }
  }
}

function parseOne(st, number) {
  const toks = st.toks;
  const headers = {};
  while (st.i < toks.length && toks[st.i].t === 'h') {
    headers[toks[st.i].name] = toks[st.i].value;
    st.i++;
  }
  const errors = [];
  let root = null;
  if (headers.FEN) {
    try {
      root = makeRoot(headers.FEN.trim());
    } catch {
      errors.push(`Game ${number}: the FEN in the header is not valid, the normal start position is used`);
    }
  }
  if (!root) root = makeRoot(START_FEN);
  if (root.fen !== START_FEN) {
    headers.SetUp = '1';
    headers.FEN = root.fen;
  } else {
    delete headers.SetUp;
    delete headers.FEN;
  }
  const game = { headers, root, errors };
  st.game = game;
  st.number = number;
  parseLine(st, root, 0);
  if (st.i < toks.length && toks[st.i].t === 'r') {
    const value = toks[st.i].value;
    if (value !== '*' && !headers.Result) headers.Result = value;
    st.i++;
  }
  return game;
}

export function parsePgn(text) {
  const games = [];
  let firstEmpty = null;
  try {
    const st = { toks: tokenize(typeof text === 'string' ? text : String(text ?? '')), i: 0, game: null, number: 0 };
    while (st.i < st.toks.length) {
      const before = st.i;
      const game = parseOne(st, games.length + 1);
      if (st.i === before) st.i++;
      if (game.root.children.length) games.push(game);
      else if (!firstEmpty) firstEmpty = game;
    }
  } catch (e) {
    const msg = 'The PGN could not be read completely' + (e && e.message ? ` (${e.message})` : '');
    if (games.length) games[games.length - 1].errors.push(msg);
    else {
      if (!firstEmpty) firstEmpty = { headers: {}, root: makeRoot(START_FEN), errors: [] };
      firstEmpty.errors.push(msg);
    }
  }
  if (!games.length && firstEmpty) games.push(firstEmpty);
  return games;
}

// ---------- writer ----------

class Words {
  constructor() { this.list = []; this.prefix = ''; }
  push(word) { this.list.push(this.prefix + word); this.prefix = ''; }
  open() { this.prefix += '('; }
  close() {
    if (this.prefix) this.prefix = this.prefix.slice(0, -1);
    else if (this.list.length) this.list[this.list.length - 1] += ')';
  }
  // Returns true when something was written.
  comment(text) {
    // Only '}' would end the comment early. An opening brace alone is legal PGN
    // and is kept, so a parsed comment is written back unchanged.
    let clean = String(text || '');
    if (clean.includes('}')) clean = clean.replace(/\{/g, '(').replace(/\}/g, ')');
    clean = clean.replace(/\s+/g, ' ').trim();
    if (!clean) return false;
    const parts = clean.split(' ');
    parts[0] = '{' + parts[0];
    parts[parts.length - 1] += '}';
    for (const p of parts) this.push(p);
    return true;
  }
  wrap(width = 80) {
    const lines = [];
    let line = '';
    for (const w of this.list) {
      if (!line) line = w;
      else if (line.length + 1 + w.length <= width) line += ' ' + w;
      else { lines.push(line); line = w; }
    }
    if (line) lines.push(line);
    return lines.join('\n');
  }
}

// Writes one move; returns true when the next move needs its number repeated.
function emitMove(node, w, needNumber) {
  const parts = node.parent.fen.split(' ');
  const num = parts[5] || String(Math.floor((node.ply + 1) / 2) || 1);
  if (node.color === 'w') w.push(num + '.');
  else if (needNumber) w.push(num + '...');
  w.push(node.san);
  for (const nag of node.nags) w.push('$' + nag);
  return w.comment(node.comment);
}

function emitLine(parent, w, needNumber, depth) {
  let cur = parent;
  let need = needNumber;
  while (cur.children.length) {
    const main = cur.children[0];
    need = emitMove(main, w, need);
    for (let i = 1; i < cur.children.length; i++) {
      const v = cur.children[i];
      w.open();
      const n2 = emitMove(v, w, true);
      if (depth < 2000) emitLine(v, w, n2, depth + 1);
      w.close();
      need = true;
    }
    cur = main;
  }
}

function headerValue(v) {
  return String(v ?? '').replace(/[\r\n]+/g, ' ').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

function gameToPgn(game) {
  const h = { ...(game.headers || {}) };
  delete h.SetUp;
  delete h.FEN;
  const names = [...ROSTER.filter((k) => k in h), ...Object.keys(h).filter((k) => !ROSTER.includes(k))];
  const head = [];
  for (const k of names) {
    if (/^[A-Za-z0-9_]+$/.test(k)) head.push(`[${k} "${headerValue(h[k])}"]`);
  }
  if (game.root.fen !== START_FEN) head.push('[SetUp "1"]', `[FEN "${game.root.fen}"]`);
  const w = new Words();
  w.comment(game.root.comment);
  emitLine(game.root, w, true, 0);
  w.push(RESULTS.has(h.Result) ? h.Result : '*');
  return (head.length ? head.join('\n') + '\n\n' : '') + w.wrap(80) + '\n';
}

export function toPgn(games) {
  const list = (Array.isArray(games) ? games : [games]).filter((g) => g && g.root);
  return list.map(gameToPgn).join('\n');
}
