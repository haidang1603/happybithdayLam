/**
 * Registers the production service worker after page load so local Vite HMR
 * stays fast and uncached while deployed mobile PWA builds gain offline support.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
      // Silently ignore registration failures on restricted/private browsers
    });
  });
}
