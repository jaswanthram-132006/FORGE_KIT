import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, Search, ShieldCheck, Sparkles, X } from 'lucide-react';
import { CATEGORIES, getToolsByCategory, TOOLS } from '@/registry';
import type { Theme } from '@/hooks/useTheme';
import { useCommandPalette } from '@/context/CommandPaletteContext';
import { ForgeKitLogo } from './ForgeKitLogo';
import { DynamicIcon } from './DynamicIcon';
import { ThemeToggle } from './ThemeToggle';

interface AppLayoutProps {
  children: ReactNode;
  theme: Theme;
  onToggleTheme: () => void;
  favoriteCount: number;
}

export function AppLayout({
  children,
  theme,
  onToggleTheme,
  favoriteCount
}: AppLayoutProps) {
  const { openPalette } = useCommandPalette();
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileCategoriesOpen(false);
  }, [location.pathname]);

  const isMac =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform);

  return (
    <div className="fk-canvas">
      {/* Skip to main content link for keyboard & screen reader users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] glass-pill fk-active-surface px-4 py-2.5 min-h-[44px] inline-flex items-center text-sm font-semibold fk-text-primary"
      >
        Skip to main content
      </a>

      {/* Ambient Glass Glow Layer */}
      <div className="fk-blob-layer" aria-hidden="true">
        <div className="fk-blob fk-blob-one" />
        <div className="fk-blob fk-blob-two" />
        <div className="fk-blob fk-blob-three" />
      </div>

      {/* Mobile Top Glass Bar */}
      <header className="lg:hidden sticky top-0 z-30 px-3 pt-3">
        <div className="glass px-4 py-2.5 flex items-center justify-between gap-3">
          <Link to="/" aria-label="ForgeKit Home" className="rounded-xl">
            <ForgeKitLogo size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openPalette}
              aria-label="Search tools"
              className="glass-pill inline-flex items-center gap-2 px-3.5 min-h-[44px] text-xs font-semibold fk-text-primary"
            >
              <Search className="w-4 h-4 fk-icon-accent" />
              <span>Search</span>
            </button>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto max-w-[1440px] flex min-h-dvh">
        {/* Desktop Glass Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-72 xl:w-80 shrink-0 p-4 pr-0">
          <div className="glass sticky top-4 flex flex-col h-[calc(100dvh-2rem)] p-4">
            {/* Brand Header */}
            <Link
              to="/"
              className="px-2 py-2 rounded-2xl hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            >
              <ForgeKitLogo size="md" showTagline />
            </Link>

            {/* Ctrl+K Search Trigger */}
            <button
              type="button"
              onClick={openPalette}
              className="glass-input mt-4 w-full px-3.5 py-2.5 min-h-[44px] flex items-center justify-between text-sm fk-text-secondary hover:fk-text-primary"
            >
              <span className="inline-flex items-center gap-2.5">
                <Search className="w-4 h-4 fk-icon-accent" />
                <span>Quick search...</span>
              </span>
              <kbd className="glass-pill px-2 py-0.5 text-[11px] font-semibold">
                {isMac ? '⌘K' : 'Ctrl+K'}
              </kbd>
            </button>

            {/* Primary Navigation */}
            <nav aria-label="Primary navigation" className="mt-5 flex-1 overflow-y-auto space-y-1 pr-1">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `flex items-center justify-between px-3.5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 border ${
                    isActive
                      ? 'fk-active-surface font-semibold'
                      : 'border-transparent fk-text-secondary hover:bg-black/5 dark:hover:bg-white/5 hover:text-obsidian dark:hover:text-[#F5F5F5]'
                  }`
                }
              >
                <span className="inline-flex items-center gap-2.5">
                  <Home className="w-4 h-4 fk-icon-accent" />
                  <span>All Tools Home</span>
                </span>
                <span className="glass-pill px-2 py-0.5 text-[11px] font-semibold">
                  {TOOLS.length}
                </span>
              </NavLink>

              <div className="pt-4 pb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider fk-text-muted">
                Categories (7)
              </div>

              {CATEGORIES.map((category) => {
                const count = getToolsByCategory(category.id).length;
                return (
                  <NavLink
                    key={category.id}
                    to={`/category/${category.id}`}
                    className={({ isActive }) =>
                      `flex items-center justify-between px-3.5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 border ${
                        isActive
                          ? 'fk-active-surface font-semibold'
                          : 'border-transparent fk-text-secondary hover:bg-black/5 dark:hover:bg-white/5 hover:text-obsidian dark:hover:text-[#F5F5F5]'
                      }`
                    }
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <DynamicIcon
                        name={category.icon}
                        className="w-4 h-4 shrink-0 fk-icon-accent"
                      />
                      <span className="truncate">{category.shortName}</span>
                    </span>
                    <span className="glass-pill px-2 py-0.5 text-[11px] font-semibold shrink-0">
                      {count}
                    </span>
                  </NavLink>
                );
              })}
            </nav>

            {/* Sidebar Footer */}
            <div className="pt-3 mt-3 border-t fk-divider flex items-center justify-between gap-2">
              <div className="glass-pill px-3 py-1.5 text-xs font-medium fk-text-secondary inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 fk-icon-accent" />
                <span>{favoriteCount} pinned</span>
              </div>
              <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            </div>
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Desktop Top Navigation Bar */}
          <div className="hidden lg:block px-6 lg:px-8 pt-4">
            <header className="glass px-5 py-2.5 flex items-center justify-between gap-4">
              <div className="inline-flex items-center gap-2.5 text-xs font-medium fk-text-secondary">
                <ShieldCheck className="w-4 h-4 fk-icon-accent" />
                <span>{TOOLS.length} browser-forged utilities · Zero backend · Offline PWA</span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={openPalette}
                  className="glass-pill px-3.5 py-2 min-h-[44px] inline-flex items-center gap-2 text-xs font-semibold fk-text-primary"
                >
                  <Search className="w-3.5 h-3.5 fk-icon-accent" />
                  <span>Search Tools</span>
                  <kbd className="fk-badge-secondary px-1.5 py-0.5 text-[10px] font-semibold">
                    {isMac ? '⌘K' : 'Ctrl+K'}
                  </kbd>
                </button>
                <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
              </div>
            </header>
          </div>

          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 min-w-0 px-3 sm:px-6 lg:px-8 py-4 lg:py-6 pb-28 lg:pb-10 focus:outline-none"
          >
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Glass Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-3 inset-x-3 z-30"
      >
        <div className="glass px-2 py-1.5 flex items-center justify-around">
          <NavLink
            to="/"
            end
            aria-label="Home"
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 px-4 min-h-[44px] min-w-[68px] rounded-full text-[11px] font-medium transition-colors duration-300 border ${
                isActive
                  ? 'fk-active-surface font-semibold'
                  : 'border-transparent fk-text-secondary'
              }`
            }
          >
            <Home className="w-4 h-4" />
            <span>Home</span>
          </NavLink>

          <button
            type="button"
            onClick={() => setMobileCategoriesOpen(true)}
            aria-label="Browse tool categories"
            className={`flex flex-col items-center justify-center gap-0.5 px-4 min-h-[44px] min-w-[68px] rounded-full text-[11px] font-medium transition-colors duration-300 border ${
              location.pathname.startsWith('/category')
                ? 'fk-active-surface font-semibold'
                : 'border-transparent fk-text-secondary'
            }`}
          >
            <LayoutGrid className="w-4 h-4" />
            <span>Categories</span>
          </button>

          <button
            type="button"
            onClick={openPalette}
            aria-label="Search tools"
            className="flex flex-col items-center justify-center gap-0.5 px-4 min-h-[44px] min-w-[68px] rounded-full text-[11px] font-medium fk-text-secondary"
          >
            <Search className="w-4 h-4" />
            <span>Search</span>
          </button>
        </div>
      </nav>

      {/* Mobile Categories Glass Sheet */}
      {mobileCategoriesOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end justify-center p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Browse tool categories"
        >
          <button
            type="button"
            aria-label="Close categories"
            onClick={() => setMobileCategoriesOpen(false)}
            className="fixed inset-0 bg-black/45 backdrop-blur-sm"
          />
          <div className="glass-modal relative z-10 w-full max-w-lg p-4 max-h-[75vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-3 border-b fk-divider">
              <h2 className="font-display font-bold text-base fk-text-primary">
                Tool Categories
              </h2>
              <button
                type="button"
                onClick={() => setMobileCategoriesOpen(false)}
                aria-label="Close categories"
                className="glass-pill w-11 h-11 flex items-center justify-center fk-text-primary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {CATEGORIES.map((category) => {
                const count = getToolsByCategory(category.id).length;
                return (
                  <Link
                    key={category.id}
                    to={`/category/${category.id}`}
                    className="glass-interactive flex items-center justify-between p-3 rounded-2xl"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <DynamicIcon
                        name={category.icon}
                        className="w-4 h-4 fk-icon-accent"
                      />
                      <span className="text-sm font-medium fk-text-primary">
                        {category.shortName}
                      </span>
                    </span>
                    <span className="glass-pill px-2 py-0.5 text-xs font-semibold fk-text-secondary">
                      {count}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
