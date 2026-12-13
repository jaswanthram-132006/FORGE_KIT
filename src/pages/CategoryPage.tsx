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
        className="flex items-center gap-2 text-xs sm:text-sm fk-text-secondary"
      >
        <Link
          to="/"
          className="glass-pill px-3.5 py-1.5 min-h-[44px] inline-flex items-center hover:fk-text-primary"
        >
          Home
        </Link>
        <ChevronRight className="w-4 h-4 opacity-60 shrink-0" aria-hidden="true" />
        <span className="glass-pill fk-active-surface px-3.5 py-1.5 min-h-[44px] inline-flex items-center font-medium">
          {category.shortName}
        </span>
      </nav>

      {/* Category Hero */}
      <header className="glass p-5 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start gap-4 min-w-0">
          <div className="glass-pill w-14 h-14 flex items-center justify-center shrink-0 fk-icon-accent">
            <DynamicIcon name={category.icon} className="w-7 h-7" />
          </div>
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl sm:text-3xl font-bold fk-text-primary">
                {category.name}
              </h1>
              <span className="fk-badge-secondary px-2.5 py-0.5 text-xs font-semibold">
                {tools.length}
              </span>
            </div>
            <p className="text-sm fk-text-secondary max-w-2xl">
              {category.description}
            </p>
          </div>
        </div>

        {/* Glass Filter & Sort Controls */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <div className="glass-input flex items-center gap-2 px-3.5 py-2.5 min-h-[44px]">
            <Search className="w-4 h-4 fk-icon-accent shrink-0" />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={`Filter ${category.shortName}...`}
              aria-label={`Filter tools in ${category.name}`}
              className="bg-transparent text-sm w-full sm:w-44 fk-text-primary focus:outline-none"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'popular' | 'az')}
            aria-label="Sort tools"
            className="glass-input px-3.5 py-2.5 min-h-[44px] text-sm font-medium cursor-pointer"
          >
            <option value="popular" className="fk-select-option">
              Popular first
            </option>
            <option value="az" className="fk-select-option">
              Name (A–Z)
            </option>
          </select>
        </div>
      </header>

      {/* Tool Grid + Pagination */}
      {tools.length > 0 ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between text-xs fk-text-muted px-1">
            <span>
              Showing <strong className="fk-text-primary">{visibleTools.length}</strong>{' '}
              of <strong className="fk-text-primary">{tools.length}</strong> tools
            </span>
            {filterText && (
              <button
                type="button"
                onClick={() => setFilterText('')}
                className="glass-pill px-3 py-1 text-xs font-medium fk-text-primary"
              >
                Clear filter
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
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
                className="fk-btn-primary px-6 py-3 min-h-[44px] inline-flex items-center gap-2 text-sm"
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
                  className="glass-pill px-5 py-3 min-h-[44px] text-sm font-medium fk-text-primary"
                >
                  Show All ({tools.length})
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="glass p-8 sm:p-12 text-center space-y-3">
          <Sparkles className="w-8 h-8 mx-auto fk-icon-accent" />
          <h2 className="font-display text-lg font-bold fk-text-primary">
            No matching tools in this category
          </h2>
          <p className="text-sm fk-text-secondary max-w-md mx-auto">
            Try clearing your filter or press Ctrl+K to search across all categories.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="fk-btn-primary px-5 py-2.5 min-h-[44px] text-sm inline-flex items-center gap-2"
            >
              Back to Home
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
