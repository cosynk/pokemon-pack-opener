// Sword & Shield era seed sets validation (17 sets) + era selector helpers.
// Run: node scripts/test-swsh-sets.mjs
import { readFileSync, writeFileSync, mkdtempSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'swsh-sets-test-'));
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
const { hitSlotIndices } = await loadTs('lib/hit-stack.ts');
const { eraOfSet, groupSetsByEra, ERA_ORDER } = await loadTs('lib/types.ts');

let pass = 0, fail = 0;
const check = (name, cond, extra = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'ok' : 'FAIL'} - ${name}${extra ? ` (${extra})` : ''}`);
};

// cards = non-energy entries; rates = per-pack % sim must reproduce.
const EXPECTED = {
  'sword-shield': { cards: 216, rates: { 'Pokémon V': 14.20, 'Full Art': 3.74, VMAX: 2.20, 'Rainbow Rare': 1.23, 'Secret Rare': 0.91 } },
  'rebel-clash': { cards: 209, rates: { 'Pokémon V': 12.65, 'Full Art': 3.76, VMAX: 3.40, 'Rainbow Rare': 1.50, 'Secret Rare': 0.95 } },
  'darkness-ablaze': { cards: 201, rates: { 'Pokémon V': 12.58, 'Full Art': 3.85, VMAX: 3.85, 'Rainbow Rare': 1.19, 'Secret Rare': 0.87 } },
  'champions-path': { cards: 80, rates: { 'Pokémon V': 15.73, 'Full Art': 5.39, VMAX: 3.55, 'Rainbow Rare': 1.57, 'Secret Rare': 1.32 } },
  'vivid-voltage': { cards: 203, rates: { 'Amazing Rare': 5.57, 'Pokémon V': 13.31, VMAX: 4.46, 'Full Art': 4.01, 'Rainbow Rare': 1.41, 'Secret Rare': 1.03 } },
  'shining-fates': { cards: 195, rates: { 'Shiny Rare': 23.18, 'Shiny V': 7.20, 'Shiny VMAX': 2.60, 'Shiny Secret Rare': 0.64, 'Amazing Rare': 5.24, 'Pokémon V': 11.04, VMAX: 5.34 } },
  'battle-styles': { cards: 183, rates: { 'Pokémon V': 12.10, VMAX: 4.34, 'Full Art': 3.22, 'Alternate Art': 0.63, 'Alternate Art VMAX': 0.14, 'Rainbow Rare': 1.10, 'Secret Rare': 0.94 } },
  'chilling-reign': { cards: 233, rates: { 'Pokémon V': 11.65, VMAX: 4.12, 'Full Art': 3.06, 'Alternate Art': 0.78, 'Alternate Art VMAX': 0.16, 'Rainbow Rare': 1.04, 'Secret Rare': 0.92 } },
  'evolving-skies': { cards: 237, rates: { 'Pokémon V': 10.56, VMAX: 5.60, 'Full Art': 2.78, 'Alternate Art': 1.40, 'Rainbow Rare': 0.84, 'Secret Rare': 0.91 } },
  'celebrations': { cards: 50, packSize: 4, rates: { 'Classic Collection': 40.0 } },
  'fusion-strike': { cards: 284, rates: { VMAX: 3.33, 'Full Art': 3.28, 'Alternate Art': 0.86, 'Rainbow Rare': 0.79, 'Secret Rare': 0.83 } },
  'brilliant-stars': { cards: 216, rates: { 'Trainer Gallery': 18.06, 'Rainbow Rare': 1.96, 'Secret Rare': 1.09 } },
  // Astral Absol 097 has no TCGplayer scan (image=null, TCGdex imageLow).
  'astral-radiance': { cards: 246, imaged: 253, rates: { 'Trainer Gallery': 12.58, 'Radiant Rare': 4.90, 'Pokémon V': 12.77, 'Alternate Art': 0.74, 'Rainbow Rare': 1.28, 'Secret Rare': 0.76 } },
  'pokemon-go': { cards: 91, rates: { 'Radiant Rare': 5.39, 'Peelable Ditto': 1.89, 'Pokémon V': 15.90, VSTAR: 3.77, 'Rainbow Rare': 3.23, 'Secret Rare': 0.54 } },
  'lost-origin': { cards: 247, rates: { 'Trainer Gallery': 12.31, 'Radiant Rare': 5.01, 'Pokémon V': 11.63, 'Alternate Art': 0.50, 'Rainbow Rare': 1.28, 'Secret Rare': 0.76 } },
  'silver-tempest': { cards: 245, rates: { 'Trainer Gallery': 12.23, 'Radiant Rare': 4.55, 'Pokémon V': 11.55, 'Alternate Art': 0.60, 'Rainbow Rare': 1.26, 'Secret Rare': 0.94 } },
  'crown-zenith': { cards: 230, rates: { 'Galarian Gallery': 35.20, 'Radiant Rare': 4.55, 'Pokémon V': 12.35, 'Texture Energy': 1.90, 'Secret Rare': 0.75 } },
};

const sets = [];
for (const [setId, exp] of Object.entries(EXPECTED)) {
  const { set } = JSON.parse(readFileSync(join(root, `lib/data/swsh/${setId}.json`), 'utf8'));
  sets.push(set);
  const energy = set.cards.filter((c) => c.slotRarity === 'Basic Energy');
  check(`${setId} card count`, set.cards.length - energy.length === exp.cards && energy.length === 8,
    `${set.cards.length - energy.length} cards + ${energy.length} energy`);
  check(`${setId} era-correct SWSH energy art`,
    energy.every((c) => /product\/20803[1-8]_/.test(c.image ?? '')));
  const imaged = set.cards.filter((c) => c.image).length;
  check(`${setId} image coverage`, imaged === (exp.imaged ?? set.cards.length),
    `${imaged}/${set.cards.length} TCGplayer`);
  check(`${setId} every card displayable`, set.cards.every((c) => c.image || c.imageLow));
  check(`${setId} unique ids`, new Set(set.cards.map((c) => c.id)).size === set.cards.length);
  const packArt = join(root, 'public', `pack-${setId}.jpg`);
  check(`${setId} pack art file`, existsSync(packArt) && statSync(packArt).size > 5000
    && set.packArt === `/pack-${setId}.jpg`);

  const cfg = SEED_PACK_CONFIGS[setId];
  check(`${setId} config valid`, cfg && validatePackConfig(cfg).length === 0,
    cfg ? validatePackConfig(cfg).join('; ') : 'missing');
  check(`${setId} no god pack`, !cfg.godPack && !cfg.godPacks);
  check(`${setId} config pools exist`, cfg.slots.every((s) => s.outcomes.every(
    (o) => set.cards.some((c) => c.slotRarity === o.rarity))));
  const hitNames = hitSlotIndices(cfg).map((i) => cfg.slots[i].name);
  const expectedHit = setId === 'celebrations'
    ? ['Hit slot', 'Classic Collection slot'] : ['Reverse holo', 'Rare slot'];
  check(`${setId} hit stack slots`, JSON.stringify(hitNames) === JSON.stringify(expectedHit),
    hitNames.join(','));

  const rng = mulberry32(42);
  const N = 20000;
  const hits = {};
  let dupes = 0, wrongSize = 0;
  const packSize = exp.packSize ?? 11;
  for (let i = 0; i < N; i++) {
    const { cards } = rollPackDetailed(set, cfg, rng);
    if (cards.length !== packSize) wrongSize++;
    if (new Set(cards.map((c) => c.id)).size !== cards.length) dupes++;
    for (const c of cards) hits[c.slotRarity] = (hits[c.slotRarity] ?? 0) + 1;
  }
  check(`${setId} sim pack size/dupes`, wrongSize === 0 && dupes === 0,
    `wrongSize=${wrongSize} dupes=${dupes}`);
  for (const [rarity, rate] of Object.entries(exp.rates)) {
    const observed = ((hits[rarity] ?? 0) / N) * 100;
    const tol = Math.max(0.35, 4 * Math.sqrt((rate * (100 - rate)) / N));
    check(`${setId} sim ${rarity}`, Math.abs(observed - rate) <= tol,
      `observed ${observed.toFixed(2)}% vs configured ${rate}% (tol ${tol.toFixed(2)})`);
  }
}

// Era helpers: all SWSH ids classify, grouping chronological, order right.
check('era order', JSON.stringify(ERA_ORDER.slice(0, 4)) === JSON.stringify(
  ['Sword & Shield', 'Scarlet & Violet', 'Mega Evolution', '30th Celebration']));
check('all swsh eraOfSet', sets.every((s) => eraOfSet(s) === 'Sword & Shield'));
check('ascended-heroes era', eraOfSet({ id: 'ascended-heroes', releaseDate: '2026-01-30' }) === 'Mega Evolution');
check('30th era', eraOfSet({ id: '30th-celebration', releaseDate: '2026-09-16' }) === '30th Celebration');
check('sv era', eraOfSet({ id: 'prismatic-evolutions', releaseDate: '2025-01-17' }) === 'Scarlet & Violet');
const grouped = groupSetsByEra([...sets].reverse());
check('groupSetsByEra swsh chronological',
  grouped.length === 1 && grouped[0].era === 'Sword & Shield'
  && grouped[0].sets[0].id === 'sword-shield'
  && grouped[0].sets[grouped[0].sets.length - 1].id === 'crown-zenith',
  grouped.map((g) => `${g.era}:${g.sets.length}`).join(' '));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
