// Config/set loading regression tests:
// 1. DB row -> CardT/SetT mapping (snake_case, slot_rarity, nullables).
// 2. rollPackDetailed at godPack chancePercent=50 on a synthetic
//    Ascended-Heroes-like set yields ~50% god packs (Chase's bug report:
//    20 packs at 50%, zero god packs — caused by server rolling the seed
//    set; engine itself must honor 50%).
// 3. God-pack pool mismatch warns instead of failing silently.
// Run: node scripts/test-config-loading.mjs
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(join(tmpdir(), 'config-loading-test-'));
async function loadTs(rel) {
  const src = readFileSync(join(root, rel), 'utf8');
  const { outputText } = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  const file = join(tmp, rel.replace(/[/.]/g, '_') + '.mjs');
  writeFileSync(file, outputText);
  return import(pathToFileURL(file).href);
}
const { cardRowToCard, setRowToSet } = await loadTs('lib/db-map.ts');
const { rollPackDetailed, mulberry32 } = await loadTs('lib/engine.ts');

let failures = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

// --- 1. DB mapping ---
const card = cardRowToCard({
  id: 'asc-284', set_id: 'ascended-heroes', local_id: '284', name: 'Mega Gengar ex',
  rarity: 'Special Illustration Rare', slot_rarity: 'Special Illustration Rare',
  category: 'Pokemon', types: ['Darkness'], illustrator: 'Someone',
  image: 'https://img.example/284.jpg', image_low: null,
});
check('card mapping fields', card.id === 'asc-284' && card.localId === '284'
  && card.slotRarity === 'Special Illustration Rare' && card.imageLow === null
  && card.types[0] === 'Darkness' && card.hp === null && card.stage === null);
const energy = cardRowToCard({
  id: 'asc-energy-fire', set_id: 'ascended-heroes', local_id: '', name: 'Fire Energy',
  rarity: null, slot_rarity: 'Basic Energy', category: 'Energy', types: [],
  illustrator: null, image: null, image_low: null,
});
check('energy mapping (null rarity, slotRarity kept)',
  energy.rarity === null && energy.slotRarity === 'Basic Energy' && energy.image === null);
const set = setRowToSet({
  id: 'ascended-heroes', name: 'Ascended Heroes', release_date: '2026-01-30',
  gallery_url: 'https://tcg.pokemon.com/en-us/galleries/ascended-heroes/',
  pack_art: 'https://raw.example/me2.5.jpg', published: true,
}, [card, energy]);
check('set mapping fields', set.id === 'ascended-heroes' && set.releaseDate === '2026-01-30'
  && set.packArt.endsWith('me2.5.jpg') && set.published === true && set.cards.length === 2
  && set.logo === null && set.symbol === null);

// --- 2. 50% god chance actually deals ~50% god packs ---
const POOLS = {
  Common: 84, Uncommon: 69, Rare: 25, 'Double Rare': 39, 'Illustration Rare': 33,
  'Ultra Rare': 14, 'Mega Attack Rare': 7, 'Special Illustration Rare': 22,
  'Mega Hyper Rare': 2, 'Basic Energy': 8,
};
const cards = [];
for (const [rarity, n] of Object.entries(POOLS)) {
  for (let i = 0; i < n; i++) {
    cards.push({
      id: `asc-${rarity}-${i}`, localId: String(i), name: `${rarity} ${i}`,
      rarity, slotRarity: rarity, category: 'Pokemon', types: [],
      illustrator: null, hp: null, stage: null, image: null, imageLow: null,
    });
  }
}
const ascSet = { ...set, cards };
const cfg = {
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
  godPack: {
    chancePercent: 50,
    composition: [
      { rarity: 'Mega Attack Rare', count: 3 },
      { rarity: 'Special Illustration Rare', count: 7 },
    ],
  },
};
const rng = mulberry32(20261231);
const N = 20000;
let god = 0; let godShapeOk = true; let dupes = 0;
for (let i = 0; i < N; i++) {
  const rolled = rollPackDetailed(ascSet, cfg, rng);
  if (new Set(rolled.cards.map((c) => c.id)).size !== rolled.cards.length) dupes++;
  if (rolled.godPack) {
    god++;
    const rar = rolled.cards.map((c) => c.slotRarity);
    const mar = rar.filter((r) => r === 'Mega Attack Rare').length;
    const sir = rar.filter((r) => r === 'Special Illustration Rare').length;
    const en = rar.filter((r) => r === 'Basic Energy').length;
    if (!(mar === 3 && sir === 7 && en === 1 && rolled.cards.length === 11)) godShapeOk = false;
  }
}
const pct = (god / N) * 100;
check('50% god chance yields ~50% god packs', pct > 48 && pct < 52, `${god}/${N} = ${pct.toFixed(2)}%`);
check('every god pack is 3 MAR + 7 SIR + Energy', godShapeOk);
check('zero duplicate cards in any pack', dupes === 0);

// 20-pack sanity (the original report): P(0 god in 20 at 50%) is ~1e-6.
let zeroRuns = 0;
for (let t = 0; t < 200; t++) {
  const r2 = mulberry32(1000 + t);
  let g = 0;
  for (let i = 0; i < 20; i++) if (rollPackDetailed(ascSet, cfg, r2).godPack) g++;
  if (g === 0) zeroRuns++;
}
check('no 20-pack run is god-pack-free at 50%', zeroRuns === 0, `${zeroRuns}/200 empty runs`);

// --- 3. Pool mismatch warns ---
const warns = [];
const origWarn = console.warn;
console.warn = (...a) => warns.push(a.join(' '));
const badCfg = { ...cfg, godPack: { chancePercent: 100, composition: [{ rarity: 'Mega attack rare', count: 3 }] } };
const rolledBad = rollPackDetailed(ascSet, badCfg, mulberry32(7));
console.warn = origWarn;
check('pool mismatch falls back to normal pack', rolledBad.godPack === false && rolledBad.cards.length === 11);
check('pool mismatch logs a warning naming rarity + pool size',
  warns.some((w) => w.includes('Mega attack rare') && w.includes('has 0')),
  warns[0] ?? 'no warning captured');

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) FAILED.`);
process.exit(failures === 0 ? 0 : 1);
