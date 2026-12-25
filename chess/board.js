// Interactive chess board. Knows nothing about chess rules: the caller supplies the
// position and the target squares, the board reports what the user wants to do.

const FILES = 'abcdefgh';
const SVG_NS = 'http://www.w3.org/2000/svg';
const PIECE_URL = new URL('./pieces/', import.meta.url);
const COLOR_NAME = { w: 'white', b: 'black' };
const TYPE_NAME = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };
const MARK_KINDS = ['hint', 'good', 'bad', 'target'];
const ARROW_KINDS = ['hint', 'good', 'bad'];
const DRAG_THRESHOLD = 5;       // px of movement before a press becomes a drag
const SLIDE_MS = 160;
let uid = 0;

function isSquare(s) {
  return typeof s === 'string' && s.length === 2 &&
    s.charCodeAt(0) >= 97 && s.charCodeAt(0) <= 104 &&
    s.charCodeAt(1) >= 49 && s.charCodeAt(1) <= 56;
}

function fileRank(sq) {
  return [sq.charCodeAt(0) - 97, sq.charCodeAt(1) - 49];
}

function el(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function svgEl(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  return node;
}

function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export class Board {
  constructor(container, opts = {}) {
    if (!container) throw new Error('Board: container element is required');
    this._container = container;
    this._orientation = opts.orientation === 'b' ? 'b' : 'w';
    this._coordinates = opts.coordinates !== false;
    this._interactive = opts.interactive !== false;
    this._movable = typeof opts.movable === 'function' ? opts.movable : () => true;
    this._targetsFn = typeof opts.targets === 'function' ? opts.targets : () => [];
    this._onMove = typeof opts.onMove === 'function' ? opts.onMove : null;
    this._onSquare = typeof opts.onSquare === 'function' ? opts.onSquare : null;

    this._pieces = {};            // square -> code, the position shown
    this._pieceEls = new Map();   // square -> element
    this._squares = new Map();    // square -> element
    this._marks = new Map();      // square -> Set(kind)
    this._arrows = [];            // { from, to, kind }
    this._lastMove = null;
    this._check = null;
    this._selected = null;
    this._targets = [];
    this._focus = this._orientation === 'w' ? 'e2' : 'e7';
    this._drag = null;
    this._promo = null;
    this._timers = new Set();
    this._destroyed = false;
    this._uid = ++uid;

    this._build();
    this._layout();
    this._bind();
  }

  // ---- public API ---------------------------------------------------------------

  setPosition(pieces, { animate = true } = {}) {
    if (this._destroyed) return;
    const next = {};
    for (const sq in pieces || {}) {
      const code = pieces[sq];
      if (isSquare(sq) && typeof code === 'string' && /^[wb][KQRBNP]$/.test(code)) next[sq] = code;
    }
    this._cancelDrag();
    this._select(null);

    const slide = animate && !reducedMotion();
    const old = this._pieceEls;
    const fresh = new Map();
    const need = [];              // squares that need an element
    for (const sq in next) {
      const node = old.get(sq);
      if (node && node.dataset.piece === next[sq]) {
        fresh.set(sq, node);
        old.delete(sq);
        if (node._away) {
          // Dropped somewhere else by a drag the caller did not accept: bring it home.
          node._away = false;
          node.classList.toggle('is-sliding', slide);
          if (slide) this._later(() => node.classList.remove('is-sliding'), SLIDE_MS + 60);
          this._place(node, sq);
        }
      } else {
        need.push(sq);
      }
    }
    // Reuse leftover elements of the same piece: the nearest one slides to the new square.
    for (const sq of need) {
      let best = null;
      let bestDist = Infinity;
      for (const [from, node] of old) {
        if (node.dataset.piece !== next[sq]) continue;
        const [f1, r1] = fileRank(from);
        const [f2, r2] = fileRank(sq);
        const d = (f1 - f2) * (f1 - f2) + (r1 - r2) * (r1 - r2);
        if (d < bestDist) { bestDist = d; best = from; }
      }
      if (best) {
        const node = old.get(best);
        old.delete(best);
        fresh.set(sq, node);
        node._away = false;
        node.classList.toggle('is-sliding', slide);
        if (slide) this._later(() => node.classList.remove('is-sliding'), SLIDE_MS + 60);
        this._place(node, sq);
      } else {
        const node = this._makePiece(next[sq]);
        this._place(node, sq);
        this._pieceLayer.appendChild(node);
        fresh.set(sq, node);
        if (slide && this._hasShown) {
          node.classList.add('is-entering');
          this._later(() => node.classList.remove('is-entering'), SLIDE_MS + 60);
        }
      }
    }
    // Whatever is left was captured or removed.
    for (const [, node] of old) {
      if (slide) {
        node.classList.add('is-leaving');
        this._later(() => node.remove(), SLIDE_MS);
      } else {
        node.remove();
      }
    }
    this._pieceEls = fresh;
    this._pieces = next;
    this._hasShown = true;
    this._labelAll();
  }

  setOrientation(color) {
    if (this._destroyed) return;
    const o = color === 'b' ? 'b' : 'w';
    if (o === this._orientation) return;
    this._orientation = o;
    this._cancelDrag();
    this._closePromotion(null);
    this._layout();
  }

  get orientation() {
    return this._orientation;
  }

  setCoordinates(on) {
    this._coordinates = !!on;
    if (!this._destroyed) this._root.classList.toggle('no-coords', !this._coordinates);
  }

  setInteractive(on) {
    this._interactive = !!on;
    if (this._destroyed) return;
    this._root.classList.toggle('is-static', !this._interactive);
    if (!this._interactive) {
      this._cancelDrag();
      this._select(null);
    }
  }

  setLastMove(from, to) {
    if (this._destroyed) return;
    if (this._lastMove) {
      for (const sq of this._lastMove) this._squares.get(sq)?.classList.remove('is-last');
    }
    this._lastMove = [from, to].filter(isSquare);
    if (!this._lastMove.length) this._lastMove = null;
    else for (const sq of this._lastMove) this._squares.get(sq).classList.add('is-last');
  }

  setCheck(square) {
    if (this._destroyed) return;
    if (this._check) this._squares.get(this._check)?.classList.remove('is-check');
    this._check = isSquare(square) ? square : null;
    if (this._check) this._squares.get(this._check).classList.add('is-check');
  }

  mark(squares, kind) {
    if (this._destroyed) return;
    const k = MARK_KINDS.includes(kind) ? kind : 'hint';
    const list = Array.isArray(squares) ? squares : [squares];
    for (const sq of list) {
      if (!isSquare(sq)) continue;
      let set = this._marks.get(sq);
      if (!set) this._marks.set(sq, (set = new Set()));
      set.add(k);
      this._squares.get(sq).classList.add('mark-' + k);
    }
  }

  clearMarks(kind) {
    if (this._destroyed) return;
    for (const [sq, set] of this._marks) {
      const node = this._squares.get(sq);
      for (const k of [...set]) {
        if (kind && k !== kind) continue;
        set.delete(k);
        node.classList.remove('mark-' + k);
      }
      if (!set.size) this._marks.delete(sq);
    }
  }

  arrow(from, to, kind) {
    if (this._destroyed || !isSquare(from) || !isSquare(to) || from === to) return;
    this._arrows.push({ from, to, kind: ARROW_KINDS.includes(kind) ? kind : 'hint' });
    this._drawArrows();
  }

  clearArrows() {
    this._arrows = [];
    if (!this._destroyed) this._drawArrows();
  }

  flash(square, kind) {
    if (this._destroyed || !isSquare(square)) return;
    const node = this._squares.get(square);
    const cls = kind === 'bad' ? 'flash-bad' : 'flash-good';
    node.classList.remove('flash-good', 'flash-bad');
    void node.offsetWidth;        // restart the animation when flashed twice in a row
    node.classList.add(cls);
    this._later(() => node.classList.remove(cls), 700);
  }

  askPromotion(color, square) {
    if (this._destroyed || !isSquare(square)) return Promise.resolve(null);
    this._closePromotion(null);
    this._cancelDrag();
    return new Promise((resolve) => this._openPromotion(color === 'b' ? 'b' : 'w', square, resolve));
  }

  destroy() {
    if (this._destroyed) return;
    this._closePromotion(null);
    this._cancelDrag();
    this._destroyed = true;
    for (const t of this._timers) clearTimeout(t);
    this._timers.clear();
    this._abort.abort();
    this._root.remove();
    this._squares.clear();
    this._pieceEls.clear();
  }

  // ---- construction -------------------------------------------------------------

  _build() {
    const root = el('div', 'cb');
    root.setAttribute('role', 'group');
    root.setAttribute('aria-label', 'Chess board');
    root.classList.toggle('no-coords', !this._coordinates);
    root.classList.toggle('is-static', !this._interactive);

    const squares = el('div', 'cb-squares');
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const sq = FILES[f] + (r + 1);
        const node = el('div', 'cb-sq ' + ((f + r) % 2 ? 'cb-light' : 'cb-dark'));
        node.dataset.square = sq;
        node.setAttribute('role', 'button');
        node.tabIndex = -1;
        const fileLabel = el('span', 'cb-coord cb-coord-file');
        fileLabel.textContent = FILES[f];
        fileLabel.setAttribute('aria-hidden', 'true');
        const rankLabel = el('span', 'cb-coord cb-coord-rank');
        rankLabel.textContent = String(r + 1);
        rankLabel.setAttribute('aria-hidden', 'true');
        node.append(fileLabel, rankLabel);
        squares.appendChild(node);
        this._squares.set(sq, node);
      }
    }

    const pieceLayer = el('div', 'cb-pieces');
    pieceLayer.setAttribute('aria-hidden', 'true');

    const arrows = svgEl('svg', { class: 'cb-arrows', viewBox: '0 0 8 8', 'aria-hidden': 'true' });
    const defs = svgEl('defs', {});
    for (const kind of ARROW_KINDS) {
      const marker = svgEl('marker', {
        id: `cb${this._uid}-head-${kind}`, class: 'cb-arrowhead cb-arrow-' + kind,
        viewBox: '0 0 10 10', refX: '6.2', refY: '5', markerWidth: '3.1', markerHeight: '3.1',
        orient: 'auto', markerUnits: 'strokeWidth',
      });
      marker.appendChild(svgEl('path', { d: 'M0.6 0.9 L9.4 5 L0.6 9.1 Z' }));
      defs.appendChild(marker);
    }
    const arrowGroup = svgEl('g', {});
    arrows.append(defs, arrowGroup);

    root.append(squares, arrows, pieceLayer);
    this._container.appendChild(root);
    this._root = root;
    this._squareLayer = squares;
    this._pieceLayer = pieceLayer;
    this._arrowGroup = arrowGroup;
  }

  // Positions everything that depends on the orientation.
  _layout() {
    const white = this._orientation === 'w';
    this._root.dataset.orientation = this._orientation;
    for (const [sq, node] of this._squares) {
      const [f, r] = fileRank(sq);
      const col = white ? f : 7 - f;
      const row = white ? 7 - r : r;
      node.style.gridColumn = String(col + 1);
      node.style.gridRow = String(row + 1);
      node.classList.toggle('cb-edge-bottom', row === 7);
      node.classList.toggle('cb-edge-left', col === 0);
    }
    for (const [sq, node] of this._pieceEls) {
      node.classList.remove('is-sliding');
      this._place(node, sq);
    }
    this._drawArrows();
    this._roving();
  }

  _xy(sq) {
    const [f, r] = fileRank(sq);
    return this._orientation === 'w' ? [f, 7 - r] : [7 - f, r];
  }

  _place(node, sq) {
    const [x, y] = this._xy(sq);
    node.dataset.square = sq;
    node.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
  }

  _makePiece(code) {
    const node = el('div', 'cb-piece');
    node.dataset.piece = code;
    const img = el('img');
    img.alt = '';
    img.draggable = false;
    img.decoding = 'sync';
    img.src = new URL(code + '.svg', PIECE_URL).href;
    node.appendChild(img);
    return node;
  }

  _label(sq) {
    const code = this._pieces[sq];
    let text = sq;
    if (code) text += `, ${COLOR_NAME[code[0]]} ${TYPE_NAME[code[1]]}`;
    if (this._selected === sq) text += ', selected';
    else if (this._targets.includes(sq)) text += ', move here';
    this._squares.get(sq).setAttribute('aria-label', text);
  }

  _labelAll() {
    for (const sq of this._squares.keys()) this._label(sq);
  }

  _later(fn, ms) {
    const t = setTimeout(() => {
      this._timers.delete(t);
      if (!this._destroyed) fn();
    }, ms);
    this._timers.add(t);
  }

  // ---- arrows -------------------------------------------------------------------

  _drawArrows() {
    const group = this._arrowGroup;
    while (group.firstChild) group.firstChild.remove();
    for (const a of this._arrows) {
      const [x1, y1] = this._xy(a.from);
      const [x2, y2] = this._xy(a.to);
      const sx = x1 + 0.5, sy = y1 + 0.5, ex = x2 + 0.5, ey = y2 + 0.5;
      const len = Math.hypot(ex - sx, ey - sy) || 1;
      const ux = (ex - sx) / len, uy = (ey - sy) / len;
      // Start just off the centre of the piece and stop short so the head ends on the centre.
      const line = svgEl('line', {
        x1: sx + ux * 0.3, y1: sy + uy * 0.3, x2: ex - ux * 0.3, y2: ey - uy * 0.3,
        class: 'cb-arrow cb-arrow-' + a.kind,
        'marker-end': `url(#cb${this._uid}-head-${a.kind})`,
      });
      group.appendChild(line);
    }
  }

  // ---- selection ----------------------------------------------------------------

  _canPick(sq) {
    if (!this._interactive || !this._pieces[sq]) return false;
    try { return !!this._movable(sq); } catch { return false; }
  }

  _select(sq) {
    if (this._selected) this._squares.get(this._selected)?.classList.remove('is-selected');
    for (const t of this._targets) {
      this._squares.get(t)?.classList.remove('is-target', 'is-target-capture', 'is-over');
    }
    const prev = [this._selected, ...this._targets];
    this._selected = null;
    this._targets = [];
    if (sq) {
      let list = [];
      try { list = this._targetsFn(sq) || []; } catch { list = []; }
      this._selected = sq;
      this._targets = [...new Set(list)].filter((t) => isSquare(t) && t !== sq);
      this._squares.get(sq).classList.add('is-selected');
      for (const t of this._targets) {
        this._squares.get(t).classList.add(this._pieces[t] ? 'is-target-capture' : 'is-target');
      }
    }
    if (this._destroyed) return;
    for (const s of prev) if (s) this._label(s);
    if (this._selected) this._label(this._selected);
    for (const t of this._targets) this._label(t);
  }

  _tryMove(from, to) {
    if (!this._targets.includes(to)) return false;
    this._select(null);
    if (this._onMove) this._onMove(from, to);
    return true;
  }

  // A tap (or Enter/Space) on a square.
  _activate(sq) {
    if (this._onSquare) this._onSquare(sq);
    if (this._destroyed || !this._interactive) return;
    if (this._selected) {
      if (sq === this._selected) { this._select(null); return; }
      if (this._tryMove(this._selected, sq)) return;
    }
    this._select(this._canPick(sq) ? sq : null);
  }

  // ---- pointer input ------------------------------------------------------------

  _bind() {
    this._abort = new AbortController();
    const o = { signal: this._abort.signal };
    const root = this._root;
    root.addEventListener('pointerdown', (e) => this._down(e), o);
    root.addEventListener('pointermove', (e) => this._moveEv(e), o);
    root.addEventListener('pointerup', (e) => this._up(e), o);
    root.addEventListener('pointercancel', (e) => this._cancelEv(e), o);
    root.addEventListener('lostpointercapture', (e) => this._cancelEv(e), o);
    root.addEventListener('keydown', (e) => this._key(e), o);
    root.addEventListener('focusin', (e) => this._focusIn(e), o);
    // The keyboard ring is for keyboard users: Chromium shows :focus-visible for the
    // script focus that follows a pointerdown whose default was prevented.
    root.addEventListener('pointerdown', () => root.classList.add('cb-pointer'), o);
    root.addEventListener('keydown', () => root.classList.remove('cb-pointer'), o);
    root.addEventListener('focusout', (e) => {
      if (!root.contains(e.relatedTarget)) root.classList.remove('cb-pointer');
    }, o);
    root.addEventListener('contextmenu', (e) => e.preventDefault(), o);
    root.addEventListener('dragstart', (e) => e.preventDefault(), o);
    // iOS: stop the page from scrolling or zooming once a touch has started on the board.
    root.addEventListener('touchstart', (e) => {
      if (!this._promo && e.cancelable) e.preventDefault();
    }, { signal: this._abort.signal, passive: false });
  }

  _squareAt(x, y) {
    const rect = this._squareLayer.getBoundingClientRect();
    if (!rect.width) return null;
    const col = Math.floor(((x - rect.left) / rect.width) * 8);
    const row = Math.floor(((y - rect.top) / rect.height) * 8);
    if (col < 0 || col > 7 || row < 0 || row > 7) return null;
    const white = this._orientation === 'w';
    return FILES[white ? col : 7 - col] + (white ? 8 - row : row + 1);
  }

  _down(e) {
    if (this._promo || this._drag || e.isPrimary === false) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const sq = this._squareAt(e.clientX, e.clientY);
    if (!sq) return;
    const rect = this._squareLayer.getBoundingClientRect();
    const drag = {
      id: e.pointerId, sq, x0: e.clientX, y0: e.clientY, moved: false,
      touch: e.pointerType !== 'mouse', rect, node: null, wasSelected: this._selected === sq,
      over: null,
    };
    this._drag = drag;
    try { this._root.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    this._setFocus(sq, e.pointerType === 'mouse');

    // Pressing an own piece selects it straight away, so the targets show under the finger.
    const moveTarget = this._selected && this._selected !== sq && this._targets.includes(sq);
    if (!moveTarget && this._canPick(sq)) {
      if (this._selected !== sq) this._select(sq);
      drag.node = this._pieceEls.get(sq) || null;
      drag.pick = true;
    }
  }

  _moveEv(e) {
    const drag = this._drag;
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < DRAG_THRESHOLD) return;
      drag.moved = true;
      if (drag.node) {
        drag.node.classList.remove('is-sliding');
        drag.node.classList.add('is-dragging');
        if (drag.touch) drag.node.classList.add('is-lifted');
        this._root.classList.add('is-dragging');
      }
    }
    if (!drag.node) return;
    const size = drag.rect.width / 8;
    // Touch: the piece floats above the finger so the finger does not hide it.
    const lift = drag.touch ? size * 0.72 : 0;
    const x = e.clientX - drag.rect.left - size / 2;
    const y = e.clientY - drag.rect.top - size / 2 - lift;
    drag.node.style.transform = `translate(${x}px, ${y}px)`;
    const over = this._squareAt(e.clientX, e.clientY);
    if (over !== drag.over) {
      if (drag.over) this._squares.get(drag.over).classList.remove('is-over');
      drag.over = over && this._targets.includes(over) ? over : null;
      if (drag.over) this._squares.get(drag.over).classList.add('is-over');
    }
  }

  _up(e) {
    const drag = this._drag;
    if (!drag || e.pointerId !== drag.id) return;
    this._drag = null;
    try { this._root.releasePointerCapture(e.pointerId); } catch { /* nothing to release */ }
    const dropSq = this._squareAt(e.clientX, e.clientY);
    this._endDragVisual(drag);

    if (drag.moved && drag.node) {
      // A real drag: move when dropped on a target, otherwise snap back.
      const from = drag.sq;
      if (dropSq && dropSq !== from && this._targets.includes(dropSq)) {
        // The piece is already under the finger: place it without a slide.
        const node = drag.node;
        const [x, y] = this._xy(dropSq);
        node.style.transform = `translate(${x * 100}%, ${y * 100}%)`;
        node._away = true;
        this._settleDrop(node, from);
        this._tryMove(from, dropSq);
      } else {
        this._snapBack(drag.node, from);
      }
      return;
    }

    // A tap.
    if (dropSq !== drag.sq) return;
    if (drag.pick) {
      if (this._onSquare) this._onSquare(drag.sq);
      // Second tap on the already selected piece puts it down again.
      if (drag.wasSelected && !this._destroyed) this._select(null);
      return;
    }
    this._activate(drag.sq);
  }

  // If the caller does not accept the move (no setPosition follows), return the piece.
  // While the promotion picker is open the pawn waits on the promotion square.
  _settleDrop(node, from) {
    this._later(() => {
      if (!node._away || !node.isConnected) return;
      if (this._promo) { this._settleDrop(node, from); return; }
      node._away = false;
      this._snapBack(node, from);
    }, 140);
  }

  _snapBack(node, sq) {
    if (!node.isConnected) return;
    if (!reducedMotion()) {
      node.classList.add('is-sliding');
      this._later(() => node.classList.remove('is-sliding'), SLIDE_MS + 60);
    }
    this._place(node, sq);
  }

  _endDragVisual(drag) {
    this._root.classList.remove('is-dragging');
    if (drag.over) this._squares.get(drag.over)?.classList.remove('is-over');
    if (drag.node) drag.node.classList.remove('is-dragging', 'is-lifted');
  }

  _cancelEv(e) {
    const drag = this._drag;
    if (!drag || e.pointerId !== drag.id) return;
    this._cancelDrag();
  }

  _cancelDrag() {
    const drag = this._drag;
    if (!drag) return;
    this._drag = null;
    try { this._root.releasePointerCapture(drag.id); } catch { /* nothing to release */ }
    this._endDragVisual(drag);
    if (drag.node && drag.moved) this._snapBack(drag.node, drag.sq);
  }

  // ---- keyboard -----------------------------------------------------------------

  _roving() {
    for (const [sq, node] of this._squares) node.tabIndex = sq === this._focus ? 0 : -1;
  }

  _setFocus(sq, moveDomFocus) {
    this._focus = sq;
    this._roving();
    if (moveDomFocus) this._squares.get(sq).focus({ preventScroll: true });
  }

  _focusIn(e) {
    const sq = e.target?.dataset?.square;
    if (sq && this._squares.get(sq) === e.target && sq !== this._focus) {
      this._focus = sq;
      this._roving();
    }
  }

  _key(e) {
    if (this._promo) return;      // the picker handles its own keys
    const sq = e.target?.dataset?.square;
    if (!sq || this._squares.get(sq) !== e.target) return;
    const white = this._orientation === 'w';
    let [f, r] = fileRank(sq);
    const step = white ? 1 : -1;
    switch (e.key) {
      case 'ArrowLeft': f -= step; break;
      case 'ArrowRight': f += step; break;
      case 'ArrowUp': r += step; break;
      case 'ArrowDown': r -= step; break;
      case 'Home': f = white ? 0 : 7; break;
      case 'End': f = white ? 7 : 0; break;
      case 'Enter':
      case ' ':
      case 'Spacebar':
        e.preventDefault();
        e.stopPropagation();
        this._activate(sq);
        return;
      case 'Escape':
        if (this._selected) {
          e.preventDefault();
          e.stopPropagation();
          this._select(null);
        }
        return;
      default:
        return;
    }
    e.preventDefault();
    if (f < 0 || f > 7 || r < 0 || r > 7) return;
    this._setFocus(FILES[f] + (r + 1), true);
  }

  // ---- promotion picker ---------------------------------------------------------

  _openPromotion(color, square, resolve) {
    const [x, y] = this._xy(square);
    const scrim = el('div', 'cb-promo-scrim');
    const panel = el('div', 'cb-promo');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'Promote pawn to');
    // The panel hangs from the promotion square towards the middle of the board.
    const down = y < 4;
    panel.classList.add(down ? 'cb-promo-down' : 'cb-promo-up');
    panel.style.setProperty('--cb-x', String(x));
    if (down) panel.style.top = `${y * 12.5}%`;
    else panel.style.bottom = `${(7 - y) * 12.5}%`;

    const buttons = [];
    for (const type of ['q', 'n', 'r', 'b']) {
      const code = color + type.toUpperCase();
      const btn = el('button', 'cb-promo-piece');
      btn.type = 'button';
      btn.dataset.promotion = type;
      btn.setAttribute('aria-label', TYPE_NAME[type.toUpperCase()][0].toUpperCase() + TYPE_NAME[type.toUpperCase()].slice(1));
      const img = el('img');
      img.alt = '';
      img.draggable = false;
      img.src = new URL(code + '.svg', PIECE_URL).href;
      btn.appendChild(img);
      btn.addEventListener('click', () => this._closePromotion(type));
      buttons.push(btn);
    }
    const cancel = el('button', 'cb-promo-cancel');
    cancel.type = 'button';
    cancel.setAttribute('aria-label', 'Cancel');
    const cross = svgEl('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
    cross.appendChild(svgEl('path', { d: 'M7 7l10 10M17 7L7 17' }));
    cancel.appendChild(cross);
    cancel.addEventListener('click', () => this._closePromotion(null));
    buttons.push(cancel);
    if (down) panel.append(...buttons);
    else panel.append(...buttons.slice().reverse());

    scrim.addEventListener('pointerdown', (e) => {
      if (e.target === scrim) { e.preventDefault(); this._closePromotion(null); }
    });
    scrim.addEventListener('keydown', (e) => {
      const i = buttons.indexOf(document.activeElement);
      const dir = down ? 1 : -1;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this._closePromotion(null);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        e.stopPropagation();
        const delta = (e.key === 'ArrowDown' ? 1 : -1) * dir;
        buttons[(i + delta + buttons.length) % buttons.length].focus();
      } else if (e.key === 'Tab') {
        // Keep focus inside the picker while it is open.
        e.preventDefault();
        e.stopPropagation();
        const delta = e.shiftKey ? -1 : 1;
        buttons[(i + delta + buttons.length) % buttons.length].focus();
      } else {
        e.stopPropagation();
      }
    });

    scrim.appendChild(panel);
    this._root.appendChild(scrim);
    this._root.classList.add('has-promo');
    const before = document.activeElement;
    this._promo = { scrim, resolve, before };
    buttons[0].focus({ preventScroll: true });
  }

  _closePromotion(value) {
    const promo = this._promo;
    if (!promo) return;
    this._promo = null;
    promo.scrim.remove();
    this._root.classList.remove('has-promo');
    if (promo.before && promo.before.isConnected && this._root.contains(promo.before)) {
      promo.before.focus({ preventScroll: true });
    }
    promo.resolve(value);
  }
}

export default Board;
