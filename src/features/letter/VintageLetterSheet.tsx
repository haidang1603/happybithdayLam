import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toPng } from 'html-to-image';
import { RotateCcw, Download, Sparkles, Check, PenLine } from 'lucide-react';
import { audioManager } from '@/utils/audioManager';
import type { TimeCapsuleLetter } from '@/utils/timeCapsule';

// Exact proportional base dimensions of vintage-letter-paper.jpg (682 x 1024)
export const LETTER_BASE_WIDTH = 540;
export const LETTER_BASE_HEIGHT = 810;

export interface FixedLetterRow {
  text: string;
  align: 'left' | 'right' | 'center';
  isDate?: boolean;
  isSalutation?: boolean;
  isBold?: boolean;
  isAccent?: boolean;
  isSignature?: boolean;
  isNote?: boolean;
}

type VintageLetterSheetProps = {
  downloadFileName: string;
  onFoldBack: () => void;
  onOpenReply?: () => void;
} & (
  | {
      mode: 'fixed-rows';
      rows: FixedLetterRow[];
      linePercentages: number[];
    }
  | {
      mode: 'capsule';
      capsule: TimeCapsuleLetter;
    }
);

const STARDUST_PARTICLES = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  size: i % 3 === 0 ? '4px' : i % 2 === 0 ? '3px' : '2px',
  left: `${(i * 19 + 7) % 92}%`,
  top: `${(i * 27 + 11) % 92}%`,
  color: i % 3 === 0 ? '#fde047' : i % 2 === 0 ? '#f472b6' : '#67e8f9',
  shadow:
    i % 3 === 0
      ? '0 0 6px #fde047, 0 0 12px rgba(253,224,71,0.6)'
      : i % 2 === 0
      ? '0 0 6px #f472b6, 0 0 12px rgba(244,114,182,0.6)'
      : '0 0 6px #67e8f9, 0 0 12px rgba(103,232,249,0.6)',
  duration: `${1.8 + (i % 4) * 0.6}s`,
  delay: `${(i % 5) * 0.3}s`,
}));

export function VintageLetterSheet(props: VintageLetterSheetProps) {
  const { downloadFileName, onFoldBack, onOpenReply } = props;

  const [isExporting, setIsExporting] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 });
  const [isHovered, setIsHovered] = useState(false);

  const verticalReserve = onOpenReply ? 252 : 210;

  const [scale, setScale] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const availH = Math.max(260, window.innerHeight - verticalReserve);
      const availW = Math.min(LETTER_BASE_WIDTH, window.innerWidth - 32);
      return Math.min(1, availH / LETTER_BASE_HEIGHT, availW / LETTER_BASE_WIDTH);
    }
    return 0.8;
  });

  const letterPaperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateScale = () => {
      if (typeof window !== 'undefined') {
        const availH = Math.max(260, window.innerHeight - verticalReserve);
        const availW = Math.min(LETTER_BASE_WIDTH, window.innerWidth - 32);
        setScale(Math.min(1, availH / LETTER_BASE_HEIGHT, availW / LETTER_BASE_WIDTH));
      }
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [verticalReserve]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
    });
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length > 0) {
      const touch = e.touches[0];
      const rect = e.currentTarget.getBoundingClientRect();
      setMousePos({
        x: Math.max(0, Math.min(1, (touch.clientX - rect.left) / rect.width)),
        y: Math.max(0, Math.min(1, (touch.clientY - rect.top) / rect.height)),
      });
      setIsHovered(true);
    }
  };

  const tiltX = isHovered && !isExporting ? (mousePos.y - 0.5) * -12 : 0;
  const tiltY = isHovered && !isExporting ? (mousePos.x - 0.5) * 12 : 0;
  const glareX = mousePos.x * 100;
  const glareY = mousePos.y * 100;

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
      link.download = downloadFileName;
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

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.96 }}
      transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
      className="flex flex-col items-center w-full"
    >
      {/* Top Utility Toolbar - Liquid Glass Pills */}
      <div className="flex items-center justify-center gap-2 z-30 mb-3">
        <button
          type="button"
          onClick={onFoldBack}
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

      {/* Responsive Scaling Wrapper */}
      <div
        className="w-full flex justify-center items-start overflow-visible"
        style={{ height: `${LETTER_BASE_HEIGHT * scale}px` }}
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
          <div
            className="perspective-1000 w-full h-full cursor-grab active:cursor-grabbing"
            onMouseMove={handleMouseMove}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            onTouchMove={handleTouchMove}
            onTouchStart={() => setIsHovered(true)}
            onTouchEnd={() => setIsHovered(false)}
          >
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

              {/* Ambient Glowing Stardust Particles */}
              {STARDUST_PARTICLES.map((p) => (
                <div
                  key={`stardust-${p.id}`}
                  className="absolute rounded-full pointer-events-none z-30 animate-pulse"
                  style={{
                    width: p.size,
                    height: p.size,
                    left: p.left,
                    top: p.top,
                    backgroundColor: p.color,
                    boxShadow: p.shadow,
                    animationDuration: p.duration,
                    animationDelay: p.delay,
                  }}
                />
              ))}

              {props.mode === 'fixed-rows' ? (
                props.rows.map((row, idx) => {
                  if (!row.text) return null;
                  const lineTopPct = props.linePercentages[idx];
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
                        row.align === 'center'
                          ? 'text-center'
                          : row.align === 'right'
                          ? 'text-right'
                          : 'text-left'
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
                })
              ) : (
                <>
                  {/* Top-right date line aligned to line 2 */}
                  <div
                    style={{
                      position: 'absolute',
                      left: '8.4%',
                      right: '12%',
                      top: '8.11%',
                      transform: 'translateY(-86%)',
                    }}
                    className="font-handwriting text-right leading-none select-text"
                  >
                    <span className="text-[16px] text-stone-700 italic font-semibold">
                      Vũ Trụ, ngày {props.capsule.unlockLabel}
                    </span>
                  </div>

                  {/* Wrapped handwritten Time Capsule body */}
                  <div
                    style={{
                      position: 'absolute',
                      left: '8.8%',
                      right: '8.8%',
                      top: '13.2%',
                      bottom: '10.5%',
                    }}
                    className="flex flex-col justify-between font-handwriting select-text text-left"
                  >
                    <div className="space-y-4">
                      <p className="text-[23px] text-[#211a14] font-black tracking-wide leading-snug">
                        {props.capsule.salutation}
                      </p>

                      <div className="space-y-4">
                        {props.capsule.paragraphs.map((paragraph, idx) => (
                          <p
                            key={idx}
                            className="text-[19px] leading-[1.48] text-[#221c16] font-semibold"
                          >
                            {paragraph}
                          </p>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 text-center space-y-1.5">
                      <p className="text-[22px] text-[#2c1810] font-black tracking-wide leading-tight">
                        {props.capsule.signature}
                      </p>
                    </div>
                  </div>

                  {/* Bottom postal note aligned to line 28 */}
                  <div
                    style={{
                      position: 'absolute',
                      left: '8.4%',
                      right: '8.4%',
                      top: '96.29%',
                      transform: 'translateY(-86%)',
                    }}
                    className="text-center leading-none select-text"
                  >
                    <span className="text-[11.5px] font-mono text-stone-600 tracking-wider">
                      Hộp Thời Gian • {props.capsule.emoji} {props.capsule.title}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Reply-to-Earth pill directly below the vintage letter */}
      {onOpenReply && (
        <button
          type="button"
          onClick={onOpenReply}
          className="mt-3 glass-dock min-h-[36px] px-4 rounded-full inline-flex items-center gap-1.5 text-[12px] font-medium text-amber-100 hover:text-white border border-amber-300/35 hover:border-amber-200/60 transition-all cursor-pointer active:scale-95 z-30"
        >
          <PenLine className="w-3.5 h-3.5 text-[#F5C451]" />
          <span>Viết thư hồi âm gửi Trái Đất</span>
        </button>
      )}
    </motion.div>
  );
}
