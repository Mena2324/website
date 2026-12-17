import { registerSW } from 'virtual:pwa-register';

export interface SwUpdateState {
  updateAvailable: boolean;
  checking: boolean;
  lastCheckedAt: number | null;
  statusMessage: string | null;
}

type Listener = (state: SwUpdateState) => void;

let initialized = false;
let swRegistration: ServiceWorkerRegistration | null = null;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;

let currentState: SwUpdateState = {
  updateAvailable: false,
  checking: false,
  lastCheckedAt: null,
  statusMessage: null,
};

const listeners = new Set<Listener>();

function setState(patch: Partial<SwUpdateState>) {
  currentState = { ...currentState, ...patch };
  listeners.forEach((listener) => listener(currentState));
}

export function getSwUpdateState(): SwUpdateState {
  return currentState;
}

export function subscribeSwUpdateState(listener: Listener): () => void {
  listeners.add(listener);
  listener(currentState);
  return () => {
    listeners.delete(listener);
  };
}

export function initServiceWorkerUpdates() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const hadController = Boolean(navigator.serviceWorker?.controller);

  updateSWFn = registerSW({
    immediate: true,
    onNeedRefresh() {
      setState({
        updateAvailable: true,
        checking: false,
        statusMessage: 'New app update is ready!',
      });
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      swRegistration = registration;

      const triggerCheck = () => {
        registration.update().catch(() => {
          // Ignore offline update check failures
        });
      };

      // Check for updates periodically and when returning to the installed Android app
      window.setInterval(triggerCheck, 5 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          triggerCheck();
        }
      });
      window.addEventListener('online', triggerCheck);
    },
  });

  if (navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController) {
        setState({
          updateAvailable: true,
          checking: false,
          statusMessage: 'New app update downloaded — tap Update Now to load it.',
        });
      }
    });
  }
}

export async function checkForAppUpdate(): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    setState({
      checking: false,
      lastCheckedAt: Date.now(),
      statusMessage: 'Browser updates automatically on page reload.',
    });
    return;
  }

  setState({ checking: true, statusMessage: null });

  try {
    const reg = swRegistration || (await navigator.serviceWorker.getRegistration());
    if (!reg) {
      setState({
        checking: false,
        lastCheckedAt: Date.now(),
        statusMessage: 'App is ready — refresh anytime for updates.',
      });
      return;
    }
    swRegistration = reg;
    await reg.update();

    if (reg.waiting || reg.installing) {
      setState({
        checking: false,
        updateAvailable: true,
        lastCheckedAt: Date.now(),
        statusMessage: 'New app update is ready!',
      });
    } else {
      setState({
        checking: false,
        lastCheckedAt: Date.now(),
        statusMessage: 'You already have the latest app version.',
      });
    }
  } catch {
    setState({
      checking: false,
      lastCheckedAt: Date.now(),
      statusMessage: 'Could not check right now (you may be offline).',
    });
  }
}

export async function applyAppUpdate(): Promise<void> {
  try {
    if (updateSWFn) {
      await updateSWFn(true);
    }
  } catch {
    // Fallback to direct reload below
  }
  window.location.reload();
}
