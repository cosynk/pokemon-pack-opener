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

/**
 * Mega Evolution era main-set pack configuration.
 *
 * Verified pack structure (English): 10 game cards + 1 Basic Energy —
 * 4 Common, 3 Uncommon, reverse holo 1 (Common/Uncommon/Rare),
 * reverse holo 2 (usually a reverse holo; replaced by Illustration
 * Rare / Special Illustration Rare), rare slot (Rare; replaced by
 * Double Rare / Ultra Rare), Basic Energy.
 *
 * The Pokémon Company publishes NO official odds. Hit weights are
 * TCGplayer Authentication Center measured per-pack rates (each hit
 * rarity rolls in exactly one slot, so per-pack rate = slot weight;
 * base outcome takes the remainder). Mega Hyper Rare is modeled in
 * reverse holo 2 — its slot is not confirmed by TCGplayer and that
 * placement is disclosed in each oddsSource. Reverse-holo base mix
 * (55/35/10 Common/Uncommon/Rare) is a modeling assumption, same
 * convention as Ascended Heroes. Within a rarity every card is
 * equally likely (assumption, as in the source studies).
 */
export interface MegaRates {
  doubleRare: number;
  illustrationRare: number;
  ultraRare: number;
  specialIllustrationRare: number;
  megaHyperRare: number;
}

const REV_MIX = { Common: 0.55, Uncommon: 0.35, Rare: 0.10 } as const;
const round3 = (n: number) => Math.round(n * 1000) / 1000;

export function megaPackConfig(
  setId: string,
  rates: MegaRates,
  oddsSource: string,
  oddsStatus: PackConfig['oddsStatus'] = 'measured-estimate',
): PackConfig {
  const rev2Base = 100 - rates.illustrationRare - rates.specialIllustrationRare - rates.megaHyperRare;
  const rev2Common = round3(rev2Base * REV_MIX.Common);
  const rev2Uncommon = round3(rev2Base * REV_MIX.Uncommon);
  // Remainder to Rare so the slot sums to exactly 100 after rounding.
  const rev2Rare = round3(100 - rates.illustrationRare - rates.specialIllustrationRare
    - rates.megaHyperRare - rev2Common - rev2Uncommon);
  const rareBase = round3(100 - rates.doubleRare - rates.ultraRare);
  return {
    setId,
    cardsPerPack: 11,
    allowDuplicatesInPack: false,
    oddsStatus,
    oddsSource,
    slots: [
      { name: 'Commons', count: 4, outcomes: [{ rarity: 'Common', weight: 100 }] },
      { name: 'Uncommons', count: 3, outcomes: [{ rarity: 'Uncommon', weight: 100 }] },
      {
        name: 'Reverse holo 1', count: 1,
        outcomes: [
          { rarity: 'Common', weight: 55 },
          { rarity: 'Uncommon', weight: 35 },
          { rarity: 'Rare', weight: 10 },
        ],
      },
      {
        name: 'Reverse holo 2', count: 1,
        outcomes: [
          { rarity: 'Common', weight: rev2Common },
          { rarity: 'Uncommon', weight: rev2Uncommon },
          { rarity: 'Rare', weight: rev2Rare },
          { rarity: 'Illustration Rare', weight: rates.illustrationRare },
          { rarity: 'Special Illustration Rare', weight: rates.specialIllustrationRare },
          { rarity: 'Mega Hyper Rare', weight: rates.megaHyperRare },
        ],
      },
      {
        name: 'Rare slot', count: 1,
        outcomes: [
          { rarity: 'Rare', weight: rareBase },
          { rarity: 'Double Rare', weight: rates.doubleRare },
          { rarity: 'Ultra Rare', weight: rates.ultraRare },
        ],
      },
      { name: 'Energy', count: 1, outcomes: [{ rarity: 'Basic Energy', weight: 100 }] },
    ],
  };
}

const MHR_NOTE = ' Mega Hyper Rare slot placement (reverse holo 2) is modeled, not confirmed.';

export const CLASSIC_COLLECTION_CONFIG: PackConfig = {
  setId: '30th-classic-collection',
  cardsPerPack: 3,
  allowDuplicatesInPack: false,
  oddsStatus: 'measured-estimate',
  oddsSource:
    'Classic Collection Pack contains 3 Classic Collection cards (pack composition). '
    + 'Each of the 30 cards is modeled as equally likely — The Pokémon Company publishes no official odds.',
  slots: [
    { name: 'Classic Collection', count: 3, outcomes: [{ rarity: 'Classic Collection', weight: 100 }] },
  ],
};

/**
 * Default pack config per seeded set. A config saved in Admin (DB)
 * always wins over these; they exist so seeded sets open correctly
 * with no admin setup.
 */
export const SEED_PACK_CONFIGS: Record<string, PackConfig> = {
  [DEFAULT_PACK_CONFIG.setId]: DEFAULT_PACK_CONFIG,
  [CLASSIC_COLLECTION_CONFIG.setId]: CLASSIC_COLLECTION_CONFIG,
  'mega-evolution': megaPackConfig('mega-evolution',
    { doubleRare: 20.91, illustrationRare: 10.89, ultraRare: 8.23, specialIllustrationRare: 0.99, megaHyperRare: 0.08 },
    'TCGplayer Authentication Center, 5,000+ packs opened, 2025-09-30. Measured estimates — The Pokémon Company publishes no official odds.' + MHR_NOTE),
  'phantasmal-flames': megaPackConfig('phantasmal-flames',
    { doubleRare: 20.77, illustrationRare: 10.97, ultraRare: 8.06, specialIllustrationRare: 1.25, megaHyperRare: 0.08 },
    'TCGplayer Authentication Center, 5,000+ packs opened, 2025-11-15. Measured estimates — The Pokémon Company publishes no official odds.' + MHR_NOTE),
  'perfect-order': megaPackConfig('perfect-order',
    { doubleRare: 20.97, illustrationRare: 11.20, ultraRare: 8.54, specialIllustrationRare: 1.23, megaHyperRare: 0.06 },
    'TCGplayer Authentication Center, 3,500+ packs opened, 2026-04-03. Measured estimates — The Pokémon Company publishes no official odds.' + MHR_NOTE),
  'chaos-rising': megaPackConfig('chaos-rising',
    { doubleRare: 20.30, illustrationRare: 10.66, ultraRare: 8.29, specialIllustrationRare: 1.21, megaHyperRare: 0.10 },
    'TCGplayer Authentication Center, 8,500+ packs opened, 2026-06-04. Measured estimates — The Pokémon Company publishes no official odds.' + MHR_NOTE),
  'pitch-black': megaPackConfig('pitch-black',
    { doubleRare: 21.02, illustrationRare: 11.01, ultraRare: 8.30, specialIllustrationRare: 1.25, megaHyperRare: 0.09 },
    'TCGplayer Authentication Center, 4,000+ packs opened, 2026-07-21. Measured estimates — The Pokémon Company publishes no official odds.' + MHR_NOTE),
  // No TCGplayer measured study exists for Delta Reign (checked
  // 2026-12-25); Pitch Black measured rates borrowed and labeled
  // unverified rather than presented as Delta Reign measurements.
  'delta-reign': megaPackConfig('delta-reign',
    { doubleRare: 21.02, illustrationRare: 11.01, ultraRare: 8.30, specialIllustrationRare: 1.25, megaHyperRare: 0.09 },
    'Unverified: no TCGplayer measured study for Delta Reign as of 2026-12-25. '
    + 'Rates borrowed from the Pitch Black TCGplayer study (4,000+ packs, 2026-07-21), the closest Mega Evolution era set. '
    + 'The Pokémon Company publishes no official odds.' + MHR_NOTE,
    'unverified'),
};
