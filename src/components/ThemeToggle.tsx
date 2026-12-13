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
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`glass-pill inline-flex items-center justify-center gap-2 text-sm font-medium text-slate-800 dark:text-slate-100 ${
        compact ? 'w-11 h-11 p-0' : 'px-3.5 py-2.5 min-h-[44px]'
      }`}
    >
      {isDark ? (
        <Sun className="w-4 h-4 text-amber-300 shrink-0" />
      ) : (
        <Moon className="w-4 h-4 text-indigo-700 shrink-0" />
      )}
      {!compact && <span>{isDark ? 'Light mode' : 'Dark mode'}</span>}
    </button>
  );
}
