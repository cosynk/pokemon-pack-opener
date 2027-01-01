# Scarlet & Violet group C — seed notes

Seeded 2027-01-01 by `scripts/seed-sv-group-c.mjs` (adapted from
`scripts/seed-mega-sets.mjs`). Metadata: TCGdex exact-name match.
Images/pack art: TCGCSV (TCGplayer catalog mirror, UA header),
matched by printed number + name cross-check, zero guessed.
Each set also gets the 8 auto-added Basic Energy
(`<setId>-energy-<type>`, SVE TCGplayer products 475425–475432),
so file card counts = base (+ variants) + 8.

`galleryUrl` is `''` for all four: no official
`tcg.pokemon.com/en-us/galleries/<slug>/` URL could be verified from
search indexing (the site soft-200s), so none was guessed.

All four sets: **100% TCGplayer image coverage, 0 unmatched,
0 rarity disagreements TCGdex vs TCGplayer, 0 unmapped rarities,
0 cards missing category/types/hp/stage**, spot-checked image URLs
all HEAD 200. Rarities canonicalized to: Common, Uncommon, Rare,
Double Rare, Ultra Rare, Illustration Rare, Special Illustration
Rare, Hyper Rare, ACE SPEC Rare (plus Prismatic pattern slotRarities).

Odds below are per-pack percentages for any card of that rarity.
The Pokémon Company does not publish pull rates; measured ≠ official.

---

## Shrouded Fable (`shrouded-fable`)

- TCGdex `sv06.5`, release 2024-08-02, official 64, total **99** (matches known 99).
- TCGCSV group 23529 `SV: Shrouded Fable` (SFA), publishedOn 2024-08-02, 139 products.
- Cards in file: 99 base + 8 energy = **107**.
- Rarity counts: Common 28, Uncommon 20, Rare 7, Double Rare 6,
  ACE SPEC Rare 3, Illustration Rare 15, Ultra Rare 10,
  Special Illustration Rare 5, Hyper Rare 5.
- Images: 99/99 TCGplayer (100%), unmatched: none.
- Pack art: `public/pack-shrouded-fable.jpg` from TCGplayer product
  552997 "Shrouded Fable Booster Pack", JPEG 546×1000, 99,582 bytes
  (visually confirmed sealed booster pack).
- Anomalies:
  - TCGCSV group also contains 8 pack Basic Energy products with
    Number `"1"`–`"8"` (no denominator; products 562152, 562154,
    562155, 562157–562160, 563014, incl. two "(Reverse Holofoil)").
    These are not set cards; excluded and reported by the script.
    (Numbered `x/064` products = exactly 99.)
  - 098/064 Basic Darkness Energy and 099/064 Basic Metal Energy are
    Hyper Rare set cards, distinct from the auto-added energy slot.
- Odds — **no TCGplayer study exists for this set.** Cardboard Alpha
  states "Nobody has published a pull-rate study of Shrouded Fable"
  (its rates are era estimates), and a PokéBeach forum thread notes
  TCGplayer didn't do a pull-rate article for it. Best measured
  sample found: Danny Phantump (Pokémon Colosseum store) 1,008-pack
  opening, via Poké Life (checked 2026-11-13), counts in parentheses:
  - Double Rare 16.87% (170/1,008), ACE SPEC Rare 5.75% (58),
    Illustration Rare 8.13% (82), Ultra Rare 7.14% (72),
    Special Illustration Rare 1.49% (15), Hyper Rare 0.69% (7).
  - Treat as community-measured, small sample — SIR/HR especially
    noisy (Poké Life 95% ranges: SIR 0.87–2.38%, HR 0.31–1.36%).
    Era-estimate aggregators put SIR lower (~1.1–1.2%, ~1 in 87–88)
    and ACE SPEC ~5.0%; the 1,008-pack SIR rate is the outlier.
    Label accordingly; do not present as TCGplayer-measured.
  - Sources: https://www.poke-life.com/sets/shrouded-fable/ ·
    https://cardboardalpha.com/pokemon/shrouded-fable/hits

## Stellar Crown (`stellar-crown`)

- TCGdex `sv07`, release 2024-09-13, official 142, total **175** (matches known 175).
- TCGCSV group 23537 `SV07: Stellar Crown` (SCR), publishedOn 2024-09-13, 212 products.
- Cards in file: 175 base + 8 energy = **183**.
- Rarity counts: Common 71, Uncommon 39, Rare 15, Double Rare 14,
  ACE SPEC Rare 3, Illustration Rare 13, Ultra Rare 11,
  Special Illustration Rare 6, Hyper Rare 3.
- Images: 175/175 TCGplayer (100%), unmatched: none.
- Pack art: `public/pack-stellar-crown.jpg` from TCGplayer product
  557331 "Stellar Crown Booster Pack", JPEG 546×1000, 121,914 bytes.
- Anomalies: none. Numbered products = exactly 175.
- Odds — TCGplayer Authentication Center, **>8,000 packs**,
  published 2024-09-13 ("Pokémon TCG: Stellar Crown Pull Rates"):
  - Double Rare 16.90, Illustration Rare 7.79, Ultra Rare 6.75,
    ACE SPEC Rare 4.94, Special Illustration Rare 1.11,
    Hyper Rare 0.73.
  - Corroborated across multiple secondary summaries of the study.
  - Sources: https://www.tcgsetprices.com/pokemon/sets/stellar-crown/pull-rates/ ·
    https://pullrates.com/set/stellar-crown ·
    https://tcgenius.gg/answers/pokemon-stellar-crown-pull-rates

## Surging Sparks (`surging-sparks`)

- TCGdex `sv08`, release 2024-11-08, official 191, total **252** (matches known 252).
- TCGCSV group 23651 `SV08: Surging Sparks` (SSP), publishedOn 2024-11-08, 289 products.
- Cards in file: 252 base + 8 energy = **260**.
- Rarity counts: Common 88, Uncommon 61, Rare 16, Double Rare 18,
  ACE SPEC Rare 8, Illustration Rare 23, Ultra Rare 21,
  Special Illustration Rare 11, Hyper Rare 6.
- Images: 252/252 TCGplayer (100%), unmatched: none.
- Pack art: `public/pack-surging-sparks.jpg` from TCGplayer product
  565604 "Surging Sparks Booster Pack", JPEG 546×1000, 107,904 bytes.
- Anomalies: none. Numbered products = exactly 252.
- Odds (given, TCGplayer >8,000 packs, 2024-11-08):
  Double Rare 16.94, Illustration Rare 7.67, Ultra Rare 6.74,
  ACE SPEC Rare 5.03, Special Illustration Rare 1.15, Hyper Rare 0.53.

## Prismatic Evolutions (`prismatic-evolutions`)

- TCGdex `sv08.5`, release 2025-01-17, official 131, total **180** (matches known 180).
- TCGCSV group 23821 `SV: Prismatic Evolutions` (PRE), publishedOn 2025-01-17, 397 products.
- Cards in file: 180 base + **167 pattern variants** + 8 energy = **355**.
- Base rarity counts: Common 46, Uncommon 33, Rare 21,
  Double Rare 25, ACE SPEC Rare **6**, Ultra Rare 12,
  **Illustration Rare 0 (none in set, confirmed)**,
  Special Illustration Rare 32, Hyper Rare 5.
- Images: base 180/180 and variants 167/167 TCGplayer (100%),
  unmatched: none. Numbered products = 347 = 180 + 100 + 67 exactly.
- Pack art: `public/pack-prismatic-evolutions.jpg` from TCGplayer
  product 593294 "Prismatic Evolutions Booster Pack", JPEG 546×1000,
  120,413 bytes (visually confirmed sealed booster pack).
- Pattern variants (verified from catalog, matches prep):
  - **100 Poké Ball Pattern** = every Common/Uncommon/Rare base card
    (46 C + 33 U + 21 R; i.e. all main-set cards excluding Pokémon ex
    and ACE SPEC, incl. Trainers).
  - **67 Master Ball Pattern** = subset of those (33 C + 13 U + 21 R;
    regular Pokémon only, no Trainers — per PokéBeach set guide).
  - ACE SPEC cards (116 Max Rod, 117 Maximum Belt, 119 Prime Catcher,
    128 Scoop Up Cyclone, 129 Sparkling Crystal, 131 Treasure Tracker)
    have **no** pattern variants.
  - Variant shape: `id = <baseId>-poke-ball` / `-master-ball`,
    `name = <base name> (Poké Ball Pattern)` / `(Master Ball Pattern)`,
    `slotRarity` = pattern label, `rarity` = base rarity,
    `localId` = base localId, own TCGplayer image (also `imageLow`,
    since TCGdex has no variant image), metadata copied from base.
    Variants are interleaved in the cards array right after their
    base card (base, Poké Ball, Master Ball).
  - Spelling note: TCGplayer product names use "(Poke Ball Pattern)"
    without the accent; output names/slotRarity use "Poké Ball Pattern".
  - Normal (non-pattern) reverse holos are not separate cards, same
    as other sets; PokéBeach counts 108 normal reverse holos
    (100 C/U/R + 8 Basic Energy).
- Odds (given, TCGplayer >1,200 packs, 2025-01-17):
  Poké Ball Pattern 33.10, Double Rare 16.51, Ultra Rare 7.46,
  ACE SPEC Rare 4.68, Master Ball Pattern 4.92,
  Special Illustration Rare 2.22, Hyper Rare 0.56.
  Note TCGplayer's own caveat: because SIRs cluster in
  demigod/god packs, 2.22% is SIRs-per-pack on average, not the
  % of packs containing ≥1 SIR.
- Pack slots (per PokéBeach set guide, corroborated by TCGplayer
  article summaries): two reverse-holo slots. **First reverse slot:**
  normal reverse holo, Poké Ball Pattern, or ACE SPEC Rare.
  **Second reverse slot:** normal reverse holo, Master Ball Pattern,
  Special Illustration Rare, or Hyper Rare. Rare slot: Rare /
  Double Rare / Ultra Rare. So Poké Ball + Master Ball can co-occur
  in one pack; ACE SPEC and Poké Ball cannot.
  (One simulator site puts ACE SPEC in the second slot; PokéBeach +
  TCGplayer-derived sources agree on first — follow those.)
  Source: https://www.pokebeach.com/2025/01/prismatic-evolutions-set-guide-full-card-list-secret-rares-cut-cards-products-and-more
- God / demigod packs (rates unmeasured; TCGplayer opened 0 god packs
  and suspected ~2 demigod packs in its >1,200-pack sample, so no
  trustworthy rate — do not invent one):
  - **God pack (full 10-card composition, TCGplayer):** Master Ball
    Eevee 074/131 (`sv08.5-074-master-ball`) + all nine Eevee-family
    SIRs: Leafeon ex 144, Flareon ex 146, Vaporeon ex 149,
    Glaceon ex 150, Jolteon ex 153, Espeon ex 155, Sylveon ex 156,
    Umbreon ex 161, Eevee ex 167 (ids `sv08.5-144` etc.).
    Plus the usual Basic Energy slot.
  - **Demigod pack:** TCGplayer defines it only as **3 SIR cards,
    any three from the set** — it does not specify the other 7 cards.
    Secondary sources conflict on the remainder: one claims
    3 SIR + 7 Poké Ball reverse holos; the Japanese Terastal
    Festival ex version is reported as 3 Eeveelution SARs + 7 reverse
    holos (and its god pack as a common + 9 SARs, unlike English).
    English demigod remainder is **unverified** — if implemented,
    3 random SIRs + normal pack fill is the defensible reading;
    flag the 7× Poké Ball claim as unconfirmed.
  - A "Master Ball god pack" (3 Eeveelution Master Ball + 7 Poké Ball)
    is claimed by a single secondary source (card-binder.com), not by
    TCGplayer/PokéBeach; treat as unverified.
  - Sources: https://www.tcgplayer.com/content/article/Pokemon-TCG-Prismatic-Evolutions-Pull-Rates/d94889ea-f76a-4a13-b74d-5b0b071220a7/ ·
    https://card-binder.com/pages/pokemon-god-pack-sets ·
    https://www.tabletopmeta.com/blog/pokemon-god-pack

---

## Files

- `lib/data/sv/shrouded-fable.json` (107 cards incl. energy)
- `lib/data/sv/stellar-crown.json` (183)
- `lib/data/sv/surging-sparks.json` (260)
- `lib/data/sv/prismatic-evolutions.json` (355)
- `public/pack-shrouded-fable.jpg`, `public/pack-stellar-crown.jpg`,
  `public/pack-surging-sparks.jpg`, `public/pack-prismatic-evolutions.jpg`
- `scripts/seed-sv-group-c.mjs` (rerunnable; regenerates all of the above)
- This notes file. No shared app code touched, nothing deployed.
