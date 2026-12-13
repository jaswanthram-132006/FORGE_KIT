import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronDown, ChevronRight, Search, Sparkles } from 'lucide-react';
import { getCategoryById, getToolsByCategory } from '@/registry';
import type { ToolDefinition } from '@/types/tool';
import { useSeoMeta } from '@/hooks/useSeoMeta';
import { DynamicIcon } from '@/components/DynamicIcon';
import { ToolCard } from '@/components/ToolCard';
import { NotFoundPage } from './NotFoundPage';

const PAGE_SIZE = 24;

interface CategoryPageProps {
  isFavorite: (toolId: string) => boolean;
  onToggleFavorite: (tool: ToolDefinition) => void;
}

export function CategoryPage({ isFavorite, onToggleFavorite }: CategoryPageProps) {
  const { categoryId = '' } = useParams<{ categoryId: string }>();
  const category = getCategoryById(categoryId);
  const [filterText, setFilterText] = useState('');
  const [sortBy, setSortBy] = useState<'popular' | 'az'>('popular');
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  useSeoMeta({
    title: category ? `${category.shortName} – ForgeKit` : 'Category Not Found – ForgeKit',
    description:
      category?.description ?? 'Explore free browser-based utility tools on ForgeKit.',
    path: `/category/${categoryId}`
  });

  useEffect(() => {
    setFilterText('');
    setVisibleCount(PAGE_SIZE);
  }, [categoryId]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filterText, sortBy]);

  const tools = useMemo(() => {
    if (!category) return [];
    const list = getToolsByCategory(category.id);
    const q = filterText.trim().toLowerCase();
    const filtered = q
      ? list.filter(
          (tool) =>
            tool.name.toLowerCase().includes(q) ||
            tool.description.toLowerCase().includes(q) ||
            tool.tags.some((t) => t.toLowerCase().includes(q)) ||
            tool.aliases.some((a) => a.toLowerCase().includes(q))
        )
      : list;

    return [...filtered].sort((a, b) => {
      if (sortBy === 'popular') {
        const popDiff = Number(Boolean(b.popular)) - Number(Boolean(a.popular));
        if (popDiff !== 0) return popDiff;
      }
      return a.name.localeCompare(b.name);
    });
  }, [category, filterText, sortBy]);

  if (!category) {
    return <NotFoundPage />;
  }

  const visibleTools = tools.slice(0, visibleCount);
  const remainingCount = Math.max(0, tools.length - visibleTools.length);

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300"
      >
        <Link
          to="/"
          className="glass-pill px-3.5 py-1.5 min-h-[36px] inline-flex items-center hover:text-slate-900 dark:hover:text-white"
        >
          Home
        </Link>
        <ChevronRight className="w-4 h-4 opacity-60" aria-hidden="true" />
        <span className="glass-pill fk-gradient-border-active px-3.5 py-1.5 min-h-[36px] inline-flex items-center font-medium text-slate-900 dark:text-white">
          {category.shortName}
        </span>
      </nav>

      {/* Category Hero */}
      <header className="glass p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div
            className="glass-pill w-14 h-14 flex items-center justify-center shrink-0"
            style={{
              backgroundImage: `linear-gradient(135deg, ${category.accentFrom}38, ${category.accentTo}38)`
            }}
          >
            <DynamicIcon name={category.icon} className="w-7 h-7 text-slate-900 dark:text-white" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {category.name}
              </h1>
              <span className="glass-pill px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                {tools.length}
              </span>
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 max-w-2xl">
              {category.description}
            </p>
          </div>
        </div>

        {/* Glass Filter & Sort Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <div className="glass-input flex items-center gap-2 px-3.5 py-2.5 min-h-[44px]">
            <Search className="w-4 h-4 text-cyan-600 dark:text-cyan-300 shrink-0" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={`Filter ${category.shortName}...`}
              aria-label={`Filter tools in ${category.name}`}
              className="bg-transparent text-sm w-full sm:w-44 text-slate-900 dark:text-white placeholder:text-slate-600 dark:placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'popular' | 'az')}
            aria-label="Sort tools"
            className="glass-input px-3.5 py-2.5 min-h-[44px] text-sm font-medium cursor-pointer"
          >
            <option value="popular" className="bg-slate-900 text-white">
              Popular first
            </option>
            <option value="az" className="bg-slate-900 text-white">
              Name (A–Z)
            </option>
          </select>
        </div>
      </header>

      {/* Tool Grid + Pagination */}
      {tools.length > 0 ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 px-1">
            <span>
              Showing <strong className="text-slate-900 dark:text-white">{visibleTools.length}</strong>{' '}
              of <strong className="text-slate-900 dark:text-white">{tools.length}</strong> tools
            </span>
            {filterText && (
              <button
                type="button"
                onClick={() => setFilterText('')}
                className="glass-pill px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                Clear filter
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleTools.map((tool) => (
              <ToolCard
                key={tool.id}
                tool={tool}
                isFavorite={isFavorite(tool.id)}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>

          {remainingCount > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="glass-pill fk-gradient-border-active px-6 py-3 min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white"
              >
                <ChevronDown className="w-4 h-4" />
                <span>
                  Load More ({Math.min(PAGE_SIZE, remainingCount)} of {remainingCount} remaining)
                </span>
              </button>

              {remainingCount > PAGE_SIZE && (
                <button
                  type="button"
                  onClick={() => setVisibleCount(tools.length)}
                  className="glass-pill px-5 py-3 min-h-[44px] text-sm font-medium text-slate-700 dark:text-slate-200"
                >
                  Show All ({tools.length})
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="glass p-8 sm:p-12 text-center space-y-3">
          <Sparkles className="w-8 h-8 mx-auto text-purple-600 dark:text-purple-300" />
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            No matching tools in this category
          </h2>
          <p className="text-sm text-slate-700 dark:text-slate-300 max-w-md mx-auto">
            Try clearing your filter or press Ctrl+K to search across all categories.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="glass-pill fk-gradient-border-active px-4 py-2.5 min-h-[44px] text-sm font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2"
            >
              Back to Home
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
