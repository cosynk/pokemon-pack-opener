import type { RolledPack } from './engine';
import type { CardT } from './types';

/** Multi-pack opening bounds: 1 (single) to 36 (a booster box). */
export const MAX_PACKS = 36;
export const PACK_PRESETS = [1, 6, 9, 36] as const;

export function clampPackCount(n: unknown): number {
  const v = Math.floor(Number(n));
  if (!Number.isFinite(v)) return 1;
  return Math.min(MAX_PACKS, Math.max(1, v));
}

export interface FlattenedPacks {
  /** All cards, pack after pack in opening order — one fat stack. */
  cards: CardT[];
  /** Card count per pack, same order as the packs. */
  packSizes: number[];
  /** God-pack flag per pack. */
  godPacks: boolean[];
  anyGodPack: boolean;
  /** Slot index per card, parallel to cards (null = unknown). */
  slotIndices: (number | null)[];
}

export function flattenPacks(packs: RolledPack[]): FlattenedPacks {
  return {
    cards: packs.flatMap((p) => p.cards),
    packSizes: packs.map((p) => p.cards.length),
    godPacks: packs.map((p) => p.godPack),
    anyGodPack: packs.some((p) => p.godPack),
    slotIndices: packs.flatMap((p) =>
      p.cards.map((_, i) => p.slotIndices?.[i] ?? null)),
  };
}

/** 0-based pack index that flat card `cardIndex` belongs to. */
export function packIndexForCard(packSizes: number[], cardIndex: number): number {
  let remaining = cardIndex;
  for (let i = 0; i < packSizes.length; i++) {
    if (remaining < packSizes[i]) return i;
    remaining -= packSizes[i];
  }
  return Math.max(0, packSizes.length - 1);
}

/** Hit summary for results: count per rarity, rarest first by tier. */
export function summarizeRarities(
  cards: CardT[],
  tierOf: (rarity: string) => number,
): { rarity: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const c of cards) counts.set(c.slotRarity, (counts.get(c.slotRarity) ?? 0) + 1);
  return [...counts.entries()]
    .map(([rarity, count]) => ({ rarity, count }))
    .sort((a, b) => tierOf(b.rarity) - tierOf(a.rarity) || b.count - a.count);
}
