// Scarlet & Violet era seed sets validation (16 sets).
// Run: node scripts/test-sv-sets.mjs
import { readFileSync, writeFileSync, mkdtempSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'sv-sets-test-'));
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

let pass = 0, fail = 0;
const check = (name, cond, extra = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'ok' : 'FAIL'} - ${name}${extra ? ` (${extra})` : ''}`);
};

// cards = base set size; variants = pattern cards; rates = measured
// per-pack % the simulation must reproduce (god tiers disabled in sim).
const EXPECTED = {
  'scarlet-violet': { cards: 258, rates: { 'Double Rare': 13.76, 'Illustration Rare': 7.67, 'Ultra Rare': 6.57, 'Special Illustration Rare': 3.15, 'Hyper Rare': 1.85 } },
  'paldea-evolved': { cards: 279, rates: { 'Double Rare': 13.72, 'Illustration Rare': 7.70, 'Ultra Rare': 6.64, 'Special Illustration Rare': 3.17, 'Hyper Rare': 1.76 } },
  'obsidian-flames': { cards: 230, rates: { 'Double Rare': 13.61, 'Illustration Rare': 7.60, 'Ultra Rare': 6.63, 'Special Illustration Rare': 3.13, 'Hyper Rare': 1.92 } },
  'scarlet-violet-151': { cards: 207, cosmos: 8, rates: { 'Double Rare': 13.28, 'Illustration Rare': 8.50, 'Ultra Rare': 6.44, 'Special Illustration Rare': 3.11, 'Hyper Rare': 1.94, 'Cosmos Energy': 24.83 } },
  'paradox-rift': { cards: 266, rates: { 'Double Rare': 15.57, 'Illustration Rare': 7.70, 'Ultra Rare': 6.64, 'Special Illustration Rare': 2.11, 'Hyper Rare': 1.22 } },
  'paldean-fates': { cards: 245, rates: { 'Double Rare': 15.89, 'Illustration Rare': 7.22, 'Ultra Rare': 6.61, 'Special Illustration Rare': 1.72, 'Hyper Rare': 1.61, 'Shiny Rare': 25.44, 'Shiny Ultra Rare': 7.72 } },
  'temporal-forces': { cards: 218, rates: { 'Double Rare': 16.83, 'Illustration Rare': 7.72, 'Ultra Rare': 6.67, 'Special Illustration Rare': 1.17, 'Hyper Rare': 0.72, 'ACE SPEC Rare': 5.00 } },
  'twilight-masquerade': { cards: 226, rates: { 'Double Rare': 16.93, 'Illustration Rare': 7.73, 'Ultra Rare': 6.61, 'Special Illustration Rare': 1.17, 'Hyper Rare': 0.68, 'ACE SPEC Rare': 5.06 } },
  'shrouded-fable': { cards: 99, rates: { 'Double Rare': 16.87, 'Illustration Rare': 8.13, 'Ultra Rare': 7.14, 'Special Illustration Rare': 1.49, 'Hyper Rare': 0.69, 'ACE SPEC Rare': 5.75 } },
  'stellar-crown': { cards: 175, rates: { 'Double Rare': 16.90, 'Illustration Rare': 7.79, 'Ultra Rare': 6.75, 'Special Illustration Rare': 1.11, 'Hyper Rare': 0.73, 'ACE SPEC Rare': 4.94 } },
  'surging-sparks': { cards: 252, rates: { 'Double Rare': 16.94, 'Illustration Rare': 7.67, 'Ultra Rare': 6.74, 'Special Illustration Rare': 1.15, 'Hyper Rare': 0.53, 'ACE SPEC Rare': 5.03 } },
  'prismatic-evolutions': { cards: 180, variants: 167, rates: { 'Double Rare': 16.51, 'Ultra Rare': 7.46, 'Special Illustration Rare': 2.22, 'Hyper Rare': 0.56, 'ACE SPEC Rare': 4.68, 'Poké Ball Pattern': 33.10, 'Master Ball Pattern': 4.92 } },
  'journey-together': { cards: 190, rates: { 'Double Rare': 20.29, 'Illustration Rare': 8.50, 'Ultra Rare': 6.54, 'Special Illustration Rare': 1.16, 'Hyper Rare': 0.73 } },
  'destined-rivals': { cards: 244, rates: { 'Double Rare': 19.83, 'Illustration Rare': 8.29, 'Ultra Rare': 6.39, 'Special Illustration Rare': 1.06, 'Hyper Rare': 0.67 } },
  // BB/WF pattern scans largely missing on TCGplayer CDN (image=null,
  // base-scan imageLow fallback): exact live counts at seed time.
  'black-bolt': { cards: 172, variants: 152, imaged: 256, rates: { 'Double Rare': 21.11, 'Illustration Rare': 16.39, 'Ultra Rare': 5.83, 'Special Illustration Rare': 1.25, 'Poké Ball Pattern': 30.56, 'Master Ball Pattern': 5.14, 'Black White Rare': 0.05 } },
  'white-flare': { cards: 173, variants: 152, imaged: 184, rates: { 'Double Rare': 21.11, 'Illustration Rare': 16.39, 'Ultra Rare': 5.83, 'Special Illustration Rare': 1.25, 'Poké Ball Pattern': 30.56, 'Master Ball Pattern': 5.14, 'Black White Rare': 0.05 } },
};

for (const [setId, exp] of Object.entries(EXPECTED)) {
  const { set } = JSON.parse(readFileSync(join(root, `lib/data/sv/${setId}.json`), 'utf8'));
  const energy = set.cards.filter((c) => c.slotRarity === 'Basic Energy');
  const cosmos = set.cards.filter((c) => c.slotRarity === 'Cosmos Energy');
  const variants = set.cards.filter((c) => c.slotRarity.endsWith('Pattern'));
  const base = set.cards.length - energy.length - cosmos.length - variants.length;
  check(`${setId} card count`, base === exp.cards, `${base} base + ${variants.length} variants + ${energy.length} energy + ${cosmos.length} cosmos`);
  check(`${setId} variants`, variants.length === (exp.variants ?? 0));
  check(`${setId} 8 energy`, energy.length === 8 && cosmos.length === (exp.cosmos ?? 0));
  check(`${setId} era-correct SVE energy art`,
    energy.every((c) => /product\/4754(2[5-9]|3[0-2])_/.test(c.image ?? '')));
  const imaged = set.cards.filter((c) => c.image).length;
  check(`${setId} image coverage`, imaged === (exp.imaged ?? set.cards.length),
    `${imaged}/${set.cards.length} TCGplayer, ${set.cards.filter((c) => c.image || c.imageLow).length} with fallback`);
  check(`${setId} every card displayable`, set.cards.every((c) => c.image || c.imageLow));
  check(`${setId} unique ids`, new Set(set.cards.map((c) => c.id)).size === set.cards.length);
  const packArt = join(root, 'public', `pack-${setId}.jpg`);
  check(`${setId} pack art file`, existsSync(packArt) && statSync(packArt).size > 10000
    && set.packArt === `/pack-${setId}.jpg`);

  const cfg = SEED_PACK_CONFIGS[setId];
  check(`${setId} config valid`, cfg && validatePackConfig(cfg).length === 0,
    cfg ? validatePackConfig(cfg).join('; ') : 'missing');
  check(`${setId} config pools exist`, cfg.slots.every((s) => s.outcomes.every(
    (o) => set.cards.some((c) => c.slotRarity === o.rarity))));
  // Hit stack = last three non-Energy slots.
  const hitNames = hitSlotIndices(cfg).map((i) => cfg.slots[i].name);
  check(`${setId} hit stack slots`, JSON.stringify(hitNames)
    === JSON.stringify(['Reverse holo 1', 'Reverse holo 2', 'Rare slot']), hitNames.join(','));

  // 20k-pack simulation vs measured rates (god tiers off; tolerance ~4 sigma).
  const simCfg = { ...cfg, godPack: undefined, godPacks: undefined };
  const rng = mulberry32(42);
  const N = 20000;
  const hits = {};
  let dupes = 0, wrongSize = 0;
  for (let i = 0; i < N; i++) {
    const { cards } = rollPackDetailed(set, simCfg, rng);
    if (cards.length !== 11) wrongSize++;
    if (new Set(cards.map((c) => c.id)).size !== cards.length) dupes++;
    for (const c of cards) hits[c.slotRarity] = (hits[c.slotRarity] ?? 0) + 1;
  }
  check(`${setId} sim pack size/dupes`, wrongSize === 0 && dupes === 0, `wrongSize=${wrongSize} dupes=${dupes}`);
  for (const [rarity, rate] of Object.entries(exp.rates)) {
    const observed = ((hits[rarity] ?? 0) / N) * 100;
    const tol = Math.max(0.35, 4 * Math.sqrt((rate * (100 - rate)) / N));
    check(`${setId} sim ${rarity}`, Math.abs(observed - rate) <= tol,
      `observed ${observed.toFixed(2)}% vs measured ${rate}% (tol ${tol.toFixed(2)})`);
  }
}

// God/demigod packs forced at 100%: exact compositions + matched groups.
function forcedGod(setId, tier = 'godPack', index = 0) {
  const { set } = JSON.parse(readFileSync(join(root, `lib/data/sv/${setId}.json`), 'utf8'));
  const cfg = SEED_PACK_CONFIGS[setId];
  const god = tier === 'godPack' ? cfg.godPack : cfg.godPacks[index];
  const forced = { ...cfg, godPack: { ...god, chancePercent: 100 }, godPacks: undefined };
  return rollPackDetailed(set, forced, mulberry32(7));
}
{
  const { cards, godPack } = forcedGod('scarlet-violet-151');
  const lines = [['sv03.5-166', 'sv03.5-167', 'sv03.5-198'],
    ['sv03.5-168', 'sv03.5-169', 'sv03.5-199'],
    ['sv03.5-170', 'sv03.5-171', 'sv03.5-200']];
  const ids = cards.map((c) => c.id);
  check('151 demigod size/flag', godPack && cards.length === 11, `${cards.length} cards`);
  check('151 demigod matched line', lines.some((l) => l.every((id) => ids.includes(id))));
  check('151 demigod energy last', ['Basic Energy', 'Cosmos Energy'].includes(cards[10].slotRarity));
}
{
  const { cards, godPack } = forcedGod('prismatic-evolutions');
  check('prismatic god exact', godPack && cards.length === 11
    && cards[0].id === 'sv08.5-074-master-ball'
    && cards.slice(1, 10).every((c) => c.slotRarity === 'Special Illustration Rare')
    && cards[10].slotRarity === 'Basic Energy', cards.map((c) => c.id).join(','));
  const demi = forcedGod('prismatic-evolutions', 'godPacks', 0);
  check('prismatic demigod 3 SIR', demi.godPack && demi.cards.length === 11
    && demi.cards.filter((c) => c.slotRarity === 'Special Illustration Rare').length === 3);
}
for (const setId of ['black-bolt', 'white-flare']) {
  const { cards, godPack } = forcedGod(setId);
  check(`${setId} god 9IR+1SIR`, godPack && cards.length === 11
    && cards.filter((c) => c.slotRarity === 'Illustration Rare').length === 9
    && cards.filter((c) => c.slotRarity === 'Special Illustration Rare').length === 1
    && cards[10].slotRarity === 'Basic Energy');
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
