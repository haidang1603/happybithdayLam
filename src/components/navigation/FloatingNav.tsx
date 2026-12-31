import { motion } from 'framer-motion';
import { useExperienceStore, SCENE_ORDER, SceneId } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import { SnowBarCap } from '@/components/effects/SnowGroundOverlay';
import { 
  Compass, 
  Cake, 
  Images, 
  Milestone, 
  Gift, 
  Flower2,
  Mail, 
  Sparkles,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

const iconMap: Record<string, React.ElementType> = {
  Compass,
  Cake,
  Images,
  Milestone,
  Gift,
  Flower2,
  Mail,
  Sparkles,
};

export function FloatingNav() {
  const currentScene = useExperienceStore((state) => state.currentScene);
  const setScene = useExperienceStore((state) => state.setScene);
  const nextScene = useExperienceStore((state) => state.nextScene);
  const prevScene = useExperienceStore((state) => state.prevScene);
  const hasEntered = useExperienceStore((state) => state.hasEntered);
  const activeMemoryId = useExperienceStore((state) => state.activeMemoryId);
  const newYearEveOpen = useExperienceStore((state) => state.newYearEveOpen);
  const fireworksShowPlaying = useExperienceStore((state) => state.fireworksShowPlaying);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);

  // Hide before entering portal, while lightbox is open, or during New Year's Eve / fireworks show
  if (
    (currentScene === 'portal' && !hasEntered) ||
    activeMemoryId !== null ||
    newYearEveOpen ||
    fireworksShowPlaying
  ) {
    return null;
  }

  const currentIndex = SCENE_ORDER.findIndex((s) => s.id === currentScene);
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === SCENE_ORDER.length - 1;
  const progressPercent = ((currentIndex + 1) / SCENE_ORDER.length) * 100;

  const handleNavClick = (id: SceneId) => {
    audioManager.playButtonSfx();
    setScene(id);
  };

  const handleNext = () => {
    audioManager.playButtonSfx();
    nextScene();
  };

  const handlePrev = () => {
    audioManager.playButtonSfx();
    prevScene();
  };

  return (
    <nav aria-label="Điều hướng các phân đoạn" className="fixed bottom-[calc(env(safe-area-inset-bottom)+14px)] sm:bottom-6 left-1/2 -translate-x-1/2 z-40 max-w-[96vw]">
      <div className="relative glass-dock px-1.5 sm:px-2 py-1.5 rounded-full flex items-center gap-0.5 sm:gap-1">
        {/* Granular snow cap accumulating gently on top of the dock rim (Snow mood) */}
        <SnowBarCap />

        {/* Inner clipped layer for the hairline journey progress bar */}
        <div className="absolute inset-0 rounded-full overflow-hidden pointer-events-none" aria-hidden="true">
          <div
            className="absolute top-0 left-0 h-[1.5px] bg-gradient-to-r from-white/40 via-[#9F7AEA] to-white/80 transition-all duration-500"
            style={{ width: `${progressPercent}%`, transitionTimingFunction: 'var(--ease-apple)' }}
          />
        </div>

        {/* Previous Button */}
        <button
          type="button"
          onClick={handlePrev}
          disabled={isFirst}
          className={`min-w-[38px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] rounded-full flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 ${
            isFirst ? 'opacity-25 cursor-not-allowed hover:bg-transparent' : ''
          }`}
          title="Phân đoạn trước (←)"
          aria-label="Phân đoạn trước"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        {/* Scene Tabs */}
        <div className="flex items-center gap-0.5 sm:gap-1 px-0.5 overflow-x-auto no-scrollbar">
          {SCENE_ORDER.map((item) => {
            const Icon = iconMap[item.iconName] || Sparkles;
            const isActive = currentScene === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                className={`relative min-h-[38px] sm:min-h-[40px] min-w-[38px] px-2.5 sm:px-3 rounded-full flex items-center justify-center gap-1.5 text-xs font-medium transition-colors duration-200 cursor-pointer shrink-0 ${
                  isActive
                    ? 'text-white'
                    : 'text-white/60 hover:text-white/90 hover:bg-white/[0.06]'
                }`}
                title={item.label}
              >
                {isActive && (
                  <motion.span
                    layoutId="floating-nav-active-pill"
                    transition={
                      reducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 34 }
                    }
                    className="absolute inset-0 rounded-full bg-white/[0.16] border border-white/[0.22] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] -z-10"
                    aria-hidden="true"
                  />
                )}
                <Icon className={`w-4 h-4 sm:w-[15px] sm:h-[15px] ${isActive ? 'text-[#F5C451]' : ''}`} />
                <span className="text-[12px] whitespace-nowrap hidden md:inline tracking-[-0.01em]">
                  {item.label}
                </span>

                {/* Active indicator dot on mobile */}
                {isActive && (
                  <span className="md:hidden w-1 h-1 rounded-full bg-[#F5C451]" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Next Button */}
        <button
          type="button"
          onClick={handleNext}
          disabled={isLast}
          className={`min-w-[38px] min-h-[38px] sm:min-w-[40px] sm:min-h-[40px] rounded-full flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 ${
            isLast ? 'opacity-25 cursor-not-allowed hover:bg-transparent' : ''
          }`}
          title="Phân đoạn kế tiếp (→)"
          aria-label="Phân đoạn kế tiếp"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </nav>
  );
}

