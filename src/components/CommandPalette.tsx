import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Fuse from 'fuse.js';
import { CornerDownLeft, Search, Sparkles, X } from 'lucide-react';
import { getCategoryById, TOOLS } from '@/registry';
import type { ToolDefinition } from '@/types/tool';
import { DynamicIcon } from './DynamicIcon';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const fuse = useMemo(
    () =>
      new Fuse(TOOLS, {
        keys: [
          { name: 'name', weight: 0.5 },
          { name: 'aliases', weight: 0.3 },
          { name: 'tags', weight: 0.2 }
        ],
        threshold: 0.38,
        ignoreLocation: true,
        minMatchCharLength: 1
      }),
    []
  );

  const results: ToolDefinition[] = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return TOOLS;
    }
    return fuse.search(trimmed).map((entry) => entry.item);
  }, [fuse, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const raf = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>(
      `[data-palette-index="${activeIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  const selectTool = (tool: ToolDefinition) => {
    onClose();
    navigate(`/tool/${tool.slug}`);
  };

  if (!open) return null;

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    if (results.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = results[activeIndex];
      if (target) selectTool(target);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[10vh] sm:pt-[14vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Search ForgeKit tools"
      onKeyDown={handleKeyDown}
    >
      {/* Translucent backdrop */}
      <button
        type="button"
        aria-label="Close command palette"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/45 backdrop-blur-md cursor-default"
      />

      {/* Glass command palette panel */}
      <div className="glass-modal relative z-10 w-full max-w-2xl overflow-hidden">
        {/* Search header */}
        <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-white/15">
          <Search className="w-5 h-5 text-cyan-500 dark:text-cyan-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 500+ browser tools by name, alias, or tag..."
            aria-label="Search tools"
            className="w-full bg-transparent text-base text-slate-900 dark:text-white placeholder:text-slate-600 dark:placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="glass-pill p-1.5 text-slate-700 dark:text-slate-300"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="glass-pill hidden sm:inline-flex items-center px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300"
          >
            Esc
          </button>
        </div>

        {/* Results */}
        <div ref={listRef} className="max-h-[55vh] overflow-y-auto p-2 sm:p-3 space-y-1.5">
          <div className="px-2.5 py-1 flex items-center justify-between text-xs font-medium uppercase tracking-wider text-slate-600 dark:text-slate-400">
            <span>{query.trim() ? 'Matching Tools' : 'Starter & Popular Tools'}</span>
            <span>{results.length} found</span>
          </div>

          {results.length === 0 ? (
            <div className="py-10 px-4 text-center">
              <Sparkles className="w-8 h-8 mx-auto mb-2.5 text-purple-500 dark:text-purple-400 opacity-80" />
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No tools matched &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Try searching &ldquo;length&rdquo;, &ldquo;emi&rdquo;, &ldquo;loan&rdquo;, or &ldquo;distance&rdquo;.
              </p>
            </div>
          ) : (
            results.map((tool, index) => {
              const category = getCategoryById(tool.category);
              const isActive = index === activeIndex;
              return (
                <button
                  key={tool.id}
                  type="button"
                  data-palette-index={index}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => selectTool(tool)}
                  className={`w-full text-left flex items-center gap-3.5 px-3.5 py-3 rounded-2xl border transition-all duration-200 ${
                    isActive
                      ? 'fk-gradient-border-active shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]'
                      : 'border-transparent hover:bg-white/10'
                  }`}
                >
                  <div className="glass-pill w-10 h-10 flex items-center justify-center shrink-0 text-cyan-600 dark:text-cyan-300">
                    <DynamicIcon name={tool.icon} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm sm:text-base text-slate-900 dark:text-white truncate">
                        {tool.name}
                      </span>
                      {category && (
                        <span className="glass-pill px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:text-slate-300 shrink-0">
                          {category.shortName}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 truncate mt-0.5">
                      {tool.description}
                    </p>
                  </div>
                  {isActive && (
                    <span className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-cyan-600 dark:text-cyan-300 shrink-0">
                      Open <CornerDownLeft className="w-3.5 h-3.5" />
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Footer keyboard hints */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-2.5 border-t border-white/15 text-xs text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="glass-pill px-1.5 py-0.5 text-[11px]">↑</kbd>
              <kbd className="glass-pill px-1.5 py-0.5 text-[11px]">↓</kbd>
              Navigate
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="glass-pill px-1.5 py-0.5 text-[11px]">↵</kbd>
              Open
            </span>
          </div>
          <span>100% client-side</span>
        </div>
      </div>
    </div>
  );
}
