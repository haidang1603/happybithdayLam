import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, ArrowRight, Stars, Clock, CalendarHeart, Rocket, CalendarDays, ChevronDown } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import { birthdayConfig } from '@/config/birthday.config';
import { getBirthdayTimeStats } from '@/utils/birthdayTimeMachine';
import { getUpcomingEvents } from '@/utils/upcomingEvents';
import { getNewYearEveStatus } from '@/utils/newYearEve';

export function GalaxyPortalScene() {
  const enterPortal = useExperienceStore((state) => state.enterPortal);
  const setMusicPlaying = useExperienceStore((state) => state.setMusicPlaying);
  const timeMachineMode = useExperienceStore((state) => state.timeMachineMode);
  const setTimeMachineMode = useExperienceStore((state) => state.setTimeMachineMode);
  const openNewYearEve = useExperienceStore((state) => state.openNewYearEve);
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
  const nyStatus = useMemo(() => getNewYearEveStatus(new Date()), []);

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
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: [0.32, 0.72, 0, 1] }}
        className="max-w-2xl mx-auto space-y-5"
      >
        {/* Subtle Liquid Glass Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-clear text-white/85 text-xs sm:text-[13px] font-medium">
          <Stars className="w-3.5 h-3.5 text-[#F5C451] animate-spin" style={{ animationDuration: '8s' }} />
          <span>{birthdayConfig.hero.badge}</span>
        </div>

        {/* Cinematic Pre-title */}
        <p className="text-sm sm:text-[15px] text-[var(--apple-label-2)] font-normal italic">
          “{birthdayConfig.hero.preTitle}”
        </p>

        {/* Hero Title (Apple Display hierarchy) */}
        <h1 className="text-3xl sm:text-5xl md:text-[54px] font-bold tracking-[-0.03em] font-heading leading-[1.08] bg-gradient-to-b from-white via-white to-purple-200/90 bg-clip-text text-transparent">
          {birthdayConfig.hero.title}
        </h1>

        {/* Subtitle */}
        <p className="text-[var(--apple-label-2)] text-sm sm:text-[16px] max-w-xl mx-auto leading-[1.5]">
          {birthdayConfig.hero.subtitle}
        </p>

        {/* Recipient highlight tag */}
        <div className="pt-1 flex flex-col items-center gap-3.5">
          <span className="inline-flex items-center gap-2 px-5 py-2 rounded-full glass-clear text-[#F5C451] font-semibold text-sm sm:text-base tracking-[-0.01em]">
            ✦ Dành tặng: {birthdayConfig.recipientName} ✦
          </span>

          {/* Apple Segmented Control: Today vs Replay Birthday */}
          {!timeStats.isBirthdayToday && (
            <div className="apple-segmented text-[13px]" role="group" aria-label="Chế độ hiển thị ngày">
              <button
                type="button"
                aria-pressed={timeMachineMode === 'today'}
                onClick={() => {
                  audioManager.playButtonSfx();
                  setTimeMachineMode('today');
                }}
                className={`min-h-[36px] px-4 rounded-full font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                  timeMachineMode === 'today'
                    ? 'bg-white/[0.18] text-white shadow-[0_1px_2px_rgba(0,0,0,0.2)]'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Chế độ hôm nay</span>
              </button>
              <button
                type="button"
                aria-pressed={timeMachineMode === 'birthday'}
                onClick={() => {
                  audioManager.playButtonSfx();
                  setTimeMachineMode('birthday');
                }}
                className={`min-h-[36px] px-4 rounded-full font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                  timeMachineMode === 'birthday'
                    ? 'bg-white/[0.18] text-white shadow-[0_1px_2px_rgba(0,0,0,0.2)]'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                <CalendarHeart className="w-3.5 h-3.5" />
                <span>Xem lại ngày 02/12</span>
              </button>
            </div>
          )}
        </div>

        {/* Post-Birthday Time Machine Card (Apple Dark Standard Material, concentric radii) */}
        {showPostBirthdayView && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
            className="max-w-xl mx-auto glass-panel rounded-[24px] p-4 sm:p-5 text-left space-y-3.5"
          >
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-sky-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#F5C451]" />
                Cỗ Máy Thời Gian Vũ Trụ
              </p>
              <h2 className="text-[15px] sm:text-base font-semibold text-white tracking-[-0.01em]">
                {timeStats.greetingTitle}
              </h2>
              <p className="text-[13px] text-[var(--apple-label-2)] leading-[1.45]">
                {timeStats.greetingMessage}
              </p>
              {timeStats.seasonalNote && (
                <p className="text-[12px] text-[#F5C451]/95 pt-0.5">
                  {timeStats.seasonalNote}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-[16px] bg-white/[0.04] border border-white/[0.12] px-3.5 py-2.5">
                <div className="text-[12px] text-[var(--apple-label-2)]">Từ sinh nhật tuổi {timeStats.currentAge}</div>
                <div className="text-base sm:text-lg font-bold text-[#F5C451] tabular-nums mt-0.5">
                  +{timeStats.daysSinceLastBirthday} ngày
                </div>
                <div className="text-[11px] text-white/55 tabular-nums">{timeStats.lastBirthdayFormatted}</div>
              </div>
              <div className="rounded-[16px] bg-white/[0.04] border border-white/[0.12] px-3.5 py-2.5">
                <div className="text-[12px] text-[var(--apple-label-2)] flex items-center gap-1">
                  <Rocket className="w-3.5 h-3.5 text-sky-300" />
                  Tới tuổi {timeStats.nextAge}
                </div>
                <div className="text-base sm:text-lg font-bold text-sky-300 tabular-nums mt-0.5">
                  Còn {timeStats.daysUntilNextBirthday} ngày
                </div>
                <div className="text-[11px] text-white/55 tabular-nums">{timeStats.nextBirthdayFormatted}</div>
              </div>
            </div>

            {/* Age year progress bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] text-[var(--apple-label-2)] tabular-nums">
                <span>Hành trình tuổi {timeStats.currentAge}</span>
                <span>{timeStats.yearProgressPercent}% · {timeStats.daysAlive.toLocaleString('vi-VN')} ngày</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-white/[0.1] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#7c5cff] via-pink-400 to-sky-300 transition-all duration-700"
                  style={{ width: `${Math.max(4, timeStats.yearProgressPercent)}%` }}
                />
              </div>
            </div>

            {/* Nearest Upcoming Shared Event */}
            {nearestEvent && (
              <div className="pt-2 border-t border-white/[0.08] space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    audioManager.playButtonSfx();
                    setShowMoreEvents((prev) => !prev);
                  }}
                  className="w-full min-h-[40px] flex items-center justify-between gap-2 text-left rounded-[14px] bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.12] px-3.5 py-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <CalendarDays className="w-4 h-4 text-rose-300 shrink-0" />
                    <span className="text-[12px] text-white/85 truncate">
                      Sắp tới: <strong className="text-white">{nearestEvent.emoji} {nearestEvent.title}</strong>
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[12px] font-semibold text-[#F5C451] tabular-nums">
                      {nearestEvent.isToday ? 'Hôm nay!' : `Còn ${nearestEvent.daysRemaining} ngày`}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-white/55 transition-transform ${
                        showMoreEvents ? 'rotate-180' : ''
                      }`}
                    />
                  </div>
                </button>

                {showMoreEvents && (
                  <div className="space-y-1.5">
                    {upcomingEvents.map((ev) => {
                      const isNewYearEvent = ev.id === 'new-year' || ev.id === 'tet-lunar';
                      if (isNewYearEvent) {
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => {
                              audioManager.playButtonSfx();
                              openNewYearEve();
                            }}
                            className="w-full text-left flex items-center justify-between text-[12px] px-3 py-2 rounded-[12px] bg-amber-400/[0.08] hover:bg-amber-400/[0.16] border border-[#F5C451]/30 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span>{ev.emoji}</span>
                              <div className="truncate">
                                <span className="text-amber-100 font-medium">{ev.title}</span>
                                <span className="text-white/55 ml-1.5 tabular-nums">({ev.dateFormatted})</span>
                              </div>
                            </div>
                            <span className="text-[#F5C451] font-semibold tabular-nums shrink-0 ml-2">
                              {ev.isToday ? 'Mở ngay!' : `${ev.daysRemaining} ngày →`}
                            </span>
                          </button>
                        );
                      }
                      return (
                        <div
                          key={ev.id}
                          className="flex items-center justify-between text-[12px] px-3 py-2 rounded-[12px] bg-white/[0.04] border border-white/[0.12]"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span>{ev.emoji}</span>
                            <div className="truncate">
                              <span className="text-white/90 font-medium">{ev.title}</span>
                              <span className="text-white/50 ml-1.5 tabular-nums">({ev.dateFormatted})</span>
                            </div>
                          </div>
                          <span className="text-sky-300 font-semibold tabular-nums shrink-0 ml-2">
                            {ev.isToday ? 'Hôm nay!' : `${ev.daysRemaining} ngày`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}

        {/* New Year's Eve Quick Action Strip */}
        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={() => {
              audioManager.playButtonSfx();
              openNewYearEve();
            }}
            className="w-full max-w-xl min-h-[46px] flex items-center justify-between gap-3 px-4 py-2.5 rounded-[18px] glass-clear hover:bg-white/[0.12] border border-[#F5C451]/35 transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-2.5 min-w-0 text-left">
              <span className="text-lg leading-none shrink-0">{nyStatus.target.emoji}</span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-white truncate">
                  Khoảnh khắc Giao Thừa
                </p>
                <p className="text-[11px] text-amber-200/80 tabular-nums truncate">
                  {nyStatus.target.shortLabel} ·{' '}
                  {nyStatus.isCelebrationLive
                    ? 'Đang diễn ra!'
                    : nyStatus.countdown.days === 0
                      ? 'Đêm nay!'
                      : `Còn ${nyStatus.countdown.days} ngày`}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F5C451]/20 border border-[#F5C451]/40 text-[#F5C451] text-[12px] font-semibold shrink-0 group-hover:bg-[#F5C451]/30 transition-colors">
              Mở ngay
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </span>
          </button>
        </div>

        {/* Primary Apple CTA Button */}
        <div className="pt-5 flex flex-col items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleEnter}
            disabled={isWarping}
            className="apple-btn-primary min-h-[48px] px-7 text-[15px] tracking-[-0.01em] group"
          >
            <Sparkles className="w-4 h-4 text-[#F5C451]" />
            <span>{birthdayConfig.hero.ctaText}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </button>

          <p className="text-[12px] text-[var(--apple-label-2)]">
            {birthdayConfig.music.autoPlayPrompt}
          </p>
        </div>
      </motion.div>
    </div>
  );
}

