'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '@/lib/store';
import { DEFAULT_PACK_CONFIG, MEASURED_RATES, SEED_PACK_CONFIGS, validatePackConfig } from '@/lib/pack-config';
import { mulberry32, rollPackDetailed } from '@/lib/engine';
import { basicEnergyCards, hasBasicEnergy } from '@/lib/basic-energy';
import { btn, btnGhost, CardFace, input, label, SectionTitle } from '@/components/ui';
import { ERA_ORDER, cardAspectRatio, cardBorderRadius, eraOfSet, groupSetsByEra, isLandscapeCard, type CardT, type PackConfig, type SetT } from '@/lib/types';

const TABS = ['Overview', 'Manage Sets', 'Add New Set', 'Manage Cards', 'Pack Configurations', 'Pull Rates', 'Import History', 'Website Settings'] as const;

interface Staged { set: SetT; report: Record<string, unknown> & {
  cardCount: number; missingImages: string[]; missingRarity: string[]; duplicates: string[];
  packConfigStatus: string; oddsStatus: string; notes: string[]; sourceUrl: string;
} }

export default function AdminPage() {
  const store = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');
  const [missingOnly, setMissingOnly] = useState(false);
  const [gate, setGate] = useState<{ mode: string; admin: boolean; message?: string; error?: boolean } | null>(null);
  const [notice, setNotice] = useState('');
  const gateRun = useRef(0);

  // Gate check must never hang on "Checking admin access…": authHeaders is
  // timeout-guarded in the store, the fetch aborts after 8s, and any failure
  // lands on a locked screen with a Retry button instead of spinning forever.
  const checkGate = useCallback(async () => {
    const run = ++gateRun.current;
    setGate(null);
    try {
      const headers = await store.authHeaders();
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const r = await fetch('/api/admin/me', { headers, signal: ctrl.signal })
        .finally(() => clearTimeout(timer));
      const j = await r.json().catch(() => null);
      if (run !== gateRun.current) return; // stale run (user changed / retry)
      if (!r.ok || !j) throw new Error(`Admin check failed (${r.status})`);
      setGate(j);
    } catch {
      if (run !== gateRun.current) return;
      setGate({
        mode: 'locked', admin: false, error: true,
        message: 'Could not verify admin access — the check timed out or the connection failed. '
          + 'If you are signed in, tap Retry. If it keeps failing, sign in again.',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.userEmail]);

  useEffect(() => {
    void checkGate();
    return () => { gateRun.current++; }; // invalidate in-flight run on change/unmount
  }, [checkGate]);

  const localMode = gate?.mode === 'local-unconfigured';
  const locked = gate !== null && !localMode && !gate.admin;

  async function persist(path: string, body: unknown, method = 'POST') {
    if (!store.backendConfigured) return; // local mode: localStorage only
    try {
      const headers = await store.authHeaders();
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      const r = await fetch(path, {
        method, headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body), signal: ctrl.signal,
      }).finally(() => clearTimeout(timer));
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        setNotice(`Server save failed: ${j.error ?? r.status}. Local copy kept.`);
      }
    } catch {
      setNotice('Server save failed: request timed out or connection failed. Local copy kept.');
    }
  }

  if (!gate) return <p className="py-16 text-mute">Checking admin access…</p>;

  if (locked) {
    return (
      <div className="py-16 max-w-lg">
        <SectionTitle>Admin locked</SectionTitle>
        <p className="text-sm text-mute leading-relaxed">{gate.message}</p>
        <p className="text-sm text-mute mt-3">
          Admin access is checked on the server against the ADMIN_EMAILS allowlist.
          <a href="/login" className="text-gold hover:underline ml-1">Sign in</a> with an admin account to continue.
        </p>
        {gate.error && (
          <button onClick={() => void checkGate()} className={`${btnGhost} mt-5`}>Retry admin check</button>
        )}
      </div>
    );
  }

  return (
    <div className="py-10">
      <SectionTitle sub={localMode
        ? 'Local mode — no backend configured. Edits save to this browser only and are NOT protected. Configure Supabase + ADMIN_EMAILS to lock admin down (see README).'
        : `Signed in as admin. Edits save to Supabase.`}>
        Admin dashboard
      </SectionTitle>
      {notice && <p className="text-sm text-gold mb-4">{notice}</p>}
      <div className="flex flex-wrap gap-2 mb-8">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3.5 py-2 text-sm border rounded-sm ${tab === t ? 'bg-white text-black border-white' : 'border-line text-mute hover:text-white'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'Overview' && <Overview onViewMissing={() => { setMissingOnly(true); setTab('Manage Cards'); }} />}
      {tab === 'Manage Sets' && <ManageSets persist={persist} setNotice={setNotice} />}
      {tab === 'Add New Set' && <AddSet persist={persist} setNotice={setNotice} />}
      {tab === 'Manage Cards' && <ManageCards persist={persist} setNotice={setNotice} missingOnly={missingOnly} setMissingOnly={setMissingOnly} />}
      {tab === 'Pack Configurations' && <PackConfigs persist={persist} setNotice={setNotice} />}
      {tab === 'Pull Rates' && <PullRates />}
      {tab === 'Import History' && <ImportHistory />}
      {tab === 'Website Settings' && <SiteSettings />}
    </div>
  );
}

type Persist = (path: string, body: unknown, method?: string) => Promise<void>;

function Overview({ onViewMissing }: { onViewMissing: () => void }) {
  const { sets, openings, collection, imports } = useStore();
  const missingBySet = sets
    .map((s) => ({ name: s.name, n: s.cards.filter((c) => !c.image).length }))
    .filter((x) => x.n > 0);
  const missingTotal = missingBySet.reduce((n, x) => n + x.n, 0);
  const rows: [string, string | number][] = [
    ['Sets', sets.length],
    ['Published sets', sets.filter((s) => s.published).length],
    ['Total cards', sets.reduce((n, s) => n + s.cards.length, 0)],
    ['Packs opened (this browser/account)', openings.length],
    ['Unique cards collected', Object.keys(collection).length],
    ['Imports staged', imports.length],
  ];
  return (
    <dl className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {rows.slice(0, 3).map(([k, v]) => (
        <div key={k} className="border-t border-line pt-3">
          <dt className="text-xs text-mute uppercase tracking-widest">{k}</dt>
          <dd className="text-2xl font-semibold mt-1">{v}</dd>
        </div>
      ))}
      <button type="button" onClick={onViewMissing}
        className="border-t border-line pt-3 text-left group cursor-pointer"
        aria-label={`View all ${missingTotal} cards missing images`}>
        <dt className="text-xs text-mute uppercase tracking-widest group-hover:text-white transition-colors">
          Cards missing images <span className="text-gold normal-case tracking-normal">View →</span>
        </dt>
        <dd className="text-2xl font-semibold mt-1 group-hover:text-gold transition-colors">{missingTotal}</dd>
        {missingBySet.length > 0 && (
          <dd className="text-xs text-mute mt-1">
            {missingBySet.map((x) => `${x.name}: ${x.n}`).join(' · ')}
          </dd>
        )}
      </button>
      {rows.slice(3).map(([k, v]) => (
        <div key={k} className="border-t border-line pt-3">
          <dt className="text-xs text-mute uppercase tracking-widest">{k}</dt>
          <dd className="text-2xl font-semibold mt-1">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Set <option>s grouped by era, chronological within each era. */
function SetOptions({ sets }: { sets: SetT[] }) {
  return (
    <>
      {groupSetsByEra(sets).map(({ era, sets: eraSets }) => (
        <optgroup key={era} label={era}>
          {eraSets.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </optgroup>
      ))}
    </>
  );
}

function ManageSets({ persist, setNotice }: { persist: Persist; setNotice: (s: string) => void }) {
  const { sets, saveSet, deleteSet } = useStore();
  const [editing, setEditing] = useState<SetT | null>(null);
  return (
    <div className="space-y-8">
      <datalist id="era-options">
        {ERA_ORDER.map((e) => <option key={e} value={e} />)}
      </datalist>
      {groupSetsByEra(sets).map(({ era, sets: eraSets }) => (
        <section key={era}>
          <h3 className="text-base font-semibold tracking-tight">
            {era}{' '}
            <span className="text-xs font-normal text-mute">
              {eraSets.length} {eraSets.length === 1 ? 'set' : 'sets'}
            </span>
          </h3>
          <div className="space-y-4 mt-3">
            {eraSets.map((s) => (
              <div key={s.id} className="border border-line rounded-sm p-4">
                <div className="flex flex-wrap items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.packArt} alt="" className="w-10 rounded-[2px]" />
                  <div className="min-w-48">
                    <div className="font-medium">{s.name}</div>
                    <div className="text-xs text-mute">{s.id} · {eraOfSet(s)} · {s.cards.length} cards · {s.published ? 'Published' : 'Unpublished'}</div>
                  </div>
                  <div className="ml-auto flex gap-2">
                    <button className={btnGhost} onClick={() => setEditing({ ...s })}>Edit</button>
                    <button className={btnGhost} onClick={async () => {
                      const next = { ...s, published: !s.published };
                      saveSet(next); await persist('/api/admin/sets', { set: next });
                      setNotice(`${s.name} ${next.published ? 'published' : 'unpublished'}.`);
                    }}>{s.published ? 'Unpublish' : 'Publish'}</button>
                    <button className="border border-red-900 text-red-400 px-4 py-2 text-sm rounded-sm"
                      onClick={async () => {
                        if (!confirm(`Delete set "${s.name}" and its ${s.cards.length} cards?`)) return;
                        deleteSet(s.id); await persist('/api/admin/sets', { id: s.id }, 'DELETE');
                        setNotice(`${s.name} deleted.`);
                      }}>Delete</button>
                  </div>
                </div>
                {editing?.id === s.id && (
                  <form className="grid sm:grid-cols-2 gap-4 mt-5" onSubmit={async (e) => {
                    e.preventDefault(); saveSet(editing);
                    await persist('/api/admin/sets', { set: editing });
                    setEditing(null); setNotice('Set saved.');
                  }}>
                    <div><label className={label}>Name</label>
                      <input className={input} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
                    <div><label className={label}>Release date</label>
                      <input className={input} value={editing.releaseDate} onChange={(e) => setEditing({ ...editing, releaseDate: e.target.value })} /></div>
                    <div><label className={label}>Era (blank = derived)</label>
                      <input className={input} list="era-options" value={editing.era ?? ''} placeholder={eraOfSet(editing)}
                        onChange={(e) => setEditing({ ...editing, era: e.target.value || undefined })} /></div>
                    <div><label className={label}>Booster artwork URL / path</label>
                      <input className={input} value={editing.packArt} onChange={(e) => setEditing({ ...editing, packArt: e.target.value })} /></div>
                    <div><label className={label}>Gallery URL</label>
                      <input className={input} value={editing.galleryUrl} onChange={(e) => setEditing({ ...editing, galleryUrl: e.target.value })} /></div>
                    <div className="flex gap-2">
                      <button className={btn} type="submit">Save set</button>
                      <button className={btnGhost} type="button" onClick={() => setEditing(null)}>Cancel</button>
                    </div>
                  </form>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
function AddSet({ persist, setNotice }: { persist: Persist; setNotice: (s: string) => void }) {
  const { sets, saveSet, addImport, authHeaders } = useStore();
  const [url, setUrl] = useState('');
  const [csv, setCsv] = useState('');
  const [csvName, setCsvName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [staged, setStaged] = useState<Staged | null>(null);

  async function stage(body: Record<string, unknown>) {
    setBusy(true); setError(''); setStaged(null);
    try {
      const headers = await authHeaders();
      const r = await fetch('/api/admin/import', {
        method: 'POST', headers: { 'content-type': 'application/json', ...headers },
        body: JSON.stringify(body),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? `Import failed (${r.status})`);
      setStaged(j as Staged);
      addImport({
        id: `imp-${Date.now()}`, url: String(body.url ?? 'CSV upload'),
        setName: (j as Staged).set.name, status: 'staged for review',
        at: new Date().toISOString(), detail: `${(j as Staged).report.cardCount} cards discovered`,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed');
    } finally { setBusy(false); }
  }

  const duplicateSet = staged ? sets.some((s) => s.id === staged.set.id) : false;

  return (
    <div className="space-y-10 max-w-3xl">
      <section>
        <h3 className="font-medium mb-2">Import from official gallery URL</h3>
        <p className="text-sm text-mute mb-4">
          Paste a gallery URL like https://tcg.pokemon.com/en-us/galleries/30th-celebration/ — the importer
          identifies the set from the page, then pulls real card data and images from TCGdex. Nothing publishes
          until you review and approve it below.
        </p>
        <div className="flex gap-2">
          <input className={input} placeholder="https://tcg.pokemon.com/en-us/galleries/…" value={url}
            onChange={(e) => setUrl(e.target.value)} />
          <button className={`${btn} whitespace-nowrap`} disabled={busy || !url} onClick={() => stage({ url })}>
            {busy ? 'Importing…' : 'Import set'}
          </button>
        </div>
      </section>

      <section>
        <h3 className="font-medium mb-2">CSV fallback</h3>
        <p className="text-sm text-mute mb-3">Header: name,localId,rarity,types,image,illustrator (types separated by /)</p>
        <input className={`${input} mb-2`} placeholder="Set name" value={csvName} onChange={(e) => setCsvName(e.target.value)} />
        <textarea className={`${input} h-28 font-mono text-xs`} placeholder={'name,localId,rarity,types,image,illustrator\nPikachu,001,Common,Lightning,,'}
          value={csv} onChange={(e) => setCsv(e.target.value)} />
        <button className={`${btnGhost} mt-2`} disabled={busy || !csv}
          onClick={() => stage({ csv, setName: csvName || 'Imported set', setId: (csvName || 'imported-set').toLowerCase().replace(/[^a-z0-9]+/g, '-') })}>
          Stage CSV import
        </button>
      </section>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {staged && (
        <section className="border border-line rounded-sm p-5">
          <h3 className="font-medium text-lg">Import review — {staged.set.name}</h3>
          {duplicateSet && <p className="text-sm text-gold mt-2">A set with id “{staged.set.id}” already exists — publishing will replace it.</p>}
          <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-2 text-sm mt-4">
            <div>Cards discovered: <b>{staged.report.cardCount}</b></div>
            <div>Missing images: <b>{staged.report.missingImages.length}</b></div>
            <div>Missing rarity: <b>{staged.report.missingRarity.length}</b></div>
            <div>Duplicate records: <b>{staged.report.duplicates.length}</b></div>
            <div className="sm:col-span-2">Pack configuration: {staged.report.packConfigStatus}</div>
            <div className="sm:col-span-2">Odds: {staged.report.oddsStatus}</div>
            <div className="sm:col-span-2 text-mute">Source: {staged.report.sourceUrl}</div>
          </dl>
          {staged.report.notes.map((n) => <p key={n} className="text-xs text-mute mt-2">{n}</p>)}
          {staged.report.missingImages.length > 0 && (
            <p className="text-xs text-mute mt-2">Missing images: {staged.report.missingImages.slice(0, 12).join(', ')}
              {staged.report.missingImages.length > 12 ? ` …and ${staged.report.missingImages.length - 12} more` : ''}</p>
          )}
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 mt-5 max-h-72 overflow-y-auto">
            {staged.set.cards.slice(0, 64).map((c) => (
              <div key={c.id} className="text-[10px] text-mute">
                {c.image
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={c.imageLow ?? c.image} alt={c.name} loading="lazy" decoding="async" style={{ borderRadius: cardBorderRadius(c), aspectRatio: cardAspectRatio(c) }} className="block w-full object-contain bg-panel" />
                  : <div style={{ aspectRatio: cardAspectRatio(c) }} className="w-full bg-panel border border-line flex items-center justify-center text-center p-1">{c.name}</div>}
                #{c.localId} {c.name}
              </div>
            ))}
          </div>
          <div className="grid sm:grid-cols-2 gap-4 mt-5">
            <div><label className={label}>Set name</label>
              <input className={input} value={staged.set.name}
                onChange={(e) => setStaged({ ...staged, set: { ...staged.set, name: e.target.value } })} /></div>
            <div><label className={label}>Booster artwork path/URL</label>
              <input className={input} value={staged.set.packArt}
                onChange={(e) => setStaged({ ...staged, set: { ...staged.set, packArt: e.target.value } })} /></div>
          </div>
          <div className="flex gap-2 mt-5">
            <button className={btn} onClick={async () => {
              const published = { ...staged.set, published: true };
              saveSet(published);
              await persist('/api/admin/sets', { set: published });
              setStaged(null);
              setNotice(`${published.name} published. Configure its pack odds in Pack Configurations before promoting openings.`);
            }}>Publish set</button>
            <button className={btnGhost} onClick={async () => {
              saveSet({ ...staged.set, published: false });
              setStaged(null); setNotice('Saved as unpublished draft.');
            }}>Save as draft</button>
            <button className={btnGhost} onClick={() => setStaged(null)}>Discard</button>
          </div>
        </section>
      )}
    </div>
  );
}

function ManageCards({ persist, setNotice, missingOnly, setMissingOnly }: {
  persist: Persist; setNotice: (s: string) => void;
  missingOnly: boolean; setMissingOnly: (v: boolean) => void;
}) {
  const { sets, saveCard, deleteCard } = useStore();
  const [setId, setSetId] = useState(sets[0]?.id ?? '');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<CardT | null>(null);
  const [editingSetId, setEditingSetId] = useState('');
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const set = sets.find((s) => s.id === setId) ?? sets[0];
  if (!set) return <p className="text-mute text-sm">No sets yet.</p>;

  const matches = (c: CardT) =>
    c.name.toLowerCase().includes(query.toLowerCase()) || c.localId.includes(query);
  // Missing-images mode spans every set so the Overview count and this list
  // always agree; normal mode stays scoped to the selected set.
  const missingAll = sets.flatMap((s) =>
    s.cards.filter((c) => !c.image).map((c) => ({ card: c, setId: s.id, setName: s.name })));
  const rows = missingOnly
    ? missingAll.filter(({ card }) => matches(card))
    : set.cards.filter(matches).slice(0, 60).map((c) => ({ card: c, setId: set.id, setName: set.name }));

  async function addBasicEnergy() {
    const energy = basicEnergyCards(set.id).filter(
      (c) => !set.cards.some((x) => x.id === c.id));
    for (const card of energy) {
      saveCard(set.id, card);
      await persist('/api/admin/cards', { setId: set.id, card });
    }
    setNotice(`Added ${energy.length} Basic Energy cards to ${set.name} (typographic tiles — paste real image URLs to add artwork).`);
  }

  async function saveImageUrl(rowSetId: string, card: CardT) {
    const url = (imageUrls[card.id] ?? '').trim();
    if (!url) return;
    const next = { ...card, image: url, imageLow: url };
    saveCard(rowSetId, next);
    await persist('/api/admin/cards', { setId: rowSetId, card: next });
    setImageUrls((m) => ({ ...m, [card.id]: '' }));
    setNotice(`Image saved for ${card.name}.`);
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3 mb-5 items-center">
        <select className="bg-panel border border-line rounded-sm px-3 py-2 text-sm" value={set.id}
          disabled={missingOnly}
          onChange={(e) => setSetId(e.target.value)}>
          <SetOptions sets={sets} />
        </select>
        <input className={`${input} max-w-56`} placeholder="Search name or number" value={query}
          onChange={(e) => setQuery(e.target.value)} />
        <button type="button" aria-pressed={missingOnly}
          className={missingOnly
            ? 'bg-white text-black border border-white px-4 py-2 text-sm rounded-sm'
            : btnGhost}
          onClick={() => setMissingOnly(!missingOnly)}>
          Missing images only ({missingAll.length})
        </button>
        {!missingOnly && (
          <button className={btnGhost} onClick={() => {
            setEditingSetId(set.id);
            setEditing({
              id: `${set.id}-new-${Date.now()}`, localId: '', name: '', rarity: 'Common', slotRarity: 'Common',
              category: 'Pokemon', types: [], illustrator: null, hp: null, stage: null, image: null, imageLow: null,
            });
          }}>Add card</button>
        )}
        {!missingOnly && !hasBasicEnergy(set.cards) && (
          <button className={btnGhost} onClick={() => void addBasicEnergy()}>
            Add Basic Energy cards
          </button>
        )}
      </div>
      {!missingOnly && !hasBasicEnergy(set.cards) && (
        <p className="text-xs text-mute mb-4">
          {set.name} has no Basic Energy cards — an Energy slot in its pack config would come up empty.
          Add the 8 standard Basic Energy (typographic tiles, no fake artwork).
        </p>
      )}

      {missingOnly && (
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <p className="text-sm">
            <span className="font-semibold">{rows.length}</span>
            <span className="text-mute"> of {missingAll.length} cards without images, across all sets</span>
          </p>
          <button type="button" className="text-sm text-gold hover:underline"
            onClick={() => setMissingOnly(false)}>
            Clear filter — show all cards
          </button>
        </div>
      )}

      {editing && (
        <form className="grid sm:grid-cols-3 gap-4 border border-line rounded-sm p-5 mb-6" onSubmit={async (e) => {
          e.preventDefault();
          const targetSetId = editingSetId || set.id;
          saveCard(targetSetId, editing);
          await persist('/api/admin/cards', { setId: targetSetId, card: editing });
          setEditing(null); setNotice('Card saved.');
        }}>
          {([['name', 'Name'], ['localId', 'Card number'], ['slotRarity', 'Slot rarity'], ['rarity', 'Printed rarity'],
            ['image', 'Image URL'], ['illustrator', 'Illustrator']] as const).map(([key, lbl]) => (
            <div key={key}><label className={label}>{lbl}</label>
              <input className={input} value={(editing[key] as string | null) ?? ''}
                onChange={(e) => setEditing({ ...editing, [key]: e.target.value || null, imageLow: key === 'image' ? e.target.value || null : editing.imageLow })} /></div>
          ))}
          <div><label className={label}>Types (comma separated)</label>
            <input className={input} value={editing.types.join(', ')}
              onChange={(e) => setEditing({ ...editing, types: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} /></div>
          <div className="flex gap-2 items-end">
            <button className={btn} type="submit">Save card</button>
            <button className={btnGhost} type="button" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      )}

      {rows.length === 0 ? (
        <p className="text-sm text-mute py-8">
          {missingOnly
            ? 'No cards are missing images. Every card has one.'
            : 'No cards match that search.'}
        </p>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {rows.map(({ card: c, setId: rowSetId, setName }) => (
            <li key={`${rowSetId}-${c.id}`} className="py-3 text-sm">
              <div className="flex items-center gap-4">
                <div style={{ borderRadius: cardBorderRadius(c), aspectRatio: cardAspectRatio(c) }} className={`${isLandscapeCard(c) ? 'w-16' : 'w-11'} shrink-0 overflow-hidden bg-panel ring-1 ring-line`}>
                  <CardFace card={c} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-3">
                    <span className="text-mute">#{c.localId || '—'}</span>
                    <span className="font-medium">{c.name}</span>
                    <span className="text-mute">{c.rarity ?? c.slotRarity}</span>
                    {!c.image && <span className="text-gold text-xs">no image</span>}
                  </div>
                  <div className="text-xs text-mute mt-0.5">{setName}</div>
                </div>
                <span className="ml-auto flex gap-3 shrink-0">
                  <button className="text-mute hover:text-white"
                    onClick={() => { setEditingSetId(rowSetId); setEditing({ ...c }); }}>Edit</button>
                  <button className="text-red-400 hover:text-red-300" onClick={async () => {
                    if (!confirm(`Remove ${c.name} #${c.localId}?`)) return;
                    deleteCard(rowSetId, c.id);
                    await persist('/api/admin/cards', { id: c.id }, 'DELETE');
                    setNotice('Card removed.');
                  }}>Remove</button>
                </span>
              </div>
              {!c.image && (
                <form className="flex gap-2 mt-2.5 ml-[3.75rem]" onSubmit={(e) => {
                  e.preventDefault(); void saveImageUrl(rowSetId, c);
                }}>
                  <input className={`${input} flex-1 min-w-0`} type="url" inputMode="url"
                    placeholder="Paste real image URL…"
                    aria-label={`Image URL for ${c.name}`}
                    value={imageUrls[c.id] ?? ''}
                    onChange={(e) => setImageUrls((m) => ({ ...m, [c.id]: e.target.value }))} />
                  <button className={btnGhost} type="submit"
                    disabled={!(imageUrls[c.id] ?? '').trim()}>Save image</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      )}
      {!missingOnly && (
        <p className="text-xs text-mute mt-3">Showing {rows.length} of {set.cards.length} — search to narrow.</p>
      )}
    </div>
  );
}

function PackConfigs({ persist, setNotice }: { persist: Persist; setNotice: (s: string) => void }) {
  const { sets, configs, saveConfig } = useStore();
  const [setId, setSetId] = useState(sets[0]?.id ?? '');
  const set = sets.find((s) => s.id === setId) ?? sets[0];
  const initial = useMemo(
    () => (set ? configs[set.id] ?? SEED_PACK_CONFIGS[set.id] ?? { ...DEFAULT_PACK_CONFIG, setId: set.id } : DEFAULT_PACK_CONFIG),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setId]);
  const [cfg, setCfg] = useState<PackConfig>(initial);
  const [sim, setSim] = useState<string>('');
  useEffect(() => { setCfg(initial); setSim(''); }, [initial]);
  if (!set) return <p className="text-mute text-sm">No sets yet.</p>;
  const errors = validatePackConfig(cfg);

  // Non-blocking: warn when a god-pack rarity pool can't cover the
  // composition (usually a rarity-spelling mismatch) — the engine would
  // silently deal a normal pack instead.
  const poolCounts = new Map<string, number>();
  for (const c of set.cards) poolCounts.set(c.slotRarity, (poolCounts.get(c.slotRarity) ?? 0) + 1);
  const godWarnings: string[] = [];
  if ((cfg.godPack?.chancePercent ?? 0) > 0) {
    const needed = new Map<string, number>();
    for (const part of cfg.godPack!.composition) {
      if (part.rarity) needed.set(part.rarity, (needed.get(part.rarity) ?? 0) + (part.count || 0));
    }
    for (const [rarity, count] of needed) {
      const have = poolCounts.get(rarity) ?? 0;
      if (have < count) {
        godWarnings.push(
          `God pack needs ${count} × "${rarity}" but this set only has ${have} — god packs will never deal. ` +
          `Available rarities: ${[...poolCounts.keys()].sort().join(', ')}.`);
      }
    }
  }

  const god = cfg.godPack ?? { chancePercent: 0, composition: [] };
  const setGod = (patch: Partial<typeof god>) => setCfg({ ...cfg, godPack: { ...god, ...patch } });

  function runSim() {
    const rng = mulberry32(42);
    const N = 20000;
    const hits: Record<string, number> = {};
    let godPacks = 0;
    for (let i = 0; i < N; i++) {
      const rolled = rollPackDetailed(set, cfg, rng);
      if (rolled.godPack) godPacks++;
      for (const r of new Set(rolled.cards.map((c) => c.slotRarity))) hits[r] = (hits[r] ?? 0) + 1;
    }
    const lines = Object.entries(hits).sort((a, b) => b[1] - a[1])
      .map(([r, n]) => `${r}: ${((n / N) * 100).toFixed(2)}% of packs`);
    if (god.chancePercent > 0) {
      lines.push(`God packs: ${godPacks} in ${N.toLocaleString()} packs${godPacks > 0 ? ` (about 1 in ${Math.round(N / godPacks).toLocaleString()})` : ''}`);
    }
    setSim(lines.join('\n'));
  }

  return (
    <div className="max-w-3xl">
      <select className="bg-panel border border-line rounded-sm px-3 py-2 text-sm mb-5" value={set.id}
        onChange={(e) => setSetId(e.target.value)}>
        <SetOptions sets={sets} />
      </select>

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <div><label className={label}>Cards per pack</label>
          <input type="number" className={input} value={cfg.cardsPerPack}
            onChange={(e) => setCfg({ ...cfg, cardsPerPack: Number(e.target.value) })} /></div>
        <div><label className={label}>Odds status</label>
          <select className={input} value={cfg.oddsStatus}
            onChange={(e) => setCfg({ ...cfg, oddsStatus: e.target.value as PackConfig['oddsStatus'] })}>
            <option value="measured-estimate">Measured estimate</option>
            <option value="official">Official</option>
            <option value="unverified">Unverified</option>
          </select></div>
        <label className="flex items-end gap-2 text-sm pb-2">
          <input type="checkbox" checked={cfg.allowDuplicatesInPack}
            onChange={(e) => setCfg({ ...cfg, allowDuplicatesInPack: e.target.checked })} />
          Allow duplicates in pack
        </label>
      </div>

      {cfg.slots.map((slot, si) => (
        <div key={si} className="border border-line rounded-sm p-4 mb-3">
          <div className="flex gap-3 mb-3">
            <input className={`${input} max-w-56`} value={slot.name} aria-label="Slot name"
              onChange={(e) => setCfg({ ...cfg, slots: cfg.slots.map((s, i) => i === si ? { ...s, name: e.target.value } : s) })} />
            <input type="number" min={1} className={`${input} w-24`} value={slot.count} aria-label="Slot count"
              onChange={(e) => setCfg({ ...cfg, slots: cfg.slots.map((s, i) => i === si ? { ...s, count: Number(e.target.value) } : s) })} />
            <span className="text-sm text-mute self-center">
              sum {slot.outcomes.reduce((a, o) => a + o.weight, 0).toFixed(3)}%
            </span>
          </div>
          {slot.outcomes.map((o, oi) => (
            <div key={oi} className="flex gap-2 mb-2">
              <input className={input} value={o.rarity} aria-label="Rarity"
                onChange={(e) => setCfg({ ...cfg, slots: cfg.slots.map((s, i) => i === si
                  ? { ...s, outcomes: s.outcomes.map((x, j) => j === oi ? { ...x, rarity: e.target.value } : x) } : s) })} />
              <input type="number" step="0.001" className={`${input} w-32`} value={o.weight} aria-label="Weight %"
                onChange={(e) => setCfg({ ...cfg, slots: cfg.slots.map((s, i) => i === si
                  ? { ...s, outcomes: s.outcomes.map((x, j) => j === oi ? { ...x, weight: Number(e.target.value) } : x) } : s) })} />
              <button className="text-red-400 text-sm px-2" onClick={() => setCfg({
                ...cfg, slots: cfg.slots.map((s, i) => i === si
                  ? { ...s, outcomes: s.outcomes.filter((_, j) => j !== oi) } : s),
              })}>Remove</button>
            </div>
          ))}
          <button className="text-sm text-mute hover:text-white" onClick={() => setCfg({
            ...cfg, slots: cfg.slots.map((s, i) => i === si
              ? { ...s, outcomes: [...s.outcomes, { rarity: 'Common', weight: 0 }] } : s),
          })}>+ Add outcome</button>
        </div>
      ))}

      <div className="border border-line rounded-sm p-4 mb-3">
        <div className="flex flex-wrap items-end gap-3 mb-3">
          <div>
            <label className={label}>God pack chance %</label>
            <input type="number" step="0.001" min={0} max={100} className={`${input} w-36`} value={god.chancePercent}
              aria-label="God pack chance percent"
              onChange={(e) => setGod({ chancePercent: Number(e.target.value) })} />
          </div>
          <span className="text-sm text-mute pb-2">
            {god.chancePercent > 0
              ? `≈ 1 in ${Math.round(100 / god.chancePercent).toLocaleString()} packs`
              : 'Disabled — set a chance above 0 to enable'}
          </span>
        </div>
        <p className="text-xs text-mute mb-3">
          On a god pack, the composition below replaces the normal slots (a Basic Energy is still
          appended when the config has an energy-only slot). Cards are distinct, dealt in composition order.
        </p>
        {god.composition.map((part, pi) => (
          <div key={pi} className="flex gap-2 mb-2">
            <input className={input} value={part.rarity} aria-label="God pack rarity" placeholder="Rarity"
              onChange={(e) => setGod({
                composition: god.composition.map((x, j) => j === pi ? { ...x, rarity: e.target.value } : x),
              })} />
            <input type="number" min={1} step={1} className={`${input} w-28`} value={part.count} aria-label="God pack count"
              onChange={(e) => setGod({
                composition: god.composition.map((x, j) => j === pi ? { ...x, count: Number(e.target.value) } : x),
              })} />
            <button className="text-red-400 text-sm px-2" onClick={() => setGod({
              composition: god.composition.filter((_, j) => j !== pi),
            })}>Remove</button>
          </div>
        ))}
        <button className="text-sm text-mute hover:text-white" onClick={() => setGod({
          composition: [...god.composition, { rarity: 'Special Illustration Rare', count: 1 }],
        })}>+ Add composition row</button>
      </div>

      <div className="mb-5">
        <label className={label}>Odds source / disclosure</label>
        <textarea className={`${input} h-20`} value={cfg.oddsSource}
          onChange={(e) => setCfg({ ...cfg, oddsSource: e.target.value })} />
      </div>

      {godWarnings.length > 0 && (
        <ul className="text-sm text-amber-400 mb-4">{godWarnings.map((w) => <li key={w}>{w}</li>)}</ul>
      )}
      {errors.length > 0 && (
        <ul className="text-sm text-red-400 mb-4">{errors.map((e) => <li key={e}>{e}</li>)}</ul>
      )}
      <div className="flex gap-2">
        <button className={btn} disabled={errors.length > 0} onClick={async () => {
          saveConfig(cfg);
          await persist('/api/admin/config', { config: cfg });
          setNotice('Pack configuration saved — the public opening experience uses it immediately.');
        }}>Save configuration</button>
        <button className={btnGhost} disabled={errors.length > 0} onClick={runSim}>Preview: simulate 20,000 packs</button>
      </div>
      {sim && <pre className="text-sm bg-panel border border-line rounded-sm p-4 mt-5 whitespace-pre-wrap">{sim}</pre>}
    </div>
  );
}

function PullRates() {
  const { configs } = useStore();
  const cfg = configs['30th-celebration'] ?? DEFAULT_PACK_CONFIG;
  return (
    <div className="max-w-3xl">
      <p className="text-sm text-mute leading-relaxed mb-5">
        The Pokémon Company publishes no official odds. Rates below are measured per-pack estimates
        (TCGplayer Authentication Center, 3,000+ packs, 2026-09-24), except RGB Rare which is an
        estimate — none were found in the sample. Edit the underlying weights in Pack Configurations.
      </p>
      <table className="w-full text-sm">
        <thead><tr className="text-left text-mute text-xs uppercase tracking-widest">
          <th className="py-2 font-normal">Rarity</th><th className="font-normal">Per pack</th><th className="font-normal">About 1 in</th></tr></thead>
        <tbody>
          {Object.entries(MEASURED_RATES).map(([r, v]) => (
            <tr key={r} className="border-t border-line">
              <td className="py-2.5">{r}{r === 'RGB Rare' ? ' (estimate)' : ''}</td>
              <td>{v}%</td><td>{Math.round(100 / v).toLocaleString()} packs</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-mute mt-5">{cfg.oddsSource}</p>
    </div>
  );
}

function ImportHistory() {
  const { imports } = useStore();
  if (imports.length === 0) {
    return <p className="text-mute text-sm">No imports yet in this browser. Server-side import + audit history appears here once Supabase is configured (imports and admin_audit tables).</p>;
  }
  return (
    <ul className="divide-y divide-line border-y border-line">
      {imports.map((r) => (
        <li key={r.id} className="py-3 text-sm flex flex-wrap gap-x-4">
          <span className="text-mute">{new Date(r.at).toLocaleString()}</span>
          <span className="font-medium">{r.setName}</span>
          <span>{r.status}</span>
          <span className="text-mute">{r.detail} · {r.url}</span>
        </li>
      ))}
    </ul>
  );
}

function SiteSettings() {
  const { site, setSite, sets } = useStore();
  const [draft, setDraft] = useState(site);
  const [saved, setSaved] = useState(false);
  return (
    <form className="max-w-md space-y-4" onSubmit={(e) => { e.preventDefault(); setSite(draft); setSaved(true); }}>
      <div><label className={label}>Site name</label>
        <input className={input} value={draft.siteName} onChange={(e) => setDraft({ ...draft, siteName: e.target.value })} /></div>
      <div><label className={label}>Tagline</label>
        <input className={input} value={draft.tagline} onChange={(e) => setDraft({ ...draft, tagline: e.target.value })} /></div>
      <div><label className={label}>Featured set</label>
        <select className={input} value={draft.featuredSetId}
          onChange={(e) => setDraft({ ...draft, featuredSetId: e.target.value })}>
          <SetOptions sets={sets} />
        </select></div>
      <button className={btn} type="submit">Save settings</button>
      {saved && <p className="text-sm text-mute">Saved.</p>}
    </form>
  );
}
