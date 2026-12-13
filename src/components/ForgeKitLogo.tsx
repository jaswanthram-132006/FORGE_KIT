import { useId } from 'react';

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
  const gradId = `fk-grad-${uid}`;
  const tileBgId = `fk-tile-bg-${uid}`;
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
        className="shrink-0 drop-shadow-[0_6px_18px_rgba(56,189,248,0.28)]"
      >
        <defs>
          <linearGradient id={gradId} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="50%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#f472b6" />
          </linearGradient>
          <linearGradient id={tileBgId} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.28" />
            <stop offset="50%" stopColor="#a855f7" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#f472b6" stopOpacity="0.28" />
          </linearGradient>
          <linearGradient id={specId} x1="32" y1="3" x2="32" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Rounded-square frosted glass tile */}
        <rect x="2" y="2" width="60" height="60" rx="16" fill="rgba(255,255,255,0.08)" />
        <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${tileBgId})`} />
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="15"
          stroke="#ffffff"
          strokeOpacity="0.38"
          strokeWidth="1.5"
        />

        {/* Soft white specular highlight on top edge */}
        <path
          d="M14 4.25H50"
          stroke={`url(#${specId})`}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <rect x="4" y="4" width="56" height="22" rx="14" fill={`url(#${specId})`} opacity="0.28" />

        {/* Frosted-glass Anvil */}
        <path
          d="M12 31.5C12 30.12 13.12 29 14.5 29H44.5C47.5 29 50.8 30.4 52.4 32.1C52.9 32.65 52.5 33.5 51.75 33.5H43.5C41.8 33.5 40.6 34.9 40.8 36.6L41.4 41.5C41.5 42.3 42.2 43 43 43H45.5C46.88 43 48 44.12 48 45.5V47.5C48 48.33 47.33 49 46.5 49H17.5C16.67 49 16 48.33 16 47.5V45.5C16 44.12 17.12 43 18.5 43H21.2C22 43 22.7 42.3 22.8 41.5L23.3 37.3C23.5 35.7 22.4 34.3 20.8 34.1L13.8 33.2C12.75 33.05 12 32.35 12 31.5Z"
          fill={`url(#${gradId})`}
          fillOpacity="0.92"
          stroke="#ffffff"
          strokeOpacity="0.58"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />
        <path
          d="M16 30.6H44"
          stroke="#ffffff"
          strokeOpacity="0.7"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* Spark */}
        <path
          d="M35 13L36.55 18.45L42 20L36.55 21.55L35 27L33.45 21.55L28 20L33.45 18.45L35 13Z"
          fill="#ffffff"
        />
        <path
          d="M35 13L36.55 18.45L42 20L36.55 21.55L35 27L33.45 21.55L28 20L33.45 18.45L35 13Z"
          fill={`url(#${gradId})`}
          fillOpacity="0.3"
        />
        <circle cx="44.5" cy="14.5" r="1.5" fill="#38bdf8" />
        <circle cx="25.5" cy="16" r="1.15" fill="#f472b6" />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-tight">
          <span className={`font-display font-bold tracking-tight ${wordmarkSize}`}>
            <span className="text-slate-900 dark:text-white">Forge</span>
            <span className="fk-gradient-text">Kit</span>
          </span>
          {showTagline && (
            <span className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
              500+ tools, forged in your browser.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
