import { NextResponse } from 'next/server';
import { validatePackConfig } from '@/lib/pack-config';
import { requireAdmin, supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const admin = supabaseAdmin();
  const user = await requireAdmin(req);
  if (!admin || !user) return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  const { config } = await req.json().catch(() => ({}));
  if (!config?.setId) return NextResponse.json({ error: 'config.setId required' }, { status: 400 });
  const errors = validatePackConfig(config);
  if (errors.length) return NextResponse.json({ error: errors.join(' ') }, { status: 422 });
  const { error } = await admin.from('pack_configs').upsert({ set_id: config.setId, config });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await admin.from('pull_rates').upsert({
    set_id: config.setId, source: config.oddsSource, status: config.oddsStatus,
    rates: config.slots,
  });
  await admin.from('admin_audit').insert({ admin_email: user.email, action: 'update-config', detail: config.setId });
  return NextResponse.json({ ok: true });
}
