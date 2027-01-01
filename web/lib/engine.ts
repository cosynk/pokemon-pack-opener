import type { CardT, PackConfig, SetT } from './types';

/** slotIndices marker for god-pack composition cards (not a normal slot). */
export const GOD_SLOT_INDEX = -1;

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

export interface RolledPack {
  cards: CardT[];
  godPack: boolean;
  /**
   * Parallel to cards: index into cfg.slots of the slot that dealt each
   * card, GOD_SLOT_INDEX for god-pack composition cards. The appended
   * god-pack Energy carries its Energy slot's index. null = unknown
   * (e.g. an older server response without slot metadata). Lets the UI
   * show only the hit slots ("Hit stack") without guessing positions —
   * positions alone misalign when a card is skipped for an empty pool.
   */
  slotIndices: (number | null)[];
}

/** Sample `count` distinct cards from a pool (partial Fisher–Yates). */
function sampleDistinct(pool: CardT[], count: number, rng: () => number): CardT[] {
  const copy = [...pool];
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(rng() * (copy.length - i));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

/**
 * Try to deal a god pack: composition cards (distinct, in composition
 * order), plus 1 Basic Energy appended when the normal config has a slot
 * whose outcomes are only 'Basic Energy'. Returns null when any rarity
 * pool is too small, so the caller falls back to a normal pack.
 */
function dealGodPack(
  set: SetT, cfg: PackConfig, rng: () => number,
): { cards: CardT[]; slotIndices: number[] } | null {
  const god = cfg.godPack;
  if (!god || god.composition.length === 0) return null;
  const pools = poolByRarity(set);
  const needed = new Map<string, number>();
  for (const part of god.composition) {
    if (!part.rarity || !Number.isInteger(part.count) || part.count < 1) {
      console.warn(`dealGodPack: invalid composition entry ${JSON.stringify(part)} — normal pack dealt.`);
      return null;
    }
    needed.set(part.rarity, (needed.get(part.rarity) ?? 0) + part.count);
  }
  // Append Energy only when the pool can cover it on top of the composition;
  // a missing Energy pool must not sink an otherwise-dealable god pack.
  const energySlotIndex = cfg.slots.findIndex(
    (s) => s.outcomes.length > 0 && s.outcomes.every((o) => o.rarity === 'Basic Energy'));
  const hasEnergySlot = energySlotIndex >= 0
    && (pools.get('Basic Energy')?.length ?? 0) > (needed.get('Basic Energy') ?? 0);
  if (hasEnergySlot) needed.set('Basic Energy', (needed.get('Basic Energy') ?? 0) + 1);
  for (const [rarity, count] of needed) {
    const poolSize = pools.get(rarity)?.length ?? 0;
    if (poolSize < count) {
      console.warn(
        `dealGodPack: god pack rolled but pool too small — need ${count} x "${rarity}", ` +
        `set "${set.id}" has ${poolSize}. Check the rarity spelling in Admin → Pack Configurations ` +
        `(available: ${[...pools.keys()].join(', ')}). Normal pack dealt.`);
      return null;
    }
  }
  // Sample each rarity once so repeated composition entries stay distinct.
  const sampled = new Map<string, CardT[]>();
  for (const [rarity, count] of needed) sampled.set(rarity, sampleDistinct(pools.get(rarity)!, count, rng));
  const cursor = new Map<string, number>();
  const take = (rarity: string, count: number): CardT[] => {
    const start = cursor.get(rarity) ?? 0;
    cursor.set(rarity, start + count);
    return sampled.get(rarity)!.slice(start, start + count);
  };
  const cards: CardT[] = [];
  const slotIndices: number[] = [];
  for (const part of god.composition) {
    cards.push(...take(part.rarity, part.count));
    for (let i = 0; i < part.count; i++) slotIndices.push(GOD_SLOT_INDEX);
  }
  if (hasEnergySlot) {
    cards.push(...take('Basic Energy', 1));
    slotIndices.push(energySlotIndex);
  }
  return { cards, slotIndices };
}

/**
 * Roll one pack. Duplicate rule: no duplicate card IDs within a pack
 * (config.allowDuplicatesInPack=false) — matching how collated physical
 * packs avoid exact duplicates in the common slots. Draws that collide are
 * re-rolled within the same rarity pool.
 *
 * God packs: when cfg.godPack.chancePercent > 0, one roll happens before
 * the normal slots; on a hit the composition replaces the whole pack
 * (plus the Basic Energy, if the config has an energy-only slot).
 */
export function rollPackDetailed(set: SetT, cfg: PackConfig, rng: () => number = cryptoRng): RolledPack {
  const god = cfg.godPack;
  if (god && god.chancePercent > 0 && rng() * 100 < god.chancePercent) {
    const dealt = dealGodPack(set, cfg, rng);
    if (dealt) return { cards: dealt.cards, godPack: true, slotIndices: dealt.slotIndices };
    // Pool too small — fall through to a normal pack.
  }
  const pools = poolByRarity(set);
  const drawn: CardT[] = [];
  const slotIndices: number[] = [];
  const used = new Set<string>();

  for (const [slotIndex, slot] of cfg.slots.entries()) {
    if (slot.outcomes.length === 0) {
      console.warn(`rollPack: slot "${slot.name}" has no outcomes — skipped.`);
      continue;
    }
    for (let i = 0; i < slot.count; i++) {
      const roll = rng() * 100;
      let acc = 0;
      let rarity = slot.outcomes[slot.outcomes.length - 1].rarity;
      for (const o of slot.outcomes) {
        acc += o.weight;
        if (roll < acc) { rarity = o.rarity; break; }
      }
      const pool = pools.get(rarity);
      if (!pool || pool.length === 0) {
        // Never break an opening over a config/data mismatch (e.g. an
        // Energy slot on a set with no Basic Energy cards yet).
        console.warn(`rollPack: no cards in pool for rarity "${rarity}" (slot ${slot.name}) — card skipped.`);
        continue;
      }
      let card = pool[Math.floor(rng() * pool.length)];
      if (!cfg.allowDuplicatesInPack) {
        let guard = 0;
        while (used.has(card.id) && guard++ < 50) card = pool[Math.floor(rng() * pool.length)];
      }
      used.add(card.id);
      drawn.push(card);
      slotIndices.push(slotIndex);
    }
  }
  return { cards: drawn, godPack: false, slotIndices };
}

export function rollPack(set: SetT, cfg: PackConfig, rng: () => number = cryptoRng): CardT[] {
  return rollPackDetailed(set, cfg, rng).cards;
}
