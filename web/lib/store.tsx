'use client';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SEED_SETS } from './data';
import { mergeCatalogSets } from './catalog-merge';
import { DEFAULT_PACK_CONFIG, SEED_PACK_CONFIGS } from './pack-config';
import { rollPackDetailed, type RolledPack } from './engine';
import { clampPackCount } from './multi-pack';
import { supabaseBrowser, supabaseConfigured } from './supabase';
import { safePersist, slimStateForStorage } from './persist';
import type { CardT, Opening, PackConfig, Prefs, SetT } from './types';

export interface ImportRecord {
  id: string; url: string; setName: string; status: string; at: string; detail: string;
}
export interface SiteSettings { siteName: string; tagline: string; featuredSetId: string }

interface State {
  sets: SetT[];
  configs: Record<string, PackConfig>;
  collection: Record<string, number>;
  openings: Opening[];
  prefs: Prefs;
  imports: ImportRecord[];
  site: SiteSettings;
}

const DEFAULT_STATE: State = {
  sets: SEED_SETS,
  configs: { ...SEED_PACK_CONFIGS },
  collection: {},
  openings: [],
  prefs: { sound: true, animationSpeed: 'normal', hitStack: false },
  imports: [],
  site: { siteName: 'Pack Opener', tagline: 'Real cards. Measured odds. No shortcuts.', featuredSetId: '30th-celebration' },
};

const KEY = 'ppo-state-v1';
const SEED_SET_IDS: ReadonlySet<string> = new Set(SEED_SETS.map((s) => s.id));

/** Race a promise against a timeout; rejects if it doesn't settle in time. */
function withTimeout<T>(p: PromiseLike<T>, ms: number): Promise<T> {
  return Promise.race([
    Promise.resolve(p),
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);
}

interface Store extends State {
  ready: boolean;
  userEmail: string | null;
  backendConfigured: boolean;
  openPack: (setId: string) => Promise<RolledPack>;
  openPacks: (setId: string, count: number) => Promise<{ packs: RolledPack[]; partialError?: string }>;
  resetCollection: () => void;
  setPrefs: (p: Prefs) => void;
  saveSet: (s: SetT) => void;
  deleteSet: (id: string) => void;
  saveCard: (setId: string, c: CardT) => void;
  deleteCard: (setId: string, cardId: string) => void;
  saveConfig: (c: PackConfig) => void;
  addImport: (r: ImportRecord) => void;
  setSite: (s: SiteSettings) => void;
  signOut: () => Promise<void>;
  authHeaders: () => Promise<Record<string, string>>;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(DEFAULT_STATE);
  const [ready, setReady] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<State>;
        // Defensive shape checks: legacy/corrupt stored state must
        // never crash hydration — anything malformed falls back.
        const savedSets = (Array.isArray(saved.sets) ? saved.sets : [])
          .filter((s) => s && typeof s.id === 'string' && Array.isArray(s.cards));
        // Union with seed so a previously persisted shrunken catalog
        // (partial DB set replacing the seed set) heals on load.
        setState({
          ...DEFAULT_STATE,
          ...saved,
          prefs: { ...DEFAULT_STATE.prefs, ...(saved.prefs && typeof saved.prefs === 'object' ? saved.prefs : {}) },
          collection: saved.collection && typeof saved.collection === 'object' && !Array.isArray(saved.collection) ? saved.collection : {},
          openings: Array.isArray(saved.openings) ? saved.openings : [],
          imports: Array.isArray(saved.imports) ? saved.imports : [],
          sets: mergeCatalogSets([], savedSets, SEED_SETS),
          configs: { ...SEED_PACK_CONFIGS, ...(saved.configs && typeof saved.configs === 'object' ? saved.configs : {}) },
        });
      }
    } catch { /* fresh state */ }
    setReady(true);
  }, []);

  // Persist user data only — never the seed catalog. The full state
  // (42 sets / ~8,600 cards ≈ 2.9M chars ≈ 5.8MB as UTF-16) exceeds
  // iOS Safari's ~5MB localStorage quota; the unguarded setItem threw
  // QuotaExceededError inside this effect and crashed the whole app.
  // safePersist also guarantees a storage failure can never throw here.
  useEffect(() => {
    if (!ready) return;
    safePersist(localStorage, KEY, slimStateForStorage(state, SEED_SET_IDS));
  }, [state, ready]);

  // Hydrate catalog + pack configs from the server. Server configs are
  // authoritative (a config saved in Admin on one device must apply
  // everywhere); catalog cards are union-merged (server version wins per
  // card) so a partial DB set can never shrink the seed/local catalog.
  // Local-only sets (unpublished drafts), collection, openings and prefs
  // are preserved. Seed/empty/error responses leave local state untouched
  // (guest/local mode).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 8000);
        const r = await fetch('/api/sets', { signal: ctrl.signal }).finally(() => clearTimeout(timer));
        if (!r.ok || cancelled) return;
        const j = await r.json();
        if (cancelled || j.source !== 'supabase' || !Array.isArray(j.sets) || j.sets.length === 0) return;
        const serverSets = j.sets as SetT[];
        const serverConfigs = (j.configs ?? {}) as Record<string, PackConfig>;
        setState((s) => ({
          ...s,
          // Union by set/card id: server edits win, seed/local fill gaps,
          // local-only drafts kept. Never shrinks a set.
          sets: mergeCatalogSets(serverSets, s.sets, SEED_SETS),
          // Server configs win per set; local configs for other sets stay.
          configs: { ...SEED_PACK_CONFIGS, ...s.configs, ...serverConfigs },
        }));
      } catch { /* offline / guest: keep local catalog + configs */ }
    })();
    return () => { cancelled = true; };
  }, []);

  // getSession() can hang indefinitely on Supabase auth lock (navigator.locks)
  // contention — notably iOS Safari / multiple tabs — so every call is raced
  // against a timeout and falls back instead of blocking the UI forever.
  const authHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const sb = supabaseBrowser();
    if (!sb) return {};
    try {
      const { data } = await withTimeout(sb.auth.getSession(), 3000);
      tokenRef.current = data.session?.access_token ?? null;
    } catch {
      // Timed out or errored: fall back to the last known token (may be null).
      // Never hang, never throw — server still enforces auth on its side.
    }
    return tokenRef.current ? { authorization: `Bearer ${tokenRef.current}` } : {};
  }, []);

  // Track Supabase session; when signed in, hydrate collection/openings from server.
  useEffect(() => {
    const sb = supabaseBrowser();
    if (!sb) return;
    let cancelled = false;
    let runId = 0;

    type SessionLike = { access_token: string; user?: { email?: string | null } } | null;
    const applySession = async (session: SessionLike) => {
      const run = ++runId;
      if (cancelled) return;
      setUserEmail(session?.user?.email ?? null);
      tokenRef.current = session?.access_token ?? null;
      if (!session) return;
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 8000);
        const r = await fetch('/api/collection', {
          headers: { authorization: `Bearer ${session.access_token}` },
          signal: ctrl.signal,
        }).finally(() => clearTimeout(timer));
        if (r.ok && !cancelled && run === runId) {
          const j = await r.json();
          setState((s) => ({ ...s, collection: j.collection ?? s.collection, openings: j.openings ?? s.openings }));
        }
      } catch { /* keep local */ }
    };

    // Initial session, timeout-guarded so a hung lock can't block the UI.
    withTimeout(sb.auth.getSession(), 3000)
      .then(({ data }) => applySession(data.session))
      .catch(() => { /* leave signed-out UI; auth change events can still arrive */ });

    // Use the session handed to the callback — calling getSession() from
    // inside onAuthStateChange can deadlock on the auth lock.
    const { data: sub } = sb.auth.onAuthStateChange((_event, session) => {
      // Defer out of the callback so supabase-js can finish its own work.
      setTimeout(() => { if (!cancelled) void applySession(session); }, 0);
    });
    return () => { cancelled = true; sub.subscription.unsubscribe(); };
  }, []);

  const openPacks = useCallback(async (
    setId: string, count: number,
  ): Promise<{ packs: RolledPack[]; partialError?: string }> => {
    const set = state.sets.find((s) => s.id === setId);
    if (!set) throw new Error('Set not found');
    const cfg = state.configs[setId] ?? SEED_PACK_CONFIGS[setId] ?? DEFAULT_PACK_CONFIG;
    const n = clampPackCount(count);
    let packs: RolledPack[] | null = null;
    let partialError: string | undefined;

    // Server-side roll when signed in against a configured backend.
    // One request with a count; server rolls + records each pack as its
    // own opening and returns them in order.
    if (supabaseConfigured && userEmail) {
      const headers = await authHeaders();
      const r = await fetch('/api/open-pack', {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify({ setId, count: n }),
      });
      if (r.ok) {
        const j = await r.json();
        const byId = new Map(set.cards.map((c) => [c.id, c]));
        const mapped: RolledPack[] = [];
        let complete = true;
        for (const p of (j.packs ?? []) as { cardIds: string[]; godPack?: boolean; slotIndices?: unknown }[]) {
          const cards = p.cardIds.map((id) => byId.get(id)).filter(Boolean) as CardT[];
          if (cards.length !== p.cardIds.length) { complete = false; break; }
          // Slot metadata for the Hit stack view; nulls when the server
          // didn't send it (client derives positions from the config).
          const slotIndices = Array.isArray(p.slotIndices) && p.slotIndices.length === cards.length
            ? p.slotIndices.map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : null))
            : cards.map(() => null);
          mapped.push({ cards, godPack: Boolean(p.godPack), slotIndices });
        }
        if (complete && mapped.length > 0) {
          packs = mapped;
          if (mapped.length < n) {
            partialError = `Only ${mapped.length} of ${n} packs opened${j.error ? ` — ${j.error}` : ''}.`;
          }
        }
      }
    }
    if (!packs) {
      // Guest/local fallback: roll each pack locally.
      packs = Array.from({ length: n }, () => rollPackDetailed(set, cfg));
    }

    const now = Date.now();
    const openings: Opening[] = packs.map((p, i) => ({
      id: `op-${now}-${i}-${Math.random().toString(36).slice(2, 8)}`,
      setId,
      openedAt: new Date(now).toISOString(),
      cardIds: p.cards.map((c) => c.id),
    }));
    setState((s) => {
      const collection = { ...s.collection };
      for (const p of packs!) for (const c of p.cards) collection[c.id] = (collection[c.id] ?? 0) + 1;
      return { ...s, collection, openings: [...openings.reverse(), ...s.openings] };
    });
    return { packs, partialError };
  }, [state.sets, state.configs, userEmail, authHeaders]);

  const openPack = useCallback(async (setId: string): Promise<RolledPack> => {
    const { packs } = await openPacks(setId, 1);
    return packs[0];
  }, [openPacks]);

  const value = useMemo<Store>(() => ({
    ...state,
    ready,
    userEmail,
    backendConfigured: supabaseConfigured,
    openPack,
    openPacks,
    authHeaders,
    resetCollection: () => setState((s) => ({ ...s, collection: {}, openings: [] })),
    setPrefs: (prefs) => setState((s) => ({ ...s, prefs })),
    saveSet: (set) => setState((s) => ({
      ...s,
      sets: s.sets.some((x) => x.id === set.id) ? s.sets.map((x) => (x.id === set.id ? set : x)) : [...s.sets, set],
    })),
    deleteSet: (id) => setState((s) => ({ ...s, sets: s.sets.filter((x) => x.id !== id) })),
    saveCard: (setId, card) => setState((s) => ({
      ...s,
      sets: s.sets.map((x) => x.id !== setId ? x : {
        ...x,
        cards: x.cards.some((c) => c.id === card.id) ? x.cards.map((c) => (c.id === card.id ? card : c)) : [...x.cards, card],
      }),
    })),
    deleteCard: (setId, cardId) => setState((s) => ({
      ...s,
      sets: s.sets.map((x) => x.id !== setId ? x : { ...x, cards: x.cards.filter((c) => c.id !== cardId) }),
    })),
    saveConfig: (cfg) => setState((s) => ({ ...s, configs: { ...s.configs, [cfg.setId]: cfg } })),
    addImport: (r) => setState((s) => ({ ...s, imports: [r, ...s.imports] })),
    setSite: (site) => setState((s) => ({ ...s, site })),
    signOut: async () => {
      try {
        const sb = supabaseBrowser();
        if (sb) await withTimeout(sb.auth.signOut(), 3000);
      } catch { /* clear local session UI regardless */ }
      tokenRef.current = null;
      setUserEmail(null);
    },
  }), [state, ready, userEmail, openPack, openPacks, authHeaders]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore outside provider');
  return v;
}
