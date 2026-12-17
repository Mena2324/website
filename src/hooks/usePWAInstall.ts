import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isMacSafari, setIsMacSafari] = useState(false);
  const [isIOSNonSafari, setIsIOSNonSafari] = useState(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);
  const [isInsideIframe, setIsInsideIframe] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    let inIframe = false;
    try {
      inIframe = window.self !== window.top;
    } catch {
      inIframe = true;
    }
    setIsInsideIframe(inIframe);

    const ua = window.navigator.userAgent;
    const lowerUa = ua.toLowerCase();
    const isIPadDesktopMode =
      window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
    const isIOSDevice = /iphone|ipad|ipod/.test(lowerUa) || isIPadDesktopMode;
    const isAndroidDevice = /android/i.test(lowerUa);
    setIsIOS(isIOSDevice);
    setIsAndroid(isAndroidDevice);

    const isSafariEngine =
      /safari/i.test(ua) && !/chrome|chromium|crios|fxios|edgios|edg|opr|opera/i.test(ua);
    const inAppWebView = /fban|fbav|instagram|whatsapp|line|snapchat|twitter|; wv\)/i.test(lowerUa);

    setIsInAppBrowser(inAppWebView);
    setIsIOSNonSafari(isIOSDevice && (!isSafariEngine || inAppWebView));
    setIsMacSafari(!isIOSDevice && isSafariEngine && /macintosh/i.test(ua));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isAndroid,
    isIOS,
    isMacSafari,
    isIOSNonSafari,
    isInAppBrowser,
    isInsideIframe,
    install,
  };
}
