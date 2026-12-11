import { motion } from 'framer-motion';
import type { ResolvedCosmicMood } from '@/utils/cosmicMood';
import type { CompanionExpression } from './companionData';

export const DANG_PORTRAIT_SRC = '/images/companion/dang-miyamura.jpg';

interface DangAvatarSvgProps {
  expression: CompanionExpression;
  mood: ResolvedCosmicMood;
  patTrigger?: number;
  reducedMotion?: boolean;
  compact?: boolean;
  className?: string;
}

const MOOD_STYLES: Record<
  ResolvedCosmicMood,
  { ringGradient: string; outerGlow: string; starFill: string }
> = {
  galaxy: {
    ringGradient: 'from-purple-400 via-pink-400 to-cyan-300',
    outerGlow: 'shadow-[0_0_22px_rgba(167,139,250,0.55)]',
    starFill: '#e9d5ff',
  },
  snow: {
    ringGradient: 'from-sky-300 via-cyan-200 to-indigo-300',
    outerGlow: 'shadow-[0_0_22px_rgba(125,211,252,0.55)]',
    starFill: '#e0f2fe',
  },
  meteor: {
    ringGradient: 'from-indigo-400 via-cyan-300 to-amber-300',
    outerGlow: 'shadow-[0_0_22px_rgba(99,102,241,0.6)]',
    starFill: '#fef08a',
  },
  dawn: {
    ringGradient: 'from-amber-300 via-rose-400 to-purple-400',
    outerGlow: 'shadow-[0_0_22px_rgba(251,146,60,0.5)]',
    starFill: '#fde68a',
  },
};

const EXPRESSION_BADGE: Partial<Record<CompanionExpression, string>> = {
  happy: '✨',
  blush: '///',
  excited: '⭐',
  quiet: '🤫',
};

export function DangAvatarSvg({
  expression,
  mood,
  patTrigger = 0,
  reducedMotion = false,
  compact = false,
  className = 'w-16 h-16 sm:w-20 sm:h-20',
}: DangAvatarSvgProps) {
  const moodStyle = MOOD_STYLES[mood];
  const badgeText = !compact ? EXPRESSION_BADGE[expression] : undefined;

  return (
    <motion.div
      key={patTrigger}
      animate={
        reducedMotion || patTrigger === 0
          ? undefined
          : {
              scaleX: [1, 1.07, 0.96, 1],
              scaleY: [1, 0.9, 1.06, 1],
              rotate: [0, -6, 5, 0],
            }
      }
      transition={patTrigger > 0 ? { duration: 0.55, ease: 'easeOut' } : undefined}
      className={`relative inline-flex items-center justify-center select-none ${className}`}
    >
      {/* Glowing Cosmic Ring Frame */}
      <div
        className={`relative w-full h-full rounded-full p-[2.5px] bg-gradient-to-tr ${moodStyle.ringGradient} ${
          compact ? 'shadow-md' : moodStyle.outerGlow
        }`}
      >
        <div className="relative w-full h-full rounded-full overflow-hidden bg-slate-900">
          <img
            src={DANG_PORTRAIT_SRC}
            alt="Nhân vật đồng hành Đăng (Miyamura Izumi)"
            className="w-full h-full object-cover object-[50%_18%] scale-[1.06] pointer-events-none"
            draggable={false}
          />

          {/* Subtle Blush Overlay inside Frame */}
          {!compact && expression === 'blush' && (
            <>
              <div className="absolute inset-0 bg-rose-400/18 pointer-events-none" />
              <svg
                viewBox="0 0 100 100"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <ellipse cx="30" cy="60" rx="10" ry="5" fill="#fb7185" opacity="0.45" />
                <ellipse cx="70" cy="60" rx="10" ry="5" fill="#fb7185" opacity="0.45" />
                <g stroke="#f43f5e" strokeWidth="1.8" strokeLinecap="round" opacity="0.85">
                  <path d="M24 62 L27 57 M28.5 62 L31.5 57 M33 62 L36 57" />
                  <path d="M64 62 L67 57 M68.5 62 L71.5 57 M73 62 L76 57" />
                </g>
              </svg>
            </>
          )}

          {/* Soft Warm Glow for Happy / Excited */}
          {!compact && (expression === 'happy' || expression === 'excited') && (
            <div className="absolute inset-0 bg-amber-300/10 pointer-events-none" />
          )}

          {/* Quiet Tint for Letter Scene */}
          {!compact && expression === 'quiet' && (
            <div className="absolute inset-0 bg-indigo-950/20 pointer-events-none" />
          )}

          {/* Sleepy Dim Vignette */}
          {expression === 'sleepy' && (
            <div className="absolute inset-0 bg-slate-950/45 pointer-events-none" />
          )}
        </div>
      </div>

      {/* 2D SVG Cosmic Sparkles / Snowflakes Orbiting Overlay */}
      {!compact && (
        <svg
          viewBox="0 0 100 100"
          className="absolute -inset-1.5 w-[calc(100%+12px)] h-[calc(100%+12px)] pointer-events-none overflow-visible"
          aria-hidden="true"
        >
          {mood === 'snow' ? (
            <g stroke="#e0f2fe" strokeWidth="1.5" strokeLinecap="round" opacity="0.9">
              <path d="M12 18 V26 M8.5 20 L15.5 24 M15.5 20 L8.5 24" />
              <path d="M88 72 V80 M84.5 74 L91.5 78 M91.5 74 L84.5 78" />
            </g>
          ) : (
            <g fill={moodStyle.starFill}>
              <path
                d="M12 16 L13.8 20.2 L18 22 L13.8 23.8 L12 28 L10.2 23.8 L6 22 L10.2 20.2 Z"
                opacity={expression === 'excited' ? 0.98 : 0.8}
              />
              <path
                d="M89 72 L90.4 75 L93.5 76.4 L90.4 77.8 L89 80.8 L87.6 77.8 L84.5 76.4 L87.6 75 Z"
                opacity={expression === 'excited' ? 0.98 : 0.78}
              />
              {expression === 'excited' && (
                <circle cx="85" cy="18" r="2.2" fill="#fde047" opacity="0.95" />
              )}
            </g>
          )}

          {expression === 'sleepy' && (
            <g fill="#c4b5fd" fontFamily="Space Grotesk, sans-serif" fontWeight="700">
              <text x="78" y="20" fontSize="11">
                z
              </text>
              <text x="86" y="12" fontSize="13">
                Z
              </text>
            </g>
          )}
        </svg>
      )}

      {/* Corner Expression Badge */}
      {badgeText && (
        <span
          className={`absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full flex items-center justify-center text-[10px] font-bold shadow-md border ${
            expression === 'blush'
              ? 'bg-rose-500/90 text-white border-rose-200/70'
              : 'bg-slate-900/90 text-yellow-300 border-purple-400/50'
          }`}
        >
          {badgeText}
        </span>
      )}
    </motion.div>
  );
}
