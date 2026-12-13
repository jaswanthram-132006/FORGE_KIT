import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  Compass,
  Flame,
  Layers,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Zap
} from 'lucide-react';
import {
  CATEGORIES,
  getCategoryById,
  getPopularTools,
  getToolsByCategory,
  TOOLS
} from '@/registry';
import type { ToolDefinition } from '@/types/tool';
import { useSeoMeta } from '@/hooks/useSeoMeta';
import { useCommandPalette } from '@/context/CommandPaletteContext';
import { ForgeKitLogo } from '@/components/ForgeKitLogo';
import { DynamicIcon } from '@/components/DynamicIcon';
import { ToolCard } from '@/components/ToolCard';

interface HomePageProps {
  favoriteTools: ToolDefinition[];
  recentTools: ToolDefinition[];
  isFavorite: (toolId: string) => boolean;
  onToggleFavorite: (tool: ToolDefinition) => void;
  onClearRecents: () => void;
}

export function HomePage({
  favoriteTools,
  recentTools,
  isFavorite,
  onToggleFavorite,
  onClearRecents
}: HomePageProps) {
  const { openPalette } = useCommandPalette();
  const popularTools = getPopularTools(6);

  useSeoMeta({
    title: 'ForgeKit — 500+ tools, forged in your browser.',
    description: `${TOOLS.length}+ free utility tools that run 100% in your browser. Fast, private, offline-ready, with no backend.`,
    path: '/'
  });

  const isMac =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform);

  return (
    <div className="space-y-8 lg:space-y-10">
      {/* 1. Architectural Flagship Hero */}
      <section className="glass relative overflow-hidden p-5 sm:p-8 lg:p-11">
        {/* Subtle glassmorphic ambient depth layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-40 blur-3xl bg-[#B89B72]/25 dark:bg-[#39FF14]/15 transition-colors duration-300"
        />

        <div className="relative z-10 max-w-4xl space-y-6">
          {/* Live Capability Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="glass-pill fk-active-surface px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 fk-icon-accent shrink-0" />
              <span>{TOOLS.length}+ Live Tools</span>
            </span>
            <span className="fk-badge-secondary px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium">
              <ShieldCheck className="w-3.5 h-3.5 fk-icon-accent shrink-0" />
              <span>100% Client-Side</span>
            </span>
            <span className="fk-badge-secondary px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs font-medium">
              <Zap className="w-3.5 h-3.5 fk-icon-accent shrink-0" />
              <span>Offline PWA</span>
            </span>
          </div>

          {/* Brand & Headline */}
          <div className="space-y-3">
            <ForgeKitLogo size="lg" showTagline />
            <h1 className="font-display text-2xl sm:text-4xl lg:text-[42px] font-bold tracking-tight fk-text-primary leading-[1.15]">
              Every everyday converter, calculator &amp; dev studio{' '}
              <span className="fk-wordmark-accent">forged in your browser.</span>
            </h1>
            <p className="text-sm sm:text-base fk-text-secondary leading-relaxed max-w-2xl">
              Zero uploads, zero accounts, zero wait times. Open any workspace utility instantly or
              jump anywhere with{' '}
              <kbd className="glass-pill px-2 py-0.5 text-xs font-semibold">
                {isMac ? '⌘K' : 'Ctrl+K'}
              </kbd>
              .
            </p>
          </div>

          {/* Elevated Focal Search Dock + Starter CTA */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
            <button
              type="button"
              onClick={openPalette}
              className="glass-input flex-1 max-w-2xl px-4 sm:px-5 py-3.5 min-h-[52px] flex items-center justify-between gap-3 text-left group shadow-sm"
            >
              <span className="inline-flex items-center gap-3 min-w-0 text-sm sm:text-base fk-text-secondary group-hover:fk-text-primary transition-colors duration-200">
                <Search className="w-5 h-5 fk-icon-accent shrink-0" />
                <span className="truncate">
                  Search {TOOLS.length} tools (EMI, JSON, QR, PDF, Unit Converter)...
                </span>
              </span>
              <kbd className="glass-pill hidden sm:inline-flex px-2.5 py-1 text-xs font-semibold shrink-0">
                {isMac ? '⌘ K' : 'Ctrl + K'}
              </kbd>
            </button>

            <Link
              to={`/tool/${popularTools[0]?.slug ?? 'length-converter'}`}
              className="fk-btn-primary px-6 py-3.5 min-h-[52px] inline-flex items-center justify-center gap-2 text-sm shrink-0"
            >
              <span>Launch Tool</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Architectural Workspace Telemetry */}
          <div className="pt-5 border-t fk-divider grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <div className="font-display text-lg sm:text-xl font-bold fk-text-primary">
                {TOOLS.length}
              </div>
              <div className="text-xs fk-text-muted">Verified Utilities</div>
            </div>
            <div>
              <div className="font-display text-lg sm:text-xl font-bold fk-text-primary">
                {CATEGORIES.length}
              </div>
              <div className="text-xs fk-text-muted">Modular Toolboxes</div>
            </div>
            <div>
              <div className="font-display text-lg sm:text-xl font-bold fk-text-accent">
                0 ms
              </div>
              <div className="text-xs fk-text-muted">Server Roundtrip</div>
            </div>
            <div>
              <div className="font-display text-lg sm:text-xl font-bold fk-text-primary">
                100%
              </div>
              <div className="text-xs fk-text-muted">Local Browser Execution</div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Bento-Style Quick Workspace: Favorites & Recents */}
      <section aria-label="Quick workspace" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Pinned Favorites Bento Panel */}
        <div className="lg:col-span-6 glass p-5 sm:p-6 flex flex-col gap-4 min-w-0">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="favorites-heading"
              className="font-display text-lg font-bold fk-text-primary inline-flex items-center gap-2 min-w-0"
            >
              <Star className="w-5 h-5 fk-icon-accent shrink-0" />
              <span className="truncate">Pinned Favorites</span>
            </h2>
            <span className="glass-pill px-3 py-1 text-xs font-semibold fk-text-secondary shrink-0">
              {favoriteTools.length} pinned
            </span>
          </div>

          {favoriteTools.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {favoriteTools.slice(0, 4).map((tool) => {
                const cat = getCategoryById(tool.category);
                return (
                  <div
                    key={tool.id}
                    className="glass-interactive p-3.5 flex items-center justify-between gap-2.5 min-w-0"
                  >
                    <Link
                      to={`/tool/${tool.slug}`}
                      className="flex items-center gap-3 min-w-0 flex-1 min-h-[44px]"
                    >
                      <span className="glass-pill w-10 h-10 flex items-center justify-center shrink-0 fk-icon-accent">
                        <DynamicIcon name={tool.icon} className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-display text-sm font-semibold fk-text-primary truncate">
                          {tool.name}
                        </span>
                        <span className="block text-[11px] fk-text-muted truncate">
                          {cat?.shortName ?? tool.category}
                        </span>
                      </span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(tool)}
                      aria-label={`Unpin ${tool.name} from favorites`}
                      className="glass-pill fk-active-surface w-11 h-11 flex items-center justify-center shrink-0 fk-icon-accent"
                    >
                      <Star className="w-4 h-4 fill-current" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 rounded-2xl border border-dashed fk-divider p-5 flex flex-col justify-between gap-3">
              <p className="text-sm fk-text-secondary leading-relaxed">
                Pin any utility with <Star className="w-3.5 h-3.5 inline fk-icon-accent mx-0.5" />{' '}
                to build your personal single-click dock.
              </p>
              <div>
                <a
                  href="#popular-heading"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold fk-text-accent hover:underline min-h-[44px]"
                >
                  <span>Browse popular tools below</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          )}
        </div>

        {/* Recently Opened Bento Panel */}
        <div className="lg:col-span-6 glass p-5 sm:p-6 flex flex-col gap-4 min-w-0">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="recents-heading"
              className="font-display text-lg font-bold fk-text-primary inline-flex items-center gap-2 min-w-0"
            >
              <Clock className="w-5 h-5 fk-icon-accent shrink-0" />
              <span className="truncate">Recently Opened</span>
            </h2>
            {recentTools.length > 0 ? (
              <button
                type="button"
                onClick={onClearRecents}
                aria-label="Clear recently used tools"
                className="glass-pill px-3.5 min-h-[44px] text-xs font-medium fk-text-secondary inline-flex items-center gap-1.5 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            ) : (
              <span className="glass-pill px-3 py-1 text-xs font-semibold fk-text-secondary shrink-0">
                0 recent
              </span>
            )}
          </div>

          {recentTools.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {recentTools.slice(0, 4).map((tool) => {
                const cat = getCategoryById(tool.category);
                return (
                  <Link
                    key={tool.id}
                    to={`/tool/${tool.slug}`}
                    className="glass-interactive p-3.5 flex items-center justify-between gap-2.5 min-w-0 min-h-[44px] group"
                  >
                    <span className="flex items-center gap-3 min-w-0 flex-1">
                      <span className="glass-pill w-10 h-10 flex items-center justify-center shrink-0 fk-icon-accent">
                        <DynamicIcon name={tool.icon} className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block font-display text-sm font-semibold fk-text-primary truncate">
                          {tool.name}
                        </span>
                        <span className="block text-[11px] fk-text-muted truncate">
                          {cat?.shortName ?? tool.category}
                        </span>
                      </span>
                    </span>
                    <ArrowUpRight className="w-4 h-4 fk-text-accent shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="flex-1 rounded-2xl border border-dashed fk-divider p-5 flex flex-col justify-between gap-3">
              <p className="text-sm fk-text-secondary leading-relaxed">
                Tools you launch appear here automatically so you can resume your workflow in one tap.
              </p>
              <div>
                <button
                  type="button"
                  onClick={openPalette}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold fk-text-accent hover:underline min-h-[44px]"
                >
                  <span>Jump to any tool</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3. Interactive Category Showcase (7 Toolboxes + All-Tools Action Tile) */}
      <section aria-labelledby="categories-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="categories-heading"
              className="font-display text-xl sm:text-2xl font-bold fk-text-primary inline-flex items-center gap-2"
            >
              <Layers className="w-5 h-5 fk-icon-accent shrink-0" />
              <span>Explore Toolboxes</span>
            </h2>
            <p className="text-xs sm:text-sm fk-text-secondary">
              7 curated categories spanning conversion, finance, writing, dev codecs, media, CSS &amp;
              daily planning.
            </p>
          </div>
          <span className="fk-badge-secondary px-3 py-1 text-xs font-semibold shrink-0">
            {TOOLS.length} total tools
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {CATEGORIES.map((category) => {
            const count = getToolsByCategory(category.id).length;
            return (
              <Link
                key={category.id}
                to={`/category/${category.id}`}
                className="glass-interactive group p-5 flex flex-col justify-between gap-4 min-w-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="glass-pill w-11 h-11 flex items-center justify-center shrink-0 fk-icon-accent transition-transform duration-300 group-hover:scale-105">
                    <DynamicIcon name={category.icon} className="w-5 h-5" />
                  </div>
                  <span className="fk-badge-secondary px-2.5 py-0.5 text-xs font-semibold shrink-0">
                    {count} {count === 1 ? 'tool' : 'tools'}
                  </span>
                </div>

                <div className="min-w-0">
                  <h3 className="font-display font-bold text-base fk-text-primary group-hover:text-[#8A6F47] dark:group-hover:text-[#39FF14] transition-colors duration-200 truncate">
                    {category.name}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm fk-text-secondary leading-relaxed line-clamp-2">
                    {category.description}
                  </p>
                </div>

                <div className="inline-flex items-center gap-1.5 text-xs font-semibold fk-text-accent">
                  <span>Open toolbox</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}

          {/* 8th Balanced Bento Action Tile */}
          <button
            type="button"
            onClick={openPalette}
            className="glass-interactive fk-active-surface group p-5 flex flex-col justify-between gap-4 text-left min-w-0"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="glass-pill w-11 h-11 flex items-center justify-center shrink-0 fk-icon-accent">
                <Compass className="w-5 h-5" />
              </div>
              <kbd className="glass-pill px-2.5 py-0.5 text-xs font-semibold shrink-0">
                {isMac ? '⌘K' : 'Ctrl+K'}
              </kbd>
            </div>

            <div>
              <h3 className="font-display font-bold text-base fk-text-primary">
                Find Any Tool Instantly
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm fk-text-secondary leading-relaxed">
                Fuzzy-search all {TOOLS.length} utilities by name, unit pair, tag, or alias.
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-semibold fk-text-accent">
              <span>Open command search</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </div>
          </button>
        </div>
      </section>

      {/* 4. Featured / Popular Tools */}
      <section aria-labelledby="popular-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="popular-heading"
              className="font-display text-xl sm:text-2xl font-bold fk-text-primary inline-flex items-center gap-2"
            >
              <Flame className="w-5 h-5 fk-icon-accent shrink-0" />
              <span>Featured &amp; Popular Tools</span>
            </h2>
            <p className="text-xs sm:text-sm fk-text-secondary">
              High-frequency utilities ready for immediate execution.
            </p>
          </div>
          <button
            type="button"
            onClick={openPalette}
            className="glass-pill px-4 min-h-[44px] inline-flex items-center gap-2 text-xs font-semibold fk-text-primary shrink-0"
          >
            <Search className="w-3.5 h-3.5 fk-icon-accent" />
            <span>Browse all {TOOLS.length}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {popularTools.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              isFavorite={isFavorite(tool.id)}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
