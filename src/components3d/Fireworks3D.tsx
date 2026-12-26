import { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import { computeBackgroundLayout } from '@/utils/responsiveBackground';
import { createSeededRandom, createStarGlowTexture } from './backgroundTextures';

type BurstPattern = 'chrysanthemum' | 'willow' | 'halo' | 'strobe';

interface SparkParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  drag: number;
  gravity: number;
  r: number;
  g: number;
  b: number;
  life: number;
  maxLife: number;
  strobe?: boolean;
  strobePhase?: number;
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
  pattern: BurstPattern;
  primaryColor: THREE.Color;
  secondaryColor: THREE.Color;
}

const PATTERNS: BurstPattern[] = ['chrysanthemum', 'willow', 'halo', 'strobe'];

export function Fireworks3D() {
  const { size } = useThree();
  const layout = useMemo(() => computeBackgroundLayout(size.width, size.height), [size.width, size.height]);

  const pointsRef = useRef<THREE.Points>(null!);
  const isLowPerformance = useExperienceStore((state) => state.isLowPerformance);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);
  const currentScene = useExperienceStore((state) => state.currentScene);

  const maxParticles = isLowPerformance ? 550 : 1400;
  const particlesRef = useRef<SparkParticle[]>([]);
  const rocketsRef = useRef<Rocket[]>([]);
  const randRef = useRef<() => number>(createSeededRandom(20261202));
  const patternCursorRef = useRef(0);
  const spawnTimerRef = useRef(0.5);

  const particleTexture = useMemo(() => createStarGlowTexture(), []);

  const palette = useMemo(
    () => [
      new THREE.Color('#FDE047'), // Champagne Gold
      new THREE.Color('#F472B6'), // Rose Pink
      new THREE.Color('#7DD3FC'), // Sky Cyan
      new THREE.Color('#C4B5FD'), // Royal Lavender
      new THREE.Color('#FDBA74'), // Warm Peach
      new THREE.Color('#FFFFFF'), // Pure Starlight
    ],
    []
  );

  // Build reusable BufferGeometry (disposed cleanly on unmount/change)
  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(maxParticles * 3);
    const col = new Float32Array(maxParticles * 3);
    for (let i = 0; i < maxParticles; i++) {
      pos[i * 3 + 1] = -999;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return geo;
  }, [maxParticles]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    return () => {
      particleTexture.dispose();
    };
  }, [particleTexture]);

  // Clear stale rockets & sparks when leaving finale
  useEffect(() => {
    if (currentScene !== 'finale') {
      particlesRef.current = [];
      rocketsRef.current = [];
      spawnTimerRef.current = 0.5;
    }
  }, [currentScene]);

  const pushParticle = (p: SparkParticle) => {
    const list = particlesRef.current;
    if (list.length >= maxParticles) {
      list.shift();
    }
    list.push(p);
  };

  const detonateRocket = (rocket: Rocket) => {
    const rand = randRef.current;
    const { x: cx, y: cy, z: cz, pattern, primaryColor, secondaryColor } = rocket;
    audioManager.playFireworkSfx();

    // Brief radiant core flash burst
    for (let f = 0; f < 6; f++) {
      pushParticle({
        x: cx + (rand() - 0.5) * 0.12,
        y: cy + (rand() - 0.5) * 0.12,
        z: cz,
        vx: (rand() - 0.5) * 0.5,
        vy: (rand() - 0.5) * 0.5,
        vz: 0,
        drag: 0.85,
        gravity: 0,
        r: 1.0,
        g: 0.98,
        b: 0.92,
        life: 0,
        maxLife: 0.28 + rand() * 0.12,
      });
    }

    const scale = isLowPerformance ? 0.52 : 1.0;

    if (pattern === 'chrysanthemum') {
      const outerCount = Math.round(78 * scale);
      for (let i = 0; i < outerCount; i++) {
        const u = rand();
        const v = rand();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const speed = 3.4 + rand() * 1.1;
        pushParticle({
          x: cx,
          y: cy,
          z: cz,
          vx: speed * Math.sin(phi) * Math.cos(theta),
          vy: speed * Math.sin(phi) * Math.sin(theta),
          vz: speed * Math.cos(phi) * 0.35,
          drag: 0.955,
          gravity: 1.5,
          r: primaryColor.r,
          g: primaryColor.g,
          b: primaryColor.b,
          life: 0,
          maxLife: 1.15 + rand() * 0.45,
        });
      }
      const innerCount = Math.round(28 * scale);
      for (let i = 0; i < innerCount; i++) {
        const a = (i / innerCount) * Math.PI * 2;
        const speed = 1.9 + rand() * 0.35;
        pushParticle({
          x: cx,
          y: cy,
          z: cz,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          vz: (rand() - 0.5) * 0.4,
          drag: 0.94,
          gravity: 1.1,
          r: secondaryColor.r,
          g: secondaryColor.g,
          b: secondaryColor.b,
          life: 0,
          maxLife: 0.85 + rand() * 0.3,
        });
      }
    } else if (pattern === 'willow') {
      const count = Math.round(72 * scale);
      for (let i = 0; i < count; i++) {
        const u = rand();
        const v = rand();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const speed = 2.6 + rand() * 1.6;
        pushParticle({
          x: cx,
          y: cy,
          z: cz,
          vx: speed * Math.sin(phi) * Math.cos(theta),
          vy: speed * Math.sin(phi) * Math.sin(theta) + 0.5,
          vz: speed * Math.cos(phi) * 0.3,
          drag: 0.935,
          gravity: 2.35,
          r: 1.0,
          g: 0.82 + rand() * 0.14,
          b: 0.36 + rand() * 0.22,
          life: 0,
          maxLife: 1.85 + rand() * 0.75,
        });
      }
    } else if (pattern === 'halo') {
      const ringCount = Math.round(52 * scale);
      const tiltX = (rand() - 0.5) * 0.9;
      const tiltZ = (rand() - 0.5) * 0.7;
      const cosX = Math.cos(tiltX);
      const sinX = Math.sin(tiltX);
      const cosZ = Math.cos(tiltZ);
      const sinZ = Math.sin(tiltZ);

      for (let i = 0; i < ringCount; i++) {
        const a = (i / ringCount) * Math.PI * 2;
        const speed = 3.5 + rand() * 0.25;
        const lx = Math.cos(a) * speed;
        const ly = Math.sin(a) * speed * 0.45;
        const lz = Math.sin(a) * speed * 0.85;
        // Tilt ring in 3D space
        const ry = ly * cosX - lz * sinX;
        const rz = ly * sinX + lz * cosX;
        const fx = lx * cosZ - ry * sinZ;
        const fy = lx * sinZ + ry * cosZ;
        pushParticle({
          x: cx,
          y: cy,
          z: cz,
          vx: fx,
          vy: fy,
          vz: rz * 0.35,
          drag: 0.955,
          gravity: 1.0,
          r: primaryColor.r,
          g: primaryColor.g,
          b: primaryColor.b,
          life: 0,
          maxLife: 1.35 + rand() * 0.3,
        });
      }
      const coreCount = Math.round(28 * scale);
      for (let i = 0; i < coreCount; i++) {
        const u = rand();
        const v = rand();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const speed = 1.45 + rand() * 0.6;
        pushParticle({
          x: cx,
          y: cy,
          z: cz,
          vx: speed * Math.sin(phi) * Math.cos(theta),
          vy: speed * Math.sin(phi) * Math.sin(theta),
          vz: speed * Math.cos(phi) * 0.25,
          drag: 0.945,
          gravity: 0.9,
          r: secondaryColor.r,
          g: secondaryColor.g,
          b: secondaryColor.b,
          life: 0,
          maxLife: 1.15 + rand() * 0.35,
        });
      }
    } else {
      // Strobe Glitter Peony
      const count = Math.round(74 * scale);
      for (let i = 0; i < count; i++) {
        const u = rand();
        const v = rand();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        const speed = 2.8 + rand() * 1.6;
        const c = i % 3 === 0 ? secondaryColor : primaryColor;
        pushParticle({
          x: cx,
          y: cy,
          z: cz,
          vx: speed * Math.sin(phi) * Math.cos(theta),
          vy: speed * Math.sin(phi) * Math.sin(theta),
          vz: speed * Math.cos(phi) * 0.35,
          drag: 0.95,
          gravity: 1.4,
          r: c.r,
          g: c.g,
          b: c.b,
          life: 0,
          maxLife: 1.45 + rand() * 0.55,
          strobe: true,
          strobePhase: rand() * Math.PI * 2,
        });
      }
    }
  };

  useFrame((state, delta) => {
    if (currentScene !== 'finale') return;

    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;
    const rand = randRef.current;

    // Stage 1: Periodically launch a rising luminous comet rocket
    const spawnInterval = reducedMotion ? 2.4 : 1.15;
    spawnTimerRef.current += dt;
    if (spawnTimerRef.current >= spawnInterval) {
      spawnTimerRef.current = 0;
      const xRange = layout.isPortrait ? 4.4 * layout.xScale : 6.4;
      const startX = (rand() - 0.5) * 2 * xRange;
      const targetY = 1.4 + rand() * 2.9;
      const z = -2.2 - rand() * 4.3;
      const pIdx = Math.floor(rand() * palette.length);
      const sIdx = (pIdx + 1 + Math.floor(rand() * (palette.length - 1))) % palette.length;
      const pattern = PATTERNS[patternCursorRef.current % PATTERNS.length];
      patternCursorRef.current += 1;

      rocketsRef.current.push({
        x: startX,
        y: -3.4,
        z,
        vx: (rand() - 0.5) * 0.9,
        vy: reducedMotion ? 6.2 : 7.8 + rand() * 1.4,
        vz: 0,
        targetY,
        trailTimer: 0,
        pattern,
        primaryColor: palette[pIdx],
        secondaryColor: palette[sIdx],
      });
    }

    // Update rising rockets & emit champagne-gold comet trail sparks
    const rockets = rocketsRef.current;
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;
      r.vy -= 1.8 * dt;
      r.trailTimer += dt;

      if (r.trailTimer >= 0.03) {
        r.trailTimer = 0;
        pushParticle({
          x: r.x + (rand() - 0.5) * 0.06,
          y: r.y,
          z: r.z,
          vx: (rand() - 0.5) * 0.35,
          vy: -0.6 - rand() * 0.4,
          vz: 0,
          drag: 0.92,
          gravity: 0.9,
          r: 1.0,
          g: 0.88,
          b: 0.58,
          life: 0,
          maxLife: 0.32 + rand() * 0.16,
        });
      }

      if (r.y >= r.targetY || r.vy <= 0.8) {
        detonateRocket(r);
        rockets.splice(i, 1);
      }
    }

    // Update active burst sparks
    const active = particlesRef.current;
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
    }

    // Sync particle attributes directly on the mounted Points geometry
    if (pointsRef.current) {
      const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const colAttr = pointsRef.current.geometry.attributes.color as THREE.BufferAttribute;
      const posArr = posAttr.array as Float32Array;
      const colArr = colAttr.array as Float32Array;

      for (let i = 0; i < maxParticles; i++) {
        const i3 = i * 3;
        if (i < active.length) {
          const p = active[i];
          const progress = p.life / p.maxLife;
          let alpha = Math.pow(1 - progress, 1.35);
          if (p.strobe && progress > 0.65) {
            alpha *= 0.45 + 0.55 * Math.sin(time * 28 + (p.strobePhase ?? 0));
          }
          posArr[i3] = p.x;
          posArr[i3 + 1] = p.y;
          posArr[i3 + 2] = p.z;
          colArr[i3] = p.r * alpha;
          colArr[i3 + 1] = p.g * alpha;
          colArr[i3 + 2] = p.b * alpha;
        } else {
          posArr[i3] = 0;
          posArr[i3 + 1] = -999;
          posArr[i3 + 2] = 0;
          colArr[i3] = 0;
          colArr[i3 + 1] = 0;
          colArr[i3 + 2] = 0;
        }
      }

      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
    }
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        map={particleTexture}
        size={isLowPerformance ? 0.36 : 0.42}
        vertexColors
        transparent
        opacity={0.95}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}
