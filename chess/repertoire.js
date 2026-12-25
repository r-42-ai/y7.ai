// Repertoire view: chapter list, starter lines, PGN import, and the chapter page
// (board + move tree, with an Edit mode). Text from PGNs and names only ever goes
// into the DOM as text nodes.
import { STARTERS } from './starter.js';
import { parsePgn, toPgn, newGame, addMove, removeNode, promoteNode, walk, nagSymbol } from './pgn.js';
import { Position } from './rules.js';
import { loadChapter, buildIndex } from './model.js';
import { newId } from './store.js';
import { Board } from './board.js';
import { icon } from './icons.js';

const MAX_PGN_CHARS = 2 * 1024 * 1024;
const E4_DEFENCES = ['b-e5', 'b-caro-kann', 'b-french', 'b-sicilian'];

// ---------- small helpers ----------

function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) {
    for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else el.setAttribute(k, v === true ? '' : String(v));
    }
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    el.append(kid);   // strings become text nodes
  }
  return el;
}

function ic(name, size = 20) {
  try { return icon(name, { size }); } catch { return null; }
}

const colorName = (c) => (c === 'b' ? 'Black' : 'White');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const sideToMove = (node) => node.fen.split(' ')[1];
const realHeader = (v) => typeof v === 'string' && v.trim() !== '' && !/^[?\s]+$/.test(v);

function countMoves(games) {
  let n = 0;
  for (const g of games) walk(g.root, () => { n++; });
  return n;
}

// Same rule as model.buildIndex: a position with the user to move and at least one move.
function countCards(games, color) {
  const keys = new Set();
  for (const g of games) {
    const stack = [g.root];
    while (stack.length) {
      const node = stack.pop();
      if (node.children.length && sideToMove(node) === color) keys.add(node.key);
      for (const c of node.children) stack.push(c);
    }
  }
  return keys.size;
}

function subtreeSize(node) {
  let n = 0;
  const stack = [node];
  while (stack.length) {
    const x = stack.pop();
    n++;
    for (const c of x.children) stack.push(c);
  }
  return n;
}

function moveNumber(node) {
  return Number(node.parent.fen.split(' ')[5]) || 1;
}

function moveLabel(node) {
  if (!node.parent) return 'the start position';
  return `${moveNumber(node)}${node.color === 'w' ? '.' : '…'} ${node.san}`;
}

function slug(name) {
  const s = String(name || '').normalize('NFKD').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  return s || 'chapter';
}

function download(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/x-chess-pgn' }));
  const a = h('a', { href: url, download: filename, hidden: true });
  document.body.append(a);
  a.click();
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1000);
}

function guessName(games) {
  const hd = (games[0] && games[0].headers) || {};
  if (realHeader(hd.Event)) return hd.Event.trim();
  if (realHeader(hd.Opening)) return hd.Opening.trim();
  if (realHeader(hd.White) && realHeader(hd.Black)) return `${hd.White.trim()} - ${hd.Black.trim()}`;
  return '';
}

function guessColor(games) {
  for (const g of games) {
    const hd = g.headers || {};
    if (/^\s*repertoire\s*$/i.test(hd.White || '')) return 'w';
    if (/^\s*repertoire\s*$/i.test(hd.Black || '')) return 'b';
  }
  return 'w';
}

function gameLabel(game, i) {
  const hd = game.headers || {};
  let text = '';
  if (realHeader(hd.Event)) text = hd.Event.trim();
  else if (realHeader(hd.White) && realHeader(hd.Black)) text = `${hd.White.trim()} - ${hd.Black.trim()}`;
  else {
    const sans = [];
    for (let n = game.root.children[0]; n && sans.length < 4; n = n.children[0]) sans.push(n.san);
    text = sans.length ? sans.join(' ') : 'Empty game';
  }
  return `${i + 1}. ${text.slice(0, 70)}`;
}

function chip(color) {
  return h('span', { class: `pill rep-chip rep-chip-${color === 'b' ? 'b' : 'w'}` }, h('i', { 'aria-hidden': 'true' }), colorName(color));
}

function button(cls, label, iconName) {
  return h('button', { type: 'button', class: cls }, iconName ? ic(iconName) : null, label);
}

function openDialog(scope, title, { wide = false } = {}) {
  const dlg = h('dialog', { class: 'dialog rep-dialog' + (wide ? ' wide' : ''), 'aria-label': title });
  const body = h('div', { class: 'stack rep-dialog-body' });
  const actions = h('div', { class: 'dialog-actions' });
  dlg.append(h('h2', null, title), body, actions);
  const close = () => { if (dlg.open) dlg.close(); else dlg.remove(); };
  dlg.addEventListener('close', () => { dlg.remove(); scope.dialogs.delete(dlg); });
  // Close on a press that starts AND ends on the backdrop (not a text selection that ends there).
  let downOnBackdrop = false;
  dlg.addEventListener('pointerdown', (e) => { downOnBackdrop = e.target === dlg; });
  dlg.addEventListener('click', (e) => { if (e.target === dlg && downOnBackdrop) close(); });
  scope.dialogs.add(dlg);
  document.body.append(dlg);
  if (typeof dlg.showModal === 'function') dlg.showModal();
  else dlg.setAttribute('open', '');
  return { dlg, body, actions, close };
}

function colorSeg(initial, onPick) {
  let value = initial === 'b' ? 'b' : 'w';
  const w = h('button', { type: 'button' }, 'White');
  const b = h('button', { type: 'button' }, 'Black');
  const el = h('div', { class: 'seg block', role: 'group', 'aria-label': 'Your colour' }, w, b);
  const paint = () => {
    w.setAttribute('aria-pressed', String(value === 'w'));
    b.setAttribute('aria-pressed', String(value === 'b'));
  };
  const set = (c) => { value = c === 'b' ? 'b' : 'w'; paint(); };
  w.addEventListener('click', () => { set('w'); if (onPick) onPick('w'); });
  b.addEventListener('click', () => { set('b'); if (onPick) onPick('b'); });
  paint();
  return { el, set, get value() { return value; } };
}

function field(label, control, hint) {
  return h('label', { class: 'field' }, h('span', null, label), control, hint ? h('span', { class: 'hint' }, hint) : null);
}

// ---------- shared chapter actions ----------

function exportChapter(ctx, chapter) {
  try {
    download(`${slug(chapter.name)}.pgn`, chapter.pgn || '*\n');
    ctx.toast('PGN file downloaded', 'good');
  } catch {
    ctx.toast('The file could not be created in this browser.', 'bad');
  }
}

function askDelete(ctx, scope, chapter, done) {
  const d = openDialog(scope, 'Delete this chapter?');
  const box = h('input', { type: 'checkbox' });
  d.body.append(
    h('p', { class: 'dialog-text soft' }, `"${chapter.name}" and all its lines are removed from this device. Export it first if you might want it back.`),
    h('label', { class: 'rep-check' }, box, h('span', null,
      h('b', null, 'Also remove its learning progress'),
      h('small', { class: 'muted' }, 'Left unticked, your progress is kept and comes back if you add these lines again.'))),
  );
  const cancel = button('btn ghost', 'Cancel');
  const del = button('btn danger', 'Delete chapter', 'trash');
  d.actions.append(cancel, del);
  cancel.addEventListener('click', d.close);
  del.addEventListener('click', () => {
    const { state } = ctx;
    const i = state.chapters.indexOf(chapter);
    if (i >= 0) {
      if (box.checked) {
        // Only cards no other chapter uses.
        const others = new Set();
        for (const ch of state.chapters) {
          if (ch !== chapter) for (const k of buildIndex(ch).cards.keys()) others.add(k);
        }
        for (const k of buildIndex(chapter).cards.keys()) {
          if (!others.has(k)) delete state.cards[k];
        }
      }
      state.chapters.splice(i, 1);
      ctx.save();
      ctx.toast('Chapter deleted');
    }
    d.close();
    done();
  });
  cancel.focus();
}

// ---------- chapter list ----------

function listPage(root, ctx, scope) {
  const { state } = ctx;
  const page = h('div', { class: 'rep-page stack loose' });
  const listBox = h('div', { class: 'rep-list-box' });

  const tile = (iconName, title, text, primary) => h('button', { type: 'button', class: 'rep-tile' + (primary ? ' primary' : '') },
    h('span', { class: 'rep-tile-icon', 'aria-hidden': 'true' }, ic(iconName, 24)),
    h('span', { class: 'rep-tile-text' }, h('b', null, title), h('span', null, text)));
  const tStarter = tile('star', 'Add starter lines', 'Ready-made openings for White and Black', true);
  const tImport = tile('upload', 'Import PGN', 'Paste a study or choose a .pgn file');
  const tNew = tile('plus', 'New empty chapter', 'Build your own lines on the board');
  tStarter.addEventListener('click', starterDialog);
  tImport.addEventListener('click', importDialog);
  tNew.addEventListener('click', newDialog);

  page.append(
    h('header', { class: 'page-head' }, h('h1', null, 'Repertoire'),
      h('p', { class: 'muted' }, 'The openings you want to know by heart. Each chapter is drilled in Train.')),
    h('div', { class: 'rep-tiles' }, tStarter, tImport, tNew),
    listBox,
  );
  root.append(page);
  render();

  function render() {
    if (!scope.alive) return;
    if (!state.chapters.length) {
      listBox.replaceChildren(h('div', { class: 'card flat empty' },
        h('img', { src: 'art/empty.svg', alt: '', width: '480', height: '320' }),
        h('h2', null, 'No repertoire yet'),
        h('p', null, 'Start with a few built-in lines, bring your own PGN, or build a chapter move by move.')));
      return;
    }
    const grid = h('ul', { class: 'rep-grid' });
    for (const ch of state.chapters) grid.append(chapterCard(ch));
    const total = state.chapters.length;
    listBox.replaceChildren(
      h('div', { class: 'row between rep-list-head' }, h('h2', null, 'Your chapters'),
        h('span', { class: 'muted small' }, plural(total, 'chapter', 'chapters'))),
      grid);
  }

  function chapterCard(ch) {
    let cards = 0;
    let games = 0;
    let errors = [];
    try {
      cards = buildIndex(ch).cards.size;
      const loaded = loadChapter(ch);
      games = loaded.games.length;
      errors = loaded.errors;
    } catch (err) {
      errors = [String((err && err.message) || err)];
    }
    const enabled = ch.enabled !== false;
    const href = `#/repertoire/${encodeURIComponent(ch.id)}`;
    const sw = h('button', { type: 'button', class: 'switch', role: 'switch', 'aria-checked': String(enabled), 'aria-label': `Train ${ch.name}` });
    const li = h('li', { class: 'card rep-card' + (enabled ? '' : ' off') });
    sw.addEventListener('click', () => {
      const on = sw.getAttribute('aria-checked') !== 'true';
      sw.setAttribute('aria-checked', String(on));
      ch.enabled = on;
      li.classList.toggle('off', !on);
      state_line.textContent = on ? 'In training' : 'Paused';
      ctx.save();
    });
    const state_line = h('span', { class: 'muted small rep-onoff' }, enabled ? 'In training' : 'Paused');
    const meta = [plural(cards, 'position to learn', 'positions to learn')];
    if (games > 1) meta.push(plural(games, 'game', 'games'));
    const exp = h('button', { type: 'button', class: 'btn icon small ghost', 'aria-label': `Export ${ch.name} as PGN`, title: 'Export PGN' }, ic('download', 18));
    const del = h('button', { type: 'button', class: 'btn icon small ghost', 'aria-label': `Delete ${ch.name}`, title: 'Delete' }, ic('trash', 18));
    exp.addEventListener('click', () => exportChapter(ctx, ch));
    del.addEventListener('click', () => askDelete(ctx, scope, ch, render));
    li.append(...[
      h('div', { class: 'rep-card-top' },
        h('div', { class: 'grow' },
          h('h3', { class: 'rep-card-name' }, h('a', { href }, ch.name || 'Untitled chapter')),
          h('p', { class: 'rep-card-meta' }, chip(ch.color), h('span', { class: 'muted small' }, meta.join(' · ')))),
        h('div', { class: 'rep-card-switch' }, sw, state_line)),
      errors.length ? h('p', { class: 'rep-warn small' }, ic('warning', 18),
        h('span', null, `${plural(errors.length, 'move', 'moves')} could not be read. ${errors[0]}`)) : null,
      h('div', { class: 'rep-card-actions' },
        h('a', { class: 'btn small', href }, ic('book', 18), 'Open'),
        h('a', { class: 'btn small ghost', href: `#/train?chapter=${encodeURIComponent(ch.id)}` }, ic('train', 18), 'Train'),
        h('span', { class: 'grow' }), exp, del),
    ].filter(Boolean));
    return li;
  }

  function starterDialog() {
    const d = openDialog(scope, 'Add starter lines', { wide: true });
    d.body.append(h('p', { class: 'soft' }, 'Short, sound lines with the idea behind each move. Add what you play; you can edit everything afterwards.'));
    const groups = [
      ['You play White', STARTERS.filter((s) => s.color === 'w')],
      ['Black against 1.e4', STARTERS.filter((s) => s.color === 'b' && E4_DEFENCES.includes(s.id))],
      ['Black against 1.d4', STARTERS.filter((s) => s.color === 'b' && !E4_DEFENCES.includes(s.id))],
    ];
    for (const [title, items] of groups) {
      if (!items.length) continue;
      const ul = h('ul', { class: 'list rep-starters' });
      for (const s of items) {
        const has = () => state.chapters.some((c) => c.starterId === s.id);
        const add = button('btn small', 'Add', 'plus');
        add.setAttribute('aria-label', `Add ${s.name}`);
        const paint = () => {
          if (!has()) return;
          add.replaceChildren(...[ic('check', 18), 'Added'].filter(Boolean));
          add.disabled = true;
          add.classList.add('added');
          add.setAttribute('aria-label', `${s.name}: added`);
        };
        add.addEventListener('click', () => {
          if (has()) return paint();
          state.chapters.push({
            id: newId(), name: s.name, color: s.color, pgn: s.pgn, enabled: true,
            created: ctx.now(), source: 'starter', starterId: s.id,
          });
          ctx.save();
          paint();
          render();
        });
        paint();
        ul.append(h('li', { class: 'rep-starter' },
          h('div', { class: 'grow' }, h('h4', null, s.name), h('p', { class: 'muted small' }, s.description)), add));
      }
      d.body.append(h('section', { class: 'rep-group' }, h('h3', null, h('i', { class: 'rep-dot rep-dot-' + items[0].color, 'aria-hidden': 'true' }), title), ul));
    }
    const done = button('btn primary', 'Done');
    done.addEventListener('click', d.close);
    d.actions.append(done);
  }

  function newDialog() {
    const d = openDialog(scope, 'New empty chapter');
    const name = h('input', { type: 'text', maxlength: '80', placeholder: 'For example: My Scotch Game', autocomplete: 'off' });
    const seg = colorSeg('w');
    d.body.append(field('Name', name), h('div', { class: 'field' }, h('span', null, 'You play'), seg.el),
      h('p', { class: 'muted small' }, 'The chapter opens in Edit mode: play moves on the board to add them.'));
    const cancel = button('btn ghost', 'Cancel');
    const create = button('btn primary', 'Create chapter');
    d.actions.append(cancel, create);
    cancel.addEventListener('click', d.close);
    const go = () => {
      const ch = {
        id: newId(), name: name.value.trim() || 'New chapter', color: seg.value, pgn: '',
        enabled: true, created: ctx.now(), source: 'manual',
      };
      state.chapters.push(ch);
      ctx.save();
      d.close();
      ctx.navigate(`#/repertoire/${encodeURIComponent(ch.id)}?edit=1`);
    };
    create.addEventListener('click', go);
    name.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    name.focus();
  }

  function importDialog() {
    const d = openDialog(scope, 'Import PGN', { wide: true });
    const ta = h('textarea', {
      rows: '6', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', class: 'rep-pgn-input',
      placeholder: '1. e4 e5 2. Nf3 Nc6 (2... Nf6 3. Nxe5) 3. Bb5 *',
    });
    const file = h('input', { type: 'file', accept: '.pgn,.txt,text/plain,application/x-chess-pgn,application/vnd.chess-pgn', hidden: true, tabindex: '-1' });
    const pick = button('btn small', 'Choose a .pgn file', 'upload');
    const fileNote = h('span', { class: 'muted small rep-file-note' });
    const name = h('input', { type: 'text', maxlength: '80', autocomplete: 'off', placeholder: 'Chapter name' });
    let parsed = null;
    let nameTouched = false;
    let colorTouched = false;
    let timer = 0;
    const seg = colorSeg('w', () => { colorTouched = true; paint(); });
    const preview = h('div', { class: 'rep-preview', 'aria-live': 'polite' });
    const cancel = button('btn ghost', 'Cancel');
    const save = button('btn primary', 'Import chapter', 'check');
    save.disabled = true;

    d.body.append(
      field('PGN text', ta, 'Variations, comments and several games are kept. Everything becomes one chapter.'),
      h('div', { class: 'row' }, pick, fileNote, file),
      h('div', { class: 'rep-import-row' }, field('Chapter name', name), h('div', { class: 'field' }, h('span', null, 'You play'), seg.el)),
      preview,
    );
    d.actions.append(cancel, save);

    const note = (text, kind) => h('p', { class: 'rep-note' + (kind ? ' ' + kind : '') }, kind === 'bad' ? ic('warning', 18) : null, h('span', null, text));

    function paint() {
      save.disabled = true;
      if (!parsed) {
        preview.replaceChildren(note('Paste a PGN above or choose a file to see what will be imported.'));
        return;
      }
      if (parsed.tooBig) {
        preview.replaceChildren(note('This is more than 2 MB of PGN. Split it into smaller files and import them one by one.', 'bad'));
        return;
      }
      const { games, moves, errors } = parsed;
      const kids = [];
      if (moves > 0) {
        const stat = (n, label) => h('div', { class: 'stat' }, h('b', null, String(n)), h('span', null, label));
        kids.push(h('div', { class: 'stats' },
          stat(games.length, games.length === 1 ? 'Game' : 'Games'),
          stat(moves, moves === 1 ? 'Move' : 'Moves'),
          stat(countCards(games, seg.value), 'To learn')));
        save.disabled = false;
      } else {
        kids.push(note('No moves could be read from this text.', 'bad'));
      }
      if (errors.length) {
        const ul = h('ul', { class: 'rep-errors' });
        for (const e of errors.slice(0, 10)) ul.append(h('li', null, e));
        if (errors.length > 10) ul.append(h('li', { class: 'muted' }, `and ${errors.length - 10} more`));
        kids.push(h('div', { class: 'rep-errorbox' },
          h('p', { class: 'rep-warn small' }, ic('warning', 18), h('b', null,
            `${plural(errors.length, 'problem', 'problems')} found. ${moves > 0 ? 'Everything else will be imported.' : ''}`)),
          ul));
      }
      preview.replaceChildren(...kids);
    }

    function analyse() {
      const text = ta.value;
      if (!text.trim()) parsed = null;
      else if (text.length > MAX_PGN_CHARS) parsed = { tooBig: true };
      else {
        let games = [];
        try { games = parsePgn(text); } catch { games = []; }
        const errors = [];
        for (const g of games) errors.push(...g.errors);
        parsed = { games, moves: countMoves(games), errors };
        if (!colorTouched) seg.set(guessColor(games));
        if (!nameTouched) name.value = guessName(games).slice(0, 80);
      }
      paint();
    }

    ta.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(analyse, 250); });
    ta.addEventListener('change', () => { clearTimeout(timer); analyse(); });
    name.addEventListener('input', () => { nameTouched = name.value.trim() !== ''; });
    pick.addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      const f = file.files && file.files[0];
      file.value = '';
      if (!f) return;
      if (f.size > MAX_PGN_CHARS) {
        fileNote.textContent = '';
        parsed = { tooBig: true };
        paint();
        return;
      }
      try {
        const text = await f.text();
        if (!scope.alive || !d.dlg.isConnected) return;
        ta.value = text;
        fileNote.textContent = f.name;
        clearTimeout(timer);
        analyse();
      } catch {
        ctx.toast('The file could not be read.', 'bad');
      }
    });
    cancel.addEventListener('click', d.close);
    save.addEventListener('click', () => {
      clearTimeout(timer);
      analyse();
      if (!parsed || parsed.tooBig || !parsed.moves) return;
      const ch = {
        id: newId(), name: name.value.trim() || 'Imported lines', color: seg.value,
        pgn: toPgn(parsed.games), enabled: true, created: ctx.now(), source: 'import',
      };
      state.chapters.push(ch);
      ctx.save();
      d.close();
      ctx.toast(`Imported "${ch.name}"`, 'good');
      render();
    });
    d.dlg.addEventListener('close', () => clearTimeout(timer));
    paint();
    ta.focus();
  }
}

// ---------- chapter page ----------

function chapterPage(root, ctx, scope) {
  const { state } = ctx;
  const chapter = state.chapters.find((c) => c.id === ctx.params[0]);
  if (!chapter) {
    root.append(h('div', { class: 'card flat empty' },
      h('img', { src: 'art/empty.svg', alt: '', width: '480', height: '320' }),
      h('h1', null, 'Chapter not found'),
      h('p', null, 'It may have been deleted or belongs to another device.'),
      h('a', { class: 'btn primary', href: '#/repertoire' }, 'Back to the repertoire')));
    return;
  }

  // The cached tree: after every change chapter.pgn is rewritten from it (see commit()).
  const loaded = loadChapter(chapter);
  const games = loaded.games;
  const parseErrors = loaded.errors.slice();
  if (!games.length) games.push(newGame({ Event: chapter.name || 'Chapter' }));

  let gi = 0;
  let current = games[0].root;
  let pos = new Position(current.fen);
  let editing = ctx.query.get('edit') === '1';
  let commentNode = null;
  let hintTimer = 0;
  const buttons = new Map();   // node -> move button

  // --- header
  const title = h('h1', { class: 'rep-title' }, chapter.name || 'Untitled chapter');
  const chipBox = h('span', { class: 'rep-chipbox' });
  const countEl = h('span', { class: 'muted small' });
  const editSw = h('button', { type: 'button', class: 'switch', role: 'switch', 'aria-checked': String(editing), 'aria-label': 'Edit mode' });
  const menuBtn = h('button', { type: 'button', class: 'btn icon', 'aria-label': 'Chapter actions: rename, colour, export, delete', title: 'Rename, colour, export, delete', 'aria-haspopup': 'true', 'aria-expanded': 'false' }, ic('more'));
  const menuItem = (label, iconName, cls) => h('button', { type: 'button', class: 'rep-menu-item' + (cls ? ' ' + cls : ''), role: 'menuitem' }, ic(iconName, 18), h('span', null, label));
  const mRename = menuItem('Rename', 'edit');
  const mColor = menuItem('', 'flip');
  const mExport = menuItem('Export PGN', 'download');
  const mDelete = menuItem('Delete chapter', 'trash', 'danger');
  const menu = h('div', { class: 'rep-menu', role: 'menu', hidden: true }, mRename, mColor, mExport, mDelete);

  const head = h('header', { class: 'rep-head' },
    h('div', { class: 'rep-head-bar' },
      h('a', { class: 'rep-back', href: '#/repertoire' }, ic('back', 18), 'Repertoire'),
      h('span', { class: 'grow' }),
      h('label', { class: 'rep-edit-toggle' }, h('span', null, 'Edit'), editSw),
      h('div', { class: 'rep-menu-wrap' }, menuBtn, menu)),
    title,
    h('div', { class: 'rep-head-meta' }, chipBox, countEl));

  // --- board column
  const boardEl = h('div', { class: 'rep-board' });
  const nav = {};
  const navBtn = (key, iconName, label) => {
    nav[key] = h('button', { type: 'button', class: 'btn icon', 'aria-label': label, title: label }, ic(iconName));
    return nav[key];
  };
  const navRow = h('div', { class: 'rep-nav', role: 'group', 'aria-label': 'Move navigation' },
    navBtn('first', 'first', 'Start position'), navBtn('prev', 'prev', 'Previous move'),
    navBtn('next', 'next', 'Next move'), navBtn('last', 'last', 'End of the line'),
    navBtn('flip', 'flip', 'Flip board'));
  const hintEl = h('p', { class: 'rep-hint small', role: 'status' });
  const boardCol = h('div', { class: 'rep-boardcol' }, h('div', { class: 'boardwrap' }, boardEl), navRow, hintEl);

  // --- side panel
  const gameSel = h('select', { 'aria-label': 'Game' });
  const gameField = h('label', { class: 'field rep-gamefield' }, h('span', null, 'Game'), gameSel);
  const treeBox = h('div', { class: 'rep-tree', tabindex: '-1' });
  const commentView = h('div', { class: 'rep-comment' });
  const commentLabel = h('span', null, 'Comment');
  const commentTa = h('textarea', { rows: '3', class: 'rep-comment-input', placeholder: 'Why this move? A plan, a trap, a reminder.' });
  const commentEdit = h('label', { class: 'field' }, commentLabel, commentTa);
  const bDelete = button('btn small danger', 'Delete from here', 'trash');
  const bMain = button('btn small', 'Make main line', 'star');
  const bNewLine = button('btn small', 'New line', 'first');
  bNewLine.append(h('span', { class: 'rep-long' }, '\u00a0from start'));   // dropped on phones, where space is tight
  const bAddGame = button('btn small', 'Add game', 'plus');
  const tools = h('div', { class: 'rep-tools' },
    commentEdit, h('div', { class: 'rep-toolrow' }, bMain, bDelete, bNewLine, bAddGame));
  let errorBox = null;
  if (parseErrors.length) {
    const ul = h('ul', { class: 'rep-errors' });
    for (const e of parseErrors.slice(0, 10)) ul.append(h('li', null, e));
    if (parseErrors.length > 10) ul.append(h('li', { class: 'muted' }, `and ${parseErrors.length - 10} more`));
    errorBox = h('details', { class: 'rep-errorbox' },
      h('summary', { class: 'rep-warn small' }, ic('warning', 18),
        h('span', null, `${plural(parseErrors.length, 'move', 'moves')} in the saved PGN could not be read`)), ul);
  }
  const side = h('aside', { class: 'rep-side stack' }, gameField,
    h('section', { class: 'card rep-treecard', 'aria-label': 'Moves' }, treeBox, commentView), tools, errorBox);

  const page = h('div', { class: 'rep-page rep-chapter' }, head, h('div', { class: 'split' }, boardCol, side));
  root.append(page);

  const board = new Board(boardEl, {
    orientation: chapter.color === 'b' ? 'b' : 'w',
    coordinates: !state.settings || state.settings.showCoordinates !== false,
    movable: (sq) => { const p = pos.get(sq); return !!p && p.color === pos.turn; },
    targets: (sq) => [...new Set(pos.moves({ square: sq }).map((m) => m.to))],
    onMove: (from, to) => { onBoardMove(from, to); },
  });
  scope.cleanups.push(() => board.destroy(), () => clearTimeout(hintTimer));

  // --- behaviour

  // The line under the board: a standing tip, replaced for a moment by feedback.
  function restHint() {
    clearTimeout(hintTimer);
    hintEl.textContent = editing
      ? 'Edit is on: moves you play are added.'
      : 'Play a move or tap one to browse.';
    hintEl.className = 'rep-hint small';
  }
  function hint(text, kind, ms = 3600) {
    clearTimeout(hintTimer);
    hintEl.textContent = text;
    hintEl.className = 'rep-hint small show' + (kind ? ' ' + kind : '');
    hintTimer = setTimeout(restHint, ms);
  }

  function commit() {
    chapter.pgn = toPgn(games);
    ctx.save();
    paintMeta();
  }

  function paintMeta() {
    chipBox.replaceChildren(chip(chapter.color));
    countEl.textContent = plural(countCards(games, chapter.color), 'position to learn', 'positions to learn');
    mColor.lastChild.textContent = `Play as ${colorName(chapter.color === 'b' ? 'w' : 'b')}`;
  }

  function paintGames() {
    gameField.hidden = games.length < 2;
    gameSel.replaceChildren(...games.map((g, i) => h('option', { value: String(i) }, gameLabel(g, i))));
    gameSel.value = String(gi);
  }

  function moveButton(node, withNumber) {
    const b = h('button', { type: 'button', class: 'mt-move' });
    if (withNumber) b.append(h('span', { class: 'mt-num' }, `${moveNumber(node)}${node.color === 'w' ? '.' : '…'}`));
    b.append(h('span', { class: 'mt-san' }, node.san));
    const glyphs = node.nags.map(nagSymbol).filter(Boolean).join('');
    if (glyphs) b.append(h('span', { class: 'mt-nag' }, glyphs));
    b.addEventListener('click', () => select(node));
    buttons.set(node, b);
    return b;
  }

  // One line as flowing text; the alternatives to a move follow it as indented blocks.
  function renderSeq(box, first) {
    let flow = h('div', { class: 'mt-flow' });
    box.append(flow);
    let needNumber = true;
    for (let n = first; n; n = n.children[0]) {
      flow.append(moveButton(n, needNumber || n.color === 'w'), ' ');
      needNumber = false;
      if (n.comment) {
        flow.append(h('span', { class: 'mt-comment' }, n.comment), ' ');
        needNumber = true;
      }
      const sibs = n.parent.children[0] === n ? n.parent.children.slice(1) : [];
      if (sibs.length) {
        for (const s of sibs) {
          const block = h('div', { class: 'mt-var' });
          renderSeq(block, s);
          box.append(block);
        }
        if (n.children[0]) {
          flow = h('div', { class: 'mt-flow' });
          box.append(flow);
        }
        needNumber = true;
      }
    }
  }

  function renderTree() {
    buttons.clear();
    const game = games[gi];
    const box = h('div', { class: 'mt' });
    if (game.root.comment) box.append(h('p', { class: 'mt-comment mt-intro' }, game.root.comment));
    if (game.root.children.length) renderSeq(box, game.root.children[0]);
    else {
      box.append(h('p', { class: 'muted rep-nomoves' }, editing
        ? 'No moves yet. Play the first move on the board.'
        : 'No moves yet. Switch on Edit and play moves on the board to add them.'));
    }
    treeBox.replaceChildren(box);
    paintCurrent();
  }

  function paintCurrent() {
    for (const el of treeBox.querySelectorAll('.mt-move[aria-current]')) el.removeAttribute('aria-current');
    const b = buttons.get(current);
    if (b) {
      b.setAttribute('aria-current', 'true');
      const r = b.getBoundingClientRect();
      const t = treeBox.getBoundingClientRect();
      if (r.top < t.top + 10) treeBox.scrollTop -= t.top + 10 - r.top;
      else if (r.bottom > t.bottom - 10) treeBox.scrollTop += r.bottom - t.bottom + 10;
    } else {
      treeBox.scrollTop = 0;
    }
  }

  function paintPanel() {
    const atRoot = !current.parent;
    nav.first.disabled = atRoot;
    nav.prev.disabled = atRoot;
    nav.next.disabled = !current.children.length;
    nav.last.disabled = !current.children.length;
    // comment
    commentNode = current;
    commentTa.value = current.comment || '';
    commentLabel.textContent = atRoot ? 'Note before the first move' : `Comment on ${moveLabel(current)}`;
    if (!editing && current.comment && !atRoot) {
      commentView.replaceChildren(h('b', null, moveLabel(current)), h('p', null, current.comment));
      commentView.hidden = false;
    } else {
      commentView.hidden = true;
    }
    // tools
    tools.hidden = !editing;
    bDelete.disabled = atRoot;
    bMain.disabled = !sideLineRoot(current);
    page.classList.toggle('editing', editing);
  }

  // Nearest move on the way back to the start that is not the first choice of its parent.
  function sideLineRoot(node) {
    for (let n = node; n && n.parent; n = n.parent) {
      if (n.parent.children[0] !== n) return n;
    }
    return null;
  }

  function saveComment() {
    const node = commentNode;
    if (!node || !editing) return;
    const text = commentTa.value.replace(/\{/g, '(').replace(/\}/g, ')').replace(/\s+/g, ' ').trim();
    if (text === (node.comment || '')) return;
    node.comment = text;
    commit();
    // Update in place: rebuilding the tree here would swallow a click that is under way.
    const b = buttons.get(node);
    if (!b) { renderTree(); return; }
    const next = b.nextElementSibling;
    const has = next && next.classList.contains('mt-comment');
    if (text && has) next.textContent = text;
    else if (text) b.after(' ', h('span', { class: 'mt-comment' }, text));
    else if (has) next.remove();
    // A comment splits the line, so the reply shows its move number again (as it will after a reload).
    const reply = text && node.children[0];
    const rb = reply ? buttons.get(reply) : null;
    if (rb && !rb.querySelector('.mt-num')) {
      rb.prepend(h('span', { class: 'mt-num' }, `${moveNumber(reply)}${reply.color === 'w' ? '.' : '…'}`));
    }
  }

  function select(node, { animate = true } = {}) {
    if (commentNode && commentNode !== node) saveComment();
    current = node;
    pos = new Position(node.fen);
    board.setPosition(pos.pieces(), { animate });
    if (node.parent) board.setLastMove(node.from, node.to);
    else board.setLastMove(null, null);
    board.setCheck(pos.inCheck() ? pos.kingSquare(pos.turn) : null);
    paintCurrent();
    paintPanel();
  }

  async function onBoardMove(from, to) {
    const node = current;
    const legal = pos.moves({ square: from }).filter((m) => m.to === to);
    const reject = () => board.setPosition(pos.pieces());
    if (!legal.length) return reject();
    const known = node.children.filter((c) => c.from === from && c.to === to);
    if (!editing && !known.length) {
      reject();
      hint('That move is not in this chapter. Switch on Edit to add moves.');
      return;
    }
    let promotion = null;
    if (legal.some((m) => m.promotion)) {
      if (!editing && known.length === 1) promotion = known[0].promotion;
      else promotion = await board.askPromotion(pos.turn, to);
      if (!scope.alive || current !== node) return;
      if (!promotion) return reject();
    }
    const uci = from + to + (promotion || '');
    const existing = node.children.find((c) => c.uci === uci);
    if (existing) return select(existing);
    if (!editing) {
      reject();
      hint('That move is not in this chapter. Switch on Edit to add moves.');
      return;
    }
    const child = addMove(node, promotion ? { from, to, promotion } : { from, to });
    if (!child) return reject();
    commit();
    renderTree();
    select(child);
    if (child.color === chapter.color && node.children.length > 1) {
      hint('You now have two answers here; the trainer accepts either.', 'warn', 6000);
    }
  }

  function step(dir) {
    if (dir < 0 && current.parent) select(current.parent);
    else if (dir > 0 && current.children[0]) select(current.children[0]);
  }
  function sibling(dir) {
    const p = current.parent;
    if (!p || p.children.length < 2) return;
    const i = p.children.indexOf(current) + dir;
    if (i >= 0 && i < p.children.length) select(p.children[i]);
  }
  function toEnd() {
    let n = current;
    while (n.children[0]) n = n.children[0];
    if (n !== current) select(n, { animate: false });
  }
  function toStart() {
    if (current.parent) select(games[gi].root, { animate: false });
  }

  nav.first.addEventListener('click', toStart);
  nav.prev.addEventListener('click', () => step(-1));
  nav.next.addEventListener('click', () => step(1));
  nav.last.addEventListener('click', toEnd);
  nav.flip.addEventListener('click', () => board.setOrientation(board.orientation === 'w' ? 'b' : 'w'));

  const onKey = (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target;
    if (t && t.closest && t.closest('input, textarea, select, dialog, .cb, [contenteditable]')) {
      if (e.key === 'Escape' && !menu.hidden) closeMenu();
      return;
    }
    if (document.querySelector('dialog[open]')) return;
    let used = true;
    if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowUp') sibling(-1);
    else if (e.key === 'ArrowDown') sibling(1);
    else if (e.key === 'Home') toStart();
    else if (e.key === 'End') toEnd();
    else if (e.key === 'Escape' && !menu.hidden) closeMenu();
    else used = false;
    if (used) e.preventDefault();
  };
  document.addEventListener('keydown', onKey);
  scope.cleanups.push(() => document.removeEventListener('keydown', onKey));

  // --- edit mode
  editSw.addEventListener('click', () => {
    if (editing) saveComment();
    editing = !editing;
    editSw.setAttribute('aria-checked', String(editing));
    if (!games[gi].root.children.length) renderTree();
    paintPanel();
    paintCurrent();   // the tree changes height with the tools
    restHint();
  });
  commentTa.addEventListener('blur', saveComment);
  commentTa.addEventListener('change', saveComment);

  bDelete.addEventListener('click', async () => {
    const node = current;
    if (!node.parent) return;
    const n = subtreeSize(node);
    if (n > 3) {
      const ok = await ctx.confirm(`Delete ${n} moves?\n\n${moveLabel(node)} and everything after it is removed from this chapter.`, 'Delete', { danger: true });
      if (!ok || !scope.alive || current !== node) return;
    }
    commentNode = null;
    const parent = removeNode(node) || games[gi].root;
    commit();
    renderTree();
    select(parent);
  });
  bMain.addEventListener('click', () => {
    const node = sideLineRoot(current);
    if (!node) return;
    saveComment();
    promoteNode(node);
    commit();
    renderTree();
    paintPanel();
    hint(`${moveLabel(node)} is now the main line here.`);
  });
  bNewLine.addEventListener('click', () => {
    select(games[gi].root, { animate: false });
    hint('Start position: play the first move of the new line.');
  });
  bAddGame.addEventListener('click', () => {
    saveComment();
    games.push(newGame({ Event: `${chapter.name || 'Chapter'} ${games.length + 1}` }));
    gi = games.length - 1;
    commit();
    paintGames();
    renderTree();
    select(games[gi].root, { animate: false });
    hint('New game added. Play its first move on the board.');
  });
  gameSel.addEventListener('change', () => {
    const i = Number(gameSel.value);
    if (!games[i]) return;
    saveComment();
    gi = i;
    commentNode = null;
    current = games[gi].root;
    renderTree();
    select(current, { animate: false });
  });

  // --- chapter menu
  function closeMenu() {
    menu.hidden = true;
    menuBtn.setAttribute('aria-expanded', 'false');
  }
  menuBtn.addEventListener('click', () => {
    menu.hidden = !menu.hidden;
    menuBtn.setAttribute('aria-expanded', String(!menu.hidden));
    if (!menu.hidden) mRename.focus();
  });
  const onDocClick = (e) => { if (!menu.hidden && !e.target.closest('.rep-menu-wrap')) closeMenu(); };
  document.addEventListener('click', onDocClick);
  scope.cleanups.push(() => document.removeEventListener('click', onDocClick));
  menu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeMenu(); menuBtn.focus(); }
  });

  mRename.addEventListener('click', () => {
    closeMenu();
    const d = openDialog(scope, 'Rename chapter');
    const input = h('input', { type: 'text', maxlength: '80', autocomplete: 'off' });
    input.value = chapter.name || '';
    d.body.append(field('Name', input));
    const cancel = button('btn ghost', 'Cancel');
    const ok = button('btn primary', 'Save');
    d.actions.append(cancel, ok);
    cancel.addEventListener('click', d.close);
    const go = () => {
      const v = input.value.trim();
      if (v) {
        chapter.name = v;
        title.textContent = v;
        ctx.save();
      }
      d.close();
    };
    ok.addEventListener('click', go);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    input.focus();
    input.select();
  });
  mColor.addEventListener('click', () => {
    closeMenu();
    chapter.color = chapter.color === 'b' ? 'w' : 'b';
    ctx.save();
    paintMeta();
    board.setOrientation(chapter.color);
    hint(`You now play ${colorName(chapter.color)} in this chapter.`);
  });
  mExport.addEventListener('click', () => {
    closeMenu();
    saveComment();
    exportChapter(ctx, chapter);
  });
  mDelete.addEventListener('click', () => {
    closeMenu();
    askDelete(ctx, scope, chapter, () => ctx.navigate('#/repertoire'));
  });

  paintMeta();
  paintGames();
  restHint();
  renderTree();
  select(current, { animate: false });
}

export default {
  id: 'repertoire',
  title: 'Repertoire',
  mount(root, ctx) {
    const scope = { alive: true, cleanups: [], dialogs: new Set() };
    if (ctx.params && ctx.params[0]) chapterPage(root, ctx, scope);
    else listPage(root, ctx, scope);
    return () => {
      scope.alive = false;
      for (const fn of scope.cleanups) {
        try { fn(); } catch (err) { console.error(err); }
      }
      for (const dlg of [...scope.dialogs]) {
        try { if (dlg.open) dlg.close(); } catch { /* already gone */ }
        dlg.remove();
      }
    };
  },
};
