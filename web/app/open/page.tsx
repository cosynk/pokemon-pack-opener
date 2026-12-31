'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import { CardBack, CardFace, InspectModal, PackArt, btn, btnGhost } from '@/components/ui';
import { playFlip, playHit, playRip } from '@/lib/sound';
import { RARITY_TIER, type CardT } from '@/lib/types';

type Phase = 'idle' | 'ripping' | 'stack' | 'results';
type TopState = 'back' | 'revealed' | 'leaving';

/** Jagged tear edge across the pack body, just below the top seal. */
const TEAR_Y = 11; // % from top of pack artwork
const BODY_CLIP = `polygon(0% ${TEAR_Y + 0.7}%, 8% ${TEAR_Y - 0.4}%, 17% ${TEAR_Y + 0.9}%, 26% ${TEAR_Y - 0.6}%, 35% ${TEAR_Y + 0.5}%, 44% ${TEAR_Y - 0.8}%, 53% ${TEAR_Y + 0.8}%, 62% ${TEAR_Y - 0.5}%, 71% ${TEAR_Y + 0.6}%, 80% ${TEAR_Y - 0.7}%, 89% ${TEAR_Y + 0.4}%, 100% ${TEAR_Y - 0.3}%, 100% 100%, 0% 100%)`;
const STRIP_CLIP = `polygon(0% 0%, 100% 0%, 100% ${TEAR_Y - 0.3}%, 89% ${TEAR_Y + 0.4}%, 80% ${TEAR_Y - 0.7}%, 71% ${TEAR_Y + 0.6}%, 62% ${TEAR_Y - 0.5}%, 53% ${TEAR_Y + 0.8}%, 44% ${TEAR_Y - 0.8}%, 35% ${TEAR_Y + 0.5}%, 26% ${TEAR_Y - 0.6}%, 17% ${TEAR_Y + 0.9}%, 8% ${TEAR_Y - 0.4}%, 0% ${TEAR_Y + 0.7}%)`;

export default function OpenPage() {
  const { sets, openPack, prefs, setPrefs, configs } = useStore();
  const published = sets.filter((s) => s.published);
  const [setId, setSetId] = useState(published[0]?.id ?? '');
  const set = published.find((s) => s.id === setId) ?? published[0];
  const [phase, setPhase] = useState<Phase>('idle');
  const [cards, setCards] = useState<CardT[]>([]);
  const [index, setIndex] = useState(0); // top card of the stack
  const [topState, setTopState] = useState<TopState>('back');
  const [inspect, setInspect] = useState<CardT | null>(null);
  const [error, setError] = useState('');

  // Swipe-to-rip state
  const [tear, setTear] = useState(0); // 0..1
  const [dragging, setDragging] = useState(false);
  const packRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ x: number; id: number } | null>(null);
  const openedRef = useRef(false); // a pack is rolled/recorded exactly once

  // Drag on the top card of the stack
  const [cardDx, setCardDx] = useState(0);
  const cardDrag = useRef<{ x: number; id: number; moved: boolean } | null>(null);

  const speed = prefs.animationSpeed === 'fast' ? 0.45 : prefs.animationSpeed === 'reduced' ? 0.05 : 1;
  const cfg = set ? configs[set.id] : undefined;
  const bestTier = useMemo(() => Math.max(0, ...cards.map((c) => RARITY_TIER[c.slotRarity] ?? 0)), [cards]);

  useEffect(() => { const i = new Image(); i.src = '/card-back.jpg'; }, []);

  async function commitRip() {
    if (!set || openedRef.current) return;
    openedRef.current = true;
    setError('');
    setPhase('ripping');
    setTear(1);
    if (prefs.sound) playRip();
    try {
      const rolled = await openPack(set.id); // recorded once, here
      setCards(rolled);
      setIndex(0);
      setTopState('back');
      setTimeout(() => setPhase('stack'), 780 * speed);
    } catch (e) {
      openedRef.current = false;
      setPhase('idle');
      setTear(0);
      setError(e instanceof Error ? e.message : 'Could not open pack');
    }
  }

  function onPackDown(e: React.PointerEvent) {
    if (phase !== 'idle' || !packRef.current) return;
    const r = packRef.current.getBoundingClientRect();
    // The rip starts on the top seal — top ~18% of the pack.
    if (e.clientY - r.top > r.height * 0.18) return;
    dragStart.current = { x: e.clientX, id: e.pointerId };
    setDragging(true);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onPackMove(e: React.PointerEvent) {
    if (!dragStart.current || e.pointerId !== dragStart.current.id || !packRef.current) return;
    const w = packRef.current.getBoundingClientRect().width;
    const p = Math.min(1, Math.abs(e.clientX - dragStart.current.x) / (w * 0.8));
    setTear(p);
    if (p >= 0.95) { dragStart.current = null; setDragging(false); void commitRip(); }
  }
  function onPackUp(e: React.PointerEvent) {
    if (!dragStart.current || e.pointerId !== dragStart.current.id) return;
    dragStart.current = null;
    setDragging(false);
    if (tear >= 0.7) void commitRip();
    else setTear(0); // spring back
  }

  const top = cards[index];
  const revealed = cards.slice(0, index);

  function flipTop() {
    if (!top || topState !== 'back') return;
    setTopState('revealed');
    if (prefs.sound) { playFlip(); playHit(RARITY_TIER[top.slotRarity] ?? 0); }
  }
  function asideTop() {
    if (!top || topState !== 'revealed') return;
    setTopState('leaving');
    if (prefs.sound) playFlip();
    setTimeout(() => {
      setCardDx(0);
      if (index + 1 >= cards.length) setPhase('results');
      else { setIndex(index + 1); setTopState('back'); }
    }, 420 * speed);
  }
  function tapTop() { if (topState === 'back') flipTop(); else if (topState === 'revealed') asideTop(); }

  function onCardDown(e: React.PointerEvent) {
    if (phase !== 'stack' || topState === 'leaving') return;
    cardDrag.current = { x: e.clientX, id: e.pointerId, moved: false };
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onCardMove(e: React.PointerEvent) {
    if (!cardDrag.current || e.pointerId !== cardDrag.current.id) return;
    const dx = e.clientX - cardDrag.current.x;
    if (Math.abs(dx) > 8) cardDrag.current.moved = true;
    if (topState === 'revealed') setCardDx(dx);
  }
  function onCardUp(e: React.PointerEvent) {
    if (!cardDrag.current || e.pointerId !== cardDrag.current.id) return;
    const dx = e.clientX - cardDrag.current.x;
    const wasDrag = cardDrag.current.moved;
    cardDrag.current = null;
    if (!wasDrag) { tapTop(); return; }
    if (Math.abs(dx) > 56) tapTop();
    else setCardDx(0);
  }

  function revealAll() {
    if (prefs.sound) playHit(bestTier);
    setPhase('results');
  }

  function reset() {
    openedRef.current = false;
    setCards([]); setIndex(0); setTopState('back'); setTear(0); setCardDx(0); setPhase('idle');
  }

  if (!set) return <p className="py-16 text-mute">No published sets yet. Publish one in Admin.</p>;

  const tearTransition = dragging ? 'none' : `transform ${0.45 * speed}s cubic-bezier(.2,.7,.25,1), opacity ${0.45 * speed}s ease`;

  return (
    <div className="py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Open a pack</h1>
          <p className="text-mute text-sm mt-1">{set.name} · 5 foil cards + 1 foil Basic Energy · guaranteed Pikachu</p>
        </div>
        <div className="flex items-center gap-3">
          {published.length > 1 && (
            <select value={set.id} onChange={(e) => { setSetId(e.target.value); reset(); }}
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

      {(phase === 'idle' || phase === 'ripping') && (
        <div className="flex flex-col items-center mt-10">
          <div
            ref={packRef}
            role="img"
            aria-label={`${set.name} booster pack. Swipe across the top to rip it open.`}
            className="relative w-60 sm:w-72 select-none"
            style={{ touchAction: 'none', aspectRatio: '638 / 1279' }}
            onPointerDown={onPackDown}
            onPointerMove={onPackMove}
            onPointerUp={onPackUp}
            onPointerCancel={onPackUp}
          >
            {/* silver inner foil, exposed as the seal tears */}
            <div className="absolute left-0 right-0 top-0 rounded-t-[3px]"
              style={{ height: `${TEAR_Y + 1}%`, background: 'linear-gradient(180deg,#d7d9de,#9aa0a8 55%,#c9ccd2)', opacity: tear > 0 ? 1 : 0 }} />
            {/* pack body below the tear */}
            <div className="absolute inset-0"
              style={{
                clipPath: BODY_CLIP, transition: tearTransition,
                transform: phase === 'ripping' ? 'translateY(56px) rotate(2deg) scale(.96)' : 'none',
                opacity: phase === 'ripping' ? 0 : 1,
              }}>
              <PackArt art={set.packArt} className="w-full h-full object-cover rounded-[3px] shadow-[0_36px_70px_rgba(0,0,0,.7)] ring-1 ring-neutral-800" />
            </div>
            {/* top seal strip — peels with the swipe */}
            <div className="absolute inset-0 pointer-events-none"
              style={{
                clipPath: STRIP_CLIP, transition: tearTransition,
                transformOrigin: '15% 8%',
                transform: `translate(${tear * 46}px, ${-tear * 64}px) rotate(${-tear * 16}deg)`,
                opacity: phase === 'ripping' ? 0 : 1,
                filter: tear > 0 ? 'drop-shadow(0 10px 14px rgba(0,0,0,.55))' : 'none',
              }}>
              <PackArt art={set.packArt} className="w-full h-full object-cover rounded-[3px]" />
            </div>
            {/* tear progress line along the seal */}
            {phase === 'idle' && (
              <div className="absolute left-0 pointer-events-none" style={{ top: `${TEAR_Y}%`, width: `${tear * 100}%`, height: 2, background: 'rgba(255,255,255,.85)', boxShadow: '0 0 8px rgba(255,255,255,.6)' }} />
            )}
          </div>

          <p className="text-mute text-sm mt-6" aria-live="polite">
            {phase === 'ripping' ? 'Opening…' : tear > 0.05 ? 'Keep swiping…' : 'Swipe across the top to rip'}
          </p>
          {phase === 'idle' && (
            <button className={`${btnGhost} mt-4`} onClick={() => void commitRip()}>Tear open pack</button>
          )}
        </div>
      )}

      {phase === 'stack' && top && (
        <div className="mt-10 flex flex-col items-center">
          <p className="text-sm text-mute" aria-live="polite">Card {index + 1} of {cards.length}</p>

          <div className="relative w-56 sm:w-64 mt-5 rise-in" style={{ aspectRatio: '63 / 88' }}>
            {/* cards still underneath, face down */}
            {cards.slice(index + 1, index + 6).map((c, k) => (
              <div key={`${c.id}-under-${k}`} className="absolute inset-0 rounded-[10px] overflow-hidden ring-1 ring-neutral-800"
                style={{
                  transform: `translate(${(k + 1) * 3}px, ${(k + 1) * 4}px) rotate(${(k % 2 ? -1 : 1) * (k + 1) * 0.7}deg)`,
                  boxShadow: '0 18px 36px rgba(0,0,0,.65)',
                }}>
                <CardBack />
              </div>
            ))}

            {/* top card */}
            <div
              role="button" tabIndex={0}
              aria-label={topState === 'back' ? `Reveal card ${index + 1} of ${cards.length}` : `${top.name}. Tap to set it aside.`}
              className="absolute inset-0 flip-scene cursor-pointer select-none"
              style={{ touchAction: 'none' }}
              onPointerDown={onCardDown}
              onPointerMove={onCardMove}
              onPointerUp={onCardUp}
              onPointerCancel={() => { cardDrag.current = null; setCardDx(0); }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapTop(); } }}
            >
              <div
                className="w-full h-full"
                style={{
                  transform: topState === 'leaving'
                    ? 'translate(-130%, 12%) rotate(-9deg) scale(.82)'
                    : `translateX(${cardDx}px) rotate(${cardDx / 28}deg)`,
                  opacity: topState === 'leaving' ? 0 : 1,
                  transition: cardDrag.current ? 'none' : `transform ${0.42 * speed}s cubic-bezier(.2,.7,.25,1), opacity ${0.42 * speed}s ease`,
                }}
              >
                <div className={`flip-inner ${topState !== 'back' ? 'flipped' : ''}`}
                  style={{ transitionDuration: `${0.65 * speed}s` }}>
                  <div className="flip-face rounded-[10px] overflow-hidden ring-1 ring-neutral-800 shadow-[0_24px_48px_rgba(0,0,0,.7)]">
                    <CardBack />
                  </div>
                  <div className={`flip-face flip-back rounded-[10px] overflow-hidden ring-1 relative ${(RARITY_TIER[top.slotRarity] ?? 0) >= 3 ? 'ring-gold hit-glow' : 'ring-line'}`}>
                    <CardFace card={top} />
                    {(RARITY_TIER[top.slotRarity] ?? 0) >= 2 && <span className="absolute inset-0 foil-sheen pointer-events-none" />}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 text-center min-h-12" aria-live="polite">
            {topState === 'back' ? (
              <p className="text-mute text-sm">Tap the top card to reveal it</p>
            ) : (
              <>
                <p className="font-medium">{top.name} <span className="text-mute text-sm">#{top.localId || '—'} · {top.slotRarity}</span></p>
                <p className="text-mute text-sm mt-0.5">{index + 1 >= cards.length ? 'Tap to finish' : 'Tap or swipe it aside for the next card'}</p>
              </>
            )}
          </div>

          {/* revealed row */}
          {revealed.length > 0 && (
            <div className="flex gap-2.5 mt-4 flex-wrap justify-center">
              {revealed.map((card, i) => (
                <button key={`${card.id}-rev-${i}`} onClick={() => setInspect(card)} aria-label={`Inspect ${card.name}`}
                  className={`relative w-14 sm:w-16 aspect-[63/88] rounded-[5px] overflow-hidden ring-1 rise-in ${(RARITY_TIER[card.slotRarity] ?? 0) >= 3 ? 'ring-gold' : 'ring-line'}`}>
                  <CardFace card={card} />
                </button>
              ))}
            </div>
          )}

          <button className={`${btnGhost} mt-7`} onClick={revealAll}>Reveal all</button>
        </div>
      )}

      {phase === 'results' && (
        <div className="mt-10">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {cards.map((card, i) => {
              const tier = RARITY_TIER[card.slotRarity] ?? 0;
              return (
                <div key={`${card.id}-${i}`} className="rise-in" style={{ animationDelay: `${i * 90 * speed}ms` }}>
                  <button onClick={() => setInspect(card)} aria-label={`Inspect ${card.name}`}
                    className={`relative block w-full aspect-[63/88] rounded-[6px] overflow-hidden ring-1 ${tier >= 3 ? 'ring-gold hit-glow' : 'ring-line'}`}>
                    <CardFace card={card} />
                    {tier >= 2 && <span className="absolute inset-0 foil-sheen pointer-events-none" />}
                  </button>
                  <div className="mt-2 text-[13px] leading-tight min-h-8">
                    {card.name}
                    <div className="text-[11px] text-mute">#{card.localId || '—'} · {card.slotRarity}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3 mt-8">
            <button className={btn} onClick={reset}>Open another pack</button>
            <a href="/collection" className={btnGhost}>View collection</a>
          </div>
          {bestTier >= 3 && (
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
