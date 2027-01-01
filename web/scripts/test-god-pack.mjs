// God pack engine test: transpiles lib/engine.ts + lib/pack-config.ts with
// the project's TypeScript and simulates packs against a synthetic
// Ascended Heroes-shaped set.
// Run: node scripts/test-god-pack.mjs
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'god-pack-test-'));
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
const { rollPackDetailed, rollPack, mulberry32 } = await loadTs('lib/engine.ts');
const { validatePackConfig } = await loadTs('lib/pack-config.ts');
const { ensureBasicEnergy, basicEnergyCards } = await loadTs('lib/basic-energy.ts');

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

const POOLS = {
  Common: 84, Uncommon: 69, Rare: 25, 'Double Rare': 39, 'Illustration Rare': 33,
  'Ultra Rare': 14, 'Mega Attack Rare': 7, 'Special Illustration Rare': 22,
  'Mega Hyper Rare': 2, 'Basic Energy': 8,
};
function makeSet(pools = POOLS) {
  const cards = [];
  for (const [rarity, n] of Object.entries(pools)) {
    for (let i = 0; i < n; i++) {
      cards.push({
        id: `${rarity}-${i}`, localId: String(i + 1), name: `${rarity} ${i + 1}`,
        rarity, slotRarity: rarity, category: null, types: [], illustrator: null,
        hp: null, stage: null, image: null, imageLow: null,
      });
    }
  }
  return { id: 'ascended-heroes', name: 'Ascended Heroes', cards };
}
const BASE_CFG = {
  setId: 'ascended-heroes', cardsPerPack: 11, allowDuplicatesInPack: false,
  oddsStatus: 'measured-estimate', oddsSource: 'test',
  slots: [
    { name: 'Commons', count: 4, outcomes: [{ rarity: 'Common', weight: 100 }] },
    { name: 'Uncommons', count: 3, outcomes: [{ rarity: 'Uncommon', weight: 100 }] },
    { name: 'Reverse holo', count: 1, outcomes: [
      { rarity: 'Common', weight: 55 }, { rarity: 'Uncommon', weight: 35 }, { rarity: 'Rare', weight: 10 }] },
    { name: 'Reverse holo 2', count: 1, outcomes: [
      { rarity: 'Common', weight: 47.92 }, { rarity: 'Uncommon', weight: 30.49 },
      { rarity: 'Rare', weight: 8.71 }, { rarity: 'Illustration Rare', weight: 11.25 },
      { rarity: 'Special Illustration Rare', weight: 1.44 }, { rarity: 'Mega Hyper Rare', weight: 0.19 }] },
    { name: 'Rare slot', count: 1, outcomes: [
      { rarity: 'Rare', weight: 71.35 }, { rarity: 'Double Rare', weight: 20.37 },
      { rarity: 'Ultra Rare', weight: 4.81 }, { rarity: 'Mega Attack Rare', weight: 3.47 }] },
    { name: 'Energy', count: 1, outcomes: [{ rarity: 'Basic Energy', weight: 100 }] },
  ],
};
const GOD = {
  chancePercent: 100 / 1200, // 1 in 1,200
  composition: [
    { rarity: 'Mega Attack Rare', count: 3 },
    { rarity: 'Special Illustration Rare', count: 7 },
  ],
};
const set = makeSet();

// 1) 240,000 packs at 1/1200: rate + exact god composition.
{
  const cfg = { ...BASE_CFG, godPack: GOD };
  const rng = mulberry32(20261231);
  const N = 240_000;
  let godPacks = 0, badComposition = 0, dupes = 0, badNormalSize = 0;
  for (let i = 0; i < N; i++) {
    const { cards, godPack } = rollPackDetailed(set, cfg, rng);
    if (new Set(cards.map((c) => c.id)).size !== cards.length) dupes++;
    if (godPack) {
      godPacks++;
      const rarities = cards.map((c) => c.slotRarity);
      const ok = cards.length === 11
        && rarities.slice(0, 3).every((r) => r === 'Mega Attack Rare')
        && rarities.slice(3, 10).every((r) => r === 'Special Illustration Rare')
        && rarities[10] === 'Basic Energy';
      if (!ok) badComposition++;
    } else if (cards.length !== 11) badNormalSize++;
  }
  const expected = N / 1200;
  check('god pack rate ≈ 1/1200 over 240k packs',
    Math.abs(godPacks - expected) <= expected * 0.3,
    `${godPacks} god packs (expected ~${expected}, 1 in ${Math.round(N / godPacks)})`);
  check('every god pack is exactly 3 MAR + 7 SIR + 1 Energy, in order', badComposition === 0, `${badComposition} bad`);
  check('zero duplicate cards in any pack', dupes === 0, `${dupes} packs with dupes`);
  check('normal packs still 11 cards', badNormalSize === 0, `${badNormalSize} wrong size`);
}

// 2) Chance 0 and missing godPack: never a god pack.
for (const [name, cfg] of [
  ['chancePercent 0', { ...BASE_CFG, godPack: { ...GOD, chancePercent: 0 } }],
  ['no godPack field (legacy config)', BASE_CFG],
]) {
  const rng = mulberry32(7);
  let godPacks = 0;
  for (let i = 0; i < 20_000; i++) if (rollPackDetailed(set, cfg, rng).godPack) godPacks++;
  check(`${name}: never god`, godPacks === 0, `${godPacks} in 20,000`);
}

// 3) Normal odds unchanged with god packs disabled (rare-slot Double Rare).
{
  const rng = mulberry32(99);
  const N = 100_000;
  let doubleRare = 0, sir = 0;
  for (let i = 0; i < N; i++) {
    const { cards } = rollPackDetailed(set, BASE_CFG, rng);
    if (cards.some((c) => c.slotRarity === 'Double Rare')) doubleRare++;
    if (cards.some((c) => c.slotRarity === 'Special Illustration Rare')) sir++;
  }
  check('normal Double Rare rate ≈ 20.37%', Math.abs(doubleRare / N * 100 - 20.37) < 1,
    `${(doubleRare / N * 100).toFixed(2)}%`);
  check('normal SIR rate ≈ 1.44%', Math.abs(sir / N * 100 - 1.44) < 0.3,
    `${(sir / N * 100).toFixed(2)}%`);
}

// 4) Pool too small at 100% chance: falls back to normal pack, no crash.
{
  const small = makeSet({ ...POOLS, 'Special Illustration Rare': 3 });
  const cfg = { ...BASE_CFG, godPack: { ...GOD, chancePercent: 100 } };
  const rng = mulberry32(3);
  let godPacks = 0, sizes = new Set();
  for (let i = 0; i < 1_000; i++) {
    const r = rollPackDetailed(small, cfg, rng);
    if (r.godPack) godPacks++;
    sizes.add(r.cards.length);
  }
  check('undersized SIR pool falls back to normal pack', godPacks === 0 && sizes.has(11),
    `${godPacks} god, sizes ${[...sizes]}`);
}

// 5) Validation.
{
  const ok = validatePackConfig({ ...BASE_CFG, godPack: GOD });
  check('valid god config passes validation', ok.length === 0, ok.join(' '));
  const bad = [
    [{ ...GOD, chancePercent: 101 }, 'chance > 100'],
    [{ ...GOD, chancePercent: -1 }, 'chance < 0'],
    [{ chancePercent: 1, composition: [] }, 'chance > 0, empty composition'],
    [{ chancePercent: 1, composition: [{ rarity: 'Rare', count: 0 }] }, 'count 0'],
    [{ chancePercent: 1, composition: [{ rarity: 'Rare', count: 1.5 }] }, 'count 1.5'],
    [{ chancePercent: 1, composition: [{ rarity: '', count: 1 }] }, 'blank rarity'],
  ];
  for (const [godPack, name] of bad) {
    const errors = validatePackConfig({ ...BASE_CFG, godPack });
    check(`validation rejects ${name}`, errors.length > 0, errors.join(' '));
  }
  check('legacy config without godPack validates',
    validatePackConfig(BASE_CFG).length === 0);
}

// 6) Energy slot but no Basic Energy cards: skip gracefully, never throw.
{
  const noEnergy = makeSet({ ...POOLS, 'Basic Energy': 0 });
  const rng = mulberry32(11);
  let threw = false, sizes = new Set();
  try {
    for (let i = 0; i < 1_000; i++) sizes.add(rollPack(noEnergy, BASE_CFG, rng).length);
  } catch { threw = true; }
  check('energy slot with no energy cards does not throw', !threw && sizes.has(10),
    `threw=${threw}, sizes ${[...sizes]}`);
  // God pack at 100% on the same set: 10 hits, no energy appended, no crash.
  const godCfg = { ...BASE_CFG, godPack: { ...GOD, chancePercent: 100 } };
  const r = rollPackDetailed(noEnergy, godCfg, mulberry32(5));
  check('god pack without energy pool deals 10 hits only',
    r.godPack && r.cards.length === 10, `${r.cards.length} cards, god=${r.godPack}`);
}

// 7) ensureBasicEnergy: appends 8 once, idempotent, respects existing.
{
  const noEnergy = makeSet({ ...POOLS, 'Basic Energy': 0 });
  const first = ensureBasicEnergy(noEnergy.cards, 'ascended-heroes');
  const energy = first.cards.filter((c) => c.slotRarity === 'Basic Energy');
  check('ensureBasicEnergy appends the 8 standard energies',
    first.added && energy.length === 8
      && energy.every((c) => c.image?.includes('tcgplayer-cdn.tcgplayer.com') && c.category === 'Energy')
      && energy.map((c) => c.name).join(',') ===
        'Grass Energy,Fire Energy,Water Energy,Lightning Energy,Psychic Energy,Fighting Energy,Darkness Energy,Metal Energy',
    energy.map((c) => c.id).join(','));
  const second = ensureBasicEnergy(first.cards, 'ascended-heroes');
  check('ensureBasicEnergy is idempotent', !second.added && second.cards.length === first.cards.length);
  check('basicEnergyCards ids are set-scoped',
    basicEnergyCards('ascended-heroes')[0].id === 'ascended-heroes-energy-grass');
}

console.log(failures === 0 ? '\nAll god pack tests passed.' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
