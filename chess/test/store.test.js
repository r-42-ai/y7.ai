import { test, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEY,
  defaultState,
  load,
  save,
  exportBackup,
  importBackup,
  newId,
  storageInfo,
} from '../store.js';

const CORRUPT_KEY = STORAGE_KEY + '.corrupt';

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => void map.set(k, String(v)),
    removeItem: (k) => void map.delete(k),
  };
}

function fullStorage(initial = {}) {
  const s = fakeStorage(initial);
  s.setItem = () => {
    const e = new Error('The quota has been exceeded.');
    e.name = 'QuotaExceededError';
    throw e;
  };
  return s;
}

function install(value) {
  Object.defineProperty(globalThis, 'localStorage', { value, configurable: true, writable: true });
}

function uninstall() {
  Object.defineProperty(globalThis, 'localStorage', { value: undefined, configurable: true, writable: true });
}

beforeEach(uninstall);
after(uninstall);

const DEFAULTS = {
  v: 1,
  chapters: [],
  cards: {},
  days: {},
  vision: { best: {}, plays: {} },
  settings: { newPerDay: 15, sound: true, showCoordinates: true, autoFlip: true, boardTheme: 'ember' },
};

const sample = () => ({
  v: 1,
  chapters: [
    {
      id: 'abc',
      name: 'Italian Game',
      color: 'w',
      pgn: '1. e4 e5 2. Nf3 Nc6 3. Bc4 *',
      enabled: true,
      created: 1760000000000,
      source: 'starter',
      starterId: 'w-italian',
    },
    { id: 'def', name: 'Caro-Kann', color: 'b', pgn: '', enabled: false, created: 1760000001000, source: 'manual' },
  ],
  cards: {
    'w|rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -': {
      due: 1760003600000,
      interval: 3,
      ease: 2.6,
      reps: 2,
      lapses: 0,
      last: 1760000000000,
    },
  },
  days: { '2026-01-15': { reviews: 12, correct: 10, learned: 4 } },
  vision: { best: { find: 21 }, plays: { find: 3 } },
  settings: { newPerDay: 20, sound: false, showCoordinates: true, autoFlip: false, boardTheme: 'ember' },
});

test('STORAGE_KEY and defaultState', () => {
  assert.equal(STORAGE_KEY, 'y7chess.v1');
  assert.deepEqual(defaultState(), DEFAULTS);
  const a = defaultState();
  a.chapters.push({});
  a.settings.sound = false;
  a.vision.best.find = 1;
  assert.deepEqual(defaultState(), DEFAULTS, 'every call returns a fresh object');
});

test('without localStorage: load gives defaults, save gives false, nothing throws', () => {
  assert.deepEqual(load(), DEFAULTS);
  assert.equal(save(defaultState()), false);
  assert.deepEqual(storageInfo(), { available: false, bytes: 0 });
});

test('a localStorage getter that throws (blocked storage) is survived', () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('SecurityError');
    },
  });
  assert.deepEqual(load(), DEFAULTS);
  assert.equal(save(defaultState()), false);
  assert.deepEqual(storageInfo(), { available: false, bytes: 0 });
});

test('empty storage gives defaults and writes nothing', () => {
  const s = fakeStorage();
  install(s);
  assert.deepEqual(load(), DEFAULTS);
  assert.equal(s.map.size, 0);
});

test('save then load round-trips the state', () => {
  const s = fakeStorage();
  install(s);
  const state = sample();
  assert.equal(save(state), true);
  assert.equal(typeof s.map.get(STORAGE_KEY), 'string');
  assert.deepEqual(load(), state);
  assert.notEqual(load(), state);
});

test('a corrupt blob is kept under .corrupt and defaults are returned', () => {
  const s = fakeStorage({ [STORAGE_KEY]: '{"v":1,"chapters":[{"id":"a"' });
  install(s);
  assert.deepEqual(load(), DEFAULTS);
  assert.equal(s.map.get(CORRUPT_KEY), '{"v":1,"chapters":[{"id":"a"');
  // a later save replaces the main blob, the corrupt copy stays
  assert.equal(save(defaultState()), true);
  assert.equal(s.map.get(CORRUPT_KEY), '{"v":1,"chapters":[{"id":"a"');
  assert.deepEqual(load(), DEFAULTS);
});

test('valid JSON that is not an object counts as corrupt', () => {
  for (const text of ['null', '42', '"hello"', '[1,2,3]', 'true']) {
    const s = fakeStorage({ [STORAGE_KEY]: text });
    install(s);
    assert.deepEqual(load(), DEFAULTS, text);
    assert.equal(s.map.get(CORRUPT_KEY), text);
  }
});

test('a corrupt blob with full storage still loads defaults', () => {
  install(fullStorage({ [STORAGE_KEY]: 'not json' }));
  assert.deepEqual(load(), DEFAULTS);
});

test('getItem throwing is survived', () => {
  const s = fakeStorage();
  s.getItem = () => {
    throw new Error('boom');
  };
  install(s);
  assert.deepEqual(load(), DEFAULTS);
  assert.equal(storageInfo().available, false);
});

test('an older shape with missing keys gets the defaults merged in deeply', () => {
  const old = {
    chapters: [{ id: 'x1', name: 'Old one', color: 'b', pgn: '1. e4 c6 *' }],
    vision: { best: { find: 9 } },
    settings: { sound: false },
  };
  install(fakeStorage({ [STORAGE_KEY]: JSON.stringify(old) }));
  const st = load();
  assert.equal(st.v, 1);
  assert.deepEqual(st.cards, {});
  assert.deepEqual(st.days, {});
  assert.deepEqual(st.vision, { best: { find: 9 }, plays: {} });
  assert.deepEqual(st.settings, {
    newPerDay: 15,
    sound: false,
    showCoordinates: true,
    autoFlip: true,
    boardTheme: 'ember',
  });
  assert.equal(st.chapters.length, 1);
  const ch = st.chapters[0];
  assert.equal(ch.id, 'x1');
  assert.equal(ch.enabled, true);
  assert.equal(ch.source, 'manual');
  assert.equal(typeof ch.created, 'number');
  assert.equal('starterId' in ch, false);
});

test('an empty object gives a complete state', () => {
  install(fakeStorage({ [STORAGE_KEY]: '{}' }));
  assert.deepEqual(load(), DEFAULTS);
});

test('wrong types are repaired', () => {
  const bad = {
    v: 'one',
    chapters: { id: 'not-an-array', pgn: '' },
    cards: [1, 2, 3],
    days: 'monday',
    vision: 7,
    settings: 'loud',
  };
  install(fakeStorage({ [STORAGE_KEY]: JSON.stringify(bad) }));
  assert.deepEqual(load(), DEFAULTS);
});

test('chapters: invalid entries dropped, colour and fields normalised', () => {
  const raw = {
    chapters: [
      null,
      'text',
      42,
      { name: 'no id', pgn: '1. e4 *' },
      { id: '', name: 'empty id', pgn: '1. e4 *' },
      { id: 'nopgn', name: 'no pgn' },
      { id: 'badpgn', name: 'pgn is a number', pgn: 5 },
      { id: 'a', name: 'White word', color: 'white', pgn: '1. e4 *', enabled: 0, source: 'import' },
      { id: 'b', name: 'Black word', color: 'Black', pgn: '1. d4 d5 *', enabled: false, source: 'weird' },
      { id: 'c', name: '   ', color: 'x', pgn: '', created: 'yesterday', starterId: 12 },
      { id: 'd', name: 'B upper', color: 'B', pgn: '' },
      { id: 'a', name: 'duplicate id', color: 'w', pgn: '' },
      { id: 7, name: 'numeric id', color: 'b', pgn: '' },
    ],
  };
  install(fakeStorage({ [STORAGE_KEY]: JSON.stringify(raw) }));
  const chapters = load().chapters;
  assert.deepEqual(
    chapters.map((c) => [c.id, c.color, c.enabled, c.source]),
    [
      ['a', 'w', true, 'import'],
      ['b', 'b', false, 'manual'],
      ['c', 'w', true, 'manual'],
      ['d', 'b', true, 'manual'],
      ['7', 'b', true, 'manual'],
    ],
  );
  assert.equal(chapters[0].name, 'White word');
  assert.equal(chapters[2].name, 'Untitled chapter');
  assert.equal(chapters[2].pgn, '');
  assert.equal(typeof chapters[2].created, 'number');
  assert.equal('starterId' in chapters[2], false);
  for (const c of chapters) {
    assert.equal(typeof c.id, 'string');
    assert.equal(typeof c.name, 'string');
    assert.equal(typeof c.pgn, 'string');
    assert.equal(typeof c.enabled, 'boolean');
    assert.ok(Number.isFinite(c.created));
  }
});

test('cards, days, vision and settings: bad values repaired', () => {
  const raw = {
    cards: {
      good: { due: 5, interval: 3, ease: 2.6, reps: 2, lapses: 1, last: 4 },
      partial: { due: 9 },
      wild: { due: 'soon', interval: -2, ease: 99, reps: 'many', lapses: null, last: 'never' },
      notacard: 'x',
      nothing: null,
    },
    days: {
      '2026-01-15': { reviews: 3, correct: '2', learned: -1 },
      '2026-01-16': 'busy',
      yesterday: { reviews: 1, correct: 1, learned: 1 },
    },
    vision: { best: { find: 12, name: 'high' }, plays: null },
    settings: { newPerDay: 500, sound: 'yes', showCoordinates: false, autoFlip: null, boardTheme: '', extra: 'kept' },
  };
  install(fakeStorage({ [STORAGE_KEY]: JSON.stringify(raw) }));
  const st = load();
  assert.deepEqual(Object.keys(st.cards).sort(), ['good', 'partial', 'wild']);
  assert.deepEqual(st.cards.good, { due: 5, interval: 3, ease: 2.6, reps: 2, lapses: 1, last: 4 });
  assert.deepEqual(st.cards.partial, { due: 9, interval: 0, ease: 2.5, reps: 0, lapses: 0, last: null });
  assert.equal(typeof st.cards.wild.due, 'number');
  assert.equal(st.cards.wild.interval, 0);
  assert.equal(st.cards.wild.ease, 2.8);
  assert.equal(st.cards.wild.reps, 0);
  assert.equal(st.cards.wild.lapses, 0);
  assert.equal(st.cards.wild.last, null);
  assert.deepEqual(st.days, { '2026-01-15': { reviews: 3, correct: 0, learned: 0 } });
  assert.deepEqual(st.vision, { best: { find: 12 }, plays: {} });
  assert.deepEqual(st.settings, {
    newPerDay: 50,
    sound: true,
    showCoordinates: false,
    autoFlip: true,
    boardTheme: 'ember',
    extra: 'kept',
  });
});

test('newPerDay is kept within 0 to 50 as a whole number', () => {
  const cases = [
    [-3, 0],
    [0, 0],
    [7.6, 8],
    [50, 50],
    [51, 50],
    ['12', 15],
    [null, 15],
  ];
  for (const [given, expected] of cases) {
    install(fakeStorage({ [STORAGE_KEY]: JSON.stringify({ settings: { newPerDay: given } }) }));
    assert.equal(load().settings.newPerDay, expected, String(given));
  }
});

test('a __proto__ key in stored data cannot pollute objects', () => {
  const text = '{"cards":{"__proto__":{"due":1,"polluted":true}},"vision":{"best":{"__proto__":5}}}';
  install(fakeStorage({ [STORAGE_KEY]: text }));
  const st = load();
  assert.deepEqual(Object.keys(st.cards), []);
  assert.equal({}.polluted, undefined);
  assert.equal(st.cards.polluted, undefined);
  assert.equal(Object.getPrototypeOf(st.cards), Object.prototype);
});

test('save returns false instead of throwing when storage is full', () => {
  install(fullStorage());
  assert.equal(save(sample()), false);
  assert.deepEqual(storageInfo(), { available: false, bytes: 0 });
});

test('save returns false for a state that cannot be serialised', () => {
  const s = fakeStorage();
  install(s);
  const loop = defaultState();
  loop.self = loop;
  assert.equal(save(loop), false);
  assert.equal(save(undefined), false);
  assert.equal(s.map.has(STORAGE_KEY), false);
});

test('exportBackup wraps the state with app, version and date', () => {
  const state = sample();
  const before = JSON.stringify(state);
  const text = exportBackup(state);
  assert.equal(JSON.stringify(state), before, 'state is not changed');
  assert.ok(text.includes('\n  '), 'pretty printed');
  const data = JSON.parse(text);
  assert.deepEqual(Object.keys(data), ['app', 'version', 'exported', 'state']);
  assert.equal(data.app, 'y7chess');
  assert.equal(data.version, 1);
  assert.equal(new Date(data.exported).toISOString(), data.exported);
  assert.ok(Math.abs(Date.parse(data.exported) - Date.now()) < 60000);
  assert.deepEqual(data.state, state);
});

test('exportBackup then importBackup gives the same state back', () => {
  const state = sample();
  const back = importBackup(exportBackup(state));
  assert.deepEqual(back, state);
  assert.notEqual(back, state);
  // with a BOM and surrounding white space, as some editors save it
  assert.deepEqual(importBackup('\uFEFF\n' + exportBackup(state) + '\n\n'), state);
});

test('importBackup validates like load', () => {
  const text = JSON.stringify({
    app: 'y7chess',
    version: 1,
    exported: '2026-01-15T10:00:00.000Z',
    state: {
      chapters: [{ id: 'a', name: 'A', color: 'black', pgn: '1. e4 *' }, { name: 'dropped' }],
      cards: 'none',
      settings: { newPerDay: 99 },
    },
  });
  const st = importBackup(text);
  assert.equal(st.v, 1);
  assert.equal(st.chapters.length, 1);
  assert.equal(st.chapters[0].color, 'b');
  assert.deepEqual(st.cards, {});
  assert.deepEqual(st.days, {});
  assert.deepEqual(st.vision, { best: {}, plays: {} });
  assert.equal(st.settings.newPerDay, 50);
  assert.equal(st.settings.boardTheme, 'ember');
});

test('importBackup does not touch storage', () => {
  const s = fakeStorage();
  install(s);
  importBackup(exportBackup(sample()));
  assert.equal(s.map.size, 0);
});

test('importBackup throws a readable Error for anything that is not a backup', () => {
  const bad = [
    '',
    '   ',
    'hello there',
    '{"v":1',
    '[Event "Casual game"]\n\n1. e4 e5 2. Nf3 *',
    '1. e4 e5 2. Nf3 Nc6 *',
    'null',
    '42',
    '[]',
    '{}',
    JSON.stringify(sample()), // a bare state without the wrapper
    JSON.stringify({ app: 'otherapp', version: 1, state: sample() }),
    JSON.stringify({ app: 'y7chess', version: 1 }),
    JSON.stringify({ app: 'y7chess', version: 1, state: [] }),
    JSON.stringify({ app: 'y7chess', version: 2, state: sample() }),
  ];
  for (const text of bad) {
    assert.throws(
      () => importBackup(text),
      (e) => {
        assert.ok(e instanceof Error, 'is an Error');
        assert.ok(!(e instanceof SyntaxError), 'not a raw JSON error');
        assert.ok(e.message.length > 10, 'has a message');
        assert.ok(!/unexpected token|JSON\.parse|position \d+/i.test(e.message), e.message);
        return true;
      },
      `should reject: ${text.slice(0, 40)}`,
    );
  }
  for (const v of [undefined, null, 42, {}]) assert.throws(() => importBackup(v), Error);
  assert.throws(() => importBackup('[Event "x"]\n1. e4 *'), /PGN/);
});

test('newId gives short, URL-safe, distinct ids', () => {
  const ids = new Set();
  for (let i = 0; i < 2000; i++) {
    const id = newId();
    assert.match(id, /^[a-z0-9]{6,16}$/);
    assert.equal(encodeURIComponent(id), id);
    ids.add(id);
  }
  assert.equal(ids.size, 2000);
});

test('newId works without crypto.getRandomValues', () => {
  const desc = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true, writable: true });
  try {
    const a = newId();
    const b = newId();
    assert.match(a, /^[a-z0-9]{6,16}$/);
    assert.notEqual(a, b);
  } finally {
    if (desc) Object.defineProperty(globalThis, 'crypto', desc);
    else delete globalThis.crypto;
  }
});

test('storageInfo reports availability and the byte size of the stored blob', () => {
  const s = fakeStorage();
  install(s);
  assert.deepEqual(storageInfo(), { available: true, bytes: 0 });
  assert.equal(s.map.size, 0, 'the availability probe leaves nothing behind');

  const state = sample();
  state.chapters[0].name = 'Französisch – Zürich'; // multi-byte characters
  save(state);
  const text = s.map.get(STORAGE_KEY);
  const info = storageInfo();
  assert.equal(info.available, true);
  assert.equal(info.bytes, Buffer.byteLength(text, 'utf8'));
  assert.ok(info.bytes > text.length);
});

test('storageInfo with full storage: not available, size still reported', () => {
  const blob = JSON.stringify(sample());
  install(fullStorage({ [STORAGE_KEY]: blob }));
  assert.deepEqual(storageInfo(), { available: false, bytes: Buffer.byteLength(blob, 'utf8') });
});

// ---- review round ----

test('load: data from a newer version is kept aside before it can be overwritten', () => {
  const blob = JSON.stringify({
    v: 2,
    chapters: [{ id: 'a', name: 'A', color: 'b', pgn: '1. e4 c5 *', enabled: true, created: 5, source: 'import' }],
    cards: { 'b|x': { due: 10, interval: 3, ease: 2.5, reps: 2, lapses: 0, last: 1, stability: 4 } },
    futureThing: { keep: 'me' },
  });
  const s = fakeStorage({ [STORAGE_KEY]: blob });
  globalThis.localStorage = s;
  const state = load();
  assert.equal(s.map.get(STORAGE_KEY + '.newer'), blob);
  assert.equal(s.map.has(CORRUPT_KEY), false);
  assert.equal(state.v, 1);
  assert.equal(state.chapters.length, 1);
  assert.equal(state.cards['b|x'].stability, 4);
  assert.deepEqual(state.futureThing, { keep: 'me' });
  assert.equal(save(state), true);
  assert.equal(s.map.get(STORAGE_KEY + '.newer'), blob);
  // the rewritten v 1 state does not touch the copy again
  load();
  assert.equal(s.map.get(STORAGE_KEY + '.newer'), blob);
});

test('load: a normal v 1 state is not copied aside', () => {
  const s = fakeStorage({ [STORAGE_KEY]: JSON.stringify(defaultState()) });
  globalThis.localStorage = s;
  load();
  assert.deepEqual([...s.map.keys()], [STORAGE_KEY]);
});

test('settings the views add on their own survive load, save and a backup round trip', () => {
  const st = defaultState();
  st.settings.playAll = true;
  st.vision.seconds = 60;
  st.vision.side = 'b';
  st.vision.best.colour = 12;
  st.chapters.push({ id: 'c1', name: 'One', color: 'b', pgn: '1. e4 c5 *', enabled: false, created: 7, source: 'starter', starterId: 'sicilian' });
  st.cards['b|k'] = { due: 99, interval: 3, ease: 2.6, reps: 2, lapses: 1, last: 50 };
  st.days['2026-03-29'] = { reviews: 4, correct: 3, learned: 2 };
  const s = fakeStorage();
  globalThis.localStorage = s;
  assert.equal(save(st), true);
  const loaded = load();
  assert.deepEqual(loaded, st);
  assert.equal(save(loaded), true);
  assert.deepEqual(load(), st);
  const again = importBackup(exportBackup(loaded));
  assert.deepEqual(again, st);
  assert.deepEqual(importBackup(exportBackup(again)), st);
});

test('load: every kind of damaged blob gives a usable state and never throws', () => {
  const blobs = [
    'null', '[]', '42', '"text"', '{', '{"v":1,"chapters":', 'undefined', '\u0000', '{"chapters":{}}',
    '{"v":1,"chapters":[null,1,"x",{"id":"a"},{"id":"b","pgn":5}],"cards":[],"days":7,"vision":null,"settings":"no"}',
    '{"v":"one","cards":{"w|k":{"due":"soon","ease":null,"reps":-3}},"settings":{"newPerDay":"many","sound":0}}',
    '{"__proto__":{"polluted":true},"cards":{"__proto__":{"due":1}}}',
  ];
  for (const blob of blobs) {
    const s = fakeStorage({ [STORAGE_KEY]: blob });
    globalThis.localStorage = s;
    const state = load();
    const def = defaultState();
    assert.equal(state.v, 1, blob);
    assert.ok(Array.isArray(state.chapters), blob);
    for (const k of Object.keys(def.settings)) assert.equal(typeof state.settings[k], typeof def.settings[k], blob);
    assert.deepEqual(Object.keys(state.vision).sort(), ['best', 'plays'], blob);
    for (const c of Object.values(state.cards)) {
      assert.ok(Number.isFinite(c.due) && Number.isFinite(c.ease) && c.reps >= 0, blob);
    }
    assert.equal({}.polluted, undefined);
    assert.equal(save(state), true, blob);
  }
});
