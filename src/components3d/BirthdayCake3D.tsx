import { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import { triggerBirthdayConfetti } from '@/components/effects/ConfettiBurst';
import { computeBackgroundLayout } from '@/utils/responsiveBackground';
import { createSeededRandom, createStarGlowTexture } from './backgroundTextures';

interface DripSpec {
  angle: number;
  length: number;
  radius: number;
}

interface SprinkleSpec {
  position: [number, number, number];
  scale: number;
}

interface CandleSpec {
  position: [number, number, number];
  height: number;
  waxColor: string;
  stripeColor: string;
}

interface SmokePuffState {
  active: boolean;
  age: number;
  duration: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  vx: number;
  vy: number;
  vz: number;
  phase: number;
  candleIndex: number;
}

const CANDLES: CandleSpec[] = [
  { position: [0, 1.74, 0.04], height: 0.82, waxColor: '#FFFDF8', stripeColor: '#E5BE62' },
  { position: [-0.3, 1.74, 0.14], height: 0.72, waxColor: '#BAE6FD', stripeColor: '#F3D27A' },
  { position: [0.3, 1.74, 0.14], height: 0.72, waxColor: '#FBCFE8', stripeColor: '#F3D27A' },
  { position: [-0.54, 1.74, -0.04], height: 0.64, waxColor: '#DDD6FE', stripeColor: '#E5BE62' },
  { position: [0.54, 1.74, -0.04], height: 0.64, waxColor: '#FEF08A', stripeColor: '#D9A441' },
];

const MACARON_COLORS = ['#C4B5FD', '#F9A8D4', '#FDE68A', '#BAE6FD'];

const BALLOON_SPECS: Array<{
  baseX: number;
  baseY: number;
  baseZ: number;
  color: string;
  emissive: string;
  scale: number;
  phase: number;
  tiltZ: number;
}> = [
  { baseX: -2.95, baseY: 1.75, baseZ: -0.75, color: '#F472B6', emissive: '#9D174D', scale: 0.96, phase: 0.2, tiltZ: 0.12 },
  { baseX: 2.95, baseY: 2.05, baseZ: -0.55, color: '#F5C451', emissive: '#92400E', scale: 1.04, phase: 1.4, tiltZ: -0.1 },
  { baseX: -2.28, baseY: 2.95, baseZ: -1.45, color: '#A78BFA', emissive: '#5B21B6', scale: 0.88, phase: 2.6, tiltZ: 0.08 },
  { baseX: 2.28, baseY: 3.1, baseZ: -1.25, color: '#60A5FA', emissive: '#1D4ED8', scale: 0.84, phase: 3.8, tiltZ: -0.12 },
];

const HALO_STARS: Array<{ pos: [number, number, number]; scale: number }> = [
  { pos: [-0.52, 0.44, 0.02], scale: 0.075 },
  { pos: [0, 0.68, 0.02], scale: 0.095 },
  { pos: [0.52, 0.44, 0.02], scale: 0.075 },
];

function createStripeTexture(baseColor: string, stripeColor: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = stripeColor;
    ctx.lineWidth = 10;
    for (let i = -128; i < 256; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildDrips(count: number, seed: number, minLen: number, maxLen: number, minR: number, maxR: number): DripSpec[] {
  const rand = createSeededRandom(seed);
  const drips: DripSpec[] = [];
  for (let i = 0; i < count; i++) {
    const jitter = (rand() - 0.5) * ((Math.PI * 2) / count) * 0.45;
    drips.push({
      angle: (i / count) * Math.PI * 2 + jitter,
      length: minLen + rand() * (maxLen - minLen),
      radius: minR + rand() * (maxR - minR),
    });
  }
  return drips;
}

function buildInitialSmokeState(): SmokePuffState[] {
  const rand = createSeededRandom(90210);
  const puffs: SmokePuffState[] = [];
  for (let i = 0; i < 15; i++) {
    const candleIndex = i % CANDLES.length;
    const candle = CANDLES[candleIndex];
    puffs.push({
      active: false,
      age: 0,
      duration: 2.6 + rand() * 0.9,
      baseX: candle.position[0],
      baseY: candle.position[1] + candle.height + 0.14,
      baseZ: candle.position[2],
      vx: (rand() - 0.5) * 0.16,
      vy: 0.55 + rand() * 0.35,
      vz: (rand() - 0.5) * 0.16,
      phase: rand() * Math.PI * 2,
      candleIndex,
    });
  }
  return puffs;
}

export function BirthdayCake3D() {
  const { size } = useThree();
  const layout = useMemo(() => computeBackgroundLayout(size.width, size.height), [size.width, size.height]);

  const cakeGroupRef = useRef<THREE.Group>(null!);
  const flameGroupRefs = useRef<Array<THREE.Group | null>>([]);
  const flameLightRef = useRef<THREE.PointLight>(null!);
  const balloonRefs = useRef<Array<THREE.Group | null>>([]);
  const sparklesRef = useRef<THREE.Points>(null!);
  const smokeRefs = useRef<Array<THREE.Mesh | null>>([]);
  const smokeStatesRef = useRef<SmokePuffState[]>(buildInitialSmokeState());
  const scratchScaleRef = useRef(new THREE.Vector3(1, 1, 1));

  const candleBlown = useExperienceStore((state) => state.candleBlown);
  const setCandleBlown = useExperienceStore((state) => state.setCandleBlown);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);
  const prevCandleBlownRef = useRef(candleBlown);

  // Trigger rising smoke wisps when candles transition from lit -> blown
  useEffect(() => {
    if (!prevCandleBlownRef.current && candleBlown) {
      const rand = createSeededRandom(202612 + Math.floor(performance.now()));
      smokeStatesRef.current.forEach((puff, idx) => {
        const candle = CANDLES[puff.candleIndex];
        puff.active = true;
        puff.age = -((idx % 3) * 0.14);
        puff.duration = 2.5 + rand() * 0.9;
        puff.baseX = candle.position[0];
        puff.baseY = candle.position[1] + candle.height + 0.14;
        puff.baseZ = candle.position[2];
        puff.vx = (rand() - 0.5) * 0.16;
        puff.vy = 0.58 + rand() * 0.34;
        puff.vz = (rand() - 0.5) * 0.16;
        puff.phase = rand() * Math.PI * 2;
      });
    } else if (!candleBlown) {
      smokeStatesRef.current.forEach((puff) => {
        puff.active = false;
      });
    }
    prevCandleBlownRef.current = candleBlown;
  }, [candleBlown]);

  // Restore cursor on unmount
  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  // Shared custom geometries
  const geometries = useMemo(() => {
    // Sculpted porcelain pedestal stem
    const pedestalPoints = [
      new THREE.Vector2(0.0, -2.18),
      new THREE.Vector2(1.08, -2.18),
      new THREE.Vector2(1.04, -2.08),
      new THREE.Vector2(0.84, -2.02),
      new THREE.Vector2(0.56, -1.86),
      new THREE.Vector2(0.42, -1.68),
      new THREE.Vector2(0.52, -1.56),
      new THREE.Vector2(0.42, -1.42),
      new THREE.Vector2(0.58, -1.28),
      new THREE.Vector2(0.0, -1.28),
    ];
    const pedestal = new THREE.LatheGeometry(pedestalPoints, 48);

    // Sculpted strawberry profile
    const berryPoints = [
      new THREE.Vector2(0.001, -0.14),
      new THREE.Vector2(0.055, -0.11),
      new THREE.Vector2(0.11, -0.02),
      new THREE.Vector2(0.12, 0.06),
      new THREE.Vector2(0.085, 0.125),
      new THREE.Vector2(0.001, 0.135),
    ];
    const strawberry = new THREE.LatheGeometry(berryPoints, 20);

    // Layered teardrop flame profile
    const flamePoints = [
      new THREE.Vector2(0.001, 0),
      new THREE.Vector2(0.048, 0.03),
      new THREE.Vector2(0.064, 0.09),
      new THREE.Vector2(0.052, 0.16),
      new THREE.Vector2(0.026, 0.24),
      new THREE.Vector2(0.001, 0.31),
    ];
    const flame = new THREE.LatheGeometry(flamePoints, 20);

    // Pear / teardrop balloon profile
    const balloonPoints = [
      new THREE.Vector2(0.001, -0.68),
      new THREE.Vector2(0.08, -0.66),
      new THREE.Vector2(0.24, -0.48),
      new THREE.Vector2(0.46, -0.2),
      new THREE.Vector2(0.56, 0.12),
      new THREE.Vector2(0.52, 0.42),
      new THREE.Vector2(0.32, 0.64),
      new THREE.Vector2(0.001, 0.72),
    ];
    const balloon = new THREE.LatheGeometry(balloonPoints, 32);

    // Curved wavy ribbon hanging below balloon knot
    const ribbonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.74, 0),
      new THREE.Vector3(0.09, -1.08, 0.06),
      new THREE.Vector3(-0.08, -1.46, -0.05),
      new THREE.Vector3(0.06, -1.86, 0.04),
      new THREE.Vector3(-0.04, -2.24, 0),
    ]);
    const ribbon = new THREE.TubeGeometry(ribbonCurve, 28, 0.011, 6, false);

    // Ambient golden sparkle points
    const rand = createSeededRandom(442026);
    const sparkleCount = 36;
    const sparklePos = new Float32Array(sparkleCount * 3);
    const sparkleColors = new Float32Array(sparkleCount * 3);
    const palette = [
      new THREE.Color('#FDE68A'),
      new THREE.Color('#FBCFE8'),
      new THREE.Color('#FFFFFF'),
      new THREE.Color('#DDD6FE'),
    ];
    for (let i = 0; i < sparkleCount; i++) {
      const r = 1.95 + rand() * 1.15;
      const theta = rand() * Math.PI * 2;
      sparklePos[i * 3] = Math.cos(theta) * r;
      sparklePos[i * 3 + 1] = -0.5 + rand() * 3.4;
      sparklePos[i * 3 + 2] = Math.sin(theta) * r;
      const c = palette[Math.floor(rand() * palette.length)];
      sparkleColors[i * 3] = c.r;
      sparkleColors[i * 3 + 1] = c.g;
      sparkleColors[i * 3 + 2] = c.b;
    }
    const sparkles = new THREE.BufferGeometry();
    sparkles.setAttribute('position', new THREE.BufferAttribute(sparklePos, 3));
    sparkles.setAttribute('color', new THREE.BufferAttribute(sparkleColors, 3));

    return { pedestal, strawberry, flame, balloon, ribbon, sparkles };
  }, []);

  // Procedural textures for candle stripes & ambient sparkles
  const textures = useMemo(() => {
    const sparkleGlow = createStarGlowTexture();
    const candleTextures = CANDLES.map((c) => createStripeTexture(c.waxColor, c.stripeColor));
    return { sparkleGlow, candleTextures };
  }, []);

  useEffect(() => {
    return () => {
      geometries.pedestal.dispose();
      geometries.strawberry.dispose();
      geometries.flame.dispose();
      geometries.balloon.dispose();
      geometries.ribbon.dispose();
      geometries.sparkles.dispose();
      textures.sparkleGlow.dispose();
      textures.candleTextures.forEach((tex) => tex.dispose());
    };
  }, [geometries, textures]);

  // Deterministic decorative layouts
  const decor = useMemo(() => {
    const tier1Drips = buildDrips(26, 101, 0.16, 0.52, 0.055, 0.088);
    const tier2Drips = buildDrips(20, 202, 0.14, 0.42, 0.05, 0.078);
    const tier3Drips = buildDrips(14, 303, 0.11, 0.3, 0.045, 0.068);

    const tier1Shells = Array.from({ length: 36 }, (_, i) => (i / 36) * Math.PI * 2);
    const tier2Pearls = Array.from({ length: 28 }, (_, i) => (i / 28) * Math.PI * 2);
    const tier3Pearls = Array.from({ length: 20 }, (_, i) => (i / 20) * Math.PI * 2);

    const macarons = Array.from({ length: 8 }, (_, i) => ({
      angle: (i / 8) * Math.PI * 2 + 0.15,
      color: MACARON_COLORS[i % MACARON_COLORS.length],
    }));

    const tier2TopAngles = Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2);
    const tier3CrownAngles = Array.from({ length: 10 }, (_, i) => (i / 10) * Math.PI * 2);

    const rand = createSeededRandom(5505);
    const tier2Dragees: SprinkleSpec[] = Array.from({ length: 24 }, () => {
      const a = rand() * Math.PI * 2;
      const y = 0.08 + rand() * 0.56;
      return {
        position: [Math.cos(a) * 1.495, y, Math.sin(a) * 1.495],
        scale: 0.85 + rand() * 0.45,
      };
    });

    return {
      tier1Drips,
      tier2Drips,
      tier3Drips,
      tier1Shells,
      tier2Pearls,
      tier3Pearls,
      macarons,
      tier2TopAngles,
      tier3CrownAngles,
      tier2Dragees,
    };
  }, []);

  // Frame animation loop
  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const clampedDelta = Math.min(delta, 0.05);

    if (cakeGroupRef.current && !reducedMotion) {
      cakeGroupRef.current.rotation.y += clampedDelta * 0.24;
    }

    if (sparklesRef.current && !reducedMotion) {
      sparklesRef.current.rotation.y -= clampedDelta * 0.14;
      sparklesRef.current.position.y = Math.sin(time * 0.9) * 0.08;
    }

    // Gently floating teardrop balloons
    balloonRefs.current.forEach((group, idx) => {
      if (!group) return;
      const spec = BALLOON_SPECS[idx];
      if (!reducedMotion) {
        group.position.y = spec.baseY + Math.sin(time * 1.15 + spec.phase) * 0.18;
        group.rotation.z = spec.tiltZ + Math.sin(time * 0.9 + spec.phase) * 0.06;
        group.rotation.x = Math.cos(time * 0.7 + spec.phase) * 0.03;
      }
    });

    // Multi-layered candle flames
    const scratch = scratchScaleRef.current;
    flameGroupRefs.current.forEach((group, idx) => {
      if (!group) return;
      if (candleBlown) {
        scratch.set(0.001, 0.001, 0.001);
        group.scale.lerp(scratch, 0.18);
      } else {
        const flicker = Math.sin(time * 14 + idx * 1.7) * 0.09 + Math.cos(time * 23 + idx) * 0.04;
        const base = idx === 0 ? 1.08 : idx <= 2 ? 0.96 : 0.88;
        scratch.set(base * (1 + flicker * 0.65), base * (1.06 + flicker * 1.25), base * (1 + flicker * 0.65));
        group.scale.lerp(scratch, 0.22);
        group.rotation.z = Math.sin(time * 7.5 + idx * 2.1) * 0.07;
      }
    });

    // Dynamic warm flame point light
    if (flameLightRef.current) {
      if (candleBlown) {
        flameLightRef.current.intensity = THREE.MathUtils.lerp(flameLightRef.current.intensity, 0, 0.14);
      } else {
        flameLightRef.current.intensity = 2.6 + Math.sin(time * 16) * 0.28 + Math.cos(time * 27) * 0.12;
      }
    }

    // Rising smoke wisps after blow-out
    const states = smokeStatesRef.current;
    states.forEach((puff, idx) => {
      const mesh = smokeRefs.current[idx];
      if (!mesh) return;
      if (!puff.active) {
        mesh.visible = false;
        return;
      }
      puff.age += clampedDelta;
      if (puff.age < 0) {
        mesh.visible = false;
        return;
      }
      const t = puff.age / puff.duration;
      if (t >= 1) {
        puff.active = false;
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      const sway = Math.sin(puff.age * 2.6 + puff.phase) * 0.12 * t;
      mesh.position.set(
        puff.baseX + puff.vx * puff.age + sway,
        puff.baseY + puff.vy * puff.age,
        puff.baseZ + puff.vz * puff.age + Math.cos(puff.age * 2.1 + puff.phase) * 0.08 * t
      );
      const s = 0.06 + t * 0.22;
      mesh.scale.set(s, s * 1.15, s);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.sin(t * Math.PI) * 0.34 * (1 - t * 0.45);
    });
  });

  const handleCandleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!candleBlown) {
      audioManager.playBlowCandleSfx();
      triggerBirthdayConfetti();
      setCandleBlown(true);
    } else {
      audioManager.playButtonSfx();
      setCandleBlown(false);
    }
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = () => {
    document.body.style.cursor = 'auto';
  };

  const cakeScale = layout.isPortrait ? Math.max(0.76, layout.objScale * 1.02) : 1.0;
  const cakeOffsetY = layout.isPortrait ? -0.55 : -0.7;

  return (
    <group position={[0, cakeOffsetY, 0]} scale={cakeScale}>
      {/* Balanced local studio lighting for rich porcelain & mirror glaze highlights */}
      <directionalLight position={[4, 6, 5]} intensity={1.35} color="#FFF5E6" />
      <pointLight position={[-4, 3, -4]} intensity={1.8} color="#C4B5FD" distance={14} />
      <pointLight position={[0, -2.5, 4]} intensity={0.75} color="#FBCFE8" distance={10} />

      {/* Central Rotating Cake Assembly */}
      <group
        ref={cakeGroupRef}
        onClick={handleCandleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        {/* === PORCELAIN & BRUSHED-GOLD PEDESTAL CAKE STAND === */}
        <group>
          <mesh position={[0, -1.25, 0]} receiveShadow>
            <cylinderGeometry args={[2.52, 2.38, 0.14, 56]} />
            <meshStandardMaterial color="#FBF7F0" roughness={0.22} metalness={0.08} />
          </mesh>
          <mesh position={[0, -1.19, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.46, 0.055, 16, 64]} />
            <meshStandardMaterial color="#FBF7F0" roughness={0.2} metalness={0.08} />
          </mesh>
          <mesh position={[0, -1.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[2.5, 0.025, 12, 64]} />
            <meshStandardMaterial color="#E6BD63" roughness={0.22} metalness={0.82} />
          </mesh>
          <mesh geometry={geometries.pedestal}>
            <meshStandardMaterial color="#FBF7F0" roughness={0.22} metalness={0.08} />
          </mesh>
          {/* Gold waist & foot collar rings */}
          <mesh position={[0, -1.68, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.43, 0.028, 12, 40]} />
            <meshStandardMaterial color="#E6BD63" roughness={0.2} metalness={0.85} />
          </mesh>
          <mesh position={[0, -2.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1.05, 0.028, 12, 48]} />
            <meshStandardMaterial color="#E6BD63" roughness={0.22} metalness={0.84} />
          </mesh>
        </group>

        {/* === TIER 1: PEARL-IVORY BUTTERCREAM + ROSE-BERRY MIRROR GLAZE === */}
        <group>
          <mesh position={[0, -0.62, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[2.08, 2.08, 1.12, 56]} />
            <meshStandardMaterial color="#FAF1E6" roughness={0.42} metalness={0.04} />
          </mesh>
          {/* Gold satin base ribbon */}
          <mesh position={[0, -1.04, 0]}>
            <cylinderGeometry args={[2.1, 2.1, 0.11, 56]} />
            <meshStandardMaterial color="#E4BA5E" roughness={0.24} metalness={0.78} />
          </mesh>
          {/* Piped whipped-cream shell border */}
          {decor.tier1Shells.map((angle, idx) => (
            <mesh
              key={`t1-shell-${idx}`}
              position={[Math.cos(angle) * 2.12, -1.13, Math.sin(angle) * 2.12]}
              rotation={[0, -angle, 0.35]}
              scale={[1.25, 0.78, 0.92]}
            >
              <sphereGeometry args={[0.095, 12, 12]} />
              <meshStandardMaterial color="#FFFBF5" roughness={0.38} metalness={0.02} />
            </mesh>
          ))}
          {/* Glossy rose-berry mirror glaze cap */}
          <mesh position={[0, -0.04, 0]}>
            <cylinderGeometry args={[2.11, 2.11, 0.09, 56]} />
            <meshStandardMaterial color="#EC82B4" roughness={0.18} metalness={0.12} />
          </mesh>
          {/* Organic rose glaze drips */}
          {decor.tier1Drips.map((drip, idx) => {
            const x = Math.cos(drip.angle) * 2.09;
            const z = Math.sin(drip.angle) * 2.09;
            return (
              <group key={`t1-drip-${idx}`} position={[x, -0.06, z]}>
                <mesh position={[0, -drip.length / 2, 0]}>
                  <cylinderGeometry args={[drip.radius * 0.85, drip.radius * 0.65, drip.length, 10]} />
                  <meshStandardMaterial color="#EC82B4" roughness={0.18} metalness={0.12} />
                </mesh>
                <mesh position={[0, -drip.length, 0]}>
                  <sphereGeometry args={[drip.radius, 10, 10]} />
                  <meshStandardMaterial color="#EC82B4" roughness={0.16} metalness={0.12} />
                </mesh>
              </group>
            );
          })}
          {/* 8 Pastel Macarons around Tier 1 rim */}
          {decor.macarons.map((mac, idx) => (
            <group
              key={`macaron-${idx}`}
              position={[Math.cos(mac.angle) * 1.78, 0.12, Math.sin(mac.angle) * 1.78]}
              rotation={[0.28, -mac.angle + Math.PI / 2, 0.18]}
            >
              <mesh position={[0, 0.055, 0]} scale={[1, 0.48, 1]}>
                <sphereGeometry args={[0.16, 16, 14]} />
                <meshStandardMaterial color={mac.color} roughness={0.34} metalness={0.05} />
              </mesh>
              <mesh position={[0, 0, 0]}>
                <cylinderGeometry args={[0.145, 0.145, 0.05, 16]} />
                <meshStandardMaterial color="#FFF9EE" roughness={0.45} />
              </mesh>
              <mesh position={[0, -0.055, 0]} scale={[1, 0.48, 1]}>
                <sphereGeometry args={[0.16, 16, 14]} />
                <meshStandardMaterial color={mac.color} roughness={0.34} metalness={0.05} />
              </mesh>
            </group>
          ))}
        </group>

        {/* === TIER 2: COSMIC-LAVENDER VELVET + WHITE CHOCOLATE GLAZE === */}
        <group>
          <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[1.48, 1.48, 0.96, 48]} />
            <meshStandardMaterial color="#B8A3FA" roughness={0.38} metalness={0.08} />
          </mesh>
          {/* Gold base ribbon */}
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[1.5, 1.5, 0.085, 48]} />
            <meshStandardMaterial color="#E4BA5E" roughness={0.22} metalness={0.8} />
          </mesh>
          {/* Piped cream pearls along seam */}
          {decor.tier2Pearls.map((angle, idx) => (
            <mesh
              key={`t2-pearl-${idx}`}
              position={[Math.cos(angle) * 1.52, 0.02, Math.sin(angle) * 1.52]}
            >
              <sphereGeometry args={[0.068, 12, 12]} />
              <meshStandardMaterial color="#FFFBF5" roughness={0.34} />
            </mesh>
          ))}
          {/* Metallic gold sugar dragées */}
          {decor.tier2Dragees.map((spec, idx) => (
            <mesh key={`dragee-${idx}`} position={spec.position} scale={spec.scale}>
              <sphereGeometry args={[0.038, 10, 10]} />
              <meshStandardMaterial color="#F5CB64" roughness={0.18} metalness={0.86} />
            </mesh>
          ))}
          {/* Glossy champagne-vanilla glaze cap */}
          <mesh position={[0, 0.93, 0]}>
            <cylinderGeometry args={[1.51, 1.51, 0.08, 48]} />
            <meshStandardMaterial color="#FFF6E8" roughness={0.16} metalness={0.08} />
          </mesh>
          {/* Vanilla glaze drips */}
          {decor.tier2Drips.map((drip, idx) => {
            const x = Math.cos(drip.angle) * 1.49;
            const z = Math.sin(drip.angle) * 1.49;
            return (
              <group key={`t2-drip-${idx}`} position={[x, 0.91, z]}>
                <mesh position={[0, -drip.length / 2, 0]}>
                  <cylinderGeometry args={[drip.radius * 0.85, drip.radius * 0.62, drip.length, 10]} />
                  <meshStandardMaterial color="#FFF6E8" roughness={0.16} metalness={0.08} />
                </mesh>
                <mesh position={[0, -drip.length, 0]}>
                  <sphereGeometry args={[drip.radius, 10, 10]} />
                  <meshStandardMaterial color="#FFF6E8" roughness={0.15} metalness={0.08} />
                </mesh>
              </group>
            );
          })}
          {/* Alternating fresh strawberries & whipped-cream rosettes */}
          {decor.tier2TopAngles.map((angle, idx) => {
            const x = Math.cos(angle) * 1.24;
            const z = Math.sin(angle) * 1.24;
            if (idx % 2 === 0) {
              return (
                <group key={`berry-${idx}`} position={[x, 1.07, z]} rotation={[0.25, -angle, 0.12]}>
                  <mesh geometry={geometries.strawberry} rotation={[Math.PI, 0, 0]}>
                    <meshStandardMaterial color="#E11D48" roughness={0.22} metalness={0.08} />
                  </mesh>
                  <mesh position={[0, -0.1, 0]}>
                    <cylinderGeometry args={[0.095, 0.03, 0.035, 6]} />
                    <meshStandardMaterial color="#15803D" roughness={0.55} />
                  </mesh>
                </group>
              );
            }
            return (
              <group key={`t2-rosette-${idx}`} position={[x, 1.01, z]}>
                <mesh scale={[1, 0.68, 1]}>
                  <sphereGeometry args={[0.11, 12, 12]} />
                  <meshStandardMaterial color="#FFFBF5" roughness={0.42} />
                </mesh>
                <mesh position={[0, 0.08, 0]} scale={[1, 0.85, 1]}>
                  <sphereGeometry args={[0.068, 10, 10]} />
                  <meshStandardMaterial color="#FFFBF5" roughness={0.42} />
                </mesh>
                <mesh position={[0, 0.14, 0]}>
                  <sphereGeometry args={[0.028, 8, 8]} />
                  <meshStandardMaterial color="#F5CB64" roughness={0.18} metalness={0.86} />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* === TIER 3: BLUSH-ROSE VELVET + IVORY-GOLD GLAZE === */}
        <group>
          <mesh position={[0, 1.32, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.96, 0.96, 0.8, 44]} />
            <meshStandardMaterial color="#F49AC2" roughness={0.36} metalness={0.08} />
          </mesh>
          {/* Gold base trim */}
          <mesh position={[0, 0.98, 0]}>
            <cylinderGeometry args={[0.98, 0.98, 0.065, 44]} />
            <meshStandardMaterial color="#E4BA5E" roughness={0.22} metalness={0.82} />
          </mesh>
          {/* Seam pearls */}
          {decor.tier3Pearls.map((angle, idx) => (
            <mesh
              key={`t3-pearl-${idx}`}
              position={[Math.cos(angle) * 1.0, 0.95, Math.sin(angle) * 1.0]}
            >
              <sphereGeometry args={[0.056, 10, 10]} />
              <meshStandardMaterial color="#FFFBF5" roughness={0.32} />
            </mesh>
          ))}
          {/* Glossy ivory-gold glaze cap */}
          <mesh position={[0, 1.72, 0]}>
            <cylinderGeometry args={[0.99, 0.99, 0.07, 44]} />
            <meshStandardMaterial color="#FFF8EC" roughness={0.16} metalness={0.1} />
          </mesh>
          {/* Delicate top drips */}
          {decor.tier3Drips.map((drip, idx) => {
            const x = Math.cos(drip.angle) * 0.97;
            const z = Math.sin(drip.angle) * 0.97;
            return (
              <group key={`t3-drip-${idx}`} position={[x, 1.7, z]}>
                <mesh position={[0, -drip.length / 2, 0]}>
                  <cylinderGeometry args={[drip.radius * 0.82, drip.radius * 0.62, drip.length, 10]} />
                  <meshStandardMaterial color="#FFF8EC" roughness={0.16} metalness={0.1} />
                </mesh>
                <mesh position={[0, -drip.length, 0]}>
                  <sphereGeometry args={[drip.radius, 10, 10]} />
                  <meshStandardMaterial color="#FFF8EC" roughness={0.15} metalness={0.1} />
                </mesh>
              </group>
            );
          })}
          {/* Crown ring of swirled rosettes & gold pearls */}
          {decor.tier3CrownAngles.map((angle, idx) => {
            const x = Math.cos(angle) * 0.82;
            const z = Math.sin(angle) * 0.82;
            return (
              <group key={`crown-${idx}`} position={[x, 1.78, z]}>
                <mesh scale={[1, 0.72, 1]}>
                  <sphereGeometry args={[0.088, 12, 12]} />
                  <meshStandardMaterial color="#FFFDF8" roughness={0.4} />
                </mesh>
                <mesh position={[0, 0.07, 0]}>
                  <sphereGeometry args={[0.048, 10, 10]} />
                  <meshStandardMaterial color="#FFFDF8" roughness={0.4} />
                </mesh>
                <mesh position={[0, 0.115, 0]}>
                  <sphereGeometry args={[0.024, 8, 8]} />
                  <meshStandardMaterial color="#F3CA62" roughness={0.18} metalness={0.86} />
                </mesh>
              </group>
            );
          })}
        </group>

        {/* === BRUSHED-GOLD CELESTIAL HALO ARCH TOPPER === */}
        <group position={[0, 2.08, -0.34]}>
          <mesh rotation={[0, 0, -Math.PI * 0.075]}>
            <torusGeometry args={[0.68, 0.024, 12, 48, Math.PI * 1.15]} />
            <meshStandardMaterial
              color="#F3CA62"
              roughness={0.18}
              metalness={0.88}
              emissive="#926710"
              emissiveIntensity={0.25}
            />
          </mesh>
          {HALO_STARS.map((star, idx) => (
            <mesh key={`halo-star-${idx}`} position={star.pos} rotation={[0, 0, Math.PI / 4]}>
              <octahedronGeometry args={[star.scale, 0]} />
              <meshStandardMaterial
                color="#FDE68A"
                emissive="#D99B26"
                emissiveIntensity={0.55}
                roughness={0.16}
                metalness={0.88}
              />
            </mesh>
          ))}
        </group>

        {/* === 5 PASTEL SPIRAL CANDLES WITH LAYERED TEARDROP FLAMES === */}
        {CANDLES.map((candle, idx) => (
          <group key={`candle-${idx}`} position={candle.position}>
            {/* Brushed-gold holder cup */}
            <mesh position={[0, 0.035, 0]}>
              <cylinderGeometry args={[0.072, 0.056, 0.07, 16]} />
              <meshStandardMaterial color="#E6BD63" roughness={0.22} metalness={0.85} />
            </mesh>
            {/* Helical striped wax body */}
            <mesh position={[0, candle.height / 2 + 0.04, 0]}>
              <cylinderGeometry args={[0.048, 0.052, candle.height, 20]} />
              <meshStandardMaterial
                map={textures.candleTextures[idx]}
                roughness={0.28}
                metalness={0.04}
              />
            </mesh>
            {/* Dark cotton wick */}
            <mesh position={[0, candle.height + 0.075, 0]}>
              <cylinderGeometry args={[0.01, 0.01, 0.1, 8]} />
              <meshBasicMaterial color="#1E293B" />
            </mesh>
            {/* Multi-layered teardrop flame */}
            <group
              ref={(el) => {
                flameGroupRefs.current[idx] = el;
              }}
              position={[0, candle.height + 0.1, 0]}
            >
              {/* Outer amber flame */}
              <mesh geometry={geometries.flame}>
                <meshStandardMaterial
                  color="#FF9F1C"
                  emissive="#FF6B00"
                  emissiveIntensity={2.4}
                  transparent
                  opacity={0.92}
                />
              </mesh>
              {/* Inner white-gold core */}
              <mesh geometry={geometries.flame} position={[0, 0.025, 0]} scale={[0.55, 0.55, 0.55]}>
                <meshStandardMaterial
                  color="#FFFDF0"
                  emissive="#FFE58F"
                  emissiveIntensity={3.2}
                />
              </mesh>
              {/* Soft additive glow halo */}
              <mesh position={[0, 0.13, 0]}>
                <sphereGeometry args={[0.16, 12, 12]} />
                <meshBasicMaterial
                  color="#FFB703"
                  transparent
                  opacity={0.28}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            </group>
          </group>
        ))}

        {/* Rising smoke wisps triggered when candles are blown out */}
        {Array.from({ length: 15 }, (_, idx) => (
          <mesh
            key={`smoke-${idx}`}
            ref={(el) => {
              smokeRefs.current[idx] = el;
            }}
            visible={false}
          >
            <sphereGeometry args={[0.5, 10, 10]} />
            <meshBasicMaterial color="#E2E8F0" transparent opacity={0} depthWrite={false} />
          </mesh>
        ))}

        {/* Dynamic warm flame illumination */}
        <pointLight
          ref={flameLightRef}
          position={[0, 2.95, 0.15]}
          color="#FFAE42"
          intensity={2.8}
          distance={8}
        />
      </group>

      {/* === AMBIENT ORBITING GOLDEN SPARKLES === */}
      <points ref={sparklesRef} geometry={geometries.sparkles}>
        <pointsMaterial
          map={textures.sparkleGlow}
          size={0.18}
          vertexColors
          transparent
          opacity={0.9}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {/* === TEARDROP METALLIC BALLOONS WITH WAVY RIBBONS === */}
      {BALLOON_SPECS.map((balloon, idx) => (
        <group
          key={`balloon-${idx}`}
          ref={(el) => {
            balloonRefs.current[idx] = el;
          }}
          position={[balloon.baseX * layout.xScale, balloon.baseY, balloon.baseZ]}
          scale={balloon.scale}
        >
          <mesh geometry={geometries.balloon}>
            <meshStandardMaterial
              color={balloon.color}
              emissive={balloon.emissive}
              emissiveIntensity={0.16}
              roughness={0.16}
              metalness={0.62}
            />
          </mesh>
          {/* Balloon tie knot */}
          <mesh position={[0, -0.71, 0]}>
            <coneGeometry args={[0.075, 0.11, 14]} />
            <meshStandardMaterial color={balloon.color} roughness={0.28} metalness={0.5} />
          </mesh>
          {/* Curved wavy ribbon */}
          <mesh geometry={geometries.ribbon}>
            <meshStandardMaterial color="#F8F1E5" roughness={0.35} metalness={0.25} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
