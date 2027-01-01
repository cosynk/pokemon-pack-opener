import { NextResponse } from 'next/server';
import { SEED_SETS, SEED_SOURCE } from '@/lib/data';
import { cardRowToCard, setRowToSet } from '@/lib/db-map';
import { mergeCatalogSets } from '@/lib/catalog-merge';
import { DEFAULT_PACK_CONFIG, SEED_PACK_CONFIGS } from '@/lib/pack-config';
import { supabaseAdmin } from '@/lib/supabase';
import type { PackConfig } from '@/lib/types';

export const dynamic = 'force-dynamic';

/**
 * Published sets + cards + pack configs. Prefers Supabase when configured
 * (server catalog/configs are authoritative on the client); falls back to
 * seeded data. Cards are mapped to the app CardT shape (slotRarity etc.).
 */
export async function GET() {
  const admin = supabaseAdmin();
  if (admin) {
    const { data: sets } = await admin.from('sets').select('*').eq('published', true);
    if (sets && sets.length > 0) {
      const [{ data: cards }, { data: cfgRows }] = await Promise.all([
        admin.from('cards').select('*'),
        admin.from('pack_configs').select('set_id, config'),
      ]);
      const configs: Record<string, PackConfig> = {};
      for (const row of cfgRows ?? []) {
        if (row.config) configs[row.set_id] = row.config as PackConfig;
      }
      const dbSets = sets.map((s) => setRowToSet(
        s,
        (cards ?? []).filter((c) => c.set_id === s.id).map(cardRowToCard),
      ));
      return NextResponse.json({
        source: 'supabase',
        // Union seed cards into matching DB sets: the DB may hold only
        // admin-edited cards for a seed set (30th Celebration had 2 of
        // 199), which must not shrink the catalog. DB card versions win.
        // Seed-only sets (Mega Evolution era + Classic Collection pack)
        // are published seed sets and must appear alongside DB sets.
        sets: mergeCatalogSets(dbSets, [], SEED_SETS),
        // DB-saved configs win; seed defaults cover the rest.
        configs: { ...SEED_PACK_CONFIGS, ...configs },
      });
    }
  }
  return NextResponse.json({
    source: SEED_SOURCE,
    sets: SEED_SETS.map((s) => ({ ...s, cardCount: s.cards.length })),
    configs: { ...SEED_PACK_CONFIGS },
    packConfig: DEFAULT_PACK_CONFIG,
  });
}
