import { Moon, Sun } from 'lucide-react';
import type { Theme } from '@/hooks/useTheme';

interface ThemeToggleProps {
  theme: Theme;
  onToggle: () => void;
  compact?: boolean;
}

export function ThemeToggle({ theme, onToggle, compact = false }: ThemeToggleProps) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={onToggle}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to Obsidian & Champagne light mode' : 'Switch to Charcoal & Neon dark mode'}
      title={isDark ? 'Switch to Light Mode (Obsidian & Champagne)' : 'Switch to Dark Mode (Charcoal & Neon)'}
      className={`glass-pill inline-flex items-center justify-center gap-2 text-xs font-semibold fk-text-primary ${
        compact ? 'w-11 h-11 p-0' : 'px-3.5 py-2 min-h-[44px]'
      }`}
    >
      <span
        className={`inline-flex items-center justify-center w-6 h-6 rounded-full transition-colors duration-300 ${
          isDark
            ? 'bg-[#39FF14]/15 text-[#39FF14]'
            : 'bg-[#B89B72]/25 text-[#202321]'
        }`}
      >
        {isDark ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
      </span>
      {!compact && <span>{isDark ? 'Charcoal' : 'Champagne'}</span>}
    </button>
  );
}
