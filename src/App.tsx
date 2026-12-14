import { useCallback } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom';
import { useTheme } from '@/hooks/useTheme';
import { useToolPreferences } from '@/hooks/useToolPreferences';
import { getRedirectTargetSlug } from '@/registry';
import type { ToolDefinition } from '@/types/tool';
import { CommandPaletteProvider } from '@/context/CommandPaletteContext';
import { AppDownloadProvider } from '@/context/AppDownloadContext';
import { ToastProvider, useToast } from '@/components/Toast';
import { AppLayout } from '@/components/AppLayout';
import { HomePage } from '@/pages/HomePage';
import { CategoryPage } from '@/pages/CategoryPage';
import { ToolPage } from '@/pages/ToolPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

interface ToolRouteWrapperProps {
  isFavorite: (toolId: string) => boolean;
  onToggleFavorite: (tool: ToolDefinition) => void;
  onRecordRecent: (toolId: string) => void;
}

function ToolRouteWrapper({
  isFavorite,
  onToggleFavorite,
  onRecordRecent
}: ToolRouteWrapperProps) {
  const { slug = '' } = useParams<{ slug: string }>();
  const redirectTarget = getRedirectTargetSlug(slug);
  if (redirectTarget) {
    return <Navigate to={`/tool/${redirectTarget}`} replace />;
  }
  return (
    <ToolPage
      isFavorite={isFavorite}
      onToggleFavorite={onToggleFavorite}
      onRecordRecent={onRecordRecent}
    />
  );
}

function AppRoutes() {
  const { theme, toggleTheme } = useTheme();
  const {
    favoriteTools,
    recentTools,
    isFavorite,
    toggleFavorite,
    recordRecent,
    clearRecents
  } = useToolPreferences();
  const { showToast } = useToast();

  const handleToggleFavorite = useCallback(
    (tool: ToolDefinition) => {
      const added = toggleFavorite(tool.id);
      showToast(
        added ? `Pinned ${tool.name} to favorites` : `Removed ${tool.name} from favorites`,
        added ? 'success' : 'info'
      );
    },
    [toggleFavorite, showToast]
  );

  return (
    <AppLayout
      theme={theme}
      onToggleTheme={toggleTheme}
      favoriteCount={favoriteTools.length}
    >
      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              favoriteTools={favoriteTools}
              recentTools={recentTools}
              isFavorite={isFavorite}
              onToggleFavorite={handleToggleFavorite}
              onClearRecents={clearRecents}
            />
          }
        />
        <Route
          path="/category/:categoryId"
          element={
            <CategoryPage
              isFavorite={isFavorite}
              onToggleFavorite={handleToggleFavorite}
            />
          }
        />
        <Route
          path="/tool/:slug"
          element={
            <ToolRouteWrapper
              isFavorite={isFavorite}
              onToggleFavorite={handleToggleFavorite}
              onRecordRecent={recordRecent}
            />
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppLayout>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <CommandPaletteProvider>
          <AppDownloadProvider>
            <AppRoutes />
          </AppDownloadProvider>
        </CommandPaletteProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
