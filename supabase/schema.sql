-- Pokémon TCG Pack Opener — Supabase schema
-- Run in the Supabase SQL editor for a NEW project (do not reuse the tracker project).
-- RLS: public reads published sets/cards/configs; users own their
-- collection/openings/preferences; all admin writes go through server
-- route handlers using the service-role key (which bypasses RLS) after an
-- ADMIN_EMAILS allowlist check. No admin policies are granted to anon/authenticated.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.sets (
  id text primary key,
  name text not null,
  release_date date,
  gallery_url text,
  pack_art text not null default '/pack-art.jpg',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cards (
  id text primary key,
  set_id text not null references public.sets(id) on delete cascade,
  local_id text,
  name text not null,
  rarity text,
  slot_rarity text not null,
  category text,
  types text[] not null default '{}',
  illustrator text,
  image text,
  image_low text,
  unique (set_id, id)
);
create index if not exists cards_set_idx on public.cards(set_id);
create index if not exists cards_rarity_idx on public.cards(slot_rarity);

create table if not exists public.booster_packs (
  id uuid primary key default gen_random_uuid(),
  set_id text not null references public.sets(id) on delete cascade,
  name text not null,
  artwork text not null,
  cards_per_pack int not null default 6,
  created_at timestamptz not null default now()
);

create table if not exists public.pack_configs (
  set_id text primary key references public.sets(id) on delete cascade,
  config jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.pull_rates (
  set_id text primary key references public.sets(id) on delete cascade,
  source text,
  status text not null default 'unverified', -- official | measured-estimate | unverified
  rates jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.collections (
  user_id uuid not null references auth.users(id) on delete cascade,
  card_id text not null,
  set_id text,
  quantity int not null default 0 check (quantity >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, card_id)
);

create table if not exists public.openings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  set_id text not null,
  opened_at timestamptz not null default now()
);
create index if not exists openings_user_idx on public.openings(user_id, opened_at desc);

create table if not exists public.opening_cards (
  opening_id uuid not null references public.openings(id) on delete cascade,
  card_id text not null,
  slot_index int not null,
  primary key (opening_id, slot_index)
);

create table if not exists public.preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  sound boolean not null default true,
  animation_speed text not null default 'normal',
  updated_at timestamptz not null default now()
);

create table if not exists public.imports (
  id uuid primary key default gen_random_uuid(),
  source_url text,
  set_name text,
  status text not null default 'staged',
  detail text,
  created_at timestamptz not null default now()
);

create table if not exists public.admin_audit (
  id uuid primary key default gen_random_uuid(),
  admin_email text,
  action text not null,
  detail text,
  created_at timestamptz not null default now()
);

-- Row level security
alter table public.profiles enable row level security;
alter table public.sets enable row level security;
alter table public.cards enable row level security;
alter table public.booster_packs enable row level security;
alter table public.pack_configs enable row level security;
alter table public.pull_rates enable row level security;
alter table public.collections enable row level security;
alter table public.openings enable row level security;
alter table public.opening_cards enable row level security;
alter table public.preferences enable row level security;
alter table public.imports enable row level security;
alter table public.admin_audit enable row level security;

-- Public catalog reads (published sets only; cards/configs follow their set)
drop policy if exists sets_public_read on public.sets;
create policy sets_public_read on public.sets for select using (published);
drop policy if exists cards_public_read on public.cards;
create policy cards_public_read on public.cards for select
  using (exists (select 1 from public.sets s where s.id = set_id and s.published));
drop policy if exists packs_public_read on public.booster_packs;
create policy packs_public_read on public.booster_packs for select
  using (exists (select 1 from public.sets s where s.id = set_id and s.published));
drop policy if exists configs_public_read on public.pack_configs;
create policy configs_public_read on public.pack_configs for select
  using (exists (select 1 from public.sets s where s.id = set_id and s.published));
drop policy if exists rates_public_read on public.pull_rates;
create policy rates_public_read on public.pull_rates for select
  using (exists (select 1 from public.sets s where s.id = set_id and s.published));

-- Per-user data
drop policy if exists profiles_own on public.profiles;
create policy profiles_own on public.profiles for all
  using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists collections_own on public.collections;
create policy collections_own on public.collections for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists openings_own on public.openings;
create policy openings_own on public.openings for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists opening_cards_own on public.opening_cards;
create policy opening_cards_own on public.opening_cards for all
  using (exists (select 1 from public.openings o where o.id = opening_id and o.user_id = auth.uid()))
  with check (exists (select 1 from public.openings o where o.id = opening_id and o.user_id = auth.uid()));
drop policy if exists preferences_own on public.preferences;
create policy preferences_own on public.preferences for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- imports + admin_audit: no anon/authenticated policies => service role only.

-- Seed the first set shell (cards are seeded from the app via Admin publish,
-- or run web/scripts/seed-tcgdex.mjs and import through the admin importer).
insert into public.sets (id, name, release_date, gallery_url, pack_art, published)
values ('30th-celebration', '30th Celebration', '2026-09-16',
        'https://tcg.pokemon.com/en-us/galleries/30th-celebration/', '/pack-art.jpg', true)
on conflict (id) do nothing;
