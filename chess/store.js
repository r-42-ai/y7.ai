// Persistence. The only file that touches localStorage.
//
// State = {
//   v: 1,
//   chapters: [{ id, name, color: 'w'|'b', pgn, enabled, created, source, starterId? }],
//   cards: { [cardKey]: Card },
//   days: { [dayKey]: { reviews, correct, learned } },
//   vision: { best: { [drillId]: number }, plays: { [drillId]: number } },
//   settings: { newPerDay, sound, showCoordinates, autoFlip, boardTheme }
// }

export const STORAGE_KEY = 'y7chess.v1';

const CORRUPT_KEY = STORAGE_KEY + '.corrupt';
const NEWER_KEY = STORAGE_KEY + '.newer';
const PROBE_KEY = STORAGE_KEY + '.probe';
const APP = 'y7chess';
const BACKUP_VERSION = 1;
const SOURCES = ['import', 'starter', 'manual'];
const NOT_A_BACKUP = 'This file is not a backup of the chess trainer.';

export function defaultState() {
  return {
    v: 1,
    chapters: [],
    cards: {},
    days: {},
    vision: { best: {}, plays: {} },
    settings: { newPerDay: 15, sound: true, showCoordinates: true, autoFlip: true, boardTheme: 'ember' },
  };
}

// ---- validation -----------------------------------------------------------

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const count = (v) => (isNum(v) && v > 0 ? Math.floor(v) : 0);
const safeKey = (k) => k !== '__proto__' && k !== 'constructor' && k !== 'prototype';

function normColor(v) {
  return typeof v === 'string' && v.trim().toLowerCase().startsWith('b') ? 'b' : 'w';
}

function normChapters(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const c of list) {
    if (!isObj(c)) continue;
    const id = typeof c.id === 'string' ? c.id : isNum(c.id) ? String(c.id) : '';
    if (!id || typeof c.pgn !== 'string' || seen.has(id)) continue; // an empty pgn is a valid new chapter
    seen.add(id);
    const ch = {
      ...c,
      id,
      name: typeof c.name === 'string' && c.name.trim() ? c.name : 'Untitled chapter',
      color: normColor(c.color),
      pgn: c.pgn,
      enabled: c.enabled !== false,
      created: isNum(c.created) ? c.created : Date.now(),
      source: SOURCES.includes(c.source) ? c.source : 'manual',
    };
    if (typeof c.starterId === 'string' && c.starterId) ch.starterId = c.starterId;
    else delete ch.starterId;
    out.push(ch);
  }
  return out;
}

function normCards(map) {
  const out = {};
  if (!isObj(map)) return out;
  for (const k of Object.keys(map)) {
    const c = map[k];
    if (!safeKey(k) || !isObj(c)) continue;
    out[k] = {
      ...c,
      due: isNum(c.due) ? c.due : Date.now(),
      interval: isNum(c.interval) && c.interval > 0 ? c.interval : 0,
      ease: isNum(c.ease) ? Math.min(2.8, Math.max(1.3, c.ease)) : 2.5,
      reps: count(c.reps),
      lapses: count(c.lapses),
      last: isNum(c.last) ? c.last : null,
    };
  }
  return out;
}

function normDays(map) {
  const out = {};
  if (!isObj(map)) return out;
  for (const k of Object.keys(map)) {
    const d = map[k];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !isObj(d)) continue;
    out[k] = { ...d, reviews: count(d.reviews), correct: count(d.correct), learned: count(d.learned) };
  }
  return out;
}

function normCounts(map) {
  const out = {};
  if (!isObj(map)) return out;
  for (const k of Object.keys(map)) {
    if (safeKey(k) && isNum(map[k])) out[k] = map[k];
  }
  return out;
}

function normSettings(s) {
  const def = defaultState().settings;
  if (!isObj(s)) return def;
  const out = { ...s };
  for (const k of Object.keys(def)) {
    if (typeof out[k] !== typeof def[k]) out[k] = def[k];
  }
  out.newPerDay = isNum(out.newPerDay) ? Math.min(50, Math.max(0, Math.round(out.newPerDay))) : def.newPerDay;
  if (!out.boardTheme) out.boardTheme = def.boardTheme;
  return out;
}

// Returns a new, complete State built from anything. Unknown extra keys are
// kept so a newer version's data survives a round trip.
function normalize(raw) {
  if (!isObj(raw)) return defaultState();
  const vision = isObj(raw.vision) ? raw.vision : {};
  return {
    ...raw,
    v: 1,
    chapters: normChapters(raw.chapters),
    cards: normCards(raw.cards),
    days: normDays(raw.days),
    vision: { ...vision, best: normCounts(vision.best), plays: normCounts(vision.plays) },
    settings: normSettings(raw.settings),
  };
}

// ---- storage --------------------------------------------------------------

function storage() {
  try {
    const s = globalThis.localStorage; // the getter itself can throw (blocked storage)
    return s && typeof s.getItem === 'function' && typeof s.setItem === 'function' ? s : null;
  } catch {
    return null;
  }
}

function keepAside(s, key, text) {
  try {
    s.setItem(key, text);
  } catch {
    /* nothing more we can do */
  }
}

function keepCorrupt(s, text) {
  keepAside(s, CORRUPT_KEY, text);
}

export function load() {
  const s = storage();
  if (!s) return defaultState();
  let text;
  try {
    text = s.getItem(STORAGE_KEY);
  } catch {
    return defaultState();
  }
  if (text === null || text === undefined || text === '') return defaultState();
  try {
    const raw = JSON.parse(text);
    if (isObj(raw)) {
      // Data written by a newer version: read what this version understands, but
      // keep the original aside first, because the next save() rewrites it as v 1.
      if (isNum(raw.v) && raw.v > 1) keepAside(s, NEWER_KEY, String(text));
      return normalize(raw);
    }
  } catch {
    /* fall through */
  }
  keepCorrupt(s, String(text));
  return defaultState();
}

export function save(state) {
  const s = storage();
  if (!s) return false;
  try {
    const text = JSON.stringify(state);
    if (typeof text !== 'string') return false;
    s.setItem(STORAGE_KEY, text);
    return true;
  } catch {
    return false;
  }
}

// ---- backup ---------------------------------------------------------------

export function exportBackup(state) {
  const backup = { app: APP, version: BACKUP_VERSION, exported: new Date().toISOString(), state: normalize(state) };
  return JSON.stringify(backup, null, 2);
}

export function importBackup(text) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('This file is empty.');
  const clean = text.replace(/^\uFEFF/, '').trim();
  let data;
  try {
    data = JSON.parse(clean);
  } catch {
    if (/^(\[\s*\w+\s+"|\d+\s*\.)/.test(clean)) {
      throw new Error('This looks like a PGN file, not a backup. Use "Import PGN" in Repertoire for it.');
    }
    throw new Error(NOT_A_BACKUP + ' (It is not valid JSON.)');
  }
  if (!isObj(data) || data.app !== APP) throw new Error(NOT_A_BACKUP);
  if (isNum(data.version) && data.version > BACKUP_VERSION) {
    throw new Error('This backup was made by a newer version of the chess trainer and cannot be read here.');
  }
  if (!isObj(data.state)) throw new Error('This backup file contains no data.');
  return normalize(data.state);
}

// ---- helpers --------------------------------------------------------------

const ID_CHARS = 'abcdefghijkmnpqrstuvwxyz23456789'; // 32 characters, no look-alikes
const ID_LENGTH = 10;

export function newId() {
  const bytes = new Uint8Array(ID_LENGTH);
  const c = globalThis.crypto;
  if (c && typeof c.getRandomValues === 'function') c.getRandomValues(bytes);
  else for (let i = 0; i < ID_LENGTH; i++) bytes[i] = Math.floor(Math.random() * 256);
  let id = '';
  for (const b of bytes) id += ID_CHARS[b & 31];
  return id;
}

function byteLength(text) {
  if (typeof TextEncoder === 'function') return new TextEncoder().encode(text).length;
  return text.length;
}

export function storageInfo() {
  const s = storage();
  if (!s) return { available: false, bytes: 0 };
  let bytes = 0;
  try {
    const text = s.getItem(STORAGE_KEY);
    if (typeof text === 'string') bytes = byteLength(text);
  } catch {
    return { available: false, bytes: 0 };
  }
  let available = true;
  try {
    s.setItem(PROBE_KEY, '1');
    if (typeof s.removeItem === 'function') s.removeItem(PROBE_KEY);
  } catch {
    available = false;
  }
  return { available, bytes };
}
