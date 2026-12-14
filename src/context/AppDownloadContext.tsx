import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { AppDownloadModal } from '@/components/AppDownloadModal';

interface AppDownloadContextValue {
  isDownloadOpen: boolean;
  openDownloadModal: () => void;
  closeDownloadModal: () => void;
}

const AppDownloadContext = createContext<AppDownloadContextValue | null>(null);

export function AppDownloadProvider({ children }: { children: ReactNode }) {
  const [isDownloadOpen, setIsDownloadOpen] = useState(false);

  const openDownloadModal = useCallback(() => setIsDownloadOpen(true), []);
  const closeDownloadModal = useCallback(() => setIsDownloadOpen(false), []);

  return (
    <AppDownloadContext.Provider
      value={{
        isDownloadOpen,
        openDownloadModal,
        closeDownloadModal
      }}
    >
      {children}
      <AppDownloadModal open={isDownloadOpen} onClose={closeDownloadModal} />
    </AppDownloadContext.Provider>
  );
}

export function useAppDownload(): AppDownloadContextValue {
  const ctx = useContext(AppDownloadContext);
  if (!ctx) {
    throw new Error('useAppDownload must be used within AppDownloadProvider');
  }
  return ctx;
}
