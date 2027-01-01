# Sword & Shield group B — seed notes

Sets: Vivid Voltage, Shining Fates (incl. Shiny Vault), Battle Styles,
Chilling Reign.
Seeded 2027-01-01 by `scripts/seed-swsh-group-b.mjs` (adapted from
`scripts/seed-sv-group-b.mjs`; coordinator consolidates later).
Method: card metadata from TCGdex (exact name match), images + pack art +
rarity labels from TCGCSV/TCGplayer (exact group name, matched by printed
number + name cross-check, zero guessed). Card ids are
`<setId>-<localId>` with zero-padded main-set localIds
(`vivid-voltage-001`, `shining-fates-SV001`). Each set also gets the 8
auto-added Basic Energy (`<setId>-energy-<type>`, slotRarity
"Basic Energy", MEE product ids 656263–656270, same as seed-sv).
`galleryUrl` is `''` for all four: no official tcg.pokemon.com gallery
URL was verifiable (search-indexed) on 2027-01-01 and the site
soft-200s, so nothing was guessed (same as SV groups). Release dates
below are TCGdex's and match TCGCSV `publishedOn` in every case.

General results: **100% TCGplayer image coverage on all four sets, zero
unmatched, zero unmapped slotRarities, slotRarity counts exactly match
the published rarity breakdowns asserted in the seed script, no missing
category/types/hp/stage, no duplicate ids, no problems flagged.**
Spot-check image HEADs (first/middle/last per set) all returned 200.
No reverse-holo duplicate cards are seeded; the reverse slot is a
printing of an existing card (see pack structure).

## slotRarity mapping (TCGplayer label -> clean name)

TCGplayer's catalog labels are coarser than the real rarities, so
"Ultra Rare" and "Secret Rare" are split using the suffix TCGplayer
itself prints in the product name, plus card category/name:

| TCGplayer label | Product-name suffix / rule | slotRarity |
|---|---|---|
| Common / Uncommon / Rare / Holo Rare / Amazing Rare | — | same |
| Ultra Rare | *(none)*, name ends in V | Pokémon V |
| Ultra Rare | *(none)*, name ends in VMAX | VMAX |
| Ultra Rare | `(Full Art)` | Full Art |
| Ultra Rare | `(Alternate Full Art)` | Alternate Art |
| Secret Rare | `(Alternate Art Secret)` | Alternate Art VMAX |
| Secret Rare | `(Secret)`, VMAX, or Trainer that also has a `(Full Art)` printing | Rainbow Rare |
| Secret Rare | `(Secret)`, everything else (gold Pokémon/Trainers/Special Energy) | Secret Rare |
| Shiny Holo Rare (Shiny Vault only) | TCGdex "Shiny rare" / "Shiny rare V" / "Shiny rare VMAX" / "Secret Rare" | Shiny Rare / Shiny V / Shiny VMAX / Shiny Secret Rare |

Notes: `rarity` in the JSON equals `slotRarity` (SV convention).
"Full Art" lumps full-art Pokémon V and full-art Trainers, and
"Alternate Art" is alternate-art V only, with alternate-art VMAX kept
separate as "Alternate Art VMAX" because its measured rate is ~4x
rarer per pack; per-subtype rates are given below so the coordinator
can merge or split differently. "Secret Rare" = the gold secret rares.
"Shiny Secret Rare" = the two gold Eternatus V/VMAX (SV121–SV122).
Shining Fates Dhelmise V/VMAX (009/010) are regular-art V/VMAX even
though TCGdex/TCGplayer label them Ultra Rare; the no-suffix rule puts
them in Pokémon V / VMAX, giving the published 8 V + 6 VMAX.

## Pack structure (all four sets)

Standard Sword & Shield booster: **5 Commons, 3 Uncommons, 1 reverse
holo slot, 1 rare-or-better slot = 10 game cards, plus 1 Basic Energy
and 1 code card** (11 game cards in hand; the Energy is not counted in
the printed "10"). TCGplayer, "How Pokémon Booster Packs Are Changing
in Scarlet & Violet" (Sun & Moon–Sword & Shield contents list),
https://www.tcgplayer.com/content/article/robot/10d7fc22-264c-4822-9230-c445a3b4ab0b
(checked 2027-01-01). So `cardsPerPack` for the opener should be 11 if
the Energy slot is dealt as a card (SV-style), 10 + Energy otherwise.

- **Reverse slot pool** = Common + Uncommon + Rare + Holo Rare cards
  only. This is exact, not an estimate: TCGdex reverse counts equal
  those pools in every set (Vivid Voltage 142 = 44+46+33+19;
  Shining Fates 46 = 18+13+8+7; Battle Styles 123 = 41+46+20+16;
  Chilling Reign 136 = 43+46+23+24).
- **Amazing Rare replaces the reverse holo** (Vivid Voltage, Shining
  Fates) — it is not in the rare slot, so Amazing + a rare-slot hit
  can co-occur. Sources: https://www.tcgyomitori.com/simulator/pokemon/vivid-voltage
  and https://rotom.app/packs/swsh4 ("Amazing Rare · replaces a
  reverse holo"), checked 2027-01-01.
- **Shiny Vault replaces the reverse holo** (Shining Fates): "One card
  from it can possibly be in a booster, replacing the Reverse Holofoil
  card when it is" — Bulbapedia, Shining Fates (TCG),
  https://bulbapedia.bulbagarden.net/wiki/Shiny_Star_V_(TCG)
  (checked 2027-01-01). Amazing Rare and Shiny Vault therefore share
  the one reverse slot in Shining Fates and are mutually exclusive.
- God packs: none known in any of these four sets (god packs are a
  Scarlet & Violet-era phenomenon; no source found mentions one here).

## Odds research — general

**No TCGplayer pull-rate study exists for any of these four sets**
(searched 2027-01-01; TCGplayer's Authentication Center studies start
with later sets — e.g. cardboardalpha.com explicitly states no study
has been published for Battle Styles, Chilling Reign, or Shining
Fates). All rates below are **community pack-opening counts**
(measured-estimate, never official; The Pokémon Company does not
publish pull rates). Primary source per set is Poké Life's aggregation
of named physical openings (hits/total packs given for every tier,
checked Nov 2026); URLs and sample sizes per set below. Holo Rare
rates come from a second community source (tcginvest.io, citing Elite
Fourum / TheGameCapital counts) because Poké Life only tracks hits;
plain Rare is the rare-slot remainder (100% − Holo − measured hits),
labelled as derived. Full Art combined = full-art V + full-art
Trainer tiers summed.

---

## Vivid Voltage (`vivid-voltage`)

- TCGdex id: `swsh4`, releaseDate 2020-11-13, cardCount total 203 /
  official 185. Generated 203 cards (+8 energy = 211).
- TCGCSV group: 2701 "SWSH04: Vivid Voltage" (249 products).
- slotRarity counts: Common 44, Uncommon 46, Rare 33, Holo Rare 19,
  Amazing Rare 6, Pokémon V 11, VMAX 6, Full Art 20 (13 V + 7 Trainer),
  Rainbow Rare 12, Secret Rare 6 (gold).
- Image coverage: TCGplayer 203/203 (100%), fallback-only 0, none 0.
  Unmatched: none.
- Pack art: "Vivid Voltage Booster Pack" (product 221312), jpeg
  546x1000, 99,708 bytes → `public/pack-vivid-voltage.jpg`.
- Odds: Poké Life, https://www.poke-life.com/sets/vivid-voltage/
  (data checked 2026-11-13), aggregating Cardzard pre-release
  openings (2,184 packs, published 2020-11-10) + Danny Phantump
  (1,512 packs, published 2020-11-11) = **3,696 packs**.
  Per-pack rates (hits/packs): Pokémon V 13.31% (492/3,696, 1 in 8),
  VMAX 4.46% (165, 1 in 22), **Amazing Rare 5.57% (206, 1 in 18,
  reverse slot)**, Full-art V 2.79% (103, 1 in 36), Full-art Trainer
  1.22% (45, 1 in 82) — Full Art combined 4.01% (1 in 25),
  Rainbow Rare 1.41% (52, 1 in 71), Secret Rare (gold) 1.03% (38,
  1 in 97). Holo Rare ~18.2% (1 in 5.5; tcginvest.io citing Elite
  Fourum, at least 1,224 packs counted, exact n not named,
  https://tcginvest.io/pokemon-pack-simulator/vivid-voltage).
  Rare slot remainder: Rare ≈57.6% (derived). Reverse slot:
  Amazing Rare 5.57%, plain reverse holo 94.43% (derived).
- Anomalies: none. Cross-checks agree (evolvault 2,184-pack dataset
  cross-checked with a 630-pack count: Amazing 1 in 18–19, Rainbow
  1 in 70–79, gold 1 in 91–95).

## Shining Fates (`shining-fates`)

- TCGdex ids: `swsh4.5` (main, 73 cards, official 72) + `swsh4.5sv`
  (Shiny Vault, SV001–SV122), releaseDate 2021-02-19. Generated
  195 cards = 73 main + 122 Shiny Vault (+8 energy = 203). JSON
  `tcgdexId` is `swsh4.5`; vault cards follow the main set in order.
  TCGdex has no vault images (`imageLow: null` there); all vault
  images are TCGplayer.
- TCGCSV groups: 2754 "Shining Fates" (116 products) + 2781
  "Shining Fates: Shiny Vault" (122 products, all "Shiny Holo Rare").
- slotRarity counts: Common 18, Uncommon 13, Rare 8, Holo Rare 7,
  Amazing Rare 3, Pokémon V 8, VMAX 6, Full Art 9 (1 V + 8 Trainer),
  Rainbow Rare 1 (Alcremie VMAX 073), Shiny Rare 104, Shiny V 9,
  Shiny VMAX 7, Shiny Secret Rare 2 (gold Eternatus SV121/SV122).
  Note TCGdex calls 2 of the Holo Rares "Rare" (10 Rare / 5 Holo);
  TCGplayer's 8/7 split is used and matches published breakdowns.
- Image coverage: TCGplayer 195/195 (100%), fallback-only 0, none 0.
  Unmatched: none.
- Pack art: "Shining Fates Booster Pack" (product 232636), jpeg
  546x1000, 106,738 bytes → `public/pack-shining-fates.jpg`
  (visually verified: shiny Charizard VMAX pack, "10 additional
  game cards"). No booster box exists for this special set; packs
  came in collections/ETBs.
- Pack structure: same 5C/3U/reverse/rare + Energy as the main sets
  (10 + Energy). Reverse slot outcomes: plain reverse, Amazing Rare,
  or a Shiny Vault card (all mutually exclusive).
- Odds: Poké Life, https://www.poke-life.com/sets/shining-fates/
  (data checked 2026-11-27), from Cardzard release-weekend openings
  (**1,087 packs**, published 2021-02-20). Per-pack rates:
  Pokémon V 11.04% (120/1,087, 1 in 9), VMAX 5.34% (58, 1 in 19),
  **Amazing Rare 5.24% (57, 1 in 19, reverse slot)**, Full-art V
  0.55% (6, 1 in 181; only 1 card, rough estimate), Full-art Trainer
  2.58% (28, 1 in 39) — Full Art combined 3.13% (1 in 32),
  Rainbow Rare 1.10% (12, 1 in 91; 1 card, rough),
  **Shiny Rare 23.18% (252, 1 in 4, reverse slot)**,
  **Shiny V + Shiny VMAX combined 9.84% (107, 1 in 10, reverse
  slot)**, **Shiny Secret Rare 0.64% (7, 1 in 155, reverse slot;
  rough)**. Holo Rare ~20% (1 in 5; tcginvest.io citing Elite
  Fourum's 2,187-pack video tally, published 2021-03-10,
  https://tcginvest.io/pokemon-pack-simulator/shining-fates).
  Rare slot remainder: Rare ≈59.4% (derived). Reverse slot: plain
  reverse ≈61.1% (derived remainder).
  Shiny V vs Shiny VMAX split is NOT measured separately by Poké
  Life. Secondary estimates disagree: evolvault/pullnomics
  midpoints give Shiny V 1 in 14 (7.1%) + Shiny VMAX 1 in 39 (2.6%)
  (https://pullnomics.com/sets/shining-fates/pull-rates, rates
  gathered Sep 2026, sample not stated), while the Elite Fourum
  2,187-pack tally via tcginvest gives Shiny V 1 in 20 (5%) +
  Shiny VMAX 1 in 26 (3.8%), baby shiny 1 in 4.5 (22.2%) and gold
  1 in 110 — somewhat lower overall than Cardzard's count
  (tcgsetprices' read of the same tally: Shiny Rare 22.7%,
  Shiny V/VMAX 8.96%, https://www.tcgsetprices.com/pokemon/sets/shining-fates/pull-rates/).
  If separate Shiny V / Shiny VMAX slot outcomes are needed, the
  evolvault split scaled to the measured 9.84% combined
  (≈7.2% / ≈2.6%) is the closest available, labelled estimate.
- Anomalies: smallest sample of the four (1,087 packs); single-card
  tiers (Full-art V, Rainbow) and Shiny Secret Rare are rough.

## Battle Styles (`battle-styles`)

- TCGdex id: `swsh5`, releaseDate 2021-03-19, cardCount total 183 /
  official 163. Generated 183 cards (+8 energy = 191).
- TCGCSV group: 2765 "SWSH05: Battle Styles" (232 products).
- slotRarity counts: Common 41, Uncommon 46, Rare 20, Holo Rare 16,
  Pokémon V 12, VMAX 6, Full Art 18 (12 V + 6 Trainer),
  Alternate Art 4 (Empoleon V 146, Single Strike Urshifu V 151,
  Rapid Strike Urshifu V 153, Tyranitar V 155),
  Alternate Art VMAX 2 (Single Strike Urshifu VMAX 168, Rapid Strike
  Urshifu VMAX 170), Rainbow Rare 12, Secret Rare 6 (gold).
- Image coverage: TCGplayer 183/183 (100%), fallback-only 0, none 0.
  Unmatched: none.
- Pack art: "Battle Styles Booster Pack" (product 229276), jpeg
  546x1000, 113,817 bytes → `public/pack-battle-styles.jpg`.
- Odds: Poké Life, https://www.poke-life.com/sets/battle-styles/
  (data checked 2026-11-27), aggregating TheGameCapital (20,195
  packs = 561 booster boxes) + Cardzard (1,405 packs, published
  2021-03-17) = **21,600 packs** for full-art-and-above tiers;
  Pokémon V / VMAX measured only in Cardzard's 1,405.
  Per-pack rates: Pokémon V 12.10% (170/1,405, 1 in 8), VMAX 4.34%
  (61/1,405, 1 in 23), Full-art V 1.82% (393/21,600, 1 in 55),
  Full-art Trainer 1.40% (302, 1 in 72) — Full Art combined 3.22%
  (1 in 31), Alternate Art 0.63% (136, 1 in 159),
  Alternate Art VMAX 0.14% (31, 1 in 697), Rainbow Rare 1.10% (237,
  1 in 91), Secret Rare (gold) 0.94% (203, 1 in 106).
  Holo Rare ~18.2% (1 in 5.5; tcginvest.io citing TheGameCapital's
  20,195-pack count, https://tcginvest.io/pokemon-pack-simulator/battle-styles).
  Rare slot remainder: Rare ≈59.3% (derived). Reverse slot: plain
  reverse 100% (no Amazing/Shiny/Trainer Gallery in this set).
- Anomalies: none. Note some aggregators count the 2 alternate-art
  VMAX inside "Rainbow Rare" (14 cards); here they are separate, so
  Rainbow is 12 — use the rates above, not a 14-card rainbow rate.

## Chilling Reign (`chilling-reign`)

- TCGdex id: `swsh6`, releaseDate 2021-06-18, cardCount total 233 /
  official 198. Generated 233 cards (+8 energy = 241). Includes the
  3 gold Basic Energy secrets (Water 231, Psychic 232, Fighting 233)
  as Secret Rare, distinct from the appended Basic Energy slot cards.
- TCGCSV group: 2807 "SWSH06: Chilling Reign" (276 products).
- slotRarity counts: Common 43, Uncommon 46, Rare 23, Holo Rare 24,
  Pokémon V 15, VMAX 8, Full Art 29 (16 V + 13 Trainer),
  Alternate Art 10, Alternate Art VMAX 3 (Blaziken VMAX 201, Ice
  Rider Calyrex VMAX 203, Shadow Rider Calyrex VMAX 205),
  Rainbow Rare 20, Secret Rare 12 (gold).
- Image coverage: TCGplayer 233/233 (100%), fallback-only 0, none 0.
  Unmatched: none.
- Pack art: "Chilling Reign Booster Pack" (product 236257), jpeg
  546x1000, 109,663 bytes → `public/pack-chilling-reign.jpg`.
- Odds: Poké Life, https://www.poke-life.com/sets/chilling-reign/
  (data checked 2026-11-13), aggregating TheGameCapital (18,082
  packs = 502 boxes) + Cardzard wave 1 (5,000) + Danny Phantump
  (2,592) = **25,674 packs** for most tiers; Pokémon V only in
  Danny's 2,592, VMAX in 7,592, gold Secret Rare in 20,674.
  Per-pack rates: Pokémon V 11.65% (302/2,592, 1 in 9), VMAX 4.12%
  (313/7,592, 1 in 24), Full-art V 1.78% (456/25,674, 1 in 56),
  Full-art Trainer 1.28% (329, 1 in 78) — Full Art combined 3.06%
  (1 in 33), Alternate Art 0.78% (200, 1 in 128),
  Alternate Art VMAX 0.16% (42, 1 in 611), Rainbow Rare 1.04% (268,
  1 in 96), Secret Rare (gold) 0.92% (191/20,674, 1 in 108).
  Holo Rare ~18.2% (1 in 5.5; tcginvest.io citing Elite Fourum, at
  least 1,224 packs, https://tcginvest.io/pokemon-pack-simulator/chilling-reign).
  Rare slot remainder: Rare ≈60.1% (derived). Reverse slot: plain
  reverse 100%.
- Anomalies: none. As with Battle Styles, some aggregators fold the
  3 alternate-art VMAX into Rainbow (23 cards); here Rainbow is 20.
