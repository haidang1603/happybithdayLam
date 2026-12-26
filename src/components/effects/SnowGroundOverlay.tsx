import { useEffect, useMemo, useRef } from 'react';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { resolveCosmicMood } from '@/utils/cosmicMood';
import { createSeededRandom } from '@/components3d/backgroundTextures';

interface ActiveFlake {
  x: number; // px
  y: number; // px
  r: number;
  vy: number;
  vxDrift: number;
  phase: number;
  alpha: number;
  far?: boolean;
}

const WHITE_SHADES = ['#FFFFFF', '#F8FAFC', '#F1F5F9', '#E2E8F0'];

/**
 * Shared granular snow-stacking simulation:
 * Each falling snowflake lands and freezes permanently onto an offscreen bitmap
 * with a subtle cool-slate base shadow beneath a matte white snow grain.
 * Zero waves, zero flexing curves, zero liquid motion.
 */
function mountGranularSnow(
  canvas: HTMLCanvasElement,
  options: {
    cell: number;
    maxRowsDesktop: number;
    maxRowsMobile: number;
    activeCount: number;
    farCount: number;
    initialRows: number;
    reducedMotion: boolean;
    isLowPerformance: boolean;
    seed: number;
    taperEdges?: boolean;
    getWidth: () => number;
    getHeight: () => number;
  }
): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const settledCanvas = document.createElement('canvas');
  const sctx = settledCanvas.getContext('2d');
  if (!sctx) return () => {};

  const rand = createSeededRandom(options.seed);
  const dpr = options.isLowPerformance ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  const cell = options.cell;

  let width = Math.max(40, options.getWidth());
  let height = Math.max(20, options.getHeight());
  let cols = Math.max(8, Math.ceil(width / cell));
  let colHeights = new Uint16Array(cols);
  let maxColRows = new Uint16Array(cols);

  const stampGrain = (col: number, row: number) => {
    const gx = col * cell + cell * 0.5 + (rand() - 0.5) * cell * 0.65;
    const gy = height - row * cell - cell * 0.35;
    const gr = cell * (0.9 + rand() * 0.42);

    // Subtle cool-slate underside shadow for matte 3D grain depth
    sctx.fillStyle = 'rgba(100, 116, 139, 0.28)';
    sctx.beginPath();
    sctx.arc(gx, Math.min(height, gy + 1.8), gr * 1.05, 0, Math.PI * 2);
    sctx.fill();

    // Matte powdery snow grain
    sctx.fillStyle = WHITE_SHADES[Math.floor(rand() * WHITE_SHADES.length)];
    sctx.beginPath();
    sctx.arc(gx, gy, gr, 0, Math.PI * 2);
    sctx.fill();
  };

  const buildEnvelopeAndSeed = () => {
    cols = Math.max(8, Math.ceil(width / cell));
    colHeights = new Uint16Array(cols);
    maxColRows = new Uint16Array(cols);

    const baseMax = width < 640 ? options.maxRowsMobile : options.maxRowsDesktop;
    for (let i = 0; i < cols; i++) {
      const t = cols > 1 ? i / (cols - 1) : 0.5;
      const organicWave =
        Math.sin(t * Math.PI * 2.1 + 0.4) * 2.2 + Math.cos(t * Math.PI * 4.3 + 1.2) * 1.1;
      let cap = Math.max(3, Math.round(baseMax + organicWave));

      // For pill-shaped bar caps, taper gently to 0 near left/right rounded corners
      if (options.taperEdges) {
        const edge = Math.min(t, 1 - t) * 7;
        const taper = Math.min(1, Math.max(0, edge));
        cap = Math.round(cap * Math.sqrt(taper));
      }
      maxColRows[i] = cap;
    }

    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sctx.clearRect(0, 0, width, height);

    const seedRows = options.reducedMotion
      ? Math.max(2, Math.round(baseMax * 0.55))
      : options.initialRows;

    for (let r = 0; r < seedRows; r++) {
      for (let i = 0; i < cols; i++) {
        if (r < maxColRows[i]) {
          // Slight natural unevenness on top seeded row
          if (r === seedRows - 1 && rand() > 0.58) continue;
          colHeights[i] = r + 1;
          stampGrain(i, r);
        }
      }
    }
  };

  const resize = () => {
    width = Math.max(40, options.getWidth());
    height = Math.max(20, options.getHeight());
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    settledCanvas.width = canvas.width;
    settledCanvas.height = canvas.height;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildEnvelopeAndSeed();
  };

  resize();

  const spawnFlake = (far = false, initial = false): ActiveFlake => ({
    x: rand() * width,
    y: initial ? rand() * height * 0.88 : -4 - rand() * 34,
    r: far ? 0.9 + rand() * 0.55 : Math.max(1.25, cell * (0.48 + rand() * 0.34)),
    vy: far ? 15 + rand() * 11 : 26 + rand() * 24,
    vxDrift: far ? 5 + rand() * 4 : 8 + rand() * 7,
    phase: rand() * Math.PI * 2,
    alpha: far ? 0.35 + rand() * 0.25 : 0.72 + rand() * 0.26,
    far,
  });

  const flakes: ActiveFlake[] = [
    ...Array.from({ length: options.farCount }, () => spawnFlake(true, true)),
    ...Array.from({ length: options.activeCount }, () => spawnFlake(false, true)),
  ];

  const depositAtColumn = (rawCol: number) => {
    let target = Math.max(0, Math.min(cols - 1, rawCol));
    // Dry-snow local repose: only tumble 1 cell sideways if neighbor is >= 2 grains lower
    const hCur = colHeights[target];
    const leftIdx = target > 0 ? target - 1 : -1;
    const rightIdx = target < cols - 1 ? target + 1 : -1;
    const canLeft = leftIdx >= 0 && hCur - colHeights[leftIdx] >= 2 && colHeights[leftIdx] < maxColRows[leftIdx];
    const canRight = rightIdx >= 0 && hCur - colHeights[rightIdx] >= 2 && colHeights[rightIdx] < maxColRows[rightIdx];

    if (canLeft && canRight) {
      target = rand() < 0.5 ? leftIdx : rightIdx;
    } else if (canLeft) {
      target = leftIdx;
    } else if (canRight) {
      target = rightIdx;
    }

    if (colHeights[target] < maxColRows[target]) {
      stampGrain(target, colHeights[target]);
      colHeights[target] += 1;
    }
  };

  const renderFrame = (elapsed: number) => {
    ctx.clearRect(0, 0, width, height);

    // Draw far background flakes behind settled snow
    if (!options.reducedMotion) {
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (!f.far) continue;
        const px = f.x + Math.sin(elapsed * 0.9 + f.phase) * f.vxDrift;
        ctx.fillStyle = `rgba(226, 232, 240, ${f.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Blit permanently stamped granular snow pile in 1 GPU call
    ctx.drawImage(settledCanvas, 0, 0, width, height);

    // Draw active foreground flakes
    if (!options.reducedMotion) {
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (f.far) continue;
        const px = f.x + Math.sin(elapsed * 1.15 + f.phase) * f.vxDrift;
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  if (options.reducedMotion) {
    renderFrame(0);
    const onResize = () => {
      resize();
      renderFrame(0);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }

  let rafId = 0;
  const start = performance.now();
  let prev = start;

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    const elapsed = (now - start) / 1000;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      f.y += f.vy * dt;

      if (f.far) {
        if (f.y > height + 6) {
          flakes[i] = spawnFlake(true, false);
        }
        continue;
      }

      const drawX = f.x + Math.sin(elapsed * 1.15 + f.phase) * f.vxDrift;
      const col = Math.max(0, Math.min(cols - 1, Math.floor(drawX / cell)));
      const groundY = height - colHeights[col] * cell;

      if (f.y >= groundY) {
        depositAtColumn(col);
        flakes[i] = spawnFlake(false, false);
      }
    }

    renderFrame(elapsed);
    rafId = requestAnimationFrame(tick);
  };

  window.addEventListener('resize', resize);
  rafId = requestAnimationFrame(tick);

  return () => {
    window.removeEventListener('resize', resize);
    cancelAnimationFrame(rafId);
  };
}

/** Background full-width granular snow accumulation band sitting behind page UI (z-[1]). */
export function SnowGroundOverlay() {
  const cosmicMood = useExperienceStore((state) => state.cosmicMood);
  const isLowPerformance = useExperienceStore((state) => state.isLowPerformance);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);
  const activeMemoryId = useExperienceStore((state) => state.activeMemoryId);

  const resolvedMood = useMemo(() => resolveCosmicMood(cosmicMood), [cosmicMood]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (resolvedMood !== 'snow' || !canvasRef.current) return;
    const el = canvasRef.current;
    return mountGranularSnow(el, {
      cell: 3,
      maxRowsDesktop: 18,
      maxRowsMobile: 11,
      activeCount: isLowPerformance ? 24 : 52,
      farCount: isLowPerformance ? 12 : 26,
      initialRows: 2,
      reducedMotion,
      isLowPerformance,
      seed: 20261226,
      getWidth: () => window.innerWidth,
      getHeight: () => el.clientHeight || (window.innerWidth < 640 ? 115 : 155),
    });
  }, [resolvedMood, isLowPerformance, reducedMotion]);

  if (resolvedMood !== 'snow') return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-x-0 bottom-0 w-full h-[115px] sm:h-[155px] pointer-events-none z-[1] transition-opacity duration-500 ${
        activeMemoryId !== null ? 'opacity-0' : 'opacity-100'
      }`}
    />
  );
}

/**
 * Compact granular snow cap perched along the top rim of the bottom FloatingNav bar,
 * inspired by the holiday snow piling onto Antigravity's chat bar.
 */
export function SnowBarCap() {
  const cosmicMood = useExperienceStore((state) => state.cosmicMood);
  const isLowPerformance = useExperienceStore((state) => state.isLowPerformance);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);

  const resolvedMood = useMemo(() => resolveCosmicMood(cosmicMood), [cosmicMood]);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (resolvedMood !== 'snow' || !canvasRef.current) return;
    const el = canvasRef.current;
    return mountGranularSnow(el, {
      cell: 2,
      maxRowsDesktop: 6,
      maxRowsMobile: 5,
      activeCount: isLowPerformance ? 7 : 16,
      farCount: 0,
      initialRows: 1,
      reducedMotion,
      isLowPerformance,
      seed: 901225,
      taperEdges: true,
      getWidth: () => el.parentElement?.clientWidth ? Math.max(80, el.parentElement.clientWidth - 28) : 260,
      getHeight: () => 20,
    });
  }, [resolvedMood, isLowPerformance, reducedMotion]);

  if (resolvedMood !== 'snow') return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute -top-[18px] left-3.5 right-3.5 h-[20px] pointer-events-none z-10"
    />
  );
}
