# Sword & Shield group C — seed notes

Seeded 2027-01-01 by `scripts/seed-swsh-group-c.mjs` (adapted from
`scripts/seed-sv-group-c.mjs`). Metadata: TCGdex exact-name match.
Images/pack art: TCGCSV (TCGplayer catalog mirror, UA header),
matched by printed number + name cross-check (Classic Collection by
unique name, see below), zero guessed. Each set also gets the 8
auto-added Basic Energy (`<setId>-energy-<type>`, SWSH TCGplayer
products 208031–208038), so file card counts = base (+ subset) + 8.
That includes Celebrations, whose real packs contain no Energy:
appended for collection consistency, unused unless a pack config
references a Basic Energy slot (coordinator's call).

`galleryUrl` is `''` for all four: no official
`tcg.pokemon.com/en-us/galleries/<slug>/` URL could be verified from
search indexing on 2027-01-01, so none was guessed.

All four sets: **100% TCGplayer image coverage, 0 unmatched,
0 unmapped rarities, 0 cards missing category/types/hp/stage**,
spot-checked image URLs all HEAD 200, pack art visually confirmed
as the real sealed booster. No reverse-holo duplicates (reverse
printings are not separate products in these TCGCSV groups).

## slotRarity mapping (all four sets)

`rarity` field = `slotRarity` (clean pool name). From TCGdex rarity:

| TCGdex rarity | slotRarity |
|---|---|
| Common / Uncommon / Rare / Holo Rare | same |
| Holo Rare V | Pokémon V |
| Holo Rare VMAX | VMAX |
| Holo Rare VSTAR | VSTAR |
| Ultra Rare | Full Art, except documented alt-art numbers → Alternate Art |
| Secret Rare | Rainbow Rare, except alt-art VMAX numbers → Alternate Art, gold numbers → Secret Rare |
| Trainer Gallery subset | Trainer Gallery (all TG01–TG30) |
| Classic Collection subset | Classic Collection (all 25) |

Alt-art/gold number lists are explicit in the seed script and the
resulting pool counts are asserted against TCGplayer's published
subrarity counts. Pooling caveats for pack config (measured rates
differ inside these pools, so a single uniform pool distorts
specific-card odds): **Alternate Art** mixes alt-art V and the
rarer alt-art VMAX (Evolving Skies 11 + 6, Fusion Strike 5 + 4);
**Trainer Gallery** mixes non-V TG (12) with V/VMAX/Trainer TG (18);
**Full Art** mixes Full Art V and Full Art Trainer. Sub-rates are
given per set below so the coordinator can split pools later if
desired; the seed data itself uses the single labels above.

Standard SWSH pack structure (Evolving Skies / Fusion Strike /
Brilliant Stars): 5 Common, 3 Uncommon, 1 reverse-holo slot
(Common/Uncommon/Rare/Holo Rare pool — in Brilliant Stars a Trainer
Gallery card can replace it), 1 rare slot (Rare/Holo Rare or a hit
below), plus Basic Energy. Odds below are per-pack % for any card
of that tier, in the rare slot unless noted. The Pokémon Company
does not publish pull rates; measured ≠ official. Where a study
gives no Rare vs Holo Rare split of the rare-slot remainder, a
per-card-equal split by pool size is a modeling assumption, not a
measurement.

---

## Evolving Skies (`evolving-skies`)

- TCGdex `swsh7`, release 2021-08-27, official 203, total **237**.
- TCGCSV group 2848 `SWSH07: Evolving Skies` (EVS), publishedOn 2021-08-27, 288 products.
- Cards in file: 237 base + 8 energy = **245**.
- slotRarity counts: Common 42, Uncommon 51, Rare 19, Holo Rare 20,
  Pokémon V 18, VMAX 15, Full Art 27 (22 V + 5 Trainer),
  Alternate Art 17 (11 V: 167, 175, 180, 182, 184, 186, 189, 192,
  194, 196, 198; 6 VMAX: 205, 209, 212, 215, 218, 220),
  Rainbow Rare 16, Secret Rare (gold) 12 (226–237, incl. gold
  Lightning/Darkness/Metal Energy — set cards, distinct from the
  appended Basic Energy).
- Images: 237/237 TCGplayer (100%), unmatched: none.
- Pack art: `public/pack-evolving-skies.jpg` from TCGplayer product
  244337 "Evolving Skies Booster Pack", JPEG 546×1000, 122,860 bytes
  (Sylveon pack, visually confirmed).
- Odds — TCGplayer Authentication Center, **>8,000 packs** opened
  Aug 2021, article republished 2024 ("Pokémon TCG: Evolving Skies
  Pull Rates"), measured:
  - Pokémon V 10.56 (±0.65), VMAX 5.60 (±0.48), Full Art 2.78
    (±0.35), Alt-Art V 1.10 (±0.22), Alt-Art VMAX 0.30 (±0.12),
    Rainbow Rare 0.84 (±0.19), Gold Secret Rare 0.91 (±0.20).
  - Combined Alternate Art pool = 1.40. Rare/Holo Rare remainder
    of the rare slot = 77.91 (split not measured).
  - Sources: https://www.tcgplayer.com/content/article/Pokemon-TCG-Evolving-Skies-Pull-Rates/6a743d7b-e5ee-4fd6-9d18-64a636990e8c/ ·
    https://www.tcgsetprices.com/pokemon/sets/evolving-skies/pull-rates/

## Celebrations (`celebrations`)

- TCGdex `cel25` (25) + `cel25cc` Classic Collection (25), release
  2021-10-08, official 25 + 25, total **50**.
- TCGCSV groups 2867 `Celebrations` (CEL, 76 products) and 2931
  `Celebrations: Classic Collection` (CCC, 25 products),
  publishedOn 2021-10-08.
- Cards in file: 25 main + 25 Classic Collection + 8 energy = **58**.
- slotRarity counts: Rare 12, Holo Rare 5, Pokémon V 4, VMAX 2,
  Full Art 1 (024 Professor's Research [Professor Oak]),
  Secret Rare 1 (025 Mew, gold), Classic Collection 25.
  Every main-set card is holofoil; Rare vs Holo Rare pools are kept
  separate because their per-card pull rates differ (~21% vs ~12%
  per pack in the count below). TCGplayer files all 17 as Holo Rare.
- Classic Collection localIds are TCGdex `CC001`–`CC025`; the cards
  keep their original printed numbers, matched by unique name:
  CC001 Blastoise 2/102, CC002 Charizard 4/102, CC003 Venusaur
  15/102, CC004 Imposter Professor Oak 73/102, CC005 Dark Gyarados
  8/82, CC006 Here Comes Team Rocket! 15/82, CC007 Rocket's Zapdos
  15/132, CC008 _____'s Pikachu 24/53, CC009 Cleffa 20/111,
  CC010 Shining Magikarp 66/64, CC011 Team Magma's Groudon 9/95,
  CC012 Rocket's Admin. 86/109, CC013 Mew ex 88/92, CC014 Gardevoir
  ex 93/101, CC015 Umbreon ☆ 17/17, CC016 Claydol 15/106, CC017
  Luxray GL LV.X 109/111, CC018 Garchomp C LV.X 145/147, CC019
  Donphan 107/123, CC020 Reshiram 113/114, CC021 Zekrom 114/114,
  CC022 Mewtwo EX 54/99, CC023 Xerneas EX 97/146, CC024 M Rayquaza
  EX 76/108, CC025 Tapu Lele GX 60/145.
- Images: 50/50 TCGplayer (100%), unmatched: none. (TCGdex has no
  image for the Classic Collection or 025 Mew; imageLow falls back
  to the TCGplayer image there.)
- Pack art: `public/pack-celebrations.jpg` from TCGplayer product
  248577 "Celebrations Booster Pack", JPEG 559×1000, 92,337 bytes
  (25th-anniversary Pikachu pack, "4 ADDITIONAL GAME CARDS",
  visually confirmed).
- Pack structure: **4 cards, all foil, no Energy, no commons**;
  packs were only sold inside Celebrations products (no booster
  box). A Classic Collection card replaces a main-set card in
  roughly 2 of 5 packs (below) — it is not guaranteed.
- Odds — **no TCGplayer study.** Best counted sample: DigitalTQ,
  **541 packs** (compiled from own + third-party pulls, published
  2022-01-11, with its own accuracy disclaimer), community-measured:
  - Classic Collection 40.1% (217/541, ~1 in 2.5 packs; specific
    card ~1 in 62), Pokémon V ~25% any (~0.27 cards/pack), VMAX
    ~9% (1 in 11), Full Art 3.8% (1 in 26), Secret Rare Mew 0.37%
    (2/541 — very noisy; other derivations put it ~0.2–0.6%).
  - Per-card marginals in that sample: each Rare-pool card
    ~20–24%/pack (pool ≈ 2.58 cards/pack), each Holo Rare-pool
    card ~10–13%/pack (pool ≈ 0.60/pack).
  - One slot model fitted to those marginals (**derived estimate,
    not an observed slot layout**): 2× Rare guaranteed; slot 3 =
    Rare 58 / Holo Rare 11 / Pokémon V 18 / VMAX 9 / Full Art 3.8 /
    Secret Rare 0.2; slot 4 = Classic Collection 40 / Holo Rare 51 /
    Pokémon V 9. Coordinator may prefer a simpler approximation;
    label oddsStatus accordingly (not TCGplayer-measured).
  - Sources: https://www.digitaltq.com/celebrations-booster-pull-rates-pokemon-tcg ·
    https://bulbapedia.bulbagarden.net/wiki/Celebrations

## Fusion Strike (`fusion-strike`)

- TCGdex `swsh8`, release 2021-11-12, official 264, total **284**.
- TCGCSV group 2906 `SWSH08: Fusion Strike` (FST), publishedOn 2021-11-12, 329 products.
- Cards in file: 284 base + 8 energy = **292**.
- slotRarity counts: Common 89, Uncommon 83, Rare 32, Holo Rare 13,
  Pokémon V 19, VMAX 8, Full Art 15 (8 V + 7 Trainer),
  Alternate Art 9 (5 V: 245, 251, 252, 255, 257; 4 VMAX: 266, 269,
  270, 271), Rainbow Rare 11, Secret Rare (gold) 5 (280–284, incl.
  gold Grass/Fire Energy).
- Images: 284/284 TCGplayer (100%), unmatched: none.
- Pack art: `public/pack-fusion-strike.jpg` from TCGplayer product
  247646 "Fusion Strike Booster Pack", JPEG 546×1000, 117,945 bytes
  (Mew pack, visually confirmed).
- Odds — TCGplayer Authentication Center, **>4,000 packs**,
  infographic published 2022-02-09, measured (rounded 1-in-N in the
  original; % are reciprocals):
  - VMAX 3.33 (1 in 30), Full Art V 1.72 (1 in 58), Full Art
    Trainer 1.56 (1 in 64), Alt-Art V 0.56 (1 in 180), Alt-Art
    VMAX 0.30 (1 in 332), Rainbow Rare 0.79 (1 in 127), Gold
    Secret Rare 0.83 (1 in 120).
  - Combined Full Art pool = 3.28, combined Alternate Art = 0.86.
  - **Pokémon V was not measured** in that study. Secondary
    estimates: ~11.1 (1 in 9, labeled estimated) to ~9.1 (1 in 11,
    community reconstruction). Rare/Holo Rare remainder ≈ 79.8–81.8
    depending on the V estimate; split not measured.
  - Sources: https://tcg1.net/pull-rates/fusion-strike/ ·
    https://www.poke-life.com/sets/fusion-strike/ ·
    https://redbluetcg.com/set/fusion-strike

## Brilliant Stars (`brilliant-stars`)

- TCGdex `swsh9` (186) + `swsh9tg` Trainer Gallery (30), release
  2022-02-25, official 172 + TG30, total **216**.
- TCGCSV groups 2948 `SWSH09: Brilliant Stars` (BRS, 235 products)
  and 3020 `SWSH09: Brilliant Stars Trainer Gallery` (BRS:TG,
  30 products), publishedOn 2022-02-25.
- Cards in file: 186 main + 30 Trainer Gallery + 8 energy = **224**.
- slotRarity counts: Common 42, Uncommon 46, Rare 26, Holo Rare 10,
  Pokémon V 20, VMAX 3, VSTAR 4, Full Art 17 (11 V + 6 Trainer),
  Alternate Art 4 (154, 156, 162, 166; no alt-art VMAX/VSTAR),
  Rainbow Rare 8, Secret Rare (gold) 6 (181–186),
  Trainer Gallery 30 (TG01–TG30, incl. gold TG29/TG30 — pooled as
  Trainer Gallery per spec).
- Images: 216/216 TCGplayer (100%), unmatched: none. (TCGdex has
  no Trainer Gallery images; imageLow = TCGplayer image there.)
  The 8 unnumbered "(2022 Unnumbered)" Basic Energy products in the
  main group are not set cards and were excluded.
- Pack art: `public/pack-brilliant-stars.jpg` from TCGplayer
  product 256124 "Brilliant Stars Booster Pack", JPEG 546×1000,
  114,665 bytes (Arceus pack, visually confirmed).
- Odds — TCGplayer Authentication Center, **>10,000 packs**,
  published 2022-05-12, measured for these tiers only:
  - Trainer Gallery non-V (TG01–TG12) 12.50 (1 in 8), Trainer
    Gallery V/VMAX/Trainer (TG13–TG30) 5.56 (1 in 18) — combined
    Trainer Gallery pool = 18.06% of packs, replacing the
    reverse-holo slot; Full Art Trainer 1.85 (1 in 54), Rainbow
    Rare 1.96 (1 in 51), Gold Secret Rare 1.09 (1 in 92).
  - **Not measured by TCGplayer:** Pokémon V, VMAX, VSTAR, Full Art
    V, Alternate Art. Community count (DigitalTQ, 1,004 packs) /
    secondary estimates: Pokémon V ~13.3–14.9 (1 in 7.5–6.7),
    VMAX ~1.89 (1 in 53), VSTAR ~1.89 (1 in 53), Full Art V ~2.44
    (1 in 41, estimate), Alternate Art ~0.76–0.82 (1 in 132–122,
    estimate). Combined Full Art pool ≈ 4.29. Rare/Holo Rare
    remainder of the rare slot ≈ 72; split not measured.
  - Conflict to be aware of: the 1,004-pack community count implies
    a lower Trainer Gallery rate (~1 in 8.5 for any TG) and Rainbow
    ~1 in 78, vs TCGplayer's 10,000-pack figures above. Prefer the
    TCGplayer numbers for the tiers it measured; label the rest
    community/estimated.
  - Sources: https://tcg1.net/pull-rates/brilliant-stars/ ·
    https://www.poke-life.com/sets/brilliant-stars/ ·
    https://evolvault.com/pages/brilliant-stars-card-list

---

## Files

- `lib/data/swsh/evolving-skies.json` (245 cards incl. energy)
- `lib/data/swsh/celebrations.json` (58)
- `lib/data/swsh/fusion-strike.json` (292)
- `lib/data/swsh/brilliant-stars.json` (224)
- `public/pack-evolving-skies.jpg`, `public/pack-celebrations.jpg`,
  `public/pack-fusion-strike.jpg`, `public/pack-brilliant-stars.jpg`
- `scripts/seed-swsh-group-c.mjs` (rerunnable; regenerates all of the above)
- This notes file. No shared app code touched, nothing deployed.
