import { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ dockMode = false }: { dockMode?: boolean }) {
  const { isInstallable, isInstalled, isIOS, isMacSafari, isIOSNonSafari, install } =
    usePWAInstall();
  const [showSafariGuide, setShowSafariGuide] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleCopyCurrentLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(false);
    }
  };

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        title="Install App"
        aria-label="Install App"
        className={
          dockMode
            ? 'flex-1 md:flex-none md:w-full min-h-[44px] inline-flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 rounded-lg bg-primary text-on-primary hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors'
            : 'inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-primary text-on-primary hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary whitespace-nowrap transition-colors'
        }
      >
        <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
          install_mobile
        </span>
        <span className={dockMode ? 'font-label text-[10px] leading-tight whitespace-nowrap' : 'font-label text-label-lg'}>
          {dockMode ? 'Install' : 'Install App'}
        </span>
      </button>
    );
  }

  if (isIOS || isMacSafari) {
    const fullLabel = isMacSafari ? 'Add to Dock' : 'Install on iOS';
    const compactLabel = isMacSafari ? 'Dock' : 'iOS App';
    return (
      <>
        <button
          type="button"
          onClick={() => setShowSafariGuide(true)}
          title={fullLabel}
          aria-label={fullLabel}
          className={
            dockMode
              ? 'flex-1 md:flex-none md:w-full min-h-[44px] inline-flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 rounded-lg border border-outline-variant bg-surface-card text-on-surface hover:bg-tertiary-container hover:border-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors'
              : 'inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-outline-variant bg-surface-card text-on-surface hover:bg-tertiary-container hover:border-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary whitespace-nowrap transition-colors'
          }
        >
          <span className="material-symbols-outlined text-[19px] text-secondary" aria-hidden="true">
            ios_share
          </span>
          <span className={dockMode ? 'font-label text-[10px] leading-tight whitespace-nowrap' : 'font-label text-label-lg'}>
            {dockMode ? compactLabel : fullLabel}
          </span>
        </button>

        {showSafariGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="safari-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
            onClick={() => setShowSafariGuide(false)}
          >
            <div
              className="w-full max-w-md rounded-lg border border-outline-variant bg-surface-card p-6 shadow-2xl text-on-surface flex flex-col gap-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-label text-label-sm text-secondary uppercase tracking-wider block">
                    Safari Web App
                  </span>
                  <h3 id="safari-install-title" className="font-headline text-headline-md text-on-surface">
                    {isMacSafari ? 'Install via Mac Safari' : 'Install on iPhone or iPad'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSafariGuide(false)}
                  aria-label="Close install instructions"
                  className="w-8 h-8 rounded border border-outline-variant flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:border-secondary"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>

              {isIOSNonSafari && (
                <div className="p-3 rounded border border-secondary bg-tertiary-container text-on-tertiary-container font-body text-body-sm">
                  You appear to be viewing inside an in-app browser or third-party browser. Apple only allows{' '}
                  <strong>Add to Home Screen</strong> directly inside <strong>Safari</strong>—copy this link and
                  open it in Safari first.
                </div>
              )}

              {isMacSafari ? (
                <ol className="list-decimal list-inside space-y-2 font-body text-body-md text-on-surface-variant">
                  <li>
                    In Safari&apos;s top menu bar, click <strong>File → Add to Dock...</strong> (or click the{' '}
                    <strong>Share</strong> icon and choose <strong>Add to Dock</strong>).
                  </li>
                  <li>
                    Click <strong>Add</strong> to pin <strong>M. Zaky</strong> as a standalone app in your Dock.
                  </li>
                </ol>
              ) : (
                <ol className="list-decimal list-inside space-y-2 font-body text-body-md text-on-surface-variant">
                  <li>
                    Make sure this page is open in <strong>Safari</strong> (not WhatsApp, Messages, or Instagram preview).
                  </li>
                  <li>
                    Tap the <strong>Share</strong> button{' '}
                    <span className="material-symbols-outlined text-[16px] align-middle text-secondary" aria-hidden="true">
                      ios_share
                    </span>{' '}
                    at the bottom or top bar of Safari.
                  </li>
                  <li>
                    Scroll down and tap <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.
                  </li>
                </ol>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-outline-variant">
                <button
                  type="button"
                  onClick={handleCopyCurrentLink}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded border border-outline-variant bg-surface text-on-surface hover:border-secondary font-label text-label-sm transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                    {copiedLink ? 'check' : 'content_copy'}
                  </span>
                  <span>{copiedLink ? 'Link Copied' : 'Copy Safari Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowSafariGuide(false)}
                  className="px-4 py-2 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-sm transition-colors"
                >
                  Got it
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
