import { NextResponse } from 'next/server';
import { SEED_SETS } from '@/lib/data';
import { cardRowToCard, setRowToSet } from '@/lib/db-map';
import { mergeCatalogSets } from '@/lib/catalog-merge';
import { DEFAULT_PACK_CONFIG } from '@/lib/pack-config';
import { rollPackDetailed } from '@/lib/engine';
import { supabaseAdmin, userFromRequest } from '@/lib/supabase';
import type { PackConfig, SetT } from '@/lib/types';

export const dynamic = 'force-dynamic';

/**
 * Server-side pack roll. Requires a signed-in user when Supabase is
 * configured; persists opening + collection. In guest/local mode the
 * client rolls locally (this route returns 401 and the UI falls back).
 *
 * The set + cards + pack config are loaded from Supabase by setId so
 * admin-imported sets (e.g. Ascended Heroes) roll their real catalog and
 * odds — including god packs. Seed data is only a fallback when the DB
 * has no such set AND the id matches a seed set; unknown ids 404 rather
 * than silently rolling a different set.
 */
export async function POST(req: Request) {
  const user = await userFromRequest(req);
  const admin = supabaseAdmin();
  if (!user || !admin) {
    return NextResponse.json({ error: 'Sign in required for server-side openings' }, { status: 401 });
  }
  const { setId } = await req.json().catch(() => ({}));
  if (typeof setId !== 'string' || !setId) {
    return NextResponse.json({ error: 'setId is required' }, { status: 400 });
  }

  let set: SetT | null = null;
  const { data: setRow } = await admin
    .from('sets').select('*').eq('id', setId).eq('published', true).maybeSingle();
  if (setRow) {
    const { data: cardRows } = await admin.from('cards').select('*').eq('set_id', setId);
    if (cardRows && cardRows.length > 0) {
      // Union seed cards in: a seed set's DB rows may be only the
      // admin-edited subset (30th Celebration: 2 of 199 cards), and
      // rolling from that alone deals near-empty packs. DB versions win.
      set = mergeCatalogSets(
        [setRowToSet(setRow, cardRows.map(cardRowToCard))],
        [], SEED_SETS, { includeSeedOnlySets: false },
      )[0];
    }
  }
  if (!set) {
    // DB has no published set/cards under this id: seed fallback only for
    // an exact seed id, never a different set.
    set = SEED_SETS.find((s) => s.id === setId) ?? null;
  }
  if (!set) {
    return NextResponse.json({ error: `Unknown set "${setId}"` }, { status: 404 });
  }

  // Pack config from DB; the seed default only applies to its own set.
  let cfg: PackConfig | null = null;
  const { data: cfgRow } = await admin
    .from('pack_configs').select('config').eq('set_id', set.id).maybeSingle();
  if (cfgRow?.config) cfg = cfgRow.config as PackConfig;
  else if (set.id === DEFAULT_PACK_CONFIG.setId) cfg = DEFAULT_PACK_CONFIG;
  if (!cfg) {
    return NextResponse.json(
      { error: `No pack configuration saved for "${set.name}" — save one in Admin → Pack Configurations.` },
      { status: 409 });
  }

  const { cards, godPack } = rollPackDetailed(set, cfg);
  const { data: opening, error } = await admin
    .from('openings').insert({ user_id: user.id, set_id: set.id }).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await admin.from('opening_cards').insert(
    cards.map((c, i) => ({ opening_id: opening.id, card_id: c.id, slot_index: i })));

  for (const c of cards) {
    const { data: row } = await admin.from('collections')
      .select('quantity').eq('user_id', user.id).eq('card_id', c.id).maybeSingle();
    if (row) {
      await admin.from('collections').update({ quantity: row.quantity + 1 })
        .eq('user_id', user.id).eq('card_id', c.id);
    } else {
      await admin.from('collections').insert({ user_id: user.id, card_id: c.id, set_id: set.id, quantity: 1 });
    }
  }
  return NextResponse.json({ openingId: opening.id, cardIds: cards.map((c) => c.id), godPack });
}
