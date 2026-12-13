import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, Share2, Star } from 'lucide-react';
import { getCategoryById, getRelatedTools, getToolBySlug } from '@/registry';
import type { ToolDefinition } from '@/types/tool';
import { useSeoMeta } from '@/hooks/useSeoMeta';
import { useToast } from '@/components/Toast';
import { DynamicIcon } from '@/components/DynamicIcon';
import { EngineMount } from '@/components/EngineMount';
import { ToolCard } from '@/components/ToolCard';
import { NotFoundPage } from './NotFoundPage';

interface ToolPageProps {
  isFavorite: (toolId: string) => boolean;
  onToggleFavorite: (tool: ToolDefinition) => void;
  onRecordRecent: (toolId: string) => void;
}

export function ToolPage({
  isFavorite,
  onToggleFavorite,
  onRecordRecent
}: ToolPageProps) {
  const { slug = '' } = useParams<{ slug: string }>();
  const tool = getToolBySlug(slug);
  const { showToast } = useToast();

  useSeoMeta({
    title: tool ? tool.seo.title || `${tool.name} – ForgeKit` : 'Tool Not Found – ForgeKit',
    description:
      tool?.seo.description ||
      tool?.description ||
      'Free browser-based utility tool on ForgeKit.',
    path: `/tool/${slug}`
  });

  useEffect(() => {
    if (!tool) return;
    onRecordRecent(tool.id);
  }, [tool, onRecordRecent]);

  if (!tool) {
    return <NotFoundPage />;
  }

  const category = getCategoryById(tool.category);
  const relatedTools = getRelatedTools(tool, 3);
  const pinned = isFavorite(tool.id);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      showToast('Tool link copied to clipboard', 'success');
    } catch {
      showToast('Unable to copy link automatically', 'info');
    }
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
        <Link to="/" className="glass-pill px-3 py-1 hover:text-slate-900 dark:hover:text-white">
          Home
        </Link>
        <ChevronRight className="w-4 h-4 opacity-60" />
        {category && (
          <>
            <Link
              to={`/category/${category.id}`}
              className="glass-pill px-3 py-1 hover:text-slate-900 dark:hover:text-white"
            >
              {category.shortName}
            </Link>
            <ChevronRight className="w-4 h-4 opacity-60" />
          </>
        )}
        <span className="glass-pill fk-gradient-border-active px-3 py-1 font-medium text-slate-900 dark:text-white">
          {tool.name}
        </span>
      </nav>

      {/* Tool Header Card */}
      <header className="glass p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div className="glass-pill w-14 h-14 flex items-center justify-center shrink-0 text-cyan-600 dark:text-cyan-300">
            <DynamicIcon name={tool.icon} className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {tool.name}
            </h1>
            <p className="text-sm sm:text-base text-slate-700 dark:text-slate-300 max-w-2xl leading-relaxed">
              {tool.description}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {tool.tags.map((tag) => (
                <span
                  key={tag}
                  className="glass-pill px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Pin / Favorite + Share Actions */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleFavorite(tool)}
            aria-pressed={pinned}
            className={`glass-pill px-4 py-2.5 inline-flex items-center gap-2 text-sm font-semibold ${
              pinned
                ? 'fk-gradient-border-active text-amber-600 dark:text-amber-300'
                : 'text-slate-800 dark:text-slate-100'
            }`}
          >
            <Star className={`w-4 h-4 ${pinned ? 'fill-current' : ''}`} />
            <span>{pinned ? 'Pinned' : 'Pin Favorite'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className="glass-pill px-4 py-2.5 inline-flex items-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-100"
          >
            <Share2 className="w-4 h-4 text-cyan-600 dark:text-cyan-300" />
            <span>Share</span>
          </button>
        </div>
      </header>

      {/* Engine Mount */}
      <EngineMount tool={tool} />

      {/* Related Tools */}
      {relatedTools.length > 0 && (
        <section aria-labelledby="related-heading" className="space-y-4 pt-2">
          <h2
            id="related-heading"
            className="font-display text-lg font-bold text-slate-900 dark:text-white"
          >
            Related Tools
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {relatedTools.map((related) => (
              <ToolCard
                key={related.id}
                tool={related}
                isFavorite={isFavorite(related.id)}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
