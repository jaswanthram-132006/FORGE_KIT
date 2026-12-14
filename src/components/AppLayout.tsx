import { useEffect, useState, type ReactNode } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { ArrowRight, Download, Home, LayoutGrid, Menu, Search, ShieldCheck, Sparkles, X } from 'lucide-react';
import { CATEGORIES, getToolsByCategory, TOOLS } from '@/registry';
import type { Theme } from '@/hooks/useTheme';
import { useCommandPalette } from '@/context/CommandPaletteContext';
import { useAppDownload } from '@/context/AppDownloadContext';
import { ForgeKitLogo } from './ForgeKitLogo';
import { DynamicIcon } from './DynamicIcon';
import { ThemeToggle } from './ThemeToggle';

interface AppLayoutProps {
  children: ReactNode;
  theme: Theme;
  onToggleTheme: () => void;
  favoriteCount: number;
}

const LANDING_NAV_ITEMS = [
  { label: 'Home', to: '/', end: true },
  { label: 'Converters', to: '/category/converters', end: false },
  { label: 'Calculators', to: '/category/calculators', end: false },
  { label: 'Developer', to: '/category/developer', end: false },
  { label: 'Image & PDF', to: '/category/image-pdf', end: false },
  { label: 'Text', to: '/category/text', end: false }
] as const;

export function AppLayout({
  children,
  theme,
  onToggleTheme,
  favoriteCount
}: AppLayoutProps) {
  const { openPalette } = useCommandPalette();
  const { openDownloadModal } = useAppDownload();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  const isHome = location.pathname === '/';

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  const isMac =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform);

  const renderNavLinks = () => (
    <>
      <NavLink
        to="/"
        end
        className={({ isActive }) =>
          `flex items-center justify-between px-3.5 py-2.5 min-h-[44px] rounded-full text-sm font-medium transition-all duration-300 border ${
            isActive
              ? 'fk-active-surface font-semibold'
              : 'border-transparent fk-text-secondary hover:bg-black/5 dark:hover:bg-white/5 hover:text-obsidian dark:hover:text-[#F5F5F5]'
          }`
        }
      >
        <span className="inline-flex items-center gap-2.5 min-w-0">
          <Home className="w-4 h-4 shrink-0 fk-icon-accent" />
          <span className="truncate">Workspace Home</span>
        </span>
        <span className="glass-pill px-2.5 py-0.5 text-[11px] font-semibold shrink-0">
          {TOOLS.length}
        </span>
      </NavLink>

      <div className="pt-4 pb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider fk-text-muted">
        Toolboxes (7)
      </div>

      {CATEGORIES.map((category) => {
        const count = getToolsByCategory(category.id).length;
        return (
          <NavLink
            key={category.id}
            to={`/category/${category.id}`}
            className={({ isActive }) =>
              `flex items-center justify-between px-3.5 py-2.5 min-h-[44px] rounded-full text-sm font-medium transition-all duration-300 border ${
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
            <span className="glass-pill px-2.5 py-0.5 text-[11px] font-semibold shrink-0">
              {count}
            </span>
          </NavLink>
        );
      })}
    </>
  );

  return (
    <div className="fk-canvas overflow-x-hidden">
      {/* Skip to main content link for keyboard & screen reader users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] glass-pill fk-active-surface px-4 py-2.5 min-h-[44px] inline-flex items-center text-sm font-semibold fk-text-primary"
      >
        Skip to main content
      </a>

      {/* Fixed Ambient Translucent Mesh & Light Blooms */}
      <div className="fk-blob-layer pointer-events-none fixed inset-0 -z-10" aria-hidden="true">
        <div className="fk-blob fk-blob-one" />
        <div className="fk-blob fk-blob-two" />
        <div className="fk-blob fk-blob-three" />
      </div>

      {isHome ? (
        /* Full-Bleed Editorial Landing Shell (No Left Sidebar on '/') */
        <div className="relative z-10 min-h-dvh flex flex-col">
          {/* Floating Centered Pill Navigation Bar */}
          <header className="sticky top-3 sm:top-5 z-30 px-3 sm:px-6">
            <div className="glass !rounded-full bg-white/25 dark:bg-zinc-900/30 backdrop-blur-2xl mx-auto max-w-5xl px-2.5 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-2">
              {/* Left: Mobile Drawer Trigger + Brand */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Open navigation menu"
                  aria-expanded={drawerOpen}
                  className="lg:hidden glass-pill w-10 h-10 flex items-center justify-center shrink-0 fk-text-primary"
                >
                  <Menu className="w-4 h-4 fk-icon-accent" />
                </button>
                <Link to="/" aria-label="ForgeKit Home" className="rounded-full shrink-0 pl-0.5">
                  <ForgeKitLogo size="sm" />
                </Link>
              </div>

              {/* Center: Horizontal Pill Nav Links (Desktop) */}
              <nav
                aria-label="Primary landing navigation"
                className="hidden lg:flex items-center gap-1"
              >
                {LANDING_NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `px-3.5 py-2 rounded-full text-xs font-medium transition-all duration-300 border ${
                        isActive
                          ? 'fk-active-surface font-semibold'
                          : 'border-transparent fk-text-secondary hover:fk-text-primary hover:bg-black/5 dark:hover:bg-white/5'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>

              {/* Right: Desktop Download App + Theme Toggle + Search CTA (compact icon on mobile) */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={openDownloadModal}
                  aria-label="Download Mobile App"
                  title="Download App / Android APK"
                  className="hidden sm:inline-flex glass-pill w-11 h-11 items-center justify-center shrink-0 fk-text-primary hover:fk-active-surface transition-all"
                >
                  <Download className="w-4 h-4 fk-icon-accent" />
                </button>
                <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
                <button
                  type="button"
                  onClick={openPalette}
                  aria-label="Open Quick Search command palette"
                  className="fk-btn-primary w-10 h-10 sm:w-auto sm:px-4 sm:py-2 sm:min-h-[44px] inline-flex items-center justify-center gap-1.5 text-xs font-semibold shrink-0"
                >
                  <Search className="w-4 h-4 sm:hidden" />
                  <span className="hidden sm:inline">Quick Search</span>
                  <ArrowRight className="hidden sm:inline w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </header>

          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 min-w-0 w-full px-3 sm:px-6 lg:px-8 pt-2 pb-10 sm:pb-12 focus:outline-none"
          >
            <div className="mx-auto w-full max-w-6xl">{children}</div>
          </main>

          <footer className="px-4 pb-8 pt-2 text-center text-xs fk-text-muted">
            Estimates for information only. Not financial, tax, legal or medical advice.
          </footer>
        </div>
      ) : (
        /* Workspace Shell (Persistent Sidebar on /category/*, /tool/*) */
        <>
          {/* Mobile & Tablet Sticky Compact Top Bar (< 1024px) */}
          <header className="lg:hidden sticky top-0 z-30 px-3 sm:px-6 pt-3">
            <div className="glass px-3 sm:px-4 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Open navigation menu"
                  aria-expanded={drawerOpen}
                  className="glass-pill w-11 h-11 flex items-center justify-center shrink-0 fk-text-primary"
                >
                  <Menu className="w-5 h-5 fk-icon-accent" />
                </button>

                <Link to="/" aria-label="ForgeKit Home" className="rounded-xl min-w-0">
                  <ForgeKitLogo size="sm" />
                </Link>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={openDownloadModal}
                  aria-label="Download Mobile App"
                  title="Download App / Android APK"
                  className="hidden sm:inline-flex glass-pill w-11 h-11 items-center justify-center shrink-0 fk-text-primary"
                >
                  <Download className="w-4 h-4 fk-icon-accent" />
                </button>
                <button
                  type="button"
                  onClick={openPalette}
                  aria-label="Search tools"
                  className="glass-pill inline-flex items-center justify-center gap-2 w-10 h-10 sm:w-auto sm:px-3.5 sm:min-h-[44px] text-xs font-semibold fk-text-primary"
                >
                  <Search className="w-4 h-4 fk-icon-accent shrink-0" />
                  <span className="hidden sm:inline">Search</span>
                </button>
                <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
              </div>
            </div>
          </header>

          <div className="relative z-10 mx-auto max-w-[1440px] w-full flex min-h-dvh">
            {/* Desktop & Laptop Persistent Glass Sidebar (1024px+) */}
            <aside className="hidden lg:flex lg:flex-col lg:w-[272px] xl:w-[296px] shrink-0 p-4 pr-0">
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
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <Search className="w-4 h-4 fk-icon-accent shrink-0" />
                    <span className="truncate">Quick search...</span>
                  </span>
                  <kbd className="glass-pill px-2 py-0.5 text-[11px] font-semibold shrink-0">
                    {isMac ? '⌘K' : 'Ctrl+K'}
                  </kbd>
                </button>

                {/* Primary Navigation */}
                <nav
                  aria-label="Primary navigation"
                  className="mt-5 flex-1 overflow-y-auto space-y-1 pr-1"
                >
                  {renderNavLinks()}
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
            <div className="flex-1 min-w-0 w-full flex flex-col">
              {/* Desktop Top Architectural Navigation Bar */}
              <div className="hidden lg:block px-6 xl:px-8 pt-4">
                <header className="glass px-5 py-2.5 flex items-center justify-between gap-4">
                  <div className="inline-flex items-center gap-2.5 text-xs font-medium fk-text-secondary min-w-0">
                    <ShieldCheck className="w-4 h-4 fk-icon-accent shrink-0" />
                    <span className="truncate">
                      {TOOLS.length} browser-forged utilities · 100% client-side · Offline PWA
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={openDownloadModal}
                      aria-label="Download Mobile App"
                      title="Download App / Android APK"
                      className="glass-pill w-11 h-11 flex items-center justify-center fk-text-primary hover:fk-active-surface transition-all"
                    >
                      <Download className="w-4 h-4 fk-icon-accent" />
                    </button>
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
                className="flex-1 min-w-0 w-full px-3 sm:px-6 xl:px-8 py-4 lg:py-6 pb-8 focus:outline-none"
              >
                <div className="mx-auto w-full max-w-[1120px]">{children}</div>
              </main>

              <footer className="px-4 sm:px-6 xl:px-8 pt-2 pb-24 sm:pb-8 text-center text-xs fk-text-muted">
                Estimates for information only. Not financial, tax, legal or medical advice.
              </footer>
            </div>
          </div>

          {/* Mobile Bottom Glass Tab Bar on Inner Tool Pages (320px–639px) */}
          <nav
            aria-label="Mobile navigation"
            className="sm:hidden fixed bottom-3 inset-x-3 z-30"
          >
            <div className="glass px-2 py-1.5 flex items-center justify-around gap-1">
              <NavLink
                to="/"
                end
                aria-label="Home"
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-0.5 px-4 min-h-[44px] min-w-[72px] rounded-full text-[11px] font-medium transition-colors duration-300 border ${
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
                onClick={() => setDrawerOpen(true)}
                aria-label="Open toolboxes drawer"
                className={`flex flex-col items-center justify-center gap-0.5 px-4 min-h-[44px] min-w-[72px] rounded-full text-[11px] font-medium transition-colors duration-300 border ${
                  location.pathname.startsWith('/category')
                    ? 'fk-active-surface font-semibold'
                    : 'border-transparent fk-text-secondary'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
                <span>Toolboxes</span>
              </button>

              <button
                type="button"
                onClick={openPalette}
                aria-label="Search tools"
                className="flex flex-col items-center justify-center gap-0.5 px-4 min-h-[44px] min-w-[72px] rounded-full text-[11px] font-medium fk-text-secondary"
              >
                <Search className="w-4 h-4" />
                <span>Search</span>
              </button>
            </div>
          </nav>
        </>
      )}

      {/* Collapsible Slide-Over Glass Navigation Drawer (Mobile & Tablet < 1024px) */}
      {drawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation drawer"
        >
          <button
            type="button"
            aria-label="Close navigation drawer"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/35 backdrop-blur-xl transition-opacity duration-300"
          />

          <aside className="glass-modal relative z-10 m-3 w-[calc(100vw-1.5rem)] max-w-[320px] h-[calc(100dvh-1.5rem)] flex flex-col p-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b fk-divider">
              <Link
                to="/"
                onClick={() => setDrawerOpen(false)}
                className="rounded-xl min-w-0"
              >
                <ForgeKitLogo size="sm" showTagline />
              </Link>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation drawer"
                className="glass-pill w-11 h-11 flex items-center justify-center shrink-0 fk-text-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                openPalette();
              }}
              className="glass-input mt-4 w-full px-3.5 py-2.5 min-h-[44px] flex items-center justify-between text-sm fk-text-secondary"
            >
              <span className="inline-flex items-center gap-2.5">
                <Search className="w-4 h-4 fk-icon-accent" />
                <span>Search {TOOLS.length} tools...</span>
              </span>
              <kbd className="glass-pill px-2 py-0.5 text-[11px] font-semibold">
                {isMac ? '⌘K' : 'Ctrl+K'}
              </kbd>
            </button>

            <nav aria-label="Drawer navigation" className="mt-4 flex-1 overflow-y-auto space-y-1 pr-1">
              {renderNavLinks()}
            </nav>

            <div className="pt-3 mt-3 border-t fk-divider space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  openDownloadModal();
                }}
                className="glass-pill w-full px-3.5 py-2.5 min-h-[44px] inline-flex items-center justify-center gap-2 text-xs font-semibold fk-text-primary hover:fk-active-surface transition-all"
              >
                <Download className="w-4 h-4 fk-icon-accent" />
                <span>Download App / Android APK</span>
              </button>

              <div className="flex items-center justify-between gap-2">
                <div className="glass-pill px-3 py-1.5 text-xs font-medium fk-text-secondary inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 fk-icon-accent" />
                  <span>{favoriteCount} pinned</span>
                </div>
                <ThemeToggle theme={theme} onToggle={onToggleTheme} />
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
