// Mega Evolution seed sets + Classic Collection pack validation.
// Run: node scripts/test-mega-sets.mjs
import { readFileSync, writeFileSync, mkdtempSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'mega-sets-test-'));
async function loadTs(rel) {
  const src = readFileSync(join(root, rel), 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const file = join(tmp, rel.replace(/[/.]/g, '_') + '.mjs');
  writeFileSync(file, outputText);
  return import(pathToFileURL(file).href);
}
const { SEED_PACK_CONFIGS, validatePackConfig } = await loadTs('lib/pack-config.ts');
const { rollPackDetailed, mulberry32 } = await loadTs('lib/engine.ts');

let pass = 0, fail = 0;
const check = (name, cond, extra = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'ok' : 'FAIL'} - ${name}${extra ? ` (${extra})` : ''}`);
};

const EXPECTED = {
  'mega-evolution': { cards: 188, rates: { 'Double Rare': 20.91, 'Illustration Rare': 10.89, 'Ultra Rare': 8.23, 'Special Illustration Rare': 0.99, 'Mega Hyper Rare': 0.08 } },
  'phantasmal-flames': { cards: 130, rates: { 'Double Rare': 20.77, 'Illustration Rare': 10.97, 'Ultra Rare': 8.06, 'Special Illustration Rare': 1.25, 'Mega Hyper Rare': 0.08 } },
  'perfect-order': { cards: 124, rates: { 'Double Rare': 20.97, 'Illustration Rare': 11.20, 'Ultra Rare': 8.54, 'Special Illustration Rare': 1.23, 'Mega Hyper Rare': 0.06 } },
  'chaos-rising': { cards: 122, rates: { 'Double Rare': 20.30, 'Illustration Rare': 10.66, 'Ultra Rare': 8.29, 'Special Illustration Rare': 1.21, 'Mega Hyper Rare': 0.10 } },
  'pitch-black': { cards: 120, rates: { 'Double Rare': 21.02, 'Illustration Rare': 11.01, 'Ultra Rare': 8.30, 'Special Illustration Rare': 1.25, 'Mega Hyper Rare': 0.09 } },
  'delta-reign': { cards: 141, rates: { 'Double Rare': 21.02, 'Illustration Rare': 11.01, 'Ultra Rare': 8.30, 'Special Illustration Rare': 1.25, 'Mega Hyper Rare': 0.09 } },
};

for (const [setId, exp] of Object.entries(EXPECTED)) {
  const { set } = JSON.parse(readFileSync(join(root, `lib/data/mega/${setId}.json`), 'utf8'));
  const main = set.cards.filter((c) => c.slotRarity !== 'Basic Energy');
  const energy = set.cards.filter((c) => c.slotRarity === 'Basic Energy');
  check(`${setId} card count`, main.length === exp.cards, `${main.length}+${energy.length} energy`);
  check(`${setId} 8 energy`, energy.length === 8);
  check(`${setId} all imaged`, set.cards.every((c) => c.image && c.imageLow));
  check(`${setId} unique ids`, new Set(set.cards.map((c) => c.id)).size === set.cards.length);
  const packArt = join(root, 'public', `pack-${setId}.jpg`);
  check(`${setId} pack art file`, existsSync(packArt) && statSync(packArt).size > 10000
    && set.packArt === `/pack-${setId}.jpg`);

  const cfg = SEED_PACK_CONFIGS[setId];
  check(`${setId} config valid`, cfg && validatePackConfig(cfg).length === 0,
    cfg ? validatePackConfig(cfg).join('; ') : 'missing');
  check(`${setId} odds status`, setId === 'delta-reign'
    ? cfg.oddsStatus === 'unverified' : cfg.oddsStatus === 'measured-estimate');

  // 20k-pack simulation vs configured measured rates (tolerance ~4 sigma).
  const rng = mulberry32(42);
  const N = 20000;
  const hits = {};
  let dupes = 0, wrongSize = 0;
  for (let i = 0; i < N; i++) {
    const { cards } = rollPackDetailed(set, cfg, rng);
    if (cards.length !== 11) wrongSize++;
    if (new Set(cards.map((c) => c.id)).size !== cards.length) dupes++;
    for (const r of new Set(cards.map((c) => c.slotRarity))) hits[r] = (hits[r] ?? 0) + 1;
  }
  check(`${setId} sim pack size/dupes`, wrongSize === 0 && dupes === 0);
  for (const [rarity, rate] of Object.entries(exp.rates)) {
    const observed = ((hits[rarity] ?? 0) / N) * 100;
    const tol = Math.max(0.35, 4 * Math.sqrt((rate / 100) * (1 - rate / 100) / N) * 100);
    check(`${setId} sim ${rarity}`, Math.abs(observed - rate) <= tol,
      `${observed.toFixed(2)}% vs ${rate}%`);
  }
}

// Classic Collection pack: 30 cards from 30th seed, 3/pack, no dupes.
const seed = JSON.parse(readFileSync(join(root, 'lib/data/sets.json'), 'utf8'));
const celebration = seed.sets.find((s) => s.id === '30th-celebration');
const classicCards = celebration.cards.filter((c) => c.slotRarity === 'Classic Collection');
check('classic 30 cards imaged', classicCards.length === 30 && classicCards.every((c) => c.image));
check('classic pack art file', existsSync(join(root, 'public/classic-collection-pack.jpg')));
const classicCfg = SEED_PACK_CONFIGS['30th-classic-collection'];
check('classic config valid', classicCfg && validatePackConfig(classicCfg).length === 0
  && classicCfg.cardsPerPack === 3);
const classicSet = { id: '30th-classic-collection', cards: classicCards };
const rng = mulberry32(7);
let classicOk = true;
for (let i = 0; i < 5000; i++) {
  const { cards } = rollPackDetailed(classicSet, classicCfg, rng);
  if (cards.length !== 3 || new Set(cards.map((c) => c.id)).size !== 3
    || cards.some((c) => c.slotRarity !== 'Classic Collection')) classicOk = false;
}
check('classic sim 5000 packs', classicOk);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
