// Settings view: training options, backup and restore, reset, install hint.
import { exportBackup, importBackup, storageInfo, defaultState } from './store.js';
import { icon } from './icons.js';

const VERSION = '1.0';

function h(tag, props, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) {
    if (kid == null || kid === false) continue;
    node.append(kid);
  }
  return node;
}

function safeIcon(name) {
  try { return icon(name, { size: 20 }); } catch { return null; }
}

function formatBytes(n) {
  if (!Number.isFinite(n) || n <= 0) return '0 KB';
  if (n < 1024 * 1024) return `${Math.max(0.1, n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

function dateStamp(ms) {
  const d = new Date(ms);
  const p = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function replaceState(state, next) {
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, next);
}

function download(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = h('a', { href: url, download: filename, hidden: true });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

let uid = 0;

export default {
  id: 'settings',
  title: 'Settings',
  mount(root, ctx) {
    const { state } = ctx;
    const defaults = defaultState();
    if (!state.settings || typeof state.settings !== 'object') state.settings = defaults.settings;
    const s = state.settings;

    // --- Training ---------------------------------------------------------
    const clamp = (n) => Math.min(50, Math.max(0, Math.round(n)));
    const perDayId = `set-per-day-${++uid}`;
    const perDay = h('input', {
      id: perDayId, class: 'input stepper-input', type: 'number', inputmode: 'numeric',
      min: '0', max: '50', step: '1', 'aria-describedby': perDayId + '-hint',
    });
    const minus = h('button', { type: 'button', class: 'btn icon', 'aria-label': 'Fewer new cards' }, safeIcon('minus') || '−');
    const plus = h('button', { type: 'button', class: 'btn icon', 'aria-label': 'More new cards' }, safeIcon('plus') || '+');
    const showPerDay = () => {
      perDay.value = String(s.newPerDay);
      minus.disabled = s.newPerDay <= 0;
      plus.disabled = s.newPerDay >= 50;
    };
    const setPerDay = (n) => {
      const v = clamp(Number.isFinite(n) ? n : defaults.settings.newPerDay);
      if (v !== s.newPerDay) { s.newPerDay = v; ctx.save(); }
      showPerDay();
    };
    if (!Number.isFinite(s.newPerDay)) s.newPerDay = defaults.settings.newPerDay;
    s.newPerDay = clamp(s.newPerDay);
    showPerDay();
    perDay.addEventListener('change', () => setPerDay(perDay.value.trim() === '' ? NaN : Number(perDay.value)));
    minus.addEventListener('click', () => setPerDay(s.newPerDay - 1));
    plus.addEventListener('click', () => setPerDay(s.newPerDay + 1));

    const toggle = (key, title, hint) => {
      const id = `set-${key}-${++uid}`;
      const btn = h('button', {
        type: 'button', class: 'switch', role: 'switch',
        'aria-checked': String(s[key] !== false), 'aria-labelledby': id, 'aria-describedby': id + '-hint',
      });
      btn.addEventListener('click', () => {
        s[key] = !(s[key] !== false);
        btn.setAttribute('aria-checked', String(s[key]));
        ctx.save();
      });
      return h('li', { class: 'setting' },
        h('div', { class: 'setting-text' },
          h('span', { class: 'setting-title', id, text: title }),
          h('span', { class: 'setting-hint', id: id + '-hint', text: hint })),
        btn);
    };

    const training = h('section', { class: 'card' },
      h('h2', { text: 'Training' }),
      h('ul', { class: 'list settings-list' },
        h('li', { class: 'setting' },
          h('div', { class: 'setting-text' },
            h('label', { class: 'setting-title', for: perDayId, text: 'New cards per day' }),
            h('span', { class: 'setting-hint', id: perDayId + '-hint', text: 'How many new positions a session may add each day, 0 to 50. Reviews that are due always come first.' })),
          h('div', { class: 'stepper' }, minus, perDay, plus)),
        toggle('sound', 'Sound', 'A short sound for moves, right and wrong answers.'),
        toggle('showCoordinates', 'Show coordinates', 'File letters and rank numbers on the edge of the board.'),
        toggle('autoFlip', 'Flip board to my colour', 'Show the board from the side you play in each chapter.')));

    // --- Backup -------------------------------------------------------------
    const info = storageInfo();
    const chapters = Array.isArray(state.chapters) ? state.chapters.length : 0;
    const cards = state.cards ? Object.keys(state.cards).length : 0;
    const usage = info.available
      ? `Using ${formatBytes(info.bytes)} on this device: ${chapters} ${chapters === 1 ? 'chapter' : 'chapters'}, ${cards} ${cards === 1 ? 'card' : 'cards'} with history.`
      : 'This browser does not let the app store data (private mode or storage switched off). Changes are lost when you close the page.';

    const fileInput = h('input', { type: 'file', accept: '.json,application/json', hidden: true, 'aria-hidden': 'true', tabindex: '-1' });
    const downloadBtn = h('button', { type: 'button', class: 'btn' }, safeIcon('download'), 'Download backup');
    const restoreBtn = h('button', { type: 'button', class: 'btn' }, safeIcon('upload'), 'Restore from file');

    downloadBtn.addEventListener('click', () => {
      try {
        download(`chess-backup-${dateStamp(ctx.now())}.json`, exportBackup(state));
        ctx.toast('Backup file downloaded', 'good');
      } catch (err) {
        console.error(err);
        ctx.toast('Could not create the backup file.', 'bad');
      }
    });
    restoreBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async () => {
      const file = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      if (!file) return;
      let next;
      try {
        next = importBackup(await file.text());
      } catch (err) {
        ctx.toast((err && err.message) || 'This file is not a Chess trainer backup.', 'bad');
        return;
      }
      const n = Array.isArray(next.chapters) ? next.chapters.length : 0;
      const c = next.cards ? Object.keys(next.cards).length : 0;
      const ok = await ctx.confirm(
        `Restore this backup?\n\nIt holds ${n} ${n === 1 ? 'chapter' : 'chapters'} and ${c} ${c === 1 ? 'card' : 'cards'} with history. Everything on this device is replaced by it.`,
        'Restore', { danger: true });
      if (!ok) return;
      replaceState(state, next);
      if (ctx.save()) ctx.toast('Backup restored', 'good');
      ctx.navigate('#/settings');
    });

    const backup = h('section', { class: 'card' },
      h('h2', { text: 'Backup' }),
      h('p', { class: 'soft', text: 'Your repertoire and progress live only in this browser. Download a backup now and then, and use it to move to another device.' }),
      h('div', { class: 'row settings-actions' }, downloadBtn, restoreBtn, fileInput),
      h('p', { class: 'muted small settings-usage', text: usage }));

    // --- Reset --------------------------------------------------------------
    const resetBtn = h('button', { type: 'button', class: 'btn danger' }, 'Reset learning progress');
    const wipeBtn = h('button', { type: 'button', class: 'btn danger' }, safeIcon('trash'), 'Delete everything');
    resetBtn.addEventListener('click', async () => {
      const ok = await ctx.confirm(
        'Reset learning progress?\n\nAll review history, the streak and the activity record are removed. Your chapters, vision scores and settings stay.',
        'Reset progress', { danger: true });
      if (!ok) return;
      state.cards = {};
      state.days = {};
      if (ctx.save()) ctx.toast('Learning progress reset', 'good');
      ctx.navigate('#/settings');
    });
    wipeBtn.addEventListener('click', async () => {
      const ok = await ctx.confirm(
        'Delete everything?\n\nAll chapters, all progress, vision scores and settings are removed from this device. This cannot be undone, so download a backup first if you might want it back.',
        'Delete everything', { danger: true });
      if (!ok) return;
      replaceState(state, defaultState());
      if (ctx.save()) ctx.toast('Everything deleted', 'good');
      ctx.navigate('#/settings');
    });

    const reset = h('section', { class: 'card' },
      h('h2', { text: 'Reset' }),
      h('ul', { class: 'list settings-list' },
        h('li', { class: 'setting' },
          h('div', { class: 'setting-text' },
            h('span', { class: 'setting-title', text: 'Start learning again' }),
            h('span', { class: 'setting-hint', text: 'Forgets what you have learned. Keeps your repertoire.' })),
          resetBtn),
        h('li', { class: 'setting' },
          h('div', { class: 'setting-text' },
            h('span', { class: 'setting-title', text: 'Erase this device' }),
            h('span', { class: 'setting-hint', text: 'Removes the repertoire, progress and settings.' })),
          wipeBtn)));

    // --- Install ------------------------------------------------------------
    const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    const install = h('section', { class: 'card' },
      h('h2', { text: 'Add to Home Screen' }),
      standalone
        ? h('p', { class: 'soft', text: 'Installed. You are using the Home Screen app, and it works offline.' })
        : h('div', { class: 'stack tight' },
          h('p', { class: 'soft', text: 'Install the trainer like an app. It opens full screen and works offline after the first visit.' }),
          h('ul', { class: 'install-steps' },
            h('li', {}, h('b', { text: 'iPhone and iPad' }), ' In Safari, tap Share, then Add to Home Screen.'),
            h('li', {}, h('b', { text: 'Android' }), ' In Chrome, open the menu, then Add to Home screen or Install app.'),
            h('li', {}, h('b', { text: 'Computer' }), ' In Chrome or Edge, use the install button in the address bar.'))));

    const footer = h('p', { class: 'muted small settings-foot' },
      `Chess trainer ${VERSION} · `,
      h('a', { class: 'link', href: 'NOTICE.md', target: '_blank', rel: 'noopener', text: 'Licences and credits' }));

    root.append(
      h('header', { class: 'page-head' },
        h('h1', { text: 'Settings' }),
        h('p', { class: 'muted', text: 'Options, backup and housekeeping. Everything stays on this device.' })),
      h('div', { class: 'settings-grid' }, training, backup, reset, install),
      footer);

    return () => {};
  },
};
