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
  getNextCheerQuote,
  getPatCompanionResponse,
  getSceneCompanionMessage,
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

  const [isMinimized, setIsMinimized] = useState(false);
  const [manualOverride, setManualOverride] = useState<ManualOverride | null>(null);
  const [hiddenFor, setHiddenFor] = useState<HiddenState | null>(null);
  const [patCount, setPatCount] = useState(0);
  const [patTrigger, setPatTrigger] = useState(0);
  const [cheerIndex, setCheerIndex] = useState(0);
  const [isBlinking, setIsBlinking] = useState(false);
  const [particles, setParticles] = useState<FloatingParticle[]>([]);

  const hasMatchingOverride = manualOverride?.triggerKey === triggerKey;
  const activeMessage = hasMatchingOverride ? manualOverride.message : sceneMessage;
  const activeToken = hasMatchingOverride ? manualOverride.token : 0;
  const isBubbleOpen =
    !isMinimized &&
    !(hiddenFor?.triggerKey === triggerKey && hiddenFor.token === activeToken);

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

  // Natural blinking loop
  useEffect(() => {
    if (reducedMotion || isMinimized) return;

    let blinkTimeoutId = 0;
    let openTimeoutId = 0;

    const queueBlink = () => {
      const waitMs = 3200 + Math.floor(Math.random() * 1700);
      blinkTimeoutId = window.setTimeout(() => {
        setIsBlinking(true);
        openTimeoutId = window.setTimeout(() => {
          setIsBlinking(false);
          queueBlink();
        }, 140);
      }, waitMs);
    };

    queueBlink();
    return () => {
      window.clearTimeout(blinkTimeoutId);
      window.clearTimeout(openTimeoutId);
    };
  }, [reducedMotion, isMinimized]);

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
    showManualMessage({
      text: 'Anh dậy rồi nè! Đi tiếp cùng Lam nhé ✨',
      expression: 'happy',
    });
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

  const isLightboxOpen = activeMemoryId !== null;

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-40 pointer-events-none overflow-hidden transition-opacity duration-300 ${
        isLightboxOpen ? 'opacity-0' : 'opacity-100'
      }`}
      aria-hidden={isLightboxOpen}
    >
      <motion.div
        drag={!isLightboxOpen}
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
        className={`absolute bottom-20 sm:bottom-24 right-3 sm:right-6 flex flex-col items-end ${
          isLightboxOpen ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        {isMinimized ? (
          <motion.button
            type="button"
            onClick={handleWakeUp}
            whileHover={reducedMotion ? undefined : { scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            className="glass-dock rounded-full p-1.5 pr-3 border border-purple-400/35 shadow-xl flex items-center gap-1.5 cursor-pointer group"
            title={`Đánh thức ${COMPANION_NAME}`}
            aria-label={`Đánh thức ${COMPANION_NAME}`}
          >
            <div className="w-9 h-9 rounded-full bg-slate-900/80 border border-white/10 overflow-hidden flex items-center justify-center">
              <DangAvatarSvg
                expression="sleepy"
                mood={resolvedMood}
                reducedMotion={reducedMotion}
                className="w-10 h-11 translate-y-1"
              />
            </div>
            <span className="text-[11px] font-semibold text-slate-200 group-hover:text-white font-heading">
              {COMPANION_NAME} zZ
            </span>
          </motion.button>
        ) : (
          <div className="relative flex flex-col items-end">
            {/* Speech & Quick Interaction Bubble */}
            <AnimatePresence>
              {isBubbleOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.94 }}
                  transition={{ duration: 0.22 }}
                  onPointerDownCapture={(e) => e.stopPropagation()}
                  className="mb-2 w-60 sm:w-64 max-w-[calc(100vw-24px)] glass-panel-glow rounded-2xl p-3 border border-purple-400/35 shadow-2xl text-left"
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-200 font-heading tracking-wide">
                      <Sparkles className="w-3 h-3 text-yellow-300" />
                      {COMPANION_NAME}
                    </span>
                    <button
                      type="button"
                      onClick={() => setHiddenFor({ triggerKey, token: activeToken })}
                      className="p-0.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                      aria-label="Thu gọn lời thoại"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-100 leading-relaxed mb-2.5">
                    {activeMessage.text}
                  </p>

                  <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-white/10">
                    <button
                      type="button"
                      onClick={handlePatHead}
                      className="flex-1 py-1 px-2 rounded-lg bg-pink-500/20 hover:bg-pink-500/35 border border-pink-400/30 text-[11px] font-medium text-pink-100 flex items-center justify-center gap-1 transition-colors cursor-pointer active:scale-95"
                      title="Vỗ đầu Đăng"
                    >
                      <Hand className="w-3 h-3 text-pink-300" />
                      <span>Vỗ đầu</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCheerQuote}
                      className="flex-1 py-1 px-2 rounded-lg bg-purple-500/20 hover:bg-purple-500/35 border border-purple-400/30 text-[11px] font-medium text-purple-100 flex items-center justify-center gap-1 transition-colors cursor-pointer active:scale-95"
                      title="Nghe Đăng nói chuyện"
                    >
                      <MessageCircleHeart className="w-3 h-3 text-cyan-300" />
                      <span>Cổ vũ</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleMinimize}
                      className="py-1 px-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer active:scale-95"
                      title="Cho Đăng ngủ gọn ở góc"
                      aria-label="Ngủ gọn"
                    >
                      <Moon className="w-3 h-3" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Draggable Chibi Avatar Button */}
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
                    : patTrigger > 0
                      ? {
                          y: [0, -6, 0],
                          rotate: musicPlaying ? [-2, 2, -2] : 0,
                        }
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
                className="relative cursor-grab active:cursor-grabbing focus:outline-none group"
                title={`Chạm để tương tác hoặc kéo ${COMPANION_NAME} đi chỗ khác`}
                aria-label={`Nhân vật đồng hành ${COMPANION_NAME}`}
              >
                <DangAvatarSvg
                  expression={activeMessage.expression}
                  mood={resolvedMood}
                  isBlinking={isBlinking}
                  patTrigger={patTrigger}
                  reducedMotion={reducedMotion}
                  className="w-18 h-20 sm:w-22 sm:h-24 drop-shadow-[0_8px_18px_rgba(109,74,255,0.45)] transition-transform group-hover:scale-105"
                />

                <span className="mt-0.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full glass-dock text-[10px] font-semibold text-slate-200 border border-purple-400/30 shadow-md font-heading">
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
