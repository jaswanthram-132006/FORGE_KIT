import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Clock,
  Command,
  Compass,
  Download,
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
  ALL_TOOLS,
  CATEGORIES,
  getCategoryById,
  getPopularTools,
  getToolsByCategory
} from '@/registry';
import type { ToolDefinition } from '@/types/tool';
import { useSeoMeta } from '@/hooks/useSeoMeta';
import { useCommandPalette } from '@/context/CommandPaletteContext';
import { useAppDownload } from '@/context/AppDownloadContext';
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
  const { openDownloadModal } = useAppDownload();
  const popularTools = getPopularTools(6);

  useSeoMeta({
    title: `ForgeKit — ${ALL_TOOLS.length} tools, forged in your browser.`,
    description: `${ALL_TOOLS.length} free utility tools that run 100% in your browser. Fast, private, offline-ready, with no backend.`,
    path: '/'
  });

  const isMac =
    typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform);

  const dockItems = [
    {
      id: 'converters',
      title: 'Converters',
      subtitle: `${getToolsByCategory('converters').length} unit, data & currency tools`,
      icon: 'ArrowLeftRight',
      borderClass: 'border-b sm:border-r lg:border-b-0'
    },
    {
      id: 'calculators',
      title: 'Calculators',
      subtitle: `${getToolsByCategory('calculators').length} math, EMI & science formulas`,
      icon: 'Calculator',
      borderClass: 'border-b lg:border-b-0 lg:border-r'
    },
    {
      id: 'developer',
      title: 'Developer Utilities',
      subtitle: `${getToolsByCategory('developer').length} JSON, regex, JWT & hash tools`,
      icon: 'Code2',
      borderClass: 'border-b sm:border-b-0 sm:border-r'
    },
    {
      id: 'image-pdf',
      title: 'Image & PDF',
      subtitle: `${getToolsByCategory('image-pdf').length} local compress, resize & QR tools`,
      icon: 'Image',
      borderClass: ''
    }
  ] as const;

  return (
    <div className="space-y-14 sm:space-y-16">
      {/* Above the Fold: Centered Editorial Hero + Floating Bottom 4-Card Dock */}
      <section className="relative min-h-[calc(100dvh-6.25rem)] flex flex-col justify-between gap-8 lg:gap-10 pt-6 sm:pt-10 pb-2">
        {/* Atmospheric Centered Radial Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[320px] sm:w-[560px] h-[280px] sm:h-[420px] rounded-full blur-3xl opacity-60 bg-[#B89B72]/25 dark:bg-emerald-500/15 transition-colors duration-300"
        />

        {/* Centered Editorial Hero */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center max-w-4xl mx-auto px-1 space-y-6 sm:space-y-7">
          {/* Top Status Pill */}
          <div className="glass-pill px-3.5 sm:px-4 py-1.5 inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 max-w-full text-[11px] sm:text-xs font-semibold fk-text-secondary">
            <span className="fk-icon-accent" aria-hidden="true">
              ✦
            </span>
            <span aria-hidden="true">•</span>
            <span>100% Client-Side</span>
            <span aria-hidden="true">•</span>
            <span>{ALL_TOOLS.length} Offline Browser Tools</span>
          </div>

          {/* Two-Line Editorial Serif Headline */}
          <h1 className="font-serif tracking-tight leading-[1.08] text-3xl sm:text-5xl md:text-6xl lg:text-[68px]">
            <span className="block font-bold fk-text-primary">Forge your workflow.</span>
            <span className="block italic font-semibold fk-wordmark-accent mt-1">
              Build without limits.
            </span>
          </h1>

          {/* Centered Subtitle */}
          <p className="max-w-xl mx-auto text-sm sm:text-base lg:text-lg fk-text-secondary leading-relaxed">
            ForgeKit packs {ALL_TOOLS.length} developer, math, image, PDF, and text utilities into
            one lightning-fast workspace—100% locally in your browser.
          </p>

          {/* Dual Pill CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 w-full sm:w-auto pt-1">
            <button
              type="button"
              onClick={openPalette}
              className="fk-btn-primary w-full sm:w-auto px-7 py-3.5 min-h-[48px] inline-flex items-center justify-center gap-2 text-sm font-semibold"
            >
              <span>Launch Tool Search</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <a
              href="#categories-heading"
              className="glass-pill w-full sm:w-auto px-7 py-3.5 min-h-[48px] inline-flex items-center justify-center gap-2 text-sm font-semibold fk-text-primary"
            >
              <span>Explore All Categories</span>
            </a>

            <button
              type="button"
              onClick={openDownloadModal}
              className="glass-pill w-full sm:w-auto px-6 py-3.5 min-h-[48px] inline-flex items-center justify-center gap-2 text-sm font-semibold fk-text-primary hover:fk-active-surface transition-all"
            >
              <Download className="w-4 h-4 fk-icon-accent" />
              <span>Download App</span>
            </button>
          </div>

          {/* Micro-Feature Strip */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs font-medium fk-text-muted pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 fk-icon-accent" />
              <span>{ALL_TOOLS.length} Live Tools</span>
            </span>
            <span aria-hidden="true">•</span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 fk-icon-accent" />
              <span>Zero Server Uploads</span>
            </span>
            <span aria-hidden="true">•</span>
            <span className="inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 fk-icon-accent" />
              <span>Offline PWA Ready</span>
            </span>
            <span aria-hidden="true">•</span>
            <span className="inline-flex items-center gap-1.5">
              <Command className="w-3.5 h-3.5 fk-icon-accent" />
              <span>Instant {isMac ? '⌘K' : 'Ctrl+K'} Search</span>
            </span>
          </div>
        </div>

        {/* Floating Bottom 4-Card Quick-Launch Dock */}
        <div
          aria-label="Quick launch categories"
          className="relative z-10 glass rounded-2xl mx-auto w-full max-w-5xl overflow-hidden"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {dockItems.map((item) => (
              <Link
                key={item.id}
                to={`/category/${item.id}`}
                className={`group p-4 sm:p-5 min-h-[44px] flex items-center justify-between gap-3 hover:bg-black/5 dark:hover:bg-white/5 transition-colors duration-200 fk-divider ${item.borderClass}`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="glass-pill w-9 h-9 rounded-xl flex items-center justify-center shrink-0 fk-icon-accent mt-0.5">
                    <DynamicIcon name={item.icon} className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm fk-text-primary group-hover:text-[#8A6F47] dark:group-hover:text-[#39FF14] transition-colors truncate">
                      {item.title}
                    </div>
                    <p className="text-xs fk-text-muted mt-0.5 line-clamp-1">
                      {item.subtitle}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 fk-text-accent shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Below the Fold: Bento Quick Workspace (Pinned Favorites & Recents) */}
      <section aria-label="Quick workspace" className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Pinned Favorites */}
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

        {/* Recently Opened */}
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
                Tools you launch appear here automatically so you can resume your workflow in one
                tap.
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

      {/* All 7 Categories Bento Grid */}
      <section aria-labelledby="categories-heading" className="space-y-4 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2
              id="categories-heading"
              className="font-display text-xl sm:text-2xl font-bold fk-text-primary inline-flex items-center gap-2"
            >
              <Layers className="w-5 h-5 fk-icon-accent shrink-0" />
              <span>All 7 Categories</span>
            </h2>
            <p className="text-xs sm:text-sm fk-text-secondary">
              Every browser toolbox spanning conversion, finance, writing, dev codecs, media, CSS
              &amp; daily planning.
            </p>
          </div>
          <span className="fk-badge-secondary px-3 py-1 text-xs font-semibold shrink-0">
            {ALL_TOOLS.length} total tools
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
                Fuzzy-search all {ALL_TOOLS.length} utilities by name, unit pair, tag, or alias.
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-semibold fk-text-accent">
              <span>Open command search</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
            </div>
          </button>
        </div>
      </section>

      {/* Popular Tools Grid */}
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
            <span>Browse all {ALL_TOOLS.length}</span>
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
