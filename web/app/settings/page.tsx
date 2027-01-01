'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { SectionTitle, btnGhost } from '@/components/ui';

export default function SettingsPage() {
  const { prefs, setPrefs, resetCollection, openings, backendConfigured, userEmail, signOut } = useStore();
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <div className="py-10 max-w-xl">
      <SectionTitle>Settings</SectionTitle>

      <div className="space-y-8">
        <section>
          <h3 className="font-medium mb-3">Sound</h3>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={prefs.sound}
              onChange={(e) => setPrefs({ ...prefs, sound: e.target.checked })} />
            Pack and reveal sound effects
          </label>
        </section>

        <section>
          <h3 className="font-medium mb-3">Opening</h3>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={!!prefs.hitStack}
              onChange={(e) => setPrefs({ ...prefs, hitStack: e.target.checked })} />
            Hit stack — only swipe through the last three slots, where hits land
          </label>
          <p className="text-xs text-mute mt-2">
            Skips commons, uncommons and Energy in the stack. Every card is still
            recorded and shown in the results. God packs show every hit card.
          </p>
        </section>

        <section>
          <h3 className="font-medium mb-3">Animation</h3>
          <div className="flex gap-2">
            {(['normal', 'fast', 'reduced'] as const).map((s) => (
              <button key={s} onClick={() => setPrefs({ ...prefs, animationSpeed: s })}
                className={`px-4 py-2 text-sm border rounded-sm capitalize ${prefs.animationSpeed === s ? 'bg-white text-black border-white' : 'border-line hover:bg-panel'}`}>
                {s}
              </button>
            ))}
          </div>
          <p className="text-xs text-mute mt-2">Reduced also respects your device&apos;s reduced-motion setting.</p>
        </section>

        <section>
          <h3 className="font-medium mb-3">Account</h3>
          {backendConfigured ? (
            userEmail ? (
              <div className="text-sm flex items-center gap-4">
                <span className="text-mute">Signed in as {userEmail}. Collection syncs to your account.</span>
                <button className={btnGhost} onClick={() => signOut()}>Sign out</button>
              </div>
            ) : (
              <p className="text-sm text-mute">
                Playing as guest — collection is stored in this browser.{' '}
                <Link href="/login" className="text-gold hover:underline">Sign in</Link> to sync across devices.
              </p>
            )
          ) : (
            <p className="text-sm text-mute">
              Guest mode: no backend is configured yet, so your collection and statistics are stored
              in this browser and survive refreshes here. Configure Supabase (see README) for accounts and sync.
            </p>
          )}
        </section>

        <section className="border-t border-line pt-8">
          <h3 className="font-medium mb-2">Reset collection</h3>
          <p className="text-sm text-mute mb-4">
            Deletes all {openings.length} opening{openings.length === 1 ? '' : 's'} and every collected card. This cannot be undone.
          </p>
          {!confirming ? (
            <button className="border border-red-900 text-red-400 px-5 py-2.5 text-sm rounded-sm hover:bg-red-950/40"
              onClick={() => setConfirming(true)}>Reset collection…</button>
          ) : (
            <div className="flex gap-3 items-center">
              <button className="bg-red-700 text-white px-5 py-2.5 text-sm rounded-sm hover:bg-red-600"
                onClick={() => { resetCollection(); setConfirming(false); setDone(true); }}>
                Yes, delete everything
              </button>
              <button className={btnGhost} onClick={() => setConfirming(false)}>Cancel</button>
            </div>
          )}
          {done && <p className="text-sm text-mute mt-3">Collection reset.</p>}
        </section>
      </div>
    </div>
  );
}
