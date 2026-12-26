import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowRight, Shuffle, X, Maximize2 } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { birthdayConfig, MemoryItem } from '@/config/birthday.config';
import { audioManager } from '@/utils/audioManager';
import { drawDailyMemory, DailyMemoryDraw } from '@/utils/dailyMemoryFortune';
import { triggerBirthdayConfetti } from '@/components/effects/ConfettiBurst';

interface TravelRowProps {
  items: MemoryItem[];
  direction: 'left' | 'right' | 'left-slow';
  onCardClick: (id: string) => void;
  floatClass: string;
  reducedMotion: boolean;
}

function TravelRow({ items, direction, onCardClick, floatClass, reducedMotion }: TravelRowProps) {
  // Duplicate items 2x to match @keyframes translateX(0 <-> -50%) seamlessly with fewer DOM nodes
  const duplicatedItems = useMemo(
    () => (reducedMotion ? items : [...items, ...items]),
    [items, reducedMotion]
  );

  const animClass = reducedMotion
    ? ''
    : direction === 'left'
    ? 'animate-travel-left'
    : direction === 'right'
    ? 'animate-travel-right'
    : 'animate-travel-left-slow';

  return (
    <div className={`relative w-full py-1.5 ${reducedMotion ? 'overflow-x-auto no-scrollbar px-4' : 'overflow-hidden'}`}>
      <div className={`flex items-center gap-4 sm:gap-6 w-max ${reducedMotion ? '' : `pause-on-hover ${animClass}`}`}>
        {duplicatedItems.map((item, idx) => (
          <div
            key={`${item.id}-${idx}`}
            onClick={() => onCardClick(item.id)}
            className={`group cursor-pointer select-none transition-transform duration-300 hover:scale-105 hover:z-30 shrink-0 ${
              reducedMotion ? '' : idx % 2 === 0 ? floatClass : 'animate-float-b'
            }`}
            style={{
              animationDelay: reducedMotion ? undefined : `${(idx % 5) * 0.4}s`,
            }}
          >
            {/* Zero-gravity Floating Frame: Slender crystal frame with delicate ambient glow */}
            <div className="relative rounded-2xl p-1 bg-gradient-to-b from-white/35 via-purple-300/25 to-pink-300/30 shadow-[0_0_18px_rgba(216,180,254,0.32),0_4px_20px_rgba(0,0,0,0.5)] group-hover:shadow-[0_0_28px_rgba(232,121,249,0.7),0_6px_25px_rgba(0,0,0,0.7)] group-hover:from-pink-300/70 group-hover:to-purple-300/70 transition-all duration-300 backdrop-blur-md">
              <img
                src={item.image}
                alt={item.title || 'Kỷ niệm'}
                className="h-32 sm:h-38 md:h-42 w-auto max-w-[260px] sm:max-w-[320px] rounded-[14px] object-contain block pointer-events-none transition-transform duration-300 group-hover:scale-[1.02]"
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MemoryScene() {
  const setActiveMemoryId = useExperienceStore((state) => state.setActiveMemoryId);
  const nextScene = useExperienceStore((state) => state.nextScene);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);
  const [dailyDraw, setDailyDraw] = useState<DailyMemoryDraw | null>(null);
  const [isFortuneOpen, setIsFortuneOpen] = useState(false);

  // Close Daily Fortune modal on Escape key
  useEffect(() => {
    if (!isFortuneOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFortuneOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFortuneOpen]);

  const memories = birthdayConfig.memories;

  const drawnMemory = useMemo(
    () => (dailyDraw ? memories.find((m) => m.id === dailyDraw.memoryId) ?? null : null),
    [dailyDraw, memories]
  );

  const handleDrawDailyMemory = (forceNew = false) => {
    audioManager.playChimeCelebration();
    const result = drawDailyMemory(memories, new Date(), forceNew);
    if (result) {
      setDailyDraw(result);
      setIsFortuneOpen(true);
      triggerBirthdayConfetti();
    }
  };

  // Split memories into 3 alternating rows
  const { row1, row2, row3 } = useMemo(() => {
    const r1: MemoryItem[] = [];
    const r2: MemoryItem[] = [];
    const r3: MemoryItem[] = [];

    memories.forEach((mem, idx) => {
      if (idx % 3 === 0) r1.push(mem);
      else if (idx % 3 === 1) r2.push(mem);
      else r3.push(mem);
    });

    return { row1: r1, row2: r2, row3: r3 };
  }, [memories]);

  const handleCardClick = (id: string) => {
    audioManager.playButtonSfx();
    setActiveMemoryId(id);
  };

  const handleNext = () => {
    audioManager.playButtonSfx();
    nextScene();
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between items-center pt-14 pb-22 z-10 select-none overflow-hidden">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
        className="text-center max-w-xl mx-auto space-y-1.5 px-4 z-20"
      >
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[12px] font-medium glass-clear text-white/85">
          <Sparkles className="w-3.5 h-3.5 text-[#F5C451]" />
          Kho báu kỷ niệm
        </span>
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold font-heading tracking-[-0.03em] bg-gradient-to-b from-white via-white to-purple-200 bg-clip-text text-transparent">
          VŨ TRỤ KÝ ỨC LƠ LỬNG
        </h2>
        <p className="text-[var(--apple-label-2)] text-[13px]">
          Chạm vào từng khoảnh khắc để xem trọn vẹn
        </p>
      </motion.div>

      {/* Main Traveling Stream Area with Left/Right Shadow Gradients */}
      <div className="relative w-full my-auto py-2 overflow-hidden flex flex-col gap-2 sm:gap-2.5">
        {/* Left & Right Soft Vignette Fades */}
        <div className="absolute left-0 top-0 bottom-0 w-12 sm:w-28 bg-gradient-to-r from-[#070817] via-[#070817]/70 to-transparent z-20 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-12 sm:w-28 bg-gradient-to-l from-[#070817] via-[#070817]/70 to-transparent z-20 pointer-events-none" />

        {/* Row 1: Leftward Travel */}
        <TravelRow
          items={row1}
          direction="left"
          onCardClick={handleCardClick}
          floatClass="animate-float-a"
          reducedMotion={reducedMotion}
        />

        {/* Row 2: Rightward Travel (Interlaced) */}
        <TravelRow
          items={row2}
          direction="right"
          onCardClick={handleCardClick}
          floatClass="animate-float-b"
          reducedMotion={reducedMotion}
        />

        {/* Row 3: Leftward Travel (Slow) */}
        <TravelRow
          items={row3}
          direction="left-slow"
          onCardClick={handleCardClick}
          floatClass="animate-float-a"
          reducedMotion={reducedMotion}
        />
      </div>

      {/* Bottom Action */}
      <div className="pt-2 z-20 flex flex-wrap items-center justify-center gap-2.5 px-4">
        <button
          type="button"
          onClick={() => handleDrawDailyMemory(false)}
          className="apple-btn-glass min-h-[42px] px-4 text-[13px]"
        >
          <Sparkles className="w-4 h-4 text-[#F5C451]" />
          <span>Rút một kỷ niệm hôm nay</span>
        </button>

        <button
          type="button"
          onClick={handleNext}
          className="apple-btn-primary min-h-[42px] px-5 text-[13px]"
        >
          <span>Khám phá hộp quà bí mật</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Daily Memory & Fortune Sheet (Apple Modal Sheet) */}
      <AnimatePresence>
        {isFortuneOpen && drawnMemory && dailyDraw && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
            onClick={() => setIsFortuneOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Thông điệp vũ trụ hôm nay"
          >
            <motion.div
              initial={{ scale: 0.92, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 12 }}
              transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md glass-panel-glow rounded-[28px] p-5 sm:p-6 space-y-4 text-center"
            >
              <div className="apple-sheet-grabber" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setIsFortuneOpen(false)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white/75 hover:text-white cursor-pointer transition-colors"
                aria-label="Đóng thẻ kỷ niệm"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[12px] font-medium glass-clear text-white/85">
                <Sparkles className="w-3.5 h-3.5 text-[#F5C451]" />
                Thông điệp vũ trụ hôm nay
              </div>

              <div className="relative rounded-[18px] overflow-hidden border border-white/10 bg-black/50 max-h-64 flex items-center justify-center">
                <img
                  src={drawnMemory.image}
                  alt={drawnMemory.title}
                  className="max-h-64 w-auto object-contain mx-auto"
                />
              </div>

              <h3 className="text-base font-semibold text-white tracking-[-0.01em]">{drawnMemory.title}</h3>

              <div className="rounded-[18px] bg-white/[0.06] border border-white/[0.1] p-4">
                <p className="text-[13px] sm:text-sm text-[#F5F5F7] font-medium leading-[1.5]">
                  “{dailyDraw.fortune}”
                </p>
              </div>

              <div className="flex items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleDrawDailyMemory(true)}
                  className="apple-btn-glass min-h-[40px] px-4 text-[13px]"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Rút thẻ khác</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsFortuneOpen(false);
                    setActiveMemoryId(drawnMemory.id);
                  }}
                  className="apple-btn-primary min-h-[40px] px-4 text-[13px]"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Xem ảnh lớn</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
