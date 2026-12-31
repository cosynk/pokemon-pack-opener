'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import { CardFace, InspectModal, PackArt, btn, btnGhost } from '@/components/ui';
import { playCardSlide, playHit, playTear } from '@/lib/sound';
import { RARITY_TIER, type CardT } from '@/lib/types';

type Phase = 'idle' | 'opening' | 'results';
type Step = 'rip' | 'slide' | 'done';

/** Jagged tear edge across the pack body, just below the top seal. */
const TEAR_Y = 11; // % from top of pack artwork
const BODY_CLIP = `polygon(0% ${TEAR_Y + 0.7}%, 8% ${TEAR_Y - 0.4}%, 17% ${TEAR_Y + 0.9}%, 26% ${TEAR_Y - 0.6}%, 35% ${TEAR_Y + 0.5}%, 44% ${TEAR_Y - 0.8}%, 53% ${TEAR_Y + 0.8}%, 62% ${TEAR_Y - 0.5}%, 71% ${TEAR_Y + 0.6}%, 80% ${TEAR_Y - 0.7}%, 89% ${TEAR_Y + 0.4}%, 100% ${TEAR_Y - 0.3}%, 100% 100%, 0% 100%)`;
const STRIP_CLIP = `polygon(0% 0%, 100% 0%, 100% ${TEAR_Y - 0.3}%, 89% ${TEAR_Y + 0.4}%, 80% ${TEAR_Y - 0.7}%, 71% ${TEAR_Y + 0.6}%, 62% ${TEAR_Y - 0.5}%, 53% ${TEAR_Y + 0.8}%, 44% ${TEAR_Y - 0.8}%, 35% ${TEAR_Y + 0.5}%, 26% ${TEAR_Y - 0.6}%, 17% ${TEAR_Y + 0.9}%, 8% ${TEAR_Y - 0.4}%, 0% ${TEAR_Y + 0.7}%)`;

/** Settled fan pose per card — slight arc, all fronts readable. */
const FAN = [
  { r: -3.2, y: 7 }, { r: -1.9, y: 2 }, { r: -0.6, y: 0 },
  { r: 0.6, y: 0 }, { r: 1.9, y: 2 }, { r: 3.2, y: 7 },
];

export default function OpenPage() {
  const { sets, openPack, prefs, setPrefs, configs } = useStore();
  const published = sets.filter((s) => s.published);
  const [setId, setSetId] = useState(published[0]?.id ?? '');
  const set = published.find((s) => s.id === setId) ?? published[0];
  const [phase, setPhase] = useState<Phase>('idle');
  const [step, setStep] = useState<Step>('rip');
  const [cards, setCards] = useState<CardT[]>([]);
  const [emerged, setEmerged] = useState(0); // how many cards have shown, face forward
  const [inspect, setInspect] = useState<CardT | null>(null);
  const [error, setError] = useState('');

  // Swipe-to-rip state
  const [tear, setTear] = useState(0); // 0..1
  const [dragging, setDragging] = useState(false);
  const packRef = useRef<HTMLDivElement>(null);
  const dragStart = useRef<{ x: number; id: number } | null>(null);
  const openedRef = useRef(false); // a pack is rolled/recorded exactly once
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const reduced = prefs.animationSpeed === 'reduced';
  const speed = prefs.animationSpeed === 'fast' ? 0.45 : reduced ? 0.05 : 1;
  const cfg = set ? configs[set.id] : undefined;
  const bestTier = useMemo(() => Math.max(0, ...cards.map((c) => RARITY_TIER[c.slotRarity] ?? 0)), [cards]);

  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  async function commitRip() {
    if (!set || openedRef.current) return;
    openedRef.current = true;
    setError('');
    setPhase('opening');
    setStep('rip');
    setEmerged(0);
    setTear(1);
    // Tearing sound spans the rip and the pack sliding down.
    if (prefs.sound) playTear(reduced ? 0.45 : 1.9 * speed);
    try {
      const rolled = await openPack(set.id); // recorded once, here
      rolled.forEach((c) => { if (c.image) { const i = new Image(); i.src = c.imageLow ?? c.image; } });
      setCards(rolled);
      if (reduced) {
        setEmerged(rolled.length);
        setStep('done');
        setPhase('results');
        if (prefs.sound) playHit(Math.max(0, ...rolled.map((c) => RARITY_TIER[c.slotRarity] ?? 0)));
        return;
      }
      // Seal tears, then the pack body slides down and away while the
      // cards emerge face-forward, one by one, in pack order.
      later(() => {
        setStep('slide');
        rolled.forEach((card, i) => {
          later(() => {
            setEmerged(i + 1);
            if (prefs.sound) {
              playCardSlide();
              const tier = RARITY_TIER[card.slotRarity] ?? 0;
              if (tier >= 2) later(() => playHit(tier), 140 * speed);
            }
          }, (180 + i * 230) * speed);
        });
        later(() => { setStep('done'); setPhase('results'); }, (180 + rolled.length * 230 + 650) * speed);
      }, 520 * speed);
    } catch (e) {
      openedRef.current = false;
      setPhase('idle');
      setStep('rip');
      setTear(0);
      setCards([]);
      setEmerged(0);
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

  function reset() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    openedRef.current = false;
    setCards([]); setEmerged(0); setTear(0); setStep('rip'); setPhase('idle');
  }

  if (!set) return <p className="py-16 text-mute">No published sets yet. Publish one in Admin.</p>;

  const sealTransition = dragging ? 'none' : `transform ${0.5 * speed}s cubic-bezier(.2,.7,.25,1), opacity ${0.5 * speed}s ease`;
  const bodyTransition = `transform ${1.05 * speed}s cubic-bezier(.45,.02,.65,.4), opacity ${0.9 * speed}s ease ${0.25 * speed}s`;

  return (
    <div className="py-10 overflow-x-clip">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Open a pack</h1>
          <p className="text-mute text-sm mt-1">{set.name} · 5 foil cards + 1 foil Basic Energy · guaranteed Pikachu</p>
        </div>
        <div className="flex items-center gap-3">
          {published.length > 1 && (
            <select value={set.id} disabled={phase === 'opening'}
              onChange={(e) => { setSetId(e.target.value); reset(); }}
              className="bg-panel border border-line rounded-sm px-3 py-2 text-sm disabled:opacity-40">
              {published.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          )}
          <button className={btnGhost} onClick={() => setPrefs({ ...prefs, sound: !prefs.sound })}>
            Sound {prefs.sound ? 'on' : 'off'}
          </button>
        </div>
      </div>

      {error && <p className="text-red-400 text-sm mt-4">{error}</p>}

      {/* Stage: the pack sits over the card fan, then slides down off it. */}
      <div className="relative mt-10">
        {/* Cards, face forward, emerging in pack order */}
        <div
          className="grid grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4 max-w-3xl lg:max-w-none mx-auto"
          style={{ minHeight: phase === 'idle' ? undefined : 'min(58vw, 340px)' }}
          aria-live="polite"
        >
          {(phase === 'idle' ? [] : cards).map((card, i) => {
            const tier = RARITY_TIER[card.slotRarity] ?? 0;
            const shown = i < emerged;
            const fan = FAN[i % FAN.length];
            return (
              <div key={`${card.id}-${i}`}
                style={{
                  transform: shown
                    ? `translateY(${fan.y}px) rotate(${fan.r}deg)`
                    : 'translateY(150px) rotate(0deg) scale(.86)',
                  opacity: shown ? 1 : 0,
                  transition: reduced ? 'none'
                    : `transform ${0.72 * speed}s cubic-bezier(.18,.82,.26,1), opacity ${0.45 * speed}s ease`,
                  zIndex: shown ? i + 1 : 0,
                }}>
                <button
                  onClick={() => shown && setInspect(card)}
                  disabled={!shown}
                  aria-label={shown ? `Inspect ${card.name}` : undefined}
                  className={`relative block w-full aspect-[63/88] rounded-[6px] overflow-hidden ring-1 bg-panel shadow-[0_20px_40px_rgba(0,0,0,.65)] ${tier >= 3 ? 'ring-gold hit-glow' : 'ring-line'}`}>
                  <CardFace card={card} />
                  {tier >= 2 && shown && <span className="absolute inset-0 foil-sheen pointer-events-none" />}
                </button>
                <div className="mt-2 text-[13px] leading-tight min-h-8 transition-opacity duration-500"
                  style={{ opacity: phase === 'results' ? 1 : 0 }}>
                  {card.name}
                  <div className="text-[11px] text-mute">#{card.localId || '—'} · {card.slotRarity}</div>
                </div>
              </div>
            );
          })}
          {phase === 'idle' && (
            <div className="col-span-3 lg:col-span-6 flex justify-center" aria-hidden="true">
              <div className="w-60 sm:w-72" style={{ aspectRatio: '638 / 1279' }} />
            </div>
          )}
        </div>

        {/* The pack itself */}
        {phase !== 'results' && (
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
              {/* silver inner foil, exposed as the seal tears */}
              <div className="absolute left-0 right-0 top-0 rounded-t-[3px]"
                style={{
                  height: `${TEAR_Y + 1}%`,
                  background: 'linear-gradient(180deg,#d7d9de,#9aa0a8 55%,#c9ccd2)',
                  opacity: tear > 0 && step === 'rip' ? 1 : 0,
                  transition: bodyTransition,
                  transform: step === 'slide' ? 'translateY(112%) rotate(3deg)' : 'none',
                }} />
              {/* pack body below the tear — slides down and away */}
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
              {/* top seal strip — peels with the swipe, then flies off */}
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
              {/* tear progress line along the seal */}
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
          <button className={`${btnGhost} mt-4`} onClick={() => void commitRip()}>Tear open pack</button>
        </div>
      )}
      {phase === 'opening' && (
        <p className="text-center text-mute text-sm mt-6" aria-live="polite">Opening…</p>
      )}

      {phase === 'results' && (
        <div className="mt-4">
          <div className="flex flex-wrap gap-3">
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
