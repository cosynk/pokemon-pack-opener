'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import { CardFace, InspectModal, PackArt, btn, btnGhost } from '@/components/ui';
import { playCardSlide, playHit, playTear } from '@/lib/sound';
import { ERA_ORDER, RARITY_TIER, cardAspectRatio, cardBorderRadius, eraOfSet, groupSetsByEra, isLandscapeCard, sortSetsChronological, type CardT } from '@/lib/types';
import { MAX_PACKS, PACK_PRESETS, clampPackCount, flattenPacks, summarizeRarities } from '@/lib/multi-pack';
import { buildDisplayStack, type StackEntry } from '@/lib/hit-stack';

type Phase = 'idle' | 'opening' | 'stack' | 'results';
type Step = 'rip' | 'slide' | 'done';

/** Jagged tear edge across the pack body, just below the top seal. */
const TEAR_Y = 11; // % from top of pack artwork
const BODY_CLIP = `polygon(0% ${TEAR_Y + 0.7}%, 8% ${TEAR_Y - 0.4}%, 17% ${TEAR_Y + 0.9}%, 26% ${TEAR_Y - 0.6}%, 35% ${TEAR_Y + 0.5}%, 44% ${TEAR_Y - 0.8}%, 53% ${TEAR_Y + 0.8}%, 62% ${TEAR_Y - 0.5}%, 71% ${TEAR_Y + 0.6}%, 80% ${TEAR_Y - 0.7}%, 89% ${TEAR_Y + 0.4}%, 100% ${TEAR_Y - 0.3}%, 100% 100%, 0% 100%)`;
const STRIP_CLIP = `polygon(0% 0%, 100% 0%, 100% ${TEAR_Y - 0.3}%, 89% ${TEAR_Y + 0.4}%, 80% ${TEAR_Y - 0.7}%, 71% ${TEAR_Y + 0.6}%, 62% ${TEAR_Y - 0.5}%, 53% ${TEAR_Y + 0.8}%, 44% ${TEAR_Y - 0.8}%, 35% ${TEAR_Y + 0.5}%, 26% ${TEAR_Y - 0.6}%, 17% ${TEAR_Y + 0.9}%, 8% ${TEAR_Y - 0.4}%, 0% ${TEAR_Y + 0.7}%)`;

const mod = (a: number, n: number) => ((a % n) + n) % n;

const ERA_STORAGE_KEY = 'ppo-era-selection-v1';
const DEFAULT_ERA = 'Mega Evolution';

export default function OpenPage() {
  const { sets, openPacks, prefs, setPrefs, configs } = useStore();
  const publishedAll = useMemo(
    () => sortSetsChronological(sets.filter((s) => s.published)),
    [sets],
  );
  // Dropdown eras: the known eras always (an era with no sets yet,
  // e.g. Sword & Shield before registration, shows an empty state
  // instead of vanishing), plus any custom eras present, 'Other' last.
  const eraOptions = useMemo(() => {
    const present = groupSetsByEra(publishedAll).map((g) => g.era);
    const custom = present.filter((e) => !(ERA_ORDER as readonly string[]).includes(e));
    return [
      ...ERA_ORDER.filter((e) => e !== 'Other'),
      ...custom,
      ...(present.includes('Other') ? ['Other'] : []),
    ];
  }, [publishedAll]);
  const [era, setEra] = useState<string>(DEFAULT_ERA);
  // The carousel only ever sees the selected era's sets, chronological.
  const published = useMemo(
    () => publishedAll.filter((s) => eraOfSet(s) === era),
    [publishedAll, era],
  );
  // Start on Mega Evolution as before so the opening screen doesn't
  // change (a remembered era/set from localStorage restores after mount).
  const [setId, setSetId] = useState(
    () => publishedAll.find((s) => s.id === 'mega-evolution')?.id
      ?? publishedAll.find((s) => eraOfSet(s) === DEFAULT_ERA)?.id
      ?? publishedAll[0]?.id ?? '',
  );
  const set = published.find((s) => s.id === setId) ?? published[0];
  // Last-selected set per era, remembered in memory + localStorage.
  const rememberedRef = useRef<Record<string, string>>({});
  const [phase, setPhase] = useState<Phase>('idle');
  const [step, setStep] = useState<Step>('rip');
  const [cards, setCards] = useState<CardT[]>([]);
  // Cards the swipe/tap stack walks through: every card, or only the
  // hit slots when Hit stack was on at rip time (snapshot — toggling
  // mid-stack applies from the next pack). Results always show `cards`.
  const [entries, setEntries] = useState<StackEntry[]>([]);
  const [hitMode, setHitMode] = useState(false);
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
  const cardDrag = useRef<{ x: number; y: number; t: number; id: number } | null>(null);
  const hitPlayed = useRef<Set<number>>(new Set());

  // Pack-selection carousel state. `pos` is a continuous position in pack
  // units (unbounded — wrapping is mod(pos, setCount), so it spins forever
  // in either direction). The integer nearest pos is the center pack.
  const initialPos = Math.max(0, published.findIndex((s) => s.id === setId));
  const [pos, setPos] = useState(initialPos);
  const posRef = useRef(initialPos);
  const [carouselDragging, setCarouselDragging] = useState(false);
  const [carouselAnimating, setCarouselAnimating] = useState(false);
  const [spacing, setSpacing] = useState(150); // px between pack centers
  const carouselRef = useRef<HTMLDivElement>(null);
  const carouselDrag = useRef<{
    id: number; x: number; y: number; t: number; startPos: number;
    lastPos: number; lastT: number; vel: number; downK: number | null;
  } | null>(null);
  const spring = useRef<{ raf: number; target: number; vel: number; last: number } | null>(null);
  const carouselBusy = carouselDragging || carouselAnimating;

  const reduced = prefs.animationSpeed === 'reduced';
  const speed = prefs.animationSpeed === 'fast' ? 0.55 : reduced ? 0.05 : 1;
  const cfg = set ? configs[set.id] : undefined;
  const bestTier = useMemo(() => Math.max(0, ...cards.map((c) => RARITY_TIER[c.slotRarity] ?? 0)), [cards]);
  const topEntry = entries[index];
  const top = topEntry?.card;
  const topTier = top ? RARITY_TIER[top.slotRarity] ?? 0 : 0;
  const nearestK = Math.round(pos);
  const nearestSet = published.length ? published[mod(nearestK, published.length)] : undefined;
  const nearestCfg = nearestSet ? configs[nearestSet.id] : undefined;

  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    if (spring.current) cancelAnimationFrame(spring.current.raf);
  }, []);

  // --- Era selection ---
  function persistSelection(eraName: string, byEra: Record<string, string>) {
    try { localStorage.setItem(ERA_STORAGE_KEY, JSON.stringify({ era: eraName, byEra })); } catch { /* private mode */ }
  }
  function rememberSelection(eraName: string, id: string) {
    if (!id || rememberedRef.current[eraName] === id) return;
    rememberedRef.current = { ...rememberedRef.current, [eraName]: id };
    persistSelection(eraName, rememberedRef.current);
  }
  /** Switch the carousel to an era, landing on its remembered set (or its first). */
  function applyEra(nextEra: string, byEra: Record<string, string> = rememberedRef.current) {
    const nextSets = publishedAll.filter((s) => eraOfSet(s) === nextEra);
    const target = nextSets.find((s) => s.id === byEra[nextEra]) ?? nextSets[0];
    stopSpring();
    reset();
    setEra(nextEra);
    setSetId(target?.id ?? '');
    setPosBoth(target ? nextSets.indexOf(target) : 0);
    persistSelection(nextEra, byEra);
  }
  function selectEra(nextEra: string) {
    if (nextEra === era || phase === 'opening' || phase === 'stack') return;
    const byEra = { ...rememberedRef.current, ...(set ? { [era]: set.id } : {}) };
    rememberedRef.current = byEra;
    applyEra(nextEra, byEra);
  }

  // Restore the remembered era/set once on mount. A remembered set
  // that isn't in the catalog yet (e.g. a DB set still hydrating)
  // falls back to the era's first set without forgetting it.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(ERA_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as { era?: unknown; byEra?: unknown };
      const byEra: Record<string, string> = {};
      if (saved.byEra && typeof saved.byEra === 'object') {
        for (const [k, v] of Object.entries(saved.byEra as Record<string, unknown>)) {
          if (typeof v === 'string') byEra[k] = v;
        }
      }
      rememberedRef.current = byEra;
      const savedEra = typeof saved.era === 'string' ? saved.era : '';
      if (savedEra && savedEra !== DEFAULT_ERA && eraOptions.includes(savedEra)) {
        applyEra(savedEra, byEra);
      } else if (byEra[DEFAULT_ERA]) {
        const idx = published.findIndex((s) => s.id === byEra[DEFAULT_ERA]);
        if (idx >= 0) { setSetId(byEra[DEFAULT_ERA]); setPosBoth(idx); }
      }
    } catch { /* corrupted storage: keep the Mega Evolution default */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the carousel centered on the selected set when the era's set
  // list changes underneath it (DB hydration adding a set shifts
  // indices; a set being unpublished can orphan the selection).
  const eraSetIds = published.map((s) => s.id).join(',');
  useEffect(() => {
    if (phase !== 'idle' || carouselBusy || published.length === 0) return;
    const idx = published.findIndex((s) => s.id === setId);
    if (idx < 0) {
      const target = published.find((s) => s.id === rememberedRef.current[era]) ?? published[0];
      setSetId(target.id);
      setPosBoth(published.indexOf(target));
    } else if (Math.round(posRef.current) !== idx) {
      setPosBoth(idx);
    }
    // setId/pos are read, not triggers: snapTo updates setId while the
    // spring is still animating pos toward it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eraSetIds, era, phase, carouselBusy]);

  // Carousel spacing tracks stage width so neighbors peek on any screen.
  useEffect(() => {
    const measure = () => {
      const w = carouselRef.current?.clientWidth ?? Math.min(window.innerWidth - 32, 1104);
      setSpacing(Math.max(128, Math.min(179, w * 0.4)));
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  const later = (fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); };

  // Hit effect when a rare+ card becomes the top of the stack.
  useEffect(() => {
    if (phase !== 'stack' || !top || hitPlayed.current.has(index)) return;
    hitPlayed.current.add(index);
    if (prefs.sound && topTier >= 2) later(() => playHit(topTier), 60 * speed);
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
    if (prefs.sound) playTear(reduced ? 0.3 : 0.55 * speed);
    try {
      const { packs, partialError } = await openPacks(set.id, amount); // recorded once, here
      const flat = flattenPacks(packs);
      const useHitStack = !!prefs.hitStack;
      const display = buildDisplayStack(flat, cfg, useHitStack);
      // Preload the first cards the stack will show; the rest load as it thins.
      display.slice(0, 24).forEach(({ card }) => { const src = card.image ?? card.imageLow; if (src) { const i = new Image(); i.src = src; } });
      setCards(flat.cards);
      setEntries(display);
      setHitMode(useHitStack);
      setPackSizes(flat.packSizes);
      setGodPacks(flat.godPacks);
      if (partialError) setError(partialError);
      if (reduced) { setStep('done'); setPhase('stack'); return; }
      // Seal tears, pack slides down and away, flat stack is revealed.
      later(() => setStep('slide'), 140 * speed);
      later(() => { setStep('done'); setPhase('stack'); }, 450 * speed);
    } catch (e) {
      openedRef.current = false;
      setPhase('idle'); setStep('rip'); setTear(0); setCards([]); setEntries([]); setHitMode(false); setPackSizes([]); setGodPacks([]); setIndex(0);
      setError(e instanceof Error ? e.message : 'Could not open pack');
    }
  }

  function advance(dir: number) {
    if (phase !== 'stack' || flying !== 0) return;
    if (prefs.sound) playCardSlide();
    const finish = () => {
      setFlying(0); setDx(0);
      if (index >= entries.length - 1) setPhase('results');
      else setIndex(index + 1);
    };
    if (reduced) { finish(); return; }
    setFlying(dir || 1);
    later(finish, 170 * speed);
  }

  function onCardDown(e: React.PointerEvent) {
    if (phase !== 'stack' || flying !== 0) return;
    cardDrag.current = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    setCardDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onCardMove(e: React.PointerEvent) {
    if (!cardDrag.current || e.pointerId !== cardDrag.current.id) return;
    setDx(e.clientX - cardDrag.current.x);
  }
  function onCardUp(e: React.PointerEvent) {
    if (!cardDrag.current || e.pointerId !== cardDrag.current.id) return;
    const totalDx = e.clientX - cardDrag.current.x;
    const totalDy = e.clientY - cardDrag.current.y;
    const w = cardRef.current?.getBoundingClientRect().width ?? 300;
    const dt = Math.max(1, performance.now() - cardDrag.current.t);
    const velocity = Math.abs(totalDx) / dt; // px per ms
    const dir = totalDx < 0 ? -1 : 1;
    cardDrag.current = null;
    setCardDragging(false);
    // Tap: barely moved and brief — advance with the same fly animation.
    if (Math.abs(totalDx) < 10 && Math.abs(totalDy) < 10 && dt < 300) { setDx(0); advance(1); }
    else if (Math.abs(totalDx) > w * 0.25 || (velocity > 0.55 && Math.abs(totalDx) > 42)) advance(dir);
    else setDx(0); // spring back
  }
  function onCardCancel(e: React.PointerEvent) {
    if (!cardDrag.current || e.pointerId !== cardDrag.current.id) return;
    cardDrag.current = null;
    setCardDragging(false);
    setDx(0);
  }

  function onPackDown(e: React.PointerEvent) {
    if (phase !== 'idle' || carouselBusy || !packRef.current) return;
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
    setCards([]); setEntries([]); setHitMode(false); setPackSizes([]); setGodPacks([]); setIndex(0); setDx(0); setFlying(0); setTear(0); setStep('rip'); setPhase('idle');
  }

  // --- Pack-selection carousel ---
  function setPosBoth(p: number) { posRef.current = p; setPos(p); }

  function stopSpring() {
    if (spring.current) cancelAnimationFrame(spring.current.raf);
    spring.current = null;
    setCarouselAnimating(false);
  }

  /** Snap the carousel to pack index k (any integer; wraps), carrying flick velocity. */
  function snapTo(k: number, initialVel = 0) {
    if (phase !== 'idle' || published.length < 2) return;
    const targetSet = published[mod(k, published.length)];
    // Selecting a pack retargets the rip exactly as the old dropdown did.
    if (targetSet.id !== setId) { setSetId(targetSet.id); reset(); }
    rememberSelection(era, targetSet.id);
    stopSpring();
    if (reduced || Math.abs(k - posRef.current) < 0.0001) { setPosBoth(k); return; }
    const omega = prefs.animationSpeed === 'fast' ? 15 : 11; // spring stiffness
    const damping = 2 * 0.9 * omega; // near-critically damped: momentum, minimal overshoot
    const s = {
      raf: 0, target: k,
      vel: Math.max(-7, Math.min(7, initialVel)), // packs per second
      last: performance.now(),
    };
    spring.current = s;
    setCarouselAnimating(true);
    const tick = (now: number) => {
      if (spring.current !== s) return;
      const dt = Math.min(0.033, Math.max(0.001, (now - s.last) / 1000));
      s.last = now;
      let p = posRef.current;
      for (let i = 0; i < 2; i++) { // substeps keep the spring stable
        const h = dt / 2;
        s.vel += (-omega * omega * (p - s.target) - damping * s.vel) * h;
        p += s.vel * h;
      }
      if (Math.abs(p - s.target) < 0.0015 && Math.abs(s.vel) < 0.02) {
        spring.current = null;
        setCarouselAnimating(false);
        setPosBoth(s.target);
        return;
      }
      setPosBoth(p);
      s.raf = requestAnimationFrame(tick);
    };
    s.raf = requestAnimationFrame(tick);
  }

  function stepCarousel(delta: number) {
    const base = spring.current ? spring.current.target : Math.round(posRef.current);
    snapTo(base + delta, spring.current?.vel ?? 0);
  }

  function onCarouselDown(e: React.PointerEvent) {
    if (phase !== 'idle' || published.length < 2 || e.button > 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    // Top strip of the center pack is the rip zone — unless a spin is in
    // flight, in which case grabbing anywhere (incl. the top) stops it.
    if (!carouselAnimating && packRef.current) {
      const r = packRef.current.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY - r.top <= r.height * 0.18 && e.clientY >= r.top) return;
    }
    stopSpring();
    const item = (e.target as HTMLElement).closest<HTMLElement>('[data-pack-k]');
    carouselDrag.current = {
      id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(),
      startPos: posRef.current, lastPos: posRef.current, lastT: performance.now(),
      vel: 0, downK: item ? Number(item.dataset.packK) : null,
    };
    setCarouselDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }
  function onCarouselMove(e: React.PointerEvent) {
    const d = carouselDrag.current;
    if (!d || e.pointerId !== d.id) return;
    const p = d.startPos - (e.clientX - d.x) / spacing;
    const now = performance.now();
    const dt = (now - d.lastT) / 1000;
    if (dt > 0.001) {
      d.vel = d.vel * 0.65 + ((p - d.lastPos) / dt) * 0.35;
      d.lastPos = p; d.lastT = now;
    }
    setPosBoth(p);
  }
  function onCarouselUp(e: React.PointerEvent, cancelled = false) {
    const d = carouselDrag.current;
    if (!d || e.pointerId !== d.id) return;
    carouselDrag.current = null;
    setCarouselDragging(false);
    const totalDx = e.clientX - d.x;
    const totalDy = e.clientY - d.y;
    const dt = performance.now() - d.t;
    if (cancelled) { snapTo(Math.round(posRef.current)); return; }
    // Tap on a neighboring pack brings it to center; tap on center settles.
    if (Math.abs(totalDx) < 10 && Math.abs(totalDy) < 10 && dt < 300) {
      snapTo(d.downK ?? Math.round(posRef.current));
      return;
    }
    // Momentum: project the flick forward, snap to the nearest pack.
    const vel = performance.now() - d.lastT > 80 ? 0 : d.vel;
    snapTo(Math.round(posRef.current + vel * 0.22), vel);
  }

  const sealTransition = dragging ? 'none' : `transform ${0.18 * speed}s cubic-bezier(.2,.7,.25,1), opacity ${0.18 * speed}s ease`;
  const bodyTransition = `transform ${0.35 * speed}s cubic-bezier(.45,.02,.65,.4), opacity ${0.3 * speed}s ease ${0.05 * speed}s`;
  const stackShown = phase === 'stack' || phase === 'results' || step === 'slide';
  const packCount = packSizes.length;
  const currentPack = topEntry?.packIndex ?? Math.max(0, packCount - 1);
  const currentGod = godPacks[currentPack] ?? false;
  const anyGod = godPacks.some(Boolean);
  const expectedCards = cfg ? cfg.cardsPerPack * Math.max(1, packCount) : cards.length;

  return (
    <div className="pt-8 sm:pt-10 pb-[max(2.5rem,env(safe-area-inset-bottom))] overflow-x-clip">
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Open a pack</h1>
          <p className="text-mute text-sm mt-1">
            {set
              ? <>{era} · {set.name}{cfg ? ` · ${cfg.cardsPerPack} cards per pack` : ''}{amount > 1 ? ` · opening ${amount} packs` : ''}</>
              : <>{era} · no published sets yet</>}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative w-full sm:w-auto shrink-0">
            <label className="sr-only" htmlFor="era-select">Era</label>
            <select
              id="era-select"
              value={era}
              disabled={phase === 'opening' || phase === 'stack'}
              onChange={(e) => selectEra(e.target.value)}
              className="h-12 w-full sm:w-auto appearance-none bg-panel border border-line rounded-full pl-4 pr-10 text-sm outline-none cursor-pointer hover:border-neutral-600 focus:border-neutral-500 disabled:opacity-40 disabled:cursor-default transition"
            >
              {eraOptions.map((e) => <option key={e} value={e}>{e}</option>)}
            </select>
            <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none"
              className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-mute">
              <path d="M5.5 9.5 12 16l6.5-6.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="flex items-center gap-1 flex-1 sm:flex-none bg-panel border border-line rounded-full p-1" role="group" aria-label="Packs to open">
            {PACK_PRESETS.map((n) => (
              <button key={n} disabled={phase === 'opening' || phase === 'stack' || !set}
                onClick={() => setAmount(n)}
                className={`flex-1 sm:flex-none min-w-9 h-10 px-2.5 text-sm font-medium rounded-full transition disabled:opacity-40 ${amount === n ? 'bg-white text-black' : 'text-mute hover:text-white hover:bg-white/5'}`}>
                {n}
              </button>
            ))}
            <input type="number" min={1} max={MAX_PACKS} value={amount} aria-label="Custom pack amount"
              disabled={phase === 'opening' || phase === 'stack' || !set}
              onChange={(e) => setAmount(clampPackCount(e.target.value))}
              className="w-12 shrink-0 h-12 bg-panel border border-line rounded-full px-2 text-center text-sm outline-none focus:border-neutral-500 disabled:opacity-40" />
            <span className="text-mute text-xs shrink-0 hidden min-[400px]:inline">packs</span>
          </div>
          <button aria-pressed={!!prefs.hitStack}
            disabled={phase === 'opening' || phase === 'stack' || !set}
            title="Hit stack: only swipe through the last three slots, where hits land. Applies from the next pack."
            onClick={() => setPrefs({ ...prefs, hitStack: !prefs.hitStack })}
            className={`shrink-0 inline-flex items-center gap-2.5 h-12 pl-3.5 pr-2.5 border rounded-full text-sm whitespace-nowrap active:scale-[.98] transition disabled:opacity-40 ${prefs.hitStack ? 'border-gold/60 text-gold bg-gold/10' : 'border-line hover:bg-panel hover:border-neutral-600'}`}>
            Hit stack
            <span aria-hidden="true" className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${prefs.hitStack ? 'bg-gold' : 'bg-neutral-700'}`}>
              <span className="absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all" style={{ left: prefs.hitStack ? 18 : 2 }} />
            </span>
          </button>
          <button aria-pressed={prefs.sound} onClick={() => setPrefs({ ...prefs, sound: !prefs.sound })}
            className="shrink-0 inline-flex items-center gap-2 h-12 px-3.5 border border-line rounded-full text-sm whitespace-nowrap hover:bg-panel hover:border-neutral-600 active:scale-[.98] transition">
            <span aria-hidden="true" className={`h-2 w-2 rounded-full ${prefs.sound ? 'bg-gold' : 'bg-neutral-600'}`} />
            Sound {prefs.sound ? 'on' : 'off'}
          </button>
        </div>
      </div>

      {error && <p className="text-red-400 text-sm mt-4">{error}</p>}

      {(phase === 'stack' || phase === 'results') && cfg && cards.length < expectedCards && (
        <div className="mt-6 border border-gold/50 rounded-2xl px-5 py-4 text-center" role="alert">
          <p className="text-sm">
            {cards.length === 0
              ? 'No cards were dealt.'
              : `Dealt only ${cards.length} of ${expectedCards} cards.`}
          </p>
          <p className="text-mute text-xs mt-1">
            Some rarity pools for {set?.name} are empty — check the set&rsquo;s cards and pack configuration in Admin.
          </p>
          {cards.length === 0 && (
            <button className={`${btn} mt-4`} onClick={reset}>Open another pack</button>
          )}
        </div>
      )}

      {phase === 'stack' && hitMode && entries.length === 0 && cards.length > 0 && (
        <div className="mt-6 border border-line rounded-2xl px-5 py-4 text-center" role="alert">
          <p className="text-sm">No hit-slot cards were dealt this time.</p>
          <p className="text-mute text-xs mt-1">
            The full pack was still recorded — see everything you pulled in the results.
          </p>
          <button className={`${btn} mt-4`} onClick={() => setPhase('results')}>View results</button>
        </div>
      )}

      {((phase === 'stack' && currentGod) || (phase === 'results' && anyGod)) && (
        <div className="mt-8 flex justify-center" role="status">
          <p className="border border-gold/60 text-gold text-xs font-semibold uppercase tracking-[0.35em] px-5 py-2.5 rounded-full">
            God Pack{packCount > 1 && phase === 'stack' ? ` — pack ${currentPack + 1} of ${packCount}` : ''}
            {phase === 'results' && godPacks.filter(Boolean).length > 1 ? ` ×${godPacks.filter(Boolean).length}` : ''}
          </p>
        </div>
      )}

      {/* Stage */}
      <div className={`relative mt-8 sm:mt-10 flex items-start justify-center ${phase === 'idle' || phase === 'opening' ? 'min-h-[485px] sm:min-h-[582px]' : ''}`}>
        {!set && (
          <div className="self-center text-center px-6">
            <p className="font-medium">No {era} sets published yet.</p>
            <p className="text-mute text-sm mt-1">Pick another era above — new sets appear here once published in Admin.</p>
          </div>
        )}
        {/* Flat stack, face forward */}
        {phase !== 'results' && entries.length > 0 && (
          <div
            className="relative shrink-0 self-start w-[min(80vw,320px)] sm:w-[340px]"
            style={{
              aspectRatio: '63 / 88',
              opacity: stackShown ? 1 : 0,
              transform: stackShown ? 'translateY(0)' : 'translateY(70px)',
              transition: reduced ? 'none' : `transform ${0.25 * speed}s cubic-bezier(.18,.82,.26,1), opacity ${0.18 * speed}s ease`,
            }}
            tabIndex={phase === 'stack' ? 0 : -1}
            role={phase === 'stack' ? 'button' : undefined}
            aria-label={phase === 'stack' && top ? `Card ${index + 1} of ${entries.length}${hitMode ? ' in the hit stack' : ''}: ${top.name}, ${top.slotRarity}${hitMode && topEntry?.slotName ? `, ${topEntry.slotName}` : ''}. Tap, swipe left or right, or press arrow keys, for the next card.` : undefined}
            onKeyDown={(e) => {
              if (phase !== 'stack') return;
              if (e.key === 'ArrowLeft') advance(-1);
              if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); advance(1); }
            }}
          >
            {entries.map((entry, i) => {
              const card = entry.card;
              if (i < index || i > index + 4) return null; // fat stacks: render top 5 only
              const depth = i - index;
              const isTop = depth === 0;
              const tier = RARITY_TIER[card.slotRarity] ?? 0;
              const flyX = isTop && flying !== 0 ? flying * (typeof window !== 'undefined' ? window.innerWidth : 600) : 0;
              return (
                <div
                  key={`${card.id}-${entry.flatIndex}`}
                  ref={isTop ? cardRef : undefined}
                  className="absolute inset-0 select-none"
                  style={{
                    zIndex: entries.length - depth,
                    touchAction: isTop && phase === 'stack' ? 'none' : undefined,
                    cursor: isTop && phase === 'stack' ? 'grab' : undefined,
                    transform: isTop
                      ? `translateX(${flying !== 0 ? flyX : dx}px) rotate(${(flying !== 0 ? flying * 14 : dx * 0.045)}deg)`
                      : `translateY(${depth * 4}px) rotate(${depth % 2 ? 0.7 : -0.7}deg) scale(${1 - depth * 0.012})`,
                    transition: isTop && cardDragging
                      ? 'none'
                      : reduced ? 'none'
                      : `transform ${(flying !== 0 && isTop ? 0.17 : 0.19) * speed}s cubic-bezier(.2,.75,.3,1)`,
                  }}
                  onPointerDown={isTop ? onCardDown : undefined}
                  onPointerMove={isTop ? onCardMove : undefined}
                  onPointerUp={isTop ? onCardUp : undefined}
                  onPointerCancel={isTop ? onCardCancel : undefined}
                >
                  {/* Landscape cards (BREAK/LEGEND) render wide, centered in
                      the portrait stage box so the stack layout never jumps. */}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div style={{ borderRadius: cardBorderRadius(card), aspectRatio: cardAspectRatio(card) }}
                      className={`relative overflow-hidden ring-1 bg-panel shadow-[0_24px_50px_rgba(0,0,0,.7)] ${isLandscapeCard(card) ? 'w-[min(92vw,460px)] shrink-0' : 'h-full'} ${isTop && tier >= 3 ? 'ring-gold hit-glow' : 'ring-line'}`}>
                      <CardFace card={card} eager />
                      {isTop && tier >= 2 && phase === 'stack' && <span className="absolute inset-0 foil-sheen pointer-events-none" />}
                    </div>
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
                  <div className="grid grid-cols-3 lg:grid-cols-6 gap-3.5 sm:gap-5 w-full max-w-3xl lg:max-w-none">
                    {packCards.map((card, i) => {
                      const tier = RARITY_TIER[card.slotRarity] ?? 0;
                      return (
                        <div key={`${card.id}-${start + i}`} className={isLandscapeCard(card) ? 'col-span-2 self-start' : ''}>
                          <button onClick={() => setInspect(card)} aria-label={`Inspect ${card.name}`}
                            style={{ borderRadius: cardBorderRadius(card), aspectRatio: cardAspectRatio(card) }} className={`relative block w-full overflow-hidden ring-1 bg-panel shadow-[0_20px_40px_rgba(0,0,0,.65)] ${tier >= 3 ? 'ring-gold hit-glow' : 'ring-line'}`}>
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

        {/* Pack-selection carousel — the center pack is the rip target.
            Dragging below the top seal spins; the top strip still rips. */}
        {set && phase !== 'results' && phase !== 'stack' && (
          <div
            key={era}
            ref={carouselRef}
            role="group"
            aria-roledescription="carousel"
            aria-label={published.length > 1 && nearestSet
              ? `Choose a set. ${nearestSet.name} selected. Drag, tap a neighboring pack, or use the left and right arrow keys to browse sets. Swipe across the top of the center pack to rip it open.`
              : `${set.name} booster pack. Swipe across the top to rip it open.`}
            tabIndex={phase === 'idle' && published.length > 1 ? 0 : -1}
            className="absolute inset-0 rounded-sm outline-none focus-visible:ring-1 focus-visible:ring-neutral-600"
            style={{
              zIndex: 20, perspective: '1200px', touchAction: 'pan-y',
              cursor: phase === 'idle' && published.length > 1 ? (carouselDragging ? 'grabbing' : 'grab') : undefined,
            }}
            onPointerDown={onCarouselDown}
            onPointerMove={onCarouselMove}
            onPointerUp={(e) => onCarouselUp(e)}
            onPointerCancel={(e) => onCarouselUp(e, true)}
            onKeyDown={(e) => {
              if (phase !== 'idle') return;
              if (e.key === 'ArrowLeft') { e.preventDefault(); stepCarousel(-1); }
              if (e.key === 'ArrowRight') { e.preventDefault(); stepCarousel(1); }
            }}
          >
            {(published.length > 1 ? [nearestK - 2, nearestK - 1, nearestK, nearestK + 1, nearestK + 2] : [nearestK]).map((k) => {
              const s = published[mod(k, published.length)];
              const rel = k - pos;
              const abs = Math.abs(rel);
              const capped = Math.min(abs, 2);
              const isCenter = k === nearestK;
              const exiting = phase !== 'idle' && !isCenter;
              const itemTear = isCenter ? tear : 0;
              return (
                <div
                  key={k}
                  data-pack-k={k}
                  ref={isCenter ? packRef : undefined}
                  role={isCenter ? 'img' : undefined}
                  aria-hidden={!isCenter || undefined}
                  aria-label={isCenter ? `${s.name} booster pack. Swipe across the top to rip it open.` : undefined}
                  className="absolute left-1/2 top-0 w-60 select-none sm:w-72"
                  style={{
                    aspectRatio: '638 / 1279',
                    zIndex: 30 - Math.round(capped * 10),
                    opacity: exiting ? 0 : Math.max(0, 1 - abs * 0.3) * (abs > 2 ? Math.max(0, (2.6 - abs) / 0.6) : 1),
                    touchAction: isCenter ? 'none' : undefined,
                    pointerEvents: exiting ? 'none' : undefined,
                    transform: `translateX(calc(-50% + ${rel * spacing * (exiting ? 1.45 : 1)}px)) translateZ(${-capped * 110}px) rotateY(${Math.max(-38, Math.min(38, -rel * 30))}deg) rotate(${rel * 1.2}deg) scale(${1 - capped * 0.17})`,
                    transition: carouselBusy ? 'none' : exiting ? `transform ${0.25 * speed}s cubic-bezier(.22,.9,.26,1), opacity ${0.18 * speed}s ease` : `transform ${0.45 * speed}s cubic-bezier(.22,.9,.26,1), opacity ${0.35 * speed}s ease`,
                  }}
                  onPointerDown={isCenter ? onPackDown : undefined}
                  onPointerMove={isCenter ? onPackMove : undefined}
                  onPointerUp={isCenter ? onPackUp : undefined}
                  onPointerCancel={isCenter ? onPackUp : undefined}
                >
                  <div className="absolute left-0 right-0 top-0 rounded-t-[3px]"
                    style={{
                      height: `${TEAR_Y + 1}%`,
                      background: 'linear-gradient(180deg,#d7d9de,#9aa0a8 55%,#c9ccd2)',
                      opacity: itemTear > 0 && step === 'rip' ? 1 : 0,
                      transition: bodyTransition,
                      transform: isCenter && step === 'slide' ? 'translateY(112%) rotate(3deg)' : 'none',
                    }} />
                  <div className="absolute inset-0"
                    style={{
                      clipPath: BODY_CLIP, transition: bodyTransition,
                      transform: isCenter && step === 'slide'
                        ? 'translateY(112%) rotate(3.5deg) scale(.97)'
                        : isCenter && phase === 'opening' ? 'translateY(4px) rotate(.6deg)' : 'none',
                      opacity: isCenter && step === 'slide' ? 0 : 1,
                    }}>
                    <PackArt art={s.packArt} className="h-full w-full rounded-[3px] object-cover shadow-[0_36px_70px_rgba(0,0,0,.7)] ring-1 ring-neutral-800" />
                  </div>
                  <div className="pointer-events-none absolute inset-0"
                    style={{
                      clipPath: STRIP_CLIP, transition: sealTransition,
                      transformOrigin: '15% 8%',
                      transform: isCenter && step === 'slide'
                        ? 'translate(120px, -150px) rotate(-34deg)'
                        : `translate(${itemTear * 46}px, ${-itemTear * 64}px) rotate(${-itemTear * 16}deg)`,
                      opacity: isCenter && step === 'slide' ? 0 : 1,
                      filter: itemTear > 0 ? 'drop-shadow(0 10px 14px rgba(0,0,0,.55))' : 'none',
                    }}>
                    <PackArt art={s.packArt} className="h-full w-full rounded-[3px] object-cover" />
                  </div>
                  {abs > 0.01 && (
                    <div className="pointer-events-none absolute inset-0 rounded-[3px] bg-black" style={{ opacity: Math.min(abs, 1) * 0.38 }} />
                  )}
                  {phase === 'idle' && isCenter && (
                    <div className="pointer-events-none absolute left-0" style={{ top: `${TEAR_Y}%`, width: `${tear * 100}%`, height: 2, background: 'rgba(255,255,255,.85)', boxShadow: '0 0 8px rgba(255,255,255,.6)' }} />
                  )}
                </div>
              );
            })}
            {published.length > 1 && (['prev', 'next'] as const).map((dir) => (
              <button
                key={dir}
                type="button"
                disabled={phase !== 'idle'}
                aria-label={dir === 'prev' ? 'Previous set' : 'Next set'}
                onClick={() => stepCarousel(dir === 'prev' ? -1 : 1)}
                className={`absolute top-1/2 z-40 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-black/50 text-mute backdrop-blur-sm transition hover:bg-panel hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 disabled:pointer-events-none ${dir === 'prev' ? 'left-0 sm:left-2' : 'right-0 sm:right-2'}`}
                style={{ opacity: phase === 'idle' ? 1 : 0 }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d={dir === 'prev' ? 'M14.5 5.5 8 12l6.5 6.5' : 'M9.5 5.5 16 12l-6.5 6.5'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            ))}
          </div>
        )}
      </div>

      {phase === 'idle' && set && (
        <div className="flex flex-col items-center mt-6">
          {nearestSet && (
            <>
              <p className="text-base font-medium" aria-live="polite">
                {nearestSet.name}
                {nearestCfg && <span className="text-mute text-sm font-normal"> · {nearestCfg.cardsPerPack} cards per pack</span>}
              </p>
              {published.length > 1 && (
                <div className="flex flex-wrap justify-center gap-1 mt-3 max-w-full px-2" role="group" aria-label="Sets in this era">
                {published.map((s, i) => {
                  const active = mod(nearestK, published.length) === i;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-label={`Select ${s.name}`}
                      aria-current={active || undefined}
                      className="px-1 py-2"
                      onClick={() => {
                        let d = mod(i - mod(nearestK, published.length), published.length);
                        if (d > published.length / 2) d -= published.length;
                        snapTo(nearestK + d);
                      }}
                    >
                      <span
                        className="block h-1.5 w-[18px] rounded-full transition-transform duration-300"
                        style={{ background: active ? '#e8c766' : '#3f3f46', transform: `scaleX(${active ? 1 : 0.33})` }}
                      />
                    </button>
                  );
                })}
                </div>
              )}
            </>
          )}
          <p className="text-mute text-sm mt-3" aria-live="polite">
            {tear > 0.05 ? 'Keep swiping…' : 'Swipe across the top to rip'}
          </p>
          {published.length > 1 && tear <= 0.05 && (
            <p className="text-mute text-xs mt-1">Drag the packs, tap a neighbor, or use the arrows to choose a set</p>
          )}
          {prefs.hitStack && tear <= 0.05 && (
            <p className="text-gold/80 text-xs mt-1">Hit stack on — you&rsquo;ll only swipe through the last three slots</p>
          )}
          <button className={`${btnGhost} mt-4`} disabled={carouselBusy} onClick={() => void commitRip()}>{amount > 1 ? `Tear open ${amount} packs` : 'Tear open pack'}</button>
        </div>
      )}
      {phase === 'opening' && (
        <p className="text-center text-mute text-sm mt-6" aria-live="polite">Opening…</p>
      )}

      {phase === 'stack' && top && (
        <div className="flex flex-col items-center mt-6">
          <p className="text-sm" aria-live="polite">
            {top.name} <span className="text-mute">· #{top.localId || '—'} · {top.slotRarity}{hitMode && topEntry?.slotName ? ` · ${topEntry.slotName}` : ''}</span>
          </p>
          <p className="text-mute text-xs mt-1">
            Card {index + 1} of {entries.length}{hitMode ? ' · Hit stack' : ''}
            {packCount > 1 ? ` · Pack ${currentPack + 1} of ${packCount}` : ''}
          </p>
          {entries.length <= 12 ? (
            <div className="flex gap-1.5 mt-3" aria-hidden="true">
              {entries.map((_, i) => (
                <span key={i} className="w-1.5 h-1.5 rounded-full" style={{ background: i <= index ? '#e8c766' : '#333' }} />
              ))}
            </div>
          ) : (
            <div className="w-56 h-1 rounded-full bg-neutral-800 mt-3" aria-hidden="true">
              <div className="h-full rounded-full" style={{ width: `${((index + 1) / entries.length) * 100}%`, background: '#e8c766', transition: 'width .2s ease' }} />
            </div>
          )}
          <p className="text-mute text-sm mt-4">
            {index === 0 ? 'Tap or swipe left or right for the next card' : index === entries.length - 1 ? 'Tap or swipe to finish' : 'Tap or swipe for the next card'}
          </p>
          <div className="flex gap-3 mt-4">
            <button className={btnGhost} onClick={() => advance(1)}>
              {index === entries.length - 1 ? 'Finish' : 'Next card'}
            </button>
            <button className={btnGhost} onClick={() => setInspect(top)}>Inspect</button>
            {entries.length > 12 && (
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
        <details className="mt-14 border border-line rounded-2xl p-5 sm:p-6">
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
