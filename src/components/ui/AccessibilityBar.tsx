import { useMemo, useState } from 'react';
import { Settings, Sparkles, Check, Palette } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { COSMIC_MOOD_OPTIONS, getMoodOption, resolveCosmicMood } from '@/utils/cosmicMood';
import { audioManager } from '@/utils/audioManager';

export function AccessibilityBar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMoodOpen, setIsMoodOpen] = useState(false);
  const isLowPerformance = useExperienceStore((state) => state.isLowPerformance);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);
  const cosmicMood = useExperienceStore((state) => state.cosmicMood);
  const setLowPerformance = useExperienceStore((state) => state.setLowPerformance);
  const setReducedMotion = useExperienceStore((state) => state.setReducedMotion);
  const setCosmicMood = useExperienceStore((state) => state.setCosmicMood);

  const resolvedMood = useMemo(() => resolveCosmicMood(cosmicMood), [cosmicMood]);
  const activeMoodOption = useMemo(() => getMoodOption(resolvedMood), [resolvedMood]);

  return (
    <div className="fixed top-4 left-4 z-40">
      <div className="relative flex items-center gap-2">
        <button
          onClick={() => {
            setIsOpen(!isOpen);
            setIsMoodOpen(false);
          }}
          className="glass-dock p-2.5 rounded-full text-slate-300 hover:text-white transition-all shadow-lg active:scale-95 cursor-pointer"
          title="Cài đặt trải nghiệm &amp; hiệu suất"
          aria-label="Cài đặt trải nghiệm"
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* Quick Mood Switcher Pill */}
        <button
          type="button"
          onClick={() => {
            audioManager.playButtonSfx();
            setIsMoodOpen(!isMoodOpen);
            setIsOpen(false);
          }}
          className="glass-dock px-3 py-1.5 rounded-full text-slate-200 hover:text-white transition-all shadow-lg active:scale-95 cursor-pointer flex items-center gap-1.5 text-xs font-medium border border-white/15"
          title="Chọn tâm trạng bầu trời hôm nay"
        >
          <span>{activeMoodOption.emoji}</span>
          <span className="hidden sm:inline">{activeMoodOption.shortLabel}</span>
          {cosmicMood === 'auto' && (
            <span className="text-[10px] text-cyan-300 hidden md:inline">(Auto)</span>
          )}
        </button>

        {isOpen && (
          <div className="absolute top-12 left-0 w-64 glass-panel-glow rounded-2xl p-4 shadow-2xl text-xs space-y-3 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5 font-heading">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" /> Cài đặt hiển thị
              </span>
              <button
                onClick={() => setIsOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Low Performance Toggle */}
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-200">Tiết kiệm pin &amp; RAM</p>
                <p className="text-[10px] text-slate-400">Giảm bớt hạt sao 3D</p>
              </div>
              <button
                onClick={() => setLowPerformance(!isLowPerformance)}
                className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${
                  isLowPerformance ? 'bg-purple-600' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                    isLowPerformance ? 'translate-x-4' : ''
                  }`}
                />
              </button>
            </div>

            {/* Reduced Motion Toggle */}
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-200">Giảm chuyển động</p>
                <p className="text-[10px] text-slate-400">Dành cho ai dễ chóng mặt</p>
              </div>
              <button
                onClick={() => setReducedMotion(!reducedMotion)}
                className={`w-9 h-5 rounded-full transition-colors relative cursor-pointer ${
                  reducedMotion ? 'bg-purple-600' : 'bg-slate-700'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                    reducedMotion ? 'translate-x-4' : ''
                  }`}
                />
              </button>
            </div>

            <div className="pt-1 border-t border-white/10 text-[10px] text-slate-400 text-center">
              Galaxy Birthday Universe v2.0
            </div>
          </div>
        )}

        {isMoodOpen && (
          <div className="absolute top-12 left-0 w-72 glass-panel-glow rounded-2xl p-3.5 shadow-2xl text-xs space-y-2 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5 font-heading">
                <Palette className="w-3.5 h-3.5 text-cyan-300" /> Tâm trạng hôm nay
              </span>
              <button
                onClick={() => setIsMoodOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-1.5">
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
                    className={`w-full text-left px-2.5 py-2 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-2 ${
                      isSelected
                        ? 'bg-purple-500/25 border-purple-400/60 text-white shadow-sm'
                        : 'bg-white/5 border-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span className="text-sm leading-none mt-0.5">{option.emoji}</span>
                      <div>
                        <p className="font-semibold leading-tight">{option.label}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                          {option.description}
                        </p>
                      </div>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-cyan-300 shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

