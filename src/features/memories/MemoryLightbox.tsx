import { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { birthdayConfig } from '@/config/birthday.config';
import { audioManager } from '@/utils/audioManager';

const SWIPE_THRESHOLD_PX = 45;

export function MemoryLightbox() {
  const activeMemoryId = useExperienceStore((state) => state.activeMemoryId);
  const setActiveMemoryId = useExperienceStore((state) => state.setActiveMemoryId);
  const touchStartXRef = useRef<number | null>(null);

  const memories = birthdayConfig.memories;
  const currentIndex = memories.findIndex((m) => m.id === activeMemoryId);
  const currentMemory = memories[currentIndex];

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!activeMemoryId) return;
      if (e.key === 'Escape') {
        setActiveMemoryId(null);
      } else if (e.key === 'ArrowRight' && currentIndex < memories.length - 1) {
        audioManager.playButtonSfx();
        setActiveMemoryId(memories[currentIndex + 1].id);
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        audioManager.playButtonSfx();
        setActiveMemoryId(memories[currentIndex - 1].id);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeMemoryId, currentIndex, memories, setActiveMemoryId]);

  // Lock body scroll while lightbox is open
  useEffect(() => {
    if (!activeMemoryId) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [activeMemoryId]);

  // Preload adjacent photos for instant prev/next navigation
  useEffect(() => {
    if (currentIndex < 0) return;
    const neighbors = [memories[currentIndex - 1], memories[currentIndex + 1]];
    neighbors.forEach((mem) => {
      if (mem) {
        const img = new Image();
        img.src = mem.image;
      }
    });
  }, [currentIndex, memories]);

  if (!currentMemory) return null;

  const handleNext = () => {
    if (currentIndex < memories.length - 1) {
      audioManager.playButtonSfx();
      setActiveMemoryId(memories[currentIndex + 1].id);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      audioManager.playButtonSfx();
      setActiveMemoryId(memories[currentIndex - 1].id);
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) < SWIPE_THRESHOLD_PX) return;
    if (deltaX < 0) {
      handleNext();
    } else {
      handlePrev();
    }
  };

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md"
        onClick={() => setActiveMemoryId(null)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        role="dialog"
        aria-modal="true"
        aria-label={currentMemory.title || 'Xem ảnh kỷ niệm'}
      >
        {/* Close Button (44px Apple hit region) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setActiveMemoryId(null);
          }}
          className="absolute top-[calc(env(safe-area-inset-top)+16px)] right-5 z-50 w-11 h-11 rounded-full glass-dock flex items-center justify-center text-white/85 hover:text-white hover:scale-105 active:scale-95 transition-all cursor-pointer"
          title="Đóng (Esc)"
          aria-label="Đóng"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Prev Button (44px Apple hit region) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handlePrev();
          }}
          disabled={currentIndex === 0}
          className={`absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-50 w-11 h-11 rounded-full glass-dock flex items-center justify-center text-white transition-all cursor-pointer ${
            currentIndex === 0 ? 'opacity-25 cursor-not-allowed' : 'hover:scale-105 active:scale-95'
          }`}
          title="Ảnh trước (←)"
          aria-label="Ảnh trước"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        {/* Next Button (44px Apple hit region) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleNext();
          }}
          disabled={currentIndex === memories.length - 1}
          className={`absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-50 w-11 h-11 rounded-full glass-dock flex items-center justify-center text-white transition-all cursor-pointer ${
            currentIndex === memories.length - 1 ? 'opacity-25 cursor-not-allowed' : 'hover:scale-105 active:scale-95'
          }`}
          title="Ảnh tiếp theo (→)"
          aria-label="Ảnh tiếp theo"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Apple Photos-style Modal (concentric radii: 26px outer / 18px inner) */}
        <motion.div
          key={currentMemory.id}
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 12 }}
          transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="max-w-3xl w-full max-h-[90vh] glass-panel-glow rounded-[26px] overflow-hidden flex flex-col p-2.5 sm:p-3 gap-2.5"
        >
          {/* Image Display - Natural Fit */}
          <div className="relative w-full flex-1 min-h-0 bg-black/55 border border-white/[0.08] rounded-[18px] overflow-hidden flex items-center justify-center p-2">
            <img
              src={currentMemory.image}
              alt={currentMemory.title || 'Kỷ niệm'}
              className="max-h-[68vh] w-auto max-w-full object-contain rounded-[12px]"
            />
          </div>

          {/* Compact Caption Footer */}
          <div className="flex items-center justify-between gap-3 px-2.5 pb-1 text-left">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-[14px] sm:text-[15px] font-semibold text-white tracking-[-0.01em] truncate">
                  {currentMemory.title}
                </h3>
                {currentMemory.tag && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-white/[0.1] text-white/85 border border-white/[0.12] shrink-0">
                    {currentMemory.tag}
                  </span>
                )}
              </div>
              <p className="text-[12px] text-[var(--apple-label-2)] truncate mt-0.5">
                {currentMemory.date}
              </p>
            </div>
            <span className="px-3 py-1 rounded-full text-[12px] font-medium tabular-nums glass-clear text-white/85 shrink-0">
              {currentIndex + 1} / {memories.length}
            </span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

