import { motion, AnimatePresence } from 'framer-motion';
import { Gift, Sparkles } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import { triggerGiftSparkles } from '@/components/effects/ConfettiBurst';
import { birthdayConfig } from '@/config/birthday.config';
import { FriendshipPassCard } from '@/features/gift/FriendshipPassCard';

export function GiftScene() {
  const giftOpened = useExperienceStore((state) => state.giftOpened);
  const setGiftOpened = useExperienceStore((state) => state.setGiftOpened);
  const nextScene = useExperienceStore((state) => state.nextScene);

  const handleOpenGift = () => {
    audioManager.playGiftOpenSfx();
    triggerGiftSparkles();
    setGiftOpened(true);
  };

  const handleNext = () => {
    audioManager.playButtonSfx();
    nextScene();
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between items-center px-4 pt-20 sm:pt-16 pb-28 z-10 select-none pointer-events-none">
      {/* Top Header */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
        className="text-center max-w-xl mx-auto space-y-2 pointer-events-auto"
      >
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[12px] font-medium glass-clear text-white/85">
          <Gift className="w-3.5 h-3.5 text-[#F5C451]" />
          Món quà đặc biệt
        </span>
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold font-heading tracking-[-0.03em] bg-gradient-to-b from-white via-white to-[#F5C451] bg-clip-text text-transparent">
          {birthdayConfig.gift.title}
        </h2>
        <p className="text-[var(--apple-label-2)] text-[13px] sm:text-sm">
          {birthdayConfig.gift.subtitle}
        </p>
      </motion.div>

      {/* Center 3D Space Hint */}
      <div className="flex-1 w-full flex items-end justify-center pb-1 my-2 pointer-events-none">
        {!giftOpened && (
          <p className="text-[12px] text-white/80 glass-clear px-3.5 py-1.5 rounded-full">
            Nhấn vào hộp quà 3D hoặc nút bên dưới
          </p>
        )}
      </div>

      {/* Bottom Interactive Content */}
      <div className="w-full max-w-md mx-auto pointer-events-auto">
        <AnimatePresence mode="wait">
          {!giftOpened ? (
            <motion.div
              key="closed"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
              className="glass-panel rounded-[24px] px-5 py-4 text-center space-y-3"
            >
              <p className="text-[13px] text-[var(--apple-label-2)]">
                {birthdayConfig.gift.closedHint}
              </p>

              <button
                type="button"
                onClick={handleOpenGift}
                className="apple-btn-primary text-[14px] w-full sm:w-auto"
              >
                <Sparkles className="w-4 h-4 text-[#F5C451]" />
                <span>Mở nắp hộp quà bí mật</span>
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="opened"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
            >
              <FriendshipPassCard
                onContinue={handleNext}
                onCloseBox={() => {
                  audioManager.playButtonSfx();
                  setGiftOpened(false);
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

