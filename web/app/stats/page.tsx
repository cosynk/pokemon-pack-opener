'use client';
import { useMemo, useState } from 'react';
import { useStore } from '@/lib/store';
import { cardById } from '@/lib/data';
import { CardTile, InspectModal, SectionTitle } from '@/components/ui';
import { RARITY_ORDER, RARITY_TIER, type CardT } from '@/lib/types';

export default function StatsPage() {
  const { sets, collection, openings, ready } = useStore();
  const [inspect, setInspect] = useState<CardT | null>(null);

  const stats = useMemo(() => {
    const all = sets.filter((s) => s.published).flatMap((s) => s.cards);
    const owned = all.filter((c) => (collection[c.id] ?? 0) > 0);
    const totalQty = owned.reduce((s, c) => s + collection[c.id], 0);
    const byRarity = RARITY_ORDER.map((r) => ({
      rarity: r,
      pulled: openings.flatMap((o) => o.cardIds)
        .filter((id) => cardById(sets, id)?.card.slotRarity === r).length,
      unique: owned.filter((c) => c.slotRarity === r).length,
      total: all.filter((c) => c.slotRarity === r).length,
    })).filter((r) => r.total > 0);
    const best = [...owned]
      .sort((a, b) => (RARITY_TIER[b.slotRarity] ?? 0) - (RARITY_TIER[a.slotRarity] ?? 0))
      .slice(0, 8);
    return { all, owned, totalQty, byRarity, best };
  }, [sets, collection, openings]);

  const maxPulled = Math.max(1, ...stats.byRarity.map((r) => r.pulled));

  return (
    <div className="py-10">
      <SectionTitle>Statistics</SectionTitle>
      {!ready ? <p className="text-mute text-sm">Loading…</p> : (
        <>
          <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
            {[
              ['Packs opened', openings.length],
              ['Cards obtained', stats.totalQty],
              ['Unique cards', stats.owned.length],
              ['Duplicates', stats.totalQty - stats.owned.length],
              ['Completion', `${stats.all.length ? Math.round((stats.owned.length / stats.all.length) * 100) : 0}%`],
              ['Sets', sets.filter((s) => s.published).length],
            ].map(([k, v]) => (
              <div key={k as string} className="border-t border-line pt-3">
                <dt className="text-xs text-mute uppercase tracking-widest">{k}</dt>
                <dd className="text-2xl font-semibold mt-1">{v}</dd>
              </div>
            ))}
          </dl>

          <h3 className="font-medium mt-12 mb-4">Rarity distribution</h3>
          <div className="space-y-2">
            {stats.byRarity.map((r) => (
              <div key={r.rarity} className="grid grid-cols-[170px_1fr_130px] items-center gap-3 text-sm">
                <span className="truncate">{r.rarity}</span>
                <div className="h-2 bg-panel rounded-full overflow-hidden">
                  <div className="h-full bg-neutral-300" style={{ width: `${(r.pulled / maxPulled) * 100}%` }} />
                </div>
                <span className="text-mute text-right">{r.pulled} pulled · {r.unique}/{r.total}</span>
              </div>
            ))}
          </div>

          <h3 className="font-medium mt-12 mb-4">Best pulls</h3>
          {stats.best.length === 0
            ? <p className="text-mute text-sm">No pulls yet.</p>
            : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-8 gap-4">
                {stats.best.map((c) => (
                  <CardTile key={c.id} card={c} qty={collection[c.id]} onClick={() => setInspect(c)} />
                ))}
              </div>
            )}

          <h3 className="font-medium mt-12 mb-4">Opening history</h3>
          {openings.length === 0
            ? <p className="text-mute text-sm">No openings yet.</p>
            : (
              <ul className="divide-y divide-line border-y border-line">
                {openings.slice(0, 30).map((o) => (
                  <li key={o.id} className="py-3 text-sm flex flex-wrap gap-x-4">
                    <span className="text-mute whitespace-nowrap">{new Date(o.openedAt).toLocaleString()}</span>
                    <span>{o.cardIds.map((id) => {
                      const c = cardById(sets, id)?.card;
                      return c ? `${c.name}${(RARITY_TIER[c.slotRarity] ?? 0) >= 3 ? ` (${c.slotRarity})` : ''}` : id;
                    }).join(' · ')}</span>
                  </li>
                ))}
              </ul>
            )}
        </>
      )}
      {inspect && <InspectModal card={inspect} qty={collection[inspect.id] ?? 0} onClose={() => setInspect(null)} />}
    </div>
  );
}
