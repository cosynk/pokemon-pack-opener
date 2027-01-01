# Scarlet & Violet group D — seed notes

Sets: Journey Together, Destined Rivals, Black Bolt, White Flare.
Seeded 2027-01-01 by `scripts/seed-sv-group-d.mjs` (adapted from
`scripts/seed-mega-sets.mjs`; coordinator consolidates later — no shared
app code was touched, nothing deployed).

Method: card metadata from TCGdex (exact name match in `/sets`), images +
pack art from TCGCSV/TCGplayer (group verified at
https://tcgcsv.com/tcgplayer/3/groups, matched by exact set name after the
`SV09: `/`SV10: `/`SV: ` prefix; cards matched by printed number +
name cross-check, zero guessed, identifying UA header sent). Each set also
gets the 8 auto-added Basic Energy (`<setId>-energy-<type>`, slotRarity
"Basic Energy", MEE product ids 656263–656270, same as seed-mega).
Release dates are TCGdex's (see Black Bolt/White Flare anomaly below).
`galleryUrl` values are exact search-indexed official URLs verified
2027-01-01 (note: no `/en-us/` segment in the indexed URLs; Black Bolt and
White Flare share one combined gallery page whose title names both sets).

Rarity canonicalization is case-insensitive from TCGdex raw names
("Double rare", "Illustration rare", "Special illustration rare",
"Hyper rare" → canonical casing). **No ACE SPEC Rare exists in any of
these four sets** (verified in both TCGdex and TCGplayer tallies), and
Black Bolt/White Flare have no Hyper Rare. TCGdex's raw name for the
BB/WF top rarity is exactly "Black White Rare", mapped to itself.

## Journey Together (`journey-together`)

- TCGdex id `sv09`, releaseDate 2025-03-28 (matches TCGCSV publishedOn).
  Official count 159, total 190 — generated **190 base cards, exact match
  to known size** (+8 energy = 198 entries).
- TCGCSV group 24073 "SV09: Journey Together" (228 products, 190 numbered).
- Rarity counts: Common 85, Uncommon 42, Rare 16, Double Rare 16,
  Illustration Rare 11, Ultra Rare 11, Special Illustration Rare 6,
  Hyper Rare 3. (No ACE SPEC.)
- Image coverage: TCGplayer 190/190 (100%; every URL HEAD-verified 200 in
  a full sweep, not just spot-checks), fallback-only 0, none 0.
  Unmatched: none. Unmapped rarities: none. Rarity disagreements: none.
- Pack art: "Journey Together Booster Pack" (product 610935), jpeg
  546x1000, 117,537 bytes → `public/pack-journey-together.jpg`.
  Visually verified: single sealed booster (Hop + Zacian art).
- galleryUrl: https://tcg.pokemon.com/galleries/journey-together/
- Odds study (researched): TCGplayer "Pokémon TCG: Journey Together Pull
  Rates", published 2025-03-28, **8,000+ packs** opened by the TCGplayer
  Authentication Center. Per-pack point estimates: Double Rare 20.29%
  (±0.85), Ultra Rare 6.54% (±0.52), Illustration Rare 8.50% (±0.59),
  Special Illustration Rare 1.16% (±0.23), Hyper Rare 0.73% (±0.18).
  Slot placement (standard SV, corroborated by simulator write-ups of the
  study): Double/Ultra in the Rare slot (→ plain Rare remainder 73.17%);
  Illustration/Special Illustration/Hyper in the **second** Reverse Holo
  slot (→ reverse remainder 89.61%); first Reverse Holo slot is plain
  reverse. No ACE SPEC slot outcome. No known god pack (main set with
  booster boxes; god packs are a special-set phenomenon).

## Destined Rivals (`destined-rivals`)

- TCGdex id `sv10`, releaseDate 2025-05-30 (matches TCGCSV publishedOn).
  Official count 182, total 244 — generated **244 base cards, exact match
  to known size** (+8 energy = 252 entries).
- TCGCSV group 24269 "SV10: Destined Rivals" (281 products, 244 numbered).
- Rarity counts: Common 85, Uncommon 62, Rare 18, Double Rare 17,
  Illustration Rare 23, Ultra Rare 22, Special Illustration Rare 11,
  Hyper Rare 6. (No ACE SPEC.)
- Image coverage: TCGplayer 244/244 (100%, full HEAD sweep all 200),
  fallback-only 0, none 0. Unmatched: none. Disagreements: none.
  (Name cross-check handles Team Rocket's Nidoran♀/♂ vs TCGplayer's
  "Nidoran F/M".)
- Pack art: "Destined Rivals Booster Pack" (product 624683), jpeg
  546x1000, 98,928 bytes → `public/pack-destined-rivals.jpg`.
  Visually verified: single sealed booster (Cynthia + Garchomp art).
- galleryUrl: https://tcg.pokemon.com/galleries/destined-rivals/
- Odds (given by coordinator): TCGplayer study, 8,000+ packs, 2025-05-30:
  Double Rare 19.83%, Illustration Rare 8.29%, Ultra Rare 6.39%,
  Special Illustration Rare 1.06%, Hyper Rare 0.67%. Implied slot
  remainders: Rare slot plain Rare 73.78%; second reverse slot plain
  reverse 89.98%. No known god pack.

## Black Bolt (`black-bolt`) and White Flare (`white-flare`)

Shared facts first, then per-set numbers.

- TCGdex ids `sv10.5b` / `sv10.5w`, official count 86 each; totals
  **172 (BB) / 173 (WF) — generated exactly** (+ pattern variants + 8
  energy = 332 / 333 entries).
- TCGCSV groups 24325 "SV: Black Bolt" (358 products) and 24326
  "SV: White Flare" (342 products). Numbered products: BB 324
  (172 base + 80 Poké Ball + 72 Master Ball), WF 325 (173 + 80 + 72).
- **releaseDate anomaly:** TCGdex says **2025-07-17** for both; TCGCSV
  `publishedOn`, pokemon.com, and TCGplayer all say the English release
  was **2025-07-18**. Per group instructions the JSON keeps the TCGdex
  date; coordinator may want to override to 2025-07-18 for accuracy.
- galleryUrl (both): https://tcg.pokemon.com/galleries/black-white/
  (single combined official gallery for the pair).
- Base rarity counts — BB: Common 39, Uncommon 31, Rare 10,
  Double Rare 6, Illustration Rare 69, Ultra Rare 8,
  Special Illustration Rare 7, **Black White Rare 2**. WF: Common 38,
  Uncommon 32, Rare 10, Double Rare 6, Illustration Rare 70,
  Ultra Rare 8, Special Illustration Rare 7, **Black White Rare 2**.
  (No ACE SPEC, no Hyper Rare in either.)
- **Black White Rare is 2 cards per set, not 1:** BB = Victini 171/086 +
  Zekrom ex 172/086; WF = Victini 172/086 + Reshiram ex 173/086.
  TCGdex raw rarity "Black White Rare" → slotRarity "Black White Rare".
- Base image coverage: TCGplayer 172/172 and 173/173 (100%, full HEAD
  sweep all 200). Unmatched: none.

### Pattern variants (Poké Ball / Master Ball)

- **Counts verified exactly as prepped: 80 Poké Ball Pattern + 72 Master
  Ball Pattern per set.** Poké Ball covers every Common/Uncommon/Rare in
  001–086 (the 6 Double Rare ex are excluded); Master Ball covers the 72
  Pokémon among them (the 8 Trainer/Special Energy cards 079–086 are
  Poké-Ball-only). TCGdex does **not** list pattern variants separately —
  its lists are exactly the 172/173 base cards.
- Seeded as own cards: id `<baseId>-poke-ball` / `<baseId>-master-ball`
  (e.g. `sv10.5b-001-poke-ball`), name as on TCGplayer
  ("Snivy (Poke Ball Pattern)" — TCGplayer spells it without the accent;
  slotRarity uses the accented "Poké Ball Pattern" / "Master Ball
  Pattern"), rarity = base card's canonical rarity, metadata copied from
  the base card, interleaved after their base card in the cards array.
  Every pattern product matched exactly one base card by number + name;
  zero orphans/ambiguities. (One name cleaned: TCGplayer's
  "Audino - 074/086 (Poke Ball Pattern)" → "Audino (Poke Ball Pattern)".)
- **Correction to the prep assumption:** pattern foils do **not** replace
  reverse holos outright — regular reverse-holo printings also exist
  (TCGplayer pull-rate article: pattern versions are "in addition to
  their base versions and regular Reverse Holo (aka Parallel Foil)
  versions"; press release calls them three parallel foil sets).
  TCGplayer has no separate reverse-holo products, so plain reverse
  outcomes draw base Common/Uncommon/Rare cards as in other sets.
- **Pattern image gap (biggest anomaly in this group):** TCGplayer never
  uploaded most BB/WF pattern images. The seed script HEAD-verifies every
  pattern image: **Black Bolt only 76/152 live** (57 Poké + 19 Master),
  **White Flare only 3/152 live** (Terrakion Poké; Sawk + Tornadus
  Master). TCGCSV `imageCount` is 0 for 75 BB / 149 WF pattern products,
  confirming the images don't exist on TCGplayer (CDN returns 403 at
  every size suffix). For missing ones the JSON sets `image: null` and
  `imageLow` = the base card's TCGdex scan, so the app shows the real
  card (pattern foil not visible) instead of a broken image, and Admin
  flags them as missing images for a future fix. No URL was guessed.
  If real pattern scans are wanted later, they need a non-TCGplayer
  source — coordinator/Chase decision.
- One TCGplayer data error: BB Escavalier 060 pattern products carry
  rarity "Common" while the base card (TCGdex + TCGplayer base product)
  is Uncommon. Seeded rarity follows the base card (Uncommon).

### Pack art

- BB: "Black Bolt Booster Pack" (product 630434), jpeg 545x1000,
  103,461 bytes → `public/pack-black-bolt.jpg` (Zekrom art, visually
  verified single booster; BB/WF packs were only sold inside boxed
  products, but this is the plain booster pack product/art).
- WF: "White Flare Booster Pack" (product 630699), jpeg 545x1000,
  94,705 bytes → `public/pack-white-flare.jpg` (Reshiram art, visually
  verified).

### Odds (given, pooled BB+WF)

TCGplayer study, 700+ packs (350+ per set), 2025-07-21, pooled on the
assumption both sets share rates: Poké Ball 30.56%, Double Rare 21.11%,
Illustration Rare 16.39%, Ultra Rare 5.83%, Master Ball 5.14%,
Special Illustration Rare 1.25%, Black White Rare **0 found**.
Implied remainders with the recommended slot layout below: Rare slot
plain Rare 73.06%; first reverse plain reverse 69.44%; second reverse
plain reverse 77.22%.

### Master Ball slot placement — conflicting sources, verdict: second slot

- **Source A (first slot):** TCGplayer's BB/WF pull-rate article says
  Master Ball foils appear "in the first Reverse Holo slot" — the same
  slot it assigns Poké Ball foils. The Pokémon TCG Live drop-rate table
  likewise lists Poké Ball and Master Ball premium parallels together in
  its Card 8 slot.
- **Source B (second slot):** TCGplayer's own Prismatic Evolutions
  article (Poké Ball first slot, Master Ball second slot), and —
  decisively — TCGplayer's Black Bolt set article ("The 10 Cards
  Everybody Wants from Black Bolt"), which states for BB/WF specifically
  that Poké Ball variants "replace the first Reverse Holo" and Master
  Ball variants "replace the second Reverse Holo in a pack".
- **Which is more credible: Source B.** The pull-rate article's "first"
  reads as a copy error carried over from the Poké Ball paragraph (same
  wording), contradicted by the same publisher's set-specific article
  and by the Prismatic precedent. The TCGL table is demonstrably
  unreliable for these sets — it omits Illustration Rare from every slot
  (a known, reported bug; IR is 16.39% of packs physically) — and TCGL
  collation need not mirror physical packs. Independent simulators
  (WorthAPull, PlayerBase) also model Master Ball in the second slot.
  **Recommendation: first reverse = reverse/Poké Ball (30.56%); second
  reverse = reverse/Master Ball (5.14%)/Illustration Rare (16.39%)/
  Special Illustration Rare (1.25%).** This also means a pack can
  contain both a Poké Ball and a Master Ball card.

### God packs

Confirmed for both sets: **9 Illustration Rares + 1 Special Illustration
Rare** (PokeBeach English set guide, quoted by multiple later guides;
one secondary source adds "with a holo basic Energy" — the app appends
Energy automatically either way). No official or measured rate exists;
community guesses range wildly (1-in-600 to 1-in-3,000, one site admits
its figure is "our own guess"). Any chancePercent the coordinator sets
is an assumption and should be labeled unverified. Black White Rares are
not part of the god pack composition per the guides.

### Black White Rare rate/slot — unknown, decision needed

- No measured rate: 0 in TCGplayer's 700+ pooled packs, so the rate is
  below what that sample can see (roughly <1-in-350 per set at best).
  Community figures found (1-in-360–450, 1-in-496, <1-in-700) come from
  small/unsourced samples and disagree; none is credible enough to seed
  as "measured".
- Slot: no reliable physical-pack source. The (buggy) TCGL table puts
  Black White Rare in its Card 1 slot alongside Ultra Rare / Special
  Illustration Rare / parallel Basic Energy, which doesn't map cleanly
  to a physical slot. By analogy with SIR/Hyper Rare it most plausibly
  upgrades the second reverse slot, but that is inference, not data.
- Options for coordinator/Chase: (a) leave BWR unpullable and disclose
  (what several simulators do), or (b) assign a small assumed rate in
  the second reverse slot labeled unverified. Not decided here; nothing
  invented in the data files.

## Files produced

- `lib/data/sv/journey-together.json` (198 entries incl. energy)
- `lib/data/sv/destined-rivals.json` (252)
- `lib/data/sv/black-bolt.json` (332)
- `lib/data/sv/white-flare.json` (333)
- `public/pack-journey-together.jpg`, `public/pack-destined-rivals.jpg`,
  `public/pack-black-bolt.jpg`, `public/pack-white-flare.jpg`
- `scripts/seed-sv-group-d.mjs` (re-runnable; HEAD-verifies pattern
  images each run, so re-running after TCGplayer uploads more pattern
  scans would fill them in)
- `lib/data/sv/NOTES-group-d.md` (this file)

Note for consolidation: pattern-card names here follow TCGplayer spelling
"(Poke Ball Pattern)"; if another group used "(Poké Ball Pattern)" in
names, pick one convention across sets.
