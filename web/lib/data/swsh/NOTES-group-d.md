# Sword & Shield group D — seed notes

Sets: Astral Radiance, Pokémon GO, Lost Origin, Silver Tempest,
Crown Zenith.
Seeded 2027-01-01 by `scripts/seed-swsh-group-d.mjs` (adapted from
`scripts/seed-sv-group-d.mjs`; coordinator consolidates later — no
shared app code was touched, nothing deployed).

Method: card metadata from TCGdex (exact name match in `/sets` for the
main set and, where present, the Trainer Gallery / Galarian Gallery
subset), images + pack art from TCGCSV/TCGplayer (groups verified at
https://tcgcsv.com/tcgplayer/3/groups, matched by exact set name after
the `SWSHxx: `/`SWSH: ` prefix, accent-insensitive for Pokémon GO;
gallery subsets are their own TCGCSV groups; cards matched by printed
number + name cross-check, zero guessed, identifying UA header sent).
Every seeded image URL was HEAD-verified in the seed run. Each set
also gets the 8 auto-added Basic Energy (`<setId>-energy-<type>`,
slotRarity "Basic Energy", MEE product ids 656263–656270, same as
seed-mega/SV). Release dates are the English dates and agree across
TCGdex and TCGCSV `publishedOn` for all five sets.

`galleryUrl` is `''` for all five: no exact official
tcg.pokemon.com gallery URL could be verified on 2027-01-01 (the site
is bot-walled and returns HTTP 200 even for fake slugs, and no exact
gallery URL for these sets is search-indexed), so none was guessed
from the URL pattern — same convention as SV groups A/B/C.

## slotRarity mapping (all five sets)

`rarity` keeps the TCGdex raw rarity verbatim. `slotRarity` is the
pool the pack engine should draw from; it splits the two TCGdex
buckets that mix measured pull-rate tiers, using the matched
TCGplayer product name (deterministic, no hand lists):

- Common, Uncommon, Rare, Holo Rare, Holo Rare V, Holo Rare VMAX,
  Holo Rare VSTAR, **Radiant Rare** → themselves.
- TCGdex **"Ultra Rare"** → by TCGplayer name suffix:
  `(Alternate Full Art)` → **Alternate Art**; `(Full Art)` →
  **Full Art** (Pokémon) / **Full Art Trainer** (Trainer);
  `(Texture Full Art)` → **Texture Energy** (Crown Zenith's 8
  textured Basic Energy, 152–159); no suffix (normal V/VMAX/VSTAR
  that TCGdex files as Ultra Rare — Astral Starmie V 030, Crown
  Rayquaza VMAX 102) → Holo Rare V / VMAX / VSTAR by stage.
- TCGdex **"Secret Rare"** → **Rainbow Rare** below the set's gold
  boundary, **Gold Secret Rare** at/above it (the gold block is the
  tail of the secret numbering; boundaries: Astral 208, GO 86,
  Lost 212, Silver 210 — rainbow/gold card counts cross-checked
  against TCGplayer's measured counts). Crown Zenith's lone secret,
  Pikachu 160/159, is neither rainbow nor gold → **Secret Rare**.
- Gallery subsets: every TG card → **Trainer Gallery**, every GG
  card → **Galarian Gallery** (raw TCGdex rarity preserved in
  `rarity`; see subset-rarity caveat below).
- Pokémon GO peelable Ditto printings → **Peelable Ditto**
  (rarity "Common", as on TCGplayer).

No reverse-holo duplicate entries are seeded; the reverse slot draws
base Common/Uncommon/Rare (and physically Holo Rare) cards, as in
other sets. Radiant Pokémon (3 per set, all five sets — including
Pokémon GO's Radiant Venusaur/Charizard/Blastoise) replace the
reverse holo, so at most one Radiant per pack falls out of the
single reverse slot naturally; the "max 1 Radiant in your deck" rule
is a deck-building rule, not a pack rule.

**Subset rarity caveat:** TCGdex and TCGplayer file gallery cards
under inconsistent rarities (Astral/Lost TG: Rare/Ultra/Secret in
TCGdex; Silver TG: Holo Rare/Holo Rare V/VMAX/Full Art
Trainer/Secret; Crown GG: Rare/Ultra/Secret; TCGplayer: Ultra/Secret
throughout, and Lost TG29 Pikachu VMAX is Secret in TCGdex but Ultra
on TCGplayer — the one flagged disagreement). Since slotRarity is
uniformly Trainer/Galarian Gallery, this only affects the displayed
`rarity` field; coordinator may want to normalize it at integration.

**Gallery sub-tier caveat:** measured rates split gallery cards into
non-V (common), V/VMAX/Trainer (rarer), and gold-and-black VMAX /
gold VSTAR (rarest) — see per-set odds. With a single
Trainer/Galarian Gallery slotRarity the engine will draw uniformly
from all 30/70, which over-weights the V/Trainer/gold cards versus
reality. The sub-tier rates and card counts are recorded below in
case the coordinator wants weighted sub-pools later.

## Pack structure (all five sets)

Standard Sword & Shield English pack, confirmed on every pack-art
image ("10 ADDITIONAL GAME CARDS"): **5 Common, 3 Uncommon, 1 reverse
holo slot, 1 rare-or-better slot, + 1 Basic Energy** (and a code
card; some packs substitute a VSTAR marker for the Energy — not
modeled). In app terms that is `cardsPerPack: 11` dealt including the
Energy slot, same convention as SV. Crown Zenith and Pokémon GO are
special sets (no booster box; packs only inside boxed products) but
their packs have the identical 10 + Energy structure — Crown's
Galarian Gallery and Radiant cards compete for the one reverse slot,
exactly like Trainer Gallery + Radiant in Astral/Lost/Silver.
Pokémon GO has no non-holo Rare at all: its rare slot is Holo Rare
or better. (Real GO packs contain Basic Energy printed with the
Pokémon GO logo; per instructions the standard appended Energy is
used. Crown Zenith's textured Energy are numbered rare-slot cards,
seeded as Texture Energy, separate from the appended Basic Energy.)

No god pack is known for any of these five sets; none modeled.
The Pokémon Company publishes no official odds; everything below is
measured estimates or labeled community estimates.

Unmeasured in every TCGplayer study: the **Rare vs Holo Rare split**
of the rare-slot remainder, and the **plain-reverse rarity mix**.
Community models put Holo Rare at roughly 1 in 5.5 packs (18.2%,
Card Codex "expected" rate, used by several simulators) up to
~25–28% in others; Crown Zenith's measured Signature Trainer rate
(7.65% for 6 of its 20 Holo Rares) implies ~25.5% total Holo Rare
if the Holo pool is uniform. Coordinator should pick one convention
and disclose it as an assumption in `oddsSource`; the remainders
below are given so either choice sums to 100.

## Astral Radiance (`astral-radiance`)

- TCGdex ids `swsh10` + `swsh10tg`, releaseDate 2022-05-27.
  Official 189, main total 216 + TG 30 — generated **246 cards**
  (+8 energy = 254 entries), exact match to known size.
- TCGCSV groups 3040 "SWSH10: Astral Radiance" (256 products, 216
  numbered) and 3068 "SWSH10: Astral Radiance Trainer Gallery"
  (30 products, 30 numbered).
- slotRarity counts: Common 40, Uncommon 47, Rare 21, Holo Rare 20,
  Holo Rare V 19 (incl. Starmie V 030), Holo Rare VSTAR 7,
  Holo Rare VMAX 2, Radiant Rare 3 (Heatran, Greninja, Hawlucha),
  Full Art 15, Alternate Art 6, Full Art Trainer 9, Rainbow Rare 18,
  Gold Secret Rare 9, Trainer Gallery 30.
- Image coverage: 246/246 matched by number+name; HEAD sweep
  253/254 incl. energy. **One missing scan:** Absol 097/189
  (product 272298) has no image on TCGplayer at all (TCGCSV
  `imageCount=0`, CDN 403 at every size) → `image: null`,
  `imageLow` = TCGdex scan, so the app shows the real card and
  Admin flags it. TG cards have no TCGdex scans, so their
  `imageLow` = the TCGplayer image.
- Pack art: "Astral Radiance Booster Pack" (product 265521), jpeg
  546x1000, 112,906 bytes → `public/pack-astral-radiance.jpg`.
  Visually verified: single sealed booster (Origin Forme Dialga art).
- Odds (measured): TCGplayer "Pokémon TCG: Astral Radiance Pull
  Rates", **8,000+ packs**, published for the 2022-05-27 release.
  Per-pack: Normal V 12.77%, VMAX/VSTAR 3.47% (split by card count:
  VMAX 0.77 / VSTAR 2.70), Full Art V 2.13%, Full Art Trainer 1.08%,
  Alternate Art 0.74% (Ultra subtotal in the article rounds to
  20.19 vs its stated 20.03), Rainbow 1.28%, Gold 0.76% (article
  text erroneously says "18 gold" cards; there are 9). Rare-slot
  remainder (Rare + Holo Rare) = 77.92% using stated totals.
  Reverse slot: Trainer Gallery 12.58% (non-V 8.48% / 12 cards,
  V/VMAX/Trainer 4.10% / 18 cards incl. the 2 gold-and-black VMAX,
  which the article notes are ~2× as common per card as the TG
  alternate-art VMAX). **Radiant Rare is not in TCGplayer's Astral
  table**; community estimates put it at ~1 in 20–21 packs
  (≈4.8–5.0%, e.g. Card Codex expected rate 1 in 20.1) in the
  reverse slot, leaving plain reverse ≈82.4–82.6%.

## Pokémon GO (`pokemon-go`)

- TCGdex id `swsh10.5`, releaseDate 2022-07-01. Official 78, total
  88, + 3 peelable Ditto printings — generated **91 cards**
  (+8 energy = 99 entries).
- TCGCSV group 3064 "Pokemon GO" (146 products, 91 numbered:
  88 base + 3 peelable).
- slotRarity counts: Common 22, Uncommon 20, Holo Rare 16,
  Radiant Rare 3 (Venusaur 004, Charizard 011, Blastoise 018 —
  yes, GO has Radiants), Holo Rare V 6, Holo Rare VSTAR 2,
  Holo Rare VMAX 1, Full Art 5, Alternate Art 2, Full Art Trainer 1,
  Rainbow Rare 7, Gold Secret Rare 3, Peelable Ditto 3.
  No Rare, no Trainer Gallery.
- **Peelable Ditto mechanic:** Spinarak 006, Numel 013, and Bidoof
  059 each have a disguise printing with a peelable sticker front
  (tiny Ditto symbol bottom-left); peeling reveals Ditto 053/078
  (Holo Rare, seeded normally, no reverse version). The disguises
  share the base card's number and appear in the reverse-holo slot.
  Seeded as own cards (`swsh10.5-006-peelable-ditto` etc., name as
  on TCGplayer, metadata copied from the base card, own image),
  interleaved after their base card.
- Image coverage: 91/91 TCGplayer, HEAD sweep 99/99 incl. energy.
- Pack art: "Pokemon GO Booster Pack" (product 274421), jpeg
  553x1000, 120,480 bytes → `public/pack-pokemon-go.jpg`.
  Visually verified: single sealed booster (Mewtwo/Pikachu collage).
  GO packs were only sold inside boxed products; this is the plain
  booster pack product/art.
- Odds (community estimate — **no TCGplayer study exists for GO**):
  DigitalTQ count of **371 packs** (own + third-party pulls; the
  source itself warns it may not be reliable), published 2022-06-30.
  Raw counts: Holo Rare 261 (70.35%), Normal V 59 (15.90%),
  Radiant 20 (5.39%), Ultra Rare 071–078 20 (5.39%), VSTAR 14
  (3.77%), Rainbow 12 (3.23%), VMAX 8 (2.16%), Ditto 7 (1.89%),
  Gold 2 (0.54%). Slot assignment: Radiant + Peelable Ditto in the
  reverse slot (plain reverse ≈92.72%); everything else in the rare
  slot, where the published Holo Rare share overshoots 100 by
  ~1.3 points against the other categories (small-sample/third-party
  noise) — normalizing the rare slot gives Holo Rare ≈69.0% as the
  remainder. The 5.39% Ultra Rare is not split by DigitalTQ;
  splitting Full Art 5 / Alternate Art 2 / Full Art Trainer 1
  proportionally to card count (uniform-per-card assumption) gives
  ≈3.37 / 1.35 / 0.67. Label the whole set unverified/community in
  `oddsSource` (`oddsStatus: 'unverified'`).

## Lost Origin (`lost-origin`)

- TCGdex ids `swsh11` + `swsh11tg`, releaseDate 2022-09-09.
  Official 196, main total 217 + TG 30 — generated **247 cards**
  (+8 energy = 255 entries).
- TCGCSV groups 3118 "SWSH11: Lost Origin" (276 products, 217
  numbered) and 3172 "SWSH11: Lost Origin Trainer Gallery"
  (30 products, 30 numbered).
- slotRarity counts: Common 49, Uncommon 50, Rare 28, Holo Rare 22,
  Holo Rare V 12, Holo Rare VSTAR 6, Holo Rare VMAX 1,
  Radiant Rare 3 (Gardevoir, Hisuian Sneasler, Steelix),
  Full Art 13, Alternate Art 4, Full Art Trainer 8, Rainbow Rare 15,
  Gold Secret Rare 6, Trainer Gallery 30.
- Image coverage: 247/247 TCGplayer, HEAD sweep 255/255 incl.
  energy. TG `imageLow` = TCGplayer image (no TCGdex scans).
  One rarity disagreement: TG29 Pikachu VMAX (TCGdex Secret Rare vs
  TCGplayer Ultra Rare; slotRarity Trainer Gallery either way).
- Pack art: "Lost Origin Booster Pack" (product 277325), jpeg
  546x1000, 100,226 bytes → `public/pack-lost-origin.jpg`.
  Visually verified: single sealed booster (Giratina art).
- Odds (measured): TCGplayer "Pokémon TCG: Lost Origin Pull Rates",
  **8,000+ packs**, published 2022-09-14. Per-pack: Normal V 11.63%,
  VMAX/VSTAR 4.42% (split by count: VMAX 0.63 / VSTAR 3.79),
  Full Art V 1.98%, Full Art Trainer 1.42%, Alternate Art 0.50%,
  Rainbow 1.28%, Gold 0.76%. Rare-slot remainder (Rare + Holo Rare)
  = 78.01%. Reverse slot: Trainer Gallery 12.31% (non-V 8.29% /
  11 cards, V/VMAX/Trainer 3.17% / 17 cards, gold-and-black VMAX
  0.86% / 2 cards), Radiant Rare 5.01%, plain reverse 82.68%.

## Silver Tempest (`silver-tempest`)

- TCGdex ids `swsh12` + `swsh12tg`, releaseDate 2022-11-11.
  Official 195, main total 215 + TG 30 — generated **245 cards**
  (+8 energy = 253 entries).
- TCGCSV groups 3170 "SWSH12: Silver Tempest" (255 products, 215
  numbered) and 17674 "SWSH12: Silver Tempest Trainer Gallery"
  (30 products, 30 numbered).
- slotRarity counts: Common 53, Uncommon 56, Rare 21, Holo Rare 14,
  Holo Rare V 15, Holo Rare VSTAR 6, Holo Rare VMAX 1,
  Radiant Rare 3 (Tsareena, Alakazam, Jirachi), Full Art 14,
  Alternate Art 4, Full Art Trainer 8, Rainbow Rare 14,
  Gold Secret Rare 6, Trainer Gallery 30.
- Image coverage: 245/245 TCGplayer, HEAD sweep 253/253 incl.
  energy. TG `imageLow` = TCGplayer image (no TCGdex scans).
- Pack art: "Silver Tempest Booster Pack" (product 283388), jpeg
  545x1000, 106,644 bytes → `public/pack-silver-tempest.jpg`.
  Visually verified: single sealed booster (Alolan Vulpix art).
- Odds (measured): TCGplayer "Pokémon TCG: Silver Tempest Pull
  Rates", **8,000+ packs**, published 2022-11-13. Per-pack:
  Normal V 11.55%, VMAX/VSTAR 3.72% (split by count: VMAX 0.53 /
  VSTAR 3.19), Full Art V 2.10%, Full Art Trainer 1.01%,
  Alternate Art 0.60%, Rainbow 1.26%, Gold 0.94%. Rare-slot
  remainder (Rare + Holo Rare) = 78.82%. Reverse slot:
  Trainer Gallery 12.23% (non-V 8.25% / 11 cards, V/VMAX/Trainer
  3.08% / 17 cards, gold-and-black VMAX 0.90% / 2 cards),
  Radiant Rare 4.55%, plain reverse 83.22%.

## Crown Zenith (`crown-zenith`)

- TCGdex ids `swsh12.5` + `swsh12.5gg`, releaseDate 2023-01-20.
  Official 159, main total 160 + GG 70 — generated **230 cards**
  (+8 energy = 238 entries).
- TCGCSV groups 17688 "SWSH: Crown Zenith" (226 products, 160
  numbered) and 17689 "SWSH: Crown Zenith: Galarian Gallery"
  (70 products, 70 numbered).
- slotRarity counts: Common 42, Uncommon 29, Rare 22, Holo Rare 20
  (incl. the 6 signature Supporters), Holo Rare V 17,
  Holo Rare VSTAR 8, Holo Rare VMAX 5 (incl. Rayquaza VMAX 102),
  Radiant Rare 3 (Charizard, Charjabug, Eternatus),
  Full Art Trainer 5, Texture Energy 8, Secret Rare 1
  (Pikachu 160), Galarian Gallery 70. No Full Art/Alternate Art
  Pokémon V and no Rainbow/Gold in the main numbering — the
  Galarian Gallery carries the special illustrations, ending in
  the 4 gold VSTAR (GG67–GG70).
- Image coverage: 230/230 TCGplayer, HEAD sweep 238/238 incl.
  energy. GG `imageLow` = TCGplayer image (no TCGdex scans).
- Pack art: "Crown Zenith Booster Pack" (product 453466), jpeg
  546x1000, 110,391 bytes → `public/pack-crown-zenith.jpg`.
  Visually verified: single sealed booster (Zacian/Zamazenta art).
  Crown Zenith packs were only sold inside boxed products; this is
  the plain booster pack product/art.
- Odds (measured): TCGplayer "Pokémon TCG: Crown Zenith Pull
  Rates", **1,900+ packs**, published 2023-01-20. Per-pack:
  Normal V 12.35%, VMAX/VSTAR 5.30% (split by count: VMAX 2.04 /
  VSTAR 3.26), Texture Energy 1.90%, Full Art Trainer 0.95%,
  Secret Rare (Pikachu) 0.75%. Rare-slot remainder (Rare + Holo
  Rare) = 78.75%; the 6 signature Supporters inside the Holo Rare
  pool measured 7.65% on their own (see Holo-split caveat above).
  Reverse slot: Galarian Gallery 35.20% (non-V 22.40% / 34 cards,
  V/VMAX/VSTAR/Trainer 12.00% / 32 cards — article text says 31,
  which with 34 + 4 gold sums to 69, so 32 is the real count —
  gold VSTAR 0.80% / 4 cards), Radiant Rare 4.55%, plain reverse
  60.25%.

## Files produced

- `lib/data/swsh/astral-radiance.json` (254 entries incl. energy)
- `lib/data/swsh/pokemon-go.json` (99)
- `lib/data/swsh/lost-origin.json` (255)
- `lib/data/swsh/silver-tempest.json` (253)
- `lib/data/swsh/crown-zenith.json` (238)
- `public/pack-astral-radiance.jpg`, `public/pack-pokemon-go.jpg`,
  `public/pack-lost-origin.jpg`, `public/pack-silver-tempest.jpg`,
  `public/pack-crown-zenith.jpg`
- `scripts/seed-swsh-group-d.mjs` (re-runnable; HEAD-verifies every
  image each run, so re-running after TCGplayer uploads the Absol
  scan would fill it in)
- `lib/data/swsh/NOTES-group-d.md` (this file)

Integration notes for the coordinator: new slotRarity strings this
group introduces are Holo Rare, Holo Rare V, Holo Rare VMAX,
Holo Rare VSTAR, Radiant Rare, Full Art, Full Art Trainer,
Alternate Art, Rainbow Rare, Gold Secret Rare, Secret Rare,
Trainer Gallery, Galarian Gallery, Texture Energy, Peelable Ditto
(RARITY_ORDER/RARITY_TIER in lib/types.ts will need them). Suggested
slot layout per set: Commons ×5, Uncommons ×3, Reverse holo ×1
(plain-reverse mix + Trainer/Galarian Gallery + Radiant Rare, plus
Peelable Ditto for GO), Rare slot ×1 (Rare/Holo Rare remainder +
measured hit tiers above), Energy ×1 Basic Energy.
