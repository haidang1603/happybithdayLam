import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Flower2, Sparkles, Wind, RotateCcw, ArrowRight, Eye, EyeOff, Hand, X, HelpCircle, ZoomIn, ArrowLeftRight, Rotate3d } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import { triggerGiftSparkles } from '@/components/effects/ConfettiBurst';
import { birthdayConfig } from '@/config/birthday.config';
import { useHandPhotoGestures } from '@/features/bouquet/useHandPhotoGestures';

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
  const [showGuide, setShowGuide] = useState(false);
  const [handControlEnabled, setHandControlEnabled] = useState(false);
  const [zoomedPhotoIndex, setZoomedPhotoIndex] = useState<number | null>(null);
  const photoRefs = useRef<(HTMLDivElement | null)[]>([]);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const manualOrbitOffsetRef = useRef(0);
  const smoothVelocityRef = useRef(0);
  const frontMostPhotoIndexRef = useRef(0);

  const { state: handState, liveGestureRef } = useHandPhotoGestures(handControlEnabled, previewCanvasRef);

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
    let prevNow = startTime;

    const updatePositions = (now: number) => {
      const dt = Math.min(0.05, (now - prevNow) / 1000);
      prevNow = now;
      const elapsed = reducedMotion ? 0 : (now - startTime) / 1000;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw < 640;

      // Hand movement sweeps the photo orbit left/right with smooth inertia & damping
      const gesture = liveGestureRef.current;
      const targetVel = gesture.handDetected && !gesture.isPinching ? gesture.handVelocityX : 0;
      const blend = 1 - Math.exp(-dt * (targetVel !== 0 ? 7.5 : 4.5));
      smoothVelocityRef.current += (targetVel - smoothVelocityRef.current) * blend;
      if (Math.abs(smoothVelocityRef.current) > 0.001) {
        manualOrbitOffsetRef.current += smoothVelocityRef.current * dt * 1.45;
      }

      const radii = [
        { rx: isMobile ? vw * 0.36 : Math.min(vw * 0.26, 300), ry: isMobile ? vh * 0.22 : Math.min(vh * 0.24, 195) },
        { rx: isMobile ? vw * 0.43 : Math.min(vw * 0.36, 420), ry: isMobile ? vh * 0.29 : Math.min(vh * 0.31, 255) },
        { rx: isMobile ? vw * 0.48 : Math.min(vw * 0.44, 530), ry: isMobile ? vh * 0.35 : Math.min(vh * 0.37, 315) },
      ];

      let bestIdx = 0;
      let bestDepth = -2;

      orbitingPhotos.forEach((p, idx) => {
        const el = photoRefs.current[idx];
        if (!el) return;

        const r = radii[p.ring] || radii[0];
        const dirSign = p.speed >= 0 ? 1 : -1;
        const angle = p.baseAngle + elapsed * p.speed + manualOrbitOffsetRef.current * dirSign;
        const depth = Math.sin(angle); // -1 (back) to +1 (front)

        if (depth > bestDepth) {
          bestDepth = depth;
          bestIdx = idx;
        }

        const rawX = Math.cos(angle) * r.rx;
        const rawY = depth * r.ry * 0.72 + Math.cos(angle) * r.ry * p.tiltPlane;
        const bobY = Math.sin(elapsed * 1.4 + p.bobPhase) * p.bobAmp;

        const scale = 0.72 + ((depth + 1) / 2) * 0.34;
        const opacity = 0.42 + ((depth + 1) / 2) * 0.56;
        const tiltDeg = p.spinOffset + Math.sin(elapsed * 1.1 + p.bobPhase) * 6;

        el.style.transform = `translate3d(calc(-50% + ${rawX.toFixed(1)}px), calc(-50% + ${(rawY + bobY).toFixed(1)}px), 0) scale(${scale.toFixed(3)}) rotate(${tiltDeg.toFixed(1)}deg)`;
        el.style.opacity = opacity.toFixed(2);
        const nextZ = depth > 0 ? '2' : '0';
        if (el.dataset.z !== nextZ) {
          el.dataset.z = nextZ;
          el.style.zIndex = nextZ;
        }
      });

      frontMostPhotoIndexRef.current = bestIdx;

      if (!reducedMotion) {
        rafId = requestAnimationFrame(updatePositions);
      }
    };

    rafId = requestAnimationFrame(updatePositions);
    return () => cancelAnimationFrame(rafId);
  }, [orbitingPhotos, reducedMotion, liveGestureRef]);

  // Pinch-to-zoom photo in/out when hand control is active
  useEffect(() => {
    if (!handControlEnabled) {
      setZoomedPhotoIndex(null);
      return;
    }

    if (handState.handDetected && handState.isPinching) {
      setZoomedPhotoIndex((prev) => (prev === null ? frontMostPhotoIndexRef.current : prev));
    } else if (handState.handDetected && !handState.isPinching) {
      setZoomedPhotoIndex(null);
    }
  }, [handControlEnabled, handState.handDetected, handState.isPinching]);

  // Hand swipe left/right switches photo while zoomed in
  useEffect(() => {
    if (!handControlEnabled || zoomedPhotoIndex === null || !handState.swipeSeq || orbitingPhotos.length === 0) {
      return;
    }
    const total = orbitingPhotos.length;
    setZoomedPhotoIndex((prev) => {
      if (prev === null) return null;
      return handState.swipeSeq?.dir === 'next' ? (prev + 1) % total : (prev - 1 + total) % total;
    });
  }, [handState.swipeSeq, handControlEnabled, zoomedPhotoIndex, orbitingPhotos.length]);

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
            <div className="rounded-lg p-[2px] bg-gradient-to-b from-white/35 via-purple-300/25 to-pink-300/30 shadow-md">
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
                onClick={() => {
                  audioManager.playButtonSfx();
                  setHandControlEnabled((v) => !v);
                }}
                title="Bật/tắt điều khiển ảnh bằng bàn tay (chụm ngón phóng to, lướt tay chuyển ảnh)"
                className={`py-1.5 px-3 rounded-full text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 border ${
                  handControlEnabled
                    ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400/60 shadow-[0_0_12px_rgba(34,211,238,0.4)]'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20 border-white/15'
                }`}
              >
                <Hand className="w-3.5 h-3.5 text-cyan-300" />
                <span>{handControlEnabled ? 'Tắt tay' : 'Điều khiển tay'}</span>
              </button>

              <button
                onClick={() => {
                  audioManager.playButtonSfx();
                  setShowGuide((v) => !v);
                }}
                title="Hướng dẫn thao tác & cử chỉ tay"
                aria-label="Hướng dẫn thao tác"
                className={`p-1.5 rounded-full border text-xs transition-all flex items-center justify-center cursor-pointer active:scale-95 ${
                  showGuide
                    ? 'bg-amber-400/25 text-amber-200 border-amber-300/60 shadow-[0_0_10px_rgba(251,191,36,0.35)]'
                    : 'bg-slate-900/60 hover:bg-slate-800/80 text-amber-200/90 hover:text-amber-200 border-white/15'
                }`}
              >
                <HelpCircle className="w-4 h-4" />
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

      {/* Interactive Guide Popover Modal */}
      <AnimatePresence>
        {showGuide && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowGuide(false)}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 pointer-events-auto"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm glass-panel-glow rounded-3xl p-4 sm:p-5 border border-pink-400/35 shadow-2xl space-y-3 text-left"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2">
                  <HelpCircle className="w-4 h-4 text-amber-300" />
                  <h3 className="text-sm font-bold text-white font-heading">
                    Hướng dẫn tương tác
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Đóng hướng dẫn"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex items-start gap-2.5 p-2 rounded-xl bg-white/5 border border-white/10">
                  <div className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 shrink-0">
                    <ZoomIn className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-cyan-200">👌 Chụm ngón cái &amp; trỏ</p>
                    <p className="text-[11px] text-slate-300">Phóng to tấm ảnh gần nhất; mở tay ra để thu ảnh về vòng bay.</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-2 rounded-xl bg-white/5 border border-white/10">
                  <div className="p-1.5 rounded-lg bg-purple-500/20 text-purple-300 shrink-0">
                    <ArrowLeftRight className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-purple-200">🖐 Lướt / vẫy tay trái – phải</p>
                    <p className="text-[11px] text-slate-300">Xoay vòng ảnh theo tay hoặc lướt chuyển sang ảnh kế tiếp khi đang phóng to.</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-2 rounded-xl bg-white/5 border border-white/10">
                  <div className="p-1.5 rounded-lg bg-pink-500/20 text-pink-300 shrink-0">
                    <Rotate3d className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-pink-200">Xoay bó hoa 3D tùy ý</p>
                    <p className="text-[11px] text-slate-300">Kéo chuột/chạm màn hình để xoay mọi góc và cuộn để phóng to/nhỏ bó hoa.</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 p-2 rounded-xl bg-white/5 border border-white/10">
                  <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300 shrink-0">
                    <Flower2 className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-semibold text-amber-200">Chạm trực tiếp vào bó hoa</p>
                    <p className="text-[11px] text-slate-300">Đánh thức bó hoa nở rộ và tung hiệu ứng cánh hoa bay.</p>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hand Gesture Camera Preview & Status */}
      <AnimatePresence>
        {handControlEnabled && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            className="fixed top-16 right-4 z-30 glass-panel rounded-2xl p-2 border border-cyan-400/35 shadow-xl pointer-events-auto flex flex-col items-center gap-1.5 max-w-[148px]"
          >
            <div className="relative w-24 h-[72px] rounded-xl overflow-hidden bg-slate-950/80 border border-white/10">
              <canvas ref={previewCanvasRef} width={96} height={72} className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => setHandControlEnabled(false)}
                className="absolute top-1 right-1 w-4 h-4 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 cursor-pointer"
                aria-label="Tắt camera điều khiển tay"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </div>
            <p className="text-[10px] font-semibold text-center leading-tight text-cyan-200">
              {handState.error
                ? handState.error
                : handState.isLoading
                ? 'Đang bật camera...'
                : !handState.handDetected
                ? 'Đưa tay trước camera'
                : handState.isPinching
                ? '👌 Đang phóng to ảnh'
                : '🖐 Lướt tay để xoay ảnh'}
            </p>
            {!handState.error && (
              <p className="text-[9px] text-slate-400 text-center leading-tight">
                👌 Chụm: Phóng to • 🖐 Lướt: Chuyển
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Zoomed Photo Focus Overlay (triggered by pinching fingers) */}
      <AnimatePresence>
        {zoomedPhotoIndex !== null && orbitingPhotos[zoomedPhotoIndex] && (
            <motion.div
            key={orbitingPhotos[zoomedPhotoIndex].id}
            initial={{ opacity: 0, scale: 0.78 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.78 }}
            transition={{ type: 'spring', stiffness: 200, damping: 24, mass: 0.85 }}
            className="fixed inset-0 z-30 flex items-center justify-center pointer-events-none px-4"
          >
            <div className="rounded-2xl p-[3px] bg-gradient-to-b from-white/45 via-purple-300/35 to-pink-300/40 shadow-[0_0_35px_rgba(216,180,254,0.55),0_15px_45px_rgba(0,0,0,0.75)] backdrop-blur-md">
              <img
                src={orbitingPhotos[zoomedPhotoIndex].image}
                alt="Kỷ niệm phóng to"
                className="max-h-[58vh] w-auto max-w-[82vw] rounded-[13px] object-contain block"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

