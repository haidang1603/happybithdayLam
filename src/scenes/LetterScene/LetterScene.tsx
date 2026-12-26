import { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowRight, Feather, Clock } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import { birthdayConfig } from '@/config/birthday.config';
import { getBirthdayTimeStats } from '@/utils/birthdayTimeMachine';
import {
  TIME_CAPSULE_LETTERS,
  TimeCapsuleLetter,
  getTimeCapsuleStatus,
} from '@/utils/timeCapsule';
import { CosmicEnvelope } from '@/features/letter/CosmicEnvelope';
import { VintageLetterSheet, type FixedLetterRow } from '@/features/letter/VintageLetterSheet';
import { ReplyPostcardModal } from '@/features/letter/ReplyPostcardModal';

// Exact vertical positions (%) of the 28 ruled lines from top to bottom
const LINE_PERCENTAGES = [
  4.59, 8.11, 11.52, 14.84, 18.26, 21.58, 25.00, 28.32,
  31.74, 35.06, 38.48, 41.80, 45.21, 48.63, 51.95, 55.37,
  58.69, 62.11, 65.43, 68.85, 72.17, 75.59, 79.00, 82.32,
  85.74, 89.06, 92.48, 96.29,
];

// Exact line-by-line distribution across the 28 ruled lines
const LETTER_ROWS: FixedLetterRow[] = [
  { text: '', align: 'left' }, // Line 1
  { text: 'Vũ Trụ, ngày 02 tháng 12 năm 2026', align: 'right', isDate: true }, // Line 2
  { text: '', align: 'left' }, // Line 3
  { text: 'Gửi Lam thân mến!', align: 'left', isSalutation: true }, // Line 4
  { text: '', align: 'left' }, // Line 5
  { text: 'Chúc mừng sinh nhật nhé! 🎉', align: 'left', isBold: true }, // Line 6
  { text: 'Vậy là chú lại bước sang tuổi 20 rồi.', align: 'left' }, // Line 7
  { text: 'Nhìn lại chặng đường vừa qua, anh cảm thấy thật may mắn', align: 'left' }, // Line 8
  { text: 'khi luôn có sự đồng hành của một người bạn như chú.', align: 'left' }, // Line 9
  { text: '', align: 'left' }, // Line 10
  { text: 'Cảm ơn chú vì đã luôn là một người bạn biết lắng nghe,', align: 'left' }, // Line 11
  { text: 'luôn mang lại nguồn năng lượng tích cực cho mọi người,', align: 'left' }, // Line 12
  { text: 'và những trận cười thật thoải mái, sảng khoái.', align: 'left' }, // Line 13
  { text: 'Tình bạn của chúng mình không màu mè, không sến súa,', align: 'left' }, // Line 14
  { text: 'nhưng lúc nào cũng chân thật và ấm áp.', align: 'left' }, // Line 15
  { text: '', align: 'left' }, // Line 16
  { text: 'Bước sang tuổi 20 thật đẹp, chúc Lam luôn mạnh khỏe,', align: 'left' }, // Line 17
  { text: 'giữ vững nụ cười rạng rỡ và bản lĩnh kiên cường', align: 'left' }, // Line 18
  { text: 'để theo đuổi mọi ước mơ, mục tiêu mà chú đang ấp ủ.', align: 'left' }, // Line 19
  { text: 'Mong rằng cuộc sống sẽ đối xử thật dịu dàng với chú!', align: 'left' }, // Line 20
  { text: '', align: 'left' }, // Line 21
  { text: 'Cho dù vũ trụ có bao la và cuộc sống có bận rộn,', align: 'left' }, // Line 22
  { text: 'hãy nhớ rằng chú luôn có người bạn đồng hành ở đây.', align: 'left' }, // Line 23
  { text: 'Tuổi 20 thật rực rỡ và thành công nhé bạn của tôi! ✨', align: 'left', isAccent: true }, // Line 24
  { text: '', align: 'left' }, // Line 25
  { text: 'Cốt của chú,', align: 'center' }, // Line 26
  { text: `${birthdayConfig.senderName} ❤️`, align: 'center', isSignature: true }, // Line 27
  { text: 'Trái Đất — Ngày 02/12 đặc biệt của Lam', align: 'center', isNote: true }, // Line 28
];

export function LetterScene() {
  const [isOpen, setIsOpen] = useState(false);
  const [isUnsealing, setIsUnsealing] = useState(false);
  const [showHiddenQuote, setShowHiddenQuote] = useState(false);
  const [activeTab, setActiveTab] = useState<'birthday-letter' | 'time-capsule'>('birthday-letter');
  const [nowTick, setNowTick] = useState(() => new Date());
  const [openedCapsule, setOpenedCapsule] = useState<TimeCapsuleLetter | null>(null);
  const [unsealingCapsuleId, setUnsealingCapsuleId] = useState<string | null>(null);
  const [lockedNoticeId, setLockedNoticeId] = useState<string | null>(null);
  const [replyContext, setReplyContext] = useState<string | null>(null);

  const openTimerRef = useRef<number | null>(null);
  const capsuleTimerRef = useRef<number | null>(null);
  const lockedNoticeTimerRef = useRef<number | null>(null);

  const setLetterRead = useExperienceStore((state) => state.setLetterRead);
  const nextScene = useExperienceStore((state) => state.nextScene);
  const timeMachineMode = useExperienceStore((state) => state.timeMachineMode);

  const timeStats = useMemo(
    () =>
      getBirthdayTimeStats(
        birthdayConfig.birthdayDate,
        birthdayConfig.recipientNickname || birthdayConfig.recipientName
      ),
    []
  );

  // Clean up any pending timers on unmount
  useEffect(() => {
    return () => {
      if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
      if (capsuleTimerRef.current !== null) window.clearTimeout(capsuleTimerRef.current);
      if (lockedNoticeTimerRef.current !== null) window.clearTimeout(lockedNoticeTimerRef.current);
    };
  }, []);

  // Fold back opened Time Capsule letter on Escape key (only when Reply modal is closed)
  useEffect(() => {
    if (!openedCapsule || replyContext !== null) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        audioManager.playButtonSfx();
        setOpenedCapsule(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openedCapsule, replyContext]);

  useEffect(() => {
    if (activeTab !== 'time-capsule') return;
    const timer = window.setInterval(() => {
      setNowTick(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeTab]);

  const handleTabChange = (tab: 'birthday-letter' | 'time-capsule') => {
    audioManager.playButtonSfx();
    if (capsuleTimerRef.current !== null) {
      window.clearTimeout(capsuleTimerRef.current);
      capsuleTimerRef.current = null;
    }
    setUnsealingCapsuleId(null);
    setActiveTab(tab);
  };

  const handleOpenEnvelope = () => {
    if (isUnsealing || isOpen) return;
    setIsUnsealing(true);
    audioManager.playGiftOpenSfx();

    if (openTimerRef.current !== null) window.clearTimeout(openTimerRef.current);
    openTimerRef.current = window.setTimeout(() => {
      setIsOpen(true);
      setIsUnsealing(false);
      setLetterRead(true);
      audioManager.playChimeCelebration();
      openTimerRef.current = null;
    }, 800);
  };

  const handleFoldBack = () => {
    audioManager.playButtonSfx();
    setIsOpen(false);
  };

  const handleCapsuleClick = (capsule: TimeCapsuleLetter, isUnlocked: boolean) => {
    if (isUnlocked) {
      if (unsealingCapsuleId) return;
      audioManager.playGiftOpenSfx();
      setUnsealingCapsuleId(capsule.id);

      if (capsuleTimerRef.current !== null) window.clearTimeout(capsuleTimerRef.current);
      capsuleTimerRef.current = window.setTimeout(() => {
        setOpenedCapsule(capsule);
        setUnsealingCapsuleId(null);
        audioManager.playChimeCelebration();
        capsuleTimerRef.current = null;
      }, 750);
    } else {
      audioManager.playButtonSfx();
      setLockedNoticeId(capsule.id);
      if (lockedNoticeTimerRef.current !== null) window.clearTimeout(lockedNoticeTimerRef.current);
      lockedNoticeTimerRef.current = window.setTimeout(() => {
        setLockedNoticeId(null);
        lockedNoticeTimerRef.current = null;
      }, 2000);
    }
  };

  const handleFoldCapsule = () => {
    audioManager.playButtonSfx();
    setOpenedCapsule(null);
  };

  const handleNext = () => {
    audioManager.playButtonSfx();
    nextScene();
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between items-center px-3 pt-14 sm:pt-8 pb-24 z-10 select-none overflow-hidden">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.32, 0.72, 0, 1] }}
        className="text-center max-w-xl mx-auto space-y-1.5 mb-2 z-20 shrink-0"
      >
        <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[12px] font-medium glass-clear text-white/85">
          <Feather className="w-3.5 h-3.5 text-rose-300" />
          Tâm thư từ Trái Đất
        </span>
        <h2 className="text-xl sm:text-2xl md:text-3xl font-bold font-heading tracking-[-0.03em] bg-gradient-to-b from-white via-white to-purple-200 bg-clip-text text-transparent">
          {birthdayConfig.letter.title}
        </h2>

        {/* Apple Segmented Control: Birthday Letter vs Time Capsule */}
        <div className="pt-1 flex justify-center">
          <div className="apple-segmented text-[12px]" role="group" aria-label="Chọn loại thư">
            <button
              type="button"
              aria-pressed={activeTab === 'birthday-letter'}
              onClick={() => handleTabChange('birthday-letter')}
              className={`min-h-[34px] px-4 rounded-full font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'birthday-letter'
                  ? 'bg-white/[0.18] text-white shadow-[0_1px_2px_rgba(0,0,0,0.2)]'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              <Feather className="w-3.5 h-3.5" />
              <span>Thư 02/12</span>
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'time-capsule'}
              onClick={() => handleTabChange('time-capsule')}
              className={`min-h-[34px] px-4 rounded-full font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'time-capsule'
                  ? 'bg-white/[0.18] text-white shadow-[0_1px_2px_rgba(0,0,0,0.2)]'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Hộp Thời Gian ({TIME_CAPSULE_LETTERS.length})</span>
            </button>
          </div>
        </div>

        {!timeStats.isBirthdayToday && timeMachineMode === 'today' && activeTab === 'birthday-letter' && (
          <div className="pt-1 flex flex-col items-center">
            <button
              type="button"
              onClick={() => {
                audioManager.playButtonSfx();
                setShowHiddenQuote((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-400/30 transition-all cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-yellow-300" />
              <span>{showHiddenQuote ? 'Ẩn lời nhắn hôm nay' : '✦ Có lời nhắn ẩn cho lần quay lại này'}</span>
            </button>
            <AnimatePresence>
              {showHiddenQuote && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.96 }}
                  transition={{ duration: 0.25 }}
                  className="mt-2 max-w-md px-3.5 py-2 rounded-xl glass-panel border border-yellow-400/30 text-xs text-yellow-100 leading-relaxed shadow-lg"
                >
                  “{timeStats.letterHiddenQuote}”
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </motion.div>

      {/* Main Content Area */}
      <div className="w-full flex-1 flex items-center justify-center my-auto z-20 overflow-visible">
        {activeTab === 'time-capsule' ? (
          <AnimatePresence mode="wait">
            {!openedCapsule ? (
              <motion.div
                key="time-capsule-envelopes"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -12 }}
                transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
                className="w-full max-w-3xl mx-auto px-2"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {TIME_CAPSULE_LETTERS.map((capsule) => {
                    const status = getTimeCapsuleStatus(capsule.unlockDateIso, nowTick);
                    const isShaking = lockedNoticeId === capsule.id;
                    const isCapsuleUnsealing = unsealingCapsuleId === capsule.id;
                    const shortUnlockDate = capsule.unlockLabel.split(' ')[0];

                    return (
                      <CosmicEnvelope
                        key={capsule.id}
                        variant="capsule"
                        airmailLabel="TIME CAPSULE MAIL"
                        senderText={`${birthdayConfig.senderName} (Trái Đất)`}
                        kicker={`Kính gửi ${birthdayConfig.recipientNickname || birthdayConfig.recipientName}`}
                        headline={capsule.title}
                        subtitle={capsule.subtitle}
                        stampBadge="SEAL"
                        stampDate={shortUnlockDate}
                        postmarkDate={shortUnlockDate.replace(/\//g, '.')}
                        stampEmblem={capsule.emoji}
                        sealState={status.isUnlocked ? 'ready' : 'locked'}
                        isUnsealing={isCapsuleUnsealing}
                        isShaking={isShaking}
                        actionHint={
                          status.isUnlocked
                            ? isCapsuleUnsealing
                              ? 'Đang mở phong thư...'
                              : 'Nhấn vào dấu sáp để mở thư'
                            : `Đang niêm phong • Mở ${shortUnlockDate}`
                        }
                        countdown={
                          !status.isUnlocked
                            ? {
                                days: status.days,
                                hours: status.hours,
                                minutes: status.minutes,
                                seconds: status.seconds,
                                unlockLabel: capsule.unlockLabel,
                                lockedNotice: isShaking
                                  ? '⏳ Chưa tới ngày mở khóa đâu, quay lại sau nha!'
                                  : null,
                              }
                            : undefined
                        }
                        onClick={() => handleCapsuleClick(capsule, status.isUnlocked)}
                      />
                    );
                  })}
                </div>
              </motion.div>
            ) : (
              <VintageLetterSheet
                key={`capsule-sheet-${openedCapsule.id}`}
                mode="capsule"
                capsule={openedCapsule}
                downloadFileName={`Hop-Thoi-Gian-${openedCapsule.id}.png`}
                onFoldBack={handleFoldCapsule}
                onOpenReply={() => {
                  audioManager.playButtonSfx();
                  setReplyContext(openedCapsule.title);
                }}
              />
            )}
          </AnimatePresence>
        ) : (
          <AnimatePresence mode="wait">
            {!isOpen ? (
              <motion.div
                key="birthday-envelope"
                initial={{ opacity: 0, scale: 0.9, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.92, y: -24 }}
                transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
                className="w-full px-1"
              >
                <CosmicEnvelope
                  variant="hero"
                  airmailLabel="SPECIAL GALAXY DELIVERY"
                  senderText={`${birthdayConfig.senderName} (Trái Đất)`}
                  kicker="Kính gửi người bạn đặc biệt"
                  headline={`${birthdayConfig.recipientName} 🌸`}
                  subtitle="Tinh cầu tuổi 20 rực rỡ • Quỹ đạo thanh xuân"
                  stampBadge="20th"
                  stampDate="02/12/2006"
                  postmarkDate="02.12.2026"
                  stampEmblem="star"
                  sealState="ready"
                  sealMonogram={{ main: 'L', sub: '2006' }}
                  isUnsealing={isUnsealing}
                  actionHint={isUnsealing ? 'Đang mở phong thư...' : 'Nhấn vào dấu sáp để mở thư'}
                  onClick={handleOpenEnvelope}
                />
              </motion.div>
            ) : (
              <VintageLetterSheet
                key="birthday-letter-sheet"
                mode="fixed-rows"
                rows={LETTER_ROWS}
                linePercentages={LINE_PERCENTAGES}
                downloadFileName="Tam-Thu-Sinh-Nhat-My-Lam-20-Tuoi.png"
                onFoldBack={handleFoldBack}
                onOpenReply={() => {
                  audioManager.playButtonSfx();
                  setReplyContext('Thư Sinh Nhật 02/12');
                }}
              />
            )}
          </AnimatePresence>
        )}
      </div>

      {/* Reply-to-Earth Postcard Composer Modal */}
      <ReplyPostcardModal
        isOpen={replyContext !== null}
        replyContextLabel={replyContext ?? 'Thư Sinh Nhật 02/12'}
        onClose={() => setReplyContext(null)}
      />

      {/* Bottom Action: Proceed to Grand Finale */}
      <div className="pt-2 z-20 shrink-0">
        <button
          type="button"
          onClick={handleNext}
          className="apple-btn-primary min-h-[40px] px-5 text-[13px]"
        >
          <span>Màn pháo hoa chúc mừng</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
