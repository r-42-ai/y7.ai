// Lets `node --test chess/test/` work: Node 22 treats a directory argument as one
// module, so this entry imports every *.test.js next to it.
import { readdirSync } from 'node:fs';

const here = new URL('.', import.meta.url);
for (const name of readdirSync(here).sort()) {
  if (name.endsWith('.test.js')) await import(new URL(name, here).href);
}
