import { useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { CanvasContainer } from '@/components3d/CanvasContainer';
import { FloatingNav } from '@/components/navigation/FloatingNav';
import { MusicPlayer } from '@/features/music-player/MusicPlayer';
import { AccessibilityBar } from '@/components/ui/AccessibilityBar';
import { MemoryLightbox } from '@/features/memories/MemoryLightbox';
import { CosmicCompanion } from '@/features/companion/CosmicCompanion';

// Scenes
import { GalaxyPortalScene } from '@/scenes/GalaxyPortal/GalaxyPortalScene';
import { BirthdayScene } from '@/scenes/BirthdayScene/BirthdayScene';
import { MemoryScene } from '@/scenes/MemoryScene/MemoryScene';
import { GiftScene } from '@/scenes/GiftScene/GiftScene';
import { BouquetScene } from '@/scenes/BouquetScene/BouquetScene';
import { LetterScene } from '@/scenes/LetterScene/LetterScene';
import { FinaleScene } from '@/scenes/FinaleScene/FinaleScene';

// Utilities
import { detectWebGLSupport, detectIsMobile } from '@/utils/webglDetect';
import { resolveCosmicMood } from '@/utils/cosmicMood';

export default function App() {
  const currentScene = useExperienceStore((state) => state.currentScene);
  const cosmicMood = useExperienceStore((state) => state.cosmicMood);
  const setWebGLSupported = useExperienceStore((state) => state.setWebGLSupported);
  const setLowPerformance = useExperienceStore((state) => state.setLowPerformance);

  const resolvedMood = useMemo(() => resolveCosmicMood(cosmicMood), [cosmicMood]);

  const moodBackgroundClass =
    resolvedMood === 'snow'
      ? 'bg-gradient-to-b from-[#061126] via-[#070d1f] to-[#0a162e]'
      : resolvedMood === 'meteor'
        ? 'bg-gradient-to-b from-[#02030a] via-[#050816] to-[#080b1f]'
        : resolvedMood === 'dawn'
          ? 'bg-gradient-to-b from-[#1d0f24] via-[#1c1026] to-[#2e1622]'
          : 'bg-[#070817]';

  useEffect(() => {
    // 1. Check WebGL support
    const hasWebGL = detectWebGLSupport();
    setWebGLSupported(hasWebGL);

    // 2. Auto-optimize for mobile devices
    if (detectIsMobile()) {
      setLowPerformance(true);
    }
  }, [setWebGLSupported, setLowPerformance]);

  return (
    <div className={`relative min-h-screen w-full ${moodBackgroundClass} text-[#F8FAFC] overflow-x-hidden transition-colors duration-1000`}>
      {/* 3D WebGL Canvas Layer */}
      <CanvasContainer />

      {/* Floating System Controllers */}
      <MusicPlayer />
      <AccessibilityBar />
      <FloatingNav />
      <CosmicCompanion />

      {/* Fullscreen Photo Lightbox Modal */}
      <MemoryLightbox />

      {/* Scene Content Transitions */}
      <main className="relative z-10 w-full min-h-screen pointer-events-none">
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
      </main>
    </div>
  );
}
