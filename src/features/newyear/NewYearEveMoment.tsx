import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock, Flame, RotateCcw, Sparkles, Timer, X } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import {
  triggerBirthdayConfetti,
  triggerGiftSparkles,
  triggerStarShower,
} from '@/components/effects/ConfettiBurst';
import {
  getNewYearEveStatus,
  markAutoPromptSeen,
  resolveNewYearTarget,
  type NewYearType,
} from '@/utils/newYearEve';

type MomentPhase = 'live' | 'simulating' | 'celebration';

const SHOW_COMPANION_IN_CELEBRATION = false;

function padTwo(n: number): string {
  return String(Math.max(0, n)).padStart(2, '0');
}

function NewYearEveContent() {
  const closeNewYearEve = useExperienceStore((state) => state.closeNewYearEve);
  const setNewYearEveCelebration = useExperienceStore(
    (state) => state.setNewYearEveCelebration
  );
  const triggerFireworkSalvo = useExperienceStore((state) => state.triggerFireworkSalvo);
  const queueFireworkAt = useExperienceStore((state) => state.queueFireworkAt);
  const fireworksShowPlaying = useExperienceStore((state) => state.fireworksShowPlaying);
  const cosmicMood = useExperienceStore((state) => state.cosmicMood);
  const setCosmicMood = useExperienceStore((state) => state.setCosmicMood);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);

  const initialStatus = useMemo(() => getNewYearEveStatus(new Date()), []);
  const [selectedType, setSelectedType] = useState<NewYearType>(initialStatus.activeType);
  const [phase, setPhase] = useState<MomentPhase>(
    initialStatus.isCelebrationLive ? 'celebration' : 'live'
  );
  const [simSeconds, setSimSeconds] = useState(10);
  const [nowTick, setNowTick] = useState(() => new Date());

  const simTimerRef = useRef<number | null>(null);
  const hasCelebratedLiveRef = useRef(initialStatus.isCelebrationLive);

  const status = useMemo(
    () => getNewYearEveStatus(nowTick, selectedType),
    [nowTick, selectedType]
  );
  const { target, countdown } = status;

  const clearSimTimer = useCallback(() => {
    if (simTimerRef.current !== null) {
      window.clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
  }, []);

  const fireMidnightClimax = useCallback(() => {
    clearSimTimer();
    setPhase('celebration');
    setNewYearEveCelebration(true);
    triggerFireworkSalvo();
    audioManager.playMidnightFanfareSfx();
    triggerBirthdayConfetti();
    triggerStarShower();
  }, [clearSimTimer, setNewYearEveCelebration, triggerFireworkSalvo]);

  // If mounted directly into a live celebration window, activate grand fireworks
  useEffect(() => {
    if (initialStatus.isCelebrationLive) {
      setNewYearEveCelebration(true);
      triggerFireworkSalvo();
      triggerStarShower();
    }
    return () => {
      clearSimTimer();
      setNewYearEveCelebration(false);
    };
    // Run once on mount/unmount of overlay session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll real clock during 'live' phase and auto-trigger climax at 00:00
  useEffect(() => {
    if (phase !== 'live') return;
    const interval = window.setInterval(() => {
      const nextNow = new Date();
      setNowTick(nextNow);
      const nextStatus = getNewYearEveStatus(nextNow, selectedType);
      if (nextStatus.countdown.isMidnightReached && !hasCelebratedLiveRef.current) {
        hasCelebratedLiveRef.current = true;
        fireMidnightClimax();
      }
    }, 250);
    return () => window.clearInterval(interval);
  }, [phase, selectedType, fireMidnightClimax]);

  const handleClose = useCallback(() => {
    audioManager.playButtonSfx();
    clearSimTimer();
    markAutoPromptSeen(target.autoPromptKey);
    closeNewYearEve();
  }, [clearSimTimer, target.autoPromptKey, closeNewYearEve]);

  // Close on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleClose]);

  const handleSwitchType = (type: NewYearType) => {
    if (type === selectedType && phase === 'live') return;
    audioManager.playButtonSfx();
    clearSimTimer();
    const freshNow = new Date();
    setNowTick(freshNow);
    setSelectedType(type);
    const nextStatus = getNewYearEveStatus(freshNow, type);
    hasCelebratedLiveRef.current = nextStatus.isCelebrationLive;
    if (nextStatus.isCelebrationLive) {
      setPhase('celebration');
      setNewYearEveCelebration(true);
      triggerFireworkSalvo();
    } else {
      setPhase('live');
      setNewYearEveCelebration(false);
    }
  };

  const startTenSecondCountdown = () => {
    clearSimTimer();
    setNewYearEveCelebration(false);
    setPhase('simulating');
    setSimSeconds(10);
    audioManager.playCountdownTickSfx(false);

    let remaining = 10;
    simTimerRef.current = window.setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        fireMidnightClimax();
        return;
      }
      setSimSeconds(remaining);
      audioManager.playCountdownTickSfx(remaining <= 3);
    }, 1000);
  };

  const handleCancelSimulation = () => {
    audioManager.playButtonSfx();
    clearSimTimer();
    setNowTick(new Date());
    setPhase('live');
  };

  const handleLaunchMoreFireworks = () => {
    audioManager.playFireworkSfx();
    triggerFireworkSalvo();
    triggerGiftSparkles();
  };

  const handleKeepNewYearSky = () => {
    audioManager.playButtonSfx();
    setCosmicMood('newyear');
  };

  const handleSkyClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (phase === 'simulating') return;
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest('button, a, input, [data-no-firework]')) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = 1 - (e.clientY / window.innerHeight) * 2;
    queueFireworkAt(nx, ny);
  };

  const solarShort = resolveNewYearTarget(nowTick, 'solar').year;
  const lunarTarget = resolveNewYearTarget(nowTick, 'lunar');
  const hideUiForShow = phase === 'celebration' && fireworksShowPlaying;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      onClick={handleSkyClick}
      className={`fixed inset-0 z-50 flex flex-col justify-between px-4 pb-[calc(env(safe-area-inset-bottom)+20px)] pt-[calc(env(safe-area-inset-top)+14px)] select-none bg-[radial-gradient(circle_at_center,rgba(9,4,22,0.08)_0%,rgba(6,3,16,0.58)_100%)] ${
        phase !== 'simulating' ? 'cursor-crosshair' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Khoảnh khắc Giao Thừa"
    >
      {/* Top Bar: Solar/Lunar Toggle & Close Button (completely hidden during fireworks show) */}
      <div className="w-full max-w-4xl mx-auto min-h-[40px] z-10">
        <AnimatePresence>
          {!hideUiForShow && (
            <motion.div
              key="ny-top-bar"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
              className="w-full flex items-center justify-between gap-2"
            >
              <div
                className="apple-segmented text-[12px]"
                role="group"
                aria-label="Chọn dịp Giao Thừa"
              >
                <button
                  type="button"
                  aria-pressed={selectedType === 'solar'}
                  onClick={() => handleSwitchType('solar')}
                  className={`min-h-[36px] px-3 sm:px-4 rounded-full font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                    selectedType === 'solar'
                      ? 'bg-white/[0.18] text-white shadow-[0_1px_2px_rgba(0,0,0,0.2)]'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  <span>🎆</span>
                  <span className="hidden xs:inline sm:inline">Tết Dương {solarShort}</span>
                  <span className="inline xs:hidden sm:hidden">Dương lịch</span>
                </button>
                <button
                  type="button"
                  aria-pressed={selectedType === 'lunar'}
                  onClick={() => handleSwitchType('lunar')}
                  className={`min-h-[36px] px-3 sm:px-4 rounded-full font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                    selectedType === 'lunar'
                      ? 'bg-white/[0.18] text-white shadow-[0_1px_2px_rgba(0,0,0,0.2)]'
                      : 'text-white/65 hover:text-white'
                  }`}
                >
                  <span>🧧</span>
                  <span className="hidden xs:inline sm:inline">
                    {lunarTarget.zodiacName ? `Tết ${lunarTarget.zodiacName}` : 'Tết Nguyên Đán'}
                  </span>
                  <span className="inline xs:hidden sm:hidden">Âm lịch</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="glass-dock min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-white/85 hover:text-white hover:bg-white/[0.14] transition-all active:scale-95 cursor-pointer shrink-0"
                aria-label="Đóng khoảnh khắc Giao Thừa"
                title="Đóng (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Main Dynamic Stage */}
      <div className="flex-1 flex flex-col items-center justify-center my-auto w-full max-w-2xl mx-auto">
        <AnimatePresence mode="wait">
          {phase === 'live' && (
            <motion.div
              key={`live-${selectedType}`}
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: -12 }}
              transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
              data-no-firework
              className="w-full max-w-lg glass-panel-glow rounded-[28px] p-5 sm:p-7 text-center space-y-5 cursor-default"
            >
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[12px] font-medium glass-clear text-[#F5C451] border border-[#F5C451]/30">
                  <span>{target.emoji}</span>
                  <span>{target.title}</span>
                </span>

                <p className="text-[12px] text-[var(--apple-label-2)] tabular-nums">
                  Mốc chuyển giao · 00:00 ngày {target.targetDateFormatted}
                </p>
              </div>

              {/* Live 4-tile Countdown */}
              <div className="grid grid-cols-4 gap-2 sm:gap-3" aria-live="polite">
                {[
                  { label: 'Ngày', value: String(countdown.days) },
                  { label: 'Giờ', value: padTwo(countdown.hours) },
                  { label: 'Phút', value: padTwo(countdown.minutes) },
                  { label: 'Giây', value: padTwo(countdown.seconds) },
                ].map((tile) => (
                  <div
                    key={tile.label}
                    className="rounded-[18px] bg-white/[0.06] border border-white/[0.14] py-3 sm:py-4 px-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                  >
                    <div className="text-2xl sm:text-4xl font-bold font-heading tabular-nums bg-gradient-to-b from-white via-amber-100 to-[#F5C451] bg-clip-text text-transparent leading-none">
                      {tile.value}
                    </div>
                    <div className="text-[11px] sm:text-[12px] text-white/65 mt-1.5">
                      {tile.label}
                    </div>
                  </div>
                ))}
              </div>

              <p className="text-[13px] sm:text-sm text-[var(--apple-label-2)] leading-[1.5]">
                Đúng <strong className="text-white">00:00</strong>, cả bầu trời sẽ rực sáng pháo hoa &amp; đèn trời đón năm mới cùng Lam. Hoặc nhấn bên dưới để trải nghiệm khoảnh khắc đếm ngược ngay bây giờ!
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={startTenSecondCountdown}
                  className="apple-btn-primary min-h-[46px] px-6 text-[14px]"
                >
                  <Timer className="w-4 h-4 text-[#F5C451]" />
                  <span>Đếm ngược 10 giây ngay</span>
                </button>

                {cosmicMood === 'newyear' ? (
                  <span className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full bg-emerald-500/18 border border-emerald-400/35 text-emerald-200 text-[12px] sm:text-[13px] font-medium">
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                    <span>Đang dùng bầu trời Giao Thừa</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleKeepNewYearSky}
                    className="apple-btn-glass min-h-[44px] px-4 text-[12px] sm:text-[13px]"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#F5C451]" />
                    <span>Giữ bầu trời Giao Thừa</span>
                  </button>
                )}
              </div>
            </motion.div>
          )}

          {phase === 'simulating' && (
            <motion.div
              key="simulating"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.08 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col items-center justify-center text-center space-y-6 w-full"
            >
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[13px] font-medium glass-clear text-amber-100 border border-[#F5C451]/35">
                <span>{target.emoji}</span>
                <span>Đếm ngược tới {target.shortLabel}...</span>
              </span>

              <div className="relative flex items-center justify-center w-44 h-44 sm:w-56 sm:h-56">
                {/* Expanding golden pulse ring on each tick */}
                {!reducedMotion && (
                  <motion.span
                    key={`ring-${simSeconds}`}
                    initial={{ scale: 0.72, opacity: 0.75 }}
                    animate={{ scale: 1.45, opacity: 0 }}
                    transition={{ duration: 0.9, ease: 'easeOut' }}
                    className="absolute inset-0 rounded-full border-2 border-[#F5C451]/70 pointer-events-none"
                    aria-hidden="true"
                  />
                )}

                <AnimatePresence mode="popLayout">
                  <motion.span
                    key={simSeconds}
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.38, y: -12 }}
                    animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                    exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.65, y: 12 }}
                    transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
                    className="text-8xl sm:text-[140px] font-black font-heading tabular-nums leading-none bg-gradient-to-b from-white via-[#FDE047] to-rose-400 bg-clip-text text-transparent drop-shadow-[0_0_32px_rgba(245,196,81,0.55)]"
                  >
                    {simSeconds}
                  </motion.span>
                </AnimatePresence>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={fireMidnightClimax}
                  className="apple-btn-primary min-h-[42px] px-5 text-[13px]"
                >
                  <Sparkles className="w-4 h-4 text-[#F5C451]" />
                  <span>Bỏ qua tới 00:00</span>
                </button>
                <button
                  type="button"
                  onClick={handleCancelSimulation}
                  className="apple-btn-glass min-h-[42px] px-4 text-[13px]"
                >
                  <span>Hủy</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Compact Floating Action Dock (shown only AFTER fireworks show completes) */}
      <div className="w-full flex flex-col items-center gap-2 pt-2 z-10 min-h-[56px]">
        <AnimatePresence>
          {phase === 'celebration' && !hideUiForShow && (
            <motion.div
              key="celebration-dock"
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.55, delay: 0.2, ease: [0.32, 0.72, 0, 1] }}
              data-no-firework
              className="flex flex-col items-center gap-2 cursor-default"
            >
              {SHOW_COMPANION_IN_CELEBRATION && (
                <div className="flex items-center gap-3 rounded-full glass-clear px-4 py-1.5 max-w-md text-left">
                  <img
                    src="/images/companion/dang-happy.png"
                    alt="Đăng chúc mừng năm mới"
                    className="w-8 h-8 object-contain shrink-0"
                    draggable={false}
                  />
                  <p className="text-[12px] text-white/90 truncate">
                    <strong className="text-[#F5C451]">Đăng: </strong>“{target.companionQuote}”
                  </p>
                </div>
              )}

              <div className="glass-dock rounded-full p-1.5 flex flex-wrap items-center justify-center gap-1.5">
                <button
                  type="button"
                  onClick={handleLaunchMoreFireworks}
                  className="apple-btn-primary min-h-[38px] px-4 text-[12.5px]"
                >
                  <Flame className="w-3.5 h-3.5 text-[#F5C451]" />
                  <span>Bắn thêm pháo hoa</span>
                </button>

                <button
                  type="button"
                  onClick={startTenSecondCountdown}
                  className="apple-btn-glass min-h-[38px] px-3.5 text-[12.5px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Đếm ngược 10s</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    audioManager.playButtonSfx();
                    setNewYearEveCelebration(false);
                    setNowTick(new Date());
                    setPhase('live');
                  }}
                  className="apple-btn-glass min-h-[38px] px-3.5 text-[12.5px]"
                >
                  <Clock className="w-3.5 h-3.5 text-sky-300" />
                  <span>Xem đồng hồ</span>
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {!hideUiForShow && (
            <motion.p
              key="ny-footer-hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, delay: 0.25 }}
              className="text-center text-[11px] text-white/55"
            >
              {phase === 'celebration'
                ? 'Chạm bất kỳ đâu trên bầu trời để bắn pháo hoa ✦'
                : 'Nhấn Esc để quay lại vũ trụ sinh nhật'}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

export function NewYearEveMoment() {
  const newYearEveOpen = useExperienceStore((state) => state.newYearEveOpen);

  return (
    <AnimatePresence>
      {newYearEveOpen && <NewYearEveContent key="ny-eve-session" />}
    </AnimatePresence>
  );
}
