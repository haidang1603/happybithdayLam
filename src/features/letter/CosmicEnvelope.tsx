import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Unlock, Send, Sparkles, Star } from 'lucide-react';
import { useExperienceStore } from '@/stores/useExperienceStore';

export interface CosmicEnvelopeProps {
  variant?: 'hero' | 'capsule';
  /** Top-left courier label, e.g. 'ORBIT AIR MAIL' */
  airmailLabel?: string;
  /** Top-left sender line, e.g. 'Lê Hải Đăng (Trái Đất)' */
  senderText: string;
  /** Small label above headline, e.g. 'Kính gửi người bạn đặc biệt' */
  kicker: string;
  /** Handwritten main title (recipient name or capsule title) */
  headline: string;
  /** Secondary line below headline */
  subtitle: string;
  /** Stamp top badge, e.g. '20th' or 'CAPSULE' */
  stampBadge: string;
  /** Stamp bottom date, e.g. '02/12/2006' or '02/01/2027' */
  stampDate: string;
  /** Postmark date line, e.g. '02.12.2026' or '02.01.2027' */
  postmarkDate: string;
  /** Stamp centerpiece: either 'star' (Star icon) or an emoji string like '🌙' / '🧧' */
  stampEmblem: 'star' | string;
  /** Seal state: 'ready' (main letter or unlocked capsule) | 'locked' (sealed capsule) */
  sealState: 'ready' | 'locked';
  /** Monogram text on wax seal when ready (e.g. { main: 'L', sub: '2006' }); when locked shows gold Lock icon */
  sealMonogram?: { main: string; sub: string };
  /** Whether the flap is currently animating open */
  isUnsealing?: boolean;
  /** Trigger gentle shake feedback when clicking a locked capsule */
  isShaking?: boolean;
  /** Hint pill below wax seal */
  actionHint: string;
  /** Optional countdown strip rendered as a sleek postal dispatch slip on locked envelopes */
  countdown?: {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    unlockLabel: string;
    lockedNotice?: string | null;
  };
  onClick: () => void;
}

export function CosmicEnvelope({
  variant = 'hero',
  airmailLabel = 'ORBIT AIR MAIL',
  senderText,
  kicker,
  headline,
  subtitle,
  stampBadge,
  stampDate,
  postmarkDate,
  stampEmblem,
  sealState,
  sealMonogram,
  isUnsealing = false,
  isShaking = false,
  actionHint,
  countdown,
  onClick,
}: CosmicEnvelopeProps) {
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);
  const [mousePos, setMousePos] = useState({ x: 0.5, y: 0.5 });
  const [isHovered, setIsHovered] = useState(false);

  const isHero = variant === 'hero';
  const isLocked = sealState === 'locked';

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setMousePos({ x, y });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClick();
    }
  };

  const tiltX = isHovered && !reducedMotion && !isUnsealing ? (mousePos.y - 0.5) * -9 : 0;
  const tiltY = isHovered && !reducedMotion && !isUnsealing ? (mousePos.x - 0.5) * 9 : 0;
  const glareX = mousePos.x * 100;
  const glareY = mousePos.y * 100;

  return (
    <motion.div
      role="button"
      tabIndex={0}
      aria-label={`${headline} — ${actionHint}`}
      onClick={onClick}
      onKeyDown={handleKeyDown}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      animate={isShaking ? { x: [-7, 7, -5, 5, -2, 2, 0] } : { x: 0 }}
      transition={isShaking ? { duration: 0.38 } : { duration: 0.25 }}
      className={`group relative cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300/70 rounded-[26px] ${
        isHero ? 'mx-auto max-w-md w-full' : 'w-full'
      }`}
      style={{ perspective: '1100px' }}
    >
      {/* Envelope Shell */}
      <div
        className={`relative rounded-[26px] overflow-hidden border transition-all duration-500 ${
          isUnsealing
            ? 'border-amber-300/80 scale-[1.03] shadow-[0_0_55px_rgba(245,196,81,0.42),0_26px_60px_rgba(0,0,0,0.82)]'
            : isLocked
            ? 'border-amber-300/35 hover:border-amber-300/55 shadow-[0_20px_50px_rgba(0,0,0,0.72)]'
            : 'border-amber-300/45 hover:border-amber-200/75 shadow-[0_24px_56px_rgba(0,0,0,0.78)] hover:scale-[1.015] active:scale-[0.988]'
        }`}
        style={{
          background: 'linear-gradient(145deg, #1b1636 0%, #241b48 48%, #131026 100%)',
          transform: `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`,
          transition: isHovered ? 'transform 0.12s ease-out, box-shadow 0.35s ease, border-color 0.35s ease' : 'transform 0.45s cubic-bezier(0.32, 0.72, 0, 1), box-shadow 0.35s ease, border-color 0.35s ease',
          transformStyle: 'preserve-3d',
        }}
      >
        {/* Subtle woven linen paper texture */}
        <div
          className="absolute inset-0 pointer-events-none opacity-90"
          style={{
            backgroundImage:
              'repeating-linear-gradient(45deg, rgba(255,255,255,0.018) 0px, rgba(255,255,255,0.018) 1px, transparent 1px, transparent 6px)',
          }}
        />

        {/* Peeking cream parchment letter sheet sliding out when unsealing */}
        <div
          className={`absolute left-5 right-5 top-3 h-24 rounded-t-xl pointer-events-none transition-all duration-700 ${
            isUnsealing ? '-translate-y-4 opacity-100' : 'translate-y-6 opacity-0'
          }`}
          style={{
            background: 'linear-gradient(180deg, #f7f0de 0%, #eadcb8 100%)',
            boxShadow: '0 -4px 18px rgba(0,0,0,0.35)',
            border: '1px solid rgba(180,140,70,0.35)',
          }}
        >
          <div className="mt-4 mx-5 space-y-2 opacity-40">
            <div className="h-[1px] bg-amber-900/50" />
            <div className="h-[1px] bg-amber-900/50 w-4/5" />
            <div className="h-[1px] bg-amber-900/50 w-3/5" />
          </div>
        </div>

        {/* Authentic 4-Flap Folded Envelope Geometry */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {/* Left & Right subtle side fold shading */}
          <polygon points="0,0 50,52 0,100" fill="rgba(10, 7, 24, 0.22)" />
          <polygon points="100,0 50,52 100,100" fill="rgba(10, 7, 24, 0.26)" />
          {/* Bottom pocket fold shading */}
          <polygon points="0,100 50,48 100,100" fill="rgba(34, 24, 68, 0.34)" />
          {/* Crisp gold-ivory diagonal crease lines */}
          <line x1="0" y1="100" x2="50" y2="48" stroke="rgba(245, 208, 122, 0.14)" strokeWidth="0.35" />
          <line x1="100" y1="100" x2="50" y2="48" stroke="rgba(245, 208, 122, 0.14)" strokeWidth="0.35" />
          <line x1="0" y1="0" x2="50" y2="48" stroke="rgba(245, 208, 122, 0.08)" strokeWidth="0.25" />
          <line x1="100" y1="0" x2="50" y2="48" stroke="rgba(245, 208, 122, 0.08)" strokeWidth="0.25" />
        </svg>

        {/* Top Triangular V-Flap with unseal animation */}
        <div
          className={`absolute top-0 left-0 right-0 pointer-events-none origin-top transition-all duration-700 ${
            isHero ? 'h-32 sm:h-36' : 'h-24 sm:h-28'
          } ${isUnsealing ? 'opacity-0' : 'opacity-100'}`}
          style={{
            transform: isUnsealing ? 'rotateX(-165deg)' : 'rotateX(0deg)',
            transformStyle: 'preserve-3d',
            filter: 'drop-shadow(0 10px 16px rgba(0, 0, 0, 0.52))',
          }}
        >
          <div
            className="w-full h-full"
            style={{
              background: 'linear-gradient(180deg, #2d2156 0%, #1c1539 78%, #16102e 100%)',
              clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
            }}
          />
          {/* Gold-trimmed V outline */}
          <svg
            className="absolute inset-0 w-full h-full"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M 0 0 L 50 100 L 100 0"
              fill="none"
              stroke="rgba(245, 208, 122, 0.34)"
              strokeWidth="0.65"
            />
          </svg>
        </div>

        {/* Double Champagne-Gold Hairline Inner Frame */}
        <div className="absolute inset-2 rounded-[18px] border border-amber-200/20 pointer-events-none" />
        <div className="absolute inset-[13px] rounded-[14px] border border-dashed border-amber-200/12 pointer-events-none" />

        {/* Subtle Corner Foil Accents */}
        <span className="absolute top-3 left-3 text-[8px] text-amber-200/40 pointer-events-none select-none">✦</span>
        <span className="absolute bottom-3 left-3 text-[8px] text-amber-200/35 pointer-events-none select-none">✦</span>
        <span className="absolute bottom-3 right-3 text-[8px] text-amber-200/35 pointer-events-none select-none">✦</span>

        {/* Warm Champagne Hover Specular Glare */}
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-300 z-30"
          style={{
            opacity: isHovered && !reducedMotion && !isUnsealing ? 0.22 : 0,
            background: `radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255, 232, 179, 0.65) 0%, rgba(245, 196, 81, 0.14) 34%, transparent 64%)`,
          }}
        />

        {/* Postage Stamp & Circular Ink Postmark (Top-Right) */}
        <div
          className={`absolute z-20 flex flex-col items-center ${
            isHero ? 'top-4 right-4' : 'top-3.5 right-3.5'
          }`}
        >
          {/* Perforated Vintage Postage Stamp */}
          <div
            className={`relative rounded-[4px] bg-gradient-to-br from-[#2a1f4d] via-[#1c1536] to-[#120d26] p-[3px] shadow-[0_6px_16px_rgba(0,0,0,0.55)] border border-amber-200/50 ${
              isHero ? 'w-[60px] h-[74px]' : 'w-[50px] h-[62px]'
            }`}
          >
            <div className="w-full h-full border-[1.5px] border-dashed border-amber-200/65 rounded-[2px] px-1 py-1 flex flex-col items-center justify-between">
              <div className={`flex items-center justify-between w-full font-mono text-amber-200/90 leading-none ${
                isHero ? 'text-[7px]' : 'text-[6px]'
              }`}>
                <span>GLX</span>
                <span>{stampBadge}</span>
              </div>

              <div
                className={`rounded-full bg-amber-300/12 border border-amber-200/45 flex items-center justify-center ${
                  isHero ? 'w-7 h-7' : 'w-6 h-6'
                }`}
              >
                {stampEmblem === 'star' ? (
                  <Star className={`${isHero ? 'w-4 h-4' : 'w-3.5 h-3.5'} text-amber-200 fill-amber-300/35`} />
                ) : (
                  <span className={isHero ? 'text-sm leading-none' : 'text-xs leading-none'}>
                    {stampEmblem}
                  </span>
                )}
              </div>

              <span className={`font-mono text-purple-100/85 tracking-tight leading-none ${
                isHero ? 'text-[6.5px]' : 'text-[5.5px]'
              }`}>
                {stampDate}
              </span>
            </div>
          </div>

          {/* Tilted Circular Cancellation Postmark + Wavy Lines */}
          <div
            className={`absolute pointer-events-none rotate-[14deg] flex items-center justify-center rounded-full border border-dashed border-amber-200/30 ${
              isHero ? '-left-8 top-3 w-14 h-14' : '-left-7 top-2 w-12 h-12'
            }`}
          >
            <span className={`font-mono uppercase tracking-wider text-amber-200/40 text-center leading-tight ${
              isHero ? 'text-[5.2px]' : 'text-[4.6px]'
            }`}>
              ★ ORBIT MAIL ★
              <br />
              {postmarkDate}
            </span>
          </div>
          <svg
            className={`absolute pointer-events-none opacity-30 ${
              isHero ? '-left-14 top-7 w-10 h-5' : '-left-12 top-5 w-8 h-4'
            }`}
            viewBox="0 0 40 16"
            fill="none"
            aria-hidden="true"
          >
            <path d="M1 3 Q 6 0, 11 3 T 21 3 T 31 3 T 39 3" stroke="#FDE68A" strokeWidth="1" />
            <path d="M1 8 Q 6 5, 11 8 T 21 8 T 31 8 T 39 8" stroke="#FDE68A" strokeWidth="1" />
            <path d="M1 13 Q 6 10, 11 13 T 21 13 T 31 13 T 39 13" stroke="#FDE68A" strokeWidth="1" />
          </svg>
        </div>

        {/* Content Stack */}
        <div className={`relative z-10 flex flex-col ${isHero ? 'px-6 sm:px-8 pt-6 pb-6' : 'px-5 pt-5 pb-5'}`}>
          {/* Top-Left Airmail Header */}
          <div className={`text-left space-y-1 ${isHero ? 'pr-20' : 'pr-16'}`}>
            <div className="flex items-center gap-1.5 font-mono uppercase tracking-[0.18em] text-amber-200/80 text-[9.5px]">
              <Send className="w-3 h-3 text-rose-300 shrink-0" />
              <span className="truncate">{airmailLabel}</span>
            </div>
            <p className="text-[11px] text-white/70 font-sans truncate">
              Từ: <span className="text-amber-100 font-semibold">{senderText}</span>
            </p>
            {!isHero && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium border mt-0.5 ${
                  isLocked
                    ? 'bg-slate-900/55 text-slate-200/90 border-amber-200/20'
                    : 'bg-amber-400/15 text-amber-200 border-amber-300/40'
                }`}
              >
                {isLocked ? (
                  <>
                    <Lock className="w-2.5 h-2.5 text-amber-200/80" />
                    <span>Niêm phong</span>
                  </>
                ) : (
                  <>
                    <Unlock className="w-2.5 h-2.5 text-amber-200" />
                    <span>Đã mở khóa</span>
                  </>
                )}
              </span>
            )}
          </div>

          {/* Center Addressee Calligraphy */}
          <div className={`text-center ${isHero ? 'pt-11 pb-7 space-y-2' : 'pt-8 pb-5 space-y-1.5'}`}>
            <span className={`uppercase tracking-[0.22em] text-rose-200/80 font-mono block ${
              isHero ? 'text-[10px]' : 'text-[9px]'
            }`}>
              — {kicker} —
            </span>
            <h3
              className={`font-handwriting text-amber-100 font-bold tracking-wide drop-shadow-[0_2px_12px_rgba(245,196,81,0.45)] leading-tight ${
                isHero ? 'text-3xl sm:text-4xl' : 'text-[26px] sm:text-[28px]'
              }`}
            >
              {headline}
            </h3>
            <p className={`text-white/70 font-sans leading-relaxed ${
              isHero ? 'text-[12.5px]' : 'text-[11.5px] line-clamp-2'
            }`}>
              {subtitle}
            </p>
          </div>

          {/* Sculpted 3D Royal Wax Seal */}
          <div className="flex flex-col items-center">
            <div
              className={`relative rounded-full flex items-center justify-center transition-all duration-300 ${
                isHero ? 'w-[72px] h-[72px]' : 'w-[60px] h-[60px]'
              } ${
                isUnsealing
                  ? 'scale-125 rotate-12 opacity-75'
                  : isLocked
                  ? 'group-hover:scale-105'
                  : 'group-hover:scale-110'
              }`}
              style={{
                background: isLocked
                  ? 'radial-gradient(circle at 32% 28%, #c93b52 0%, #861b34 50%, #4f0e22 84%, #2d0714 100%)'
                  : 'radial-gradient(circle at 32% 28%, #e14252 0%, #a61c2e 48%, #6d101d 82%, #3d070f 100%)',
                boxShadow: isLocked
                  ? '0 10px 24px rgba(0,0,0,0.68), inset 0 2px 4px rgba(255,255,255,0.28), inset 0 -4px 7px rgba(0,0,0,0.72), 0 0 18px rgba(190,45,82,0.28)'
                  : '0 10px 26px rgba(0,0,0,0.72), inset 0 2px 5px rgba(255,255,255,0.36), inset 0 -4px 8px rgba(0,0,0,0.78), 0 0 26px rgba(225,66,82,0.45)',
              }}
            >
              {/* Organic outer molten wax rim */}
              <div
                className="absolute inset-[-3px] rounded-full border-2 pointer-events-none opacity-65"
                style={{
                  borderColor: isLocked ? 'rgba(201, 59, 82, 0.45)' : 'rgba(225, 66, 82, 0.5)',
                }}
              />

              {/* Gold-rimmed recessed inner stamp */}
              <div
                className={`rounded-full border border-amber-200/65 flex flex-col items-center justify-center shadow-inner ${
                  isHero ? 'w-[52px] h-[52px]' : 'w-[44px] h-[44px]'
                }`}
                style={{
                  background: isLocked
                    ? 'linear-gradient(145deg, #4b0f21 0%, #7d1a33 55%, #3d0919 100%)'
                    : 'linear-gradient(145deg, #5c0b15 0%, #991b2e 55%, #4a0811 100%)',
                }}
              >
                {isLocked ? (
                  <>
                    <Lock className={`${isHero ? 'w-5 h-5' : 'w-4 h-4'} text-amber-200 drop-shadow`} />
                    <span className="text-[6px] font-mono tracking-[0.16em] text-amber-200/90 uppercase mt-0.5 leading-none">
                      SEALED
                    </span>
                  </>
                ) : sealMonogram ? (
                  <>
                    <span className={`font-handwriting font-black text-amber-100 drop-shadow leading-none ${
                      isHero ? 'text-2xl' : 'text-xl'
                    }`}>
                      {sealMonogram.main}
                    </span>
                    <span className="text-[6.5px] font-mono tracking-[0.16em] text-amber-200/90 uppercase leading-none mt-0.5">
                      {sealMonogram.sub}
                    </span>
                  </>
                ) : (
                  <Unlock className={`${isHero ? 'w-5 h-5' : 'w-4 h-4'} text-amber-200 drop-shadow`} />
                )}
              </div>

              {!isLocked && (
                <Sparkles className="absolute -top-1 -right-1 w-3.5 h-3.5 text-amber-200 animate-pulse" />
              )}
            </div>

            {/* Action Hint Pill */}
            <motion.div
              animate={!isLocked && !reducedMotion ? { y: [0, -2.5, 0] } : undefined}
              transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
              className={`mt-2.5 px-3 py-1 rounded-full backdrop-blur-md border text-[11px] font-medium tracking-wide inline-flex items-center gap-1.5 shadow-md ${
                isLocked
                  ? 'bg-black/45 border-amber-200/20 text-white/75'
                  : 'bg-black/55 border-amber-300/40 text-amber-100'
              }`}
            >
              {isLocked ? (
                <Lock className="w-3 h-3 text-amber-200/75" />
              ) : (
                <Sparkles className="w-3 h-3 text-amber-300" />
              )}
              <span>{actionHint}</span>
            </motion.div>
          </div>

          {/* Sleek Postal Dispatch Countdown Strip (Locked Time Capsules only) */}
          {countdown && isLocked && (
            <div className="mt-3.5 space-y-1.5">
              <div className="rounded-xl bg-black/35 backdrop-blur-md border border-amber-200/16 px-2 py-2">
                <div className="grid grid-cols-4 divide-x divide-white/10 text-center">
                  {[
                    { label: 'Ngày', value: countdown.days },
                    { label: 'Giờ', value: countdown.hours },
                    { label: 'Phút', value: countdown.minutes },
                    { label: 'Giây', value: countdown.seconds },
                  ].map((unit) => (
                    <div key={unit.label} className="px-1">
                      <div className="text-[13.5px] font-bold text-amber-200 tabular-nums leading-tight">
                        {String(unit.value).padStart(2, '0')}
                      </div>
                      <div className="text-[9.5px] text-white/55 tracking-wide mt-0.5">
                        {unit.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <AnimatePresence>
                {countdown.lockedNotice && (
                  <motion.p
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.2 }}
                    className="text-[11px] text-amber-200 text-center font-medium"
                  >
                    {countdown.lockedNotice}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
