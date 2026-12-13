import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Flame, Search, ShieldCheck, Sparkles, Star, Trash2, Zap } from 'lucide-react';
import { CATEGORIES, getPopularTools, getToolsByCategory, TOOLS } from '@/registry';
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
    <div className="space-y-8">
      {/* Hero Glass Section */}
      <section className="glass relative overflow-hidden p-6 sm:p-10">
        <div className="max-w-3xl space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="glass-pill fk-active-surface px-3 py-1 inline-flex items-center gap-1.5 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 fk-icon-accent" />
              <span>{TOOLS.length} Live Tools</span>
            </span>
            <span className="fk-badge-secondary px-3 py-1 inline-flex items-center gap-1.5 text-xs font-medium">
              <ShieldCheck className="w-3.5 h-3.5 fk-icon-accent" />
              <span>100% Browser · Zero Backend</span>
            </span>
            <span className="fk-badge-secondary px-3 py-1 inline-flex items-center gap-1.5 text-xs font-medium">
              <Zap className="w-3.5 h-3.5 fk-icon-accent" />
              <span>Offline PWA Ready</span>
            </span>
          </div>

          <ForgeKitLogo size="lg" showTagline />

          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight fk-text-primary leading-tight">
            Everyday developer, math, media &amp; text utilities{' '}
            <span className="fk-wordmark-accent">forged right in your browser.</span>
          </h1>

          <p className="text-sm sm:text-base fk-text-secondary leading-relaxed max-w-2xl">
            No uploads, no tracking, no waiting on servers. Press{' '}
            <kbd className="glass-pill px-2 py-0.5 text-xs font-semibold">
              {isMac ? '⌘K' : 'Ctrl+K'}
            </kbd>{' '}
            anywhere to jump straight to any tool.
          </p>

          {/* Hero Search Trigger + Primary CTA */}
          <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={openPalette}
              className="glass-input flex-1 max-w-xl px-4 py-3.5 min-h-[48px] flex items-center justify-between gap-3 text-left group"
            >
              <span className="inline-flex items-center gap-3 text-sm sm:text-base fk-text-secondary group-hover:fk-text-primary">
                <Search className="w-5 h-5 fk-icon-accent shrink-0" />
                <span>Search tools (e.g. Length Converter, EMI Calculator)...</span>
              </span>
              <kbd className="glass-pill hidden sm:inline-flex px-2.5 py-1 text-xs font-semibold shrink-0">
                {isMac ? '⌘ K' : 'Ctrl + K'}
              </kbd>
            </button>

            <Link
              to={`/tool/${popularTools[0]?.slug ?? 'length-converter'}`}
              className="fk-btn-primary px-6 py-3.5 min-h-[48px] inline-flex items-center justify-center gap-2 text-sm"
            >
              <span>Try Starter Tool</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Favorites & Recents Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Favorites */}
        <section aria-labelledby="favorites-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="favorites-heading"
              className="font-display text-lg font-bold fk-text-primary inline-flex items-center gap-2"
            >
              <Star className="w-5 h-5 fk-icon-accent" />
              <span>Pinned Favorites</span>
            </h2>
            <span className="glass-pill px-2.5 py-0.5 text-xs font-semibold fk-text-secondary">
              {favoriteTools.length}
            </span>
          </div>

          {favoriteTools.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {favoriteTools.map((tool) => (
                <ToolCard
                  key={tool.id}
                  tool={tool}
                  isFavorite={isFavorite(tool.id)}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
          ) : (
            <div className="glass p-5 text-sm fk-text-secondary">
              Pin any tool with the <Star className="w-3.5 h-3.5 inline fk-icon-accent mx-0.5" />{' '}
              button to keep your most-used utilities right here.
            </div>
          )}
        </section>

        {/* Recents */}
        <section aria-labelledby="recents-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2
              id="recents-heading"
              className="font-display text-lg font-bold fk-text-primary inline-flex items-center gap-2"
            >
              <Clock className="w-5 h-5 fk-icon-accent" />
              <span>Recently Opened</span>
            </h2>
            {recentTools.length > 0 && (
              <button
                type="button"
                onClick={onClearRecents}
                aria-label="Clear recently used tools"
                className="glass-pill px-3 py-1.5 text-xs font-medium fk-text-secondary inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Recents</span>
              </button>
            )}
          </div>

          {recentTools.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recentTools.map((tool) => (
                <ToolCard
                  key={tool.id}
                  tool={tool}
                  isFavorite={isFavorite(tool.id)}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
          ) : (
            <div className="glass p-5 text-sm fk-text-secondary">
              Tools you visit will appear here automatically for quick one-click return.
            </div>
          )}
        </section>
      </div>

      {/* 7-Category Glass Grid */}
      <section aria-labelledby="categories-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2
              id="categories-heading"
              className="font-display text-xl font-bold fk-text-primary"
            >
              Browse by Category
            </h2>
            <p className="text-xs sm:text-sm fk-text-secondary">
              7 core toolboxes powered by {TOOLS.length} client-side browser utilities.
            </p>
          </div>
          <span className="glass-pill px-3 py-1 text-xs font-semibold fk-text-primary">
            {TOOLS.length} live
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {CATEGORIES.map((category) => {
            const count = getToolsByCategory(category.id).length;
            return (
              <Link
                key={category.id}
                to={`/category/${category.id}`}
                className="glass-interactive group p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="glass-pill w-11 h-11 flex items-center justify-center shrink-0 fk-icon-accent">
                    <DynamicIcon name={category.icon} className="w-5 h-5" />
                  </div>
                  <span className="fk-badge-secondary px-2.5 py-0.5 text-xs font-semibold">
                    {count} {count === 1 ? 'tool' : 'tools'}
                  </span>
                </div>

                <div>
                  <h3 className="font-display font-bold text-base fk-text-primary group-hover:text-[#8A6F47] dark:group-hover:text-[#39FF14] transition-colors duration-300">
                    {category.name}
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm fk-text-secondary leading-relaxed">
                    {category.description}
                  </p>
                </div>

                <div className="inline-flex items-center gap-1.5 text-xs font-semibold fk-text-accent">
                  <span>Explore category</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Popular Tools */}
      <section aria-labelledby="popular-heading" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2
            id="popular-heading"
            className="font-display text-xl font-bold fk-text-primary inline-flex items-center gap-2"
          >
            <Flame className="w-5 h-5 fk-icon-accent" />
            <span>Popular Tools</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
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
