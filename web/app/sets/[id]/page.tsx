'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { CardTile, InspectModal, PackArt, btn } from '@/components/ui';
import { RARITY_ORDER, type CardT } from '@/lib/types';

export default function SetPage({ params }: { params: { id: string } }) {
  const { sets, collection } = useStore();
  const set = sets.find((s) => s.id === params.id);
  const [rarity, setRarity] = useState('All');
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [inspect, setInspect] = useState<CardT | null>(null);

  const ownedCount = useMemo(
    () => set?.cards.filter((c) => (collection[c.id] ?? 0) > 0).length ?? 0,
    [set, collection]);

  if (!set) return <p className="py-16 text-mute">Set not found.</p>;
  const shown = set.cards.filter((c) =>
    (rarity === 'All' || c.slotRarity === rarity) &&
    (!onlyMissing || (collection[c.id] ?? 0) === 0));
  const missingImages = set.cards.filter((c) => !c.image).length;

  return (
    <div className="py-10">
      <div className="flex flex-wrap gap-6 items-center">
        <PackArt art={set.packArt} className="w-24 rounded-[3px] ring-1 ring-neutral-800" />
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{set.name}</h1>
          <p className="text-mute text-sm mt-1">
            {set.cards.length} cards · released {set.releaseDate} · you own {ownedCount} unique
            ({Math.round((ownedCount / set.cards.length) * 100)}%)
          </p>
          <p className="text-xs text-mute mt-1">
            Source: <a className="underline" href={set.galleryUrl} target="_blank" rel="noreferrer">official card gallery</a>
            {' '}· card data via TCGdex
            {missingImages > 0 && <> · {missingImages} cards have no verified image in source data yet</>}
          </p>
          <Link href="/open" className={`${btn} mt-4`}>Open a pack</Link>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mt-10 mb-6 items-center">
        <select className="bg-panel border border-line rounded-full px-4 py-2 min-h-11 text-sm outline-none focus:border-neutral-500" value={rarity} onChange={(e) => setRarity(e.target.value)}>
          <option>All</option>
          {RARITY_ORDER.filter((r) => set.cards.some((c) => c.slotRarity === r)).map((r) => <option key={r}>{r}</option>)}
        </select>
        <label className="text-sm text-mute flex items-center gap-2">
          <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />
          Missing only
        </label>
        <span className="text-sm text-mute">{shown.length} shown</span>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3.5 sm:gap-5">
        {shown.map((c) => (
          <CardTile key={c.id} card={c} qty={collection[c.id] ?? 0}
            owned={(collection[c.id] ?? 0) > 0} onClick={() => setInspect(c)} />
        ))}
      </div>
      {inspect && <InspectModal card={inspect} qty={collection[inspect.id] ?? 0} onClose={() => setInspect(null)} />}
    </div>
  );
}
