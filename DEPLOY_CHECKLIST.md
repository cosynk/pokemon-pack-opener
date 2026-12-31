# Deploy checklist — Pack Opener (Vercel + Supabase)

Nothing here is done yet; these are the exact steps. The app already builds
and runs in guest/local mode with zero env vars.

## 1. GitHub
- [ ] Create a new repo (e.g. `cosynk/pokemon-pack-opener`) and push this folder.
- [ ] Confirm no `.env` files or secrets are committed (`.gitignore` covers them).

## 2. Supabase (new project — do NOT reuse the tracker project)
- [ ] Create a new Supabase project (e.g. `pokemon-pack-opener`).
- [ ] SQL editor → paste and run `supabase/schema.sql`. Expect: 12 tables, RLS on,
      one seeded `sets` row (`30th-celebration`).
- [ ] Authentication → enable Email provider. Decide email confirmation on/off.
- [ ] Copy Project URL, anon/publishable key, and service-role/secret key.

## 3. Vercel
- [ ] Import the GitHub repo. **Root Directory: `web`**, Framework: Next.js.
- [ ] Env vars (Production + Preview):
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` (server-only)
  - `ADMIN_EMAILS` (comma-separated; Chase's admin email)
- [ ] Deploy. Note: the gallery importer fetches a full set (~25s for 161
      cards); `maxDuration = 60` is set on the route — on Vercel Hobby this
      may need Pro for imports of large sets.

## 4. First-run setup on the live site
- [ ] Sign up with the admin email from `ADMIN_EMAILS`; confirm email if required.
- [ ] Admin → confirm it shows "Signed in as admin" (not local mode).
- [ ] Admin → Manage Sets → Publish `30th Celebration` once (writes set + all
      199 cards to Supabase so `/api/sets` serves from the DB).
- [ ] Admin → Pack Configurations → Save configuration (writes pack_configs +
      pull_rates rows).
- [ ] Open a pack while signed in; verify rows appear in `openings`,
      `opening_cards`, `collections`.
- [ ] Sign up as a second, non-admin user; verify Admin is locked for them and
      collections are separate.

## 5. Optional
- [ ] Custom domain in Vercel.
- [ ] Add real Classic Collection / Energy images via Admin → Manage Cards
      when a verified source is available (currently typographic tiles).
- [ ] Supabase Auth → URL configuration: add the production domain.
