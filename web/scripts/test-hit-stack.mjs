// Hit stack tests: last-three-non-Energy-slots display filtering.
// Run: node scripts/test-hit-stack.mjs
// Transpiles the TS helpers with the project's TypeScript, same as the
// other suites. lib/hit-stack.ts is dependency-free at runtime (type
// imports only), so it loads standalone.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'hit-stack-test-'));
async function loadTs(rel) {
  const src = readFileSync(join(root, rel), 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const file = join(tmp, rel.replace(/[/.]/g, '_') + '.mjs');
  writeFileSync(file, outputText);
  return import(pathToFileURL(file).href);
}
const { buildDisplayStack, hitSlotIndices, isEnergySlot } = await loadTs('lib/hit-stack.ts');
const { flattenPacks } = await loadTs('lib/multi-pack.ts');
const { rollPackDetailed, mulberry32, GOD_SLOT_INDEX } = await loadTs('lib/engine.ts');
const { DEFAULT_PACK_CONFIG, CLASSIC_COLLECTION_CONFIG, megaPackConfig } = await loadTs('lib/pack-config.ts');

let pass = 0, fail = 0;
const check = (name, cond) => { cond ? pass++ : fail++; console.log(`${cond ? 'ok' : 'FAIL'} - ${name}`); };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Synthetic catalogs with plenty of every rarity.
function mkSet(id, pools) {
  const cards = [];
  for (const [rarity, n] of Object.entries(pools)) for (let i = 0; i < n; i++)
    cards.push({ id: `${id}-${rarity}-${i}`, name: rarity, localId: String(i), slotRarity: rarity, rarity, types: [], image: null, imageLow: null });
  return { id, name: id, cards };
}
const megaSet = mkSet('mega', { Common: 84, Uncommon: 69, Rare: 25, 'Double Rare': 39, 'Illustration Rare': 33, 'Ultra Rare': 14, 'Mega Attack Rare': 7, 'Special Illustration Rare': 22, 'Mega Hyper Rare': 2, 'Basic Energy': 8 });
const megaCfg = megaPackConfig('mega',
  { doubleRare: 20.91, illustrationRare: 10.89, ultraRare: 8.23, specialIllustrationRare: 0.99, megaHyperRare: 0.08 }, 'test');
const ascCfg = { ...megaCfg, setId: 'ascended-heroes',
  godPack: { chancePercent: 100, composition: [{ rarity: 'Mega Attack Rare', count: 3 }, { rarity: 'Special Illustration Rare', count: 7 }] } };

// Hit slot derivation per config shape
check('mega hit slots = Rev1/Rev2/Rare indices', eq(hitSlotIndices(megaCfg), [2, 3, 4]));
check('30th hit slots = A/B/Pikachu indices', eq(hitSlotIndices(DEFAULT_PACK_CONFIG), [2, 3, 4]));
check('30th hit slot names', eq(hitSlotIndices(DEFAULT_PACK_CONFIG).map((i) => DEFAULT_PACK_CONFIG.slots[i].name),
  ['Upgrade slot A', 'Upgrade slot B', 'Guaranteed Pikachu']));
check('classic hit slot = the one slot', eq(hitSlotIndices(CLASSIC_COLLECTION_CONFIG), [0]));
check('energy slot detected', isEnergySlot(megaCfg.slots[5]) && !isEnergySlot(megaCfg.slots[4]));
check('god marker agreement engine/hit-stack', GOD_SLOT_INDEX === -1);

// 11-card pack: stack shows cards 8,9,10 (flat 7,8,9), never Energy
{
  const pack = rollPackDetailed(megaSet, megaCfg, mulberry32(11));
  check('engine slotIndices parallel', pack.slotIndices.length === 11 && eq(pack.slotIndices, [0, 0, 0, 0, 1, 1, 1, 2, 3, 4, 5]));
  const flat = flattenPacks([pack]);
  const entries = buildDisplayStack(flat, megaCfg, true);
  check('11-card hit stack = 3 cards', entries.length === 3);
  check('11-card hit flat indices 7,8,9', eq(entries.map((e) => e.flatIndex), [7, 8, 9]));
  check('11-card hit slot names', eq(entries.map((e) => e.slotName), ['Reverse holo 1', 'Reverse holo 2', 'Rare slot']));
  check('energy never in hit stack', entries.every((e) => e.card.slotRarity !== 'Basic Energy'));
  check('hit stack off = all 11', buildDisplayStack(flat, megaCfg, false).length === 11);
  check('no cfg = all cards (safe fallback)', buildDisplayStack(flat, undefined, true).length === 11);
}

// 6-card 30th Celebration
{
  const set30 = mkSet('30th', { Common: 68, Rare: 18, 'Double Rare': 12, 'Illustration Rare': 18, 'Classic Collection': 30, 'Special Illustration Rare': 10, 'Futuristic Rare': 2, 'RGB Rare': 3, 'Pikachu Rare': 30, 'Basic Energy': 8 });
  const pack = rollPackDetailed(set30, DEFAULT_PACK_CONFIG, mulberry32(3));
  const entries = buildDisplayStack(flattenPacks([pack]), DEFAULT_PACK_CONFIG, true);
  check('30th hit stack = 3 cards', entries.length === 3);
  check('30th hit flat indices 2,3,4', eq(entries.map((e) => e.flatIndex), [2, 3, 4]));
  check('30th last hit card is Pikachu Rare', entries[2].card.slotRarity === 'Pikachu Rare');
}

// 3-card Classic Collection: all 3 shown
{
  const classicSet = mkSet('classic', { 'Classic Collection': 30 });
  const pack = rollPackDetailed(classicSet, CLASSIC_COLLECTION_CONFIG, mulberry32(5));
  const entries = buildDisplayStack(flattenPacks([pack]), CLASSIC_COLLECTION_CONFIG, true);
  check('classic hit stack = all 3', entries.length === 3 && eq(entries.map((e) => e.flatIndex), [0, 1, 2]));
}

// God pack: all composition cards, appended Energy excluded
{
  const pack = rollPackDetailed(megaSet, ascCfg, mulberry32(9));
  check('god pack dealt 11 (10 + Energy)', pack.godPack && pack.cards.length === 11);
  check('god slotIndices: 10 composition + energy slot', eq(pack.slotIndices, [-1, -1, -1, -1, -1, -1, -1, -1, -1, -1, 5]));
  const entries = buildDisplayStack(flattenPacks([pack]), ascCfg, true);
  check('god hit stack = 10 hits', entries.length === 10);
  check('god hit stack 3 MAR + 7 SIR, no Energy',
    entries.filter((e) => e.card.slotRarity === 'Mega Attack Rare').length === 3
    && entries.filter((e) => e.card.slotRarity === 'Special Illustration Rare').length === 7
    && entries.every((e) => e.card.slotRarity !== 'Basic Energy'));
  check('god slot name', entries.every((e) => e.slotName === 'God pack'));
}

// God composition containing Basic Energy (Chase's saved config shape):
// composition Energy is a god card (shown), appended Energy excluded.
{
  const cfg = { ...ascCfg, godPack: { chancePercent: 100, composition: [
    { rarity: 'Mega Attack Rare', count: 3 }, { rarity: 'Special Illustration Rare', count: 7 },
    { rarity: 'Basic Energy', count: 1 }] } };
  const pack = rollPackDetailed(megaSet, cfg, mulberry32(9));
  const entries = buildDisplayStack(flattenPacks([pack]), cfg, true);
  check('god+energy composition: dealt 12, stack 11', pack.cards.length === 12 && entries.length === 11);
  check('god+energy: exactly one Energy shown (composition one)',
    entries.filter((e) => e.card.slotRarity === 'Basic Energy').length === 1);
}

// Multi-pack: per-pack last-3 concatenated, pack indicator correct,
// god pack in the middle shows all its hits.
{
  const normal = () => rollPackDetailed(megaSet, megaCfg, mulberry32(21));
  const god = rollPackDetailed(megaSet, ascCfg, mulberry32(22));
  const flat = flattenPacks([normal(), god, normal()]);
  const entries = buildDisplayStack(flat, ascCfg, true);
  check('multi hit stack = 3 + 10 + 3', entries.length === 16);
  check('multi pack indices', eq(entries.map((e) => e.packIndex),
    [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2]));
  check('multi flat indices ordered', entries.every((e, i) => i === 0 || e.flatIndex > entries[i - 1].flatIndex));
  check('multi: no Energy anywhere', entries.every((e) => e.card.slotRarity !== 'Basic Energy'));
  // 36-pack box: 108 hit cards instead of 396
  const box = flattenPacks(Array.from({ length: 36 }, (_, i) =>
    rollPackDetailed(megaSet, megaCfg, mulberry32(100 + i))));
  check('36-pack hit stack = 108', buildDisplayStack(box, megaCfg, true).length === 108);
}

// Metadata missing (older server): derive positions from config.
{
  const pack = rollPackDetailed(megaSet, megaCfg, mulberry32(11));
  const flat = flattenPacks([{ cards: pack.cards, godPack: false, slotIndices: pack.cards.map(() => null) }]);
  const entries = buildDisplayStack(flat, megaCfg, true);
  check('derived fallback 11-card indices 7,8,9', eq(entries.map((e) => e.flatIndex), [7, 8, 9]));
  const god = rollPackDetailed(megaSet, ascCfg, mulberry32(9));
  const godFlat = flattenPacks([{ cards: god.cards, godPack: true, slotIndices: god.cards.map(() => null) }]);
  check('derived fallback god = 10 hits', buildDisplayStack(godFlat, ascCfg, true).length === 10);
  // No slotIndices field at all (synthetic/legacy pack objects)
  const legacy = flattenPacks([{ cards: pack.cards, godPack: false }]);
  check('legacy pack without slotIndices still derives',
    eq(buildDisplayStack(legacy, megaCfg, true).map((e) => e.flatIndex), [7, 8, 9]));
}

// Skipped card (empty pool) must not misalign hit slots: metadata wins
// over position. Pack dealt only 8 cards; hit slots sit at flat 4,5,6.
{
  const cards = ['Common', 'Common', 'Uncommon', 'Uncommon', 'Rare', 'Illustration Rare', 'Double Rare', 'Basic Energy']
    .map((r, i) => ({ id: `s-${i}`, name: r, slotRarity: r }));
  const flat = flattenPacks([{ cards, godPack: false, slotIndices: [0, 0, 1, 1, 2, 3, 4, 5] }]);
  const entries = buildDisplayStack(flat, megaCfg, true);
  check('skipped-card pack: hit slots by metadata', eq(entries.map((e) => e.flatIndex), [4, 5, 6]));
  check('skipped-card pack: slot names', eq(entries.map((e) => e.slotName),
    ['Reverse holo 1', 'Reverse holo 2', 'Rare slot']));
}

// Hit slot with count > 1 expands to all its cards.
{
  const cfg = { setId: 'x', cardsPerPack: 6, allowDuplicatesInPack: false, oddsStatus: 'unverified', oddsSource: 'test',
    slots: [
      { name: 'Commons', count: 2, outcomes: [{ rarity: 'Common', weight: 100 }] },
      { name: 'Hits', count: 3, outcomes: [{ rarity: 'Double Rare', weight: 100 }] },
      { name: 'Energy', count: 1, outcomes: [{ rarity: 'Basic Energy', weight: 100 }] },
    ] };
  const pack = rollPackDetailed(megaSet, cfg, mulberry32(4));
  const entries = buildDisplayStack(flattenPacks([pack]), cfg, true);
  // Bulk Commons slot excluded; count>1 hit slot expands to all 3 cards.
  check('count>1 hit slot expands, bulk excluded', entries.length === 3
    && eq(entries.map((e) => e.flatIndex), [2, 3, 4]));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
