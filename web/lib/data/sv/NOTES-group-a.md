# Scarlet & Violet group A — seed notes

Sets: Scarlet & Violet (base), Paldea Evolved, Obsidian Flames, 151.
Seeded 2027-01-01 by `scripts/seed-sv-group-a.mjs` (adapted from
`scripts/seed-mega-sets.mjs`; coordinator to consolidate into
`seed-sv-sets.mjs` — the SETS config table at the top of the group
script is the part to merge). No shared app code was edited, nothing
deployed.

Method (Mega pattern): card metadata from TCGdex (exact set-name
match), images + pack art from TCGCSV/TCGplayer catalog (group by
exact name after the `SVxx:`/`SV:` prefix, cards matched by printed
number with a name cross-check, zero guessed), 8 Basic Energy
auto-added from the same MEE products as the Mega sets
(656263–656270, ids `<setId>-energy-<type>`, slotRarity
`Basic Energy`).

**Headline: 100% TCGplayer image coverage on all four sets, no
unmatched cards, no unmapped TCGdex rarities, no TCGdex-vs-TCGplayer
rarity disagreements, no missing category/types/hp/stage metadata.**
ACE SPEC Rare: **absent from all four sets** (0 cards each; it
debuted later in the SV era) — it is still in the script's canonical
rarity map for consolidation.

Set ids checked against existing data (`lib/data/sets.json`,
`lib/data/mega/`, and the other SV groups landing in parallel):
no clash. `scarlet-violet-151` used for 151 (not bare `151`).

## Shared notes

- **SV-era standard Basic Energy exists as distinct products** in
  TCGCSV group 24382 `SVE: Scarlet & Violet Energies` (40 products):
  `Basic <Type> Energy - 001`…`- 008` = products 475425–475432
  (Grass 475425, Fire 475426, Water 475427, Lightning 475428,
  Psychic 475429, Fighting 475430, Darkness 475431, Metal 475432;
  printed SVE numbers 001–008, TCGplayer rarity Common). Later
  printings also exist there (009–016, 017–024, plus Cracked Ice
  Holo variants of 009–016). Per instructions these were **not**
  used; the MEE energies (656263–656270) are used for consistency
  with the Mega sets. Disclosed here in case the coordinator prefers
  era-correct energy art.
- **Hyper Rare Basic Energy cards sit inside each TCGdex set list**
  (they are real numbered secret rares, kept as Hyper Rare):
  SV base 257 Basic Lightning Energy + 258 Basic Fighting Energy;
  Paldea Evolved 278 Basic Grass Energy + 279 Basic Water Energy;
  Obsidian Flames 230 Basic Fire Energy; 151 207 Basic Psychic
  Energy. These are separate from the 8 auto-added Basic Energy.
- **galleryUrl**: only Paldea Evolved verified —
  `https://tcg.pokemon.com/en-us/galleries/paldea-evolved/`, reached
  via the "See card gallery" link on its search-indexed official
  expansion page (`https://tcg.pokemon.com/en-us/expansions/paldea-evolved/`).
  Scarlet & Violet base, Obsidian Flames, and 151 galleries were not
  search-indexed and not verifiable that way on 2027-01-01, so their
  `galleryUrl` is `''` (not guessed from the URL pattern).
- Odds below are TCGplayer Authentication Center measured studies
  (per-pack %, 95% CI). The Pokémon Company publishes no official
  pull rates. Slot placement per the articles: Double Rare / Ultra
  Rare in the Rare slot; Illustration Rare / Special Illustration
  Rare / Hyper Rare in the second Reverse Holo slot.

---

## Scarlet & Violet (base) — `scarlet-violet`

- TCGdex: id `sv01`, name `Scarlet & Violet` (exact match),
  releaseDate **2023-03-31** (verified via TCGdex; TCGCSV
  publishedOn agrees).
- TCGCSV: group **22873** `SV01: Scarlet & Violet Base Set`
  (note: group suffix is "Scarlet & Violet Base Set", not the
  TCGdex name), 304 products.
- Cards: **258** generated = known set size 258 (official 198 +
  60 secret), +8 Basic Energy = **266** in JSON.
- Rarity counts: Common 105, Uncommon 60, Rare 21, Double Rare 12,
  Illustration Rare 24, Ultra Rare 20, Special Illustration Rare 10,
  Hyper Rare 6. ACE SPEC Rare: 0.
- Image coverage: TCGplayer **258/258 (100%)**, fallback-only 0,
  none 0. Unmatched: none.
- Pack art: `public/pack-scarlet-violet.jpg` — "Scarlet & Violet
  Booster Pack" (product **476451**, plain pack, not sleeved),
  jpeg 546x1000, 107,804 bytes. Visually verified.
- Odds study: TCGplayer, "Pokémon TCG: Scarlet & Violet Pull
  Rates", prepared for the 2023-03-31 release, **>8,000 packs**:
  https://www.tcgplayer.com/content/article/robot/a7702fce-dd64-4a58-beb1-0f871c853215/
  - Double Rare 13.76% ±0.73 (1 in 7)
  - Ultra Rare 6.57% ±0.52 (1 in 15)
  - Illustration Rare 7.67% ±0.56 (1 in 13)
  - Special Illustration Rare 3.15% ±0.37 (1 in 32)
  - Hyper Rare 1.85% ±0.28 (1 in 54)
- Anomalies: the TCGplayer article's SIR section text says "12
  Special Illustration Rare cards" but the set has 10 (its own
  secret-rare math, 20 UR + 24 IR + 10 SIR + 6 HR = 60, uses 10);
  rates unaffected. Energy-category cards in set list: 257/258
  Hyper Rare Basic Energy (above). No promo numbering in TCGdex
  list (001–258 contiguous).

## Paldea Evolved — `paldea-evolved`

- TCGdex: id `sv02`, name `Paldea Evolved`, releaseDate
  **2023-06-09** (verified; TCGCSV publishedOn agrees).
- TCGCSV: group **23120** `SV02: Paldea Evolved`, 315 products.
- Cards: **279** = known set size 279 (official 193 + 86 secret),
  +8 Basic Energy = **287** in JSON.
- Rarity counts: Common 81, Uncommon 70, Rare 25, Double Rare 17,
  Illustration Rare 36, Ultra Rare 26, Special Illustration Rare 15,
  Hyper Rare 9. ACE SPEC Rare: 0.
- Image coverage: TCGplayer **279/279 (100%)**, fallback-only 0,
  none 0. Unmatched: none.
- Pack art: `public/pack-paldea-evolved.jpg` — "Paldea Evolved
  Booster Pack" (product **493976**, plain pack), jpeg 546x1000,
  104,498 bytes. Visually verified.
- galleryUrl: verified (see Shared notes).
- Odds study: TCGplayer, "Pokémon TCG: Paldea Evolved Pull Rates",
  2023-06-09, **>8,000 packs**:
  https://www.tcgplayer.com/content/article/Pok%C3%A9mon-TCG-Paldea-Evolved-Pull-Rates/1b7d3e70-9542-4a50-8692-1661e2316521/
  - Double Rare 13.72% ±0.73 (1 in 7)
  - Ultra Rare 6.64% ±0.53 (1 in 15)
  - Illustration Rare 7.70% ±0.56 (1 in 13)
  - Special Illustration Rare 3.17% ±0.37 (1 in 32)
  - Hyper Rare 1.76% ±0.28 (1 in 57)
- Anomalies: Energy-category cards in set list (6): special
  energies 190 Jet Energy, 191 Luminous Energy, 192 Reversal
  Energy, 193 Therapeutic Energy (all Uncommon), plus 278/279
  Hyper Rare Basic Energy. No promo numbering (001–279 contiguous).

## Obsidian Flames — `obsidian-flames`

- TCGdex: id `sv03`, name `Obsidian Flames`, releaseDate
  **2023-08-11** (verified; TCGCSV publishedOn agrees).
- TCGCSV: group **23228** `SV03: Obsidian Flames`, 264 products.
- Cards: **230** = known set size 230 (official 197 + 33 secret),
  +8 Basic Energy = **238** in JSON.
- Rarity counts: Common 92, Uncommon 74, Rare 10, Double Rare 21,
  Illustration Rare 12, Ultra Rare 12, Special Illustration Rare 6,
  Hyper Rare 3. ACE SPEC Rare: 0.
- Image coverage: TCGplayer **230/230 (100%)**, fallback-only 0,
  none 0. Unmatched: none. (First pass had 5 name mismatches —
  TCGplayer names "Finizen 60/197", "Finizen 061/197",
  "Tadbulb 074/197", "Tadbulb 075/197", "Tadbulb 076/197" carry a
  bare printed-number suffix with no dash; the script's name
  normalization now strips that suffix form too, same as the Mega
  script's " - 001/132" form. Number + name then match exactly.)
- Pack art: `public/pack-obsidian-flames.jpg` — "Obsidian Flames
  Booster Pack" (product **501256**, plain pack), jpeg 562x1000,
  122,576 bytes. Visually verified.
- Odds study: TCGplayer, "Pokémon TCG: Obsidian Flames Pull
  Rates", prepared for the 2023-08-11 release, **>8,000 packs**:
  https://www.tcgplayer.com/content/article/Pok%C3%A9mon-TCG-Obsidian-Flames-Pull-Rates/e2a66999-a7b5-4621-9765-c9a132e04bd2/
  - Double Rare 13.61% ±0.72 (1 in 7)
  - Ultra Rare 6.63% ±0.52 (1 in 15)
  - Illustration Rare 7.60% ±0.56 (1 in 13)
  - Special Illustration Rare 3.13% ±0.37 (1 in 32)
  - Hyper Rare 1.92% ±0.29 (1 in 52)
- Anomalies: Energy-category card in set list: 230 Basic Fire
  Energy (Hyper Rare) only. No promo numbering (001–230 contiguous).

## 151 — `scarlet-violet-151`

- Display name in JSON: `151` (TCGdex name). TCGdex: id `sv03.5`,
  name `151`, releaseDate **2023-09-22** (verified; TCGCSV
  publishedOn agrees).
- TCGCSV: group **23237** `SV: Scarlet & Violet 151` (note: no
  set-number prefix, suffix is "Scarlet & Violet 151"), 249
  products.
- Cards: **207** = known set size 207 (official 165 + 42 secret),
  +8 Basic Energy +8 Cosmos Energy = **223** in JSON.
- Rarity counts: Common 66, Uncommon 62, Rare 25, Double Rare 12,
  Illustration Rare 16, Ultra Rare 16, Special Illustration Rare 7,
  Hyper Rare 3. ACE SPEC Rare: 0.
- Image coverage: TCGplayer **207/207 (100%)**, fallback-only 0,
  none 0. Unmatched: none.
- Pack art: `public/pack-scarlet-violet-151.jpg` — "151 Booster
  Pack" (product **504467**, plain pack; 151 had no sleeved/box
  booster product in the group — packs were sold inside
  collections/ETBs/bundles), jpeg 553x1000, 82,524 bytes. Visually
  verified (Mew artwork).
- **Cosmos Holofoil Energy — exactly what was found:** the 8 Cosmos
  foil Basic Energy are **not** in the 151 TCGCSV group. They exist
  as distinct products in group 24382 `SVE: Scarlet & Violet
  Energies`, named `Basic <Type> Energy (Cosmos Holo)`, printed SVE
  numbers 001–008, TCGplayer rarity "Common":
  Grass 517177, Fire 517178, Water 517179, Lightning 517180,
  Psychic 517181, Fighting 517182, Darkness 517183, Metal 517184.
  All 8 included as separate cards: ids
  `scarlet-violet-151-cosmos-energy-<type>`, name copied from
  TCGplayer (e.g. "Basic Grass Energy (Cosmos Holo)"),
  rarity/slotRarity `Cosmos Energy`, localId `''` (like the
  auto-added Basic Energy; their printed SVE numbers are recorded
  here, not in localId, to avoid colliding with 151's own
  numbering). All 8 image URLs HEAD-checked 200.
- Odds (given by coordinator, confirmed against the article):
  TCGplayer, "Pokémon TCG: Scarlet & Violet—151 Pull Rates",
  2023-09-22, **>1,500 packs**:
  https://www.tcgplayer.com/content/article/Pokemon-TCG-Scarlet-Violet-151-Pull-Rates/b237df74-fbb0-40d0-9e13-d69ee6e804d9/
  - Double Rare 13.28% ±1.57 (1 in 8)
  - Ultra Rare 6.44% ±1.13 (1 in 16)
  - Illustration Rare 8.50% ±1.29 (1 in 12)
  - Special Illustration Rare 3.11% ±0.80 (1 in 32)
  - Hyper Rare 1.94% ±0.64 (1 in 51)
  - Cosmos ("Foil") Energy 24.83% ±2.00 (1 in 4) — Energy slot;
    the other ~75.17% of packs get a plain Basic Energy there.
- **God pack findings (English 151 = "demigod pack", NOT a full
  pack):** a very rare pack contains **one complete Kanto starter
  evolution line as secret rares — 2 Illustration Rares + 1 Special
  Illustration Rare (3 cards total)** — and those 3 cards **replace
  the pack's two Reverse Holo slots and its Rare slot**. The rest
  of the pack (commons, uncommons, Energy) is normal. The three
  possible lines, with this set's numbering:
  - Bulbasaur 166 (IR) + Ivysaur 167 (IR) + Venusaur ex 198 (SIR)
  - Charmander 168 (IR) + Charmeleon 169 (IR) + Charizard ex 199 (SIR)
  - Squirtle 170 (IR) + Wartortle 171 (IR) + Blastoise ex 200 (SIR)
  Sources: PokeBeach's English 151 set guide (2023-09-21) —
  "the three cards will be placed in the two reverse holo slots and
  the rare holo slot of our English packs… fans should call our
  English packs 'Demigod [Packs]'":
  https://www.pokebeach.com/2023/09/scarlet-violet-151-complete-set-guide-card-images-products-demigod-packs-store-giveaways-and-more
  Bulbapedia's 151 article says the same ("in place of the two
  Reverse Holo cards and the Rare card"):
  https://bulbapedia.bulbagarden.net/wiki/151_(TCG)
  Contrast Japanese Pokémon Card 151, where a god pack holds **two**
  starter lines (4 Art Rares + 2 Special Art Rares = 6 secret
  rares). No official odds exist for either; PokeBeach explicitly
  said the English rate was unknown, and The Pokémon Company has
  never published/confirmed a figure — any "1 in X" in circulation
  is a community estimate, not measured, so none is recorded here
  as fact. Implementation note for the coordinator: the existing
  godPack composition model (rarity+count dealt instead of normal
  slots) cannot express "one matched evolution line replacing the
  2 RH + Rare slots while commons/uncommons/Energy stay normal"
  without new engine support — flagging, not implementing (shared
  code is out of scope for this group).
- Anomalies: Energy-category card in set list: 207 Basic Psychic
  Energy (Hyper Rare) only; the Cosmos Energies are not numbered
  in the 151 set itself (SVE numbering, above). Cards are in
  National Pokédex order (001 Bulbasaur … 151 Mew ex, trainers
  152–165). No promo numbering in TCGdex list (001–207 contiguous);
  the Japanese Snorlax/Mewtwo/Mew ex illustration cards were
  English promos, not in this set list.

## Files produced

- `lib/data/sv/scarlet-violet.json` (266 cards)
- `lib/data/sv/paldea-evolved.json` (287 cards)
- `lib/data/sv/obsidian-flames.json` (238 cards)
- `lib/data/sv/scarlet-violet-151.json` (223 cards, incl. 8 Cosmos)
- `public/pack-scarlet-violet.jpg`, `public/pack-paldea-evolved.jpg`,
  `public/pack-obsidian-flames.jpg`, `public/pack-scarlet-violet-151.jpg`
- `scripts/seed-sv-group-a.mjs` (reproducible; rerun = same output)
- `lib/data/sv/NOTES-group-a.md` (this file)
