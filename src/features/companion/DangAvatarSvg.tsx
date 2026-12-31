import { AnimatePresence, motion } from 'framer-motion';
import type { ResolvedCosmicMood } from '@/utils/cosmicMood';
import { COMPANION_SPRITES, type CompanionExpression } from './companionData';

interface DangAvatarSvgProps {
  expression: CompanionExpression;
  mood: ResolvedCosmicMood;
  patTrigger?: number;
  reducedMotion?: boolean;
  compact?: boolean;
  className?: string;
}

const MOOD_GLOW: Record<
  ResolvedCosmicMood,
  { auraClass: string; rimShadow: string; starFill: string }
> = {
  galaxy: {
    auraClass: 'from-purple-500/40 via-fuchsia-400/25 to-cyan-400/20',
    rimShadow: 'drop-shadow-[0_0_10px_rgba(196,181,253,0.52)] drop-shadow-[0_8px_16px_rgba(0,0,0,0.6)]',
    starFill: '#e9d5ff',
  },
  snow: {
    auraClass: 'from-sky-400/40 via-cyan-300/25 to-indigo-400/20',
    rimShadow: 'drop-shadow-[0_0_10px_rgba(125,211,252,0.55)] drop-shadow-[0_8px_16px_rgba(0,0,0,0.6)]',
    starFill: '#e0f2fe',
  },
  meteor: {
    auraClass: 'from-indigo-500/42 via-cyan-400/25 to-amber-300/20',
    rimShadow: 'drop-shadow-[0_0_10px_rgba(129,140,248,0.55)] drop-shadow-[0_8px_16px_rgba(0,0,0,0.6)]',
    starFill: '#fef08a',
  },
  dawn: {
    auraClass: 'from-amber-400/38 via-rose-400/28 to-purple-400/20',
    rimShadow: 'drop-shadow-[0_0_10px_rgba(251,191,36,0.48)] drop-shadow-[0_8px_16px_rgba(0,0,0,0.6)]',
    starFill: '#fde68a',
  },
  newyear: {
    auraClass: 'from-amber-400/45 via-rose-500/30 to-yellow-300/25',
    rimShadow: 'drop-shadow-[0_0_10px_rgba(251,191,36,0.55)] drop-shadow-[0_8px_16px_rgba(0,0,0,0.6)]',
    starFill: '#fde047',
  },
};

export function DangAvatarSvg({
  expression,
  mood,
  patTrigger = 0,
  reducedMotion = false,
  compact = false,
  className = 'w-20 h-20 sm:w-24 sm:h-24',
}: DangAvatarSvgProps) {
  const spriteSrc = COMPANION_SPRITES[expression];
  const moodStyle = MOOD_GLOW[mood];

  if (compact) {
    return (
      <div
        className={`relative inline-flex items-center justify-center rounded-full bg-gradient-to-tr ${moodStyle.auraClass} border border-purple-300/40 overflow-hidden select-none ${className}`}
      >
        <img
          src={spriteSrc}
          alt="Nhân vật đồng hành Đăng"
          className={`w-full h-full object-contain pointer-events-none ${
            expression === 'sleepy' ? 'opacity-75' : ''
          }`}
          draggable={false}
        />
      </div>
    );
  }

  return (
    <motion.div
      key={patTrigger}
      animate={
        reducedMotion || patTrigger === 0
          ? undefined
          : {
              scaleX: [1, 1.07, 0.96, 1],
              scaleY: [1, 0.9, 1.06, 1],
              rotate: [0, -5, 4, 0],
            }
      }
      transition={patTrigger > 0 ? { duration: 0.52, ease: 'easeOut' } : undefined}
      className={`relative inline-flex items-center justify-center select-none ${className}`}
    >
      {/* Soft luminous cosmic aura behind cutout chibi so dark hair/hoodie pops */}
      <div
        className={`absolute inset-1 rounded-full bg-gradient-to-tr ${moodStyle.auraClass} blur-md pointer-events-none`}
        aria-hidden="true"
      />

      {/* Cutout Chibi Sprite */}
      <AnimatePresence mode="wait">
        <motion.img
          key={spriteSrc}
          src={spriteSrc}
          alt="Nhân vật đồng hành Đăng"
          initial={reducedMotion ? undefined : { opacity: 0.7, scale: 0.94 }}
          animate={{ opacity: expression === 'sleepy' ? 0.85 : 1, scale: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0.7, scale: 0.96 }}
          transition={{ duration: 0.16, ease: 'easeOut' }}
          className={`relative w-full h-full object-contain pointer-events-none ${moodStyle.rimShadow}`}
          draggable={false}
        />
      </AnimatePresence>

      {/* 2D SVG Floating Sparkles / Snowflakes */}
      <svg
        viewBox="0 0 100 100"
        className="absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] pointer-events-none overflow-visible"
        aria-hidden="true"
      >
        {mood === 'snow' ? (
          <g stroke="#e0f2fe" strokeWidth="1.4" strokeLinecap="round" opacity="0.9">
            <path d="M10 18 V26 M6.5 20 L13.5 24 M13.5 20 L6.5 24" />
            <path d="M90 70 V78 M86.5 72 L93.5 76 M93.5 72 L86.5 76" />
          </g>
        ) : (
          <g fill={moodStyle.starFill}>
            <path
              d="M11 16 L12.8 20.2 L17 22 L12.8 23.8 L11 28 L9.2 23.8 L5 22 L9.2 20.2 Z"
              opacity={expression === 'excited' ? 0.98 : 0.82}
            />
            <path
              d="M90 68 L91.4 71 L94.5 72.4 L91.4 73.8 L90 76.8 L88.6 73.8 L85.5 72.4 L88.6 71 Z"
              opacity={expression === 'excited' ? 0.98 : 0.78}
            />
            {expression === 'excited' && (
              <circle cx="87" cy="18" r="2.2" fill="#fde047" opacity="0.95" />
            )}
          </g>
        )}

        {expression === 'sleepy' && (
          <g fill="#c4b5fd" fontFamily="Space Grotesk, sans-serif" fontWeight="700">
            <text x="79" y="20" fontSize="11">
              z
            </text>
            <text x="87" y="12" fontSize="13">
              Z
            </text>
          </g>
        )}
      </svg>
    </motion.div>
  );
}
