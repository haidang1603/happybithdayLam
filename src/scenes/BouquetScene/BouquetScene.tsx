import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flower2, Sparkles, Wind, RotateCcw, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import { triggerGiftSparkles } from '@/components/effects/ConfettiBurst';
import { birthdayConfig } from '@/config/birthday.config';

interface OrbitPhotoSpec {
  id: string;
  image: string;
  ring: number;
  baseAngle: number;
  speed: number;
  tiltPlane: number;
  bobAmp: number;
  bobPhase: number;
  spinOffset: number;
}

export function BouquetScene() {
  const [showControls, setShowControls] = useState(true);
  const photoRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bouquetBloomed = useExperienceStore((state) => state.bouquetBloomed);
  const setBouquetBloomed = useExperienceStore((state) => state.setBouquetBloomed);
  const triggerPetalBurst = useExperienceStore((state) => state.triggerPetalBurst);
  const nextScene = useExperienceStore((state) => state.nextScene);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);

  // Distribute ALL album photos across 3 gentle petal-like orbital rings around the bouquet
  const orbitingPhotos: OrbitPhotoSpec[] = useMemo(() => {
    const memories = birthdayConfig.memories;
    const ringCounts = [
      Math.max(1, Math.round(memories.length * 0.28)),
      Math.max(1, Math.round(memories.length * 0.34)),
      Math.max(1, memories.length - Math.round(memories.length * 0.28) - Math.round(memories.length * 0.34)),
    ];

    const specs: OrbitPhotoSpec[] = [];
    let cursor = 0;

    ringCounts.forEach((count, ringIdx) => {
      const speed = ringIdx === 0 ? 0.22 : ringIdx === 1 ? -0.16 : 0.12;
      const tiltPlane = ringIdx === 0 ? -0.18 : ringIdx === 1 ? 0.22 : -0.12;

      for (let i = 0; i < count && cursor < memories.length; i++) {
        const mem = memories[cursor++];
        specs.push({
          id: mem.id,
          image: mem.image,
          ring: ringIdx,
          baseAngle: (i / count) * Math.PI * 2 + ringIdx * 0.45,
          speed,
          tiltPlane,
          bobAmp: 8 + (i % 3) * 5,
          bobPhase: i * 0.7 + ringIdx * 1.1,
          spinOffset: ((i % 5) - 2) * 4,
        });
      }
    });

    return specs;
  }, []);

  // Animate all orbiting photos smoothly at 60fps via RAF without React re-renders
  useEffect(() => {
    let rafId = 0;
    const startTime = performance.now();

    const updatePositions = (now: number) => {
      const elapsed = reducedMotion ? 0 : (now - startTime) / 1000;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw < 640;

      const radii = [
        { rx: isMobile ? vw * 0.36 : Math.min(vw * 0.26, 300), ry: isMobile ? vh * 0.22 : Math.min(vh * 0.24, 195) },
        { rx: isMobile ? vw * 0.43 : Math.min(vw * 0.36, 420), ry: isMobile ? vh * 0.29 : Math.min(vh * 0.31, 255) },
        { rx: isMobile ? vw * 0.48 : Math.min(vw * 0.44, 530), ry: isMobile ? vh * 0.35 : Math.min(vh * 0.37, 315) },
      ];

      orbitingPhotos.forEach((p, idx) => {
        const el = photoRefs.current[idx];
        if (!el) return;

        const r = radii[p.ring] || radii[0];
        const angle = p.baseAngle + elapsed * p.speed;
        const depth = Math.sin(angle); // -1 (back) to +1 (front)

        const rawX = Math.cos(angle) * r.rx;
        const rawY = depth * r.ry * 0.72 + Math.cos(angle) * r.ry * p.tiltPlane;
        const bobY = Math.sin(elapsed * 1.4 + p.bobPhase) * p.bobAmp;

        const scale = 0.72 + ((depth + 1) / 2) * 0.34;
        const opacity = 0.42 + ((depth + 1) / 2) * 0.56;
        const tiltDeg = p.spinOffset + Math.sin(elapsed * 1.1 + p.bobPhase) * 6;

        el.style.transform = `translate3d(calc(-50% + ${rawX.toFixed(1)}px), calc(-50% + ${(rawY + bobY).toFixed(1)}px), 0) scale(${scale.toFixed(3)}) rotate(${tiltDeg.toFixed(1)}deg)`;
        el.style.opacity = opacity.toFixed(2);
        el.style.zIndex = depth > 0 ? '2' : '0';
      });

      if (!reducedMotion) {
        rafId = requestAnimationFrame(updatePositions);
      }
    };

    rafId = requestAnimationFrame(updatePositions);
    return () => cancelAnimationFrame(rafId);
  }, [orbitingPhotos, reducedMotion]);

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
      {/* All Album Photos Orbiting Around the Bouquet Like Flying Petals (preserving border & natural format) */}
      <div className="absolute inset-0 pointer-events-none z-0">
        {orbitingPhotos.map((photo, idx) => (
          <div
            key={photo.id}
            ref={(el) => {
              photoRefs.current[idx] = el;
            }}
            style={{ left: '50%', top: '49%' }}
            className="absolute will-change-transform pointer-events-none"
          >
            <div className="rounded-lg p-[2px] bg-gradient-to-b from-white/35 via-purple-300/25 to-pink-300/30 shadow-[0_0_12px_rgba(216,180,254,0.3),0_4px_12px_rgba(0,0,0,0.4)] backdrop-blur-sm">
              <img
                src={photo.image}
                alt="Kỷ niệm"
                className="h-10 sm:h-12 md:h-14 w-auto max-w-[60px] sm:max-w-[78px] rounded-[6px] object-contain block pointer-events-none"
                loading="lazy"
                draggable={false}
              />
            </div>
          </div>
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
            className="relative z-20 text-center max-w-lg mx-auto space-y-1 pointer-events-auto"
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-semibold bg-pink-500/20 text-pink-200 border border-pink-400/35 shadow-lg">
              <Flower2 className="w-3 h-3 text-pink-300 animate-spin" style={{ animationDuration: '8s' }} />
              {birthdayConfig.bouquet.badge}
            </span>
            <h2 className="text-xl sm:text-3xl font-black font-heading tracking-tight bg-gradient-to-r from-pink-300 via-rose-200 to-amber-200 bg-clip-text text-transparent drop-shadow-md">
              {birthdayConfig.bouquet.title}
            </h2>
            <p className="text-slate-300/90 text-[11px] sm:text-xs max-w-md mx-auto">
              Kéo để xoay bó hoa 3D tùy ý • Chạm vào hoa để nở &amp; tung cánh hoa bay
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Center Interactive 360° Viewport Spacer */}
      <div className="flex-1 w-full pointer-events-none" />

      {/* Compact Bottom Control Bar + Show/Hide Toggle */}
      <div className="relative z-20 w-full flex flex-col items-center gap-2 pointer-events-auto">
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

