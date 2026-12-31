import { Suspense, lazy, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { CanvasContainer } from '@/components3d/CanvasContainer';
import { FloatingNav } from '@/components/navigation/FloatingNav';
import { MusicPlayer } from '@/features/music-player/MusicPlayer';
import { AccessibilityBar } from '@/components/ui/AccessibilityBar';
import { MemoryLightbox } from '@/features/memories/MemoryLightbox';
import { CosmicCompanion } from '@/features/companion/CosmicCompanion';
import { SnowGroundOverlay } from '@/components/effects/SnowGroundOverlay';
import { NewYearEveMoment } from '@/features/newyear/NewYearEveMoment';

// Eager portal scene for instant first paint; lazy-load subsequent scenes
import { GalaxyPortalScene } from '@/scenes/GalaxyPortal/GalaxyPortalScene';
const BirthdayScene = lazy(() =>
  import('@/scenes/BirthdayScene/BirthdayScene').then((m) => ({ default: m.BirthdayScene }))
);
const MemoryScene = lazy(() =>
  import('@/scenes/MemoryScene/MemoryScene').then((m) => ({ default: m.MemoryScene }))
);
const GiftScene = lazy(() =>
  import('@/scenes/GiftScene/GiftScene').then((m) => ({ default: m.GiftScene }))
);
const BouquetScene = lazy(() =>
  import('@/scenes/BouquetScene/BouquetScene').then((m) => ({ default: m.BouquetScene }))
);
const LetterScene = lazy(() =>
  import('@/scenes/LetterScene/LetterScene').then((m) => ({ default: m.LetterScene }))
);
const FinaleScene = lazy(() =>
  import('@/scenes/FinaleScene/FinaleScene').then((m) => ({ default: m.FinaleScene }))
);

// Utilities
import { detectWebGLSupport, detectIsMobile } from '@/utils/webglDetect';
import { resolveCosmicMood } from '@/utils/cosmicMood';
import { audioManager } from '@/utils/audioManager';
import { getNewYearEveStatus, hasSeenAutoPrompt } from '@/utils/newYearEve';

const SHOW_COSMIC_COMPANION = false;

export default function App() {
  const currentScene = useExperienceStore((state) => state.currentScene);
  const hasEntered = useExperienceStore((state) => state.hasEntered);
  const activeMemoryId = useExperienceStore((state) => state.activeMemoryId);
  const cosmicMood = useExperienceStore((state) => state.cosmicMood);
  const newYearEveOpen = useExperienceStore((state) => state.newYearEveOpen);
  const openNewYearEve = useExperienceStore((state) => state.openNewYearEve);
  const setWebGLSupported = useExperienceStore((state) => state.setWebGLSupported);
  const setLowPerformance = useExperienceStore((state) => state.setLowPerformance);
  const setReducedMotion = useExperienceStore((state) => state.setReducedMotion);
  const nextScene = useExperienceStore((state) => state.nextScene);
  const prevScene = useExperienceStore((state) => state.prevScene);

  const resolvedMood = useMemo(() => resolveCosmicMood(cosmicMood), [cosmicMood]);
  const effectiveMood = newYearEveOpen ? 'newyear' : resolvedMood;

  const moodBackgroundClass =
    effectiveMood === 'snow'
      ? 'bg-gradient-to-b from-[#061126] via-[#070d1f] to-[#0a162e]'
      : effectiveMood === 'meteor'
        ? 'bg-gradient-to-b from-[#02030a] via-[#050816] to-[#080b1f]'
        : effectiveMood === 'dawn'
          ? 'bg-gradient-to-b from-[#1d0f24] via-[#1c1026] to-[#2e1622]'
          : effectiveMood === 'newyear'
            ? 'bg-gradient-to-b from-[#14071e] via-[#1c0b28] to-[#2e1022]'
            : 'bg-[#070817]';

  // Keep mobile PWA status bar / browser chrome tinted to match active sky mood
  useEffect(() => {
    const themeColor =
      effectiveMood === 'snow'
        ? '#061126'
        : effectiveMood === 'meteor'
          ? '#02030a'
          : effectiveMood === 'dawn'
            ? '#1d0f24'
            : effectiveMood === 'newyear'
              ? '#14071e'
              : '#070817';
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', themeColor);
    }
  }, [effectiveMood]);

  // Auto-open New Year's Eve moment once during peak Solar/Lunar window
  useEffect(() => {
    const nyStatus = getNewYearEveStatus(new Date());
    if (!nyStatus.isAutoPromptEligible || hasSeenAutoPrompt(nyStatus.target.autoPromptKey)) {
      return;
    }
    const timer = window.setTimeout(() => {
      openNewYearEve();
    }, 700);
    return () => window.clearTimeout(timer);
  }, [openNewYearEve]);

  useEffect(() => {
    // 1. Check WebGL support
    const hasWebGL = detectWebGLSupport();
    setWebGLSupported(hasWebGL);

    // 2. Auto-optimize for mobile devices
    if (detectIsMobile()) {
      setLowPerformance(true);
    }

    // 3. Respect OS reduced-motion preference
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setReducedMotion(true);
    }
  }, [setWebGLSupported, setLowPerformance, setReducedMotion]);

  // Keyboard navigation between scenes (ArrowLeft / ArrowRight)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!hasEntered || activeMemoryId !== null || newYearEveOpen) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = (document.activeElement?.tagName ?? '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight') {
        audioManager.playButtonSfx();
        nextScene();
      } else if (e.key === 'ArrowLeft') {
        audioManager.playButtonSfx();
        prevScene();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [hasEntered, activeMemoryId, newYearEveOpen, nextScene, prevScene]);

  return (
    <div className={`relative min-h-screen w-full ${moodBackgroundClass} text-[#F8FAFC] overflow-x-hidden transition-colors duration-1000`}>
      {/* 3D WebGL Canvas Layer */}
      <CanvasContainer />

      {/* Bottom Accumulating Snowbank (active in Snow mood) */}
      <SnowGroundOverlay />

      {/* Floating System Controllers */}
      <MusicPlayer />
      <AccessibilityBar />
      <FloatingNav />
      {SHOW_COSMIC_COMPANION && <CosmicCompanion />}

      {/* Fullscreen Photo Lightbox Modal */}
      <MemoryLightbox />

      {/* Fullscreen Interactive New Year's Eve Moment */}
      <NewYearEveMoment />

      {/* Scene Content Transitions */}
      <main
        className={`relative z-10 w-full min-h-screen pointer-events-none transition-opacity duration-300 ${
          newYearEveOpen ? 'opacity-0' : 'opacity-100'
        }`}
        aria-hidden={newYearEveOpen}
      >
        <Suspense
          fallback={
            <div className="w-full min-h-screen flex items-center justify-center">
              <div className="w-8 h-8 rounded-full border-2 border-purple-400/40 border-t-purple-300 animate-spin" />
            </div>
          }
        >
        <AnimatePresence mode="wait">
          {currentScene === 'portal' && (
            <motion.div
              key="portal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              className="w-full min-h-screen pointer-events-auto"
            >
              <GalaxyPortalScene />
            </motion.div>
          )}

          {currentScene === 'cake' && (
            <motion.div
              key="cake"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              transition={{ duration: 0.6 }}
              className="w-full min-h-screen pointer-events-none"
            >
              <BirthdayScene />
            </motion.div>
          )}

          {currentScene === 'memories' && (
            <motion.div
              key="memories"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.5 }}
              className="w-full min-h-screen pointer-events-auto"
            >
              <MemoryScene />
            </motion.div>
          )}

          {currentScene === 'gift' && (
            <motion.div
              key="gift"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              transition={{ duration: 0.5 }}
              className="w-full min-h-screen pointer-events-none"
            >
              <GiftScene />
            </motion.div>
          )}

          {currentScene === 'bouquet' && (
            <motion.div
              key="bouquet"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              transition={{ duration: 0.5 }}
              className="w-full min-h-screen pointer-events-none"
            >
              <BouquetScene />
            </motion.div>
          )}

          {currentScene === 'letter' && (
            <motion.div
              key="letter"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.5 }}
              className="w-full min-h-screen pointer-events-auto"
            >
              <LetterScene />
            </motion.div>
          )}

          {currentScene === 'finale' && (
            <motion.div
              key="finale"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7 }}
              className="w-full min-h-screen pointer-events-auto"
            >
              <FinaleScene />
            </motion.div>
          )}
        </AnimatePresence>
        </Suspense>
      </main>
    </div>
  );
}
