import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type InstallUiState = 'installed' | 'native-prompt' | 'ios-guide' | 'manual-guide';

export function detectStandaloneMode(win?: Window): boolean {
  const target = win ?? (typeof window !== 'undefined' ? window : undefined);
  if (!target) return false;
  const mediaMatch = target.matchMedia?.('(display-mode: standalone)')?.matches ?? false;
  const iosStandalone =
    (target.navigator as Navigator & { standalone?: boolean } | undefined)?.standalone === true;
  return mediaMatch || iosStandalone;
}

export function detectIosDevice(userAgent: string): boolean {
  return /iPad|iPhone|iPod/i.test(userAgent);
}

export function detectIosSafari(userAgent: string): boolean {
  if (!detectIosDevice(userAgent)) return false;
  const isSafari = /Safari/i.test(userAgent);
  const isThirdParty = /CriOS|FxiOS|EdgiOS|OPiOS/i.test(userAgent);
  return isSafari && !isThirdParty;
}

export function resolveInstallUiState(params: {
  isStandalone: boolean;
  hasDeferredPrompt: boolean;
  isIos: boolean;
}): InstallUiState {
  if (params.isStandalone) return 'installed';
  if (params.hasDeferredPrompt) return 'native-prompt';
  if (params.isIos) return 'ios-guide';
  return 'manual-guide';
}

export function usePwaInstall() {
  const [isStandalone, setIsStandalone] = useState<boolean>(() => detectStandaloneMode());
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? detectIosDevice(navigator.userAgent) : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
    };

    const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayModeChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setIsStandalone(true);
        setDeferredPrompt(null);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mediaQuery?.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery?.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  const triggerInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setDeferredPrompt(null);
      }
      return choice.outcome;
    } catch {
      return 'unavailable';
    }
  }, [deferredPrompt]);

  const uiState = resolveInstallUiState({
    isStandalone,
    hasDeferredPrompt: deferredPrompt !== null,
    isIos,
  });

  return {
    uiState,
    isStandalone,
    triggerInstall,
  };
}
