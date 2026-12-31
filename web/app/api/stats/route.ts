import { NextResponse } from 'next/server';
import { SEED_SETS } from '@/lib/data';
import { supabaseAdmin, userFromRequest } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const user = await userFromRequest(req);
  const admin = supabaseAdmin();
  if (!user || !admin) return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  const [{ count: packs }, { data: cols }] = await Promise.all([
    admin.from('openings').select('*', { count: 'exact', head: true }).eq('user_id', user.id),
    admin.from('collections').select('card_id, quantity').eq('user_id', user.id),
  ]);
  const totalCards = SEED_SETS.flatMap((s) => s.cards).length;
  const unique = (cols ?? []).length;
  const obtained = (cols ?? []).reduce((s, r) => s + r.quantity, 0);
  return NextResponse.json({
    packsOpened: packs ?? 0, cardsObtained: obtained, uniqueCards: unique,
    duplicates: obtained - unique,
    completionPct: totalCards ? Math.round((unique / totalCards) * 100) : 0,
  });
}
