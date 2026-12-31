import type { PackConfig } from './types';

/**
 * 30th Celebration pack configuration.
 *
 * Verified pack structure (official product info): 5 foil cards + 1 foil
 * Basic Energy. Slots: 2 Commons; 1 Common slot that can upgrade to
 * Illustration Rare / Classic Collection; 1 Rare slot that can upgrade to
 * Double Rare / Special Illustration Rare / Futuristic Rare / RGB Mew;
 * 1 guaranteed Pikachu Rare (30 variants); 1 foil Basic Energy (8 types).
 *
 * The Pokémon Company publishes NO official odds. Weights below are derived
 * from the TCGplayer Authentication Center study of 3,000+ opened packs
 * (2026-09-24), which measured per-pack rates:
 *   Double Rare 21.02% · Illustration Rare 19.72% · Classic Collection 10.15%
 *   Special Illustration Rare 4.88% · Futuristic Rare 0.83%
 *   RGB Mew: 0 found in sample -> disclosed estimate 0.025% (~1/4,000 any color).
 *
 * Derivation: each upgrade slot rolls once per pack, so the per-pack rate for
 * a rarity equals that rarity's weight within its slot. The base outcome
 * takes the remainder: upgrade slot A base Common = 100 - 19.72 - 10.15 =
 * 70.13%; upgrade slot B base Rare = 100 - 21.02 - 4.88 - 0.83 - 0.025 =
 * 73.245%. Within a rarity every card is equally likely (assumption, as in
 * the source study). These are measured estimates, not official odds.
 */
export const MEASURED_RATES: Record<string, number> = {
  'Double Rare': 21.02,
  'Illustration Rare': 19.72,
  'Classic Collection': 10.15,
  'Special Illustration Rare': 4.88,
  'Futuristic Rare': 0.83,
  'RGB Rare': 0.025, // estimate only — unmeasured, 0 in 3,000+ pack sample
};

export const DEFAULT_PACK_CONFIG: PackConfig = {
  setId: '30th-celebration',
  cardsPerPack: 6,
  allowDuplicatesInPack: false,
  oddsStatus: 'measured-estimate',
  oddsSource:
    'TCGplayer Authentication Center, 3,000+ packs opened, 2026-09-24. Measured estimates — The Pokémon Company publishes no official odds. RGB Mew rate is an estimate (none found in sample).',
  slots: [
    { name: 'Common 1', count: 1, outcomes: [{ rarity: 'Common', weight: 100 }] },
    { name: 'Common 2', count: 1, outcomes: [{ rarity: 'Common', weight: 100 }] },
    {
      name: 'Upgrade slot A',
      count: 1,
      outcomes: [
        { rarity: 'Common', weight: 70.13 },
        { rarity: 'Illustration Rare', weight: 19.72 },
        { rarity: 'Classic Collection', weight: 10.15 },
      ],
    },
    {
      name: 'Upgrade slot B',
      count: 1,
      outcomes: [
        { rarity: 'Rare', weight: 73.245 },
        { rarity: 'Double Rare', weight: 21.02 },
        { rarity: 'Special Illustration Rare', weight: 4.88 },
        { rarity: 'Futuristic Rare', weight: 0.83 },
        { rarity: 'RGB Rare', weight: 0.025 },
      ],
    },
    { name: 'Guaranteed Pikachu', count: 1, outcomes: [{ rarity: 'Pikachu Rare', weight: 100 }] },
    { name: 'Foil Basic Energy', count: 1, outcomes: [{ rarity: 'Basic Energy', weight: 100 }] },
  ],
};

export function validatePackConfig(cfg: PackConfig): string[] {
  const errors: string[] = [];
  const total = cfg.slots.reduce((s, sl) => s + sl.count, 0);
  if (total !== cfg.cardsPerPack) errors.push(`Slots total ${total} cards but cardsPerPack is ${cfg.cardsPerPack}.`);
  for (const slot of cfg.slots) {
    const sum = slot.outcomes.reduce((s, o) => s + o.weight, 0);
    if (Math.abs(sum - 100) > 0.001) errors.push(`Slot "${slot.name}" weights sum to ${sum.toFixed(3)}%, must be 100%.`);
    if (slot.count < 1) errors.push(`Slot "${slot.name}" count must be at least 1.`);
    for (const o of slot.outcomes) if (o.weight < 0) errors.push(`Slot "${slot.name}" has a negative weight.`);
  }
  const god = cfg.godPack;
  if (god) {
    if (!Number.isFinite(god.chancePercent) || god.chancePercent < 0 || god.chancePercent > 100) {
      errors.push('God pack chance must be between 0% and 100%.');
    } else if (god.chancePercent > 0) {
      if (!Array.isArray(god.composition) || god.composition.length === 0) {
        errors.push('God pack chance is above 0% but the composition is empty — add at least one rarity, or set the chance to 0 to disable god packs.');
      } else {
        for (const part of god.composition) {
          if (!part.rarity?.trim()) errors.push('God pack composition has a row with no rarity name.');
          if (!Number.isInteger(part.count) || part.count < 1) {
            errors.push(`God pack count for "${part.rarity || '?'}" must be a whole number of at least 1.`);
          }
        }
      }
    }
  }
  return errors;
}
