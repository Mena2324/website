import { useEffect, useState } from 'react';
import {
  applyAppUpdate,
  getSwUpdateState,
  subscribeSwUpdateState,
  type SwUpdateState,
} from '../pwa/swUpdates';

export function PWAUpdateBanner() {
  const [swState, setSwState] = useState<SwUpdateState>(getSwUpdateState);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    return subscribeSwUpdateState((next) => {
      setSwState(next);
      if (next.updateAvailable) {
        setDismissed(false);
      }
    });
  }, []);

  if (!swState.updateAvailable || dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-16 md:bottom-4 right-4 z-50 max-w-sm rounded-lg border border-secondary bg-surface-card text-on-surface shadow-2xl px-4 py-3 flex items-center gap-3"
    >
      <span className="material-symbols-outlined text-[20px] text-secondary shrink-0" aria-hidden="true">
        system_update
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-label text-label-sm text-on-surface">New App Update Ready</p>
        <p className="font-body text-[11px] text-on-surface-variant">
          Reload to get the newest features and fixes.
        </p>
      </div>
      <button
        type="button"
        onClick={() => void applyAppUpdate()}
        className="px-3 py-1.5 rounded bg-primary text-on-primary hover:bg-secondary font-label text-label-sm whitespace-nowrap transition-colors"
      >
        Update Now
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss update notice"
        className="p-1 text-on-surface-variant hover:text-on-surface"
      >
        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
          close
        </span>
      </button>
    </div>
  );
}
