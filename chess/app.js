// App shell: hash router, shared ctx for the views, toast, confirm dialog, service worker.
import { load, save as persist } from './store.js';
import { icon } from './icons.js';
import home from './home.js';
import train from './train.js';
import repertoire from './repertoire.js';
import vision from './vision.js';
import settings from './settings.js';

const VIEWS = { home, train, repertoire, vision, settings };
const TAB_ICONS = { home: 'home', train: 'train', repertoire: 'book', vision: 'eye', settings: 'gear' };
const APP_NAME = 'Chess trainer';

const root = document.getElementById('view');
const toastRegion = document.getElementById('toasts');
const tabs = [...document.querySelectorAll('.tab[data-view]')];
const search = new URLSearchParams(location.search);

const state = load();
let cleanup = null;
let lastRoute = null;
let lastSaveWarning = 0;

function now() {
  const raw = search.get('now');
  if (raw !== null && raw.trim() !== '') {
    const n = Number(raw);
    if (Number.isFinite(n)) return n;
  }
  return Date.now();
}

function toast(text, kind) {
  const el = document.createElement('div');
  el.className = 'toast' + (kind === 'good' || kind === 'bad' ? ' ' + kind : '');
  el.textContent = String(text);
  toastRegion.append(el);
  while (toastRegion.children.length > 3) toastRegion.firstElementChild.remove();
  const ms = Math.min(8000, 2600 + el.textContent.length * 45);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 220);
  }, ms);
}

function save() {
  const ok = persist(state) === true;
  if (!ok && Date.now() - lastSaveWarning > 8000) {
    lastSaveWarning = Date.now();
    toast('Could not save. Storage is full or switched off in this browser.', 'bad');
  }
  return ok;
}

// Styled modal confirm. Third argument is a shell extra: { danger: true } paints the OK button red.
function confirmDialog(text, okLabel = 'OK', opts = {}) {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = 'dialog confirm-dialog';
    dlg.setAttribute('aria-label', 'Please confirm');

    // A first paragraph followed by a blank line is shown as the question, the rest as detail.
    const parts = String(text).split(/\n\s*\n/);
    let title = null;
    if (parts.length > 1) {
      title = document.createElement('h2');
      title.textContent = parts.shift();
    }
    const p = document.createElement('p');
    p.className = 'dialog-text' + (title ? ' soft' : '');
    p.textContent = parts.join('\n\n');

    const actions = document.createElement('div');
    actions.className = 'dialog-actions';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'btn ghost';
    cancel.textContent = 'Cancel';
    const ok = document.createElement('button');
    ok.type = 'button';
    ok.className = 'btn ' + (opts && opts.danger ? 'danger' : 'primary');
    ok.textContent = String(okLabel || 'OK');
    actions.append(cancel, ok);
    if (title) dlg.append(title);
    dlg.append(p, actions);

    let result = false;
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      dlg.remove();
      resolve(result);
    };
    const close = (value) => {
      result = value;
      if (dlg.open && typeof dlg.close === 'function') dlg.close();
      else finish();
    };
    cancel.addEventListener('click', () => close(false));
    ok.addEventListener('click', () => close(true));
    // A click on the backdrop lands on the dialog element itself.
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(false); });
    dlg.addEventListener('close', finish);

    document.body.append(dlg);
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    ok.focus();
  });
}

function navigate(path) {
  let target = String(path || '#/home');
  if (!target.startsWith('#')) target = '#' + (target.startsWith('/') ? '' : '/') + target;
  if (location.hash === target) render();
  else location.hash = target;
}

function safeDecode(s) {
  try { return decodeURIComponent(s); } catch { return s; }
}

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const q = raw.indexOf('?');
  const path = q < 0 ? raw : raw.slice(0, q);
  const segs = path.split('/').filter(Boolean).map(safeDecode);
  return { id: segs[0] || '', params: segs.slice(1), query: new URLSearchParams(q < 0 ? '' : raw.slice(q + 1)) };
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function showError(view, err) {
  root.replaceChildren();
  const card = el('section', 'card error-card stack');
  card.append(
    el('h1', '', 'This page could not be opened'),
    el('p', 'soft', `Something went wrong while opening ${view.title}. Your data has not been changed.`),
    el('pre', '', String((err && err.message) || err)),
  );
  const actions = el('div', 'row');
  const reload = el('button', 'btn primary', 'Reload');
  reload.type = 'button';
  reload.addEventListener('click', () => location.reload());
  const back = el('a', 'btn', view.id === 'home' ? 'Settings' : 'Home');
  back.href = view.id === 'home' ? '#/settings' : '#/home';
  actions.append(reload, back);
  card.append(actions);
  root.append(card);
}

function render() {
  let { id, params, query } = parseHash();
  let view = VIEWS[id];
  if (!view) {
    // Unknown or empty route: rewrite the address without a second hashchange.
    history.replaceState(null, '', location.pathname + location.search + '#/home');
    ({ id, params, query } = parseHash());
    view = VIEWS.home;
  }

  // A confirm left open (browser back while it shows) must not act on a view that is gone.
  for (const dlg of document.querySelectorAll('dialog.confirm-dialog[open]')) dlg.close();
  if (cleanup) {
    try { cleanup(); } catch (err) { console.error(err); }
    cleanup = null;
  }
  root.replaceChildren();
  root.className = 'view view-' + view.id;
  root.removeAttribute('style');
  root.dataset.view = view.id;

  document.title = view.id === 'home' ? APP_NAME : `${view.title} · ${APP_NAME}`;
  for (const tab of tabs) {
    if (tab.dataset.view === view.id) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  }

  const ctx = { state, save, navigate, params, query, toast, confirm: confirmDialog, now };
  try {
    const result = view.mount(root, ctx);
    cleanup = typeof result === 'function' ? result : null;
  } catch (err) {
    console.error(err);
    showError(view, err);
  }

  const route = location.hash;
  const moved = lastRoute !== null && lastRoute !== route;
  if (lastRoute === null || moved) window.scrollTo(0, 0);
  if (moved) {
    const heading = root.querySelector('h1, h2');
    if (heading) {
      if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
      heading.focus({ preventScroll: true });
    }
  }
  lastRoute = route;
}

for (const tab of tabs) {
  const slot = tab.querySelector('.tab-icon');
  try { slot.replaceChildren(icon(TAB_ICONS[tab.dataset.view], { size: 24 })); } catch (err) { console.error(err); }
}

// The skip link must not reach the router: '#view' is not a route and would open Home.
const skip = document.querySelector('a.skip');
if (skip) skip.addEventListener('click', (e) => { e.preventDefault(); root.focus(); });

window.addEventListener('hashchange', render);
render();

// Service worker: not on localhost unless ?sw=1, so development never serves stale files.
if ('serviceWorker' in navigator) {
  const local = ['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname);
  if (!local || search.get('sw') === '1') {
    const register = () => navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Service worker not registered:', err));
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
  }
}
