import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flower2, Sparkles, Wind, RotateCcw, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import { triggerGiftSparkles } from '@/components/effects/ConfettiBurst';
import { birthdayConfig } from '@/config/birthday.config';

const FLOATING_PHOTO_SLOTS = [
  { left: '4%', top: '18%', rotate: -9, driftX: 12, driftY: -18, duration: 7.5, delay: 0 },
  { left: '84%', top: '20%', rotate: 8, driftX: -14, driftY: -16, duration: 8.2, delay: 0.6 },
  { left: '6%', top: '42%', rotate: 7, driftX: 16, driftY: 14, duration: 9.0, delay: 1.1 },
  { left: '86%', top: '44%', rotate: -7, driftX: -15, driftY: 16, duration: 8.6, delay: 0.3 },
  { left: '5%', top: '65%', rotate: -6, driftX: 14, driftY: -14, duration: 7.8, delay: 1.5 },
  { left: '83%', top: '66%', rotate: 9, driftX: -12, driftY: -15, duration: 8.4, delay: 0.9 },
  { left: '16%', top: '28%', rotate: 5, driftX: 10, driftY: 12, duration: 9.4, delay: 1.8, desktopOnly: true },
  { left: '75%', top: '30%', rotate: -6, driftX: -10, driftY: 14, duration: 8.9, delay: 1.2, desktopOnly: true },
];

export function BouquetScene() {
  const [showControls, setShowControls] = useState(true);
  const bouquetBloomed = useExperienceStore((state) => state.bouquetBloomed);
  const setBouquetBloomed = useExperienceStore((state) => state.setBouquetBloomed);
  const triggerPetalBurst = useExperienceStore((state) => state.triggerPetalBurst);
  const nextScene = useExperienceStore((state) => state.nextScene);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);

  const floatingPhotos = useMemo(() => {
    const memories = birthdayConfig.memories;
    if (memories.length === 0) return [];
    const step = Math.max(1, Math.floor(memories.length / FLOATING_PHOTO_SLOTS.length));
    return FLOATING_PHOTO_SLOTS.map((slot, idx) => {
      const mem = memories[(idx * step) % memories.length];
      return { ...slot, image: mem.image, id: `${mem.id}-${idx}` };
    });
  }, []);

  // Automatically bloom the bouquet gracefully shortly after entering the scene
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!useExperienceStore.getState().bouquetBloomed) {
        setBouquetBloomed(true);
        audioManager.playChimeCelebration();
      }
    }, 550);
    return () => clearTimeout(timer);
  }, [setBouquetBloomed]);

  const handleToggleBloom = () => {
    const nextState = !bouquetBloomed;
    setBouquetBloomed(nextState);
    if (nextState) {
      audioManager.playChimeCelebration();
      triggerGiftSparkles();
      triggerPetalBurst();
    } else {
      audioManager.playButtonSfx();
    }
  };

  const handlePetalBurst = () => {
    audioManager.playGiftOpenSfx();
    triggerGiftSparkles();
    if (!bouquetBloomed) {
      setBouquetBloomed(true);
    }
    triggerPetalBurst();
  };

  const handleContinue = () => {
    audioManager.playButtonSfx();
    nextScene();
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between items-center px-4 pt-16 sm:pt-12 pb-22 sm:pb-24 z-10 select-none pointer-events-none overflow-hidden">
      {/* Ambient Floating Mini Photos (drifting like petals around the bouquet, preserving original border & aspect ratio) */}
      <div className="absolute inset-0 pointer-events-none z-0">
        {floatingPhotos.map((photo) => (
          <motion.div
            key={photo.id}
            style={{ left: photo.left, top: photo.top }}
            initial={{ opacity: 0, scale: 0.85, rotate: photo.rotate }}
            animate={
              reducedMotion
                ? { opacity: 0.9, scale: 1, rotate: photo.rotate }
                : {
                    opacity: [0.78, 0.96, 0.78],
                    scale: [0.96, 1.03, 0.96],
                    x: [0, photo.driftX, -photo.driftX * 0.5, 0],
                    y: [0, photo.driftY, -photo.driftY * 0.6, 0],
                    rotate: [photo.rotate, photo.rotate + 5, photo.rotate - 4, photo.rotate],
                  }
            }
            transition={{
              duration: photo.duration,
              delay: photo.delay,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
            className={`absolute ${photo.desktopOnly ? 'hidden md:block' : 'block'}`}
          >
            <div className="rounded-xl p-[2.5px] bg-gradient-to-b from-white/35 via-purple-300/25 to-pink-300/30 shadow-[0_0_14px_rgba(216,180,254,0.32),0_4px_14px_rgba(0,0,0,0.45)] backdrop-blur-md">
              <img
                src={photo.image}
                alt="Kỷ niệm"
                className="h-12 sm:h-16 md:h-18 w-auto max-w-[74px] sm:max-w-[100px] rounded-[9px] object-contain block pointer-events-none"
                loading="lazy"
                draggable={false}
              />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Compact Top Header */}
      <AnimatePresence>
        {showControls && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.35 }}
            className="text-center max-w-lg mx-auto space-y-1 pointer-events-auto"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-semibold bg-pink-500/20 text-pink-200 border border-pink-400/35 shadow-lg">
              <Flower2 className="w-3 h-3 text-pink-300 animate-spin" style={{ animationDuration: '8s' }} />
              {birthdayConfig.bouquet.badge}
            </span>
            <h2 className="text-xl sm:text-3xl font-black font-heading tracking-tight bg-gradient-to-r from-pink-300 via-rose-200 to-amber-200 bg-clip-text text-transparent drop-shadow-md">
              {birthdayConfig.bouquet.title}
            </h2>
            <p className="text-slate-300/90 text-[11px] sm:text-xs max-w-md mx-auto">
              Kéo để xoay 360° • Chạm vào hoa để tung cánh hoa bay
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Interactive 360° Viewport Spacer */}
      <div className="flex-1 w-full pointer-events-none" />

      {/* Compact Bottom Control Bar + Show/Hide Toggle */}
      <div className="w-full flex flex-col items-center gap-2 pointer-events-auto">
        <AnimatePresence mode="wait">
          {showControls ? (
            <motion.div
              key="controls-bar"
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.96 }}
              transition={{ duration: 0.25 }}
              className="glass-panel-glow rounded-full px-2.5 py-2 border border-pink-400/30 shadow-2xl flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-full"
            >
              <button
                onClick={handleToggleBloom}
                title={bouquetBloomed ? birthdayConfig.bouquet.foldBudButtonText : birthdayConfig.bouquet.bloomButtonText}
                className={`py-1.5 px-3 rounded-full font-semibold text-xs transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                  bouquetBloomed
                    ? 'bg-white/10 text-pink-100 hover:bg-white/20 border border-pink-400/30'
                    : 'bg-gradient-to-r from-pink-600 via-rose-500 to-amber-500 text-white font-bold shadow-md'
                }`}
              >
                {bouquetBloomed ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5 text-pink-300" />
                    <span>Thu nụ</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5 text-yellow-200 animate-pulse" />
                    <span>Nở hoa</span>
                  </>
                )}
              </button>

              <button
                onClick={handlePetalBurst}
                title={birthdayConfig.bouquet.petalBurstButtonText}
                className="py-1.5 px-3 rounded-full bg-gradient-to-r from-rose-500/85 via-pink-500/85 to-purple-600/85 hover:from-rose-500 hover:to-purple-500 text-white font-semibold text-xs border border-pink-300/35 transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Wind className="w-3.5 h-3.5 text-amber-200" />
                <span>Cánh hoa bay</span>
              </button>

              <button
                onClick={handleContinue}
                className="py-1.5 px-3.5 rounded-full bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white font-bold text-xs tracking-wide shadow-md hover:brightness-110 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <span>Đọc thư</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => setShowControls(false)}
                title="Ẩn các nút thao tác để xem trọn bó hoa"
                aria-label="Ẩn nút thao tác"
                className="py-1.5 px-2.5 rounded-full bg-slate-900/60 hover:bg-slate-800/80 text-slate-300 hover:text-white border border-white/15 text-xs transition-all flex items-center gap-1 cursor-pointer active:scale-95"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Ẩn</span>
              </button>
            </motion.div>
          ) : (
            <motion.button
              key="controls-toggle"
              initial={{ opacity: 0, y: 10, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.9 }}
              transition={{ duration: 0.2 }}
              onClick={() => setShowControls(true)}
              className="glass-panel rounded-full px-3.5 py-1.5 text-xs font-semibold text-pink-200 hover:text-white border border-pink-400/35 shadow-xl flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
            >
              <Eye className="w-3.5 h-3.5 text-pink-300" />
              <span>Thao tác</span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

