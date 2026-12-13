import { useCallback, useEffect, useState } from 'react';
import type { ToolDefinition } from '@/types/tool';
import { getToolById } from '@/registry';

const FAVORITES_KEY = 'forgekit-favorites';
const RECENTS_KEY = 'forgekit-recents';
const MAX_RECENTS = 8;

function readIdList(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeIdList(key: string, ids: string[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(ids));
  } catch {
    // Ignore storage write errors
  }
}

export function useToolPreferences() {
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => readIdList(FAVORITES_KEY));
  const [recentIds, setRecentIds] = useState<string[]>(() => readIdList(RECENTS_KEY));

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === FAVORITES_KEY) {
        setFavoriteIds(readIdList(FAVORITES_KEY));
      } else if (event.key === RECENTS_KEY) {
        setRecentIds(readIdList(RECENTS_KEY));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const isFavorite = useCallback(
    (toolId: string) => favoriteIds.includes(toolId),
    [favoriteIds]
  );

  const toggleFavorite = useCallback((toolId: string): boolean => {
    let added = false;
    setFavoriteIds((prev) => {
      const exists = prev.includes(toolId);
      added = !exists;
      const next = exists ? prev.filter((id) => id !== toolId) : [toolId, ...prev];
      writeIdList(FAVORITES_KEY, next);
      return next;
    });
    return added;
  }, []);

  const recordRecent = useCallback((toolId: string) => {
    setRecentIds((prev) => {
      if (prev[0] === toolId) return prev;
      const next = [toolId, ...prev.filter((id) => id !== toolId)].slice(0, MAX_RECENTS);
      writeIdList(RECENTS_KEY, next);
      return next;
    });
  }, []);

  const clearRecents = useCallback(() => {
    setRecentIds([]);
    writeIdList(RECENTS_KEY, []);
  }, []);

  const favoriteTools = favoriteIds
    .map((id) => getToolById(id))
    .filter((tool): tool is ToolDefinition => Boolean(tool));

  const recentTools = recentIds
    .map((id) => getToolById(id))
    .filter((tool): tool is ToolDefinition => Boolean(tool));

  return {
    favoriteIds,
    recentIds,
    favoriteTools,
    recentTools,
    isFavorite,
    toggleFavorite,
    recordRecent,
    clearRecents
  };
}
