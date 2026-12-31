# Pokémon TCG Pack Opener

Standalone public pack-opening platform: Next.js 14 + TypeScript + Tailwind +
Supabase (Postgres + Auth), deployable to Vercel. First set: **30th
Celebration** (released 2026-09-16).

Fan-made simulator. Not affiliated with Nintendo, Creatures Inc., GAME FREAK
inc., or The Pokémon Company.

## What's inside

```
pokemon-pack-opener/
  assets/pack-art-original.jpg   Chase's exact booster artwork (original, untouched)
  supabase/schema.sql            Tables + RLS (run in a NEW Supabase project)
  .env.example                   Env vars for Vercel / local dev
  DEPLOY_CHECKLIST.md            Step-by-step deploy
  web/                           Next.js app (Vercel Root Directory = web)
    app/                         Home, Open, Collection, Sets, Stats, Settings,
                                 Login, Admin, API routes
    components/ui.tsx            Nav, card tiles, inspect modal, pack art
    lib/engine.ts                Weighted slot randomization (seedable RNG)
    lib/pack-config.ts           Slot config + odds derivation (documented)
    lib/importer.ts              Gallery-URL importer + CSV fallback
    lib/data/sets.json           Real seeded card data (TCGdex)
    lib/store.tsx                Client state; localStorage guest mode + Supabase sync
    public/pack-art.jpg          Booster art (white margins cropped only)
    scripts/seed-tcgdex.mjs      Re-fetch real card data from TCGdex
    scripts/simulate.mjs         Statistical test (100k packs)
```

## Pack art

`web/public/pack-art.jpg` is Chase's exact English 30th Celebration booster
artwork with only the white margins cropped (1179×1572 → 638×1279). The
untouched original is kept in `assets/`. To swap art for a future set, drop a
new image in `web/public/` and set the set's pack-art path in
Admin → Manage Sets.

## Odds — measured estimates, never official

The Pokémon Company publishes no official pull rates. Weights in
`lib/pack-config.ts` derive from the TCGplayer Authentication Center study of
3,000+ opened packs (2026-09-24): Double Rare 21.02%, Illustration Rare
19.72%, Classic Collection 10.15%, Special Illustration Rare 4.88%,
Futuristic Rare 0.83% per pack. RGB Mew was unmeasured (0 in sample) and uses
a disclosed estimate of 0.025% (~1/4,000 any color). The full slot derivation
is documented in `lib/pack-config.ts` and shown in the UI. Duplicate rule: no
duplicate card IDs within a pack.

Verify any time: `cd web && node scripts/simulate.mjs 100000`

## Card data

Seeded from the TCGdex API (sets `30th` + `30th-c`): 199 cards — Common 68,
Rare 18, Double Rare 12, Pikachu Rare 30, Illustration Rare 18, Special
Illustration Rare 10, Futuristic Rare 2, RGB Rare 3, Classic Collection 30,
Basic Energy 8. Known source gaps, shown honestly in the UI and Admin (never
faked): the 30 Classic Collection cards and 8 foil Basic Energy have no image
in TCGdex; they render as typographic tiles until real images are added via
Admin → Manage Cards.

## Modes

- **Guest / local (no env vars):** fully playable; collection, stats, and
  admin edits persist in the browser's localStorage. Admin is unlocked on
  that device only and clearly labeled unprotected — there is no fake auth.
- **Supabase configured:** email/password accounts, per-user collection and
  history, server-side pack rolls, and admin locked to the `ADMIN_EMAILS`
  allowlist, verified in server route handlers. Service-role key is
  server-only.

## Admin importer

Admin → Add New Set: paste an official gallery URL. The server fetches the
page to identify the set (gallery cards render via JS, so card data/images
come from TCGdex matched by set name), stages an import report (card count,
missing images/metadata, duplicates, pack-config and odds status), and waits
for review. Publishing is always manual. CSV fallback included. New sets get
home listing, checklist, collection, and stats automatically; configure pack
slots/odds in Admin → Pack Configurations (validated, with a 20,000-pack
simulation preview).

## Develop

```bash
cd web
npm install
npm run dev        # http://localhost:3000
npm run build      # production build
npm run seed       # refresh lib/data/sets.json from TCGdex
npm run simulate   # 100k-pack statistical check
```
