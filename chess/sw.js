// Service worker: network first, cache as the offline fallback.
const CACHE = 'y7chess-v1';

const FILES = [
  './',
  'app.css', 'board.css', 'home.css', 'train.css', 'repertoire.css', 'vision.css', 'settings.css',
  'app.js', 'board.js', 'home.js', 'train.js', 'repertoire.js', 'vision.js', 'settings.js',
  'rules.js', 'pgn.js', 'model.js', 'srs.js', 'store.js', 'starter.js', 'icons.js',
  'manifest.webmanifest',
  'icon.svg', 'favicon.ico', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png',
  'NOTICE.md',
  'pieces/wK.svg', 'pieces/wQ.svg', 'pieces/wR.svg', 'pieces/wB.svg', 'pieces/wN.svg', 'pieces/wP.svg',
  'pieces/bK.svg', 'pieces/bQ.svg', 'pieces/bR.svg', 'pieces/bB.svg', 'pieces/bN.svg', 'pieces/bP.svg',
  'art/hero.svg', 'art/empty.svg', 'art/done.svg',
  'art/drill-find.svg', 'art/drill-name.svg', 'art/drill-color.svg', 'art/drill-knight.svg',
];

// One request per file, so a single missing file cannot fail the whole install.
async function precache() {
  const cache = await caches.open(CACHE);
  await Promise.all(FILES.map(async (file) => {
    try {
      const res = await fetch(new Request(file, { cache: 'reload' }));
      if (res.ok) await cache.put(file, res);
    } catch { /* offline or missing: skip */ }
  }));
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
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
  if (url.origin !== self.location.origin || !url.pathname.startsWith(new URL('./', self.location).pathname)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') cache.put(req.mode === 'navigate' ? './' : req, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const page = await cache.match('./');
        if (page) return page;
      }
      throw err;
    }
  })());
});
