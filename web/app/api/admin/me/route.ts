import { NextResponse } from 'next/server';
import { adminEmails, requireAdmin, supabaseConfigured, userFromRequest } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

/** Tells the admin UI how it is gated: unconfigured (local), locked, or admin. */
export async function GET(req: Request) {
  if (!supabaseConfigured) {
    return NextResponse.json({ mode: 'local-unconfigured', admin: false,
      message: 'Supabase is not configured. Admin edits apply to this browser only and are not protected. Set Supabase env vars + ADMIN_EMAILS to lock this down.' });
  }
  const user = await userFromRequest(req);
  if (!user) return NextResponse.json({ mode: 'locked', admin: false, message: 'Sign in with an admin account.' });
  const admin = await requireAdmin(req);
  if (!admin) {
    return NextResponse.json({ mode: 'locked', admin: false,
      message: `${user.email} is not in ADMIN_EMAILS (${adminEmails().length} admin(s) configured).` });
  }
  return NextResponse.json({ mode: 'admin', admin: true, email: user.email });
}
