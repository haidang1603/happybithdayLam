import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Hand, MessageCircleHeart, Moon, Sparkles, X } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { resolveCosmicMood } from '@/utils/cosmicMood';
import { getBirthdayTimeStats } from '@/utils/birthdayTimeMachine';
import { birthdayConfig } from '@/config/birthday.config';
import { audioManager } from '@/utils/audioManager';
import { DangAvatarSvg } from './DangAvatarSvg';
import {
  COMPANION_NAME,
  COMPANION_SPRITES,
  getNextCheerQuote,
  getPatCompanionResponse,
  getSceneCompanionMessage,
  getWakeUpCompanionMessage,
  type CompanionMessage,
} from './companionData';

interface FloatingParticle {
  id: number;
  symbol: string;
  x: number;
  y: number;
}

interface ManualOverride {
  triggerKey: string;
  message: CompanionMessage;
  token: number;
}

interface HiddenState {
  triggerKey: string;
  token: number;
}

const DEFAULT_BUBBLE_TIMEOUT_MS = 5600;
const INTERACTION_BUBBLE_TIMEOUT_MS = 6400;

export function CosmicCompanion() {
  const currentScene = useExperienceStore((state) => state.currentScene);
  const candleBlown = useExperienceStore((state) => state.candleBlown);
  const giftOpened = useExperienceStore((state) => state.giftOpened);
  const bouquetBloomed = useExperienceStore((state) => state.bouquetBloomed);
  const petalBurstCount = useExperienceStore((state) => state.petalBurstCount);
  const letterRead = useExperienceStore((state) => state.letterRead);
  const musicPlaying = useExperienceStore((state) => state.musicPlaying);
  const activeMemoryId = useExperienceStore((state) => state.activeMemoryId);
  const newYearEveOpen = useExperienceStore((state) => state.newYearEveOpen);
  const timeMachineMode = useExperienceStore((state) => state.timeMachineMode);
  const cosmicMood = useExperienceStore((state) => state.cosmicMood);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);

  const resolvedMood = useMemo(() => resolveCosmicMood(cosmicMood), [cosmicMood]);
  const isBirthdayToday = useMemo(
    () => getBirthdayTimeStats(birthdayConfig.birthdayDate).isBirthdayToday,
    []
  );

  const triggerKey = `${currentScene}|${candleBlown}|${giftOpened}|${bouquetBloomed}|${petalBurstCount}|${timeMachineMode}`;

  const sceneMessage = useMemo(
    () =>
      getSceneCompanionMessage({
        scene: currentScene,
        candleBlown,
        giftOpened,
        bouquetBloomed,
        petalBurstCount,
        letterRead,
        timeMachineMode,
        isBirthdayToday,
      }),
    [
      currentScene,
      candleBlown,
      giftOpened,
      bouquetBloomed,
      petalBurstCount,
      letterRead,
      timeMachineMode,
      isBirthdayToday,
    ]
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const wasDraggingRef = useRef(false);
  const particleIdRef = useRef(0);
  const overrideTokenRef = useRef(0);
  const wakeCountRef = useRef(0);

  const [isMinimized, setIsMinimized] = useState(false);
  const [manualOverride, setManualOverride] = useState<ManualOverride | null>(null);
  const [hiddenFor, setHiddenFor] = useState<HiddenState | null>(null);
  const [patCount, setPatCount] = useState(0);
  const [patTrigger, setPatTrigger] = useState(0);
  const [cheerIndex, setCheerIndex] = useState(0);
  const [particles, setParticles] = useState<FloatingParticle[]>([]);

  const hasMatchingOverride = manualOverride?.triggerKey === triggerKey;
  const activeMessage = hasMatchingOverride ? manualOverride.message : sceneMessage;
  const activeToken = hasMatchingOverride ? manualOverride.token : 0;
  const isBubbleOpen =
    !isMinimized &&
    !(hiddenFor?.triggerKey === triggerKey && hiddenFor.token === activeToken);

  // Preload all expression sprites once for instant swap
  useEffect(() => {
    const uniqueUrls = new Set(Object.values(COMPANION_SPRITES));
    uniqueUrls.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, []);

  // Auto-hide speech bubble after timeout without synchronous setState in effects
  useEffect(() => {
    if (!isBubbleOpen) return;
    const delayMs = hasMatchingOverride
      ? INTERACTION_BUBBLE_TIMEOUT_MS
      : activeMessage.autoHideMs ?? DEFAULT_BUBBLE_TIMEOUT_MS;

    const timer = window.setTimeout(() => {
      setHiddenFor({ triggerKey, token: activeToken });
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [isBubbleOpen, hasMatchingOverride, activeMessage.autoHideMs, triggerKey, activeToken]);

  const spawnPatParticles = useCallback(() => {
    const symbols = ['✨', '♡', '✦'];
    const batch: FloatingParticle[] = symbols.map((symbol, idx) => {
      particleIdRef.current += 1;
      return {
        id: particleIdRef.current,
        symbol,
        x: (idx - 1) * 20 + (Math.random() * 10 - 5),
        y: -14 - idx * 6,
      };
    });

    setParticles((prev) => [...prev.slice(-6), ...batch]);
    window.setTimeout(() => {
      const batchIds = new Set(batch.map((p) => p.id));
      setParticles((prev) => prev.filter((p) => !batchIds.has(p.id)));
    }, 950);
  }, []);

  const showManualMessage = useCallback(
    (message: CompanionMessage) => {
      overrideTokenRef.current += 1;
      setManualOverride({
        triggerKey,
        message,
        token: overrideTokenRef.current,
      });
      setHiddenFor(null);
    },
    [triggerKey]
  );

  const handlePatHead = useCallback(() => {
    const nextPat = patCount + 1;
    setPatCount(nextPat);
    setPatTrigger((prev) => prev + 1);
    audioManager.playCompanionPatSfx();
    spawnPatParticles();
    showManualMessage(getPatCompanionResponse(nextPat));
  }, [patCount, spawnPatParticles, showManualMessage]);

  const handleCheerQuote = useCallback(() => {
    audioManager.playButtonSfx();
    const { message, nextIndex } = getNextCheerQuote(cheerIndex);
    setCheerIndex(nextIndex);
    showManualMessage(message);
  }, [cheerIndex, showManualMessage]);

  const handleMinimize = useCallback(() => {
    audioManager.playButtonSfx();
    setIsMinimized(true);
  }, []);

  const handleWakeUp = useCallback(() => {
    audioManager.playCompanionPatSfx();
    setIsMinimized(false);
    const message = getWakeUpCompanionMessage(wakeCountRef.current);
    wakeCountRef.current += 1;
    showManualMessage(message);
  }, [showManualMessage]);

  const handleAvatarTap = useCallback(() => {
    if (wasDraggingRef.current) return;
    if (!isBubbleOpen) {
      audioManager.playButtonSfx();
      overrideTokenRef.current += 1;
      setManualOverride({
        triggerKey,
        message: activeMessage,
        token: overrideTokenRef.current,
      });
      setHiddenFor(null);
      return;
    }
    handlePatHead();
  }, [isBubbleOpen, triggerKey, activeMessage, handlePatHead]);

  const isOverlayBlocking = activeMemoryId !== null || newYearEveOpen;

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-40 pointer-events-none overflow-hidden transition-opacity duration-300 ${
        isOverlayBlocking ? 'opacity-0' : 'opacity-100'
      }`}
      aria-hidden={isOverlayBlocking}
    >
      <motion.div
        drag={!isOverlayBlocking}
        dragConstraints={containerRef}
        dragElastic={0.08}
        dragMomentum={false}
        onDragStart={() => {
          wasDraggingRef.current = true;
        }}
        onDragEnd={() => {
          window.setTimeout(() => {
            wasDraggingRef.current = false;
          }, 120);
        }}
        className={`absolute bottom-[calc(env(safe-area-inset-bottom)+80px)] sm:bottom-24 right-3 sm:right-6 flex flex-col items-end ${
          isOverlayBlocking ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        {isMinimized ? (
          <motion.button
            type="button"
            onClick={handleWakeUp}
            whileHover={reducedMotion ? undefined : { scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="glass-dock rounded-full p-1.5 pr-3.5 flex items-center gap-2 cursor-pointer group"
            title={`Đánh thức ${COMPANION_NAME}`}
            aria-label={`Đánh thức ${COMPANION_NAME}`}
          >
            <DangAvatarSvg
              expression="sleepy"
              mood={resolvedMood}
              reducedMotion={reducedMotion}
              compact
              className="w-9 h-9"
            />
            <span className="text-[12px] font-medium text-white/90 group-hover:text-white">
              {COMPANION_NAME} zZ
            </span>
          </motion.button>
        ) : (
          <div className="relative flex flex-col items-end">
            {/* Speech & Quick Interaction Bubble (Liquid Glass Regular) */}
            <AnimatePresence>
              {isBubbleOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.94 }}
                  transition={{ duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
                  onPointerDownCapture={(e) => e.stopPropagation()}
                  className="mb-2.5 w-64 sm:w-72 max-w-[calc(100vw-24px)] glass-dock rounded-[22px] p-3.5 text-left"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-white tracking-[-0.01em]">
                      <Sparkles className="w-3.5 h-3.5 text-[#F5C451]" />
                      {COMPANION_NAME}
                    </span>
                    <button
                      type="button"
                      onClick={() => setHiddenFor({ triggerKey, token: activeToken })}
                      className="w-6 h-6 rounded-full flex items-center justify-center text-white/55 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                      aria-label="Thu gọn lời thoại"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-[13px] text-[#F5F5F7] leading-[1.45] mb-3">
                    {activeMessage.text}
                  </p>

                  <div className="flex items-center gap-1.5 pt-2.5 border-t border-white/[0.12]">
                    <button
                      type="button"
                      onClick={handlePatHead}
                      className="flex-1 min-h-[34px] px-2.5 rounded-full bg-white/[0.1] hover:bg-white/[0.16] text-[12px] font-medium text-white/95 flex items-center justify-center gap-1.5 transition-colors cursor-pointer active:scale-95"
                      title="Xoa đầu Đăng"
                    >
                      <Hand className="w-3.5 h-3.5 text-rose-300" />
                      <span>Xoa đầu</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCheerQuote}
                      className="flex-1 min-h-[34px] px-2.5 rounded-full bg-white/[0.1] hover:bg-white/[0.16] text-[12px] font-medium text-white/95 flex items-center justify-center gap-1.5 transition-colors cursor-pointer active:scale-95"
                      title="Nghe Đăng nói chuyện"
                    >
                      <MessageCircleHeart className="w-3.5 h-3.5 text-sky-300" />
                      <span>Cổ vũ</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleMinimize}
                      className="min-w-[34px] min-h-[34px] rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-white/75 hover:text-white flex items-center justify-center transition-colors cursor-pointer active:scale-95"
                      title="Cho Đăng ngủ gọn ở góc"
                      aria-label="Ngủ gọn"
                    >
                      <Moon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Draggable Avatar Button */}
            <div className="relative flex flex-col items-center">
              {/* Floating Pat Particles */}
              <div className="absolute -top-2 left-1/2 -translate-x-1/2 pointer-events-none">
                <AnimatePresence>
                  {particles.map((p) => (
                    <motion.span
                      key={p.id}
                      initial={{ opacity: 0.95, y: 0, x: p.x * 0.4, scale: 0.7 }}
                      animate={{ opacity: 0, y: p.y - 24, x: p.x, scale: 1.15 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.85, ease: 'easeOut' }}
                      className="absolute text-xs text-pink-300 drop-shadow-[0_0_6px_rgba(244,114,182,0.85)] select-none"
                    >
                      {p.symbol}
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>

              <motion.button
                type="button"
                onClick={handleAvatarTap}
                animate={
                  reducedMotion
                    ? undefined
                    : musicPlaying
                      ? {
                          y: [0, -5, 0],
                          rotate: [-1.5, 1.5, -1.5],
                        }
                      : {
                          y: [0, -4, 0],
                        }
                }
                transition={
                  reducedMotion
                    ? undefined
                    : {
                        y: { duration: musicPlaying ? 1.8 : 3.2, repeat: Infinity, ease: 'easeInOut' },
                        rotate: { duration: 2.2, repeat: Infinity, ease: 'easeInOut' },
                      }
                }
                whileTap={{ scale: 0.94 }}
                className="relative flex flex-col items-center cursor-grab active:cursor-grabbing focus:outline-none group"
                title={`Chạm để tương tác hoặc kéo ${COMPANION_NAME} đi chỗ khác`}
                aria-label={`Nhân vật đồng hành ${COMPANION_NAME}`}
              >
                <DangAvatarSvg
                  expression={activeMessage.expression}
                  mood={resolvedMood}
                  patTrigger={patTrigger}
                  reducedMotion={reducedMotion}
                  className="w-20 h-20 sm:w-24 sm:h-24 transition-transform group-hover:scale-105"
                />

                <span className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full glass-dock text-[10px] font-semibold text-slate-200 border border-purple-400/30 shadow-md font-heading">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {COMPANION_NAME}
                </span>
              </motion.button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
