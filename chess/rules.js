// Chess rules: legal moves, SAN, FEN. No DOM. 0x88 board with make/unmake.

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const FILES = 'abcdefgh';

const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
const TYPE_CHARS = ' pnbrqk';
const F_CAPTURE = 1, F_EP = 2, F_KSIDE = 4, F_QSIDE = 8, F_PROMO = 16, F_BIG = 32;

const KNIGHT_STEPS = [-33, -31, -18, -14, 14, 18, 31, 33];
const BISHOP_STEPS = [-17, -15, 15, 17];
const ROOK_STEPS = [-16, -1, 1, 16];
const KING_STEPS = [-17, -16, -15, -1, 1, 15, 16, 17];
const PROMO_TYPES = [Q, R, B, N];

// Castling right bits: 1 = K, 2 = Q, 4 = k, 8 = q. A move from or to one of
// these squares removes the rights tied to it.
const CR_MASK = new Uint8Array(128).fill(15);
CR_MASK[0x00] = 13; CR_MASK[0x07] = 14; CR_MASK[0x04] = 12;
CR_MASK[0x70] = 7; CR_MASK[0x77] = 11; CR_MASK[0x74] = 3;

const SQUARE_RE = /^[a-h][1-8]$/;

export function isSquare(s) {
  return typeof s === 'string' && SQUARE_RE.test(s);
}

export function squareColor(sq) {
  if (!isSquare(sq)) return null;
  return (sq.charCodeAt(0) - 97 + sq.charCodeAt(1) - 49) % 2 === 0 ? 'dark' : 'light';
}

function sqName(i) {
  return FILES[i & 7] + ((i >> 4) + 1);
}

function sqIndex(name) {
  return (name.charCodeAt(1) - 49) * 16 + (name.charCodeAt(0) - 97);
}

function attacked(b, sq, by) {
  const c = by << 3;
  let s;
  if (by === 0) {
    s = sq - 15; if (!(s & 0x88) && b[s] === P) return true;
    s = sq - 17; if (!(s & 0x88) && b[s] === P) return true;
  } else {
    s = sq + 15; if (!(s & 0x88) && b[s] === (P | 8)) return true;
    s = sq + 17; if (!(s & 0x88) && b[s] === (P | 8)) return true;
  }
  const n = N | c, k = K | c, bi = B | c, r = R | c, q = Q | c;
  for (let i = 0; i < 8; i++) {
    s = sq + KNIGHT_STEPS[i];
    if (!(s & 0x88) && b[s] === n) return true;
    s = sq + KING_STEPS[i];
    if (!(s & 0x88) && b[s] === k) return true;
  }
  for (let i = 0; i < 4; i++) {
    let o = BISHOP_STEPS[i];
    s = sq + o;
    while (!(s & 0x88)) {
      const p = b[s];
      if (p) { if (p === bi || p === q) return true; break; }
      s += o;
    }
    o = ROOK_STEPS[i];
    s = sq + o;
    while (!(s & 0x88)) {
      const p = b[s];
      if (p) { if (p === r || p === q) return true; break; }
      s += o;
    }
  }
  return false;
}

function mk(from, to, piece, captured, promo, flags) {
  return { from, to, piece, captured, promo, flags };
}

function bad(msg) {
  return new Error('Invalid FEN: ' + msg);
}

export class Position {
  constructor(fen = START_FEN) {
    if (typeof fen !== 'string') throw bad('not a string');
    const f = fen.trim().split(/\s+/);
    if (f.length < 2 || f.length > 6 || !f[0]) throw bad('expected six fields');
    const rows = f[0].split('/');
    if (rows.length !== 8) throw bad('the board needs eight rows');
    const b = new Uint8Array(128);
    const kings = [-1, -1];
    const kingCount = [0, 0];
    for (let r = 0; r < 8; r++) {
      const rank = 7 - r;
      let file = 0;
      for (const ch of rows[r]) {
        if (ch >= '1' && ch <= '8') { file += ch.charCodeAt(0) - 48; continue; }
        const type = TYPE_CHARS.indexOf(ch.toLowerCase());
        if (type < 1) throw bad(`unknown piece "${ch}"`);
        if (file > 7) throw bad(`row ${r + 1} is too long`);
        const color = ch === ch.toLowerCase() ? 1 : 0;
        const sq = rank * 16 + file;
        if (type === P && (rank === 0 || rank === 7)) throw bad('pawn on the first or last rank');
        if (type === K) { kings[color] = sq; kingCount[color]++; }
        b[sq] = type | (color << 3);
        file++;
      }
      if (file !== 8) throw bad(`row ${r + 1} does not have eight squares`);
    }
    if (kingCount[0] !== 1 || kingCount[1] !== 1) throw bad('each side needs exactly one king');
    if (f[1] !== 'w' && f[1] !== 'b') throw bad('side to move must be w or b');
    const t = f[1] === 'w' ? 0 : 1;

    const crField = f[2] === undefined ? '-' : f[2];
    if (!/^(-|[KQkq]{1,4})$/.test(crField)) throw bad('bad castling field');
    let cr = 0;
    if (crField.includes('K') && b[0x04] === K && b[0x07] === R) cr |= 1;
    if (crField.includes('Q') && b[0x04] === K && b[0x00] === R) cr |= 2;
    if (crField.includes('k') && b[0x74] === (K | 8) && b[0x77] === (R | 8)) cr |= 4;
    if (crField.includes('q') && b[0x74] === (K | 8) && b[0x70] === (R | 8)) cr |= 8;

    const epField = f[3] === undefined ? '-' : f[3];
    let ep = -1;
    if (epField !== '-') {
      if (!/^[a-h][36]$/.test(epField)) throw bad('bad en-passant square');
      const sq = sqIndex(epField);
      // Keep it only when it fits the position: a pawn that just made a double step.
      if (t === 0 && (sq >> 4) === 5 && !b[sq] && b[sq - 16] === (P | 8) && !b[sq + 16]) ep = sq;
      if (t === 1 && (sq >> 4) === 2 && !b[sq] && b[sq + 16] === P && !b[sq - 16]) ep = sq;
    }

    const hmField = f[4] === undefined ? '0' : f[4];
    const fmField = f[5] === undefined ? '1' : f[5];
    if (!/^\d+$/.test(hmField)) throw bad('bad half-move clock');
    if (!/^\d+$/.test(fmField)) throw bad('bad move number');

    if (attacked(b, kings[t ^ 1], t)) throw bad('the side that is not to move is in check');

    this._b = b;
    this._t = t;
    this._cr = cr;
    this._ep = ep;
    this._hm = parseInt(hmField, 10);
    this._fm = Math.max(1, parseInt(fmField, 10));
    this._kings = kings;
    this._stack = [];
    this._hist = [];
  }

  // ---- internals ----

  _make(m) {
    const b = this._b, us = this._t;
    this._stack.push(this._cr, this._ep, this._hm);
    b[m.from] = 0;
    b[m.to] = m.promo ? (m.promo | (us << 3)) : m.piece;
    const fl = m.flags;
    if (fl & F_EP) b[m.to + (us === 0 ? -16 : 16)] = 0;
    else if (fl & F_KSIDE) { b[m.to + 1] = 0; b[m.to - 1] = R | (us << 3); }
    else if (fl & F_QSIDE) { b[m.to - 2] = 0; b[m.to + 1] = R | (us << 3); }
    const type = m.piece & 7;
    if (type === K) this._kings[us] = m.to;
    this._cr &= CR_MASK[m.from] & CR_MASK[m.to];
    this._ep = (fl & F_BIG) ? (m.from + m.to) >> 1 : -1;
    this._hm = (type === P || m.captured) ? 0 : this._hm + 1;
    if (us === 1) this._fm++;
    this._t = us ^ 1;
  }

  _unmake(m) {
    const b = this._b, us = this._t ^ 1;
    this._t = us;
    if (us === 1) this._fm--;
    this._hm = this._stack.pop();
    this._ep = this._stack.pop();
    this._cr = this._stack.pop();
    const fl = m.flags;
    b[m.from] = m.piece;
    if (fl & F_EP) {
      b[m.to] = 0;
      b[m.to + (us === 0 ? -16 : 16)] = m.captured;
    } else {
      b[m.to] = m.captured;
      if (fl & F_KSIDE) { b[m.to - 1] = 0; b[m.to + 1] = R | (us << 3); }
      else if (fl & F_QSIDE) { b[m.to + 1] = 0; b[m.to - 2] = R | (us << 3); }
    }
    if ((m.piece & 7) === K) this._kings[us] = m.from;
  }

  _gen() {
    const out = [];
    const b = this._b, us = this._t, them = us ^ 1;
    const dir = us === 0 ? 16 : -16;
    const startRank = us === 0 ? 1 : 6;
    const promoRank = us === 0 ? 7 : 0;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (!p || (p >> 3) !== us) continue;
      const type = p & 7;
      if (type === P) {
        let to = sq + dir;
        if (!(to & 0x88) && !b[to]) {
          if ((to >> 4) === promoRank) {
            for (const pr of PROMO_TYPES) out.push(mk(sq, to, p, 0, pr, F_PROMO));
          } else {
            out.push(mk(sq, to, p, 0, 0, 0));
            if ((sq >> 4) === startRank && !b[to + dir]) out.push(mk(sq, to + dir, p, 0, 0, F_BIG));
          }
        }
        for (let d = -1; d <= 1; d += 2) {
          to = sq + dir + d;
          if (to & 0x88) continue;
          const c = b[to];
          if (c) {
            if ((c >> 3) !== them) continue;
            if ((to >> 4) === promoRank) {
              for (const pr of PROMO_TYPES) out.push(mk(sq, to, p, c, pr, F_CAPTURE | F_PROMO));
            } else {
              out.push(mk(sq, to, p, c, 0, F_CAPTURE));
            }
          } else if (to === this._ep) {
            out.push(mk(sq, to, p, P | (them << 3), 0, F_CAPTURE | F_EP));
          }
        }
      } else if (type === N || type === K) {
        const steps = type === N ? KNIGHT_STEPS : KING_STEPS;
        for (let i = 0; i < 8; i++) {
          const to = sq + steps[i];
          if (to & 0x88) continue;
          const c = b[to];
          if (!c) out.push(mk(sq, to, p, 0, 0, 0));
          else if ((c >> 3) === them) out.push(mk(sq, to, p, c, 0, F_CAPTURE));
        }
      } else {
        const steps = type === B ? BISHOP_STEPS : type === R ? ROOK_STEPS : KING_STEPS;
        for (let i = 0; i < steps.length; i++) {
          const o = steps[i];
          let to = sq + o;
          while (!(to & 0x88)) {
            const c = b[to];
            if (!c) out.push(mk(sq, to, p, 0, 0, 0));
            else {
              if ((c >> 3) === them) out.push(mk(sq, to, p, c, 0, F_CAPTURE));
              break;
            }
            to += o;
          }
        }
      }
    }
    // Castling: generated only when fully legal (not out of, through or into check).
    const rights = us === 0 ? this._cr & 3 : (this._cr >> 2) & 3;
    if (rights) {
      const e = us === 0 ? 0x04 : 0x74;
      const king = K | (us << 3), rook = R | (us << 3);
      if (b[e] === king && !attacked(b, e, them)) {
        if ((rights & 1) && b[e + 3] === rook && !b[e + 1] && !b[e + 2] &&
            !attacked(b, e + 1, them) && !attacked(b, e + 2, them)) {
          out.push(mk(e, e + 2, king, 0, 0, F_KSIDE));
        }
        if ((rights & 2) && b[e - 4] === rook && !b[e - 1] && !b[e - 2] && !b[e - 3] &&
            !attacked(b, e - 1, them) && !attacked(b, e - 2, them)) {
          out.push(mk(e, e - 2, king, 0, 0, F_QSIDE));
        }
      }
    }
    return out;
  }

  _legal() {
    const out = [];
    const us = this._t, them = us ^ 1;
    const pseudo = this._gen();
    for (let i = 0; i < pseudo.length; i++) {
      const m = pseudo[i];
      this._make(m);
      if (!attacked(this._b, this._kings[us], them)) out.push(m);
      this._unmake(m);
    }
    return out;
  }

  _hasLegal() {
    const us = this._t, them = us ^ 1;
    const pseudo = this._gen();
    for (let i = 0; i < pseudo.length; i++) {
      const m = pseudo[i];
      this._make(m);
      const ok = !attacked(this._b, this._kings[us], them);
      this._unmake(m);
      if (ok) return true;
    }
    return false;
  }

  _inCheck() {
    return attacked(this._b, this._kings[this._t], this._t ^ 1);
  }

  _epLegal() {
    const ep = this._ep;
    if (ep === -1) return false;
    const us = this._t, them = us ^ 1;
    const pawn = P | (us << 3);
    const row = ep + (us === 0 ? -16 : 16);
    for (let d = -1; d <= 1; d += 2) {
      const from = row + d;
      if ((from & 0x88) || this._b[from] !== pawn) continue;
      const m = mk(from, ep, pawn, P | (them << 3), 0, F_CAPTURE | F_EP);
      this._make(m);
      const ok = !attacked(this._b, this._kings[us], them);
      this._unmake(m);
      if (ok) return true;
    }
    return false;
  }

  _boardFen() {
    const b = this._b;
    let s = '';
    for (let rank = 7; rank >= 0; rank--) {
      let empty = 0;
      for (let file = 0; file < 8; file++) {
        const p = b[rank * 16 + file];
        if (!p) { empty++; continue; }
        if (empty) { s += empty; empty = 0; }
        const ch = TYPE_CHARS[p & 7];
        s += (p >> 3) === 0 ? ch.toUpperCase() : ch;
      }
      if (empty) s += empty;
      if (rank) s += '/';
    }
    return s;
  }

  _head() {
    const cr = this._cr;
    const crs = (cr & 1 ? 'K' : '') + (cr & 2 ? 'Q' : '') + (cr & 4 ? 'k' : '') + (cr & 8 ? 'q' : '');
    return this._boardFen() + (this._t === 0 ? ' w ' : ' b ') + (crs || '-') + ' ';
  }

  _san(m, legal) {
    if (m.flags & F_KSIDE) return 'O-O';
    if (m.flags & F_QSIDE) return 'O-O-O';
    const type = m.piece & 7;
    const to = sqName(m.to);
    if (type === P) {
      let s = m.captured ? FILES[m.from & 7] + 'x' + to : to;
      if (m.promo) s += '=' + TYPE_CHARS[m.promo].toUpperCase();
      return s;
    }
    let others = false, sameFile = false, sameRank = false;
    for (let i = 0; i < legal.length; i++) {
      const o = legal[i];
      if (o.piece !== m.piece || o.to !== m.to || o.from === m.from) continue;
      others = true;
      if ((o.from & 7) === (m.from & 7)) sameFile = true;
      if ((o.from >> 4) === (m.from >> 4)) sameRank = true;
    }
    let s = TYPE_CHARS[type].toUpperCase();
    if (others) {
      if (!sameFile) s += FILES[m.from & 7];
      else if (!sameRank) s += (m.from >> 4) + 1;
      else s += sqName(m.from);
    }
    if (m.captured) s += 'x';
    return s + to;
  }

  // Public Move object for an internal legal move of the current position.
  _pub(m, legal, keyBefore) {
    const us = this._t;
    const from = sqName(m.from), to = sqName(m.to);
    const fl = m.flags;
    const out = { color: us === 0 ? 'w' : 'b', piece: TYPE_CHARS[m.piece & 7], from, to };
    if (m.captured) out.captured = TYPE_CHARS[m.captured & 7];
    if (m.promo) out.promotion = TYPE_CHARS[m.promo];
    out.flags = (fl & F_CAPTURE ? 'c' : '') + (fl & F_EP ? 'e' : '') + (fl & F_KSIDE ? 'k' : '') +
      (fl & F_QSIDE ? 'q' : '') + (fl & F_PROMO ? 'p' : '') + (fl & F_BIG ? 'b' : '');
    let san = this._san(m, legal);
    this._make(m);
    if (this._inCheck()) san += this._hasLegal() ? '+' : '#';
    out.san = san;
    out.uci = from + to + (m.promo ? TYPE_CHARS[m.promo] : '');
    out.keyBefore = keyBefore;
    out.keyAfter = this.key();
    out.fenAfter = this.fen();
    this._unmake(m);
    return out;
  }

  _parse(str, legal) {
    let s = str.trim().replace(/\s*e\.p\.\s*$/i, '').replace(/(\s*\$\d+)+$/, '').replace(/[+#!?\s]+$/, '');
    if (!s) return null;
    const castle = /^[O0o]-?[O0o](-?[O0o])?$/.exec(s);
    if (castle) {
      const flag = castle[1] ? F_QSIDE : F_KSIDE;
      for (const m of legal) if (m.flags & flag) return m;
      return null;
    }
    s = s.replace(/[x:\-=/()]/g, '');
    const re = /^([KQRBNP])?([a-h])?([1-8])?([a-h])([1-8])([QRBNqrbn])?$/;
    let r = re.exec(s);
    let found = r ? this._match(r, legal) : null;
    // 'nf3' style input: lower-case piece letters that cannot be a file.
    if (!found && /^[nrqk]/.test(s)) {
      r = re.exec(s[0].toUpperCase() + s.slice(1));
      if (r) found = this._match(r, legal);
    }
    return found;
  }

  _match(r, legal) {
    const type = r[1] ? TYPE_CHARS.indexOf(r[1].toLowerCase()) : 0;
    const file = r[2] ? r[2].charCodeAt(0) - 97 : -1;
    const rank = r[3] ? r[3].charCodeAt(0) - 49 : -1;
    const to = sqIndex(r[4] + r[5]);
    const promo = r[6] ? TYPE_CHARS.indexOf(r[6].toLowerCase()) : 0;
    const full = file >= 0 && rank >= 0;
    let found = null;
    for (const m of legal) {
      if (m.to !== to || m.promo !== promo) continue;
      const mt = m.piece & 7;
      // No piece letter: a pawn move, unless the full from-square is given (UCI).
      if (type ? mt !== type : (!full && mt !== P)) continue;
      if (file >= 0 && (m.from & 7) !== file) continue;
      if (rank >= 0 && (m.from >> 4) !== rank) continue;
      if (found) return null;
      found = m;
    }
    return found;
  }

  // ---- public API ----

  fen() {
    return this._head() + (this._ep === -1 ? '-' : sqName(this._ep)) + ' ' + this._hm + ' ' + this._fm;
  }

  key() {
    return this._head() + (this._epLegal() ? sqName(this._ep) : '-');
  }

  get turn() {
    return this._t === 0 ? 'w' : 'b';
  }

  get(square) {
    if (!isSquare(square)) return null;
    const p = this._b[sqIndex(square)];
    return p ? { color: (p >> 3) === 0 ? 'w' : 'b', type: TYPE_CHARS[p & 7] } : null;
  }

  pieces() {
    const out = {};
    const b = this._b;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const p = b[sq];
      if (p) out[sqName(sq)] = ((p >> 3) === 0 ? 'w' : 'b') + TYPE_CHARS[p & 7].toUpperCase();
    }
    return out;
  }

  moves(opts) {
    const legal = this._legal();
    const square = opts && opts.square;
    let from = -1;
    if (square !== undefined && square !== null) {
      if (!isSquare(square)) return [];
      from = sqIndex(square);
    }
    const key = this.key();
    const out = [];
    for (const m of legal) {
      if (from !== -1 && m.from !== from) continue;
      out.push(this._pub(m, legal, key));
    }
    return out;
  }

  move(input) {
    let found = null;
    let legal = null;
    if (typeof input === 'string') {
      legal = this._legal();
      found = this._parse(input, legal);
    } else if (input && typeof input === 'object' && isSquare(input.from) && isSquare(input.to)) {
      const from = sqIndex(input.from), to = sqIndex(input.to);
      let promo = 0;
      if (input.promotion !== undefined && input.promotion !== null && input.promotion !== '') {
        if (typeof input.promotion !== 'string') return null;
        promo = TYPE_CHARS.indexOf(input.promotion.toLowerCase());
        if (promo < N || promo > Q || input.promotion.length !== 1) return null;
      }
      legal = this._legal();
      for (const m of legal) {
        if (m.from !== from || m.to !== to) continue;
        // A promotion piece on a move that does not promote is ignored.
        if (m.promo && m.promo !== promo) continue;
        found = m;
        break;
      }
    }
    if (!found) return null;
    const pub = this._pub(found, legal, this.key());
    this._make(found);
    this._hist.push({ m: found, pub });
    return pub;
  }

  undo() {
    const last = this._hist.pop();
    if (!last) return null;
    this._unmake(last.m);
    return last.pub;
  }

  history() {
    return this._hist.map((h) => h.pub);
  }

  inCheck() {
    return this._inCheck();
  }

  isCheckmate() {
    return this._inCheck() && !this._hasLegal();
  }

  isStalemate() {
    return !this._inCheck() && !this._hasLegal();
  }

  isInsufficientMaterial() {
    const b = this._b;
    let minors = 0, bishops = 0, knights = 0, light = 0, dark = 0;
    for (let sq = 0; sq < 120; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      const type = b[sq] & 7;
      if (!type || type === K) continue;
      if (type === P || type === R || type === Q) return false;
      minors++;
      if (type === N) knights++;
      else {
        bishops++;
        if (((sq >> 4) + (sq & 7)) % 2 === 0) dark++; else light++;
      }
    }
    if (minors <= 1) return true;
    // Only bishops, all on squares of one colour.
    return knights === 0 && (light === 0 || dark === 0);
  }

  _isRepetition() {
    const h = this._hist;
    if (h.length < 8) return false;
    const key = h[h.length - 1].pub.keyAfter;
    let n = h[0].pub.keyBefore === key ? 1 : 0;
    for (let i = 0; i < h.length; i++) if (h[i].pub.keyAfter === key) n++;
    return n >= 3;
  }

  isDraw() {
    if (this.isCheckmate()) return false;
    return this._hm >= 100 || this.isStalemate() || this.isInsufficientMaterial() || this._isRepetition();
  }

  isGameOver() {
    return !this._hasLegal() || this.isDraw();
  }

  kingSquare(color) {
    if (color !== 'w' && color !== 'b') return null;
    const sq = this._kings[color === 'w' ? 0 : 1];
    return sq >= 0 ? sqName(sq) : null;
  }

  clone() {
    const p = Object.create(Position.prototype);
    p._b = this._b.slice();
    p._t = this._t;
    p._cr = this._cr;
    p._ep = this._ep;
    p._hm = this._hm;
    p._fm = this._fm;
    p._kings = this._kings.slice();
    p._stack = this._stack.slice();
    p._hist = this._hist.slice();
    return p;
  }

  _perft(depth) {
    const us = this._t, them = us ^ 1;
    const pseudo = this._gen();
    let n = 0;
    for (let i = 0; i < pseudo.length; i++) {
      const m = pseudo[i];
      this._make(m);
      if (!attacked(this._b, this._kings[us], them)) n += depth === 1 ? 1 : this._perft(depth - 1);
      this._unmake(m);
    }
    return n;
  }

  perft(depth) {
    const d = Math.floor(Number(depth));
    if (!(d >= 1)) return 1;
    return this._perft(d);
  }
}
