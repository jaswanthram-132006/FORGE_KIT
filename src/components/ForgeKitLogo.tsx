import { useId } from 'react';
import { ALL_TOOLS } from '@/registry';

interface ForgeKitLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  showTagline?: boolean;
  className?: string;
}

const ICON_SIZES: Record<'sm' | 'md' | 'lg', number> = {
  sm: 32,
  md: 40,
  lg: 56
};

export function ForgeKitLogo({
  size = 'md',
  showWordmark = true,
  showTagline = false,
  className = ''
}: ForgeKitLogoProps) {
  const uid = useId().replace(/:/g, '');
  const specId = `fk-spec-${uid}`;
  const iconPx = ICON_SIZES[size];

  const wordmarkSize =
    size === 'lg'
      ? 'text-3xl sm:text-4xl'
      : size === 'sm'
        ? 'text-lg'
        : 'text-xl';

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={iconPx}
        height={iconPx}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-300"
      >
        <defs>
          <linearGradient id={specId} x1="32" y1="3" x2="32" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Frosted glass rounded-square tile */}
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          style={{ fill: 'var(--fk-glass-bg)' }}
        />
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          style={{ fill: 'var(--fk-accent)' }}
          fillOpacity="0.14"
        />
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="15"
          style={{ stroke: 'var(--fk-glass-border-hover)' }}
          strokeWidth="1.5"
        />

        {/* Soft specular highlight on top edge */}
        <path
          d="M14 4.25H50"
          stroke={`url(#${specId})`}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <rect x="4" y="4" width="56" height="22" rx="14" fill={`url(#${specId})`} opacity="0.22" />

        {/* Architectural Anvil */}
        <path
          d="M12 31.5C12 30.12 13.12 29 14.5 29H44.5C47.5 29 50.8 30.4 52.4 32.1C52.9 32.65 52.5 33.5 51.75 33.5H43.5C41.8 33.5 40.6 34.9 40.8 36.6L41.4 41.5C41.5 42.3 42.2 43 43 43H45.5C46.88 43 48 44.12 48 45.5V47.5C48 48.33 47.33 49 46.5 49H17.5C16.67 49 16 48.33 16 47.5V45.5C16 44.12 17.12 43 18.5 43H21.2C22 43 22.7 42.3 22.8 41.5L23.3 37.3C23.5 35.7 22.4 34.3 20.8 34.1L13.8 33.2C12.75 33.05 12 32.35 12 31.5Z"
          style={{
            fill: 'var(--fk-text-primary)',
            stroke: 'var(--fk-accent)'
          }}
          fillOpacity="0.92"
          strokeOpacity="0.85"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M16 30.6H44"
          style={{ stroke: 'var(--fk-accent)' }}
          strokeOpacity="0.85"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Spark */}
        <path
          d="M35 13L36.55 18.45L42 20L36.55 21.55L35 27L33.45 21.55L28 20L33.45 18.45L35 13Z"
          style={{ fill: 'var(--fk-accent)' }}
        />
        <circle cx="44.5" cy="14.5" r="1.5" style={{ fill: 'var(--fk-secondary-accent)' }} />
        <circle cx="25.5" cy="16" r="1.15" style={{ fill: 'var(--fk-accent)' }} />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-tight">
          <span className={`font-display font-bold tracking-tight ${wordmarkSize}`}>
            <span className="text-obsidian dark:text-[#F5F5F5] transition-colors duration-300">
              Forge
            </span>
            <span className="fk-wordmark-accent">Kit</span>
          </span>
          {showTagline && (
            <span className="text-xs sm:text-sm font-medium fk-text-secondary">
              {ALL_TOOLS.length} tools, forged in your browser.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
