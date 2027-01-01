// Catalog merge regression test: partial DB 30th Celebration (2 cards)
// must not shrink the 199-card seed set; server card edits win.
// Run: node scripts/test-catalog-merge.mjs
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'catalog-merge-test-'));
// catalog-merge imports basic-energy (energy image fill) — transpile both
// and rewrite the relative import to the temp file.
for (const rel of ['lib/types.ts', 'lib/basic-energy.ts', 'lib/catalog-merge.ts']) {
  let src = readFileSync(join(root, rel), 'utf8');
  src = src.replace("from './basic-energy'", "from './basic-energy.mjs'");
  src = src.replace("from './types'", "from './types.mjs'");
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  writeFileSync(join(tmp, rel.split('/')[1].replace('.ts', '.mjs')), outputText);
}
const file = join(tmp, 'catalog-merge.mjs');
const { mergeCatalogSets } = await import(pathToFileURL(file).href);

const seedSets = JSON.parse(readFileSync(join(root, 'lib/data/sets.json'), 'utf8')).sets;
const seed30 = seedSets.find((s) => s.id === '30th-celebration');

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

// Live evidence: DB 30th-celebration holds only these 2 cards, and the
// energy card carries an admin-added TCGplayer image.
const metal = seed30.cards.find((c) => c.id === '30th-energy-metal');
const metagross = seed30.cards.find((c) => c.id === '30th-c-003');
check('seed fixtures exist', Boolean(metal && metagross) && seed30.cards.length === 199,
  `seed cards=${seed30.cards.length}`);
const server30 = {
  ...seed30,
  cards: [
    { ...metal, image: 'https://tcgplayer-cdn.example/metal.jpg' },
    { ...metagross },
  ],
};
// Local state already shrunk by the buggy hydration.
const localShrunk = [{ ...seed30, cards: server30.cards }];

const merged = mergeCatalogSets([server30], localShrunk, seedSets);
const m30 = merged.find((s) => s.id === '30th-celebration');
check('merged 30th back to 199 cards', m30.cards.length === 199, `got ${m30.cards.length}`);
check('server image override preserved',
  m30.cards.find((c) => c.id === '30th-energy-metal').image === 'https://tcgplayer-cdn.example/metal.jpg');
check('seed-only card restored with seed data',
  m30.cards.find((c) => c.id === seed30.cards[0].id)?.name === seed30.cards[0].name);
check('no duplicate card ids', new Set(m30.cards.map((c) => c.id)).size === 199);
check('seed order preserved', m30.cards[0].id === seed30.cards[0].id
  && m30.cards[198].id === seed30.cards[198].id);

// Local heal-on-load path (no server response yet).
const healed = mergeCatalogSets([], localShrunk, seedSets)
  .find((s) => s.id === '30th-celebration');
check('localStorage heal restores 199', healed.cards.length === 199);

// Non-seed set: union local-only cards, server wins conflicts.
const mkCard = (id, name) => ({
  id, localId: id, name, rarity: 'Common', slotRarity: 'Common',
  category: 'Pokemon', types: [], illustrator: null, hp: null, stage: null,
  image: null, imageLow: null,
});
const baseSet = {
  id: 'ascended-heroes', name: 'Ascended Heroes', releaseDate: '2026-01-30',
  galleryUrl: '', logo: null, symbol: null, packArt: '/me2.5.jpg', published: true,
};
const serverAsc = { ...baseSet, cards: [mkCard('a-1', 'Server Name'), mkCard('a-2', 'Two')] };
const localAsc = { ...baseSet, cards: [mkCard('a-1', 'Local Name'), mkCard('a-3', 'Local Only')] };
const [mAsc] = mergeCatalogSets([serverAsc], [localAsc], seedSets, { includeSeedOnlySets: false });
check('non-seed union keeps local-only card', mAsc.cards.length === 3);
check('server card wins conflict', mAsc.cards.find((c) => c.id === 'a-1').name === 'Server Name');
check('includeSeedOnlySets=false adds no seed sets',
  mergeCatalogSets([serverAsc], [], seedSets, { includeSeedOnlySets: false }).length === 1);

// Empty server metadata does not blank local/seed fields.
const blankMeta = mergeCatalogSets(
  [{ ...seed30, packArt: '', cards: server30.cards }], [], seedSets,
).find((s) => s.id === '30th-celebration');
check('empty server packArt falls back to seed', blankMeta.packArt === seed30.packArt && blankMeta.packArt !== '');

console.log(failures ? `\n${failures} FAILURES` : '\nAll catalog merge tests pass');
process.exit(failures ? 1 : 0);
