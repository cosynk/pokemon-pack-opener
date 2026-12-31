import { NextResponse } from 'next/server';
import { supabaseAdmin, userFromRequest } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const user = await userFromRequest(req);
  const admin = supabaseAdmin();
  if (!user || !admin) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const { data: cols } = await admin.from('collections').select('card_id, quantity').eq('user_id', user.id);
  const { data: ops } = await admin.from('openings')
    .select('id, set_id, opened_at, opening_cards(card_id, slot_index)')
    .eq('user_id', user.id).order('opened_at', { ascending: false }).limit(200);
  const collection: Record<string, number> = {};
  for (const r of cols ?? []) collection[r.card_id] = r.quantity;
  const openings = (ops ?? []).map((o) => ({
    id: o.id, setId: o.set_id, openedAt: o.opened_at,
    cardIds: [...(o.opening_cards ?? [])].sort((a, b) => a.slot_index - b.slot_index).map((c) => c.card_id),
  }));
  return NextResponse.json({ collection, openings });
}

/** Reset the signed-in user's collection + history. */
export async function DELETE(req: Request) {
  const user = await userFromRequest(req);
  const admin = supabaseAdmin();
  if (!user || !admin) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  await admin.from('collections').delete().eq('user_id', user.id);
  await admin.from('openings').delete().eq('user_id', user.id);
  return NextResponse.json({ ok: true });
}
