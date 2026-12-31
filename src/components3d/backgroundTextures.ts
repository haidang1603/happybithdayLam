import * as THREE from 'three';

/**
 * Mulberry32 deterministic PRNG so procedural geometry & textures never invoke
 * Math.random() during render and stay stable across React re-renders.
 */
export function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  return { canvas, ctx };
}

/** Crisp glowing circular star core with smooth radial falloff. */
export function createStarGlowTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(64, 64);
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.18, 'rgba(255, 255, 255, 0.92)');
    gradient.addColorStop(0.42, 'rgba(230, 240, 255, 0.35)');
    gradient.addColorStop(0.75, 'rgba(180, 200, 255, 0.08)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** 4-point diamond diffraction-spike star flare for hero twinkling stars. */
export function createStarFlareTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(128, 128);
  if (ctx) {
    const cx = 64;
    const cy = 64;

    // Soft halo core
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, 46);
    core.addColorStop(0, 'rgba(255, 255, 255, 1)');
    core.addColorStop(0.12, 'rgba(255, 255, 255, 0.85)');
    core.addColorStop(0.32, 'rgba(220, 232, 255, 0.28)');
    core.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, 128, 128);

    // Tapered horizontal & vertical spikes
    const drawSpike = (horizontal: boolean, length: number, halfWidth: number, alpha: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      if (!horizontal) ctx.rotate(Math.PI / 2);
      const grad = ctx.createLinearGradient(-length, 0, length, 0);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      grad.addColorStop(0.42, `rgba(255, 255, 255, ${alpha * 0.4})`);
      grad.addColorStop(0.5, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.58, `rgba(255, 255, 255, ${alpha * 0.4})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-length, 0);
      ctx.lineTo(0, -halfWidth);
      ctx.lineTo(length, 0);
      ctx.lineTo(0, halfWidth);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    drawSpike(true, 62, 3.2, 0.92);
    drawSpike(false, 62, 3.2, 0.92);

    // Subtle diagonal secondary spikes
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.translate(-cx, -cy);
    drawSpike(true, 30, 1.8, 0.42);
    drawSpike(false, 30, 1.8, 0.42);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Painterly multi-lobe organic nebula cloud puff instead of flat round dots. */
export function createNebulaCloudTexture(seed = 101): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(128, 128);
  const rand = createSeededRandom(seed);
  if (ctx) {
    const lobes = 7;
    for (let i = 0; i < lobes; i++) {
      const angle = (i / lobes) * Math.PI * 2 + rand() * 0.6;
      const dist = i === 0 ? 0 : 12 + rand() * 18;
      const x = 64 + Math.cos(angle) * dist;
      const y = 64 + Math.sin(angle) * dist;
      const r = i === 0 ? 44 : 26 + rand() * 20;
      const alpha = i === 0 ? 0.42 : 0.22 + rand() * 0.14;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      g.addColorStop(0.45, `rgba(255, 255, 255, ${alpha * 0.42})`);
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Crisp 6-fold crystalline snowflake sprite for winter/Christmas mood. */
export function createSnowflakeTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(128, 128);
  if (ctx) {
    const cx = 64;
    const cy = 64;

    // Frosty core glow
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 42);
    glow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    glow.addColorStop(0.35, 'rgba(224, 242, 254, 0.45)');
    glow.addColorStop(1, 'rgba(224, 242, 254, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 128, 128);

    // 6 symmetrical crystalline arms
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -48);
      ctx.stroke();

      // Branches
      ctx.lineWidth = 2.2;
      const drawBranch = (y: number, len: number) => {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(-len * 0.78, y - len * 0.62);
        ctx.moveTo(0, y);
        ctx.lineTo(len * 0.78, y - len * 0.62);
        ctx.stroke();
      };
      drawBranch(-20, 16);
      drawBranch(-34, 12);
      ctx.restore();
    }
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Equirectangular banded gas-giant surface texture with subtle atmospheric waves. */
export function createBandedPlanetTexture(
  stops: string[],
  seed = 202
): THREE.CanvasTexture {
  const width = 256;
  const height = 128;
  const { canvas, ctx } = makeCanvas(width, height);
  const rand = createSeededRandom(seed);

  if (ctx) {
    // Base vertical atmospheric gradient
    const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
    stops.forEach((hex, idx) => {
      const stop = stops.length === 1 ? 0 : idx / (stops.length - 1);
      baseGrad.addColorStop(stop, hex);
    });
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, width, height);

    // Wavy horizontal storm bands
    const bandCount = 16;
    for (let b = 0; b < bandCount; b++) {
      const yBase = (b / bandCount) * height;
      const bandH = 3 + rand() * 8;
      const isLight = rand() > 0.45;
      const alpha = 0.08 + rand() * 0.14;
      const phase = rand() * Math.PI * 2;
      const freq = 1 + Math.floor(rand() * 3);
      const amp = 1.5 + rand() * 3.5;

      ctx.fillStyle = isLight
        ? `rgba(255, 245, 255, ${alpha})`
        : `rgba(18, 12, 42, ${alpha})`;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 8) {
        const y = yBase + Math.sin((x / width) * Math.PI * 2 * freq + phase) * amp;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let x = width; x >= 0; x -= 8) {
        const y =
          yBase +
          bandH +
          Math.sin((x / width) * Math.PI * 2 * freq + phase + 0.4) * amp;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Subtle swirling oval storm spot
    const spotX = width * (0.28 + rand() * 0.42);
    const spotY = height * (0.38 + rand() * 0.24);
    const spotGrad = ctx.createRadialGradient(spotX, spotY, 2, spotX, spotY, 18);
    spotGrad.addColorStop(0, 'rgba(255, 232, 245, 0.35)');
    spotGrad.addColorStop(0.55, 'rgba(255, 190, 220, 0.15)');
    spotGrad.addColorStop(1, 'rgba(255, 190, 220, 0)');
    ctx.fillStyle = spotGrad;
    ctx.save();
    ctx.translate(spotX, spotY);
    ctx.scale(1.8, 0.75);
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle polar darkening
    const topPole = ctx.createLinearGradient(0, 0, 0, height * 0.22);
    topPole.addColorStop(0, 'rgba(10, 8, 28, 0.42)');
    topPole.addColorStop(1, 'rgba(10, 8, 28, 0)');
    ctx.fillStyle = topPole;
    ctx.fillRect(0, 0, width, height * 0.22);

    const botPole = ctx.createLinearGradient(0, height * 0.78, 0, height);
    botPole.addColorStop(0, 'rgba(10, 8, 28, 0)');
    botPole.addColorStop(1, 'rgba(10, 8, 28, 0.45)');
    ctx.fillStyle = botPole;
    ctx.fillRect(0, height * 0.78, width, height * 0.22);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Procedural planetary ring texture with icy striations and Cassini-like gaps. */
export function createRingTexture(innerHex: string, outerHex: string): THREE.CanvasTexture {
  const width = 256;
  const height = 16;
  const { canvas, ctx } = makeCanvas(width, height);
  const rand = createSeededRandom(303);

  if (ctx) {
    const inner = new THREE.Color(innerHex);
    const outer = new THREE.Color(outerHex);
    const work = new THREE.Color();

    for (let x = 0; x < width; x++) {
      const t = x / (width - 1);
      // Taper edges cleanly
      let alpha = Math.sin(t * Math.PI);
      alpha = Math.pow(alpha, 0.6) * 0.85;

      // Realistic dark gaps (Cassini-style division)
      if ((t > 0.56 && t < 0.63) || (t > 0.26 && t < 0.285) || (t > 0.8 && t < 0.82)) {
        alpha *= 0.08;
      }

      // Fine ringlets
      const stripe = 0.72 + 0.28 * Math.sin(t * 78) * Math.cos(t * 23);
      alpha = Math.max(0, Math.min(1, alpha * stripe * (0.88 + rand() * 0.12)));

      work.copy(inner).lerp(outer, t);
      const r = Math.round(work.r * 255);
      const g = Math.round(work.g * 255);
      const b = Math.round(work.b * 255);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      ctx.fillRect(x, 0, 1, height);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** RingGeometry with radial UVs (u = 0 at inner radius, u = 1 at outer radius). */
export function createRadialRingGeometry(
  innerRadius: number,
  outerRadius: number,
  thetaSegments = 64
): THREE.RingGeometry {
  const geom = new THREE.RingGeometry(innerRadius, outerRadius, thetaSegments, 1);
  const pos = geom.attributes.position as THREE.BufferAttribute;
  const uv = geom.attributes.uv as THREE.BufferAttribute;
  const v3 = new THREE.Vector3();
  const span = Math.max(0.0001, outerRadius - innerRadius);

  for (let i = 0; i < pos.count; i++) {
    v3.fromBufferAttribute(pos, i);
    const radius = v3.length();
    const u = Math.max(0, Math.min(1, (radius - innerRadius) / span));
    uv.setXY(i, u, 0.5);
  }
  uv.needsUpdate = true;
  return geom;
}

/** Procedural cratered lunar texture with soft mare patches. */
export function createMoonTexture(
  baseHex: string,
  shadowHex: string,
  highlightHex: string,
  seed = 404
): THREE.CanvasTexture {
  const width = 256;
  const height = 128;
  const { canvas, ctx } = makeCanvas(width, height);
  const rand = createSeededRandom(seed);

  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, width, height);

    // Soft maria patches
    for (let i = 0; i < 14; i++) {
      const x = rand() * width;
      const y = height * 0.15 + rand() * height * 0.7;
      const r = 14 + rand() * 26;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, shadowHex);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.28 + rand() * 0.22;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Craters with subtle dark basin and bright rim highlight
    for (let i = 0; i < 32; i++) {
      const x = rand() * width;
      const y = 10 + rand() * (height - 20);
      const r = 2.5 + rand() * 8.5;

      ctx.globalAlpha = 0.25 + rand() * 0.2;
      ctx.fillStyle = shadowHex;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 0.28;
      ctx.strokeStyle = highlightHex;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(x - r * 0.12, y - r * 0.12, r * 0.92, -Math.PI * 0.85, Math.PI * 0.15);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Tapered crepuscular sunbeam texture for warm dawn mood. */
export function createSunbeamTexture(): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(64, 256);
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 256, 0, 0);
    grad.addColorStop(0, 'rgba(255, 240, 180, 0.45)');
    grad.addColorStop(0.35, 'rgba(253, 186, 116, 0.22)');
    grad.addColorStop(0.75, 'rgba(251, 113, 133, 0.06)');
    grad.addColorStop(1, 'rgba(251, 113, 133, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(26, 256);
    ctx.lineTo(38, 256);
    ctx.lineTo(62, 0);
    ctx.lineTo(2, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Procedural 2-arm logarithmic spiral galaxy with bright core and star clusters. */
export function createSpiralGalaxyTexture(
  coreHex: string,
  armHex: string,
  seed = 505
): THREE.CanvasTexture {
  const size = 256;
  const cx = size / 2;
  const cy = size / 2;
  const { canvas, ctx } = makeCanvas(size, size);
  const rand = createSeededRandom(seed);

  if (ctx) {
    // Soft outer halo glow
    const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 120);
    halo.addColorStop(0, '#FFFFFF');
    halo.addColorStop(0.14, coreHex);
    halo.addColorStop(0.45, 'rgba(124, 92, 255, 0.16)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, size, size);

    const armColor = new THREE.Color(armHex);
    const coreColor = new THREE.Color(coreHex);
    const work = new THREE.Color();

    // 2 swirling logarithmic spiral arms composed of soft luminous puffs
    for (let arm = 0; arm < 2; arm++) {
      const armOffset = arm * Math.PI;
      for (let i = 0; i < 190; i++) {
        const t = i / 190;
        const r = 6 + Math.pow(t, 0.88) * 108;
        const swirl = t * Math.PI * 2.55 + armOffset;
        const jitter = (rand() - 0.5) * (0.28 + t * 0.48);
        const angle = swirl + jitter;
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        const puffR = 4 + (1 - t) * 10 + rand() * 8;
        const alpha = (1 - t * 0.82) * (0.08 + rand() * 0.1);

        work.copy(coreColor).lerp(armColor, Math.min(1, t * 1.15));
        const cr = Math.round(work.r * 255);
        const cg = Math.round(work.g * 255);
        const cb = Math.round(work.b * 255);

        const g = ctx.createRadialGradient(x, y, 0, x, y, puffR);
        g.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`);
        g.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, puffR, 0, Math.PI * 2);
        ctx.fill();

        // Embedded bright star knots along the arms
        if (rand() > 0.72) {
          ctx.fillStyle = `rgba(255, 255, 255, ${(0.35 + (1 - t) * 0.55).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(x, y, 0.7 + rand() * 1.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Crisp hot galactic nucleus
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, 24);
    core.addColorStop(0, 'rgba(255, 255, 255, 1)');
    core.addColorStop(0.45, coreHex);
    core.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Wide panoramic Milky Way galactic band with subtle dark interstellar dust lanes. */
export function createMilkyWayBandTexture(
  coreHex: string,
  armHex: string,
  seed = 606
): THREE.CanvasTexture {
  const width = 512;
  const height = 192;
  const { canvas, ctx } = makeCanvas(width, height);
  const rand = createSeededRandom(seed);

  if (ctx) {
    const core = new THREE.Color(coreHex);
    const arm = new THREE.Color(armHex);
    const work = new THREE.Color();

    // Soft glowing clouds clustered along the horizontal band center
    for (let i = 0; i < 160; i++) {
      const x = rand() * width;
      const distFromMid = (x / width - 0.5) * 2;
      const edgeFade = Math.max(0, 1 - distFromMid * distFromMid);
      const y = height * 0.5 + (rand() + rand() - 1) * (height * 0.28);
      const r = 18 + rand() * 44;

      work.copy(core).lerp(arm, Math.abs(distFromMid) * 0.8 + rand() * 0.25);
      const cr = Math.round(work.r * 255);
      const cg = Math.round(work.g * 255);
      const cb = Math.round(work.b * 255);
      const alpha = (0.04 + rand() * 0.08) * (0.25 + 0.75 * edgeFade);

      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`);
      g.addColorStop(0.55, `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.35).toFixed(3)})`);
      g.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle dark dust lanes carved through the center for astrophotography depth
    ctx.globalCompositeOperation = 'destination-out';
    for (let d = 0; d < 28; d++) {
      const x = 40 + rand() * (width - 80);
      const y = height * 0.5 + (rand() - 0.5) * 32;
      const rx = 16 + rand() * 34;
      const ry = 5 + rand() * 11;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((rand() - 0.5) * 0.35);
      const dg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      dg.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
      dg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.scale(1, ry / rx);
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over';

    // Horizontal fade mask so edges dissolve completely into space
    const mask = ctx.createLinearGradient(0, 0, width, 0);
    mask.addColorStop(0, 'rgba(0,0,0,1)');
    mask.addColorStop(0.14, 'rgba(0,0,0,0)');
    mask.addColorStop(0.86, 'rgba(0,0,0,0)');
    mask.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = mask;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Smooth dual-tone soft atmospheric glow sprite for coronas, smoke puffs & mist. */
export function createGlowOrbTexture(
  innerHex: string,
  outerHex: string
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(128, 128);
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, innerHex);
    grad.addColorStop(0.45, outerHex);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Procedural warm wet-to-dry coastal sand texture with grain and tide ripples. */
export function createBeachSandTexture(seed = 707): THREE.CanvasTexture {
  const width = 256;
  const height = 256;
  const { canvas, ctx } = makeCanvas(width, height);
  const rand = createSeededRandom(seed);

  if (ctx) {
    // Transition from glossy darker wet sand (top/waterline) to warm dry golden sand (bottom/fore)
    const base = ctx.createLinearGradient(0, 0, 0, height);
    base.addColorStop(0, '#5c3d3c');
    base.addColorStop(0.24, '#7c5145');
    base.addColorStop(0.58, '#a8785a');
    base.addColorStop(1, '#c89b72');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, width, height);

    // Subtle horizontal tide-line ripples
    for (let i = 0; i < 18; i++) {
      const y = 8 + i * 13 + (rand() - 0.5) * 4;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 224, 178, 0.08)' : 'rgba(42, 22, 28, 0.1)';
      ctx.lineWidth = 1.5 + rand() * 2;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 16) {
        const wy = y + Math.sin((x / width) * Math.PI * 2 * 2 + i * 0.8) * 2.5;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    // Deterministic fine sand grain speckles
    for (let s = 0; s < 1600; s++) {
      const x = rand() * width;
      const y = rand() * height;
      const r = 0.6 + rand() * 1.1;
      ctx.fillStyle =
        rand() > 0.45
          ? `rgba(254, 240, 200, ${(0.05 + rand() * 0.11).toFixed(2)})`
          : `rgba(54, 28, 28, ${(0.06 + rand() * 0.12).toFixed(2)})`;
      ctx.fillRect(x, y, r, r);
    }

    // Warm sunrise sheen near the wet tide line
    const sheen = ctx.createRadialGradient(width * 0.5, 18, 6, width * 0.5, 24, 110);
    sheen.addColorStop(0, 'rgba(253, 186, 116, 0.28)');
    sheen.addColorStop(1, 'rgba(253, 186, 116, 0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, width, 120);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Procedural dark skyscraper facade with glowing apartment/office windows at night. */
export function createBuildingFacadeTexture(
  seed: number,
  accentHex: string
): THREE.CanvasTexture {
  const width = 128;
  const height = 256;
  const { canvas, ctx } = makeCanvas(width, height);
  const rand = createSeededRandom(seed);

  if (ctx) {
    // Deep dark midnight silhouette gradient
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#0a1024');
    bg.addColorStop(0.45, '#070a18');
    bg.addColorStop(1, '#040610');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle vertical glass/concrete bay lines
    const cols = 6 + Math.floor(rand() * 3); // 6–8 columns
    const rows = 18 + Math.floor(rand() * 9); // 18–26 floors
    const padX = 8;
    const padTop = 14;
    const padBottom = 10;
    const usableW = width - padX * 2;
    const usableH = height - padTop - padBottom;
    const cellW = usableW / cols;
    const cellH = usableH / rows;

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
    ctx.lineWidth = 1;
    for (let c = 0; c <= cols; c++) {
      const bx = padX + c * cellW;
      ctx.beginPath();
      ctx.moveTo(bx, padTop);
      ctx.lineTo(bx, height - padBottom);
      ctx.stroke();
    }

    const warmColors = ['#FDE68A', '#FBBF24', '#FB923C', '#FEF3C7'];
    const coolColors = ['#E0F2FE', '#BAE6FD', '#F8FAFC'];
    const litProbability = 0.4 + rand() * 0.15;

    for (let r = 0; r < rows; r++) {
      // Occasional whole dark mechanical floor or brighter penthouse/lobby floor
      const isTopRow = r === 0;
      const floorBias = isTopRow ? 0.35 : r >= rows - 2 ? 0.25 : 0;
      if (!isTopRow && rand() < 0.08) continue;

      for (let c = 0; c < cols; c++) {
        if (rand() > litProbability + floorBias) continue;

        const wx = padX + c * cellW + cellW * 0.22;
        const wy = padTop + r * cellH + cellH * 0.24;
        const ww = Math.max(3, cellW * 0.56);
        const wh = Math.max(2.5, cellH * 0.5);

        const pick = rand();
        const color =
          isTopRow && pick < 0.45
            ? accentHex
            : pick < 0.68
              ? warmColors[Math.floor(rand() * warmColors.length)]
              : pick < 0.92
                ? coolColors[Math.floor(rand() * coolColors.length)]
                : accentHex;

        // Soft warm outer bloom glow behind lit window
        ctx.save();
        ctx.globalAlpha = 0.22 + rand() * 0.18;
        ctx.fillStyle = color;
        ctx.fillRect(wx - 2, wy - 1.5, ww + 4, wh + 3);
        ctx.restore();

        // Crisp illuminated window pane
        ctx.save();
        ctx.globalAlpha = 0.72 + rand() * 0.28;
        ctx.fillStyle = color;
        ctx.fillRect(wx, wy, ww, wh);
        ctx.restore();
      }
    }

    // Thin luminous rooftop crown accent line
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.65;
    ctx.fillRect(2, 2, width - 4, 2.5);
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
