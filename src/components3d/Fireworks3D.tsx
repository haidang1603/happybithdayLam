import { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import { computeBackgroundLayout } from '@/utils/responsiveBackground';
import { createGlowOrbTexture, createSeededRandom } from './backgroundTextures';
import {
  FIREWORK_COLOR_PAIRS,
  FIREWORK_PATTERNS,
  computeLamVelocityScale,
  generateBurstSamples,
  type BurstPattern,
} from '@/utils/fireworksPatterns';

export type FireworksIntensity = 'ambient' | 'normal' | 'grand';

interface Fireworks3DProps {
  active?: boolean;
  intensity?: FireworksIntensity;
}

interface SparkParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  drag: number;
  gravity: number;
  r: number;
  g: number;
  b: number;
  life: number;
  maxLife: number;
  trailScale: number;
  strobe: boolean;
  strobePhase: number;
  isBurstSpark: boolean;
  splitAfter?: number;
  hasSplit?: boolean;
}

interface Rocket {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  targetY: number;
  trailTimer: number;
  wobblePhase: number;
  wobbleAmp: number;
  pattern: BurstPattern;
  primaryColor: THREE.Color;
  secondaryColor: THREE.Color;
  flashColor: THREE.Color;
  delay: number;
}

interface SkyFlash {
  active: boolean;
  life: number;
  maxLife: number;
  maxScale: number;
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
}

const FLASH_POOL_SIZE = 12;

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aAlpha;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = clamp(aSize * (340.0 / max(1.0, -mvPosition.z)), 2.5, 72.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;

    float core = exp(-d * d * 8.5);
    float corona = exp(-d * d * 2.6) * 0.8;
    vec3 col = mix(vColor, vec3(1.0, 0.99, 0.96), core * 0.72);
    float intensity = (core * 1.1 + corona) * vAlpha;
    gl_FragColor = vec4(col * intensity, intensity);
  }
`;

// Reusable math scratch vectors (zero per-frame allocations)
const _ndcVec = new THREE.Vector3();
const _dirVec = new THREE.Vector3();
const _hitVec = new THREE.Vector3();

export function Fireworks3D({ active, intensity = 'normal' }: Fireworks3DProps) {
  const { camera, size } = useThree();
  const layout = useMemo(
    () => computeBackgroundLayout(size.width, size.height),
    [size.width, size.height]
  );

  const pointsRef = useRef<THREE.Points>(null!);
  const linesRef = useRef<THREE.LineSegments>(null!);
  const flashSpritesRef = useRef<Array<THREE.Sprite | null>>([]);

  const isLowPerformance = useExperienceStore((state) => state.isLowPerformance);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);
  const currentScene = useExperienceStore((state) => state.currentScene);
  const fireworkSalvoCount = useExperienceStore((state) => state.fireworkSalvoCount);
  const queuedFireworkTarget = useExperienceStore((state) => state.queuedFireworkTarget);
  const setFireworksShowPlaying = useExperienceStore((state) => state.setFireworksShowPlaying);

  const isActive = active ?? currentScene === 'finale';
  const maxParticles = isLowPerformance ? 1350 : 3800;

  const particlesRef = useRef<SparkParticle[]>([]);
  const rocketsRef = useRef<Rocket[]>([]);
  const randRef = useRef<() => number>(createSeededRandom(20261202));
  const patternCursorRef = useRef(0);
  const spawnTimerRef = useRef(99);
  const showElapsedRef = useRef(0);
  const lamFinaleFiredRef = useRef(false);
  const finaleEndedRef = useRef(false);
  const showFinishedNotifiedRef = useRef(false);
  const prevIntensityRef = useRef<FireworksIntensity>(intensity);
  const prevSalvoCountRef = useRef(fireworkSalvoCount);
  const prevQueuedSeqRef = useRef(queuedFireworkTarget?.seq ?? 0);

  const flashesRef = useRef<SkyFlash[]>(
    Array.from({ length: FLASH_POOL_SIZE }, () => ({
      active: false,
      life: 0,
      maxLife: 0.42,
      maxScale: 7.5,
      x: 0,
      y: -999,
      z: -4,
      r: 1,
      g: 0.9,
      b: 0.6,
    }))
  );
  const flashCursorRef = useRef(0);

  // Precomputed color pairs (no allocations in render/useFrame)
  const colorPairs = useMemo(
    () =>
      FIREWORK_COLOR_PAIRS.map((pair) => ({
        primary: new THREE.Color(pair.primary),
        secondary: new THREE.Color(pair.secondary),
        flash: new THREE.Color(pair.flash),
      })),
    []
  );
  const goldColor = useMemo(() => new THREE.Color('#FDE68A'), []);
  const whiteColor = useMemo(() => new THREE.Color('#FFFFFF'), []);

  // Layer A: Points geometry & custom glow shader material
  const pointsGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(maxParticles * 3);
    const col = new Float32Array(maxParticles * 3);
    const sizes = new Float32Array(maxParticles);
    const alphas = new Float32Array(maxParticles);
    for (let i = 0; i < maxParticles; i++) {
      pos[i * 3 + 1] = -999;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
    geo.setDrawRange(0, 0);
    return geo;
  }, [maxParticles]);

  const pointsMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: PARTICLE_VERTEX_SHADER,
        fragmentShader: PARTICLE_FRAGMENT_SHADER,
        vertexColors: false,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    []
  );

  // Layer B: Velocity-aligned motion streak lineSegments geometry & material
  const streakGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(maxParticles * 6);
    const col = new Float32Array(maxParticles * 6);
    for (let i = 0; i < maxParticles * 2; i++) {
      pos[i * 3 + 1] = -999;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setDrawRange(0, 0);
    return geo;
  }, [maxParticles]);

  const streakMaterial = useMemo(
    () =>
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 1.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    []
  );

  // Layer C: Volumetric sky-bloom flash halo texture & materials
  const flashTexture = useMemo(() => createGlowOrbTexture('#FFFFFF', '#E5E7EB'), []);
  const flashMaterials = useMemo(
    () =>
      Array.from(
        { length: FLASH_POOL_SIZE },
        () =>
          new THREE.SpriteMaterial({
            map: flashTexture,
            color: '#FEF08A',
            transparent: true,
            opacity: 0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
      ),
    [flashTexture]
  );

  useEffect(() => {
    return () => {
      pointsGeometry.dispose();
      pointsMaterial.dispose();
      streakGeometry.dispose();
      streakMaterial.dispose();
      flashMaterials.forEach((m) => m.dispose());
      flashTexture.dispose();
    };
  }, [
    pointsGeometry,
    pointsMaterial,
    streakGeometry,
    streakMaterial,
    flashMaterials,
    flashTexture,
  ]);

  // Clear stale rockets, sparks & reset 1-time LAM finale state when deactivated
  useEffect(() => {
    if (!isActive) {
      particlesRef.current = [];
      rocketsRef.current = [];
      spawnTimerRef.current = 99;
      showElapsedRef.current = 0;
      lamFinaleFiredRef.current = false;
      finaleEndedRef.current = false;
      showFinishedNotifiedRef.current = false;
      setFireworksShowPlaying(false);
      pointsGeometry.setDrawRange(0, 0);
      streakGeometry.setDrawRange(0, 0);
      flashesRef.current.forEach((f, idx) => {
        f.active = false;
        f.life = 0;
        const spr = flashSpritesRef.current[idx];
        if (spr) spr.material.opacity = 0;
      });
    }
  }, [isActive, pointsGeometry, streakGeometry, setFireworksShowPlaying]);

  // Reset the 1-time LAM finale sequence whenever entering a fresh 'grand' or 'normal' show
  useEffect(() => {
    const prev = prevIntensityRef.current;
    prevIntensityRef.current = intensity;
    if (intensity === 'ambient') {
      setFireworksShowPlaying(false);
      return;
    }
    if (isActive && (intensity === 'grand' || intensity === 'normal') && prev === 'ambient') {
      showElapsedRef.current = 0;
      lamFinaleFiredRef.current = false;
      finaleEndedRef.current = false;
      showFinishedNotifiedRef.current = false;
      spawnTimerRef.current = 99;
    }
  }, [intensity, isActive, setFireworksShowPlaying]);

  // Safety cleanup: always restore UI when Fireworks3D unmounts
  useEffect(() => {
    return () => {
      setFireworksShowPlaying(false);
    };
  }, [setFireworksShowPlaying]);

  // Trigger a choreographed fan salvo of regular patterns (never repeats the 1-time LAM finale)
  useEffect(() => {
    if (fireworkSalvoCount === prevSalvoCountRef.current) return;
    prevSalvoCountRef.current = fireworkSalvoCount;
    if (!isActive) return;

    const rand = randRef.current;
    const count = isLowPerformance ? 3 : 5;
    const xRange = layout.isPortrait ? 3.8 * layout.xScale : 6.4;
    const centerIdx = Math.floor(count / 2);

    for (let i = 0; i < count; i++) {
      const t = (i / (count - 1)) * 2 - 1;
      const ox = t * xRange * 0.85;
      const isCenter = i === centerIdx;
      const pair = colorPairs[(patternCursorRef.current + i) % colorPairs.length];
      const pattern: BurstPattern = isCenter
        ? patternCursorRef.current % 2 === 0
          ? 'brocadeWillow'
          : 'doubleRing'
        : FIREWORK_PATTERNS[(patternCursorRef.current + i) % FIREWORK_PATTERNS.length];

      rocketsRef.current.push({
        x: ox + (rand() - 0.5) * 0.4,
        y: -4.2,
        z: isCenter ? -2.8 : -3.4 - Math.abs(t) * 2.1,
        vx: (rand() - 0.5) * 0.45,
        vy: reducedMotion ? 6.8 : 8.5 + (isCenter ? 0.9 : Math.abs(t) * 0.45),
        vz: 0,
        targetY: isCenter ? (layout.isPortrait ? 3.4 : 2.8) : 1.7 + rand() * 1.9,
        trailTimer: 0,
        wobblePhase: rand() * Math.PI * 2,
        wobbleAmp: isCenter ? 0.15 : 0.32,
        pattern,
        primaryColor: pair.primary,
        secondaryColor: pair.secondary,
        flashColor: pair.flash,
        delay: Math.abs(i - centerIdx) * 0.14,
      });
    }
    patternCursorRef.current += count;
    if (intensity !== 'ambient') {
      audioManager.playFireworkLaunchSfx();
    }
  }, [
    fireworkSalvoCount,
    isActive,
    isLowPerformance,
    layout.isPortrait,
    layout.xScale,
    colorPairs,
    reducedMotion,
    intensity,
  ]);

  // Interactive tap/click-to-launch right toward pointer NDC coordinates
  useEffect(() => {
    if (!queuedFireworkTarget || queuedFireworkTarget.seq === prevQueuedSeqRef.current) return;
    prevQueuedSeqRef.current = queuedFireworkTarget.seq;
    if (!isActive) return;

    const rand = randRef.current;
    const planeZ = -3.4;

    // Unproject screen NDC coordinate onto z = -3.4 plane
    _ndcVec.set(queuedFireworkTarget.nx, queuedFireworkTarget.ny, 0.5);
    _ndcVec.unproject(camera);
    _dirVec.copy(_ndcVec).sub(camera.position).normalize();
    const tPlane =
      Math.abs(_dirVec.z) > 0.0001
        ? (planeZ - camera.position.z) / _dirVec.z
        : 18;
    _hitVec.copy(camera.position).addScaledVector(_dirVec, Math.max(4, Math.min(40, tPlane)));

    const targetX = THREE.MathUtils.clamp(_hitVec.x, -9.5, 9.5);
    const targetY = THREE.MathUtils.clamp(_hitVec.y, -0.5, 6.2);
    const startX = targetX * 0.72;
    const startY = -4.6;
    const dy = Math.max(2.0, targetY - startY);
    const gravity = 1.9;
    const flightTime = Math.max(0.45, Math.min(0.85, dy / 9.2));
    const vy = (dy + 0.5 * gravity * flightTime * flightTime) / flightTime;
    const vx = (targetX - startX) / flightTime;

    const pair = colorPairs[patternCursorRef.current % colorPairs.length];
    const pattern = FIREWORK_PATTERNS[patternCursorRef.current % FIREWORK_PATTERNS.length];
    patternCursorRef.current += 1;

    rocketsRef.current.push({
      x: startX,
      y: startY,
      z: planeZ,
      vx,
      vy,
      vz: 0,
      targetY,
      trailTimer: 0,
      wobblePhase: rand() * Math.PI * 2,
      wobbleAmp: 0.12,
      pattern,
      primaryColor: pair.primary,
      secondaryColor: pair.secondary,
      flashColor: pair.flash,
      delay: 0,
    });

    if (intensity !== 'ambient') {
      audioManager.playFireworkLaunchSfx();
    }
  }, [queuedFireworkTarget, isActive, camera, colorPairs, intensity]);

  const pushParticle = (p: SparkParticle) => {
    const list = particlesRef.current;
    if (list.length >= maxParticles) {
      list.shift();
    }
    list.push(p);
  };

  const triggerSkyFlash = (
    x: number,
    y: number,
    z: number,
    color: THREE.Color,
    big: boolean,
    isLamFinale = false
  ) => {
    const idx = flashCursorRef.current % FLASH_POOL_SIZE;
    flashCursorRef.current += 1;
    const slot = flashesRef.current[idx];
    slot.active = true;
    slot.life = 0;
    slot.maxLife = isLamFinale ? 1.45 : big ? 1.15 : 0.88;
    slot.maxScale = isLamFinale ? 15.5 : big ? 15.5 : 11.5;
    slot.x = x;
    slot.y = y;
    slot.z = z - 0.15;
    slot.r = color.r;
    slot.g = color.g;
    slot.b = color.b;
  };

  const detonateRocket = (rocket: Rocket) => {
    const rand = randRef.current;
    const { x: cx, y: cy, z: cz, pattern, primaryColor, secondaryColor, flashColor } = rocket;

    const isTextLam = pattern === 'textLam';
    const isHeavy = pattern === 'brocadeWillow' || pattern === 'palm' || isTextLam;
    if (intensity !== 'ambient') {
      audioManager.playFireworkSfx(
        pattern === 'crossette' ? 'crackle' : isHeavy ? 'heavy' : 'normal'
      );
    }

    // Layer C: Trigger sky-bloom flash halo
    triggerSkyFlash(cx, cy, cz, flashColor, isHeavy, isTextLam);

    const baseScale = isLowPerformance ? 0.46 : 1.0;
    const scale = intensity === 'ambient' ? baseScale * 0.62 : baseScale;

    let lamScaleX = 1.0;
    let lamScaleY = 1.0;
    let mistScale = 1.0;
    if (isTextLam) {
      const dist = Math.max(10, camera.position.z - cz);
      const fovDeg =
        'fov' in camera && typeof camera.fov === 'number' ? camera.fov : layout.cameraFov;
      const visHeight = 2 * dist * Math.tan(THREE.MathUtils.degToRad(fovDeg / 2));
      const visWidth = visHeight * (size.width / Math.max(1, size.height));
      const scaled = computeLamVelocityScale(visWidth, visHeight, 0.935);
      lamScaleX = scaled.scaleX;
      lamScaleY = scaled.scaleY;
      mistScale = visWidth * 0.085;
    }

    const samples = generateBurstSamples(pattern, scale, rand);
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      const col =
        s.colorRole === 'core'
          ? whiteColor
          : s.colorRole === 'gold'
            ? goldColor
            : s.colorRole === 'secondary'
              ? secondaryColor
              : primaryColor;

      let vx = s.vx;
      let vy = s.vy;
      if (isTextLam && s.colorRole !== 'core') {
        if (s.gravity <= 0.08) {
          vx *= lamScaleX;
          vy *= lamScaleY;
        } else {
          vx *= mistScale;
          vy *= mistScale * 0.65;
        }
      }

      pushParticle({
        x: cx,
        y: cy,
        z: cz,
        vx,
        vy,
        vz: s.vz,
        size: s.size,
        drag: s.drag,
        gravity: s.gravity,
        r: col.r,
        g: col.g,
        b: col.b,
        life: 0,
        maxLife: s.maxLife,
        trailScale: s.trailScale,
        strobe: Boolean(s.strobe),
        strobePhase: rand() * Math.PI * 2,
        isBurstSpark: s.colorRole !== 'core',
        splitAfter: s.splitAfter,
        hasSplit: false,
      });
    }
  };

  useFrame((state, delta) => {
    if (!isActive) return;

    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;
    const rand = randRef.current;

    // Show pacing: build-up (0–7s), brief breath (7–7.9s), 1-time giant "LAM" finale (7.9s), then stop auto-spawning
    const isShowMode = intensity === 'grand' || intensity === 'normal';
    if (isShowMode) {
      showElapsedRef.current += dt;
    }

    if (
      isShowMode &&
      !lamFinaleFiredRef.current &&
      showElapsedRef.current >= 7.9
    ) {
      lamFinaleFiredRef.current = true;
      finaleEndedRef.current = true;
      const pair = colorPairs[0];
      rocketsRef.current.push({
        x: 0,
        y: -5.5,
        z: -2.6,
        vx: 0,
        vy: reducedMotion ? 7.0 : 9.4,
        vz: 0,
        targetY: layout.isPortrait ? 2.5 : 2.1,
        trailTimer: 0,
        wobblePhase: 0,
        wobbleAmp: 0.03,
        pattern: 'textLam',
        primaryColor: pair.primary,
        secondaryColor: pair.secondary,
        flashColor: pair.flash,
        delay: 0,
      });
      audioManager.playFireworkLaunchSfx();
    }

    const canAutoSpawn =
      !isShowMode || (!finaleEndedRef.current && showElapsedRef.current < 7.0);

    // Periodic regular rocket spawning
    const spawnInterval =
      intensity === 'grand'
        ? reducedMotion
          ? 1.5
          : 0.56
        : intensity === 'ambient'
          ? reducedMotion
            ? 4.6
            : 2.9
          : reducedMotion
            ? 2.4
            : 1.25;

    if (canAutoSpawn) {
      spawnTimerRef.current += dt;
      if (spawnTimerRef.current >= spawnInterval) {
        spawnTimerRef.current = 0;
        const xRange = layout.isPortrait ? 4.8 * layout.xScale : 7.8;
        const launchCount = intensity === 'grand' && !reducedMotion && rand() > 0.5 ? 2 : 1;

        for (let k = 0; k < launchCount; k++) {
          const pattern = FIREWORK_PATTERNS[patternCursorRef.current % FIREWORK_PATTERNS.length];
          patternCursorRef.current += 1;

          const pair = colorPairs[Math.floor(rand() * colorPairs.length)];
          const startX = (rand() - 0.5) * 2 * xRange;
          const targetY = 1.4 + rand() * (intensity === 'grand' ? 3.8 : 3.0);
          const z = -2.2 - rand() * 4.5;

          rocketsRef.current.push({
            x: startX,
            y: -4.2,
            z,
            vx: (rand() - 0.5) * 0.9,
            vy: reducedMotion ? 6.5 : 8.2 + rand() * 1.5,
            vz: 0,
            targetY,
            trailTimer: 0,
            wobblePhase: rand() * Math.PI * 2,
            wobbleAmp: 0.28 + rand() * 0.25,
            pattern,
            primaryColor: pair.primary,
            secondaryColor: pair.secondary,
            flashColor: pair.flash,
            delay: 0,
          });
        }
      }
    }

    // Update rising rockets with luminous comet head & corkscrew golden trail
    const rockets = rocketsRef.current;
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      if (r.delay > 0) {
        r.delay -= dt;
        continue;
      }

      const wobble = Math.sin(time * 18 + r.wobblePhase) * r.wobbleAmp;
      r.x += (r.vx + wobble) * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;
      r.vy -= 1.9 * dt;
      r.trailTimer += dt;

      if (r.trailTimer >= 0.024) {
        r.trailTimer = 0;
        pushParticle({
          x: r.x + (rand() - 0.5) * 0.08,
          y: r.y,
          z: r.z,
          vx: (rand() - 0.5) * 0.45,
          vy: -0.9 - rand() * 0.65,
          vz: (rand() - 0.5) * 0.25,
          size: 0.92 + rand() * 0.35,
          drag: 0.92,
          gravity: 1.05,
          r: 1.0,
          g: 0.88 + rand() * 0.1,
          b: 0.56 + rand() * 0.18,
          life: 0,
          maxLife: 0.34 + rand() * 0.2,
          trailScale: 0.85,
          strobe: false,
          strobePhase: 0,
          isBurstSpark: false,
        });
      }

      if (r.y >= r.targetY || r.vy <= 0.7) {
        detonateRocket(r);
        rockets.splice(i, 1);
      }
    }

    // Update sparks & handle 2-stage Crossette mid-air splits
    const active = particlesRef.current;
    const crossetteSpawns: SparkParticle[] = [];

    for (let i = active.length - 1; i >= 0; i--) {
      const p = active[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        active.splice(i, 1);
        continue;
      }

      const dragFactor = Math.pow(p.drag, dt * 60);
      p.vx *= dragFactor;
      p.vy = p.vy * dragFactor - p.gravity * dt;
      p.vz *= dragFactor;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;

      if (p.splitAfter !== undefined && !p.hasSplit && p.life >= p.splitAfter) {
        p.hasSplit = true;
        const subCount = isLowPerformance ? 4 : 6;
        for (let s = 0; s < subCount; s++) {
          const angle = (s / subCount) * Math.PI * 2 + (rand() - 0.5) * 0.3;
          const speed = 2.4 + rand() * 1.0;
          crossetteSpawns.push({
            x: p.x,
            y: p.y,
            z: p.z,
            vx: Math.cos(angle) * speed + p.vx * 0.25,
            vy: Math.sin(angle) * speed + p.vy * 0.25,
            vz: (rand() - 0.5) * 1.1,
            size: 1.02 + rand() * 0.26,
            drag: 0.955,
            gravity: 1.15,
            r: Math.min(1, p.r * 1.15),
            g: Math.min(1, p.g * 1.1),
            b: Math.min(1, p.b * 1.1),
            life: 0,
            maxLife: 1.8 + rand() * 0.7,
            trailScale: 1.75,
            strobe: true,
            strobePhase: rand() * Math.PI * 2,
            isBurstSpark: true,
          });
        }
      }
    }

    for (let i = 0; i < crossetteSpawns.length; i++) {
      pushParticle(crossetteSpawns[i]);
    }

    // Notify store once the 1-time "LAM" finale completes its lingering afterglow
    if (
      isShowMode &&
      lamFinaleFiredRef.current &&
      !showFinishedNotifiedRef.current &&
      ((showElapsedRef.current > 9.5 &&
        rockets.length === 0 &&
        active.length === 0) ||
        showElapsedRef.current >= 22.5)
    ) {
      showFinishedNotifiedRef.current = true;
      setFireworksShowPlaying(false);
    }

    // Update Layer C: Sky-bloom flash halo sprites
    const flashes = flashesRef.current;
    for (let i = 0; i < FLASH_POOL_SIZE; i++) {
      const f = flashes[i];
      const spr = flashSpritesRef.current[i];
      if (!spr) continue;
      if (!f.active) {
        spr.material.opacity = 0;
        continue;
      }
      f.life += dt;
      if (f.life >= f.maxLife) {
        f.active = false;
        spr.material.opacity = 0;
        continue;
      }
      const p = f.life / f.maxLife;
      const eased = 1 - Math.pow(1 - p, 2.2);
      const scale = 2.2 + eased * (f.maxScale - 2.2);
      const opacity = Math.pow(1 - p, 1.5) * 0.68;
      spr.position.set(f.x, f.y, f.z);
      spr.scale.set(scale, scale, 1);
      spr.material.color.setRGB(f.r, f.g, f.b);
      spr.material.opacity = opacity;
    }

    // Sync Layer A (glow points) & Layer B (velocity-aligned motion streaks)
    const ptPos = pointsGeometry.attributes.position as THREE.BufferAttribute;
    const ptCol = pointsGeometry.attributes.aColor as THREE.BufferAttribute;
    const ptSize = pointsGeometry.attributes.aSize as THREE.BufferAttribute;
    const ptAlpha = pointsGeometry.attributes.aAlpha as THREE.BufferAttribute;

    const lnPos = streakGeometry.attributes.position as THREE.BufferAttribute;
    const lnCol = streakGeometry.attributes.color as THREE.BufferAttribute;

    const pPosArr = ptPos.array as Float32Array;
    const pColArr = ptCol.array as Float32Array;
    const pSizeArr = ptSize.array as Float32Array;
    const pAlphaArr = ptAlpha.array as Float32Array;

    const lPosArr = lnPos.array as Float32Array;
    const lColArr = lnCol.array as Float32Array;

    const totalSparks = Math.min(active.length, maxParticles);
    let writeIdx = 0;

    for (let i = 0; i < totalSparks; i++) {
      const i3 = writeIdx * 3;
      const i6 = writeIdx * 6;
      const p = active[i];
      const progress = p.life / p.maxLife;
      let alpha =
        progress < 0.6
          ? 1 - progress * 0.28
          : 0.832 * Math.pow(1 - (progress - 0.6) / 0.4, 1.25);

      if (p.strobe && progress > 0.45) {
        alpha *= 0.35 + 0.65 * Math.sin(time * 32 + p.strobePhase);
      } else if (p.isBurstSpark && progress > 0.62) {
        alpha *= 0.72 + 0.28 * Math.sin(time * 22 + p.strobePhase);
      }

      // Physical color cooling: incandescent white flash early, warmer tint late
      let r = p.r;
      let g = p.g;
      let b = p.b;
      if (p.isBurstSpark) {
        if (progress < 0.16) {
          const hot = (0.16 - progress) / 0.16;
          r += (1 - r) * hot * 0.72;
          g += (1 - g) * hot * 0.72;
          b += (1 - b) * hot * 0.65;
        } else if (progress > 0.7) {
          const cool = (progress - 0.7) / 0.3;
          g *= 1 - cool * 0.18;
          b *= 1 - cool * 0.32;
        }
      }

      // Layer A vertex
      pPosArr[i3] = p.x;
      pPosArr[i3 + 1] = p.y;
      pPosArr[i3 + 2] = p.z;
      pColArr[i3] = r;
      pColArr[i3 + 1] = g;
      pColArr[i3 + 2] = b;
      pSizeArr[writeIdx] = p.size * (1 - progress * 0.22);
      pAlphaArr[writeIdx] = alpha;

      // Layer B streak segment (velocity-aligned luminous ray)
      if (p.trailScale > 0.05) {
        const dtTrail = 0.095 * p.trailScale;
        lPosArr[i6] = p.x;
        lPosArr[i6 + 1] = p.y;
        lPosArr[i6 + 2] = p.z;
        lColArr[i6] = r * alpha;
        lColArr[i6 + 1] = g * alpha;
        lColArr[i6 + 2] = b * alpha;

        lPosArr[i6 + 3] = p.x - p.vx * dtTrail;
        lPosArr[i6 + 4] = p.y - p.vy * dtTrail;
        lPosArr[i6 + 5] = p.z - p.vz * dtTrail;
        lColArr[i6 + 3] = r * alpha * 0.38;
        lColArr[i6 + 4] = g * alpha * 0.3;
        lColArr[i6 + 5] = b * alpha * 0.24;
      } else {
        lPosArr[i6] = p.x;
        lPosArr[i6 + 1] = p.y;
        lPosArr[i6 + 2] = p.z;
        lPosArr[i6 + 3] = p.x;
        lPosArr[i6 + 4] = p.y;
        lPosArr[i6 + 5] = p.z;
        lColArr[i6] = 0;
        lColArr[i6 + 1] = 0;
        lColArr[i6 + 2] = 0;
        lColArr[i6 + 3] = 0;
        lColArr[i6 + 4] = 0;
        lColArr[i6 + 5] = 0;
      }

      writeIdx += 1;
    }

    // Append bright rising rocket comet heads right into the active buffers
    for (let i = 0; i < rockets.length && writeIdx < maxParticles; i++) {
      const r = rockets[i];
      if (r.delay > 0) continue;
      const i3 = writeIdx * 3;
      const i6 = writeIdx * 6;

      pPosArr[i3] = r.x;
      pPosArr[i3 + 1] = r.y;
      pPosArr[i3 + 2] = r.z;
      pColArr[i3] = 1.0;
      pColArr[i3 + 1] = 0.96;
      pColArr[i3 + 2] = 0.8;
      pSizeArr[writeIdx] = 1.75;
      pAlphaArr[writeIdx] = 1.0;

      const dtTail = 0.14;
      lPosArr[i6] = r.x;
      lPosArr[i6 + 1] = r.y;
      lPosArr[i6 + 2] = r.z;
      lColArr[i6] = 1.0;
      lColArr[i6 + 1] = 0.94;
      lColArr[i6 + 2] = 0.72;

      lPosArr[i6 + 3] = r.x - r.vx * dtTail;
      lPosArr[i6 + 4] = r.y - r.vy * dtTail;
      lPosArr[i6 + 5] = r.z - r.vz * dtTail;
      lColArr[i6 + 3] = 1.0 * 0.35;
      lColArr[i6 + 4] = 0.72 * 0.35;
      lColArr[i6 + 5] = 0.32 * 0.35;

      writeIdx += 1;
    }

    pointsGeometry.setDrawRange(0, writeIdx);
    streakGeometry.setDrawRange(0, writeIdx * 2);

    ptPos.needsUpdate = true;
    ptCol.needsUpdate = true;
    ptSize.needsUpdate = true;
    ptAlpha.needsUpdate = true;

    lnPos.needsUpdate = true;
    lnCol.needsUpdate = true;
  });

  return (
    <group>
      {/* Layer C: Volumetric sky-bloom flash halos */}
      {flashMaterials.map((mat, idx) => (
        <sprite
          key={`fw-flash-${idx}`}
          ref={(el) => {
            flashSpritesRef.current[idx] = el;
          }}
          material={mat}
          position={[0, -999, -4]}
          scale={[1, 1, 1]}
          frustumCulled={false}
        />
      ))}

      {/* Layer B: Luminous velocity-aligned motion streaks */}
      <lineSegments
        ref={linesRef}
        geometry={streakGeometry}
        material={streakMaterial}
        frustumCulled={false}
      />

      {/* Layer A: Hot-core custom shader glow sparks */}
      <points
        ref={pointsRef}
        geometry={pointsGeometry}
        material={pointsMaterial}
        frustumCulled={false}
      />
    </group>
  );
}
