import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight, Stars, Clock, CalendarHeart, Rocket, CalendarDays, ChevronDown } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import { birthdayConfig } from '@/config/birthday.config';
import { getBirthdayTimeStats } from '@/utils/birthdayTimeMachine';
import { getUpcomingEvents } from '@/utils/upcomingEvents';

export function GalaxyPortalScene() {
  const enterPortal = useExperienceStore((state) => state.enterPortal);
  const setMusicPlaying = useExperienceStore((state) => state.setMusicPlaying);
  const timeMachineMode = useExperienceStore((state) => state.timeMachineMode);
  const setTimeMachineMode = useExperienceStore((state) => state.setTimeMachineMode);
  const [isWarping, setIsWarping] = useState(false);
  const [showMoreEvents, setShowMoreEvents] = useState(false);

  const timeStats = useMemo(
    () =>
      getBirthdayTimeStats(
        birthdayConfig.birthdayDate,
        birthdayConfig.recipientNickname || birthdayConfig.recipientName
      ),
    []
  );

  const upcomingEvents = useMemo(() => getUpcomingEvents(new Date(), 3), []);
  const nearestEvent = upcomingEvents[0];

  const showPostBirthdayView = !timeStats.isBirthdayToday && timeMachineMode === 'today';

  const handleEnter = () => {
    setIsWarping(true);
    audioManager.playPortalSfx();
    setMusicPlaying(true);

    setTimeout(() => {
      enterPortal();
    }, 1100);
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center px-4 py-12 z-10 text-center select-none overflow-hidden">
      {/* Warp Speed Zoom Overlay */}
      {isWarping && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 2.5 }}
          transition={{ duration: 1.1, ease: 'easeInOut' }}
          className="fixed inset-0 pointer-events-none z-50 bg-[radial-gradient(circle,_rgba(255,255,255,0.9)_0%,_rgba(109,74,255,0.7)_40%,_rgba(7,8,23,1)_100%)]"
        />
      )}

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, ease: 'easeOut' }}
        className="max-w-2xl mx-auto space-y-6"
      >
        {/* Glowing Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel border-purple-500/40 text-purple-300 text-xs sm:text-sm font-medium tracking-wide">
          <Stars className="w-4 h-4 text-yellow-400 animate-spin" style={{ animationDuration: '6s' }} />
          <span>{birthdayConfig.hero.badge}</span>
        </div>

        {/* Cinematic Pre-title */}
        <p className="text-sm sm:text-base md:text-lg text-slate-300 font-light italic tracking-wider">
          “{birthdayConfig.hero.preTitle}”
        </p>

        {/* Hero Title */}
        <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight font-heading leading-tight bg-gradient-to-r from-white via-purple-200 to-cyan-300 bg-clip-text text-transparent drop-shadow-md">
          {birthdayConfig.hero.title}
        </h1>

        {/* Subtitle */}
        <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
          {birthdayConfig.hero.subtitle}
        </p>

        {/* Recipient highlight tag */}
        <div className="pt-2 flex flex-col items-center gap-3">
          <span className="inline-block px-5 py-2 rounded-2xl glass-panel-glow text-yellow-300 font-semibold text-base sm:text-lg tracking-wider border-yellow-400/30 text-glow-gold">
            ✦ Dành tặng: {birthdayConfig.recipientName} ✦
          </span>

          {/* Mode Toggle: Today vs Replay Birthday */}
          {!timeStats.isBirthdayToday && (
            <div className="inline-flex items-center p-1 rounded-full glass-panel border-purple-500/30 text-xs">
              <button
                type="button"
                onClick={() => {
                  audioManager.playButtonSfx();
                  setTimeMachineMode('today');
                }}
                className={`px-3.5 py-1.5 rounded-full font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                  timeMachineMode === 'today'
                    ? 'bg-gradient-to-r from-purple-600 to-cyan-500 text-white shadow-md'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Chế độ hôm nay</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audioManager.playButtonSfx();
                  setTimeMachineMode('birthday');
                }}
                className={`px-3.5 py-1.5 rounded-full font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                  timeMachineMode === 'birthday'
                    ? 'bg-gradient-to-r from-pink-500 to-yellow-500 text-white shadow-md'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <CalendarHeart className="w-3.5 h-3.5" />
                <span>Xem lại ngày 02/12</span>
              </button>
            </div>
          )}
        </div>

        {/* Post-Birthday Time Machine Card */}
        {showPostBirthdayView && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-xl mx-auto glass-panel rounded-2xl p-4 sm:p-5 border border-cyan-400/25 text-left space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                  Cỗ Máy Thời Gian Vũ Trụ
                </p>
                <h2 className="text-sm sm:text-base font-bold text-white">
                  {timeStats.greetingTitle}
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {timeStats.greetingMessage}
                </p>
                {timeStats.seasonalNote && (
                  <p className="text-xs text-yellow-200/90 pt-0.5">
                    {timeStats.seasonalNote}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2">
                <div className="text-[11px] text-slate-400">Từ sinh nhật tuổi {timeStats.currentAge}</div>
                <div className="text-sm sm:text-base font-bold text-yellow-300">
                  +{timeStats.daysSinceLastBirthday} ngày
                </div>
                <div className="text-[10px] text-slate-400">{timeStats.lastBirthdayFormatted}</div>
              </div>
              <div className="rounded-xl bg-white/5 border border-white/10 px-3 py-2">
                <div className="text-[11px] text-slate-400 flex items-center gap-1">
                  <Rocket className="w-3 h-3 text-cyan-300" />
                  Tới tuổi {timeStats.nextAge}
                </div>
                <div className="text-sm sm:text-base font-bold text-cyan-300">
                  Còn {timeStats.daysUntilNextBirthday} ngày
                </div>
                <div className="text-[10px] text-slate-400">{timeStats.nextBirthdayFormatted}</div>
              </div>
            </div>

            {/* Age year progress bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-[10px] text-slate-400">
                <span>Hành trình tuổi {timeStats.currentAge}</span>
                <span>{timeStats.yearProgressPercent}% ({timeStats.daysAlive.toLocaleString('vi-VN')} ngày trên Trái Đất)</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-800/80 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-cyan-400 transition-all duration-700"
                  style={{ width: `${Math.max(4, timeStats.yearProgressPercent)}%` }}
                />
              </div>
            </div>

            {/* Nearest Upcoming Shared Event */}
            {nearestEvent && (
              <div className="pt-1 border-t border-white/10 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playButtonSfx();
                    setShowMoreEvents((prev) => !prev);
                  }}
                  className="w-full flex items-center justify-between gap-2 text-left rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <CalendarDays className="w-3.5 h-3.5 text-pink-300 shrink-0" />
                    <span className="text-[11px] sm:text-xs text-slate-200 truncate">
                      Sắp tới: <strong className="text-white">{nearestEvent.emoji} {nearestEvent.title}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] font-semibold text-yellow-300">
                      {nearestEvent.isToday ? 'Hôm nay!' : `Còn ${nearestEvent.daysRemaining} ngày`}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
                        showMoreEvents ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                </button>

                {showMoreEvents && (
                  <div className="space-y-1.5 pl-1">
                    {upcomingEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-900/60 border border-white/5"
                      >
                        <div className="flex items-center gap-2">
                          <span>{ev.emoji}</span>
                          <div>
                            <span className="text-slate-200 font-medium">{ev.title}</span>
                            <span className="text-slate-500 ml-1.5">({ev.dateFormatted})</span>
                          </div>
                        </div>
                        <span className="text-cyan-300 font-semibold">
                          {ev.isToday ? 'Hôm nay!' : `${ev.daysRemaining} ngày`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}

        {/* Enter Universe Button */}
        <div className="pt-8 flex flex-col items-center justify-center gap-3">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleEnter}
            disabled={isWarping}
            className="group relative px-8 py-4 rounded-full bg-gradient-to-r from-purple-600 via-pink-600 to-cyan-500 text-white font-bold text-sm sm:text-base tracking-widest uppercase shadow-xl glow-purple hover:glow-pink transition-all duration-300 flex items-center gap-3 cursor-pointer overflow-hidden"
          >
            {/* Shimmer sweep effect */}
            <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            <Sparkles className="w-5 h-5 text-yellow-300 animate-pulse" />
            <span>{birthdayConfig.hero.ctaText}</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform" />
          </motion.button>

          <p className="text-[11px] text-slate-400 tracking-wider">
            {birthdayConfig.music.autoPlayPrompt}
          </p>
        </div>
      </motion.div>
    </div>
  );
}

