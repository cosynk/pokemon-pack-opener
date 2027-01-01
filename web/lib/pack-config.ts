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
  for (const god of [cfg.godPack, ...(cfg.godPacks ?? [])]) {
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
      for (const group of god.groups ?? []) {
        if (!Array.isArray(group) || group.length === 0 || group.some((id) => !id?.trim())) {
          errors.push('God pack matched group must list card ids.');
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

/**
 * Scarlet & Violet era pack configurations (16 sets, 2023-2025).
 *
 * Verified pack structure (English): 10 game cards + 1 Basic Energy —
 * 4 Common, 3 Uncommon, reverse holo 1, reverse holo 2, rare slot,
 * Basic Energy. Hit placement (TCGplayer studies / PokeBeach):
 *   - Illustration Rare / Special Illustration Rare / Hyper Rare
 *     replace reverse holo 2 (Prismatic has no Illustration Rares).
 *   - Double Rare / Ultra Rare replace the rare slot.
 *   - ACE SPEC Rare replaces reverse holo 1 (Temporal Forces onward
 *     where present; confirmed in TCGplayer studies).
 *   - Paldean Fates Shiny Rare / Shiny Ultra Rare replace reverse
 *     holo 1 (TCGplayer study).
 *   - Prismatic Evolutions + Black Bolt/White Flare: Poké Ball Pattern
 *     replaces reverse holo 1, Master Ball Pattern replaces reverse
 *     holo 2. (BB/WF Master Ball slot: TCGplayer's BB/WF pull-rate
 *     article says first reverse, but TCGplayer's own Black Bolt
 *     article and the Prismatic precedent say second — second used,
 *     disclosed here.)
 *   - 151 Energy slot can be Cosmos Holo Energy (measured 24.83%).
 *   - Black White Rare (BB/WF): 0 pulled in TCGplayer's 700+ pack
 *     study; modeled at an assumed 0.05% (~1 in 2,000) in reverse
 *     holo 2 — unverified estimate, disclosed in oddsSource.
 *
 * The Pokémon Company publishes NO official odds. Hit weights are
 * TCGplayer Authentication Center measured per-pack rates (each hit
 * rarity rolls in exactly one slot, so per-pack rate = slot weight;
 * reverse-holo base mix 55/35/10 Common/Uncommon/Rare is a modeling
 * assumption, same convention as Mega/Ascended). Shrouded Fable has
 * no TCGplayer study; rates are from a community 1,008-pack study
 * (Danny Phantump via Poké Life), labeled in its oddsSource.
 *
 * God/demigod packs are confirmed real in 151 (starter-line demigod:
 * 2 IR + 1 SIR replacing both reverse slots + rare slot, rest of
 * pack normal), Prismatic Evolutions (god: Master Ball Eevee + 9
 * Eeveelution SIRs; demigod: 3 SIR, other cards unverified and
 * modeled as 4 Common + 3 Uncommon) and Black Bolt/White Flare
 * (9 IR + 1 SIR). Their RATES are unmeasured everywhere; the
 * chancePercent values below are disclosed assumptions Chase can
 * change in Admin: 151 demigod 0.1% (1 in 1,000), Prismatic god
 * 0.05% (1 in 2,000) + demigod 0.2% (1 in 500), BB/WF god 0.05%
 * (1 in 2,000; community guesses range 1/600-1/3,000).
 */
export interface SvRates {
  doubleRare: number;
  illustrationRare: number;
  ultraRare: number;
  specialIllustrationRare: number;
  hyperRare: number;
  aceSpec?: number;
  shinyRare?: number;
  shinyUltraRare?: number;
  pokeBall?: number;
  masterBall?: number;
  blackWhiteRare?: number;
  cosmosEnergy?: number;
}

export function svPackConfig(
  setId: string,
  rates: SvRates,
  oddsSource: string,
  extra: Partial<PackConfig> = {},
): PackConfig {
  // Reverse holo 1 specials: ACE SPEC / Shiny / Poké Ball Pattern.
  const rev1Specials: { rarity: string; weight: number }[] = [];
  if (rates.aceSpec) rev1Specials.push({ rarity: 'ACE SPEC Rare', weight: rates.aceSpec });
  if (rates.shinyRare) rev1Specials.push({ rarity: 'Shiny Rare', weight: rates.shinyRare });
  if (rates.shinyUltraRare) rev1Specials.push({ rarity: 'Shiny Ultra Rare', weight: rates.shinyUltraRare });
  if (rates.pokeBall) rev1Specials.push({ rarity: 'Poké Ball Pattern', weight: rates.pokeBall });
  // Reverse holo 2 specials: IR / SIR / HR / Master Ball / Black White Rare.
  const rev2Specials: { rarity: string; weight: number }[] = [];
  if (rates.illustrationRare) rev2Specials.push({ rarity: 'Illustration Rare', weight: rates.illustrationRare });
  if (rates.specialIllustrationRare) rev2Specials.push({ rarity: 'Special Illustration Rare', weight: rates.specialIllustrationRare });
  if (rates.hyperRare) rev2Specials.push({ rarity: 'Hyper Rare', weight: rates.hyperRare });
  if (rates.masterBall) rev2Specials.push({ rarity: 'Master Ball Pattern', weight: rates.masterBall });
  if (rates.blackWhiteRare) rev2Specials.push({ rarity: 'Black White Rare', weight: rates.blackWhiteRare });

  const revOutcomes = (specials: { rarity: string; weight: number }[]) => {
    const base = 100 - specials.reduce((s, o) => s + o.weight, 0);
    const common = round3(base * REV_MIX.Common);
    const uncommon = round3(base * REV_MIX.Uncommon);
    const rare = round3(base - common - uncommon);
    return [
      { rarity: 'Common', weight: common },
      { rarity: 'Uncommon', weight: uncommon },
      { rarity: 'Rare', weight: rare },
      ...specials,
    ];
  };
  const rareBase = round3(100 - rates.doubleRare - rates.ultraRare);
  return {
    setId,
    cardsPerPack: 11,
    allowDuplicatesInPack: false,
    oddsStatus: 'measured-estimate',
    oddsSource,
    slots: [
      { name: 'Commons', count: 4, outcomes: [{ rarity: 'Common', weight: 100 }] },
      { name: 'Uncommons', count: 3, outcomes: [{ rarity: 'Uncommon', weight: 100 }] },
      { name: 'Reverse holo 1', count: 1, outcomes: revOutcomes(rev1Specials) },
      { name: 'Reverse holo 2', count: 1, outcomes: revOutcomes(rev2Specials) },
      {
        name: 'Rare slot', count: 1,
        outcomes: [
          { rarity: 'Rare', weight: rareBase },
          { rarity: 'Double Rare', weight: rates.doubleRare },
          { rarity: 'Ultra Rare', weight: rates.ultraRare },
        ],
      },
      rates.cosmosEnergy
        ? {
            name: 'Energy', count: 1,
            outcomes: [
              { rarity: 'Basic Energy', weight: round3(100 - rates.cosmosEnergy) },
              { rarity: 'Cosmos Energy', weight: rates.cosmosEnergy },
            ],
          }
        : { name: 'Energy', count: 1, outcomes: [{ rarity: 'Basic Energy', weight: 100 }] },
    ],
    ...extra,
  };
}

const TCGP = 'TCGplayer Authentication Center measured estimates — The Pokémon Company publishes no official odds.';
const GOD_ASSUMED = ' God/demigod pack composition is confirmed real; its rate is unmeasured and the configured chance is a disclosed assumption (changeable in Admin).';

Object.assign(SEED_PACK_CONFIGS, {
  'scarlet-violet': svPackConfig('scarlet-violet',
    { doubleRare: 13.76, illustrationRare: 7.67, ultraRare: 6.57, specialIllustrationRare: 3.15, hyperRare: 1.85 },
    `${TCGP} 8,000+ packs opened, 2023-03-31.`),
  'paldea-evolved': svPackConfig('paldea-evolved',
    { doubleRare: 13.72, illustrationRare: 7.70, ultraRare: 6.64, specialIllustrationRare: 3.17, hyperRare: 1.76 },
    `${TCGP} 8,000+ packs opened, 2023-06-09.`),
  'obsidian-flames': svPackConfig('obsidian-flames',
    { doubleRare: 13.61, illustrationRare: 7.60, ultraRare: 6.63, specialIllustrationRare: 3.13, hyperRare: 1.92 },
    `${TCGP} 8,000+ packs opened, 2023-08-11.`),
  'scarlet-violet-151': svPackConfig('scarlet-violet-151',
    { doubleRare: 13.28, illustrationRare: 8.50, ultraRare: 6.44, specialIllustrationRare: 3.11, hyperRare: 1.94, cosmosEnergy: 24.83 },
    `${TCGP} 1,500+ packs opened, 2023-09-22. Cosmos Holo Energy measured 24.83% of packs.${GOD_ASSUMED} Demigod assumed 1 in 1,000.`,
    {
      godPack: {
        chancePercent: 0.1,
        composition: [
          { rarity: 'Common', count: 4 },
          { rarity: 'Uncommon', count: 3 },
          { rarity: 'Illustration Rare', count: 2 },
          { rarity: 'Special Illustration Rare', count: 1 },
        ],
        groups: [
          ['sv03.5-166', 'sv03.5-167', 'sv03.5-198'],
          ['sv03.5-168', 'sv03.5-169', 'sv03.5-199'],
          ['sv03.5-170', 'sv03.5-171', 'sv03.5-200'],
        ],
      },
    }),
  'paradox-rift': svPackConfig('paradox-rift',
    { doubleRare: 15.57, illustrationRare: 7.70, ultraRare: 6.64, specialIllustrationRare: 2.11, hyperRare: 1.22 },
    `${TCGP} 8,000+ packs opened, 2023-11-04.`),
  'paldean-fates': svPackConfig('paldean-fates',
    { doubleRare: 15.89, illustrationRare: 7.22, ultraRare: 6.61, specialIllustrationRare: 1.72, hyperRare: 1.61, shinyRare: 25.44, shinyUltraRare: 7.72 },
    `${TCGP} 1,500+ packs opened, 2024-01-26. Shiny Rare/Ultra Rare replace reverse holo 1.`),
  'temporal-forces': svPackConfig('temporal-forces',
    { doubleRare: 16.83, illustrationRare: 7.72, ultraRare: 6.67, specialIllustrationRare: 1.17, hyperRare: 0.72, aceSpec: 5.00 },
    `${TCGP} 8,000+ packs opened, 2024-03-22. ACE SPEC replaces reverse holo 1.`),
  'twilight-masquerade': svPackConfig('twilight-masquerade',
    { doubleRare: 16.93, illustrationRare: 7.73, ultraRare: 6.61, specialIllustrationRare: 1.17, hyperRare: 0.68, aceSpec: 5.06 },
    `${TCGP} 8,000+ packs opened, 2024-05-24. ACE SPEC replaces reverse holo 1.`),
  'shrouded-fable': svPackConfig('shrouded-fable',
    { doubleRare: 16.87, illustrationRare: 8.13, ultraRare: 7.14, specialIllustrationRare: 1.49, hyperRare: 0.69, aceSpec: 5.75 },
    'No TCGplayer study exists for Shrouded Fable. Rates from a community study of 1,008 packs (Danny Phantump via Poké Life) — smaller sample, treat as rough estimates. The Pokémon Company publishes no official odds. ACE SPEC replaces reverse holo 1.'),
  'stellar-crown': svPackConfig('stellar-crown',
    { doubleRare: 16.90, illustrationRare: 7.79, ultraRare: 6.75, specialIllustrationRare: 1.11, hyperRare: 0.73, aceSpec: 4.94 },
    `${TCGP} 8,000+ packs opened, 2024-09-13. ACE SPEC replaces reverse holo 1.`),
  'surging-sparks': svPackConfig('surging-sparks',
    { doubleRare: 16.94, illustrationRare: 7.67, ultraRare: 6.74, specialIllustrationRare: 1.15, hyperRare: 0.53, aceSpec: 5.03 },
    `${TCGP} 8,000+ packs opened, 2024-11-08. ACE SPEC replaces reverse holo 1.`),
  'prismatic-evolutions': svPackConfig('prismatic-evolutions',
    { doubleRare: 16.51, illustrationRare: 0, ultraRare: 7.46, specialIllustrationRare: 2.22, hyperRare: 0.56, aceSpec: 4.68, pokeBall: 33.10, masterBall: 4.92 },
    `${TCGP} 1,200+ packs opened, 2025-01-17. Poké Ball Pattern/ACE SPEC replace reverse holo 1; Master Ball Pattern replaces reverse holo 2. SIR rate includes demigod/god packs in the sample.${GOD_ASSUMED} God assumed 1 in 2,000, demigod (3 SIR; other cards modeled as commons/uncommons) assumed 1 in 500.`,
    {
      godPack: {
        chancePercent: 0.05,
        composition: [
          { rarity: 'Master Ball Pattern', count: 1 },
          { rarity: 'Special Illustration Rare', count: 9 },
        ],
        groups: [[
          'sv08.5-074-master-ball', 'sv08.5-144', 'sv08.5-146', 'sv08.5-149',
          'sv08.5-150', 'sv08.5-153', 'sv08.5-155', 'sv08.5-156', 'sv08.5-161',
          'sv08.5-167',
        ]],
      },
      godPacks: [{
        chancePercent: 0.2,
        composition: [
          { rarity: 'Common', count: 4 },
          { rarity: 'Uncommon', count: 3 },
          { rarity: 'Special Illustration Rare', count: 3 },
        ],
      }],
    }),
  'journey-together': svPackConfig('journey-together',
    { doubleRare: 20.29, illustrationRare: 8.50, ultraRare: 6.54, specialIllustrationRare: 1.16, hyperRare: 0.73 },
    `${TCGP} 8,000+ packs opened, 2025-03-28.`),
  'destined-rivals': svPackConfig('destined-rivals',
    { doubleRare: 19.83, illustrationRare: 8.29, ultraRare: 6.39, specialIllustrationRare: 1.06, hyperRare: 0.67 },
    `${TCGP} 8,000+ packs opened, 2025-05-30.`),
  'black-bolt': svPackConfig('black-bolt',
    { doubleRare: 21.11, illustrationRare: 16.39, ultraRare: 5.83, specialIllustrationRare: 1.25, hyperRare: 0, pokeBall: 30.56, masterBall: 5.14, blackWhiteRare: 0.05 },
    `${TCGP} Pooled Black Bolt/White Flare study, 700+ packs opened, 2025-07-21. Poké Ball Pattern replaces reverse holo 1; Master Ball Pattern modeled in reverse holo 2 (sources conflict — see pack-config notes). Black White Rare: none pulled in the study; modeled at an assumed 0.05% (~1 in 2,000), unverified.${GOD_ASSUMED} God (9 IR + 1 SIR) assumed 1 in 2,000.`,
    { godPack: { chancePercent: 0.05, composition: [
      { rarity: 'Illustration Rare', count: 9 },
      { rarity: 'Special Illustration Rare', count: 1 },
    ] } }),
  'white-flare': svPackConfig('white-flare',
    { doubleRare: 21.11, illustrationRare: 16.39, ultraRare: 5.83, specialIllustrationRare: 1.25, hyperRare: 0, pokeBall: 30.56, masterBall: 5.14, blackWhiteRare: 0.05 },
    `${TCGP} Pooled Black Bolt/White Flare study, 700+ packs opened, 2025-07-21. Poké Ball Pattern replaces reverse holo 1; Master Ball Pattern modeled in reverse holo 2 (sources conflict — see pack-config notes). Black White Rare: none pulled in the study; modeled at an assumed 0.05% (~1 in 2,000), unverified.${GOD_ASSUMED} God (9 IR + 1 SIR) assumed 1 in 2,000.`,
    { godPack: { chancePercent: 0.05, composition: [
      { rarity: 'Illustration Rare', count: 9 },
      { rarity: 'Special Illustration Rare', count: 1 },
    ] } }),
});
