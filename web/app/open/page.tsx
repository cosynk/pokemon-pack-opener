'use client';
import { useMemo, useState } from 'react';
import { useStore } from '@/lib/store';
import { CardFace, InspectModal, PackArt, btn, btnGhost } from '@/components/ui';
import { playFlip, playHit, playRip } from '@/lib/sound';
import { RARITY_TIER, type CardT } from '@/lib/types';

type Phase = 'idle' | 'tearing' | 'revealing' | 'results';

function CardBack() {
  return (
    <div className="w-full h-full bg-[#1d3f8f] border-[6px] border-[#e8e4d8] rounded-[6px] flex items-center justify-center">
      <div className="relative w-16 h-16 rounded-full border-4 border-black overflow-hidden bg-white">
        <div className="absolute top-0 left-0 right-0 h-1/2 bg-[#c8102e]" />
        <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1.5 bg-black" />
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white border-4 border-black" />
      </div>
    </div>
  );
}

export default function OpenPage() {
  const { sets, openPack, prefs, setPrefs, configs } = useStore();
  const published = sets.filter((s) => s.published);
  const [setId, setSetId] = useState(published[0]?.id ?? '');
  const set = published.find((s) => s.id === setId) ?? published[0];
  const [phase, setPhase] = useState<Phase>('idle');
  const [cards, setCards] = useState<CardT[]>([]);
  const [flipped, setFlipped] = useState<boolean[]>([]);
  const [inspect, setInspect] = useState<CardT | null>(null);
  const [error, setError] = useState('');
  const speed = prefs.animationSpeed === 'fast' ? 0.45 : prefs.animationSpeed === 'reduced' ? 0.05 : 1;
  const cfg = set ? configs[set.id] : undefined;

  const bestTier = useMemo(() => Math.max(0, ...cards.map((c) => RARITY_TIER[c.slotRarity] ?? 0)), [cards]);

  async function start() {
    if (!set) return;
    setError('');
    setPhase('tearing');
    if (prefs.sound) playRip();
    try {
      const rolled = await openPack(set.id);
      setCards(rolled);
      setFlipped(rolled.map(() => false));
      setTimeout(() => setPhase('revealing'), 820 * speed);
    } catch (e) {
      setPhase('idle');
      setError(e instanceof Error ? e.message : 'Could not open pack');
    }
  }

  function flip(i: number) {
    if (flipped[i]) { setInspect(cards[i]); return; }
    const next = [...flipped]; next[i] = true; setFlipped(next);
    if (prefs.sound) { playFlip(); playHit(RARITY_TIER[cards[i].slotRarity] ?? 0); }
    if (next.every(Boolean)) setTimeout(() => setPhase('results'), 700 * speed);
  }

  function revealAll() {
    setFlipped(cards.map(() => true));
    if (prefs.sound) playHit(bestTier);
    setTimeout(() => setPhase('results'), 750 * speed);
  }

  if (!set) return <p className="py-16 text-mute">No published sets yet. Publish one in Admin.</p>;

  return (
    <div className="py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Open a pack</h1>
          <p className="text-mute text-sm mt-1">{set.name} · 5 foil cards + 1 foil Basic Energy · guaranteed Pikachu</p>
        </div>
        <div className="flex items-center gap-3">
          {published.length > 1 && (
            <select value={set.id} onChange={(e) => { setSetId(e.target.value); setPhase('idle'); }}
              className="bg-panel border border-line rounded-sm px-3 py-2 text-sm">
              {published.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
          <button className={btnGhost} onClick={() => setPrefs({ ...prefs, sound: !prefs.sound })}>
            Sound {prefs.sound ? 'on' : 'off'}
          </button>
        </div>
      </div>

      {error && <p className="text-red-400 text-sm mt-4">{error}</p>}

      {(phase === 'idle' || phase === 'tearing') && (
        <div className="flex flex-col items-center mt-12">
          <button onClick={start} disabled={phase === 'tearing'} aria-label="Tap to open pack"
            className={`w-60 sm:w-72 transition-transform hover:-translate-y-1.5 duration-300 ${phase === 'tearing' ? 'pack-tearing' : ''}`}>
            <PackArt art={set.packArt} className="w-full rounded-[3px] shadow-[0_36px_70px_rgba(0,0,0,.7)] ring-1 ring-neutral-800" />
          </button>
          <p className="text-mute text-sm mt-6">{phase === 'tearing' ? 'Opening…' : 'Tap the pack to open it'}</p>
        </div>
      )}

      {(phase === 'revealing' || phase === 'results') && (
        <div className="mt-10">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {cards.map((card, i) => {
              const tier = RARITY_TIER[card.slotRarity] ?? 0;
              return (
                <div key={`${card.id}-${i}`} className="rise-in" style={{ animationDelay: `${i * 90 * speed}ms` }}>
                  <div className="flip-scene aspect-[63/88]">
                    <button onClick={() => flip(i)} className="w-full h-full block" aria-label={flipped[i] ? card.name : 'Reveal card'}>
                      <div className={`flip-inner ${flipped[i] ? 'flipped' : ''}`}>
                        <div className="flip-face rounded-[6px] overflow-hidden"><CardBack /></div>
                        <div className={`flip-face flip-back rounded-[6px] overflow-hidden ring-1 ${tier >= 3 ? 'ring-gold hit-glow' : 'ring-line'} relative`}>
                          <CardFace card={card} />
                          {tier >= 2 && <span className="absolute inset-0 foil-sheen pointer-events-none" />}
                        </div>
                      </div>
                    </button>
                  </div>
                  <div className="mt-2 text-[13px] leading-tight min-h-8">
                    {flipped[i] ? (
                      <>{card.name}<div className="text-[11px] text-mute">#{card.localId || '—'} · {card.slotRarity}</div></>
                    ) : <span className="text-mute">Tap to reveal</span>}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3 mt-8">
            {phase === 'revealing' && <button className={btnGhost} onClick={revealAll}>Reveal all</button>}
            {phase === 'results' && (
              <>
                <button className={btn} onClick={() => { setPhase('idle'); setCards([]); }}>Open another pack</button>
                <a href="/collection" className={btnGhost}>View collection</a>
              </>
            )}
          </div>
          {phase === 'results' && bestTier >= 3 && (
            <p className="text-gold text-sm mt-4">Hit pulled — {cards.filter((c) => (RARITY_TIER[c.slotRarity] ?? 0) >= 3).map((c) => `${c.name} (${c.slotRarity})`).join(', ')}.</p>
          )}
        </div>
      )}

      {cfg && (
        <details className="mt-16 border border-line rounded-sm p-5">
          <summary className="cursor-pointer text-sm font-medium">Pack odds — measured estimates, not official</summary>
          <p className="text-xs text-mute mt-3 leading-relaxed">{cfg.oddsSource}</p>
          <table className="w-full text-sm mt-4">
            <thead><tr className="text-left text-mute text-xs uppercase tracking-widest">
              <th className="py-2 font-normal">Slot</th><th className="font-normal">Outcomes</th></tr></thead>
            <tbody>
              {cfg.slots.map((s) => (
                <tr key={s.name} className="border-t border-line">
                  <td className="py-2 pr-4 whitespace-nowrap">{s.name}</td>
                  <td className="py-2 text-mute">{s.outcomes.map((o) => `${o.rarity} ${o.weight}%`).join(' · ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}

      {inspect && <InspectModal card={inspect} onClose={() => setInspect(null)} />}
    </div>
  );
}
