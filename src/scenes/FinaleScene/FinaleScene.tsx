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
  const [selectedAvatar, setSelectedAvatar] = useState(DEFAULT_FINALE_AVATAR);
  const [isAvatarPickerOpen, setIsAvatarPickerOpen] = useState(false);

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

  const handleRestart = () => {
    audioManager.playPortalSfx();
    resetExperience();
  };

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      alert('Đã sao chép liên kết vũ trụ sinh nhật!');
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between items-center px-4 pt-16 pb-28 z-10 select-none text-center">
      {/* Top Tag */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="max-w-xl mx-auto space-y-2"
      >
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r from-yellow-500/20 via-purple-500/20 to-pink-500/20 text-yellow-300 border border-yellow-400/40 glow-gold">
          <Stars className="w-4 h-4 text-yellow-400 animate-spin" style={{ animationDuration: '5s' }} />
          KHÉP LẠI HÀNH TRÌNH VŨ TRỤ
        </span>
      </motion.div>

      {/* Center Grand Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.0, ease: 'easeOut' }}
        className="max-w-2xl mx-auto my-auto glass-panel-glow p-6 sm:p-10 rounded-3xl border-yellow-400/40 shadow-2xl space-y-5"
      >
        {/* Featured Portrait with orbiting sparkling stardust & optional album avatar picker */}
        <div className="relative w-28 h-28 sm:w-36 sm:h-36 mx-auto">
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
            <span className="absolute -bottom-1 -right-1 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-slate-900/90 border border-yellow-300/60 text-yellow-300 flex items-center justify-center shadow-lg group-hover:bg-purple-600 group-hover:text-white transition-colors">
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

        <p className="text-sm sm:text-base text-yellow-200 font-light italic leading-relaxed">
          {birthdayConfig.finale.quote}
        </p>

        <h1 className="text-3xl sm:text-5xl md:text-6xl font-black font-heading tracking-tight bg-gradient-to-r from-yellow-300 via-pink-300 to-cyan-300 bg-clip-text text-transparent text-glow-gold">
          {birthdayConfig.finale.heading}
        </h1>

        <p className="text-slate-200 text-xs sm:text-sm md:text-base max-w-lg mx-auto leading-relaxed">
          {birthdayConfig.finale.subheading}
        </p>

        {/* Post-birthday milestone pill */}
        {!timeStats.isBirthdayToday && timeMachineMode === 'today' && (
          <div className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-cyan-400/30 text-xs text-cyan-200">
            <Clock className="w-3.5 h-3.5 text-yellow-300" />
            <span>
              Ngày thứ <strong className="text-yellow-300">{timeStats.daysSinceLastBirthday}</strong> sau sinh nhật tuổi {timeStats.currentAge}
            </span>
            <span className="text-slate-500">•</span>
            <span>
              Còn <strong className="text-cyan-300">{timeStats.daysUntilNextBirthday} ngày</strong> tới tuổi {timeStats.nextAge}
            </span>
          </div>
        )}

        {/* Highlight Card for Recipient */}
        <div className="pt-2">
          <div className="inline-block p-1 rounded-2xl bg-gradient-to-r from-pink-500 via-purple-500 to-cyan-400 shadow-xl">
            <div className="bg-slate-950 px-6 py-3 rounded-[14px] flex items-center gap-3">
              <Heart className="w-5 h-5 text-pink-500 fill-current animate-pulse" />
              <span className="font-heading font-bold text-sm sm:text-base text-white tracking-wider">
                MÃI LÀ NHỮNG NGƯỜI BẠN TỐT NHẤT!
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Bottom Actions */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-4">
        <button
          onClick={handleRestart}
          className="px-5 py-2 rounded-full bg-gradient-to-r from-purple-600 via-pink-600 to-amber-500 text-white font-bold text-xs tracking-wider uppercase shadow-xl glow-gold hover:scale-105 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{birthdayConfig.finale.replayButtonText}</span>
        </button>

        <button
          onClick={handleCopyLink}
          className="px-4 py-2 rounded-full glass-panel text-slate-300 hover:text-white font-medium text-xs tracking-wider uppercase transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5 text-cyan-400" />
          <span>Chia sẻ món quà</span>
        </button>
      </div>

      {/* Album Avatar Picker Modal */}
      <AnimatePresence>
        {isAvatarPickerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsAvatarPickerOpen(false)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl glass-panel-glow rounded-3xl p-4 sm:p-5 border border-yellow-400/35 shadow-2xl space-y-3 text-left"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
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

