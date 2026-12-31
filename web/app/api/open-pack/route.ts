import { NextResponse } from 'next/server';
import { SEED_SETS } from '@/lib/data';
import { DEFAULT_PACK_CONFIG } from '@/lib/pack-config';
import { rollPackDetailed } from '@/lib/engine';
import { supabaseAdmin, userFromRequest } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

/**
 * Server-side pack roll. Requires a signed-in user when Supabase is
 * configured; persists opening + collection. In guest/local mode the
 * client rolls locally (this route returns 401 and the UI falls back).
 */
export async function POST(req: Request) {
  const user = await userFromRequest(req);
  const admin = supabaseAdmin();
  if (!user || !admin) {
    return NextResponse.json({ error: 'Sign in required for server-side openings' }, { status: 401 });
  }
  const { setId } = await req.json().catch(() => ({}));
  const set = SEED_SETS.find((s) => s.id === setId) ?? SEED_SETS[0];

  // Prefer the DB pack config if one exists for this set.
  let cfg = DEFAULT_PACK_CONFIG;
  const { data: cfgRow } = await admin.from('pack_configs').select('config').eq('set_id', set.id).maybeSingle();
  if (cfgRow?.config) cfg = cfgRow.config;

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
