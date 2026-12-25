# Chess trainer

A personal chess trainer at https://y7.ai/chess/ . It drills an opening repertoire
with spaced repetition (the app plays the opponent, you play your moves), lets you
edit the repertoire on a board or import it as PGN, and has timed board vision
drills. It is a static site: no backend, no build step, no dependencies, no requests
to other servers. It can be added to the Home Screen and works offline after the
first visit.

## Files

| File | What it is |
|---|---|
| `index.html`, `app.css`, `app.js` | App shell: page, design system, hash router, toast, confirm dialog |
| `home.js/.css` | Home: what is due, streak, progress |
| `train.js/.css` | Training session |
| `repertoire.js/.css` | Chapters, PGN import/export, move tree editor |
| `vision.js/.css` | Board vision drills |
| `settings.js/.css` | Options, backup and restore, reset |
| `board.js`, `board.css`, `pieces/` | Interactive board component and piece set |
| `rules.js` | Chess rules: legal moves, SAN, FEN |
| `pgn.js`, `model.js` | PGN parser/writer, repertoire index and cards |
| `srs.js`, `store.js` | Spaced repetition schedule, persistence |
| `starter.js` | Built-in starter lines |
| `icons.js`, `art/` | Interface icons and illustrations |
| `icon.svg`, `favicon.ico`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png` | App icons |
| `sw.js`, `manifest.webmanifest` | Offline cache and install metadata |
| `NOTICE.md` | Licences and credits (linked from Settings) |
| `package.json` | Only marks the folder as ES modules so Node can run the tests |
| `test/` | Unit tests for the modules without DOM (`rules`, `pgn`, `model`, `srs`, `store`, `starter`) |

Routes: `#/home`, `#/train`, `#/repertoire`, `#/repertoire/<chapterId>`, `#/vision`,
`#/vision/<drillId>`, `#/settings`.

## Run it

Serve the repository root with any static server and open `/chess/`:

    python3 -m http.server 8000
    # http://localhost:8000/chess/

The service worker is not registered on localhost unless the address has `?sw=1`.
For tests, `?now=<epoch ms>` fixes the clock the views see.

## Tests

Node 22 or newer, from the repository root:

    node --test chess/test/*.test.js

`node --test chess/test/` runs the same tests through `test/index.js`, which imports
every `*.test.js` next to it.

## Offline and updates

`sw.js` answers from the network first and falls back to its cache `y7chess-v1` when
there is no connection. It downloads the complete file list on install and again
after every online page load, and writes the cache only when the whole set has
arrived, so the offline copy is always one version. A new file must be added to the
`FILES` list in `sw.js`.

## Where the data lives

Everything is kept in `localStorage` of the browser, under the key `y7chess.v1`, on
this device only. Nothing is sent anywhere. Clearing the site data of the browser
deletes it, so use Settings, Backup to download a backup file now and then; the same
file restores the data on another device.

## Licence note

The piece set and other third-party material are credited in [NOTICE.md](NOTICE.md).
