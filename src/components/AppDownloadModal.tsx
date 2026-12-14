import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  MonitorSmartphone,
  Share,
  Smartphone,
  X
} from 'lucide-react';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';
import { useToast } from '@/components/Toast';

export const FORGEKIT_APK_DOWNLOAD_URL =
  'https://github.com/jaswanthram-132006/FORGE_KIT/releases/latest/download/ForgeKit.apk';

export const FORGEKIT_RELEASES_URL =
  'https://github.com/jaswanthram-132006/FORGE_KIT/releases';

interface AppDownloadModalProps {
  open: boolean;
  onClose: () => void;
}

export function AppDownloadModal({ open, onClose }: AppDownloadModalProps) {
  const { canInstallPwa, isInstalled, isIos, triggerPwaInstall } = useInstallPrompt();
  const { showToast } = useToast();
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleInstallPwa = async () => {
    setInstalling(true);
    try {
      const outcome = await triggerPwaInstall();
      if (outcome === 'accepted') {
        showToast('ForgeKit added to your apps!', 'success');
        onClose();
      } else if (outcome === 'dismissed') {
        showToast('Installation dismissed', 'info');
      } else {
        showToast(
          'Use your browser menu ("Install App" / "Add to Home Screen") to install offline',
          'info'
        );
      }
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-xl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fk-download-modal-title"
      onClick={onClose}
    >
      <div
        className="glass-modal w-full max-w-xl p-5 sm:p-7 space-y-5 relative max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="fk-badge-secondary px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 fk-icon-accent" />
              <span>Offline App &amp; Mobile APK</span>
            </span>
            <h2
              id="fk-download-modal-title"
              className="font-display text-xl sm:text-2xl font-bold fk-text-primary"
            >
              Get ForgeKit on Your Device
            </h2>
            <p className="text-xs sm:text-sm fk-text-secondary">
              Run all utilities 100% offline with zero server uploads on Android, Desktop, or iOS.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close download dialog"
            className="glass-pill p-2 min-w-[40px] min-h-[40px] flex items-center justify-center fk-text-secondary shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Option 1: Direct Android APK */}
        <div className="glass p-4 sm:p-5 space-y-3 fk-active-surface">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display font-bold text-base fk-text-primary">
                  1. Download Android APK
                </h3>
                <span className="fk-badge-secondary px-2 py-0.5 text-[10px] font-semibold">
                  Android 7.0+
                </span>
              </div>
              <p className="text-xs sm:text-sm fk-text-secondary leading-relaxed">
                Install the native Capacitor Android wrapper directly from the latest GitHub Release.
              </p>
            </div>
          </div>

          <a
            href={FORGEKIT_APK_DOWNLOAD_URL}
            download="ForgeKit.apk"
            target="_blank"
            rel="noopener noreferrer"
            className="fk-btn-primary w-full py-3 px-5 min-h-[46px] inline-flex items-center justify-center gap-2 text-sm font-semibold"
          >
            <Download className="w-4 h-4" />
            <span>Download ForgeKit.apk</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </a>

          <div className="flex flex-col gap-1.5 pt-0.5 text-center">
            <a
              href={FORGEKIT_RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold fk-text-accent hover:underline inline-flex items-center justify-center gap-1 min-h-[32px]"
            >
              <span>View all releases &amp; builds on GitHub →</span>
            </a>
            <p className="text-[11px] fk-text-muted leading-relaxed">
              If the newest APK build is still compiling on GitHub Actions, click{' '}
              <strong className="fk-text-primary">Install ForgeKit App Now</strong> below for the
              same 100% offline experience instantly.
            </p>
          </div>
        </div>

        {/* Option 2: 1-Tap PWA Install */}
        <div className="glass p-4 sm:p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display font-bold text-base fk-text-primary">
                  2. Install Web App (Android &amp; Desktop)
                </h3>
                <MonitorSmartphone className="w-4 h-4 fk-icon-accent shrink-0" />
              </div>
              <p className="text-xs sm:text-sm fk-text-secondary leading-relaxed">
                Lightweight offline Progressive Web App — instant launch with zero Play Store or APK permissions needed.
              </p>
            </div>
          </div>

          {isInstalled ? (
            <div className="glass-pill px-4 py-2.5 inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-[#39FF14]">
              <CheckCircle2 className="w-4 h-4" />
              <span>ForgeKit PWA is already installed on this device</span>
            </div>
          ) : (
            <button
              type="button"
              disabled={installing}
              onClick={handleInstallPwa}
              className="glass-pill w-full py-2.5 px-5 min-h-[44px] inline-flex items-center justify-center gap-2 text-sm font-semibold fk-text-primary hover:fk-active-surface transition-all disabled:opacity-60"
            >
              <Download className="w-4 h-4 fk-icon-accent" />
              <span>
                {canInstallPwa
                  ? installing
                    ? 'Installing...'
                    : 'Install ForgeKit App Now'
                  : 'Install via Browser Prompt / Menu'}
              </span>
            </button>
          )}
        </div>

        {/* Option 3: iPhone / iPad Guide */}
        <div className={`glass p-4 sm:p-5 space-y-2.5 ${isIos ? 'ring-2 ring-[#B89B72] dark:ring-[#39FF14]' : ''}`}>
          <div className="flex items-center gap-2">
            <Share className="w-4 h-4 fk-icon-accent shrink-0" />
            <h3 className="font-display font-bold text-base fk-text-primary">
              3. iPhone / iPad (iOS) Guide
            </h3>
          </div>
          <p className="text-xs fk-text-muted">
            Apple iOS does not support `.apk` files — install the full offline app via Safari in 2 taps:
          </p>
          <ol className="text-xs sm:text-sm fk-text-secondary space-y-1.5 pl-4 list-decimal">
            <li>
              Tap the <strong className="fk-text-primary">Share</strong> icon in Safari&apos;s toolbar.
            </li>
            <li>
              Scroll down and tap <strong className="fk-text-primary">Add to Home Screen</strong>.
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
