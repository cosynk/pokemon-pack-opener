'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import { CardFace, InspectModal, PackArt, btn, btnGhost } from '@/components/ui';
import { playCardSlide, playHit, playTear } from '@/lib/sound';
import { RARITY_TIER, type CardT } from '@/lib/types';
import { MAX_PACKS, PACK_PRESETS, clampPackCount, flattenPacks, packIndexForCard, summarizeRarities } from '@/lib/multi-pack';

type Phase = 'idle' | 'opening' | 'stack' | 'results';
type Step = 'rip' | 'slide' | 'done';

/** Jagged tear edge across the pack body, just below the top seal. */
const TEAR_Y = 11; // % from top of pack artwork
const BODY_CLIP = `polygon(0% ${TEAR_Y + 0.7}%, 8% ${TEAR_Y - 0.4}%, 17% ${TEAR_Y + 0.9}%, 26% ${TEAR_Y - 0.6}%, 35% ${TEAR_Y + 0.5}%, 44% ${TEAR_Y - 0.8}%, 53% ${TEAR_Y + 0.8}%, 62% ${TEAR_Y - 0.5}%, 71% ${TEAR_Y + 0.6}%, 80% ${TEAR_Y - 0.7}%, 89% ${TEAR_Y + 0.4}%, 100% ${TEAR_Y - 0.3}%, 100% 100%, 0% 100%)`;
const STRIP_CLIP = `polygon(0% 0%, 100% 0%, 100% ${TEAR_Y - 0.3}%, 89% ${TEAR_Y + 0.4}%, 80% ${TEAR_Y - 0.7}%, 71% ${TEAR_Y + 0.6}%, 62% ${TEAR_Y - 0.5}%, 53% ${TEAR_Y + 0.8}%, 44% ${TEAR_Y - 0.8}%, 35% ${TEAR_Y + 0.5}%, 26% ${TEAR_Y - 0.6}%, 17% ${TEAR_Y + 0.9}%, 8% ${TEAR_Y - 0.4}%, 0% ${TEAR_Y + 0.7}%)`;

export default function OpenPage() {
  const { sets, openPacks, prefs, setPrefs, configs } = useStore();
  const published = sets.filter((s) => s.published);
  const [setId, setSetId] = useState(published[0]?.id ?? '');
  const set = published.find((s) => s.id === setId) ?? published[0];
  const [phase, setPhase] = useState<Phase>('idle');
  const [step, setStep] = useState<Step>('rip');
  const [cards, setCards] = useState<CardT[]>([]);
  const [packSizes, setPackSizes] = useState<number[]>([]);
  const [godPacks, setGodPacks] = useState<boolean[]>([]);
  const [amount, setAmount] = useState(1);
  const [index, setIndex] = useState(0); // top card of the flat stack
  const [inspect, setInspect] = useState<CardT | null>(null);
  const [error, setError] = useState('');

  // Swipe-to-rip state
  const [tear, setTear] = useState(0);
  const [dragging, setDragging] = useState(false);
  const packRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ x: number; id: number } | null>(null);
  const openedRef = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Card swipe state
  const [dx, setDx] = useState(0);
  const [cardDragging, setCardDragging] = useState(false);
  const [flying, setFlying] = useState(0); // -1 left, 1 right, 0 not flying
  const cardRef = useRef<HTMLDivElement>(null);
  const cardDrag = useRef<{ x: number; t: number; id: number } | null>(null);
  const hitPlayed = useRef<Set<number>>(new Set());

  const reduced = prefs.animationSpeed === 'reduced';
  const speed = prefs.animationSpeed === 'fast' ? 0.55 : reduced ? 0.05 : 1;
  const cfg = set ? configs[set.id] : undefined;
  const bestTier = useMemo(() => Math.max(0, ...cards.map((c) => RARITY_TIER[c.slotRarity] ?? 0)), [cards]);
  const top = cards[index];
  const topTier = top ? RARITY_TIER[top.slotRarity] ?? 0 : 0;

  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  // Hit effect when a rare+ card becomes the top of the stack.
  useEffect(() => {
    if (phase !== 'stack' || !top || hitPlayed.current.has(index)) return;
    hitPlayed.current.add(index);
    if (prefs.sound && topTier >= 2) later(() => playHit(topTier), 90 * speed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index, top?.id]);

  async function commitRip() {
    if (!set || openedRef.current) return;
    openedRef.current = true;
    setError('');
    setPhase('opening');
    setStep('rip');
    setIndex(0); setDx(0); setFlying(0);
    hitPlayed.current = new Set();
    setTear(1);
    if (prefs.sound) playTear(reduced ? 0.3 : 1.0 * speed);
    try {
      const { packs, partialError } = await openPacks(set.id, amount); // recorded once, here
      const flat = flattenPacks(packs);
      // Preload the first two packs; the rest load as the stack thins.
      flat.cards.slice(0, 24).forEach((c) => { const src = c.image ?? c.imageLow; if (src) { const i = new Image(); i.src = src; } });
      setCards(flat.cards);
      setPackSizes(flat.packSizes);
      setGodPacks(flat.godPacks);
      if (partialError) setError(partialError);
      if (reduced) { setStep('done'); setPhase('stack'); return; }
      // Seal tears, pack slides down and away, flat stack is revealed.
      later(() => setStep('slide'), 300 * speed);
      later(() => { setStep('done'); setPhase('stack'); }, 850 * speed);
    } catch (e) {
      openedRef.current = false;
      setPhase('idle'); setStep('rip'); setTear(0); setCards([]); setPackSizes([]); setGodPacks([]); setIndex(0);
      setError(e instanceof Error ? e.message : 'Could not open pack');
    }
  }

  function advance(dir: number) {
    if (phase !== 'stack' || flying !== 0) return;
    if (prefs.sound) playCardSlide();
    const finish = () => {
      setFlying(0); setDx(0);
      if (index >= cards.length - 1) setPhase('results');
      else setIndex(index + 1);
    };
    if (reduced) { finish(); return; }
    setFlying(dir || 1);
    later(finish, 200 * speed);
  }

  function onCardDown(e: React.PointerEvent) {
    if (phase !== 'stack' || flying !== 0) return;
    cardDrag.current = { x: e.clientX, t: performance.now(), id: e.pointerId };
    setCardDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onCardMove(e: React.PointerEvent) {
    if (!cardDrag.current || e.pointerId !== cardDrag.current.id) return;
    setDx(e.clientX - cardDrag.current.x);
  }
  function onCardUp(e: React.PointerEvent) {
    if (!cardDrag.current || e.pointerId !== cardDrag.current.id) return;
    const w = cardRef.current?.getBoundingClientRect().width ?? 300;
    const dt = Math.max(1, performance.now() - cardDrag.current.t);
    const velocity = Math.abs(dx) / dt; // px per ms
    const dir = dx < 0 ? -1 : 1;
    cardDrag.current = null;
    setCardDragging(false);
    if (Math.abs(dx) > w * 0.25 || (velocity > 0.55 && Math.abs(dx) > 42)) advance(dir);
    else setDx(0); // spring back
  }

  function onPackDown(e: React.PointerEvent) {
    if (phase !== 'idle' || !packRef.current) return;
    const r = packRef.current.getBoundingClientRect();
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
    else setTear(0);
  }

  function reset() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    openedRef.current = false;
    hitPlayed.current = new Set();
    setCards([]); setPackSizes([]); setGodPacks([]); setIndex(0); setDx(0); setFlying(0); setTear(0); setStep('rip'); setPhase('idle');
  }

  if (!set) return <p className="py-16 text-mute">No published sets yet. Publish one in Admin.</p>;

  const sealTransition = dragging ? 'none' : `transform ${0.3 * speed}s cubic-bezier(.2,.7,.25,1), opacity ${0.3 * speed}s ease`;
  const bodyTransition = `transform ${0.62 * speed}s cubic-bezier(.45,.02,.65,.4), opacity ${0.55 * speed}s ease ${0.12 * speed}s`;
  const stackShown = phase === 'stack' || phase === 'results' || step === 'slide';
  const packCount = packSizes.length;
  const currentPack = packCount > 0 ? packIndexForCard(packSizes, Math.min(index, cards.length - 1)) : 0;
  const currentGod = godPacks[currentPack] ?? false;
  const anyGod = godPacks.some(Boolean);
  const expectedCards = cfg ? cfg.cardsPerPack * Math.max(1, packCount) : cards.length;

  return (
    <div className="py-10 overflow-x-clip">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Open a pack</h1>
          <p className="text-mute text-sm mt-1">{set.name}{cfg ? ` · ${cfg.cardsPerPack} cards per pack` : ''}{amount > 1 ? ` · opening ${amount} packs` : ''}</p>
        </div>
        <div className="flex items-center gap-3">
          {published.length > 1 && (
            <select value={set.id} disabled={phase === 'opening' || phase === 'stack'}
              onChange={(e) => { setSetId(e.target.value); reset(); }}
              className="bg-panel border border-line rounded-sm px-3 py-2 text-sm disabled:opacity-40">
              {published.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
          <div className="flex items-center gap-1.5" role="group" aria-label="Packs to open">
            {PACK_PRESETS.map((n) => (
              <button key={n} disabled={phase === 'opening' || phase === 'stack'}
                onClick={() => setAmount(n)}
                className={`px-3 py-2 text-sm border rounded-sm disabled:opacity-40 ${amount === n ? 'bg-white text-black border-white' : 'border-line hover:bg-panel'}`}>
                {n}
              </button>
            ))}
            <input type="number" min={1} max={MAX_PACKS} value={amount} aria-label="Custom pack amount"
              disabled={phase === 'opening' || phase === 'stack'}
              onChange={(e) => setAmount(clampPackCount(e.target.value))}
              className="w-16 bg-panel border border-line rounded-sm px-2 py-2 text-sm disabled:opacity-40" />
            <span className="text-mute text-xs">packs</span>
          </div>
          <button className={btnGhost} onClick={() => setPrefs({ ...prefs, sound: !prefs.sound })}>
            Sound {prefs.sound ? 'on' : 'off'}
          </button>
        </div>
      </div>

      {error && <p className="text-red-400 text-sm mt-4">{error}</p>}

      {(phase === 'stack' || phase === 'results') && cfg && cards.length < expectedCards && (
        <div className="mt-6 border border-gold/50 rounded-sm px-5 py-4 text-center" role="alert">
          <p className="text-sm">
            {cards.length === 0
              ? 'No cards were dealt.'
              : `Dealt only ${cards.length} of ${expectedCards} cards.`}
          </p>
          <p className="text-mute text-xs mt-1">
            Some rarity pools for {set.name} are empty — check the set&rsquo;s cards and pack configuration in Admin.
          </p>
          {cards.length === 0 && (
            <button className={`${btn} mt-4`} onClick={reset}>Open another pack</button>
          )}
        </div>
      )}

      {((phase === 'stack' && currentGod) || (phase === 'results' && anyGod)) && (
        <div className="mt-8 flex justify-center" role="status">
          <p className="border border-gold/60 text-gold text-xs font-semibold uppercase tracking-[0.35em] px-5 py-2 rounded-sm">
            God Pack{packCount > 1 && phase === 'stack' ? ` — pack ${currentPack + 1} of ${packCount}` : ''}
            {phase === 'results' && godPacks.filter(Boolean).length > 1 ? ` ×${godPacks.filter(Boolean).length}` : ''}
          </p>
        </div>
      )}

      {/* Stage */}
      <div className="relative mt-10 flex justify-center" style={{ minHeight: phase === 'results' ? undefined : 'min(112vw, 560px)' }}>
        {/* Flat stack, face forward */}
        {phase !== 'results' && cards.length > 0 && (
          <div
            className="relative w-[min(78vw,320px)] sm:w-[340px]"
            style={{
              aspectRatio: '63 / 88',
              opacity: stackShown ? 1 : 0,
              transform: stackShown ? 'translateY(0)' : 'translateY(70px)',
              transition: reduced ? 'none' : `transform ${0.45 * speed}s cubic-bezier(.18,.82,.26,1), opacity ${0.3 * speed}s ease`,
            }}
            tabIndex={phase === 'stack' ? 0 : -1}
            role={phase === 'stack' ? 'button' : undefined}
            aria-label={phase === 'stack' && top ? `Card ${index + 1} of ${cards.length}: ${top.name}, ${top.slotRarity}. Swipe left or right, or press arrow keys, for the next card.` : undefined}
            onKeyDown={(e) => {
              if (phase !== 'stack') return;
              if (e.key === 'ArrowLeft') advance(-1);
              if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); advance(1); }
            }}
          >
            {cards.map((card, i) => {
              if (i < index || i > index + 4) return null; // fat stacks: render top 5 only
              const depth = i - index;
              const isTop = depth === 0;
              const tier = RARITY_TIER[card.slotRarity] ?? 0;
              const flyX = isTop && flying !== 0 ? flying * (typeof window !== 'undefined' ? window.innerWidth : 600) : 0;
              return (
                <div
                  key={`${card.id}-${i}`}
                  ref={isTop ? cardRef : undefined}
                  className="absolute inset-0 select-none"
                  style={{
                    zIndex: cards.length - depth,
                    touchAction: isTop && phase === 'stack' ? 'none' : undefined,
                    cursor: isTop && phase === 'stack' ? 'grab' : undefined,
                    transform: isTop
                      ? `translateX(${flying !== 0 ? flyX : dx}px) rotate(${(flying !== 0 ? flying * 14 : dx * 0.045)}deg)`
                      : `translateY(${depth * 4}px) rotate(${depth % 2 ? 0.7 : -0.7}deg) scale(${1 - depth * 0.012})`,
                    transition: isTop && cardDragging
                      ? 'none'
                      : reduced ? 'none'
                      : `transform ${(flying !== 0 && isTop ? 0.2 : 0.22) * speed}s cubic-bezier(.2,.75,.3,1)`,
                  }}
                  onPointerDown={isTop ? onCardDown : undefined}
                  onPointerMove={isTop ? onCardMove : undefined}
                  onPointerUp={isTop ? onCardUp : undefined}
                  onPointerCancel={isTop ? onCardUp : undefined}
                >
                  <div className={`relative w-full h-full rounded-[10px] overflow-hidden ring-1 bg-panel shadow-[0_24px_50px_rgba(0,0,0,.7)] ${isTop && tier >= 3 ? 'ring-gold hit-glow' : 'ring-line'}`}>
                    <CardFace card={card} eager />
                    {isTop && tier >= 2 && phase === 'stack' && <span className="absolute inset-0 foil-sheen pointer-events-none" />}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Results grid — grouped by pack for multi-pack openings */}
        {phase === 'results' && (
          <div className="w-full">
            {packCount > 1 && (
              <p className="text-sm text-mute mb-5">
                {packCount} packs · {cards.length} cards ·{' '}
                {summarizeRarities(cards, (r) => RARITY_TIER[r] ?? 0)
                  .filter(({ rarity }) => (RARITY_TIER[rarity] ?? 0) >= 2)
                  .map(({ rarity, count }) => `${count}× ${rarity}`).join(' · ') || 'no hits'}
              </p>
            )}
            {(packCount > 1 ? packSizes : [cards.length]).map((size, pi) => {
              const start = packSizes.slice(0, pi).reduce((a, b) => a + b, 0);
              const packCards = cards.slice(start, start + size);
              return (
                <div key={pi} className={pi > 0 ? 'mt-10' : ''}>
                  {packCount > 1 && (
                    <h2 className="text-xs uppercase tracking-[0.25em] text-mute mb-3">
                      Pack {pi + 1} of {packCount}{godPacks[pi] ? ' — God Pack' : ''}
                    </h2>
                  )}
                  <div className="grid grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 w-full max-w-3xl lg:max-w-none">
                    {packCards.map((card, i) => {
                      const tier = RARITY_TIER[card.slotRarity] ?? 0;
                      return (
                        <div key={`${card.id}-${start + i}`}>
                          <button onClick={() => setInspect(card)} aria-label={`Inspect ${card.name}`}
                            className={`relative block w-full aspect-[63/88] rounded-[6px] overflow-hidden ring-1 bg-panel shadow-[0_20px_40px_rgba(0,0,0,.65)] ${tier >= 3 ? 'ring-gold hit-glow' : 'ring-line'}`}>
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
                </div>
              );
            })}
          </div>
        )}

        {/* The pack itself */}
        {phase !== 'results' && phase !== 'stack' && (
          <div className="absolute inset-x-0 top-0 flex justify-center pointer-events-none" style={{ zIndex: 20 }}>
            <div
              ref={packRef}
              role="img"
              aria-label={`${set.name} booster pack. Swipe across the top to rip it open.`}
              className="relative w-60 sm:w-72 select-none pointer-events-auto"
              style={{ touchAction: 'none', aspectRatio: '638 / 1279' }}
              onPointerDown={onPackDown}
              onPointerMove={onPackMove}
              onPointerUp={onPackUp}
              onPointerCancel={onPackUp}
            >
              <div className="absolute left-0 right-0 top-0 rounded-t-[3px]"
                style={{
                  height: `${TEAR_Y + 1}%`,
                  background: 'linear-gradient(180deg,#d7d9de,#9aa0a8 55%,#c9ccd2)',
                  opacity: tear > 0 && step === 'rip' ? 1 : 0,
                  transition: bodyTransition,
                  transform: step === 'slide' ? 'translateY(112%) rotate(3deg)' : 'none',
                }} />
              <div className="absolute inset-0"
                style={{
                  clipPath: BODY_CLIP, transition: bodyTransition,
                  transform: step === 'slide'
                    ? 'translateY(112%) rotate(3.5deg) scale(.97)'
                    : phase === 'opening' ? 'translateY(4px) rotate(.6deg)' : 'none',
                  opacity: step === 'slide' ? 0 : 1,
                }}>
                <PackArt art={set.packArt} className="w-full h-full object-cover rounded-[3px] shadow-[0_36px_70px_rgba(0,0,0,.7)] ring-1 ring-neutral-800" />
              </div>
              <div className="absolute inset-0 pointer-events-none"
                style={{
                  clipPath: STRIP_CLIP, transition: sealTransition,
                  transformOrigin: '15% 8%',
                  transform: step === 'slide'
                    ? 'translate(120px, -150px) rotate(-34deg)'
                    : `translate(${tear * 46}px, ${-tear * 64}px) rotate(${-tear * 16}deg)`,
                  opacity: step === 'slide' ? 0 : 1,
                  filter: tear > 0 ? 'drop-shadow(0 10px 14px rgba(0,0,0,.55))' : 'none',
                }}>
                <PackArt art={set.packArt} className="w-full h-full object-cover rounded-[3px]" />
              </div>
              {phase === 'idle' && (
                <div className="absolute left-0 pointer-events-none" style={{ top: `${TEAR_Y}%`, width: `${tear * 100}%`, height: 2, background: 'rgba(255,255,255,.85)', boxShadow: '0 0 8px rgba(255,255,255,.6)' }} />
              )}
            </div>
          </div>
        )}
      </div>

      {phase === 'idle' && (
        <div className="flex flex-col items-center mt-6">
          <p className="text-mute text-sm" aria-live="polite">
            {tear > 0.05 ? 'Keep swiping…' : 'Swipe across the top to rip'}
          </p>
          <button className={`${btnGhost} mt-4`} onClick={() => void commitRip()}>{amount > 1 ? `Tear open ${amount} packs` : 'Tear open pack'}</button>
        </div>
      )}
      {phase === 'opening' && (
        <p className="text-center text-mute text-sm mt-6" aria-live="polite">Opening…</p>
      )}

      {phase === 'stack' && top && (
        <div className="flex flex-col items-center mt-6">
          <p className="text-sm" aria-live="polite">
            {top.name} <span className="text-mute">· #{top.localId || '—'} · {top.slotRarity}</span>
          </p>
          <p className="text-mute text-xs mt-1">
            Card {index + 1} of {cards.length}
            {packCount > 1 ? ` · Pack ${currentPack + 1} of ${packCount}` : ''}
          </p>
          {cards.length <= 12 ? (
            <div className="flex gap-1.5 mt-3" aria-hidden="true">
              {cards.map((_, i) => (
                <span key={i} className="w-1.5 h-1.5 rounded-full" style={{ background: i <= index ? '#e8c766' : '#333' }} />
              ))}
            </div>
          ) : (
            <div className="w-56 h-1 rounded-full bg-neutral-800 mt-3" aria-hidden="true">
              <div className="h-full rounded-full" style={{ width: `${((index + 1) / cards.length) * 100}%`, background: '#e8c766', transition: 'width .2s ease' }} />
            </div>
          )}
          <p className="text-mute text-sm mt-4">
            {index === 0 ? 'Swipe left or right for the next card' : index === cards.length - 1 ? 'Swipe to finish' : 'Swipe for the next card'}
          </p>
          <div className="flex gap-3 mt-4">
            <button className={btnGhost} onClick={() => advance(1)}>
              {index === cards.length - 1 ? 'Finish' : 'Next card'}
            </button>
            <button className={btnGhost} onClick={() => setInspect(top)}>Inspect</button>
            {cards.length > 12 && (
              <button className={btnGhost} onClick={() => setPhase('results')}>Skip to results</button>
            )}
          </div>
        </div>
      )}

      {phase === 'results' && (
        <div className="mt-4">
          <div className="flex flex-wrap gap-3">
            <button className={btn} onClick={reset}>{packCount > 1 ? 'Open more packs' : 'Open another pack'}</button>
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
          {cfg.godPack && cfg.godPack.chancePercent > 0 && (
            <p className="text-xs text-mute mt-3">
              God pack: {cfg.godPack.chancePercent}% of packs (about 1 in {Math.round(100 / cfg.godPack.chancePercent).toLocaleString()})
              {' '}— {cfg.godPack.composition.map((p) => `${p.count}× ${p.rarity}`).join(' + ')} instead of the normal slots.
            </p>
          )}
        </details>
      )}

      {inspect && <InspectModal card={inspect} onClose={() => setInspect(null)} />}
    </div>
  );
}
