import { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toPng } from 'html-to-image';
import { 
  Sparkles, 
  ArrowRight, 
  Download, 
  Check, 
  RotateCcw, 
  Feather,
  Send,
  Star,
  Lock,
  Unlock,
  Clock,
  X
} from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import { birthdayConfig } from '@/config/birthday.config';
import { getBirthdayTimeStats } from '@/utils/birthdayTimeMachine';
import {
  TIME_CAPSULE_LETTERS,
  TimeCapsuleLetter,
  getTimeCapsuleStatus,
} from '@/utils/timeCapsule';

// Exact proportional base dimensions of vintage-letter-paper.jpg (682 x 1024)
const LETTER_BASE_WIDTH = 540;
const LETTER_BASE_HEIGHT = 810;

// Exact vertical positions (%) of the 28 ruled lines from top to bottom
const LINE_PERCENTAGES = [
  4.59, 8.11, 11.52, 14.84, 18.26, 21.58, 25.00, 28.32, 
  31.74, 35.06, 38.48, 41.80, 45.21, 48.63, 51.95, 55.37, 
  58.69, 62.11, 65.43, 68.85, 72.17, 75.59, 79.00, 82.32, 
  85.74, 89.06, 92.48, 96.29
];

// Exact line-by-line distribution across the 28 ruled lines
const LETTER_ROWS = [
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
  const [isExporting, setIsExporting] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [showHiddenQuote, setShowHiddenQuote] = useState(false);
  const [activeTab, setActiveTab] = useState<'birthday-letter' | 'time-capsule'>('birthday-letter');
  const [nowTick, setNowTick] = useState(() => new Date());
  const [openedCapsule, setOpenedCapsule] = useState<TimeCapsuleLetter | null>(null);
  const [lockedNoticeId, setLockedNoticeId] = useState<string | null>(null);

  // Close Time Capsule reader modal on Escape key
  useEffect(() => {
    if (!openedCapsule) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenedCapsule(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [openedCapsule]);

  useEffect(() => {
    if (activeTab !== 'time-capsule') return;
    const timer = window.setInterval(() => {
      setNowTick(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeTab]);

  // 3D Tilt interaction (similar to VIP Friendship Pass)
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setMousePos({ x, y });
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 0) {
      const touch = e.touches[0];
      const rect = e.currentTarget.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (touch.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (touch.clientY - rect.top) / rect.height));
      setMousePos({ x, y });
      setIsHovered(true);
    }
  };

  const tiltX = (isHovered && !isExporting) ? (mousePos.y - 0.5) * -12 : 0;
  const tiltY = (isHovered && !isExporting) ? (mousePos.x - 0.5) * 12 : 0;
  const glareX = mousePos.x * 100;
  const glareY = mousePos.y * 100;

  // Auto-scale to ensure the entire letter fits inside viewport without any vertical scrolling
  const [scale, setScale] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const availH = Math.max(280, window.innerHeight - 210);
      const availW = Math.min(LETTER_BASE_WIDTH, window.innerWidth - 32);
      return Math.min(1, availH / LETTER_BASE_HEIGHT, availW / LETTER_BASE_WIDTH);
    }
    return 0.8;
  });

  const letterPaperRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    const updateScale = () => {
      if (typeof window !== 'undefined') {
        const availH = Math.max(280, window.innerHeight - 210);
        const availW = Math.min(LETTER_BASE_WIDTH, window.innerWidth - 32);
        const newScale = Math.min(1, availH / LETTER_BASE_HEIGHT, availW / LETTER_BASE_WIDTH);
        setScale(newScale);
      }
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  const handleOpenEnvelope = () => {
    if (isUnsealing || isOpen) return;
    setIsUnsealing(true);
    audioManager.playGiftOpenSfx();

    setTimeout(() => {
      setIsOpen(true);
      setIsUnsealing(false);
      setLetterRead(true);
      audioManager.playChimeCelebration();
    }, 900);
  };

  const handleFoldBack = () => {
    audioManager.playButtonSfx();
    setIsOpen(false);
  };

  const handleDownloadLetter = async () => {
    if (!letterPaperRef.current) return;
    try {
      setIsExporting(true);
      setExportError(null);
      setIsHovered(false);
      audioManager.playButtonSfx();

      await new Promise((resolve) => setTimeout(resolve, 150));

      const dataUrl = await toPng(letterPaperRef.current, {
        cacheBust: true,
        pixelRatio: 2.5,
        backgroundColor: '#f5eedc',
        width: LETTER_BASE_WIDTH,
        height: LETTER_BASE_HEIGHT,
        style: {
          transform: 'none',
          boxShadow: 'none',
        },
      });

      const link = document.createElement('a');
      link.download = `Tam-Thu-Sinh-Nhat-My-Lam-20-Tuoi.png`;
      link.href = dataUrl;
      link.click();

      audioManager.playChimeCelebration();
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to export letter image:', err);
      setExportError('Không thể lưu ảnh tự động. Bạn có thể chụp màn hình bức thư này nhé!');
      window.setTimeout(() => setExportError(null), 4000);
    } finally {
      setIsExporting(false);
    }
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
              onClick={() => {
                audioManager.playButtonSfx();
                setActiveTab('birthday-letter');
              }}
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
              onClick={() => {
                audioManager.playButtonSfx();
                setActiveTab('time-capsule');
              }}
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
          <motion.div
            key="time-capsule-view"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-2xl mx-auto px-2"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {TIME_CAPSULE_LETTERS.map((capsule) => {
                const status = getTimeCapsuleStatus(capsule.unlockDateIso, nowTick);
                const isShaking = lockedNoticeId === capsule.id;

                return (
                  <motion.div
                    key={capsule.id}
                    animate={isShaking ? { x: [-6, 6, -4, 4, 0] } : {}}
                    transition={{ duration: 0.35 }}
                    onClick={() => {
                      audioManager.playButtonSfx();
                      if (status.isUnlocked) {
                        setOpenedCapsule(capsule);
                      } else {
                        setLockedNoticeId(capsule.id);
                        window.setTimeout(() => setLockedNoticeId(null), 1800);
                      }
                    }}
                    className={`group relative rounded-2xl p-5 glass-panel border transition-all cursor-pointer text-left space-y-3 ${
                      status.isUnlocked
                        ? 'border-yellow-400/60 hover:border-yellow-300 shadow-[0_0_25px_rgba(250,204,21,0.2)] hover:scale-[1.02]'
                        : 'border-cyan-400/25 hover:border-cyan-400/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-2xl">{capsule.emoji}</span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          status.isUnlocked
                            ? 'bg-yellow-500/20 text-yellow-200 border-yellow-400/40'
                            : 'bg-slate-800/80 text-cyan-200 border-cyan-400/30'
                        }`}
                      >
                        {status.isUnlocked ? (
                          <>
                            <Unlock className="w-3 h-3" /> Đã mở khóa
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" /> Đang niêm phong
                          </>
                        )}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-white group-hover:text-yellow-200 transition-colors">
                        {capsule.title}
                      </h3>
                      <p className="text-xs text-slate-300 mt-0.5">{capsule.subtitle}</p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Ngày mở: <span className="text-cyan-300 font-medium">{capsule.unlockLabel}</span>
                      </p>
                    </div>

                    {status.isUnlocked ? (
                      <div className="pt-1">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-yellow-300">
                          <Sparkles className="w-3.5 h-3.5" /> Nhấn để mở đọc thư mới
                        </span>
                      </div>
                    ) : (
                      <div className="pt-1 space-y-1.5">
                        <div className="grid grid-cols-4 gap-1.5 text-center">
                          {[
                            { label: 'Ngày', value: status.days },
                            { label: 'Giờ', value: status.hours },
                            { label: 'Phút', value: status.minutes },
                            { label: 'Giây', value: status.seconds },
                          ].map((unit) => (
                            <div
                              key={unit.label}
                              className="rounded-lg bg-slate-900/80 border border-white/10 py-1.5"
                            >
                              <div className="text-sm font-bold text-cyan-300 tabular-nums">
                                {String(unit.value).padStart(2, '0')}
                              </div>
                              <div className="text-[10px] text-slate-400">{unit.label}</div>
                            </div>
                          ))}
                        </div>
                        {isShaking && (
                          <p className="text-[11px] text-amber-300 text-center">
                            ⏳ Chưa tới ngày mở khóa đâu, quay lại sau nha!
                          </p>
                        )}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        ) : (
        <AnimatePresence mode="wait">
          {!isOpen ? (
            /* REALISTIC 3D COSMIC POSTAL ENVELOPE WITH WAX SEAL */
            <motion.div
              key="envelope"
              initial={{ opacity: 0, scale: 0.88, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: -30 }}
              transition={{ duration: 0.6 }}
              className="group cursor-pointer mx-auto max-w-md w-full perspective-1000"
              onClick={handleOpenEnvelope}
            >
              {/* Envelope Body */}
              <div 
                className={`relative rounded-3xl overflow-hidden border-2 border-amber-400/50 shadow-2xl transition-all duration-500 hover:scale-[1.02] active:scale-[0.98] ${
                  isUnsealing ? 'scale-105 shadow-[0_0_50px_rgba(250,204,21,0.5)]' : 'shadow-[0_20px_50px_rgba(0,0,0,0.8)]'
                }`}
                style={{
                  background: 'linear-gradient(135deg, #1b1236 0%, #251648 45%, #130e26 100%)',
                }}
              >
                {/* Airmail Border Accent */}
                <div className="absolute inset-1.5 rounded-[22px] border border-amber-400/30 pointer-events-none" />
                <div className="absolute inset-3 rounded-[18px] border border-dashed border-amber-300/20 pointer-events-none" />

                {/* Postage Stamp & Cancellation Postmark (Top-Right) */}
                <div className="absolute top-4 right-4 z-10 flex flex-col items-center">
                  {/* Postage Stamp */}
                  <div className="relative w-16 h-20 bg-gradient-to-br from-indigo-950 via-purple-900 to-slate-900 border-2 border-amber-300/70 rounded-md p-1.5 flex flex-col justify-between items-center shadow-lg">
                    <div className="flex items-center justify-between w-full text-[8px] text-amber-300 font-mono">
                      <span>GLX</span>
                      <span>20th</span>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-amber-400/20 flex items-center justify-center border border-amber-300/50">
                      <Star className="w-5 h-5 text-amber-300 fill-amber-300/40" />
                    </div>
                    <span className="text-[7px] font-mono text-purple-200 tracking-wider">02/12/2006</span>
                  </div>

                  {/* Wavy Ink Postmark */}
                  <div className="absolute -left-6 top-3 w-16 h-16 rounded-full border-2 border-amber-300/30 border-dashed pointer-events-none rotate-12 flex items-center justify-center">
                    <span className="text-[6px] font-mono uppercase tracking-widest text-amber-300/40 text-center leading-none">
                      ★ ORBIT MAIL ★<br />02.12.2026
                    </span>
                  </div>
                </div>

                {/* Envelope Sender Note (Top-Left) */}
                <div className="pt-6 px-6 sm:px-8 space-y-1 text-left">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-amber-400/80">
                    <Send className="w-3 h-3 text-pink-400" />
                    <span>Special Galaxy Delivery</span>
                  </div>
                  <p className="text-[11px] text-slate-300 font-mono">
                    Từ: <span className="text-amber-200 font-bold">{birthdayConfig.senderName}</span> (Trái Đất)
                  </p>
                </div>

                {/* Envelope Recipient Calligraphy (Center) */}
                <div className="pt-10 pb-16 px-6 sm:px-8 text-center space-y-2">
                  <span className="text-[11px] uppercase tracking-[0.25em] text-pink-300/80 font-mono block">
                    — Kính gửi người bạn đặc biệt —
                  </span>
                  <h3 className="font-handwriting text-3xl sm:text-4xl text-amber-200 font-bold tracking-wide drop-shadow-[0_2px_10px_rgba(251,191,36,0.6)]">
                    {birthdayConfig.recipientName} 🌸
                  </h3>
                  <p className="text-xs text-slate-300 font-sans">
                    Tinh cầu tuổi 20 rực rỡ • Quỹ đạo thanh xuân
                  </p>
                </div>

                {/* Triangular Flap (Folded Down) */}
                <div 
                  className={`absolute top-0 left-0 right-0 h-32 pointer-events-none transition-transform duration-700 origin-top ${
                    isUnsealing ? 'rotate-x-180 opacity-0' : 'rotate-x-0 opacity-100'
                  }`}
                  style={{
                    background: 'linear-gradient(180deg, rgba(45, 25, 75, 0.95) 0%, rgba(20, 14, 40, 0.95) 100%)',
                    clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                    boxShadow: '0 8px 20px rgba(0,0,0,0.6)',
                  }}
                />

                {/* 3D ROYAL RED WAX SEAL */}
                <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center">
                  <div 
                    className={`relative w-18 h-18 rounded-full flex items-center justify-center transition-all duration-300 ${
                      isUnsealing ? 'scale-125 rotate-12 opacity-80' : 'group-hover:scale-110 shadow-2xl'
                    }`}
                    style={{
                      background: 'radial-gradient(circle at 35% 35%, #ef4444 0%, #b91c1c 45%, #7f1d1d 80%, #450a0a 100%)',
                      boxShadow: '0 8px 25px rgba(0, 0, 0, 0.7), inset 0 2px 4px rgba(255, 255, 255, 0.4), inset 0 -3px 6px rgba(0, 0, 0, 0.8), 0 0 25px rgba(239, 68, 68, 0.5)',
                    }}
                  >
                    {/* Organic Wax Rim Texture */}
                    <div className="absolute inset-[-3px] rounded-full border-2 border-red-500/40 opacity-70 pointer-events-none" />
                    
                    {/* Inner Gold Seal Monogram */}
                    <div className="w-13 h-13 rounded-full border border-amber-300/60 bg-gradient-to-tr from-red-950 via-rose-900 to-red-800 flex flex-col items-center justify-center shadow-inner">
                      <span className="font-handwriting text-2xl font-black text-amber-200 drop-shadow">L</span>
                      <span className="text-[7px] font-mono tracking-widest text-amber-300/90 uppercase -mt-1">2006</span>
                    </div>

                    {/* Golden Sparkle Overlay */}
                    <Sparkles className="absolute -top-1 -right-1 w-4 h-4 text-yellow-300 animate-pulse" />
                  </div>

                  {/* Pulsing Hint Badge */}
                  <motion.div 
                    animate={{ y: [0, -3, 0] }}
                    transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
                    className="mt-2 px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-amber-400/40 text-[11px] text-amber-200 font-medium tracking-wide flex items-center gap-1.5 shadow-lg"
                  >
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    <span>{isUnsealing ? 'Đang mở phong thư...' : 'Nhấn vào con dấu sáp để mở thư'}</span>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          ) : (
            /* REDESIGNED VINTAGE STATIONERY LETTER — FITS 100% IN VIEWPORT WITHOUT SCROLLING */
            <motion.div
              key="letter-content"
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="flex flex-col items-center w-full"
            >
              {/* Top Utility Toolbar - Liquid Glass Pills */}
              <div className="flex items-center justify-center gap-2 z-30 mb-3">
                <button
                  type="button"
                  onClick={handleFoldBack}
                  className="glass-dock min-h-[36px] inline-flex items-center gap-1.5 px-3.5 rounded-full text-white/85 hover:text-white text-[12px] font-medium transition-all cursor-pointer active:scale-95"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-white/75" />
                  <span>Gấp lại</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadLetter}
                  disabled={isExporting}
                  className={`min-h-[36px] inline-flex items-center gap-1.5 px-4 rounded-full text-[12px] font-medium transition-all cursor-pointer active:scale-95 border ${
                    downloadSuccess
                      ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50'
                      : 'glass-dock text-white hover:bg-white/[0.14]'
                  }`}
                >
                  {isExporting ? (
                    <>
                      <Sparkles className="w-3.5 h-3.5 animate-spin text-[#F5C451]" />
                      <span>Đang lưu...</span>
                    </>
                  ) : downloadSuccess ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Đã lưu ảnh!</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5 text-[#F5C451]" />
                      <span>Lưu thư</span>
                    </>
                  )}
                </button>
              </div>

              {/* Inline export error toast */}
              <AnimatePresence>
                {exportError && (
                  <motion.p
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="mb-2 px-3.5 py-1.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-100 text-[11px] font-medium shadow-md"
                    role="alert"
                  >
                    {exportError}
                  </motion.p>
                )}
              </AnimatePresence>

              {/* Responsive Scaling Wrapper: Zero scroll, 100% visible on screen */}
              <div 
                className="w-full flex justify-center items-start overflow-visible"
                style={{
                  height: `${LETTER_BASE_HEIGHT * scale}px`,
                }}
              >
                <div
                  style={{
                    width: `${LETTER_BASE_WIDTH}px`,
                    height: `${LETTER_BASE_HEIGHT}px`,
                    transform: `scale(${scale})`,
                    transformOrigin: 'top center',
                  }}
                  className="shrink-0"
                >
                  {/* 3D Perspective Wrapper - Interactive Tilt & Glare like VIP Pass */}
                  <div 
                    className="perspective-1000 w-full h-full cursor-grab active:cursor-grabbing"
                    onMouseMove={handleMouseMove}
                    onMouseEnter={() => setIsHovered(true)}
                    onMouseLeave={() => setIsHovered(false)}
                    onTouchMove={handleTouchMove}
                    onTouchStart={() => setIsHovered(true)}
                    onTouchEnd={() => setIsHovered(false)}
                  >
                    {/* The Vintage Stationery Paper Sheet */}
                    <div
                      ref={letterPaperRef}
                      style={{
                        width: `${LETTER_BASE_WIDTH}px`,
                        height: `${LETTER_BASE_HEIGHT}px`,
                        backgroundImage: `url('/images/vintage-letter-paper.jpg')`,
                        backgroundSize: '100% 100%',
                        backgroundPosition: 'center',
                        backgroundRepeat: 'no-repeat',
                        transform: `perspective(1000px) rotateX(${tiltX}deg) rotateY(${tiltY}deg)`,
                        transition: isHovered ? 'transform 0.1s ease-out' : 'transform 0.5s ease-out',
                      }}
                      className="relative rounded-[20px] overflow-hidden select-text shadow-[0_25px_60px_rgba(0,0,0,0.85),0_0_35px_rgba(217,119,6,0.25)] border border-amber-900/30"
                    >
                      {/* Dynamic Light Sheen Glare */}
                      <div
                        className="absolute inset-0 pointer-events-none transition-opacity duration-300 z-20"
                        style={{
                          opacity: isHovered && !isExporting ? 0.28 : 0,
                          background: `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, 0.7) 0%, rgba(250, 204, 21, 0.2) 30%, transparent 65%)`,
                        }}
                      />

                      {/* Ambient Tiny Glowing Stardust Particles */}
                      {[...Array(12)].map((_, i) => (
                        <div
                          key={`stardust-${i}`}
                          className="absolute rounded-full pointer-events-none z-30 animate-pulse"
                          style={{
                            width: i % 3 === 0 ? '4px' : i % 2 === 0 ? '3px' : '2px',
                            height: i % 3 === 0 ? '4px' : i % 2 === 0 ? '3px' : '2px',
                            left: `${(i * 19 + 7) % 92}%`,
                            top: `${(i * 27 + 11) % 92}%`,
                            backgroundColor: i % 3 === 0 ? '#fde047' : i % 2 === 0 ? '#f472b6' : '#67e8f9',
                            boxShadow: i % 3 === 0 
                              ? '0 0 6px #fde047, 0 0 12px rgba(253,224,71,0.6)' 
                              : i % 2 === 0 
                              ? '0 0 6px #f472b6, 0 0 12px rgba(244,114,182,0.6)'
                              : '0 0 6px #67e8f9, 0 0 12px rgba(103,232,249,0.6)',
                            animationDuration: `${1.8 + (i % 4) * 0.6}s`,
                            animationDelay: `${(i % 5) * 0.3}s`,
                          }}
                        />
                      ))}
                    {/* The 28 Ruled Lines: Inked Text Resting Exactly on Line Baselines */}
                    {LETTER_ROWS.map((row, idx) => {
                      if (!row.text) return null;
                      const lineTopPct = LINE_PERCENTAGES[idx];

                      return (
                        <div
                          key={idx}
                          style={{
                            position: 'absolute',
                            left: '8.4%',
                            right: row.isDate ? '14%' : '8.4%',
                            top: `${lineTopPct}%`,
                            transform: 'translateY(-86%)',
                          }}
                          className={`font-handwriting leading-none select-text whitespace-nowrap overflow-visible ${
                            row.align === 'center' ? 'text-center' : row.align === 'right' ? 'text-right' : 'text-left'
                          }`}
                        >
                          {row.isDate ? (
                            <span className="text-[16px] text-stone-700 italic font-semibold">
                              {row.text}
                            </span>
                          ) : row.isSalutation ? (
                            <span className="text-[22px] text-[#211a14] font-black tracking-wide">
                              {row.text}
                            </span>
                          ) : row.isBold ? (
                            <span className="text-[18.5px] text-[#1c1917] font-bold">
                              {row.text}
                            </span>
                          ) : row.isAccent ? (
                            <span className="text-[18.5px] text-purple-950 font-black">
                              {row.text}
                            </span>
                          ) : row.isSignature ? (
                            <span className="text-[22px] text-[#2c1810] font-black tracking-wide">
                              {row.text}
                            </span>
                          ) : row.isNote ? (
                            <span className="text-[12px] font-mono text-stone-600 tracking-wider">
                              {row.text}
                            </span>
                          ) : (
                            <span className="text-[17.5px] text-[#221c16] font-semibold">
                              {row.text}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
            </motion.div>
          )}
        </AnimatePresence>
        )}
      </div>

      {/* Unlocked Time Capsule Reader Modal */}
      <AnimatePresence>
        {openedCapsule && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
            onClick={() => setOpenedCapsule(null)}
          >
            <motion.div
              initial={{ scale: 0.94, y: 16 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 12 }}
              transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg glass-panel-glow rounded-[26px] p-6 sm:p-7 text-left space-y-4"
              role="dialog"
              aria-modal="true"
              aria-label={openedCapsule.title}
            >
              <div className="apple-sheet-grabber" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setOpenedCapsule(null)}
                className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white/75 hover:text-white cursor-pointer transition-colors"
                aria-label="Đóng thư"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2 text-xs font-semibold text-yellow-300">
                <span>{openedCapsule.emoji}</span>
                <span>HỘP THỜI GIAN ĐÃ MỞ KHÓA • {openedCapsule.unlockLabel}</span>
              </div>

              <h3 className="text-xl sm:text-2xl font-bold text-white font-heading">
                {openedCapsule.title}
              </h3>

              <div className="space-y-3 text-sm text-slate-200 leading-relaxed">
                <p className="font-semibold text-pink-200">{openedCapsule.salutation}</p>
                {openedCapsule.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
                <p className="pt-2 font-semibold text-yellow-300 text-right">
                  {openedCapsule.signature}
                </p>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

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
