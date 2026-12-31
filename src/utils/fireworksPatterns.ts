export type BurstPattern =
  | 'chrysanthemum'
  | 'brocadeWillow'
  | 'doubleRing'
  | 'palm'
  | 'crossette'
  | 'strobePeony'
  | 'textLam';

export type ColorRole = 'primary' | 'secondary' | 'gold' | 'core';

export interface VelocitySample {
  vx: number;
  vy: number;
  vz: number;
  size: number;
  drag: number;
  gravity: number;
  maxLife: number;
  colorRole: ColorRole;
  trailScale: number;
  strobe?: boolean;
  splitAfter?: number;
}

export interface ColorPair {
  primary: string;
  secondary: string;
  flash: string;
}

// 6 repeatable shell patterns (textLam is reserved strictly for the 1-time grand finale)
export const FIREWORK_PATTERNS: BurstPattern[] = [
  'chrysanthemum',
  'brocadeWillow',
  'doubleRing',
  'palm',
  'crossette',
  'strobePeony',
];

export const FIREWORK_COLOR_PAIRS: ColorPair[] = [
  { primary: '#FDE047', secondary: '#F472B6', flash: '#FEF08A' }, // Champagne Gold + Rose
  { primary: '#FB7185', secondary: '#FBBF24', flash: '#FDE68A' }, // Imperial Red + Warm Gold
  { primary: '#38BDF8', secondary: '#A78BFA', flash: '#BAE6FD' }, // Electric Cyan + Royal Violet
  { primary: '#F9A8D4', secondary: '#FFFFFF', flash: '#FCE7F3' }, // Sakura Pink + Starlight White
  { primary: '#34D399', secondary: '#FDE047', flash: '#A7F3D0' }, // Emerald Mint + Gold
  { primary: '#FB923C', secondary: '#FDE68A', flash: '#FED7AA' }, // Sunset Coral + Amber
  { primary: '#C4B5FD', secondary: '#7DD3FC', flash: '#E0E7FF' }, // Lavender + Ice Blue
  { primary: '#FACC15', secondary: '#F43F5E', flash: '#FEF3C7' }, // Gold + Crimson
];

type StrokeSeg = [[number, number], [number, number]];

// Crisp uppercase vector stroke glyphs in normalized [0, 1] x [0, 1] coordinates
const STROKE_FONT: Record<string, StrokeSeg[]> = {
  H: [
    [[0, 0], [0, 1]],
    [[1, 0], [1, 1]],
    [[0, 0.5], [1, 0.5]],
  ],
  A: [
    [[0, 0], [0.5, 1]],
    [[0.5, 1], [1, 0]],
    [[0.22, 0.42], [0.78, 0.42]],
  ],
  P: [
    [[0, 0], [0, 1]],
    [[0, 1], [0.85, 1]],
    [[0.85, 1], [1, 0.85]],
    [[1, 0.85], [1, 0.65]],
    [[1, 0.65], [0.85, 0.52]],
    [[0.85, 0.52], [0, 0.52]],
  ],
  Y: [
    [[0, 1], [0.5, 0.52]],
    [[1, 1], [0.5, 0.52]],
    [[0.5, 0.52], [0.5, 0]],
  ],
  N: [
    [[0, 0], [0, 1]],
    [[0, 1], [1, 0]],
    [[1, 0], [1, 1]],
  ],
  E: [
    [[0, 0], [0, 1]],
    [[0, 1], [1, 1]],
    [[0, 0.52], [0.82, 0.52]],
    [[0, 0], [1, 0]],
  ],
  W: [
    [[0, 1], [0.22, 0]],
    [[0.22, 0], [0.5, 0.55]],
    [[0.5, 0.55], [0.78, 0]],
    [[0.78, 0], [1, 1]],
  ],
  R: [
    [[0, 0], [0, 1]],
    [[0, 1], [0.82, 1]],
    [[0.82, 1], [1, 0.85]],
    [[1, 0.85], [1, 0.65]],
    [[1, 0.65], [0.82, 0.52]],
    [[0.82, 0.52], [0, 0.52]],
    [[0.45, 0.52], [1, 0]],
  ],
  L: [
    [[0, 1], [0, 0]],
    [[0, 0], [1, 0]],
  ],
  M: [
    [[0, 0], [0, 1]],
    [[0, 1], [0.5, 0.42]],
    [[0.5, 0.42], [1, 1]],
    [[1, 1], [1, 0]],
  ],
};

function buildTextLineSegments(
  text: string,
  opts: { charW: number; charH: number; gap: number; spaceW: number; yBottom: number }
): { segments: Array<{ seg: StrokeSeg; isAccent: boolean }>; halfWidth: number } {
  const { charW, charH, gap, spaceW, yBottom } = opts;
  const chars = [...text];
  let totalWidth = 0;

  chars.forEach((ch, idx) => {
    totalWidth += ch === ' ' ? spaceW : charW;
    if (idx < chars.length - 1) totalWidth += gap;
  });

  const accentStartIdx = text.lastIndexOf('LAM');
  const segments: Array<{ seg: StrokeSeg; isAccent: boolean }> = [];
  let cursorX = -totalWidth / 2;

  chars.forEach((ch, idx) => {
    if (ch === ' ') {
      cursorX += spaceW;
    } else {
      const glyph = STROKE_FONT[ch];
      const isAccent = accentStartIdx >= 0 && idx >= accentStartIdx;
      if (glyph) {
        for (const [[x1, y1], [x2, y2]] of glyph) {
          segments.push({
            seg: [
              [cursorX + x1 * charW, yBottom + y1 * charH],
              [cursorX + x2 * charW, yBottom + y2 * charH],
            ],
            isAccent,
          });
        }
      }
      cursorX += charW;
    }
    if (idx < chars.length - 1) cursorX += gap;
  });

  return { segments, halfWidth: totalWidth / 2 };
}

const LINE_GREETING = buildTextLineSegments('HAPPY NEW YEAR LAM', {
  charW: 0.6,
  charH: 1.05,
  gap: 0.2,
  spaceW: 0.65,
  yBottom: -0.525,
});

export const GREETING_HALF_W = LINE_GREETING.halfWidth;
export const GREETING_HALF_H = 0.525;

/**
 * Computes uniform velocity multipliers so the drag-decelerated single-line
 * "HAPPY NEW YEAR LAM" greeting stays crisp and undistorted on all screens.
 */
export function computeLamVelocityScale(
  visWidth: number,
  visHeight: number,
  drag = 0.935
): { scaleX: number; scaleY: number } {
  const widthFraction = visWidth < visHeight ? 0.45 : 0.4;
  const targetHalfW = visWidth * widthFraction;
  const targetHalfH = visHeight * 0.24;
  const dragFactor = 60 * (1 - drag);
  const uniformScale = Math.min(
    (targetHalfW * dragFactor) / GREETING_HALF_W,
    (targetHalfH * dragFactor) / GREETING_HALF_H
  );
  return { scaleX: uniformScale, scaleY: uniformScale };
}

function pushSphereSample(
  out: VelocitySample[],
  rand: () => number,
  speed: number,
  opts: Omit<VelocitySample, 'vx' | 'vy' | 'vz'>
) {
  const u = rand();
  const v = rand();
  const theta = u * Math.PI * 2;
  const phi = Math.acos(2 * v - 1);
  out.push({
    vx: speed * Math.sin(phi) * Math.cos(theta),
    vy: speed * Math.sin(phi) * Math.sin(theta),
    vz: speed * Math.cos(phi) * 0.42,
    ...opts,
  });
}

export function generateBurstSamples(
  pattern: BurstPattern,
  scale: number,
  rand: () => number
): VelocitySample[] {
  const safeScale = Math.max(0.25, scale);
  const samples: VelocitySample[] = [];

  // Shared hot incandescent core flash sparks for every shell
  const coreCount = Math.max(4, Math.round(10 * safeScale));
  for (let i = 0; i < coreCount; i++) {
    pushSphereSample(samples, rand, 0.7 + rand() * 1.1, {
      size: 1.7 + rand() * 0.55,
      drag: 0.87,
      gravity: 0.25,
      maxLife: 0.48 + rand() * 0.24,
      colorRole: 'core',
      trailScale: 0.35,
    });
  }

  switch (pattern) {
    case 'chrysanthemum': {
      const outer = Math.round(95 * safeScale);
      for (let i = 0; i < outer; i++) {
        pushSphereSample(samples, rand, 5.0 + rand() * 1.9, {
          size: 1.0 + rand() * 0.4,
          drag: 0.968,
          gravity: 1.15,
          maxLife: 2.8 + rand() * 1.1,
          colorRole: 'primary',
          trailScale: 2.0,
        });
      }
      const pistil = Math.round(34 * safeScale);
      for (let i = 0; i < pistil; i++) {
        const a = (i / pistil) * Math.PI * 2 + (rand() - 0.5) * 0.08;
        const speed = 2.7 + rand() * 0.6;
        samples.push({
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          vz: (rand() - 0.5) * 0.45,
          size: 0.92 + rand() * 0.28,
          drag: 0.958,
          gravity: 0.9,
          maxLife: 2.2 + rand() * 0.7,
          colorRole: 'secondary',
          trailScale: 1.4,
        });
      }
      break;
    }

    case 'brocadeWillow': {
      const count = Math.round(90 * safeScale);
      for (let i = 0; i < count; i++) {
        pushSphereSample(samples, rand, 3.6 + rand() * 2.6, {
          size: 1.05 + rand() * 0.4,
          drag: 0.954,
          gravity: 1.85,
          maxLife: 4.0 + rand() * 1.4,
          colorRole: 'gold',
          trailScale: 2.4,
          strobe: true,
        });
      }
      break;
    }

    case 'doubleRing': {
      const ringA = Math.round(48 * safeScale);
      const ringB = Math.round(48 * safeScale);
      const tiltX1 = 0.55 + (rand() - 0.5) * 0.4;
      const tiltZ1 = (rand() - 0.5) * 0.7;
      const tiltX2 = -0.65 + (rand() - 0.5) * 0.4;
      const tiltZ2 = -tiltZ1 + 0.65;

      const emitRing = (
        count: number,
        tiltX: number,
        tiltZ: number,
        speedBase: number,
        role: ColorRole
      ) => {
        const cosX = Math.cos(tiltX);
        const sinX = Math.sin(tiltX);
        const cosZ = Math.cos(tiltZ);
        const sinZ = Math.sin(tiltZ);
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          const speed = speedBase + rand() * 0.35;
          const lx = Math.cos(a) * speed;
          const ly = Math.sin(a) * speed * 0.48;
          const lz = Math.sin(a) * speed * 0.88;
          const ry = ly * cosX - lz * sinX;
          const rz = ly * sinX + lz * cosX;
          const fx = lx * cosZ - ry * sinZ;
          const fy = lx * sinZ + ry * cosZ;
          samples.push({
            vx: fx,
            vy: fy,
            vz: rz * 0.4,
            size: 1.08 + rand() * 0.28,
            drag: 0.966,
            gravity: 0.78,
            maxLife: 2.9 + rand() * 0.85,
            colorRole: role,
            trailScale: 1.75,
          });
        }
      };

      emitRing(ringA, tiltX1, tiltZ1, 5.2, 'primary');
      emitRing(ringB, tiltX2, tiltZ2, 4.25, 'secondary');

      const center = Math.round(26 * safeScale);
      for (let i = 0; i < center; i++) {
        pushSphereSample(samples, rand, 2.0 + rand() * 0.9, {
          size: 0.9 + rand() * 0.28,
          drag: 0.956,
          gravity: 0.8,
          maxLife: 2.4 + rand() * 0.7,
          colorRole: 'gold',
          trailScale: 1.25,
          strobe: true,
        });
      }
      break;
    }

    case 'palm': {
      const frondCount = Math.max(5, Math.round((7 + Math.floor(rand() * 3)) * Math.max(0.75, safeScale)));
      const sparksPerFrond = Math.max(5, Math.round((8 + Math.floor(rand() * 3)) * Math.max(0.65, safeScale)));

      for (let f = 0; f < frondCount; f++) {
        const azimuth = (f / frondCount) * Math.PI * 2 + (rand() - 0.5) * 0.28;
        const elev = 0.25 + rand() * 0.62;
        const dirX = Math.cos(azimuth) * Math.cos(elev);
        const dirY = Math.sin(elev) + 0.3;
        const dirZ = Math.sin(azimuth) * Math.cos(elev) * 0.42;

        for (let s = 0; s < sparksPerFrond; s++) {
          const speed = 2.8 + (s / sparksPerFrond) * 3.8 + (rand() - 0.5) * 0.35;
          const spread = 0.18;
          samples.push({
            vx: dirX * speed + (rand() - 0.5) * spread,
            vy: dirY * speed + (rand() - 0.5) * spread,
            vz: dirZ * speed + (rand() - 0.5) * spread,
            size: 1.28 + (s / sparksPerFrond) * 0.38,
            drag: 0.958,
            gravity: 1.55,
            maxLife: 3.1 + (s / sparksPerFrond) * 0.75 + rand() * 0.45,
            colorRole: s % 3 === 0 ? 'primary' : 'gold',
            trailScale: 2.4,
            strobe: s >= sparksPerFrond - 2,
          });
        }
      }
      break;
    }

    case 'crossette': {
      const cometCount = Math.max(8, Math.round((14 + Math.floor(rand() * 5)) * safeScale));
      for (let i = 0; i < cometCount; i++) {
        pushSphereSample(samples, rand, 4.4 + rand() * 1.5, {
          size: 1.5 + rand() * 0.3,
          drag: 0.968,
          gravity: 0.95,
          maxLife: 0.88 + rand() * 0.22,
          colorRole: i % 2 === 0 ? 'primary' : 'secondary',
          trailScale: 2.0,
          splitAfter: 0.58 + rand() * 0.16,
        });
      }
      break;
    }

    case 'strobePeony': {
      const count = Math.round(92 * safeScale);
      for (let i = 0; i < count; i++) {
        pushSphereSample(samples, rand, 4.0 + rand() * 2.3, {
          size: 1.05 + rand() * 0.42,
          drag: 0.965,
          gravity: 1.05,
          maxLife: 3.3 + rand() * 1.2,
          colorRole: i % 3 === 0 ? 'secondary' : 'primary',
          trailScale: 1.65,
          strobe: true,
        });
      }
      break;
    }

    case 'textLam': {
      // Single centered horizontal line: "HAPPY NEW YEAR LAM"
      const step = 0.145 / Math.sqrt(safeScale);
      let pointIdx = 0;

      for (const {
        seg: [[x1, y1], [x2, y2]],
        isAccent,
      } of LINE_GREETING.segments) {
        const len = Math.hypot(x2 - x1, y2 - y1);
        const count = Math.max(3, Math.round(len / step));
        for (let i = 0; i <= count; i++) {
          const t = i / count;
          const px = x1 + (x2 - x1) * t + (rand() - 0.5) * 0.012;
          const py = y1 + (y2 - y1) * t + (rand() - 0.5) * 0.012;
          samples.push({
            vx: px,
            vy: py,
            vz: (rand() - 0.5) * 0.08,
            size: isAccent ? 1.02 + rand() * 0.22 : 0.88 + rand() * 0.22,
            drag: 0.935,
            gravity: 0.045,
            maxLife: 6.4 + rand() * 1.4,
            colorRole: isAccent
              ? pointIdx % 3 === 0
                ? 'gold'
                : 'secondary'
              : pointIdx % 3 === 0
                ? 'gold'
                : 'primary',
            trailScale: 0.26,
            strobe: pointIdx % (isAccent ? 2 : 3) === 0,
          });
          pointIdx += 1;
        }
      }

      // Soft golden halo mist framing the single-line greeting
      const mistCount = Math.max(10, Math.round(24 * safeScale));
      for (let m = 0; m < mistCount; m++) {
        pushSphereSample(samples, rand, 0.7 + rand() * 1.0, {
          size: 0.95 + rand() * 0.28,
          drag: 0.938,
          gravity: 0.12,
          maxLife: 4.8 + rand() * 1.2,
          colorRole: 'gold',
          trailScale: 0.42,
          strobe: true,
        });
      }
      break;
    }
  }

  return samples;
}
