// Statistical test: roll N packs with a seeded RNG and compare observed
// per-pack rarity rates against configured weights (lib/pack-config.ts).
// Run: node scripts/simulate.mjs [packs]
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(root, 'lib/data/sets.json'), 'utf8'));
const set = data.sets[0];

// Mirror of DEFAULT_PACK_CONFIG slots in lib/pack-config.ts (keep in sync).
const SLOTS = [
  [{ rarity: 'Common', weight: 100 }],
  [{ rarity: 'Common', weight: 100 }],
  [
    { rarity: 'Common', weight: 70.13 },
    { rarity: 'Illustration Rare', weight: 19.72 },
    { rarity: 'Classic Collection', weight: 10.15 },
  ],
  [
    { rarity: 'Rare', weight: 73.245 },
    { rarity: 'Double Rare', weight: 21.02 },
    { rarity: 'Special Illustration Rare', weight: 4.88 },
    { rarity: 'Futuristic Rare', weight: 0.83 },
    { rarity: 'RGB Rare', weight: 0.025 },
  ],
  [{ rarity: 'Pikachu Rare', weight: 100 }],
  [{ rarity: 'Basic Energy', weight: 100 }],
];

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pools = new Map();
for (const c of set.cards) {
  if (!pools.has(c.slotRarity)) pools.set(c.slotRarity, []);
  pools.get(c.slotRarity).push(c);
}

const N = parseInt(process.argv[2] ?? '100000', 10);
const rng = mulberry32(20261231);
const hits = {}; // packs containing >=1 of rarity
const counts = {}; // total cards of rarity
let dupPacks = 0;
let pikachuMissing = 0;

for (let p = 0; p < N; p++) {
  const used = new Set();
  const seen = new Set();
  for (const outcomes of SLOTS) {
    const roll = rng() * 100;
    let acc = 0, rarity = outcomes[outcomes.length - 1].rarity;
    for (const o of outcomes) { acc += o.weight; if (roll < acc) { rarity = o.rarity; break; } }
    const pool = pools.get(rarity);
    let card = pool[Math.floor(rng() * pool.length)];
    let guard = 0;
    while (used.has(card.id) && guard++ < 50) card = pool[Math.floor(rng() * pool.length)];
    if (used.has(card.id)) dupPacks++;
    used.add(card.id);
    seen.add(rarity);
    counts[rarity] = (counts[rarity] ?? 0) + 1;
  }
  for (const r of seen) hits[r] = (hits[r] ?? 0) + 1;
  if (!seen.has('Pikachu Rare')) pikachuMissing++;
}

const expected = {
  'Double Rare': 21.02, 'Illustration Rare': 19.72, 'Classic Collection': 10.15,
  'Special Illustration Rare': 4.88, 'Futuristic Rare': 0.83, 'RGB Rare': 0.025,
  'Pikachu Rare': 100, 'Basic Energy': 100,
};
console.log(`Simulated ${N.toLocaleString()} packs (seed 20261231)`);
console.log('Rarity                      Expected/pack   Observed/pack   Avg cards/pack');
for (const [r, exp] of Object.entries(expected)) {
  const obs = ((hits[r] ?? 0) / N) * 100;
  console.log(`${r.padEnd(28)}${exp.toFixed(3).padStart(8)}%      ${obs.toFixed(3).padStart(8)}%      ${((counts[r] ?? 0) / N).toFixed(4)}`);
}
console.log(`Packs missing guaranteed Pikachu: ${pikachuMissing}`);
console.log(`Packs with a duplicate card id: ${dupPacks}`);
