import { describe, it, expect } from 'vitest';
import {
  detectIosDevice,
  detectIosSafari,
  resolveInstallUiState,
} from '@/utils/pwaInstall';

const IPHONE_SAFARI_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1';
const IPHONE_CHROME_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1';
const ANDROID_CHROME_UA =
  'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

describe('PWA install detection helpers', () => {
  it('detects iOS devices accurately', () => {
    expect(detectIosDevice(IPHONE_SAFARI_UA)).toBe(true);
    expect(detectIosDevice(IPHONE_CHROME_UA)).toBe(true);
    expect(detectIosDevice(ANDROID_CHROME_UA)).toBe(false);
  });

  it('distinguishes iOS Safari from third-party iOS browsers and Android Chrome', () => {
    expect(detectIosSafari(IPHONE_SAFARI_UA)).toBe(true);
    expect(detectIosSafari(IPHONE_CHROME_UA)).toBe(false);
    expect(detectIosSafari(ANDROID_CHROME_UA)).toBe(false);
  });

  it('resolves all four install UI states correctly', () => {
    expect(
      resolveInstallUiState({ isStandalone: true, hasDeferredPrompt: true, isIos: true })
    ).toBe('installed');
    expect(
      resolveInstallUiState({ isStandalone: false, hasDeferredPrompt: true, isIos: false })
    ).toBe('native-prompt');
    expect(
      resolveInstallUiState({ isStandalone: false, hasDeferredPrompt: false, isIos: true })
    ).toBe('ios-guide');
    expect(
      resolveInstallUiState({ isStandalone: false, hasDeferredPrompt: false, isIos: false })
    ).toBe('manual-guide');
  });
});
