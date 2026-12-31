import type { CardT, PackConfig, SetT } from './types';

/** Seedable RNG (mulberry32) for statistical tests; default uses crypto. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cryptoRng(): number {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0] / 4294967296;
}

export function poolByRarity(set: SetT): Map<string, CardT[]> {
  const map = new Map<string, CardT[]>();
  for (const c of set.cards) {
    const arr = map.get(c.slotRarity) ?? [];
    arr.push(c);
    map.set(c.slotRarity, arr);
  }
  return map;
}

/**
 * Roll one pack. Duplicate rule: no duplicate card IDs within a pack
 * (config.allowDuplicatesInPack=false) — matching how collated physical
 * packs avoid exact duplicates in the common slots. Draws that collide are
 * re-rolled within the same rarity pool.
 */
export function rollPack(set: SetT, cfg: PackConfig, rng: () => number = cryptoRng): CardT[] {
  const pools = poolByRarity(set);
  const drawn: CardT[] = [];
  const used = new Set<string>();

  for (const slot of cfg.slots) {
    for (let i = 0; i < slot.count; i++) {
      const roll = rng() * 100;
      let acc = 0;
      let rarity = slot.outcomes[slot.outcomes.length - 1].rarity;
      for (const o of slot.outcomes) {
        acc += o.weight;
        if (roll < acc) { rarity = o.rarity; break; }
      }
      const pool = pools.get(rarity);
      if (!pool || pool.length === 0) throw new Error(`No cards in pool for rarity "${rarity}" (slot ${slot.name})`);
      let card = pool[Math.floor(rng() * pool.length)];
      if (!cfg.allowDuplicatesInPack) {
        let guard = 0;
        while (used.has(card.id) && guard++ < 50) card = pool[Math.floor(rng() * pool.length)];
      }
      used.add(card.id);
      drawn.push(card);
    }
  }
  return drawn;
}
