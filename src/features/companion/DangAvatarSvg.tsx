import { motion } from 'framer-motion';
import type { ResolvedCosmicMood } from '@/utils/cosmicMood';
import type { CompanionExpression } from './companionData';

interface DangAvatarSvgProps {
  expression: CompanionExpression;
  mood: ResolvedCosmicMood;
  isBlinking?: boolean;
  patTrigger?: number;
  reducedMotion?: boolean;
  className?: string;
}

const MOOD_GLOW: Record<ResolvedCosmicMood, { primary: string; ring: string; star: string }> = {
  galaxy: {
    primary: 'rgba(167, 139, 250, 0.36)',
    ring: 'rgba(232, 121, 249, 0.35)',
    star: '#e9d5ff',
  },
  snow: {
    primary: 'rgba(125, 211, 252, 0.38)',
    ring: 'rgba(186, 230, 253, 0.4)',
    star: '#e0f2fe',
  },
  meteor: {
    primary: 'rgba(99, 102, 241, 0.42)',
    ring: 'rgba(56, 189, 248, 0.4)',
    star: '#fef08a',
  },
  dawn: {
    primary: 'rgba(251, 146, 60, 0.34)',
    ring: 'rgba(244, 114, 182, 0.36)',
    star: '#fde68a',
  },
};

export function DangAvatarSvg({
  expression,
  mood,
  isBlinking = false,
  patTrigger = 0,
  reducedMotion = false,
  className = 'w-20 h-22 sm:w-24 sm:h-26',
}: DangAvatarSvgProps) {
  const glow = MOOD_GLOW[mood];
  const eyesClosed =
    isBlinking || expression === 'happy' || expression === 'quiet' || expression === 'sleepy';
  const showBlush = expression === 'blush' || expression === 'happy' || expression === 'excited';

  return (
    <svg
      viewBox="0 0 120 132"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Nhân vật đồng hành Đăng (Miyamura chibi)"
      role="img"
    >
      <defs>
        <radialGradient id="dang-aura-grad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={glow.primary} />
          <stop offset="70%" stopColor={glow.ring} stopOpacity="0.18" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>

        <linearGradient id="dang-hair-grad" x1="20" y1="15" x2="100" y2="95" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#353a46" />
          <stop offset="55%" stopColor="#262a34" />
          <stop offset="100%" stopColor="#1b1e27" />
        </linearGradient>

        <linearGradient id="dang-eye-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1f2430" />
          <stop offset="58%" stopColor="#3b4354" />
          <stop offset="100%" stopColor="#b6c4d4" />
        </linearGradient>

        <linearGradient id="dang-tie-grad" x1="60" y1="96" x2="60" y2="124" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#b92b40" />
          <stop offset="100%" stopColor="#7f1d2c" />
        </linearGradient>
      </defs>

      {/* Cosmic Halo & Subtle Sparkles */}
      <circle cx="60" cy="68" r="52" fill="url(#dang-aura-grad)" />
      <path
        d="M18 35 L20 40 L25 42 L20 44 L18 49 L16 44 L11 42 L16 40 Z"
        fill={glow.star}
        opacity={mood === 'meteor' ? 0.95 : 0.72}
      />
      <path
        d="M103 28 L104.6 31.5 L108 33 L104.6 34.5 L103 38 L101.4 34.5 L98 33 L101.4 31.5 Z"
        fill={glow.star}
        opacity={mood === 'meteor' ? 0.95 : 0.75}
      />
      <circle cx="105" cy="92" r="2" fill={glow.star} opacity="0.65" />
      <circle cx="15" cy="88" r="1.6" fill={glow.star} opacity="0.55" />

      {/* Snowflakes accent for Winter Snow Mood */}
      {mood === 'snow' && (
        <g stroke="#e0f2fe" strokeWidth="1.2" strokeLinecap="round" opacity="0.85">
          <path d="M22 65 V71 M19.4 66.5 L24.6 69.5 M24.6 66.5 L19.4 69.5" />
          <path d="M99 61 V67 M96.4 62.5 L101.6 65.5 M101.6 62.5 L96.4 65.5" />
        </g>
      )}

      {/* Back Hair Silhouette (messy wispy locks around neck & ears) */}
      <path
        d="M27 56 C22 68, 22 83, 28 94 L35 87 C36 93, 39 97, 43 99 L46 89 L74 89 L77 99 C81 97, 84 93, 85 87 L92 94 C98 83, 98 68, 93 56 C90 36, 77 25, 60 25 C43 25, 30 36, 27 56 Z"
        fill="url(#dang-hair-grad)"
        stroke="#161820"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Chibi Blazer Torso & School Uniform (from reference) */}
      <g>
        {/* Main Charcoal Blazer */}
        <path
          d="M34 103 C34 95, 43 92, 60 92 C77 92, 86 95, 86 103 L89 124 C89 126.5, 87 128, 84 128 L36 128 C33 128, 31 126.5, 31 124 Z"
          fill="#343844"
          stroke="#1c1f29"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {/* Beige V-neck Vest */}
        <path d="M47 94 L60 116 L73 94 Z" fill="#c7b2a1" stroke="#8f7c6e" strokeWidth="0.9" />

        {/* White Shirt Collar & Front */}
        <path d="M51 92 L60 108 L69 92 Z" fill="#f8fafc" />
        <path d="M50 92 L57 100 L60 95 L63 100 L70 92 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="0.8" />

        {/* Crimson Tie */}
        <path d="M57.6 95.5 L62.4 95.5 L61.5 100.5 L58.5 100.5 Z" fill="#9f2235" />
        <path d="M58.5 100.5 L61.5 100.5 L63 113 L60 117.5 L57 113 Z" fill="url(#dang-tie-grad)" />

        {/* Blazer Lapels */}
        <path d="M44 94 L53 114 L46 112 L40 99 Z" fill="#2b2f3a" stroke="#1c1f29" strokeWidth="0.9" />
        <path d="M76 94 L67 114 L74 112 L80 99 Z" fill="#2b2f3a" stroke="#1c1f29" strokeWidth="0.9" />

        {/* Subtle Arms */}
        <path d="M33 105 C29 112, 30 120, 35 123" stroke="#1c1f29" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M87 105 C91 112, 90 120, 85 123" stroke="#1c1f29" strokeWidth="1.3" strokeLinecap="round" />

        {/* Cozy Scarf when Cosmic Mood is Snow */}
        {mood === 'snow' && (
          <g>
            <path
              d="M42 93 C49 99, 71 99, 78 93 C80 96, 78 102, 73 103 C64 106, 56 106, 47 103 C42 102, 40 96, 42 93 Z"
              fill="#6366f1"
              stroke="#312e81"
              strokeWidth="1.1"
            />
            <path
              d="M65 99 L72 99 L74 114 C74 115.5, 72.5 116.5, 71 116.5 L66 116.5 Z"
              fill="#818cf8"
              stroke="#312e81"
              strokeWidth="1"
            />
          </g>
        )}
      </g>

      {/* Neck */}
      <rect x="54.5" y="83" width="11" height="12" rx="4.5" fill="#fbd8c5" />
      <path d="M54.5 85 C57 88, 63 88, 65.5 85 L65.5 89 C63 91, 57 91, 54.5 89 Z" fill="#eeb9a0" opacity="0.7" />

      {/* Ears + Signature Subtle Silver Piercing */}
      <g>
        <ellipse cx="32.5" cy="67" rx="4.2" ry="6.2" fill="#fbd8c5" stroke="#dca389" strokeWidth="1" />
        <circle cx="32" cy="70.5" r="1.1" fill="#e2e8f0" stroke="#64748b" strokeWidth="0.5" />
        <ellipse cx="87.5" cy="67" rx="4.2" ry="6.2" fill="#fbd8c5" stroke="#dca389" strokeWidth="1" />
        <circle cx="88" cy="70.5" r="1.1" fill="#e2e8f0" stroke="#64748b" strokeWidth="0.5" />
      </g>

      {/* Head / Face Base */}
      <path
        d="M34 55 C34 38, 45 31, 60 31 C75 31, 86 38, 86 55 C86 73, 76 87, 60 88 C44 87, 34 73, 34 55 Z"
        fill="#fde4d6"
        stroke="#dfb099"
        strokeWidth="1.1"
      />

      {/* Blush Cheeks */}
      {showBlush && (
        <g>
          <ellipse
            cx="43"
            cy="70.5"
            rx="5.5"
            ry="2.8"
            fill="#fb7185"
            opacity={expression === 'blush' ? 0.55 : 0.32}
          />
          <ellipse
            cx="77"
            cy="70.5"
            rx="5.5"
            ry="2.8"
            fill="#fb7185"
            opacity={expression === 'blush' ? 0.55 : 0.32}
          />
          {expression === 'blush' && (
            <g stroke="#f43f5e" strokeWidth="1" strokeLinecap="round" opacity="0.75">
              <path d="M39.5 72 L41.5 69 M42.5 72 L44.5 69 M45.5 72 L47.5 69" />
              <path d="M73.5 72 L75.5 69 M76.5 72 L78.5 69 M79.5 72 L81.5 69" />
            </g>
          )}
        </g>
      )}

      {/* Eyebrows */}
      <g stroke="#222631" strokeWidth="1.4" strokeLinecap="round">
        {expression === 'blush' ? (
          <>
            <path d="M40 53.5 Q45 50.8 50.5 53" />
            <path d="M69.5 53 Q75 50.8 80 53.5" />
          </>
        ) : expression === 'excited' ? (
          <>
            <path d="M40 52 Q45 49.5 50.5 51.5" />
            <path d="M69.5 51.5 Q75 49.5 80 52" />
          </>
        ) : (
          <>
            <path d="M40 53.5 Q45.5 52 50.5 53.5" />
            <path d="M69.5 53.5 Q74.5 52 80 53.5" />
          </>
        )}
      </g>

      {/* Eyes */}
      {eyesClosed ? (
        <g stroke="#222631" strokeWidth="2" strokeLinecap="round" fill="none">
          {expression === 'happy' ? (
            <>
              <path d="M39.5 64 Q45.5 58 51.5 64" />
              <path d="M68.5 64 Q74.5 58 80.5 64" />
            </>
          ) : (
            <>
              <path d="M39.5 63.5 Q45.5 66.5 51.5 63.5" />
              <path d="M68.5 63.5 Q74.5 66.5 80.5 63.5" />
            </>
          )}
        </g>
      ) : (
        <g>
          {/* Left Eye */}
          <ellipse cx="45.5" cy="63" rx="6.2" ry="6.8" fill="#ffffff" />
          <ellipse
            cx={expression === 'blush' ? 46.5 : 45.5}
            cy="63.5"
            rx="4.8"
            ry="5.6"
            fill="url(#dang-eye-grad)"
          />
          <circle
            cx={expression === 'blush' ? 46.5 : 45.5}
            cy="62.8"
            r="2.1"
            fill="#181c26"
          />
          <path d="M38.8 59.8 Q45.5 55.2 52.2 59.5" stroke="#181c26" strokeWidth="2.3" strokeLinecap="round" />
          {/* Catchlights / Stars */}
          <circle cx="43.5" cy="60.4" r="1.4" fill="#ffffff" />
          {expression === 'excited' ? (
            <path
              d="M47.8 64 L48.5 65.5 L50 66.2 L48.5 66.9 L47.8 68.4 L47.1 66.9 L45.6 66.2 L47.1 65.5 Z"
              fill="#fef08a"
            />
          ) : (
            <circle cx="47.4" cy="66.2" r="0.8" fill="#e2e8f0" />
          )}

          {/* Right Eye */}
          <ellipse cx="74.5" cy="63" rx="6.2" ry="6.8" fill="#ffffff" />
          <ellipse
            cx={expression === 'blush' ? 75.5 : 74.5}
            cy="63.5"
            rx="4.8"
            ry="5.6"
            fill="url(#dang-eye-grad)"
          />
          <circle
            cx={expression === 'blush' ? 75.5 : 74.5}
            cy="62.8"
            r="2.1"
            fill="#181c26"
          />
          <path d="M67.8 59.5 Q74.5 55.2 81.2 59.8" stroke="#181c26" strokeWidth="2.3" strokeLinecap="round" />
          <circle cx="72.5" cy="60.4" r="1.4" fill="#ffffff" />
          {expression === 'excited' ? (
            <path
              d="M76.8 64 L77.5 65.5 L79 66.2 L77.5 66.9 L76.8 68.4 L76.1 66.9 L74.6 66.2 L76.1 65.5 Z"
              fill="#fef08a"
            />
          ) : (
            <circle cx="76.4" cy="66.2" r="0.8" fill="#e2e8f0" />
          )}
        </g>
      )}

      {/* Subtle Anime Nose */}
      <path d="M59.5 68.5 L58.8 70.8 L60.3 71.2" stroke="#d59d84" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />

      {/* Mouth by Expression */}
      {expression === 'excited' ? (
        <path d="M55.5 76 Q60 82 64.5 76 Z" fill="#e06d7a" stroke="#9e4754" strokeWidth="1" strokeLinejoin="round" />
      ) : expression === 'happy' ? (
        <path d="M55.5 76.2 Q60 79.8 64.5 76.2" stroke="#9e594d" strokeWidth="1.5" strokeLinecap="round" />
      ) : expression === 'blush' ? (
        <path d="M57 77 Q60 75.5 63 77" stroke="#b0655a" strokeWidth="1.4" strokeLinecap="round" />
      ) : expression === 'sleepy' ? (
        <ellipse cx="60" cy="77.2" rx="2.1" ry="2.5" fill="#d97b84" opacity="0.85" />
      ) : (
        <path d="M56.8 76.8 Q60 78.6 63.2 76.8" stroke="#a66458" strokeWidth="1.4" strokeLinecap="round" />
      )}

      {/* Quiet "Shh" Hand Gesture for Letter Scene */}
      {expression === 'quiet' && (
        <g>
          <path
            d="M57.5 79.5 C57.5 76.5, 62.5 76.5, 62.5 79.5 L62.8 89 C62.8 91, 57.2 91, 57.2 89 Z"
            fill="#fde4d6"
            stroke="#dca389"
            strokeWidth="1"
          />
          <path d="M58.5 74.5 L58.5 79" stroke="#fde4d6" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M58.5 74.5 L58.5 79" stroke="#dca389" strokeWidth="0.9" strokeLinecap="round" />
        </g>
      )}

      {/* Front Hair (Miyamura's messy parted bangs + slender center strands) */}
      <g>
        <path
          d="M28 57 C25 41, 35 23, 60 23 C85 23, 95 41, 92 57 L88 53 C89 60, 88 67, 85 72 L83 60 C82 50, 76 42, 69 40 C72 47, 73 55, 70 62 C68 54, 65 45, 62 41 C62 51, 61 60, 58 67 C57 58, 56 49, 55 41 C51 47, 49 55, 48 63 C46 54, 46 47, 48 41 C41 44, 37 51, 36 61 L34 72 C31 67, 30 60, 31 53 Z"
          fill="url(#dang-hair-grad)"
          stroke="#161820"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />

        {/* Soft Side Wispy Hair Locks */}
        <path
          d="M27 52 C21 56, 18 62, 16 66 C21 65, 25 63, 28 60 Z"
          fill="#262a34"
          stroke="#161820"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M93 51 C99 54, 103 60, 104 64 C99 63, 95 61, 92 58 Z"
          fill="#262a34"
          stroke="#161820"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Subtle Hair Highlight */}
        <path
          d="M41 37 Q51 32 59 35 M65 34 Q74 33 80 39"
          stroke="#596275"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.55"
        />

        {/* Iconic Top Ahoge Strand (springs/wiggles when patted) */}
        <motion.g
          key={patTrigger}
          style={{ transformOrigin: '60px 24px' }}
          animate={
            reducedMotion
              ? undefined
              : patTrigger > 0
                ? { rotate: [0, -18, 15, -8, 4, 0] }
                : expression === 'blush'
                  ? { rotate: [0, -6, 6, 0] }
                  : { rotate: [0, -3, 2, 0] }
          }
          transition={
            patTrigger > 0
              ? { duration: 0.65, ease: 'easeOut' }
              : { duration: 4.2, repeat: Infinity, ease: 'easeInOut' }
          }
        >
          <path
            d="M60 24 C57 17, 55 10, 58 4 C60 9, 61.5 16, 63 23.5"
            fill="#2b303c"
            stroke="#161820"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </motion.g>
      </g>

      {/* Sleepy zZ indicator */}
      {expression === 'sleepy' && (
        <g fill="#c4b5fd" fontFamily="Space Grotesk, sans-serif" fontWeight="700">
          <text x="88" y="34" fontSize="11" opacity="0.95">
            z
          </text>
          <text x="96" y="25" fontSize="13" opacity="0.85">
            Z
          </text>
        </g>
      )}
    </svg>
  );
}
