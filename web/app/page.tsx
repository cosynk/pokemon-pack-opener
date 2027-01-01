'use client';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { cardById } from '@/lib/data';
import { PackArt, SectionTitle, btn, btnGhost } from '@/components/ui';
import { groupSetsByEra } from '@/lib/types';

export default function Home() {
  const { sets, openings, collection, site, ready } = useStore();
  const published = sets.filter((s) => s.published);
  const featured = published.find((s) => s.id === site.featuredSetId) ?? published[0];
  const totalCards = featured?.cards.length ?? 0;
  const unique = featured ? featured.cards.filter((c) => (collection[c.id] ?? 0) > 0).length : 0;
  const pct = totalCards ? Math.round((unique / totalCards) * 100) : 0;

  return (
    <div className="py-10 sm:py-14">
      <section className="grid md:grid-cols-2 gap-10 items-center">
        <div>
          <p className="text-xs uppercase tracking-[0.25em] text-gold">Pokémon TCG · 30th Anniversary</p>
          <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight mt-3 leading-[1.05]">
            {featured?.name ?? 'Pack Opener'}
          </h1>
          <p className="text-mute mt-4 leading-relaxed max-w-md">
            Five foil cards, a guaranteed Pikachu, and a foil Basic Energy — rolled on measured
            pull rates from 3,000+ real opened packs. No official odds exist, so we publish ours.
          </p>
          <div className="flex gap-3 mt-7">
            <Link href="/open" className={btn}>Open a pack</Link>
            {featured && <Link href={`/sets/${featured.id}`} className={btnGhost}>View checklist</Link>}
          </div>
          {ready && (
            <dl className="grid grid-cols-3 gap-6 mt-10 max-w-md">
              <div><dt className="text-xs text-mute uppercase tracking-widest">Packs opened</dt>
                <dd className="text-2xl font-semibold mt-1">{openings.length}</dd></div>
              <div><dt className="text-xs text-mute uppercase tracking-widest">Unique cards</dt>
                <dd className="text-2xl font-semibold mt-1">{unique}<span className="text-mute text-base">/{totalCards}</span></dd></div>
              <div><dt className="text-xs text-mute uppercase tracking-widest">Complete</dt>
                <dd className="text-2xl font-semibold mt-1">{pct}%</dd></div>
            </dl>
          )}
        </div>
        <div className="flex justify-center">
          {featured && (
            <Link href="/open" className="block w-56 sm:w-64 hover:-translate-y-1.5 transition-transform duration-300">
              <PackArt art={featured.packArt} className="w-full rounded-lg shadow-[0_30px_60px_rgba(0,0,0,.65)] ring-1 ring-neutral-800" />
            </Link>
          )}
        </div>
      </section>

      <section className="mt-20">
        <SectionTitle sub="Every set is generated from its card database — new sets appear here automatically once published in Admin.">
          Available sets
        </SectionTitle>
        {groupSetsByEra(published).map(({ era, sets: eraSets }) => (
          <div key={era} className="mt-10 first:mt-0">
            <div className="flex items-baseline gap-3 mb-4">
              <h3 className="text-lg font-semibold tracking-tight">{era}</h3>
              <span className="text-xs text-mute">
                {eraSets.length} {eraSets.length === 1 ? 'set' : 'sets'}
              </span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {eraSets.map((s) => (
                <div key={s.id} className="border border-line rounded-2xl bg-panel/40 p-5 flex gap-4 items-center hover:border-neutral-600 transition-colors">
                  <PackArt art={s.packArt} className="w-14 rounded-md ring-1 ring-neutral-800 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-mute mt-0.5">{s.cards.length} cards · {s.releaseDate}</div>
                    <div className="flex gap-3 mt-2 text-sm">
                      <Link href="/open" className="text-gold hover:underline">Open</Link>
                      <Link href={`/sets/${s.id}`} className="text-mute hover:text-white">Checklist</Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="mt-16">
        <SectionTitle>Recently opened</SectionTitle>
        {!ready ? <p className="text-mute text-sm">Loading…</p>
          : openings.length === 0
            ? <p className="text-mute text-sm">No packs yet. Your first pull is waiting.</p>
            : (
              <ul className="divide-y divide-line border-y border-line">
                {openings.slice(0, 8).map((o) => {
                  const names = o.cardIds.map((id) => cardById(sets, id)?.card.name).filter(Boolean);
                  return (
                    <li key={o.id} className="py-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                      <span className="text-mute">{new Date(o.openedAt).toLocaleString()}</span>
                      <span className="truncate">{names.join(' · ')}</span>
                    </li>
                  );
                })}
              </ul>
            )}
      </section>
    </div>
  );
}
