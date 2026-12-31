import type { Metadata } from 'next';
import './globals.css';
import { StoreProvider } from '@/lib/store';
import { Nav, Footer } from '@/components/ui';

export const metadata: Metadata = {
  title: 'Pack Opener — Pokémon TCG',
  description: 'Open digital Pokémon TCG booster packs with real cards and measured pull rates.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <Nav />
          <main className="max-w-6xl mx-auto px-4 sm:px-6 min-h-[70vh]">{children}</main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
