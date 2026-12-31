import { NextResponse } from 'next/server';
import { requireAdmin, supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

/** Publish/update a set + its cards (admin only, service role). */
export async function POST(req: Request) {
  const admin = supabaseAdmin();
  const user = await requireAdmin(req);
  if (!admin || !user) return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  const { set } = await req.json().catch(() => ({}));
  if (!set?.id || !set?.name) return NextResponse.json({ error: 'set.id and set.name required' }, { status: 400 });

  const { error } = await admin.from('sets').upsert({
    id: set.id, name: set.name, release_date: set.releaseDate || null,
    gallery_url: set.galleryUrl, pack_art: set.packArt, published: Boolean(set.published),
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (Array.isArray(set.cards)) {
    const rows = set.cards.map((c: Record<string, unknown>) => ({
      id: c.id, set_id: set.id, local_id: c.localId, name: c.name, rarity: c.rarity,
      slot_rarity: c.slotRarity, category: c.category, types: c.types,
      illustrator: c.illustrator, image: c.image, image_low: c.imageLow,
    }));
    const { error: cardErr } = await admin.from('cards').upsert(rows);
    if (cardErr) return NextResponse.json({ error: cardErr.message }, { status: 500 });
  }
  await admin.from('admin_audit').insert({ admin_email: user.email, action: 'upsert-set', detail: set.id });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const admin = supabaseAdmin();
  const user = await requireAdmin(req);
  if (!admin || !user) return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  const { id } = await req.json().catch(() => ({}));
  const { error } = await admin.from('sets').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await admin.from('admin_audit').insert({ admin_email: user.email, action: 'delete-set', detail: id });
  return NextResponse.json({ ok: true });
}
