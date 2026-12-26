import { motion } from 'framer-motion';
import { createSeededRandom } from '@/components3d/backgroundTextures';

interface FallbackStar {
  id: number;
  top: number;
  left: number;
  size: number;
  opacity: number;
  duration: number;
  delay: number;
  isFlare: boolean;
}

const FALLBACK_STARS: FallbackStar[] = (() => {
  const rand = createSeededRandom(20261202);
  return Array.from({ length: 84 }, (_, i) => ({
    id: i,
    top: rand() * 100,
    left: rand() * 100,
    size: i < 12 ? 4 + rand() * 3 : 1 + rand() * 2.5,
    opacity: 0.3 + rand() * 0.65,
    duration: 2.2 + rand() * 3.2,
    delay: rand() * 2.5,
    isFlare: i < 12,
  }));
})();

export function WebGLFallback() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#060714]">
      {/* Deep Cosmic Atmospheric Gradients */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950/65 via-[#070817] to-[#04050e]" />
      {/* Tilted Milky Way Luminous Band */}
      <div
        className="absolute -left-1/4 top-1/4 w-[150%] h-72 -rotate-[18deg] opacity-35 blur-3xl"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(124,92,255,0.35) 28%, rgba(244,114,182,0.32) 52%, rgba(56,189,248,0.28) 76%, transparent 100%)',
        }}
      />
      {/* Nebula Depth Glows */}
      <div className="absolute -top-28 -left-28 sm:-top-36 sm:-left-36 w-64 h-64 sm:w-[30rem] sm:h-[30rem] rounded-full bg-purple-600/20 blur-3xl" />
      <div className="absolute top-1/2 -right-24 sm:-right-36 w-60 h-60 sm:w-[28rem] sm:h-[28rem] rounded-full bg-sky-500/18 blur-3xl" />
      <div className="absolute -bottom-24 left-1/4 sm:-bottom-36 sm:left-1/3 w-56 h-56 sm:w-[26rem] sm:h-[26rem] rounded-full bg-fuchsia-500/16 blur-3xl" />

      {/* Deterministic Twinkling Stars & Diamond Flares */}
      <div className="absolute inset-0">
        {FALLBACK_STARS.map((star) => (
          <motion.div
            key={star.id}
            className="absolute"
            style={{
              top: `${star.top}%`,
              left: `${star.left}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              opacity: star.opacity,
            }}
            animate={{
              opacity: [star.opacity * 0.3, Math.min(1, star.opacity + 0.2), star.opacity * 0.3],
              scale: [0.9, 1.25, 0.9],
            }}
            transition={{
              duration: star.duration,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: star.delay,
            }}
          >
            {star.isFlare ? (
              <svg viewBox="0 0 24 24" className="w-full h-full fill-white drop-shadow-[0_0_6px_rgba(255,255,255,0.8)]">
                <path d="M12 0 L13.8 10.2 L24 12 L13.8 13.8 L12 24 L10.2 13.8 L0 12 L10.2 10.2 Z" />
              </svg>
            ) : (
              <span className="block w-full h-full rounded-full bg-white" />
            )}
          </motion.div>
        ))}
      </div>
    </div>
  );
}

