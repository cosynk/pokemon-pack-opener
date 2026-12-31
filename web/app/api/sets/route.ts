import { NextResponse } from 'next/server';
import { SEED_SETS, SEED_SOURCE } from '@/lib/data';
import { DEFAULT_PACK_CONFIG } from '@/lib/pack-config';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

/** Published sets + cards. Prefers Supabase when configured; falls back to seeded data. */
export async function GET() {
  const admin = supabaseAdmin();
  if (admin) {
    const { data: sets } = await admin.from('sets').select('*').eq('published', true);
    if (sets && sets.length > 0) {
      const { data: cards } = await admin.from('cards').select('*');
      return NextResponse.json({
        source: 'supabase',
        sets: sets.map((s) => ({
          id: s.id, name: s.name, releaseDate: s.release_date, galleryUrl: s.gallery_url,
          packArt: s.pack_art, published: s.published,
          cards: (cards ?? []).filter((c) => c.set_id === s.id),
        })),
      });
    }
  }
  return NextResponse.json({
    source: SEED_SOURCE,
    sets: SEED_SETS.map((s) => ({ ...s, cardCount: s.cards.length })),
    packConfig: DEFAULT_PACK_CONFIG,
  });
}
