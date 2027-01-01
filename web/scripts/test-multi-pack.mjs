// Multi-pack + Basic Energy image tests. Run: node scripts/test-multi-pack.mjs
// Transpiles the TS helpers with the project's TypeScript, same as the
// god-pack test.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'multi-pack-test-'));
async function loadTs(rel) {
  let src = readFileSync(join(root, rel), 'utf8');
  // basic-energy/catalog-merge import eraOfSet from ./types at runtime —
  // transpile types alongside and point the import at the temp file.
  if (src.includes("from './types'")) {
    const typesSrc = readFileSync(join(root, 'lib/types.ts'), 'utf8');
    writeFileSync(join(tmp, 'lib_types_ts.mjs'), ts.transpileModule(typesSrc, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText);
    src = src.replace("from './types'", "from './lib_types_ts.mjs'");
  }
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const file = join(tmp, rel.replace(/[/.]/g, '_') + '.mjs');
  writeFileSync(file, outputText);
  return import(pathToFileURL(file).href);
}
const { clampPackCount, flattenPacks, packIndexForCard, summarizeRarities } = await loadTs('lib/multi-pack.ts');
const { basicEnergyCards, basicEnergyImage, fillBasicEnergyImages, ensureBasicEnergy } = await loadTs('lib/basic-energy.ts');
const { rollPackDetailed, mulberry32 } = await loadTs('lib/engine.ts');

let pass = 0, fail = 0;
const check = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? 'ok' : 'FAIL'} - ${name}`); };

// Clamp
check('clamp 0->1', clampPackCount(0) === 1);
check('clamp 37->36', clampPackCount(37) === 36);
check('clamp 9->9', clampPackCount(9) === 9);
check('clamp junk->1', clampPackCount('x') === 1);
check('clamp 6.9->6', clampPackCount(6.9) === 6);

// Flatten + boundaries + god detection (synthetic packs)
const mk = (n, god = false, rarity = 'Common') => ({
  godPack: god,
  cards: Array.from({ length: n }, (_, i) => ({ id: `c${Math.random()}-${i}`, name: 'X', slotRarity: rarity })),
});
const packs = [mk(11), mk(11, true, 'Special Illustration Rare'), mk(6)];
const flat = flattenPacks(packs);
check('flat total 28', flat.cards.length === 28);
check('packSizes', JSON.stringify(flat.packSizes) === '[11,11,6]');
check('anyGodPack', flat.anyGodPack === true);
check('godPacks flags', JSON.stringify(flat.godPacks) === '[false,true,false]');
check('card 0 -> pack 0', packIndexForCard(flat.packSizes, 0) === 0);
check('card 10 -> pack 0', packIndexForCard(flat.packSizes, 10) === 0);
check('card 11 -> pack 1 (god)', packIndexForCard(flat.packSizes, 11) === 1);
check('card 21 -> pack 1', packIndexForCard(flat.packSizes, 21) === 1);
check('card 22 -> pack 2', packIndexForCard(flat.packSizes, 22) === 2);
check('card 27 -> pack 2', packIndexForCard(flat.packSizes, 27) === 2);
check('no god in normal batch', flattenPacks([mk(11), mk(11)]).anyGodPack === false);

// 36-pack batch size
const box = flattenPacks(Array.from({ length: 36 }, () => mk(11)));
check('36 packs = 396 cards', box.cards.length === 396 && box.packSizes.length === 36);

// Rarity summary rarest-first
const tier = (r) => ({ 'Special Illustration Rare': 5, 'Double Rare': 3, Common: 0 }[r] ?? 0);
const sum = summarizeRarities(flat.cards, tier);
check('summary SIR first x11', sum[0].rarity === 'Special Illustration Rare' && sum[0].count === 11);

// Energy images
const e30 = basicEnergyCards('30th-celebration');
check('30th energy all imaged', e30.length === 8 && e30.every((c) => c.image?.includes('tcgplayer-cdn')));
check('30th metal = 713255 (Chase admin product)', e30.find((c) => c.name === 'Metal Energy').image.includes('/713255_'));
check('30th grass = 713248', e30.find((c) => c.name === 'Grass Energy').image.includes('/713248_'));
const eAsc = basicEnergyCards('ascended-heroes');
check('ascended energy standard MEE', eAsc.every((c) => c.image) && eAsc.find((c) => c.name === 'Metal Energy').image.includes('/656270_'));
check('unknown set falls back to standard', basicEnergyImage('future-set', 'Fire').includes('/656264_'));
check('bad type null', basicEnergyImage('ascended-heroes', 'Dragon') === null);
// Era-correct energy art (Chase, 2027-01-01): SWSH base-set unnumbered
// energies, SVE 001-008, MEE for Mega; explicit era / release date too.
check('swsh grass = 208034', basicEnergyImage('evolving-skies', 'Grass').includes('/208034_'));
check('swsh darkness = 208031', basicEnergyCards('crown-zenith').find((c) => c.name === 'Darkness Energy').image.includes('/208031_'));
check('sv grass = 475425', basicEnergyImage('prismatic-evolutions', 'Grass').includes('/475425_'));
check('sv metal = 475432', basicEnergyCards('black-bolt').find((c) => c.name === 'Metal Energy').image.includes('/475432_'));
check('mega grass stays MEE 656263', basicEnergyImage('mega-evolution', 'Grass').includes('/656263_'));
check('explicit era wins', basicEnergyImage('imported-set', 'Fire', 'Sword & Shield').includes('/208033_'));
check('release date derives era', basicEnergyImage('imported-set', 'Fire', null, '2024-05-24').includes('/475426_'));

// Merge-fill: DB energy without image heals; admin image wins
const dbCards = [
  { id: 'ascended-heroes-energy-fire', name: 'Fire Energy', slotRarity: 'Basic Energy', types: ['Fire'], image: null, imageLow: null },
  { id: 'ascended-heroes-energy-metal', name: 'Metal Energy', slotRarity: 'Basic Energy', types: ['Metal'], image: 'https://example.com/custom.jpg', imageLow: null },
  { id: 'x-001', name: 'Pikachu', slotRarity: 'Common', types: ['Lightning'], image: null, imageLow: null },
];
const filled = fillBasicEnergyImages(dbCards, 'ascended-heroes');
check('fill null energy image', filled[0].image.includes('/656264_'));
check('admin image preserved', filled[1].image === 'https://example.com/custom.jpg');
check('non-energy untouched', filled[2].image === null);
// Wrong-era standard scan persisted on a SWSH set heals to SWSH art;
// Cosmos Energy cards are never touched.
const wrongEra = fillBasicEnergyImages([
  { id: 'evolving-skies-energy-grass', name: 'Grass Energy', slotRarity: 'Basic Energy', types: ['Grass'], image: 'https://tcgplayer-cdn.tcgplayer.com/product/656263_in_1000x1000.jpg', imageLow: 'https://tcgplayer-cdn.tcgplayer.com/product/656263_in_1000x1000.jpg' },
  { id: 'scarlet-violet-151-cosmos-energy-grass', name: 'Basic Grass Energy (Cosmos Holo)', slotRarity: 'Cosmos Energy', types: ['Grass'], image: 'https://tcgplayer-cdn.tcgplayer.com/product/517177_in_1000x1000.jpg', imageLow: null },
], 'evolving-skies');
check('wrong-era MEE image healed to SWSH', wrongEra[0].image.includes('/208034_') && wrongEra[0].imageLow.includes('/208034_'));
check('cosmos energy untouched', wrongEra[1].image.includes('/517177_'));
const ensured = ensureBasicEnergy([{ id: 'a', name: 'Pikachu', slotRarity: 'Common', types: [], image: null }], 'ascended-heroes');
check('ensure adds 8 imaged energy', ensured.added && ensured.cards.length === 9 && ensured.cards.slice(1).every((c) => c.image));

// Engine batch: 9-pack openings at 50% god chance contain god packs,
// each pack recorded separately with correct composition.
const pools = { Common: 84, Uncommon: 69, Rare: 25, 'Double Rare': 39, 'Illustration Rare': 33, 'Ultra Rare': 14, 'Mega Attack Rare': 7, 'Special Illustration Rare': 22, 'Mega Hyper Rare': 2, 'Basic Energy': 8 };
const cards = [];
for (const [rarity, n] of Object.entries(pools)) for (let i = 0; i < n; i++)
  cards.push({ id: `${rarity}-${i}`, name: rarity, slotRarity: rarity, rarity, types: [], image: null });
const set = { id: 'ascended-heroes', name: 'Ascended Heroes', cards };
const cfg = { setId: 'ascended-heroes', cardsPerPack: 11, allowDuplicatesInPack: false,
  godPack: { chancePercent: 50, composition: [{ rarity: 'Mega Attack Rare', count: 3 }, { rarity: 'Special Illustration Rare', count: 7 }] },
  slots: [
    { name: 'Commons', count: 4, outcomes: [{ rarity: 'Common', weight: 100 }] },
    { name: 'Uncommons', count: 3, outcomes: [{ rarity: 'Uncommon', weight: 100 }] },
    { name: 'Reverse 1', count: 1, outcomes: [{ rarity: 'Common', weight: 55 }, { rarity: 'Uncommon', weight: 35 }, { rarity: 'Rare', weight: 10 }] },
    { name: 'Reverse 2', count: 1, outcomes: [{ rarity: 'Common', weight: 47.92 }, { rarity: 'Uncommon', weight: 30.49 }, { rarity: 'Rare', weight: 8.71 }, { rarity: 'Illustration Rare', weight: 11.25 }, { rarity: 'Special Illustration Rare', weight: 1.44 }, { rarity: 'Mega Hyper Rare', weight: 0.19 }] },
    { name: 'Rare slot', count: 1, outcomes: [{ rarity: 'Rare', weight: 71.35 }, { rarity: 'Double Rare', weight: 20.37 }, { rarity: 'Ultra Rare', weight: 4.81 }, { rarity: 'Mega Attack Rare', weight: 3.47 }] },
    { name: 'Energy', count: 1, outcomes: [{ rarity: 'Basic Energy', weight: 100 }] },
  ] };
const rng = mulberry32(7);
let godBatches = 0, godPacksTotal = 0, compositionOk = true, sizesOk = true;
for (let b = 0; b < 200; b++) {
  const batch = Array.from({ length: 9 }, () => rollPackDetailed(set, cfg, rng));
  const f = flattenPacks(batch);
  if (f.anyGodPack) godBatches++;
  godPacksTotal += f.godPacks.filter(Boolean).length;
  if (f.cards.length !== 99) sizesOk = false;
  for (const p of batch) if (p.godPack) {
    const mar = p.cards.filter((c) => c.slotRarity === 'Mega Attack Rare').length;
    const sir = p.cards.filter((c) => c.slotRarity === 'Special Illustration Rare').length;
    if (mar !== 3 || sir !== 7 || p.cards.length !== 11) compositionOk = false;
  }
}
check('9-pack batches at 50%: nearly all contain a god pack', godBatches > 195);
check('god packs ~50% of 1800 packs', godPacksTotal > 800 && godPacksTotal < 1000);
check('every god pack 3 MAR + 7 SIR + Energy', compositionOk);
check('every batch 99 cards', sizesOk);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
