import { motion, AnimatePresence } from 'framer-motion';
import { Flame, Wind, RotateCcw, ArrowRight, Heart, Sparkles } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import { triggerBirthdayConfetti } from '@/components/effects/ConfettiBurst';
import { birthdayConfig } from '@/config/birthday.config';

export function BirthdayScene() {
  const candleBlown = useExperienceStore((state) => state.candleBlown);
  const setCandleBlown = useExperienceStore((state) => state.setCandleBlown);
  const nextScene = useExperienceStore((state) => state.nextScene);

  const handleBlowCandle = () => {
    audioManager.playBlowCandleSfx();
    triggerBirthdayConfetti();
    setCandleBlown(true);
  };

  const handleRelight = () => {
    audioManager.playButtonSfx();
    setCandleBlown(false);
  };

  const handleContinue = () => {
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
          ✦ Vũ trụ sinh nhật
        </span>
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold font-heading tracking-[-0.03em] bg-gradient-to-b from-white via-white to-[#F5C451] bg-clip-text text-transparent">
          {birthdayConfig.cake.heading}
        </h2>
        <p className="text-[var(--apple-label-2)] text-[13px] sm:text-sm">
          {birthdayConfig.cake.subtitle}
        </p>
      </motion.div>

      {/* Middle Spacer for 3D Cake (Interactive Canvas in background) */}
      <div className="flex-1 w-full flex items-center justify-center my-4 pointer-events-none">
        <p className="text-[12px] text-white/80 glass-clear px-3.5 py-1.5 rounded-full">
          {candleBlown ? "✨ Nến đã được thổi tắt trọn vẹn" : "Chạm và kéo bánh kem để xoay 3D"}
        </p>
      </div>

      {/* Bottom Interactive Control Panel */}
      <div className="w-full max-w-md mx-auto pointer-events-auto">
        <AnimatePresence mode="wait">
          {!candleBlown ? (
            <motion.div
              key="unblown"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
              className="glass-panel rounded-[24px] px-5 py-4 text-center space-y-3"
            >
              <p className="text-[13px] text-[var(--apple-label-2)] leading-[1.45]">
                {birthdayConfig.cake.candleWish}
              </p>

              <button
                type="button"
                onClick={handleBlowCandle}
                className="apple-btn-primary text-[14px] w-full sm:w-auto"
              >
                <Wind className="w-4 h-4 text-[#F5C451]" />
                <span>{birthdayConfig.cake.blowButtonText}</span>
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="blown"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
              className="glass-panel rounded-[24px] px-5 py-4 text-center space-y-3"
            >
              <div className="flex items-center justify-center gap-1.5 text-[#F5C451] font-semibold text-[14px]">
                <Sparkles className="w-4 h-4" />
                <span>Điều ước đã được gửi đi!</span>
              </div>

              <p className="text-[13px] text-[var(--apple-label-2)] leading-[1.45]">
                {birthdayConfig.cake.afterBlowMessage}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleRelight}
                  className="apple-btn-glass min-h-[40px] px-4 text-[13px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{birthdayConfig.cake.relightButtonText}</span>
                </button>

                <button
                  type="button"
                  onClick={handleContinue}
                  className="apple-btn-primary min-h-[40px] px-5 text-[13px]"
                >
                  <span>Khám phá album ảnh</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

