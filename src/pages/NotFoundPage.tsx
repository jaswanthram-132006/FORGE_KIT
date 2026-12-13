import { Link } from 'react-router-dom';
import { Home, Search } from 'lucide-react';
import { useSeoMeta } from '@/hooks/useSeoMeta';
import { useCommandPalette } from '@/context/CommandPaletteContext';
import { ForgeKitLogo } from '@/components/ForgeKitLogo';

export function NotFoundPage() {
  const { openPalette } = useCommandPalette();

  useSeoMeta({
    title: 'Page Not Found – ForgeKit',
    description: 'The requested ForgeKit utility tool or page could not be found.'
  });

  return (
    <div className="min-h-[70vh] flex items-center justify-center">
      <section className="glass max-w-lg w-full p-8 sm:p-10 text-center space-y-5">
        <div className="flex justify-center">
          <ForgeKitLogo size="md" showWordmark={false} />
        </div>

        <div className="space-y-2">
          <p className="font-display text-5xl font-bold fk-wordmark-accent">404</p>
          <h1 className="font-display text-2xl font-bold fk-text-primary">
            Tool or page not found
          </h1>
          <p className="text-sm fk-text-secondary leading-relaxed">
            The utility you&apos;re looking for isn&apos;t forged at this URL yet. Jump back home or
            press <kbd className="glass-pill px-2 py-0.5 text-xs font-semibold">Ctrl+K</kbd> to
            search available tools.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            to="/"
            className="fk-btn-primary px-5 py-2.5 min-h-[44px] inline-flex items-center gap-2 text-sm"
          >
            <Home className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
          <button
            type="button"
            onClick={openPalette}
            className="glass-pill px-5 py-2.5 min-h-[44px] inline-flex items-center gap-2 text-sm font-medium fk-text-primary"
          >
            <Search className="w-4 h-4 fk-icon-accent" />
            <span>Search Tools</span>
          </button>
        </div>
      </section>
    </div>
  );
}
