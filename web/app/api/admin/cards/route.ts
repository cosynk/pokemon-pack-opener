import { NextResponse } from 'next/server';
import { requireAdmin, supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const admin = supabaseAdmin();
  const user = await requireAdmin(req);
  if (!admin || !user) return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  const { setId, card } = await req.json().catch(() => ({}));
  if (!setId || !card?.id) return NextResponse.json({ error: 'setId and card.id required' }, { status: 400 });
  const { error } = await admin.from('cards').upsert({
    id: card.id, set_id: setId, local_id: card.localId, name: card.name, rarity: card.rarity,
    slot_rarity: card.slotRarity, category: card.category, types: card.types,
    illustrator: card.illustrator, image: card.image, image_low: card.imageLow,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await admin.from('admin_audit').insert({ admin_email: user.email, action: 'upsert-card', detail: card.id });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const admin = supabaseAdmin();
  const user = await requireAdmin(req);
  if (!admin || !user) return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  const { id } = await req.json().catch(() => ({}));
  const { error } = await admin.from('cards').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await admin.from('admin_audit').insert({ admin_email: user.email, action: 'delete-card', detail: id });
  return NextResponse.json({ ok: true });
}
