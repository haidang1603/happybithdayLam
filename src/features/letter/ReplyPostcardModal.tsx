import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toPng } from 'html-to-image';
import { X, Download, Share2, Check, Sparkles, PenLine, Send, Trash2 } from 'lucide-react';
import { birthdayConfig } from '@/config/birthday.config';
import { audioManager } from '@/utils/audioManager';
import { triggerBirthdayConfetti, triggerGiftSparkles } from '@/components/effects/ConfettiBurst';
import {
  MAX_REPLY_CHARS,
  MAX_SIGNATURE_CHARS,
  POSTCARD_MOODS,
  POSTCARD_THEMES,
  REPLY_QUICK_PROMPTS,
  type PostcardMoodId,
  type PostcardThemeId,
  buildPostcardFilename,
  formatPostcardDate,
  loadReplyDraft,
  normalizeReplyMessage,
  saveReplyDraft,
} from '@/utils/replyPostcard';

export interface ReplyPostcardModalProps {
  isOpen: boolean;
  /** Context label printed on the postcard address block */
  replyContextLabel: string;
  onClose: () => void;
}

const POSTCARD_BASE_WIDTH = 640;
const POSTCARD_BASE_HEIGHT = 400;
const DEFAULT_SIGNATURE = 'Mỹ Lam 🌸';
const SAMPLE_MESSAGE =
  'Cảm ơn Đăng nhiều lắm vì vũ trụ sinh nhật siêu dễ thương này nhé! Tuổi 20 thật rực rỡ ✨';

function dataUrlToFile(dataUrl: string, filename: string): File {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:(.*?);base64/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new File([bytes], filename, { type: mime });
}

export function ReplyPostcardModal({
  isOpen,
  replyContextLabel,
  onClose,
}: ReplyPostcardModalProps) {
  const [message, setMessage] = useState<string>(() => loadReplyDraft()?.message ?? '');
  const [signature, setSignature] = useState<string>(
    () => loadReplyDraft()?.signature ?? DEFAULT_SIGNATURE
  );
  const [theme, setTheme] = useState<PostcardThemeId>(() => loadReplyDraft()?.theme ?? 'vintage');
  const [mood, setMood] = useState<PostcardMoodId>(() => loadReplyDraft()?.mood ?? 'happy');
  const [dateLabel] = useState<string>(() => formatPostcardDate());

  const [scale, setScale] = useState<number>(1);
  const [isExporting, setIsExporting] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [emailSentSuccess, setEmailSentSuccess] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const previewContainerRef = useRef<HTMLDivElement>(null);
  const postcardRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  // Persist draft automatically
  useEffect(() => {
    saveReplyDraft({ message, signature, theme, mood });
  }, [message, signature, theme, mood]);

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        audioManager.playButtonSfx();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Uniformly scale the fixed 640x400 postcard preview to fit container width
  useEffect(() => {
    if (!isOpen) return;
    const updateScale = () => {
      const container = previewContainerRef.current;
      if (container && container.clientWidth > 0) {
        setScale(Math.min(1, container.clientWidth / POSTCARD_BASE_WIDTH));
      } else if (typeof window !== 'undefined') {
        setScale(Math.min(1, (window.innerWidth - 56) / POSTCARD_BASE_WIDTH));
      }
    };

    updateScale();
    let observer: ResizeObserver | null = null;
    if (previewContainerRef.current && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateScale);
      observer.observe(previewContainerRef.current);
    }
    window.addEventListener('resize', updateScale);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [isOpen]);

  const activeThemeObj = POSTCARD_THEMES.find((t) => t.id === theme) ?? POSTCARD_THEMES[0];
  const activeMoodObj = POSTCARD_MOODS.find((m) => m.id === mood) ?? POSTCARD_MOODS[0];
  const displayMessage = normalizeReplyMessage(message) || SAMPLE_MESSAGE;
  const isShowingSample = normalizeReplyMessage(message).length === 0;
  const displaySignature = signature.trim() || DEFAULT_SIGNATURE;

  const isDark = theme === 'cosmic';
  const isDawn = theme === 'dawn';

  const cardBackground = isDark
    ? 'linear-gradient(145deg, #1b1538 0%, #261c50 50%, #120e26 100%)'
    : isDawn
    ? 'linear-gradient(135deg, #fff3ec 0%, #fce7f3 52%, #fef3c7 100%)'
    : 'linear-gradient(135deg, #fbf4e4 0%, #f3e6cb 55%, #ead9b7 100%)';

  const outerBorderClass = isDark
    ? 'border-amber-300/45'
    : isDawn
    ? 'border-rose-300/60'
    : 'border-amber-800/30';

  const innerFrameClass = isDark
    ? 'border-amber-200/20'
    : isDawn
    ? 'border-rose-400/25'
    : 'border-amber-900/18';

  const dividerColor = isDark
    ? 'rgba(245, 208, 122, 0.25)'
    : isDawn
    ? 'rgba(190, 24, 93, 0.2)'
    : 'rgba(120, 80, 35, 0.24)';

  const primaryInk = isDark ? 'text-amber-50' : isDawn ? 'text-[#3b1f2b]' : 'text-[#251b14]';
  const secondaryInk = isDark
    ? 'text-amber-200/80'
    : isDawn
    ? 'text-rose-900/70'
    : 'text-stone-700/85';
  const mutedInk = isDark ? 'text-purple-200/60' : isDawn ? 'text-rose-800/55' : 'text-stone-600/75';
  const ruleLineColor = isDark
    ? 'rgba(245, 208, 122, 0.14)'
    : isDawn
    ? 'rgba(190, 24, 93, 0.13)'
    : 'rgba(120, 80, 35, 0.16)';

  const renderPostcardPng = async (
    pixelRatio: number = 2.5
  ): Promise<{ dataUrl: string; filename: string } | null> => {
    if (!postcardRef.current) return null;
    const filename = buildPostcardFilename();
    await new Promise((resolve) => setTimeout(resolve, 100));
    const dataUrl = await toPng(postcardRef.current, {
      cacheBust: true,
      pixelRatio,
      backgroundColor: activeThemeObj.exportBg,
      width: POSTCARD_BASE_WIDTH,
      height: POSTCARD_BASE_HEIGHT,
      style: {
        transform: 'none',
        boxShadow: 'none',
      },
    });
    return { dataUrl, filename };
  };

  const triggerDownload = (dataUrl: string, filename: string) => {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    link.click();
  };

  const handleSavePng = async () => {
    try {
      setIsExporting(true);
      setExportError(null);
      audioManager.playButtonSfx();

      const result = await renderPostcardPng();
      if (!result) return;
      triggerDownload(result.dataUrl, result.filename);

      audioManager.playChimeCelebration();
      triggerGiftSparkles();
      setExportSuccess(true);
      window.setTimeout(() => setExportSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to export postcard:', err);
      setExportError('Không thể xuất bưu thiếp tự động. Bạn có thể chụp màn hình tấm thiệp này nhé!');
      window.setTimeout(() => setExportError(null), 4000);
    } finally {
      setIsExporting(false);
    }
  };

  const handleShare = async () => {
    try {
      setIsExporting(true);
      setExportError(null);
      audioManager.playButtonSfx();

      const result = await renderPostcardPng();
      if (!result) return;
      const file = dataUrlToFile(result.dataUrl, result.filename);

      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Bưu thiếp hồi âm gửi Trái Đất',
          text: `Gửi ${birthdayConfig.senderName} từ tinh cầu tuổi 20 🌸`,
        });
        audioManager.playChimeCelebration();
      } else {
        triggerDownload(result.dataUrl, result.filename);
        audioManager.playChimeCelebration();
        setExportSuccess(true);
        window.setTimeout(() => setExportSuccess(false), 3000);
      }
    } catch (err) {
      // User cancelling native share sheet is not an error
      if (err instanceof Error && err.name === 'AbortError') return;
      console.error('Failed to share postcard:', err);
      setExportError('Không thể chia sẻ trực tiếp. Hãy nhấn "Lưu Bưu Thiếp" để tải ảnh về nhé!');
      window.setTimeout(() => setExportError(null), 4000);
    } finally {
      setIsExporting(false);
    }
  };

  const handleSendToEmail = async () => {
    const normalizedMessage = normalizeReplyMessage(message);
    if (!normalizedMessage) {
      audioManager.playButtonSfx();
      textareaRef.current?.focus();
      setExportError('Lam viết vài dòng nhỏ trước khi gửi cho Đăng nhé ✨');
      window.setTimeout(() => setExportError(null), 3500);
      return;
    }

    try {
      setIsSendingEmail(true);
      setExportError(null);
      setEmailSentSuccess(false);
      audioManager.playButtonSfx();

      // Render crisp postcard PNG at 2x so payload stays comfortably under Vercel's 4.5 MB limit
      let postcardDataUrl: string | undefined;
      let filename = buildPostcardFilename();
      try {
        const rendered = await renderPostcardPng(2);
        if (rendered) {
          postcardDataUrl = rendered.dataUrl;
          filename = rendered.filename;
        }
      } catch (renderErr) {
        console.error('Postcard PNG render failed before email send:', renderErr);
      }

      const response = await fetch('/api/send-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: normalizedMessage,
          signature: displaySignature,
          moodEmoji: activeMoodObj.emoji,
          moodLabel: activeMoodObj.label,
          replyContext: replyContextLabel,
          dateLabel,
          filename,
          postcardDataUrl,
        }),
      });

      const payload = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        code?: string;
      };

      if (!response.ok || !payload.ok) {
        const fallbackMsg =
          payload.code === 'NOT_CONFIGURED' || response.status === 404 || response.status === 503
            ? 'Hiện chưa kết nối được hộp thư tự động — Lam nhấn "Lưu Bưu Thiếp (PNG)" để gửi qua Zalo/Messenger cho Đăng nhé!'
            : payload.error || 'Chưa gửi được email lúc này — Lam thử lại hoặc tải ảnh bưu thiếp nhé!';
        setExportError(fallbackMsg);
        window.setTimeout(() => setExportError(null), 5500);
        return;
      }

      audioManager.playChimeCelebration();
      triggerBirthdayConfetti();
      setEmailSentSuccess(true);
      window.setTimeout(() => setEmailSentSuccess(false), 5000);
    } catch (err) {
      console.error('Failed to send reply email:', err);
      setExportError(
        'Hiện chưa kết nối được hộp thư tự động — Lam nhấn "Lưu Bưu Thiếp (PNG)" để gửi qua Zalo/Messenger cho Đăng nhé!'
      );
      window.setTimeout(() => setExportError(null), 5500);
    } finally {
      setIsSendingEmail(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
          onClick={() => {
            audioManager.playButtonSfx();
            onClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto glass-panel-glow rounded-[26px] p-4 sm:p-6 space-y-4 my-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Viết thư hồi âm gửi Trái Đất"
          >
            <div className="apple-sheet-grabber" aria-hidden="true" />

            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 pr-8">
              <div className="space-y-0.5 text-left">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#F5C451]">
                  <PenLine className="w-3.5 h-3.5" />
                  <span>Reply to Earth · Bưu thiếp hồi âm</span>
                </div>
                <h3 className="text-lg sm:text-xl font-bold font-heading text-white tracking-[-0.02em]">
                  Viết đôi dòng gửi lại {birthdayConfig.senderName}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => {
                  audioManager.playButtonSfx();
                  onClose();
                }}
                className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 text-white/80 hover:text-white cursor-pointer transition-colors"
                aria-label="Đóng bưu thiếp hồi âm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Auto-Scaled Postcard Preview */}
            <div
              ref={previewContainerRef}
              className="w-full flex justify-center items-start overflow-hidden"
              style={{ height: `${POSTCARD_BASE_HEIGHT * scale}px` }}
            >
              <div
                style={{
                  width: `${POSTCARD_BASE_WIDTH}px`,
                  height: `${POSTCARD_BASE_HEIGHT}px`,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top center',
                }}
                className="shrink-0"
              >
                <div
                  ref={postcardRef}
                  style={{
                    width: `${POSTCARD_BASE_WIDTH}px`,
                    height: `${POSTCARD_BASE_HEIGHT}px`,
                    background: cardBackground,
                  }}
                  className={`relative rounded-[22px] overflow-hidden border ${outerBorderClass} shadow-[0_22px_50px_rgba(0,0,0,0.65)] flex select-none box-border`}
                >
                  {/* Subtle linen texture for cosmic theme */}
                  {isDark && (
                    <div
                      className="absolute inset-0 pointer-events-none opacity-85"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(45deg, rgba(255,255,255,0.02) 0px, rgba(255,255,255,0.02) 1px, transparent 1px, transparent 6px)',
                      }}
                    />
                  )}

                  {/* Decorative micro-stars on cosmic theme */}
                  {isDark && (
                    <>
                      <span className="absolute top-5 left-5 text-[9px] text-amber-200/45">✦</span>
                      <span className="absolute bottom-5 left-6 text-[8px] text-amber-200/35">✦</span>
                      <span className="absolute top-12 right-[40%] text-[7px] text-sky-200/40">✦</span>
                    </>
                  )}

                  {/* Inner hairline postal frame */}
                  <div className={`absolute inset-2.5 rounded-[15px] border ${innerFrameClass} pointer-events-none`} />

                  {/* === LEFT 62%: HANDWRITTEN MESSAGE === */}
                  <div className="relative w-[62%] h-full px-7 py-6 flex flex-col justify-between text-left z-10">
                    {/* Top airmail & mood row */}
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1 text-[8.5px] font-mono uppercase tracking-[0.16em] ${secondaryInk}`}>
                        <Send className="w-2.5 h-2.5" />
                        <span>REPLY TO EARTH</span>
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-medium border ${
                          isDark
                            ? 'bg-amber-300/12 border-amber-200/30 text-amber-100'
                            : isDawn
                            ? 'bg-white/65 border-rose-300/50 text-rose-900'
                            : 'bg-amber-900/[0.06] border-amber-900/20 text-stone-800'
                        }`}
                      >
                        <span>{activeMoodObj.emoji}</span>
                        <span>{activeMoodObj.label}</span>
                      </span>
                    </div>

                    {/* Salutation + Handwritten Body with subtle guide lines */}
                    <div className="flex-1 flex flex-col justify-center py-3 space-y-2.5 min-h-0">
                      <p className={`font-handwriting text-[22px] font-black leading-none ${primaryInk}`}>
                        Gửi {birthdayConfig.senderName} ở Trái Đất,
                      </p>

                      <div
                        className="relative py-1 min-h-[155px] overflow-hidden"
                        style={{
                          backgroundImage: `repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, ${ruleLineColor} 27px, ${ruleLineColor} 28px)`,
                        }}
                      >
                        <p
                          className={`font-handwriting text-[21px] leading-[28px] font-semibold whitespace-pre-wrap break-words ${primaryInk} ${
                            isShowingSample ? 'opacity-55 italic' : 'opacity-100'
                          }`}
                        >
                          {displayMessage}
                        </p>
                      </div>
                    </div>

                    {/* Bottom signature + date */}
                    <div className="flex items-end justify-between gap-2 pt-1">
                      <span className={`font-mono text-[9.5px] tracking-wider ${mutedInk}`}>
                        {dateLabel} · Tinh cầu tuổi 20
                      </span>
                      <span className={`font-handwriting text-[22px] font-black leading-none ${primaryInk}`}>
                        — {displaySignature}
                      </span>
                    </div>
                  </div>

                  {/* Center vertical postal divider */}
                  <div
                    className="my-7 w-[1px] shrink-0 z-10"
                    style={{
                      background: `repeating-linear-gradient(to bottom, ${dividerColor} 0px, ${dividerColor} 5px, transparent 5px, transparent 9px)`,
                    }}
                  />

                  {/* === RIGHT 38%: STAMP, POSTMARK, ADDRESS, WAX SEAL === */}
                  <div className="relative w-[38%] h-full px-5 py-6 flex flex-col justify-between text-left z-10">
                    {/* Top-right perforated postage stamp & postmark */}
                    <div className="relative flex justify-end items-start">
                      {/* Tilted circular cancellation postmark */}
                      <div
                        className={`mr-2 mt-2 w-14 h-14 rounded-full border border-dashed flex items-center justify-center rotate-[14deg] pointer-events-none ${
                          isDark
                            ? 'border-amber-200/35 text-amber-200/45'
                            : isDawn
                            ? 'border-rose-600/30 text-rose-700/45'
                            : 'border-stone-700/30 text-stone-700/45'
                        }`}
                      >
                        <span className="font-mono text-[5.5px] uppercase tracking-wider text-center leading-tight">
                          ★ TO EARTH ★
                          <br />
                          {dateLabel.replace(/\//g, '.')}
                        </span>
                      </div>

                      {/* Perforated stamp */}
                      <div
                        className={`w-[58px] h-[72px] rounded-[4px] p-[3px] shadow-md border ${
                          isDark
                            ? 'bg-gradient-to-br from-[#2b1f50] to-[#130e27] border-amber-200/55'
                            : isDawn
                            ? 'bg-white/80 border-rose-300/70'
                            : 'bg-[#f8efe0] border-amber-900/35'
                        }`}
                      >
                        <div
                          className={`w-full h-full border-[1.5px] border-dashed rounded-[2px] px-1 py-1 flex flex-col items-center justify-between ${
                            isDark
                              ? 'border-amber-200/60'
                              : isDawn
                              ? 'border-rose-400/60'
                              : 'border-amber-900/40'
                          }`}
                        >
                          <div className={`flex justify-between w-full font-mono text-[6.5px] leading-none ${secondaryInk}`}>
                            <span>GLX</span>
                            <span>REPLY</span>
                          </div>
                          <div
                            className={`w-7 h-7 rounded-full flex items-center justify-center border ${
                              isDark
                                ? 'bg-amber-300/15 border-amber-200/40'
                                : isDawn
                                ? 'bg-rose-100 border-rose-300/60'
                                : 'bg-amber-800/10 border-amber-900/25'
                            }`}
                          >
                            <span className="text-[14px] leading-none">{activeMoodObj.emoji}</span>
                          </div>
                          <span className={`font-mono text-[5.5px] tracking-tight leading-none ${mutedInk}`}>
                            {dateLabel}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Classic Ruled Address Lines */}
                    <div className="space-y-3 my-auto pt-2">
                      <div className="pb-1" style={{ borderBottom: `1px solid ${dividerColor}` }}>
                        <span className={`font-mono text-[7.5px] tracking-[0.16em] uppercase block ${mutedInk}`}>
                          TO / NGƯỜI NHẬN
                        </span>
                        <span className={`font-handwriting text-[20px] font-black leading-tight ${primaryInk}`}>
                          {birthdayConfig.senderName}
                        </span>
                      </div>

                      <div className="pb-1" style={{ borderBottom: `1px solid ${dividerColor}` }}>
                        <span className={`font-mono text-[7.5px] tracking-[0.16em] uppercase block ${mutedInk}`}>
                          ADDRESS / ĐỊA CHỈ
                        </span>
                        <span className={`text-[11px] font-medium leading-tight ${secondaryInk}`}>
                          Trái Đất · Quỹ đạo bạn thân
                        </span>
                      </div>

                      <div className="pb-1" style={{ borderBottom: `1px solid ${dividerColor}` }}>
                        <span className={`font-mono text-[7.5px] tracking-[0.16em] uppercase block ${mutedInk}`}>
                          RE / HỒI ÂM
                        </span>
                        <span className={`text-[10.5px] font-semibold leading-tight block truncate ${primaryInk}`}>
                          {replyContextLabel}
                        </span>
                      </div>
                    </div>

                    {/* Bottom-right mini 3D royal wax seal */}
                    <div className="flex items-end justify-between">
                      <span className={`font-mono text-[7px] uppercase tracking-[0.14em] ${mutedInk}`}>
                        SPECIAL POST
                      </span>
                      <div
                        className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                        style={{
                          background:
                            'radial-gradient(circle at 32% 28%, #e14252 0%, #a61c2e 48%, #6d101d 82%, #3d070f 100%)',
                          boxShadow:
                            '0 6px 14px rgba(0,0,0,0.45), inset 0 1px 3px rgba(255,255,255,0.35), inset 0 -2px 5px rgba(0,0,0,0.65)',
                        }}
                      >
                        <div className="w-8 h-8 rounded-full border border-amber-200/65 flex items-center justify-center">
                          <span className="font-handwriting text-lg font-black text-amber-100 leading-none">
                            L
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Composer Controls */}
            <div className="space-y-3 text-left">
              {/* Theme & Mood Pickers */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {POSTCARD_THEMES.map((t) => {
                    const selected = t.id === theme;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          audioManager.playButtonSfx();
                          setTheme(t.id);
                        }}
                        className={`min-h-[34px] px-3 rounded-full text-[12px] font-medium flex items-center gap-1.5 border transition-all cursor-pointer ${
                          selected
                            ? 'bg-white/[0.16] border-[#F5C451]/60 text-white'
                            : 'bg-white/[0.05] border-white/[0.12] text-white/70 hover:text-white'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                          style={{ backgroundColor: t.swatch }}
                        />
                        <span>{t.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {POSTCARD_MOODS.map((m) => {
                    const selected = m.id === mood;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          audioManager.playButtonSfx();
                          setMood(m.id);
                        }}
                        title={m.label}
                        className={`min-h-[34px] px-2.5 rounded-full text-[12px] border transition-all cursor-pointer flex items-center gap-1 ${
                          selected
                            ? 'bg-[#F5C451]/20 border-[#F5C451]/55 text-amber-100'
                            : 'bg-white/[0.05] border-white/[0.12] text-white/75 hover:text-white'
                        }`}
                      >
                        <span>{m.emoji}</span>
                        <span className="hidden sm:inline text-[11px]">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Starter Prompts */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-white/55 mr-0.5">Gợi ý nhanh:</span>
                {REPLY_QUICK_PROMPTS.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      audioManager.playButtonSfx();
                      setMessage(prompt);
                    }}
                    className="px-2.5 py-1 rounded-full text-[11px] bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-white/80 hover:text-white transition-colors cursor-pointer max-w-full truncate"
                  >
                    {idx === 0 ? 'Cảm ơn siêu dễ thương ✨' : idx === 1 ? 'Bất ngờ & cảm động 🥹' : 'Chốt kèo trà sữa 🧋'}
                  </button>
                ))}
              </div>

              {/* Message Textarea (15px font prevents iOS Safari zoom on focus) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-white/60 px-0.5">
                  <label htmlFor="reply-postcard-message">Lời hồi âm của Lam</label>
                  <div className="flex items-center gap-2">
                    <span className="tabular-nums">
                      {message.length}/{MAX_REPLY_CHARS}
                    </span>
                    {message.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          audioManager.playButtonSfx();
                          setMessage('');
                        }}
                        className="inline-flex items-center gap-0.5 text-rose-300/80 hover:text-rose-200 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Xóa</span>
                      </button>
                    )}
                  </div>
                </div>
                <textarea
                  ref={textareaRef}
                  id="reply-postcard-message"
                  rows={3}
                  maxLength={MAX_REPLY_CHARS}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Viết vài dòng cảm nhận hoặc lời nhắn gửi lại Đăng..."
                  className="w-full rounded-[16px] bg-white/[0.06] border border-white/[0.14] focus:border-[#F5C451]/60 focus:outline-none px-3.5 py-2.5 text-[15px] text-white placeholder:text-white/40 resize-none leading-relaxed select-text"
                />
              </div>

              {/* Signature Row */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label
                  htmlFor="reply-postcard-signature"
                  className="text-[12px] text-white/70 shrink-0"
                >
                  Chữ ký người gửi:
                </label>
                <input
                  id="reply-postcard-signature"
                  type="text"
                  maxLength={MAX_SIGNATURE_CHARS}
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  placeholder={DEFAULT_SIGNATURE}
                  className="flex-1 rounded-[14px] bg-white/[0.06] border border-white/[0.14] focus:border-[#F5C451]/60 focus:outline-none px-3 py-2 text-[15px] text-white placeholder:text-white/40 select-text"
                />
              </div>
            </div>

            {/* Email sent confirmation banner */}
            <AnimatePresence>
              {emailSentSuccess && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="text-[12px] text-emerald-100 bg-emerald-500/20 border border-emerald-400/45 rounded-full px-4 py-1.5 text-center font-medium"
                  role="status"
                >
                  💌 Đã gửi bưu thiếp hồi âm thẳng vào Gmail của {birthdayConfig.senderName} rồi nha!
                </motion.p>
              )}
            </AnimatePresence>

            {/* Inline export / email error */}
            <AnimatePresence>
              {exportError && (
                <motion.p
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="text-[11px] text-rose-100 bg-rose-500/20 border border-rose-400/40 rounded-2xl px-3.5 py-2 text-center leading-snug"
                  role="alert"
                >
                  {exportError}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleSendToEmail}
                disabled={isSendingEmail || isExporting}
                className={`min-h-[42px] px-5 rounded-full font-semibold text-[13px] flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-50 ${
                  emailSentSuccess
                    ? 'bg-emerald-500/30 text-emerald-100 border border-emerald-400/50'
                    : 'apple-btn-primary'
                }`}
              >
                {isSendingEmail ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-spin text-[#F5C451]" />
                    <span>Đang gửi cho Đăng...</span>
                  </>
                ) : emailSentSuccess ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>Đã gửi vào Mail!</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 text-[#F5C451]" />
                    <span>Gửi thẳng cho Đăng</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleSavePng}
                disabled={isExporting || isSendingEmail}
                className={`min-h-[42px] px-4 rounded-full font-medium text-[13px] flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-50 border ${
                  exportSuccess
                    ? 'bg-emerald-500/25 text-emerald-100 border-emerald-400/45'
                    : 'apple-btn-glass'
                }`}
              >
                {isExporting ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-spin text-[#F5C451]" />
                    <span>Đang lưu...</span>
                  </>
                ) : exportSuccess ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>Đã lưu ảnh!</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 text-[#F5C451]" />
                    <span>Lưu Bưu Thiếp</span>
                  </>
                )}
              </button>

              {canNativeShare && (
                <button
                  type="button"
                  onClick={handleShare}
                  disabled={isExporting || isSendingEmail}
                  className="apple-btn-glass min-h-[42px] px-4 text-[13px] disabled:opacity-50"
                >
                  <Share2 className="w-4 h-4 text-sky-300" />
                  <span>Chia sẻ</span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
