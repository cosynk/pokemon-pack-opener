'use client';
import { useMemo, useState } from 'react';
import { useStore } from '@/lib/store';
import { CardTile, InspectModal, SectionTitle, input } from '@/components/ui';
import { RARITY_ORDER, eraOfSet, groupSetsByEra, type CardT } from '@/lib/types';

export default function CollectionPage() {
  const { sets, collection, ready } = useStore();
  const [era, setEra] = useState('All');
  const [rarity, setRarity] = useState('All');
  const [type, setType] = useState('All');
  const [query, setQuery] = useState('');
  const [inspect, setInspect] = useState<CardT | null>(null);

  const publishedSets = useMemo(() => sets.filter((s) => s.published), [sets]);
  const eras = useMemo(() => groupSetsByEra(publishedSets).map((g) => g.era), [publishedSets]);
  // Cards tagged with their set's era for filtering; stats stay global.
  const entries = useMemo(
    () => publishedSets.flatMap((s) => s.cards.map((card) => ({ card, era: eraOfSet(s) }))),
    [publishedSets],
  );
  const all = useMemo(() => entries.map((e) => e.card), [entries]);
  const owned = all.filter((c) => (collection[c.id] ?? 0) > 0);
  const totalQty = owned.reduce((s, c) => s + collection[c.id], 0);
  const dupes = totalQty - owned.length;
  const pct = all.length ? Math.round((owned.length / all.length) * 100) : 0;
  const types = useMemo(() => [...new Set(all.flatMap((c) => c.types))].sort(), [all]);

  const shown = entries
    .filter(({ card: c, era: cardEra }) =>
      (collection[c.id] ?? 0) > 0 &&
      (era === 'All' || cardEra === era) &&
      (rarity === 'All' || c.slotRarity === rarity) &&
      (type === 'All' || c.types.includes(type)) &&
      c.name.toLowerCase().includes(query.toLowerCase()))
    .map(({ card }) => card);

  return (
    <div className="py-10">
      <SectionTitle sub={`${owned.length} unique of ${all.length} cards · ${pct}% complete · ${totalQty} total · ${dupes} duplicates`}>
        Collection
      </SectionTitle>
      <div className="h-1 bg-panel rounded-full overflow-hidden mb-8">
        <div className="h-full bg-gold transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex flex-wrap gap-3 mb-8">
        <input className={`${input} max-w-56`} placeholder="Search cards" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Era" className="bg-panel border border-line rounded-full px-4 py-2 min-h-11 text-sm outline-none focus:border-neutral-500" value={era} onChange={(e) => setEra(e.target.value)}>
          <option value="All">All eras</option>
          {eras.map((e) => <option key={e} value={e}>{e}</option>)}
        </select>
        <select className="bg-panel border border-line rounded-full px-4 py-2 min-h-11 text-sm outline-none focus:border-neutral-500" value={rarity} onChange={(e) => setRarity(e.target.value)}>
          <option>All</option>
          {RARITY_ORDER.map((r) => <option key={r}>{r}</option>)}
        </select>
        <select className="bg-panel border border-line rounded-full px-4 py-2 min-h-11 text-sm outline-none focus:border-neutral-500" value={type} onChange={(e) => setType(e.target.value)}>
          <option>All</option>
          {types.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>
      {!ready ? <p className="text-mute text-sm">Loading…</p>
        : owned.length === 0 ? <p className="text-mute text-sm">Nothing here yet — open a pack and your pulls land here automatically.</p>
        : shown.length === 0 ? <p className="text-mute text-sm">No cards match those filters.</p>
        : (
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3.5 sm:gap-5">
            {shown.map((c) => (
              <CardTile key={c.id} card={c} qty={collection[c.id]} onClick={() => setInspect(c)} />
            ))}
          </div>
        )}
      {inspect && <InspectModal card={inspect} qty={collection[inspect.id] ?? 0} onClose={() => setInspect(null)} />}
    </div>
  );
}
