# Scarlet & Violet group B — seed notes

Sets: Paradox Rift, Paldean Fates, Temporal Forces, Twilight Masquerade.
Seeded 2027-01-01 by `scripts/seed-sv-group-b.mjs` (adapted from
`scripts/seed-mega-sets.mjs`; coordinator consolidates later).
Method: card metadata from TCGdex (exact name match), images + pack art
from TCGCSV/TCGplayer (group by exact set name after prefix, matched by
printed number + name cross-check, zero guessed). Each set also gets the
8 auto-added Basic Energy (`<setId>-energy-<type>`, slotRarity
"Basic Energy", MEE product ids 656263–656270, same as seed-mega).
`galleryUrl` is `''` for all four: no official tcg.pokemon.com gallery
URL was verifiable (search-indexed) on 2027-01-01 and the site
soft-200s, so nothing was guessed. Release dates below are TCGdex's and
match TCGCSV `publishedOn` in every case.

General results: **100% TCGplayer image coverage on all four sets, zero
unmatched, zero unmapped rarities, zero TCGdex-vs-TCGplayer rarity
disagreements, no missing category/types/hp/stage, no problems flagged.**
Spot-check image HEADs (first/middle/last per set) all returned 200.

God packs: no known god packs in any of these four sets. A god-pack
guide (woahpoke.com/pokemon-god-packs/, checked 2027-01-01) explicitly
states Twilight Masquerade, Temporal Forces, and Paradox Rift "do not
have known God Packs"; Paldean Fates is not listed among god-pack sets
(151, Prismatic Evolutions, Black Bolt/White Flare, Ascended Heroes)
and none of the four TCGplayer pull-rate studies mention god packs.

---

## Paradox Rift (`paradox-rift`)

- TCGdex id: `sv04`, releaseDate 2023-11-03, cardCount total 266 /
  official 182. Generated 266 cards (+8 energy = 274) — matches the
  known size 266 exactly.
- TCGCSV group: 23286 "SV04: Paradox Rift" (309 products).
- Rarity counts: Common 81, Uncommon 54, Rare 27, Double Rare 20,
  Ultra Rare 28, Illustration Rare 34, Special Illustration Rare 15,
  Hyper Rare 7. (No ACE SPEC / Shiny rarities in this set.)
- Image coverage: TCGplayer 266/266 (100%), fallback-only 0, none 0.
  Unmatched: none.
- Pack art: "Paradox Rift Booster Pack" (product 512822), jpeg
  546x1000, 98,679 bytes → `public/pack-paradox-rift.jpg`.
- Odds study: TCGplayer "Pokémon TCG: Paradox Rift Pull Rates",
  published 2023-11-04, >8,000 packs opened.
  https://www.tcgplayer.com/content/article/Pok%C3%A9mon-TCG-Paradox-Rift-Pull-Rates/0b5fb648-38fc-4f61-a6af-57c2737b4a48
  Per-pack rates (95% CI): Double Rare 15.57% ±0.76 (1 in 6, Rare slot),
  Ultra Rare 6.64% ±0.53 (1 in 15, Rare slot),
  Illustration Rare 7.70% ±0.56 (1 in 13, second Reverse Holo slot),
  Special Illustration Rare 2.11% ±0.30 (1 in 47, second Reverse Holo),
  Hyper Rare 1.22% ±0.23 (1 in 82, second Reverse Holo).
- Anomalies: none.

## Paldean Fates (`paldean-fates`)

- TCGdex id: `sv04.5`, releaseDate 2024-01-26, cardCount total 245 /
  official 91. Generated 245 cards (+8 energy = 253) — matches the
  known size 245 exactly (91 main + 154 secret rares).
- TCGCSV group: 23353 "SV: Paldean Fates" (295 products). Note the
  prefix is plain "SV:", not "SV04.5:" — verified from the groups list.
- Rarity counts: Common 40, Uncommon 25, Rare 16, Double Rare 10,
  Ultra Rare 5, Illustration Rare 3, Special Illustration Rare 8,
  Hyper Rare 6, **Shiny Rare 120, Shiny Ultra Rare 12** (TCGdex
  "Shiny rare"/"Shiny ultra rare" mapped case-insensitively to the
  canonical slotRarity names; counts agree with the TCGplayer study's
  120 Shiny Rare + 12 Shiny Ultra Rare = 132 of 154 secret rares).
  No ACE SPECs in this set.
- Image coverage: TCGplayer 245/245 (100%), fallback-only 0, none 0.
  Unmatched: none.
- Pack art: "Paldean Fates Booster Pack" (product 528038), jpeg
  546x1000, 97,218 bytes → `public/pack-paldean-fates.jpg`.
- Odds study: TCGplayer "Pokémon TCG: Paldean Fates Pull Rates",
  >1,500 packs opened for the 2024-01-26 release (article page shows
  only an "Updated: 2026-11-09" stamp; original publish date not shown
  on the fetched page).
  https://www.tcgplayer.com/content/article/Pok%C3%A9mon-TCG-Paldean-Fates-Pull-Rates/23de3e93-0d0f-4ae0-abc4-13664f3001a3
  Per-pack rates (95% CI): Double Rare 15.89% ±1.69 (1 in 6, Rare slot),
  Ultra Rare 6.61% ±1.15 (1 in 15, Rare slot),
  **Shiny Rare 25.44% ±2.01 (1 in 4, first Reverse Holo slot)**,
  **Shiny Ultra Rare 7.72% ±1.23 (1 in 13, first Reverse Holo slot)**
  — i.e. a Shiny in the first Reverse Holo slot in roughly 1 in 3 packs
  combined,
  Illustration Rare 7.22% ±1.20 (1 in 14, second Reverse Holo slot),
  Special Illustration Rare 1.72% ±0.60 (1 in 58, second Reverse Holo),
  Hyper Rare 1.61% ±0.58 (1 in 62, second Reverse Holo).
- Anomalies: the article's SIR section heading says "(1 in 32)" but its
  own table says 1.72% / 1 in 58 — table value used above. Smaller
  study (>1,500 packs vs >8,000 for the other three), so wider CIs.

## Temporal Forces (`temporal-forces`)

- TCGdex id: `sv05`, releaseDate 2024-03-22, cardCount total 218 /
  official 162. Generated 218 cards (+8 energy = 226) — matches the
  known size 218 exactly.
- TCGCSV group: 23381 "SV05: Temporal Forces" (262 products).
- Rarity counts: Common 71, Uncommon 55, Rare 14, Double Rare 15,
  Ultra Rare 18, Illustration Rare 22, Special Illustration Rare 10,
  Hyper Rare 6, **ACE SPEC Rare 7**.
- Image coverage: TCGplayer 218/218 (100%), fallback-only 0, none 0.
  Unmatched: none.
- Pack art: "Temporal Forces Booster Pack" (product 532841), jpeg
  546x1000, 106,792 bytes → `public/pack-temporal-forces.jpg`.
- Odds study: TCGplayer "Pokémon TCG: Temporal Forces Pull Rates",
  >8,000 packs opened for the 2024-03-22 release (page shows only
  "Updated: 2026-11-09"; original publish date not shown).
  https://www.tcgplayer.com/content/article/Pok%C3%A9mon-TCG-Temporal-Forces-Pull-Rates/28c0ad22-00a4-428f-b22d-e7fee9ec50bc
  Per-pack rates (95% CI): Double Rare 16.83% ±0.79 (1 in 6, Rare slot),
  Ultra Rare 6.67% ±0.53 (1 in 15, Rare slot),
  **ACE SPEC Rare 5.00% ±0.46 (1 in 20)**,
  Illustration Rare 7.72% ±0.56 (1 in 13, second Reverse Holo slot),
  Special Illustration Rare 1.17% ±0.23 (1 in 86, second Reverse Holo),
  Hyper Rare 0.72% ±0.18 (1 in 139, second Reverse Holo).
  **ACE SPEC slot placement confirmed by the study:** "ACE SPEC cards
  sometimes replace the first Reverse Holo in a booster pack, the same
  way that Shiny Rare and Shiny Ultra Rare cards did in Paldean Fates"
  and "Around 5% of Temporal Forces booster packs contain an ACE SPEC
  in the first Reverse Holo slot."
- Anomalies: none.

## Twilight Masquerade (`twilight-masquerade`)

- TCGdex id: `sv06`, releaseDate 2024-05-24, cardCount total 226 /
  official 167. Generated 226 cards (+8 energy = 234) — matches the
  known size 226 exactly.
- TCGCSV group: 23473 "SV06: Twilight Masquerade" (262 products).
- Rarity counts: Common 76, Uncommon 55, Rare 16, Double Rare 14,
  Ultra Rare 21, Illustration Rare 21, Special Illustration Rare 11,
  Hyper Rare 6, **ACE SPEC Rare 6**.
- Image coverage: TCGplayer 226/226 (100%), fallback-only 0, none 0.
  Unmatched: none.
- Pack art: "Twilight Masquerade Booster Pack" (product 543843), jpeg
  546x1000, 118,604 bytes → `public/pack-twilight-masquerade.jpg`.
- Odds study: TCGplayer "Pokémon TCG: Twilight Masquerade Pull Rates",
  >8,000 packs opened for the 2024-05-24 release (page shows only
  "Updated: 2026-11-09"; original publish date not shown).
  https://www.tcgplayer.com/content/article/Pok%C3%A9mon-TCG-Twilight-Masquerade-Pull-Rates/f3eea967-e5fb-4108-8655-bb1c89587628
  Per-pack rates (95% CI): Double Rare 16.93% ±0.79 (1 in 6, Rare slot),
  Ultra Rare 6.61% ±0.52 (1 in 15, Rare slot),
  **ACE SPEC Rare 5.06% ±0.46 (1 in 20, first Reverse Holo slot** —
  "Around 5% of Twilight Masquerade booster packs contain an ACE SPEC
  in the first Reverse Holo slot"),
  Illustration Rare 7.73% ±0.56 (1 in 13, second Reverse Holo slot),
  Special Illustration Rare 1.17% ±0.23 (1 in 86, second Reverse Holo),
  Hyper Rare 0.68% ±0.17 (1 in 146, second Reverse Holo).
- Anomalies: none.
