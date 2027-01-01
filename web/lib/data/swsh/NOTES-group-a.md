# Sword & Shield group A — seed notes

Sets: Sword & Shield (base), Rebel Clash, Darkness Ablaze,
Champion's Path. Seeded 2027-01-01 by
`scripts/seed-swsh-group-a.mjs` (adapted from
`scripts/seed-sv-group-a.mjs`). No shared app code was edited,
nothing deployed. Rerunning the script regenerates byte-identical
JSON + pack art (verified by md5 before/after a second run).

Method (SV pattern): card metadata from TCGdex (exact set-name
match), images + pack art from TCGCSV/TCGplayer catalog (group by
exact name after the `SWSHxx:` prefix — Champion's Path group has
no prefix — cards matched by printed number with a name
cross-check, zero guessed), 8 Basic Energy auto-added from the
same MEE products as the SV/Mega sets (656263–656270, ids
`<setId>-energy-<type>`, slotRarity `Basic Energy`). Card ids are
`<setId>-<localId>` with localId zero-padded to 3 (printed
numbering, e.g. `sword-shield-001`); `tcgdexId` is kept on the set
(`swsh1`, `swsh2`, `swsh3`, `swsh3.5`). Reverse-holo printings are
not separate TCGplayer products in these groups, so no card is
duplicated for reverse holos.

**Headline: 100% TCGplayer image coverage on all four sets, no
unmatched cards, no unmapped rarities, no rarity disagreements
vs TCGplayer's coarse labels, no missing
category/types/hp/stage metadata.** One TCGdex rarity bug was
corrected (Cinderace 034/035, see Sword & Shield below).

## slotRarity proposal (used consistently in the JSON)

TCGplayer's rarity labels in these groups are coarse — `Common`,
`Uncommon`, `Rare`, `Holo Rare`, `Ultra Rare`, `Secret Rare` —
where "Ultra Rare" covers Pokémon V, VMAX and full arts, and
"Secret Rare" covers rainbow rares and gold/shiny secrets. The
finer TCGdex rarity therefore drives `slotRarity`:

| TCGdex rarity | slotRarity | notes |
|---|---|---|
| Common | `Common` | |
| Uncommon | `Uncommon` | |
| Rare | `Rare` | absent from Champion's Path |
| Holo Rare | `Holo Rare` | |
| Holo Rare V | `Pokémon V` | |
| Holo Rare VMAX | `VMAX` | |
| Ultra Rare | `Full Art` | full-art Pokémon V + full-art Supporter |
| Secret Rare | `Rainbow Rare` or `Secret Rare` | split below |

`rarity` in the JSON keeps the TCGdex label (e.g. `Holo Rare V`,
`Ultra Rare`), except rainbow rares where TCGdex's lumped
`Secret Rare` is replaced by the official designation
`Rainbow Rare` (so `rarity` = `slotRarity` there).

**Rainbow/secret split.** TCGdex lumps rainbow rares and
gold/shiny secrets together as `Secret Rare`. In group A the
split is deterministic: a secret-numbered card is `Rainbow Rare`
iff it is a VMAX (stage `VMAX`) or a Supporter
(`trainerType: Supporter`); gold Pokémon, gold Items/Tools,
gold Special Energy, and Champion's Path's shiny Charizard V are
`Secret Rare`. Count-verified against the known splits —
Sword & Shield 8 rainbow / 6 secret, Rebel Clash 11/6, Darkness
Ablaze 7/5, Champion's Path 5/2 — and every card was eyeballed
against the secret lists below. **This rule is group-A-specific**:
later SWSH sets have alternate-art V/VMAX secret rares that are
neither rainbow nor gold, so do not reuse it blindly for other
groups.

Coordinator integration notes: new slotRarity names for
`RARITY_ORDER`/`RARITY_TIER` in types.ts are `Holo Rare`,
`Pokémon V`, `VMAX`, `Full Art`, `Rainbow Rare`, `Secret Rare`
(plus existing Common/Uncommon/Rare/Basic Energy). Group B's
landed JSON already uses the same names; groups C/D use some
different ones (`Holo Rare V`, `Gold Secret Rare`, …) — flagging
for the coordinator to unify, not fixing here (shared files are
out of scope).

## Pack structure (all four sets, incl. Champion's Path)

English Sword & Shield booster pack = **10 game cards + 1 Basic
Energy + 1 code card** (the wrapper itself says "10 ADDITIONAL
GAME CARDS"; the Energy is not counted in the 10):

- 5 Common
- 3 Uncommon
- 1 Reverse Holo slot — a reverse-holo printing of a
  Common/Uncommon/Rare/Holo Rare card from the set (pool sizes
  per set below; no hit rarities replace it in group A — there
  is no Amazing Rare / Trainer Gallery / shiny subset in these
  four sets)
- 1 Rare slot — Rare or Holo Rare baseline, replaced by
  Pokémon V / VMAX / Full Art / Rainbow Rare / Secret Rare at
  the measured rates below. Champion's Path has no plain Rare,
  so its baseline is always Holo Rare.
- 1 Basic Energy (8 types in the app model; Sword & Shield base
  packs also contained Fairy Energy — see below)

So in app terms `cardsPerPack: 11` including the Energy slot,
same as SV. Sources: RipMath pack-structure guide
(https://ripmath.com/guides/how-many-cards-in-a-pokemon-pack/ —
"Sun & Shield and Sword & Shield: 10 + Energy … five commons,
three uncommons, one reverse holo and one rare"); Champion's
Path ETB contents listing packs as "10 cards … and 1 basic
energy"; unnumbered Basic Energy products inside the Sword &
Shield base TCGCSV group corroborate Energy in packs. Some
simulator sites model 4 Common + Energy inside the 10 — that is
their simplification, not the physical pack.

Reverse-slot composition: no measured composition was found.
Pool-proportional weights (uniform-card assumption) are the
suggested modeling choice and land close to published simulator
mixes (e.g. Rebel Clash pool 50/51/32/18 → 33.1/33.8/21.2/11.9%
Common/Uncommon/Rare/Holo Rare). Label as assumption in
`oddsSource`, same convention as SV's REV_MIX.

## Odds research (all four sets)

**No TCGplayer Authentication Center study exists for any of
these sets** (their measured studies start with Scarlet &
Violet; multiple secondary sources state this explicitly for
Rebel Clash / Darkness Ablaze / Champion's Path). The Pokémon
Company publishes no official pull rates.

Best available: the Elite Fourum community tally by user
**burpies** — English packs counted from YouTube/Twitch opening
videos, aggregated across booster boxes, ETBs and prerelease
kits, with 95% confidence intervals:
https://www.elitefourum.com/t/pull-rates-in-sun-moon-sword-shield-sets/25220
Rates below are per-pack % (the rare slot is the only slot these
rarities appear in, so per-pack rate = rare-slot weight).
"Hits" = everything above Holo Rare. Holo Rare itself was **not
counted** in the tally; the 18.18% (1 in 5.5) used for the three
main sets is a secondary community estimate (the figure
TCGinvest/Card Codex-style simulators use for these sets, e.g.
https://tcginvest.io/pokemon-pack-simulator/sword-shield), and
plain Rare is the remainder. Champion's Path needs no estimate:
Holo Rare is the whole remainder. Suggested `oddsStatus`:
`measured-estimate` with the community-tally provenance and the
Holo Rare estimate disclosed in `oddsSource` (or `unverified`
if the coordinator wants to reserve measured-estimate for
TCGplayer studies — either way, disclose).

Suggested rare-slot weights (%) for pack-config:

| set | Rare | Holo Rare | Pokémon V | Full Art | VMAX | Rainbow | Secret |
|---|---|---|---|---|---|---|---|
| Sword & Shield | 59.54 | 18.18* | 14.20 | 3.74 | 2.20 | 1.23 | 0.91 |
| Rebel Clash | 59.56 | 18.18* | 12.65 | 3.76 | 3.40 | 1.50 | 0.95 |
| Darkness Ablaze | 59.48 | 18.18* | 12.58 | 3.85 | 3.85 | 1.19 | 0.87 |
| Champion's Path | — | 72.44 | 15.73 | 5.39 | 3.55 | 1.57 | 1.32 |

\* estimate, not counted in the tally (see above); Rare is the
remainder. Champion's Path Holo Rare is the remainder after the
five measured hit rates (they sum to 27.56%; the thread's stated
"Hits 27.35%" is inconsistent with its own components by 0.21pp,
so the components were used). Note Sword & Shield base VMAX
(2.20%, only 4 VMAX in set) is genuinely lower than the other
three sets (~3.4–3.9%).

## Shared notes

- **galleryUrl**: no official tcg.pokemon.com card gallery for
  these four 2020 sets was verifiable via search on 2027-01-01,
  so all four are `''` (not guessed from the URL pattern; same
  convention as SV group A, and the UI labels the link "official
  card gallery"). Champion's Path's official expansion page
  https://www.pokemon.com/us/pokemon-tcg/champions-path exists
  but is not a card gallery, so it was not used.
- **Era Basic Energy**: only the Sword & Shield base group has
  era energy products (unnumbered `Darkness Energy` 208031,
  `Fighting Energy` 208032, `Fire Energy` 208033,
  `Grass Energy` 208034, `Lightning Energy` 208035,
  `Metal Energy` 208036, `Psychic Energy` 208037,
  `Water Energy` 208038, plus `Fairy Energy` 209565). Per the SV
  pattern these were **not** used; the MEE energies
  (656263–656270) are used for consistency. Disclosed in case
  the coordinator prefers era-correct art — and note Fairy
  Energy really was in base-set packs (Fairy type was retired
  after this set), so a 9-type Energy slot for `sword-shield`
  only would be the era-accurate option; the JSON currently
  follows the standard 8.
- Release dates are the English dates, verified three ways
  (TCGdex `releaseDate`, TCGCSV `publishedOn`, Pokémon press
  schedule).

---

## Sword & Shield (base) — `sword-shield`

- TCGdex: id `swsh1`, name `Sword & Shield` (exact match),
  releaseDate **2020-02-07**.
- TCGCSV: group **2585** `SWSH01: Sword & Shield Base Set`
  (note the "Base Set" suffix), 289 products.
- Cards: **216** = official 202 + 14 secret, +8 Basic Energy =
  **224** in JSON.
- slotRarity counts: Common 60, Uncommon 56, Rare 32,
  Holo Rare 17, Pokémon V 17, VMAX 4, Full Art 16,
  Rainbow Rare 8, Secret Rare 6.
- Secret rares: rainbow 203 Lapras VMAX, 204 Morpeko VMAX,
  205 Stonjourner VMAX, 206 Snorlax VMAX, 207 Bede, 208 Marnie,
  209 Professor's Research, 210 Team Yell Grunt; secret
  211 Zacian V (gold), 212 Zamazenta V (gold), 213 Air Balloon,
  214 Metal Saucer, 215 Ordinary Rod, 216 Quick Ball (gold).
- Image coverage: TCGplayer **216/216 (100%)**, fallback-only 0,
  none 0. Unmatched: none.
- Pack art: `public/pack-sword-shield.jpg` — "Sword & Shield
  Booster Pack" (product **206028**, plain pack), jpeg 546x1000,
  99,903 bytes. Visually verified (Gigantamax Lapras artwork).
- Reverse pool: 60 Common / 56 Uncommon / 32 Rare / 17 Holo Rare
  = 165 cards (TCGdex `cardCount.reverse` says 164 and flags
  163 Evolution Incense as no-reverse, likely a data error).
- Odds: Elite Fourum tally, **n=4,628 packs**, finalized
  2020-02-13. Per pack: Pokémon V 14.20% ±1.01 (1 in 7.04),
  Full Art 3.74% ±0.55 (1 in 26.75), VMAX 2.20% ±0.42
  (1 in 45.37), Rainbow Rare 1.23% ±0.32 (1 in 81.19),
  Secret Rare 0.91% ±0.27 (1 in 110.19); hits 22.28%.
  (Sub-rows in the thread: Full Art Pokémon 2.85% / Trainer
  0.89%; gold Pokémon 0.39% / gold Trainer-Energy 0.52%. The
  rainbow sub-rows 0.50% + 0.52% don't sum to the 1.23% total —
  totals used here.)
- Anomalies: **TCGdex labels Cinderace 034 and 035
  "Holo Rare VMAX"** — both are plain Holo Rares (TCGplayer
  rarity Holo Rare, stage Stage2). The seed script guards this
  (`Holo Rare VMAX` + stage ≠ `VMAX` → Holo Rare) and reports
  it; without the guard the set would show 6 VMAX / 15 Holo Rare
  instead of the real 4/17. Energy-category card in set list:
  186 Aurora Energy (Uncommon). Illustrator missing in TCGdex
  for 186 only (`illustrator: null`, as in SV pattern).

## Rebel Clash — `rebel-clash`

- TCGdex: id `swsh2`, name `Rebel Clash`, releaseDate
  **2020-05-01**.
- TCGCSV: group **2626** `SWSH02: Rebel Clash`, 254 products.
- Cards: **209** = official 192 + 17 secret, +8 Basic Energy =
  **217** in JSON.
- slotRarity counts: Common 50, Uncommon 51, Rare 32,
  Holo Rare 18, Pokémon V 16, VMAX 7, Full Art 18,
  Rainbow Rare 11, Secret Rare 6.
- Secret rares: rainbow 193–199 (7 VMAX: Rillaboom, Cinderace,
  Inteleon, Toxtricity, Dragapult, Malamar, Copperajah),
  200 Boss's Orders, 201 Milo, 202 Oleana, 203 Sonia; secret
  204 Frosmoth (gold), 205 Galarian Perrserker (gold),
  206 Big Charm, 207 Scoop Up Net, 208 Tool Scrapper,
  209 Twin Energy (gold).
- Image coverage: TCGplayer **209/209 (100%)**, fallback-only 0,
  none 0. Unmatched: none. (TCGplayer names 172/173 use energy
  symbol letters — "Horror P Energy", "Speed L Energy" — handled
  by the name normalization, same as SV.)
- Pack art: `public/pack-rebel-clash.jpg` — "Rebel Clash Booster
  Pack" (product **210562**, plain pack), jpeg 308x564,
  51,443 bytes. Visually verified (Toxtricity artwork). Note the
  source image is lower resolution than the other three.
- Reverse pool: 50/51/32/18 = 151 cards (TCGdex
  `cardCount.reverse` says 152; per-card variants count 151).
- Odds: Elite Fourum tally, **n=2,736 packs**, added
  2020-07-18. Per pack: Pokémon V 12.65% ±1.25 (1 in 7.91),
  Full Art 3.76% ±0.71 (1 in 26.56), VMAX 3.40% ±0.68
  (1 in 29.42), Rainbow Rare 1.50% ±0.46 (1 in 66.73),
  Secret Rare 0.95% ±0.36 (1 in 105.23); hits 22.26%.
- Anomalies: Energy-category cards in set list (5): 171 Capture
  Energy, 172 Horror Psychic Energy, 173 Speed Lightning
  Energy, 174 Twin Energy (all Uncommon), 209 Twin Energy
  (Secret Rare). Illustrator missing for 171–174, 209.

## Darkness Ablaze — `darkness-ablaze`

- TCGdex: id `swsh3`, name `Darkness Ablaze`, releaseDate
  **2020-08-14**.
- TCGCSV: group **2675** `SWSH03: Darkness Ablaze`, 244 products.
- Cards: **201** = official 189 + 12 secret, +8 Basic Energy =
  **209** in JSON.
- slotRarity counts: Common 53, Uncommon 50, Rare 34,
  Holo Rare 18, Pokémon V 14, VMAX 7, Full Art 13,
  Rainbow Rare 7, Secret Rare 5.
- Secret rares: rainbow 190 Butterfree VMAX, 191 Centiskorch
  VMAX, 192 Eternatus VMAX, 193 Scizor VMAX, 194 Salamence
  VMAX, 195 Pokémon Breeder's Nurturing, 196 Rose; secret
  197 Rillaboom (gold), 198 Coalossal (gold), 199 Big Parasol,
  200 Turbo Patch, 201 Capture Energy (gold).
- Image coverage: TCGplayer **201/201 (100%)**, fallback-only 0,
  none 0. Unmatched: none. (TCGplayer energy-letter names
  174–176 handled by normalization.)
- Pack art: `public/pack-darkness-ablaze.jpg` — "Darkness
  Ablaze Booster Pack" (product **216852**, plain pack), jpeg
  800x900, 44,744 bytes. Visually verified (Grimmsnarl artwork,
  white background margins in the source image).
- Reverse pool: 53/50/34/18 = 155 cards (TCGdex
  `cardCount.reverse` says 157; per-card variants count 155).
- Odds: Elite Fourum tally, **n=5,040 packs** (largest SWSH
  sample in the thread), added 2020-09-16. Per pack: Pokémon V
  12.58% ±0.92 (1 in 7.95), Full Art 3.85% ±0.53 (1 in 25.98),
  VMAX 3.85% ±0.53 (1 in 25.98), Rainbow Rare 1.19% ±0.30
  (1 in 84.00), Secret Rare 0.87% ±0.26 (1 in 114.55);
  hits 22.34%.
- Anomalies: Energy-category cards in set list (4): 174 Heat
  Fire Energy, 175 Hiding Darkness Energy, 176 Powerful
  Colorless Energy (Uncommon), 201 Capture Energy (Secret
  Rare). Illustrator missing for 174–176, 201.

## Champion's Path — `champions-path`

- **Special set**: packs were never sold separately (no booster
  box/display) — only inside Elite Trainer Boxes, pin
  collections and V collections, per pokemon.com: "Champion's
  Path booster packs will not be sold separately, so look for
  them in special collections." Pack contents are otherwise the
  standard SWSH structure above (10 game cards + Basic Energy +
  code card).
- TCGdex: id `swsh3.5`, name `Champion's Path`, releaseDate
  **2020-09-25**.
- TCGCSV: group **2685** `Champion's Path` (no `SWSHxx:` prefix,
  unlike the other three), 110 products.
- Cards: **80** = official 73 + 7 secret, +8 Basic Energy =
  **88** in JSON.
- slotRarity counts: Common 21, Uncommon 23, **Rare 0**,
  Holo Rare 10, Pokémon V 11, VMAX 3, Full Art 5,
  Rainbow Rare 5, Secret Rare 2.
- Secret rares: rainbow 74 Charizard VMAX, 75 Drednaw VMAX,
  76 Gardevoir VMAX, 77 Kabu, 78 Piers; secret **79 Charizard V
  (shiny — the set's chase card, neither rainbow nor gold)**,
  80 Suspicious Food Tin (gold).
- Image coverage: TCGplayer **80/80 (100%)**, fallback-only 0,
  none 0. Unmatched: none.
- Pack art: `public/pack-champions-path.jpg` — "Champion's Path
  Booster Pack" (product **218789**, plain collection pack),
  jpeg 464x486, 28,838 bytes. Visually verified (Gardevoir
  artwork). Lower resolution than main-set packs; it is the only
  plain-pack product in the group (the other candidate is the
  4-pack art bundle).
- Reverse pool: 21 Common / 23 Uncommon / 10 Holo Rare = 54
  cards (matches TCGdex `cardCount.reverse` 54). No plain Rare
  pool — reverse slot and rare-slot baseline both use Holo Rare.
- Odds: Elite Fourum tally, **n=3,192 packs**, updated
  2020-09-26. Per pack: Pokémon V 15.73% ±1.26 (1 in 6.36),
  Full Art 5.39% ±0.78 (1 in 18.56), VMAX 3.55% ±0.62
  (1 in 29.83), Rainbow Rare 1.57% ±0.43 (1 in 63.84),
  Secret Rare 1.32% ±0.40 (1 in 76.00) — of which shiny
  Charizard V alone 0.44% ±0.23 (1 in 228) and gold Suspicious
  Food Tin 0.88% ±0.32 (1 in 114). Hit rates are genuinely
  higher than the main sets (~27.6% vs ~22.3%), consistent with
  the special-set positioning. If the coordinator wants the
  shiny Charizard modeled separately from the gold tin, that
  needs a distinct slotRarity (e.g. `Shiny Secret Rare`, which
  group B already uses for Shining Fates) — currently both are
  `Secret Rare` and would be equally likely (0.66% each) under a
  uniform pool, vs the measured 0.44/0.88 split. Flagging, not
  deciding.
- Anomalies: no Energy-category cards in the set list.
  Illustrator present for all 80 cards.

## Files produced

- `lib/data/swsh/sword-shield.json` (224 cards)
- `lib/data/swsh/rebel-clash.json` (217 cards)
- `lib/data/swsh/darkness-ablaze.json` (209 cards)
- `lib/data/swsh/champions-path.json` (88 cards)
- `public/pack-sword-shield.jpg`, `public/pack-rebel-clash.jpg`,
  `public/pack-darkness-ablaze.jpg`,
  `public/pack-champions-path.jpg`
- `scripts/seed-swsh-group-a.mjs` (reproducible; rerun =
  byte-identical output, verified)
- `lib/data/swsh/NOTES-group-a.md` (this file)
