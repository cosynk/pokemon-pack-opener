// Persistence regression test: full catalog state exceeds iOS Safari
// localStorage quota (~5MB, UTF-16) and the unguarded setItem crashed
// the app after the Sword & Shield era landed. Slim state must fit and
// safePersist must never throw.
// Run: node scripts/test-persist.mjs
import { readFileSync, writeFileSync, mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'persist-test-'));
const src = readFileSync(join(root, 'lib/persist.ts'), 'utf8');
const { outputText } = ts.transpileModule(src, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
writeFileSync(join(tmp, 'persist.mjs'), outputText);
const { slimStateForStorage, safePersist } = await import(pathToFileURL(join(tmp, 'persist.mjs')).href);

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

// Rebuild the real seed catalog the way lib/data.ts does.
const seedSets = JSON.parse(readFileSync(join(root, 'lib/data/sets.json'), 'utf8')).sets;
for (const era of ['mega', 'sv', 'swsh']) {
  for (const f of readdirSync(join(root, 'lib/data', era)).filter((f) => f.endsWith('.json'))) {
    seedSets.push(JSON.parse(readFileSync(join(root, 'lib/data', era, f), 'utf8')).set);
  }
}
const seedIds = new Set(seedSets.map((s) => s.id));
const localOnly = { id: 'my-draft', name: 'Draft', published: false, cards: [{ id: 'x1' }] };
const unpublishedSeed = { ...seedSets[0], published: false };
const state = {
  sets: [...seedSets, localOnly, unpublishedSeed],
  collection: { 'some-card': 3 },
  openings: Array.from({ length: 900 }, (_, i) => ({ id: `op-${i}` })),
  prefs: { sound: true, animationSpeed: 'normal', hitStack: true },
  configs: {},
  imports: [],
  site: { siteName: 'Pack Opener' },
};

// iOS Safari-like storage: 5MB quota, UTF-16 (2 bytes/char).
function iosStorage() {
  const map = new Map();
  return {
    setItem(k, v) {
      const bytes = [...map.entries()].reduce((n, [ek, ev]) => n + (ek === k ? 0 : (ek.length + ev.length) * 2), 0)
        + (k.length + v.length) * 2;
      if (bytes > 5 * 1024 * 1024) {
        const e = new Error('QuotaExceededError');
        e.name = 'QuotaExceededError';
        throw e;
      }
      map.set(k, v);
    },
    removeItem(k) { map.delete(k); },
    getItem(k) { return map.get(k) ?? null; },
  };
}

const fullJson = JSON.stringify(state);
check('legacy full state exceeds iOS quota (root cause)',
  fullJson.length * 2 > 5 * 1024 * 1024, `${fullJson.length} chars ≈ ${(fullJson.length * 2 / 1048576).toFixed(2)}MB UTF-16`);

const storage = iosStorage();
// Legacy value already sitting in storage from before the fix.
try { storage.setItem('ppo-state-v1', 'x'.repeat(2_400_000)); } catch { /* fine */ }
let threw = false;
try { storage.setItem('ppo-state-v1', fullJson); } catch { threw = true; }
check('unguarded legacy write throws QuotaExceededError', threw);

const slim = slimStateForStorage(state, seedIds);
const slimJson = JSON.stringify(slim);
check('slim state fits quota with huge headroom', slimJson.length * 2 < 1024 * 1024,
  `${slimJson.length} chars`);
check('seed catalog excluded', slim.sets.every((s) => !seedIds.has(s.id) || s.published === false));
check('local-only draft preserved', slim.sets.some((s) => s.id === 'my-draft'));
check('unpublished seed set preserved', slim.sets.some((s) => s.id === unpublishedSeed.id && s.published === false));
check('openings capped', slim.openings.length === 500);
check('user data preserved', slim.collection['some-card'] === 3 && slim.prefs.hitStack === true);

let ok = false;
threw = false;
try { ok = safePersist(storage, 'ppo-state-v1', slim); } catch { threw = true; }
check('safePersist writes slim state over legacy value', ok && !threw
  && JSON.parse(storage.getItem('ppo-state-v1')).collection['some-card'] === 3);

const deadStorage = { setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
threw = false;
let deadOk = true;
try { deadOk = safePersist(deadStorage, 'k', slim); } catch { threw = true; }
check('safePersist never throws (private mode)', !threw && deadOk === false);

console.log(failures ? `\n${failures} FAILURES` : '\nAll persist tests pass');
process.exit(failures ? 1 : 0);
