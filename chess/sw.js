// Service worker: network first, cache as the offline fallback.
const CACHE = 'y7chess-v1';

const FILES = [
  './', 'index.html',
  'app.css', 'board.css', 'home.css', 'train.css', 'repertoire.css', 'vision.css', 'settings.css',
  'app.js', 'board.js', 'home.js', 'train.js', 'repertoire.js', 'vision.js', 'settings.js',
  'rules.js', 'pgn.js', 'model.js', 'srs.js', 'store.js', 'starter.js', 'icons.js',
  'manifest.webmanifest', 'sw.js',
  'icon.svg', 'favicon.ico', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png',
  'NOTICE.md',
  'pieces/wK.svg', 'pieces/wQ.svg', 'pieces/wR.svg', 'pieces/wB.svg', 'pieces/wN.svg', 'pieces/wP.svg',
  'pieces/bK.svg', 'pieces/bQ.svg', 'pieces/bR.svg', 'pieces/bB.svg', 'pieces/bN.svg', 'pieces/bP.svg',
  'art/hero.svg', 'art/empty.svg', 'art/done.svg',
  'art/drill-find.svg', 'art/drill-name.svg', 'art/drill-color.svg', 'art/drill-knight.svg',
];

const ROOT = new URL('./', self.location).pathname;
const LISTED = new Set(FILES.map((file) => new URL(file, self.location).pathname));
const isPage = (url) => url.pathname === ROOT || url.pathname === ROOT + 'index.html';

// Downloads the whole list first and only then writes it, so an update that is cut off
// half way never leaves modules of two versions side by side in the cache.
// A file that is missing on the server is skipped; any other failure aborts the update.
async function update() {
  const fresh = await Promise.all(FILES.map(async (file) => {
    const res = await fetch(new Request(file, { cache: 'no-cache' }));
    if (res.status === 404 || res.status === 410) return null;
    if (!res.ok) throw new Error(`${file}: ${res.status}`);
    // The body is already decoded here, so these two headers no longer describe it.
    const headers = new Headers(res.headers);
    headers.delete('content-encoding');
    headers.delete('content-length');
    return [file, new Response(await res.blob(), { status: 200, headers })];
  }));
  const cache = await caches.open(CACHE);
  await Promise.all(fresh.filter(Boolean).map(([file, res]) => cache.put(file, res)));
}

let updating = null;
function updateQuietly() {
  if (!updating) updating = update().catch(() => {}).finally(() => { updating = null; });
  return updating;
}

self.addEventListener('install', (event) => {
  event.waitUntil(update().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('y7chess-') && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(ROOT)) return;
  // Only the app page itself; opening NOTICE.md in a tab is a navigation too.
  const page = req.mode === 'navigate' && isPage(url);

  event.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res.ok) {
        // Every online visit refreshes the offline copy as one set.
        if (page) event.waitUntil(updateQuietly());
        else if (res.type === 'basic' && !res.redirected && !LISTED.has(url.pathname)) {
          const copy = res.clone();
          event.waitUntil(caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {}));
        }
      }
      return res;
    } catch (err) {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (page) {
        const shell = await cache.match('./');
        if (shell) return shell;
      }
      throw err;
    }
  })());
});
