import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Settings, Sparkles, Check, Palette, X, Smartphone, Share, PlusSquare, Download } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { COSMIC_MOOD_OPTIONS, getMoodOption, resolveCosmicMood } from '@/utils/cosmicMood';
import { audioManager } from '@/utils/audioManager';
import { usePwaInstall } from '@/utils/pwaInstall';

export function AccessibilityBar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMoodOpen, setIsMoodOpen] = useState(false);
  const [isInstallOpen, setIsInstallOpen] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isLowPerformance = useExperienceStore((state) => state.isLowPerformance);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);
  const cosmicMood = useExperienceStore((state) => state.cosmicMood);
  const newYearEveOpen = useExperienceStore((state) => state.newYearEveOpen);
  const fireworksShowPlaying = useExperienceStore((state) => state.fireworksShowPlaying);
  const openNewYearEve = useExperienceStore((state) => state.openNewYearEve);
  const setLowPerformance = useExperienceStore((state) => state.setLowPerformance);
  const setReducedMotion = useExperienceStore((state) => state.setReducedMotion);
  const setCosmicMood = useExperienceStore((state) => state.setCosmicMood);
  const { uiState, triggerInstall } = usePwaInstall();

  const resolvedMood = useMemo(() => resolveCosmicMood(cosmicMood), [cosmicMood]);
  const activeMoodOption = useMemo(() => getMoodOption(resolvedMood), [resolvedMood]);

  // Close menus on outside click or Escape key
  useEffect(() => {
    if (!isOpen && !isMoodOpen && !isInstallOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setIsMoodOpen(false);
        setIsInstallOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setIsMoodOpen(false);
        setIsInstallOpen(false);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isMoodOpen, isInstallOpen]);

  if (newYearEveOpen || fireworksShowPlaying) {
    return null;
  }

  return (
    <div ref={containerRef} className="fixed top-[calc(env(safe-area-inset-top)+14px)] left-4 z-40">
      <div className="relative flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            audioManager.playButtonSfx();
            setIsOpen(!isOpen);
            setIsMoodOpen(false);
            setIsInstallOpen(false);
          }}
          className="glass-dock min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-white/85 hover:text-white hover:bg-white/[0.12] transition-all active:scale-95 cursor-pointer"
          title="Cài đặt trải nghiệm & hiệu suất"
          aria-label="Cài đặt trải nghiệm"
          aria-expanded={isOpen}
        >
          <Settings className="w-[17px] h-[17px]" />
        </button>

        {/* Quick Mood Switcher Pill */}
        <button
          type="button"
          onClick={() => {
            audioManager.playButtonSfx();
            setIsMoodOpen(!isMoodOpen);
            setIsOpen(false);
            setIsInstallOpen(false);
          }}
          className="glass-dock min-h-[40px] px-3.5 rounded-full text-white/90 hover:text-white hover:bg-white/[0.12] transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 text-[12px] font-medium"
          title="Chọn tâm trạng bầu trời hôm nay"
          aria-label="Chọn tâm trạng bầu trời hôm nay"
          aria-expanded={isMoodOpen}
        >
          <span className="text-sm leading-none">{activeMoodOption.emoji}</span>
          <span className="hidden sm:inline">{activeMoodOption.shortLabel}</span>
          {cosmicMood === 'auto' && (
            <span className="text-[11px] text-white/55 hidden md:inline">Auto</span>
          )}
        </button>

        {/* Quick New Year's Eve Moment Pill */}
        <button
          type="button"
          onClick={() => {
            audioManager.playButtonSfx();
            setIsOpen(false);
            setIsMoodOpen(false);
            setIsInstallOpen(false);
            openNewYearEve();
          }}
          className="glass-dock min-h-[40px] px-3 rounded-full text-amber-100 hover:text-white hover:bg-white/[0.12] border border-[#F5C451]/30 transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 text-[12px] font-medium"
          title="Mở khoảnh khắc Giao Thừa"
          aria-label="Mở khoảnh khắc Giao Thừa"
        >
          <span className="text-sm leading-none">🎆</span>
          <span className="hidden sm:inline">Giao Thừa</span>
        </button>

        {/* Compact Quick PWA Install Pill (hidden once installed as standalone app) */}
        {uiState !== 'installed' && (
          <button
            type="button"
            onClick={async () => {
              audioManager.playButtonSfx();
              setIsOpen(false);
              setIsMoodOpen(false);
              if (uiState === 'native-prompt') {
                await triggerInstall();
              } else {
                setIsInstallOpen((prev) => !prev);
              }
            }}
            className="glass-dock min-h-[40px] px-3 rounded-full text-amber-100 hover:text-white hover:bg-white/[0.12] border border-[#F5C451]/30 transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 text-[12px] font-medium"
            title="Tải ứng dụng lên màn hình chính"
            aria-label="Tải ứng dụng lên màn hình chính"
            aria-expanded={uiState !== 'native-prompt' ? isInstallOpen : undefined}
          >
            <Download className="w-3.5 h-3.5 text-[#F5C451] shrink-0" />
            <span>Tải app</span>
          </button>
        )}

        <AnimatePresence>
          {isOpen && (
            <motion.div
              key="settings-panel"
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.32, 0.72, 0, 1] }}
              className="absolute top-[50px] left-0 w-[290px] glass-dock rounded-[22px] p-3.5 text-xs space-y-3"
            >
              <div className="flex items-center justify-between px-1">
                <span className="text-[13px] font-semibold text-white flex items-center gap-1.5 tracking-[-0.01em]">
                  <Sparkles className="w-3.5 h-3.5 text-[#F5C451]" /> Cài đặt hiển thị
                </span>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Đóng cài đặt"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Apple Inset Grouped List */}
              <div className="rounded-[16px] bg-white/[0.06] border border-white/[0.08] divide-y divide-white/[0.08] overflow-hidden">
                <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-white leading-tight">Tiết kiệm pin &amp; RAM</p>
                    <p className="text-[11px] text-[var(--apple-label-2)] mt-0.5 leading-snug">Giảm hạt sao 3D &amp; antialias</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isLowPerformance}
                    aria-label="Bật chế độ tiết kiệm pin và RAM"
                    onClick={() => setLowPerformance(!isLowPerformance)}
                    className="apple-switch"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-white leading-tight">Giảm chuyển động</p>
                    <p className="text-[11px] text-[var(--apple-label-2)] mt-0.5 leading-snug">Dịu mắt hơn khi xem lâu</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={reducedMotion}
                    aria-label="Bật chế độ giảm chuyển động"
                    onClick={() => setReducedMotion(!reducedMotion)}
                    className="apple-switch"
                  />
                </div>
              </div>

              {/* PWA Install Row */}
              <div className="rounded-[16px] bg-white/[0.06] border border-white/[0.08] overflow-hidden">
                {uiState === 'installed' ? (
                  <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Smartphone className="w-4 h-4 text-emerald-300 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium text-white leading-tight">Ứng dụng màn hình chính</p>
                        <p className="text-[11px] text-[var(--apple-label-2)] mt-0.5 leading-snug">Đang mở ở chế độ toàn màn hình</p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-400/35 text-[11px] font-semibold shrink-0">
                      <Check className="w-3 h-3" />
                      Đã cài
                    </span>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={async () => {
                        audioManager.playButtonSfx();
                        if (uiState === 'native-prompt') {
                          await triggerInstall();
                        } else {
                          setShowInstallGuide((prev) => !prev);
                        }
                      }}
                      className="w-full text-left flex items-center justify-between gap-3 px-3.5 py-3 hover:bg-white/[0.08] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Smartphone className="w-4 h-4 text-[#F5C451] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-white leading-tight">Cài lên màn hình chính</p>
                          <p className="text-[11px] text-[var(--apple-label-2)] mt-0.5 leading-snug">
                            Mở nhanh toàn màn hình như app riêng
                          </p>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-[#F5C451]/20 text-[#F5C451] border border-[#F5C451]/35 text-[11px] font-semibold shrink-0">
                        {uiState === 'native-prompt' ? 'Cài ngay' : 'Hướng dẫn'}
                      </span>
                    </button>

                    {showInstallGuide && uiState === 'ios-guide' && (
                      <div className="px-3.5 pb-3 pt-2 border-t border-white/[0.08] space-y-1.5 text-[11px] text-white/80 leading-snug">
                        <p className="flex items-center gap-1.5">
                          <Share className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                          <span>1. Nhấn nút <strong>Chia sẻ</strong> ở thanh dưới Safari</span>
                        </p>
                        <p className="flex items-center gap-1.5">
                          <PlusSquare className="w-3.5 h-3.5 text-[#F5C451] shrink-0" />
                          <span>2. Chọn <strong>&ldquo;Thêm vào MH chính&rdquo;</strong></span>
                        </p>
                        <p className="pl-5 text-white/65">
                          3. Nhấn <strong>&ldquo;Thêm&rdquo;</strong> để mở toàn màn hình như app
                        </p>
                      </div>
                    )}

                    {showInstallGuide && uiState === 'manual-guide' && (
                      <p className="px-3.5 pb-3 pt-2 border-t border-white/[0.08] text-[11px] text-white/75 leading-snug">
                        Mở menu trình duyệt → chọn <strong>&ldquo;Cài đặt ứng dụng&rdquo;</strong> hoặc <strong>&ldquo;Thêm vào màn hình chính&rdquo;</strong>.
                      </p>
                    )}
                  </>
                )}
              </div>

              <p className="text-[11px] text-[var(--apple-label-2)] text-center pb-0.5">
                Galaxy Birthday Universe · v2.1
              </p>
            </motion.div>
          )}

          {isMoodOpen && (
            <motion.div
              key="mood-panel"
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.32, 0.72, 0, 1] }}
              className="absolute top-[50px] left-0 w-[300px] glass-dock rounded-[22px] p-3.5 text-xs space-y-2.5"
            >
              <div className="flex items-center justify-between px-1">
                <span className="text-[13px] font-semibold text-white flex items-center gap-1.5 tracking-[-0.01em]">
                  <Palette className="w-3.5 h-3.5 text-sky-300" /> Tâm trạng bầu trời
                </span>
                <button
                  type="button"
                  onClick={() => setIsMoodOpen(false)}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Đóng bảng chọn tâm trạng"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="rounded-[16px] bg-white/[0.06] border border-white/[0.08] divide-y divide-white/[0.08] overflow-hidden">
                {COSMIC_MOOD_OPTIONS.map((option) => {
                  const isSelected = cosmicMood === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        audioManager.playButtonSfx();
                        setCosmicMood(option.id);
                        setIsMoodOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 transition-colors cursor-pointer flex items-center justify-between gap-2.5 ${
                        isSelected
                          ? 'bg-white/[0.12] text-white'
                          : 'text-white/85 hover:bg-white/[0.08]'
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="text-base leading-none mt-0.5 shrink-0">{option.emoji}</span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium leading-tight">{option.label}</p>
                          <p className="text-[11px] text-[var(--apple-label-2)] mt-0.5 leading-snug">
                            {option.description}
                          </p>
                        </div>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-[#F5C451] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {isInstallOpen && uiState !== 'installed' && (
            <motion.div
              key="install-panel"
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.32, 0.72, 0, 1] }}
              className="absolute top-[50px] left-0 w-[276px] glass-dock rounded-[20px] p-3.5 text-xs space-y-2.5"
            >
              <div className="flex items-center justify-between px-0.5">
                <span className="text-[13px] font-semibold text-white flex items-center gap-1.5 tracking-[-0.01em]">
                  <Smartphone className="w-3.5 h-3.5 text-[#F5C451]" /> Cài lên màn hình chính
                </span>
                <button
                  type="button"
                  onClick={() => setIsInstallOpen(false)}
                  className="w-7 h-7 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Đóng hướng dẫn cài đặt"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {uiState === 'ios-guide' ? (
                <div className="rounded-[14px] bg-white/[0.06] border border-white/[0.08] px-3 py-2.5 space-y-1.5 text-[11px] text-white/85 leading-snug">
                  <p className="flex items-center gap-1.5">
                    <Share className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    <span>1. Nhấn <strong>Chia sẻ</strong> ở thanh dưới Safari</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <PlusSquare className="w-3.5 h-3.5 text-[#F5C451] shrink-0" />
                    <span>2. Chọn <strong>&ldquo;Thêm vào MH chính&rdquo;</strong></span>
                  </p>
                  <p className="pl-5 text-white/70">
                    3. Nhấn <strong>&ldquo;Thêm&rdquo;</strong> để mở toàn màn hình như app
                  </p>
                </div>
              ) : (
                <p className="rounded-[14px] bg-white/[0.06] border border-white/[0.08] px-3 py-2.5 text-[11px] text-white/80 leading-snug">
                  Mở menu trình duyệt → chọn <strong>&ldquo;Cài đặt ứng dụng&rdquo;</strong> hoặc <strong>&ldquo;Thêm vào màn hình chính&rdquo;</strong>.
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

