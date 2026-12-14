import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ChevronRight, Info, Share2, ShieldCheck, Star } from 'lucide-react';
import { getCategoryById, getRedirectTargetSlug, getRelatedTools, getToolBySlug } from '@/registry';
import type { ToolDefinition, ToolDisclaimerType } from '@/types/tool';
import { useSeoMeta } from '@/hooks/useSeoMeta';
import { useToast } from '@/components/Toast';
import { DynamicIcon } from '@/components/DynamicIcon';
import { EngineMount } from '@/components/EngineMount';
import { ToolCard } from '@/components/ToolCard';
import { NotFoundPage } from './NotFoundPage';

const DISCLAIMER_COPY: Record<ToolDisclaimerType, string> = {
  finance: 'Estimates for information only. Not financial, tax, legal or medical advice.',
  health: 'Estimates for information only. Not medical or health advice.',
  university: "Formula varies by university; check your university's rule.",
  land: 'Varies by region; not for legal or property use.',
  holidays: 'Holidays vary by country.',
  sizing: 'Sizes vary by brand.',
  verify: 'Verify before submitting or sharing.',
  sha1: 'Not for passwords or security.',
  rng: 'Not for gambling or cryptographic use.'
};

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
  const redirectTarget = getRedirectTargetSlug(slug);
  const tool = redirectTarget ? undefined : getToolBySlug(slug);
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

  if (redirectTarget) {
    return <Navigate to={`/tool/${redirectTarget}`} replace />;
  }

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
    <div className="space-y-6 min-w-0 max-w-full overflow-x-hidden">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs sm:text-sm fk-text-secondary"
      >
        <Link to="/" className="glass-pill px-3.5 py-1.5 min-h-[44px] inline-flex items-center hover:fk-text-primary">
          Home
        </Link>
        <ChevronRight className="w-4 h-4 opacity-60 shrink-0" aria-hidden="true" />
        {category && (
          <>
            <Link
              to={`/category/${category.id}`}
              className="glass-pill px-3.5 py-1.5 min-h-[44px] inline-flex items-center hover:fk-text-primary"
            >
              {category.shortName}
            </Link>
            <ChevronRight className="w-4 h-4 opacity-60 shrink-0" aria-hidden="true" />
          </>
        )}
        <span className="glass-pill fk-active-surface px-3.5 py-1.5 min-h-[44px] inline-flex items-center font-medium max-w-full truncate">
          {tool.name}
        </span>
      </nav>

      {/* Tool Header Card */}
      <header className="glass p-5 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start gap-4 min-w-0">
          <div className="glass-pill w-14 h-14 flex items-center justify-center shrink-0 fk-icon-accent">
            <DynamicIcon name={tool.icon} className="w-7 h-7" />
          </div>
          <div className="space-y-2 min-w-0">
            <h1 className="font-display text-xl sm:text-3xl font-bold fk-text-primary break-words">
              {tool.name}
            </h1>
            <p className="text-sm sm:text-base fk-text-secondary max-w-2xl leading-relaxed">
              {tool.description}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {tool.tags.map((tag) => (
                <span
                  key={tag}
                  className="fk-badge-secondary px-2.5 py-0.5 text-xs font-medium"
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
            className={`glass-pill px-4 py-2.5 min-h-[44px] inline-flex items-center gap-2 text-sm font-semibold ${
              pinned ? 'fk-active-surface' : 'fk-text-primary'
            }`}
          >
            <Star className={`w-4 h-4 fk-icon-accent ${pinned ? 'fill-current' : ''}`} />
            <span>{pinned ? 'Pinned' : 'Pin Favorite'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className="glass-pill px-4 py-2.5 min-h-[44px] inline-flex items-center gap-2 text-sm font-medium fk-text-primary"
          >
            <Share2 className="w-4 h-4 fk-icon-accent" />
            <span>Share</span>
          </button>
        </div>
      </header>

      {/* Contextual Disclaimer Banner & Local Privacy Badge */}
      {(tool.disclaimer && DISCLAIMER_COPY[tool.disclaimer]) || tool.privacyBadge ? (
        <div className="space-y-2.5">
          {tool.disclaimer && DISCLAIMER_COPY[tool.disclaimer] && (
            <aside
              role="note"
              aria-label="Tool notice"
              className="glass px-4 sm:px-5 py-3 flex items-start gap-3 text-xs sm:text-sm fk-text-secondary"
            >
              <Info className="w-4 h-4 fk-icon-accent shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">{DISCLAIMER_COPY[tool.disclaimer]}</p>
            </aside>
          )}
          {tool.privacyBadge && (
            <div
              role="note"
              aria-label="Browser privacy notice"
              className="glass px-4 sm:px-5 py-2.5 inline-flex items-center gap-2.5 text-xs sm:text-sm font-medium fk-text-primary"
            >
              <ShieldCheck className="w-4 h-4 fk-icon-accent shrink-0" aria-hidden="true" />
              <span>Runs 100% in your browser — nothing is uploaded</span>
            </div>
          )}
        </div>
      ) : null}

      {/* Engine Mount */}
      <EngineMount tool={tool} />

      {/* Related Tools */}
      {relatedTools.length > 0 && (
        <section aria-labelledby="related-heading" className="space-y-4 pt-2">
          <h2
            id="related-heading"
            className="font-display text-lg font-bold fk-text-primary"
          >
            Related Tools
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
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
