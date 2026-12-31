import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, RotateCcw, Heart, Stars, Share2, Images, X, Check, Clock } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { triggerStarShower } from '@/components/effects/ConfettiBurst';
import { audioManager } from '@/utils/audioManager';
import { birthdayConfig } from '@/config/birthday.config';
import { getBirthdayTimeStats } from '@/utils/birthdayTimeMachine';

const DEFAULT_FINALE_AVATAR = '/images/memories/my_lam_finale.jpg';

export function FinaleScene() {
  const resetExperience = useExperienceStore((state) => state.resetExperience);
  const timeMachineMode = useExperienceStore((state) => state.timeMachineMode);
  const triggerFireworkSalvo = useExperienceStore((state) => state.triggerFireworkSalvo);
  const queueFireworkAt = useExperienceStore((state) => state.queueFireworkAt);
  const fireworksShowPlaying = useExperienceStore((state) => state.fireworksShowPlaying);
  const [selectedAvatar, setSelectedAvatar] = useState(DEFAULT_FINALE_AVATAR);
  const [isAvatarPickerOpen, setIsAvatarPickerOpen] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const timeStats = useMemo(
    () =>
      getBirthdayTimeStats(
        birthdayConfig.birthdayDate,
        birthdayConfig.recipientNickname || birthdayConfig.recipientName
      ),
    []
  );

  useEffect(() => {
    // Trigger celebratory star shower on mounting
    triggerStarShower();
  }, []);

  // Close Avatar Picker modal on Escape key
  useEffect(() => {
    if (!isAvatarPickerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsAvatarPickerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAvatarPickerOpen]);

  const handleRestart = () => {
    audioManager.playPortalSfx();
    resetExperience();
  };

  const handleCopyLink = async () => {
    audioManager.playButtonSfx();
    const url = window.location.href;
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        copied = document.execCommand('copy');
      } finally {
        document.body.removeChild(textarea);
      }
    }
    if (copied) {
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2500);
    }
  };

  const handleSkyClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest('button, a, input, [role="dialog"], [data-no-firework]')) return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = 1 - (e.clientY / window.innerHeight) * 2;
    queueFireworkAt(nx, ny);
  };

  return (
    <div
      onClick={handleSkyClick}
      className="relative min-h-screen flex flex-col justify-between items-center px-4 pt-20 sm:pt-16 pb-28 z-10 select-none text-center cursor-crosshair"
    >
      {/* Top Tag */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: fireworksShowPlaying ? 0 : 1, y: fireworksShowPlaying ? -10 : 0 }}
        transition={{ duration: 0.6, ease: [0.32, 0.72, 0, 1] }}
        className={`max-w-xl mx-auto ${fireworksShowPlaying ? 'pointer-events-none' : ''}`}
        aria-hidden={fireworksShowPlaying}
      >
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[12px] font-medium glass-clear text-white/90">
          <Stars className="w-3.5 h-3.5 text-[#F5C451] animate-spin" style={{ animationDuration: '8s' }} />
          Khép lại hành trình vũ trụ
        </span>
      </motion.div>

      {/* Center Grand Card (Compact Translucent Apple Glass) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{
          opacity: fireworksShowPlaying ? 0 : 1,
          scale: fireworksShowPlaying ? 0.96 : 1,
          y: fireworksShowPlaying ? 10 : 0,
        }}
        transition={{ duration: 0.65, ease: [0.32, 0.72, 0, 1] }}
        data-no-firework
        className={`max-w-lg w-full mx-auto my-auto glass-panel p-5 sm:p-7 rounded-[24px] space-y-3.5 cursor-default ${
          fireworksShowPlaying ? 'pointer-events-none' : ''
        }`}
        aria-hidden={fireworksShowPlaying}
      >
        {/* Featured Portrait with orbiting sparkling stardust & optional album avatar picker */}
        <div className="relative w-24 h-24 sm:w-28 sm:h-28 mx-auto">
          <button
            type="button"
            onClick={() => {
              audioManager.playButtonSfx();
              setIsAvatarPickerOpen(true);
            }}
            className="w-full h-full rounded-full p-1 bg-gradient-to-tr from-yellow-400 via-pink-500 to-cyan-400 shadow-2xl glow-gold block cursor-pointer hover:scale-[1.03] active:scale-[0.98] transition-transform group"
            title="Nhấn để chọn ảnh đại diện từ album"
          >
            <img
              src={selectedAvatar}
              alt={birthdayConfig.recipientName}
              className="w-full h-full object-cover rounded-full"
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-slate-900/90 border border-yellow-300/60 text-yellow-300 flex items-center justify-center shadow-lg group-hover:bg-purple-600 group-hover:text-white transition-colors">
              <Images className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Tiny glowing stardust around the portrait */}
          {[...Array(8)].map((_, i) => (
            <div
              key={`orbit-dust-${i}`}
              className="absolute rounded-full pointer-events-none animate-pulse"
              style={{
                width: i % 2 === 0 ? '3.5px' : '2px',
                height: i % 2 === 0 ? '3.5px' : '2px',
                left: `${50 + 58 * Math.cos((i * Math.PI) / 4)}%`,
                top: `${50 + 58 * Math.sin((i * Math.PI) / 4)}%`,
                transform: 'translate(-50%, -50%)',
                backgroundColor: i % 3 === 0 ? '#fde047' : i % 2 === 0 ? '#67e8f9' : '#f472b6',
                boxShadow: i % 3 === 0 
                  ? '0 0 6px #fde047, 0 0 10px rgba(253,224,71,0.8)' 
                  : '0 0 6px #67e8f9, 0 0 10px rgba(103,232,249,0.8)',
                animationDuration: `${1.5 + (i % 3) * 0.5}s`,
                animationDelay: `${i * 0.25}s`,
              }}
            />
          ))}
        </div>

        <p className="text-xs sm:text-[13px] text-[#F5C451]/95 font-normal italic leading-[1.45] max-w-md mx-auto">
          {birthdayConfig.finale.quote}
        </p>

        <h1 className="text-2xl sm:text-4xl font-bold font-heading tracking-[-0.03em] leading-[1.1] bg-gradient-to-b from-white via-white to-[#F5C451] bg-clip-text text-transparent">
          {birthdayConfig.finale.heading}
        </h1>

        <p className="text-xs sm:text-[13px] text-[var(--apple-label-2)] max-w-md mx-auto leading-[1.45]">
          {birthdayConfig.finale.subheading}
        </p>

        {/* Post-birthday milestone pill */}
        {!timeStats.isBirthdayToday && timeMachineMode === 'today' && (
          <div className="inline-flex flex-wrap items-center justify-center gap-1.5 px-3.5 py-1 rounded-full bg-white/[0.04] border border-white/[0.12] text-[11px] sm:text-[12px] text-white/85 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-[#F5C451]" />
            <span>
              Ngày thứ <strong className="text-[#F5C451]">{timeStats.daysSinceLastBirthday}</strong> sau sinh nhật tuổi {timeStats.currentAge}
            </span>
            <span className="text-white/30">·</span>
            <span>
              Còn <strong className="text-sky-300">{timeStats.daysUntilNextBirthday} ngày</strong> tới tuổi {timeStats.nextAge}
            </span>
          </div>
        )}

        {/* Highlight Badge */}
        <div className="pt-0.5">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.05] border border-white/[0.12]">
            <Heart className="w-3.5 h-3.5 text-rose-400 fill-current animate-pulse" />
            <span className="font-heading font-semibold text-[12px] sm:text-[13px] text-white tracking-[-0.01em]">
              Mãi là những người bạn tốt nhất
            </span>
          </div>
        </div>
      </motion.div>

      {/* Bottom Actions */}
      <div
        className={`flex flex-wrap items-center justify-center gap-2.5 pt-4 transition-opacity duration-700 ${
          fireworksShowPlaying ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
        aria-hidden={fireworksShowPlaying}
      >
        <button
          type="button"
          onClick={() => {
            audioManager.playFireworkLaunchSfx();
            triggerFireworkSalvo();
          }}
          className="apple-btn-glass min-h-[44px] px-5 text-[13px] border border-[#F5C451]/35 text-amber-100"
        >
          <Sparkles className="w-4 h-4 text-[#F5C451]" />
          <span>Bắn pháo hoa</span>
        </button>

        <button
          type="button"
          onClick={handleRestart}
          className="apple-btn-primary min-h-[44px] px-6 text-[13px]"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{birthdayConfig.finale.replayButtonText}</span>
        </button>

        <button
          type="button"
          onClick={handleCopyLink}
          className={`min-h-[44px] px-5 rounded-full font-medium text-[13px] transition-all flex items-center gap-2 cursor-pointer border ${
            linkCopied
              ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-200'
              : 'apple-btn-glass'
          }`}
        >
          {linkCopied ? (
            <>
              <Check className="w-4 h-4 text-emerald-300" />
              <span>Đã sao chép!</span>
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4 text-sky-300" />
              <span>Chia sẻ món quà</span>
            </>
          )}
        </button>
      </div>

      {/* Album Avatar Picker Apple Sheet */}
      <AnimatePresence>
        {isAvatarPickerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsAvatarPickerOpen(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Chọn ảnh đại diện từ album"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.26, ease: [0.32, 0.72, 0, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl glass-panel-glow rounded-[26px] p-5 space-y-3.5 text-left"
            >
              <div className="apple-sheet-grabber" aria-hidden="true" />
              <div className="flex items-center justify-between border-b border-white/[0.1] pb-2.5">
                <div className="flex items-center gap-2">
                  <Images className="w-4 h-4 text-yellow-300" />
                  <h3 className="text-sm sm:text-base font-bold text-white font-heading">
                    Chọn ảnh đại diện từ album
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  {selectedAvatar !== DEFAULT_FINALE_AVATAR && (
                    <button
                      type="button"
                      onClick={() => {
                        audioManager.playButtonSfx();
                        setSelectedAvatar(DEFAULT_FINALE_AVATAR);
                        setIsAvatarPickerOpen(false);
                      }}
                      className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/10 hover:bg-white/20 text-yellow-200 transition-colors cursor-pointer"
                    >
                      Ảnh mặc định
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsAvatarPickerOpen(false)}
                    className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    aria-label="Đóng"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-h-[56vh] overflow-y-auto pr-1">
                {birthdayConfig.memories.map((mem) => {
                  const isSelected = selectedAvatar === mem.image;
                  return (
                    <button
                      key={mem.id}
                      type="button"
                      onClick={() => {
                        audioManager.playButtonSfx();
                        setSelectedAvatar(mem.image);
                        setIsAvatarPickerOpen(false);
                      }}
                      className={`relative rounded-xl p-1 transition-all cursor-pointer group ${
                        isSelected
                          ? 'ring-2 ring-yellow-400 bg-yellow-400/20'
                          : 'bg-white/5 hover:bg-white/15 border border-white/10'
                      }`}
                    >
                      <div className="aspect-square w-full rounded-lg overflow-hidden bg-slate-950/70 flex items-center justify-center">
                        <img
                          src={mem.image}
                          alt={mem.title}
                          className="w-full h-full object-contain"
                          loading="lazy"
                        />
                      </div>
                      {isSelected && (
                        <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-yellow-400 text-slate-950 flex items-center justify-center shadow">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

