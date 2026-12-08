import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-24 left-4 md:bottom-4 md:left-24 z-50 flex items-center gap-2 rounded border border-secondary bg-primary px-3.5 py-2 text-on-primary shadow-lg font-label text-label-sm"
    >
      <span className="material-symbols-outlined text-[16px] text-tertiary" aria-hidden="true">
        cloud_off
      </span>
      <span>Offline Mode — Cached portfolio data is available.</span>
    </div>
  );
}
