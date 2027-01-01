import { NextResponse } from 'next/server';
import { importFromGalleryUrl, parseCardsCsv } from '@/lib/importer';
import { ensureBasicEnergy } from '@/lib/basic-energy';
import { requireAdmin, supabaseAdmin, supabaseConfigured } from '@/lib/supabase';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Stage an import for review (never auto-publishes).
 * Body: { url } for gallery import, or { csv, setId, setName } for CSV fallback.
 * When Supabase is configured this requires an admin session; in local mode
 * it runs unauthenticated but only returns staged data to the caller's browser.
 */
export async function POST(req: Request) {
  if (supabaseConfigured && !(await requireAdmin(req))) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }
  const body = await req.json().catch(() => ({}));
  try {
    if (body.csv) {
      const setId = body.setId ?? 'imported-set';
      const parsed = parseCardsCsv(body.csv, setId);
      const { cards, added: energyAdded } = ensureBasicEnergy(parsed, setId);
      return NextResponse.json({
        set: {
          id: body.setId ?? 'imported-set', name: body.setName ?? 'Imported set',
          releaseDate: '', galleryUrl: '', logo: null, symbol: null,
          packArt: '/pack-art.jpg', published: false, cards,
        },
        report: {
          sourceUrl: 'CSV upload', galleryTitle: null, tcgdexSetId: null,
          cardCount: cards.length,
          missingImages: cards.filter((c) => !c.image).map((c) => `#${c.localId} ${c.name}`),
          missingRarity: cards.filter((c) => !c.rarity).map((c) => `#${c.localId} ${c.name}`),
          duplicates: [],
          packConfigStatus: 'Needs configuration before enabling openings.',
          oddsStatus: 'Unverified — configure odds before publishing.',
          notes: [
            'Imported from CSV fallback.',
            ...(energyAdded
              ? ['Set had no Basic Energy cards — appended the 8 standard Basic Energy with era artwork (era from set id; set the era in Admin if wrong).']
              : []),
          ],
        },
      });
    }
    if (!body.url || !/^https?:\/\//.test(body.url)) {
      return NextResponse.json({ error: 'Provide a valid gallery URL' }, { status: 400 });
    }
    const staged = await importFromGalleryUrl(body.url);
    const admin = supabaseAdmin();
    if (admin) {
      await admin.from('imports').insert({
        source_url: body.url, set_name: staged.set.name, status: 'staged',
        detail: JSON.stringify(staged.report),
      });
    }
    return NextResponse.json(staged);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : 'Import failed' }, { status: 422 });
  }
}
