import type { CardT, PackConfig, SlotConfig } from './types';
import type { FlattenedPacks } from './multi-pack';

// Must match GOD_SLOT_INDEX in lib/engine.ts (kept as a literal here so
// this helper stays dependency-free for the node test harness, which
// transpiles lib files standalone; test-hit-stack asserts they agree).
const GOD_SLOT_INDEX = -1;

/**
 * "Hit stack": an opening view that only shows the places where hits
 * would be — the last three non-Energy slots of each pack (e.g. an
 * 11-card Mega Evolution pack shows Reverse holo 1, Reverse holo 2 and
 * the Rare slot; 30th Celebration shows Upgrade slot A, Upgrade slot B
 * and the Guaranteed Pikachu; a Classic Collection pack shows all 3).
 * Energy is never shown. God packs show every composition card (they
 * are all hits), excluding the appended Energy. Recording, collection
 * and the results grid always use the full pack — this only filters
 * which cards the swipe/tap stack walks through.
 */

export interface StackEntry {
  card: CardT;
  /** Index into the flattened full-pack card list. */
  flatIndex: number;
  /** 0-based pack this card belongs to (multi-pack indicator). */
  packIndex: number;
  /** Slot that dealt the card ("Reverse holo 2", "God pack", …), if known. */
  slotName: string | null;
}

/** A slot that can only deal Energy (Basic, or Basic/Cosmos in 151). */
export function isEnergySlot(slot: SlotConfig): boolean {
  return slot.outcomes.length > 0
    && slot.outcomes.every((o) => o.rarity === 'Basic Energy' || o.rarity === 'Cosmos Energy');
}

/** Indices of the last `count` non-Energy slots, in pack order. */
export function hitSlotIndices(cfg: PackConfig, count = 3): number[] {
  return cfg.slots
    .map((slot, i) => ({ slot, i }))
    .filter(({ slot }) => !isEnergySlot(slot))
    // Bulk Common/Uncommon-only slots are never hit places (Sword &
    // Shield packs have a single reverse + rare slot after 5C/3U, so
    // their hit stack is those two slots, not the uncommons).
    .filter(({ slot }) => !slot.outcomes.every(
      (o) => o.rarity === 'Common' || o.rarity === 'Uncommon')
      // Guaranteed plain-Rare slots (Celebrations) are bulk too; a
      // guaranteed special (30th Pikachu Rare) is not.
      && !(slot.outcomes.length === 1 && slot.outcomes[0].rarity === 'Rare'))
    .slice(-count)
    .map(({ i }) => i);
}

/**
 * Slot index per card for one pack when roll metadata is missing
 * (older server response): cards are dealt in slot order, so expand
 * the config. God packs deal composition order plus an appended
 * Energy. Only a fallback — real rolls carry exact metadata, which
 * stays correct even when a card was skipped for an empty pool.
 */
function derivedSlotIndices(
  packCards: CardT[], godPack: boolean, cfg: PackConfig,
): (number | null)[] {
  if (godPack) {
    const composition = cfg.godPack?.composition ?? [];
    if (composition.length === 0) {
      // No composition to derive from: everything but Energy is a hit.
      return packCards.map((c) => (c.slotRarity === 'Basic Energy' || c.slotRarity === 'Cosmos Energy' ? null : GOD_SLOT_INDEX));
    }
    const total = composition.reduce((s, p) => s + p.count, 0);
    const energySlot = cfg.slots.findIndex(isEnergySlot);
    return packCards.map((_, i) => (i < total ? GOD_SLOT_INDEX : energySlot >= 0 ? energySlot : null));
  }
  const expanded: number[] = [];
  cfg.slots.forEach((slot, i) => {
    for (let n = 0; n < slot.count; n++) expanded.push(i);
  });
  return packCards.map((_, i) => expanded[i] ?? null);
}

/**
 * The cards the swipe/tap stack walks through, in order. With
 * hitStack off (or no config to derive slots from) that is every card;
 * with it on, only the hit-slot cards of each pack, concatenated pack
 * after pack so the pack indicator stays correct.
 */
export function buildDisplayStack(
  flat: FlattenedPacks,
  cfg: PackConfig | undefined,
  hitStack: boolean,
): StackEntry[] {
  const entries: StackEntry[] = [];
  const hitSlots = cfg && hitStack ? new Set(hitSlotIndices(cfg)) : null;
  let start = 0;
  flat.packSizes.forEach((size, packIndex) => {
    const packCards = flat.cards.slice(start, start + size);
    const godPack = flat.godPacks[packIndex] ?? false;
    const derived = cfg ? derivedSlotIndices(packCards, godPack, cfg) : packCards.map(() => null);
    packCards.forEach((card, i) => {
      const flatIndex = start + i;
      const slotIndex = flat.slotIndices[flatIndex] ?? derived[i];
      const slotName = slotIndex === GOD_SLOT_INDEX
        ? 'God pack'
        : slotIndex != null && cfg ? cfg.slots[slotIndex]?.name ?? null : null;
      const show = !hitSlots
        || (godPack ? slotIndex === GOD_SLOT_INDEX : slotIndex != null && hitSlots.has(slotIndex));
      if (show) entries.push({ card, flatIndex, packIndex, slotName });
    });
    start += size;
  });
  return entries;
}
