import { NextResponse } from 'next/server';
import { requireAdmin, supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const admin = supabaseAdmin();
  if (!admin || !(await requireAdmin(req))) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }
  const { data } = await admin.from('imports').select('*').order('created_at', { ascending: false }).limit(100);
  const { data: audit } = await admin.from('admin_audit').select('*').order('created_at', { ascending: false }).limit(100);
  return NextResponse.json({ imports: data ?? [], audit: audit ?? [] });
}
