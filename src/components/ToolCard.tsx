import { Link } from 'react-router-dom';
import { ArrowUpRight, Star } from 'lucide-react';
import type { ToolDefinition } from '@/types/tool';
import { getCategoryById } from '@/registry';
import { DynamicIcon } from './DynamicIcon';

interface ToolCardProps {
  tool: ToolDefinition;
  isFavorite: boolean;
  onToggleFavorite: (tool: ToolDefinition) => void;
}

export function ToolCard({ tool, isFavorite, onToggleFavorite }: ToolCardProps) {
  const category = getCategoryById(tool.category);

  return (
    <div className="glass-interactive group relative flex flex-col justify-between p-5 min-w-0 overflow-hidden">
      <div className="flex items-start justify-between gap-3">
        <Link
          to={`/tool/${tool.slug}`}
          className="flex items-center gap-3 min-w-0 flex-1 min-h-[44px] rounded-2xl"
        >
          <div className="glass-pill w-11 h-11 flex items-center justify-center shrink-0 fk-icon-accent">
            <DynamicIcon name={tool.icon} className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-semibold text-base fk-text-primary truncate group-hover:text-[#8A6F47] dark:group-hover:text-[#39FF14] transition-colors duration-300">
              {tool.name}
            </h3>
            {category && (
              <span className="text-xs font-medium fk-text-muted">
                {category.shortName}
              </span>
            )}
          </div>
        </Link>

        <button
          type="button"
          onClick={() => onToggleFavorite(tool)}
          aria-label={isFavorite ? `Unpin ${tool.name} from favorites` : `Pin ${tool.name} to favorites`}
          aria-pressed={isFavorite}
          className={`glass-pill w-11 h-11 flex items-center justify-center shrink-0 ${
            isFavorite
              ? 'fk-active-surface fk-icon-accent'
              : 'fk-text-muted'
          }`}
        >
          <Star className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      <Link to={`/tool/${tool.slug}`} className="mt-3.5 block rounded-xl">
        <p className="text-sm fk-text-secondary line-clamp-2 leading-relaxed">
          {tool.description}
        </p>

        <div className="mt-4 flex items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {tool.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="fk-badge-secondary px-2.5 py-0.5 text-[11px] font-medium"
              >
                #{tag}
              </span>
            ))}
          </div>

          <span className="inline-flex items-center gap-1 text-xs font-semibold fk-text-accent shrink-0">
            Open
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </Link>
    </div>
  );
}
