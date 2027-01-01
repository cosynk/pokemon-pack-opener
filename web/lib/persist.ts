import type { SetT } from './types';

/**
 * localStorage persistence helpers.
 *
 * The full catalog (42 sets, ~8,600 cards) serializes to ~2.9M chars.
 * iOS Safari's localStorage quota is ~5MB and strings are stored as
 * UTF-16, so persisting the whole app state — seed catalog included —
 * exceeds the quota and setItem throws QuotaExceededError. That throw
 * happened inside a React effect, taking down the whole app with
 * "Application error: a client-side exception has occurred" as soon as
 * the Sword & Shield era pushed the catalog past the limit.
 *
 * Fix: never persist the seed catalog (it ships in the JS bundle and is
 * re-merged on load, and the server catalog is re-fetched). Only
 * local-only sets (admin-created/imported drafts not in the seed) and
 * seed sets an admin unpublished locally are kept, plus user data.
 * Writes are also wrapped so a quota/private-mode failure can never
 * crash the app again.
 */

export interface PersistableState {
  sets: SetT[];
  openings: unknown[];
}

/** Cap persisted openings so a long history can't blow the quota either. */
export const MAX_PERSISTED_OPENINGS = 500;

export function slimStateForStorage<T extends PersistableState>(
  state: T,
  seedSetIds: ReadonlySet<string>,
): T {
  return {
    ...state,
    // Keep only sets that can't be reconstructed from the seed bundle:
    // local-only sets, and seed sets unpublished locally (published
    // flag is the one local edit that must survive a reload).
    sets: (Array.isArray(state.sets) ? state.sets : []).filter(
      (s) => s && typeof s.id === 'string' && (!seedSetIds.has(s.id) || s.published === false),
    ),
    openings: (Array.isArray(state.openings) ? state.openings : []).slice(0, MAX_PERSISTED_OPENINGS),
  };
}

interface StorageLike {
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Write JSON to storage, never throwing. On quota failure, drop the
 * old (possibly huge legacy) value and retry once — the slim payload
 * is small, so the retry succeeds where the legacy full-state write
 * could not. Returns whether the write landed.
 */
export function safePersist(storage: StorageLike, key: string, value: unknown): boolean {
  let json: string;
  try {
    json = JSON.stringify(value);
  } catch {
    return false;
  }
  try {
    storage.setItem(key, json);
    return true;
  } catch {
    try {
      storage.removeItem(key);
      storage.setItem(key, json);
      return true;
    } catch {
      return false; // private mode / hard quota: run in-memory only
    }
  }
}
