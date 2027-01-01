'use client';
import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from '@/lib/store';
import { RARITY_TIER, cardAspectRatio, cardBorderRadius, isLandscapeCard, type CardT } from '@/lib/types';

export function Nav() {
  const path = usePathname();
  const { site, userEmail, backendConfigured } = useStore();
  const links = [
    ['/', 'Home'], ['/open', 'Open'], ['/collection', 'Collection'],
    ['/stats', 'Statistics'], ['/settings', 'Settings'], ['/admin', 'Admin'],
  ] as const;
  return (
    <header className="border-b border-line sticky top-0 bg-ink/95 backdrop-blur z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-3 sm:gap-6 min-w-0">
        <Link href="/" className="font-semibold tracking-tight text-[15px] whitespace-nowrap">{site.siteName}</Link>
        <nav className="flex gap-1 sm:gap-2 text-sm overflow-x-auto min-w-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {links.map(([href, label]) => (
            <Link key={href} href={href}
              className={`whitespace-nowrap rounded-full px-2.5 py-1.5 transition-colors ${path === href ? 'bg-panel text-white' : 'text-mute hover:text-white'}`}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto shrink-0 text-sm whitespace-nowrap">
          {backendConfigured
            ? (userEmail
              ? <span className="text-mute hidden md:inline-block max-w-44 truncate align-middle">{userEmail}</span>
              : <Link href="/login" className="text-gold border border-gold/40 rounded-full px-3.5 py-1.5 hover:bg-gold/10 transition-colors">Sign in</Link>)
            : <span className="text-mute hidden sm:inline" title="Supabase env vars are not set; data is stored in this browser">Guest · local</span>}
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-line mt-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 text-xs text-mute leading-relaxed">
        Fan-made pack simulator. Not affiliated with Nintendo, Creatures Inc., GAME FREAK inc., or The Pokémon Company.
        Pokémon and Pokémon character names are trademarks of Nintendo. Card data via TCGdex; card images via TCGplayer.
        Pull rates are measured estimates from community pack openings — The Pokémon Company publishes no official odds.
      </div>
    </footer>
  );
}

const TIER_LABEL: Record<number, string> = {
  0: '', 1: 'Rare slot', 2: 'Double Rare', 3: 'Hit', 4: 'Special Illustration Rare', 5: 'Futuristic Rare', 6: 'RGB Rare',
};

export function CardFace({ card, owned, eager }: { card: CardT; owned?: boolean; eager?: boolean }) {
  // Primary image is TCGplayer's scan; imageLow holds TCGdex high.webp as
  // fallback. Measured 2026-12-31: TCGplayer _in_1000x1000 files are true
  // card aspect (431x600 / 660x920, card fills the frame, white only inside
  // the rounded corners), TCGdex high.webp is 600x825. object-contain in a
  // 63/88 container therefore shows the FULL card for both sources — cover
  // cropped the sides whenever a container deviated from card aspect.
  // Radius matches a real card (~4.8% of width) so white corners clip clean.
  const src = card.image ?? card.imageLow;
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={`${card.name} ${card.localId}`} draggable={false}
      style={{ borderRadius: cardBorderRadius(card) }}
      onError={(e) => { const el = e.currentTarget; if (card.imageLow && el.src !== card.imageLow) el.src = card.imageLow; }}
      className={`block w-full h-full object-contain ${owned === false ? 'grayscale opacity-40' : ''}`}
      loading={eager ? 'eager' : 'lazy'} decoding="async" />;
  }
  // No verified image in source data — typographic tile, never fake artwork.
  return (
    <div style={{ borderRadius: cardBorderRadius(card) }} className={`w-full h-full bg-panel border border-line flex flex-col items-center justify-center text-center p-3 ${owned === false ? 'opacity-50' : ''}`}>
      <div className="text-[10px] uppercase tracking-widest text-mute">{card.slotRarity}</div>
      <div className="mt-2 font-medium leading-tight">{card.name}</div>
      <div className="mt-1 text-xs text-mute">#{card.localId || '—'}</div>
      <div className="mt-3 text-[10px] text-mute">Image not in source data</div>
    </div>
  );
}

export function CardTile({ card, qty, owned, onClick }: {
  card: CardT; qty?: number; owned?: boolean; onClick?: () => void;
}) {
  const tier = RARITY_TIER[card.slotRarity] ?? 0;
  const landscape = isLandscapeCard(card);
  return (
    <button onClick={onClick} className={`text-left group w-full self-start ${landscape ? 'col-span-2' : ''}`}>
      <div style={{ borderRadius: cardBorderRadius(card), aspectRatio: cardAspectRatio(card) }} className="relative overflow-hidden bg-panel ring-1 ring-line group-hover:ring-neutral-500 transition">
        <CardFace card={card} owned={owned} />
        {qty !== undefined && qty > 0 && (
          <span className="absolute top-1.5 right-1.5 bg-black/80 text-white text-[11px] px-2 py-0.5 rounded-full">×{qty}</span>
        )}
        {tier >= 3 && <span className="absolute inset-0 foil-sheen pointer-events-none" />}
      </div>
      <div className="mt-1.5 text-[13px] leading-tight truncate">{card.name}</div>
      <div className="text-[11px] text-mute">#{card.localId || '—'} · {card.slotRarity}</div>
    </button>
  );
}

export function InspectModal({ card, qty, onClose }: { card: CardT; qty?: number; onClose: () => void }) {
  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [onClose]);
  const tier = RARITY_TIER[card.slotRarity] ?? 0;
  const landscape = isLandscapeCard(card);
  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4" onClick={onClose}>
      <div className={`flex flex-col ${landscape ? '' : 'sm:flex-row'} gap-6 items-center max-w-2xl`} onClick={(e) => e.stopPropagation()}>
        <div style={{ borderRadius: cardBorderRadius(card), aspectRatio: cardAspectRatio(card) }} className={`relative ${landscape ? 'w-[min(92vw,30rem)]' : 'w-60 sm:w-72'} overflow-hidden ring-1 ring-neutral-700 shadow-2xl`}>
          <CardFace card={card} eager />
          {tier >= 2 && <span className="absolute inset-0 foil-sheen pointer-events-none" />}
        </div>
        <div className="text-sm space-y-1.5 min-w-52">
          <div className="text-xl font-semibold">{card.name}</div>
          <div className="text-mute">#{card.localId || '—'} · {card.slotRarity}{TIER_LABEL[tier] && tier >= 3 ? ` · ${TIER_LABEL[tier]}` : ''}</div>
          {card.types.length > 0 && <div>Type: {card.types.join(' / ')}</div>}
          {card.hp && <div>HP: {card.hp}</div>}
          {card.stage && <div>Stage: {card.stage}</div>}
          {card.illustrator && <div>Illustrator: {card.illustrator}</div>}
          {qty !== undefined && <div>Owned: ×{qty}</div>}
          {!card.image && <div className="text-gold">No verified image in source data yet — add one in Admin → Manage Cards.</div>}
          <button onClick={onClose} className="mt-3 border border-line px-5 py-2 min-h-11 rounded-full hover:bg-panel active:scale-[.98] transition">Close</button>
        </div>
      </div>
    </div>
  );
}

/** The actual Pokémon card back (supplied by Chase), served from /public. Fills its 63:88 parent. */
export function CardBack({ className = '' }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/card-back.jpg" alt="Pokémon card back" draggable={false}
    className={`w-full h-full object-cover select-none ${className}`} />;
}

/** Chase's exact booster artwork (cropped margins only), served from /public. */
export function PackArt({ art, className }: { art: string; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={art} alt="30th Celebration booster pack" className={className} draggable={false} />;
}

export function SectionTitle({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-xl font-semibold tracking-tight">{children}</h2>
      {sub && <p className="text-sm text-mute mt-1">{sub}</p>}
    </div>
  );
}

export const btn = 'inline-flex items-center justify-center bg-white text-black text-sm font-medium px-6 py-2.5 min-h-11 rounded-full hover:bg-neutral-200 active:scale-[.98] transition disabled:opacity-40';
export const btnGhost = 'inline-flex items-center justify-center border border-line text-sm px-5 py-2.5 min-h-11 rounded-full hover:bg-panel hover:border-neutral-600 active:scale-[.98] transition disabled:opacity-40';
export const input = 'w-full bg-panel border border-line rounded-xl px-3.5 py-2.5 min-h-11 text-sm outline-none focus:border-neutral-500 transition-colors';
export const label = 'block text-xs uppercase tracking-widest text-mute mb-1.5';
