import { useRef, useMemo, useEffect } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { audioManager } from '@/utils/audioManager';
import { triggerGiftSparkles } from '@/components/effects/ConfettiBurst';
import { computeBackgroundLayout } from '@/utils/responsiveBackground';
import { createSeededRandom, createStarGlowTexture } from './backgroundTextures';

const CORNER_OFFSETS: Array<[number, number]> = [
  [-1.08, -1.08],
  [1.08, -1.08],
  [-1.08, 1.08],
  [1.08, 1.08],
];

function createBowLoopGeometry(direction: number, angleY: number, scale: number): THREE.TubeGeometry {
  const cos = Math.cos(angleY);
  const sin = Math.sin(angleY);
  const rot = (x: number, y: number, z: number) =>
    new THREE.Vector3(
      (x * cos - z * sin) * scale,
      y * scale,
      (x * sin + z * cos) * scale
    );

  const curve = new THREE.CatmullRomCurve3(
    [
      rot(0.05 * direction, 0.04, 0),
      rot(0.32 * direction, 0.34, 0.08),
      rot(0.76 * direction, 0.38, 0.04),
      rot(0.84 * direction, 0.14, -0.04),
      rot(0.56 * direction, 0.02, -0.06),
      rot(0.06 * direction, 0.03, 0),
    ],
    false
  );

  return new THREE.TubeGeometry(curve, 26, 0.062 * scale, 10, false);
}

function createRibbonTailGeometry(direction: number): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08 * direction, 0.02, 0.06),
    new THREE.Vector3(0.34 * direction, 0.06, 0.42),
    new THREE.Vector3(0.54 * direction, 0.01, 0.88),
    new THREE.Vector3(0.68 * direction, -0.14, 1.24),
    new THREE.Vector3(0.82 * direction, -0.36, 1.32),
  ]);
  return new THREE.TubeGeometry(curve, 26, 0.044, 8, false);
}

export function GiftBox3D() {
  const { size } = useThree();
  const layout = useMemo(() => computeBackgroundLayout(size.width, size.height), [size.width, size.height]);

  const boxGroupRef = useRef<THREE.Group>(null!);
  const lidGroupRef = useRef<THREE.Group>(null!);
  const insideLightRef = useRef<THREE.PointLight>(null!);
  const beamRef = useRef<THREE.Mesh>(null!);
  const surpriseGroupRef = useRef<THREE.Group>(null!);
  const outerRingRef = useRef<THREE.Mesh>(null!);
  const innerRingRef = useRef<THREE.Mesh>(null!);
  const crystalRef = useRef<THREE.Mesh>(null!);
  const sparklesRef = useRef<THREE.Points>(null!);
  const scratchScaleRef = useRef(new THREE.Vector3(1, 1, 1));

  const giftOpened = useExperienceStore((state) => state.giftOpened);
  const setGiftOpened = useExperienceStore((state) => state.setGiftOpened);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);

  // Restore cursor on unmount
  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  // Memoized sculpted bow loops, ribbon tails & orbiting stardust points
  const geometries = useMemo(() => {
    const loopLeftMain = createBowLoopGeometry(-1, 0.14, 1.0);
    const loopRightMain = createBowLoopGeometry(1, -0.14, 1.0);
    const loopLeftBack = createBowLoopGeometry(-1, -0.62, 0.82);
    const loopRightBack = createBowLoopGeometry(1, 0.62, 0.82);
    const tailLeft = createRibbonTailGeometry(-1);
    const tailRight = createRibbonTailGeometry(1);

    const rand = createSeededRandom(770212);
    const count = 42;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#FDE68A'),
      new THREE.Color('#FFFFFF'),
      new THREE.Color('#BAE6FD'),
      new THREE.Color('#DDD6FE'),
    ];
    for (let i = 0; i < count; i++) {
      const r = 1.65 + rand() * 1.15;
      const theta = rand() * Math.PI * 2;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = -0.9 + rand() * 3.1;
      positions[i * 3 + 2] = Math.sin(theta) * r;
      const c = palette[Math.floor(rand() * palette.length)];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    const sparkles = new THREE.BufferGeometry();
    sparkles.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    sparkles.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    return {
      loopLeftMain,
      loopRightMain,
      loopLeftBack,
      loopRightBack,
      tailLeft,
      tailRight,
      sparkles,
    };
  }, []);

  const sparkleTexture = useMemo(() => createStarGlowTexture(), []);

  useEffect(() => {
    return () => {
      geometries.loopLeftMain.dispose();
      geometries.loopRightMain.dispose();
      geometries.loopLeftBack.dispose();
      geometries.loopRightBack.dispose();
      geometries.tailLeft.dispose();
      geometries.tailRight.dispose();
      geometries.sparkles.dispose();
      sparkleTexture.dispose();
    };
  }, [geometries, sparkleTexture]);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    // Floating hover & gentle anticipatory wiggle when closed
    if (boxGroupRef.current) {
      if (!giftOpened) {
        if (!reducedMotion) {
          boxGroupRef.current.position.y = -0.15 + Math.sin(time * 1.8) * 0.12;
          boxGroupRef.current.rotation.z = Math.sin(time * 3.6) * 0.025;
          boxGroupRef.current.rotation.y += dt * 0.22;
        }
      } else {
        boxGroupRef.current.position.y = THREE.MathUtils.lerp(boxGroupRef.current.position.y, -0.45, 0.08);
        boxGroupRef.current.rotation.z = THREE.MathUtils.lerp(boxGroupRef.current.rotation.z, 0, 0.1);
        if (!reducedMotion) {
          boxGroupRef.current.rotation.y += dt * 0.1;
        }
      }
    }

    // Lid opening animation
    if (lidGroupRef.current) {
      if (giftOpened) {
        lidGroupRef.current.position.y = THREE.MathUtils.lerp(lidGroupRef.current.position.y, 2.35, 0.08);
        lidGroupRef.current.position.z = THREE.MathUtils.lerp(lidGroupRef.current.position.z, -1.35, 0.08);
        lidGroupRef.current.rotation.x = THREE.MathUtils.lerp(lidGroupRef.current.rotation.x, -Math.PI / 2.6, 0.08);
      } else {
        lidGroupRef.current.position.y = THREE.MathUtils.lerp(lidGroupRef.current.position.y, 1.02, 0.14);
        lidGroupRef.current.position.z = THREE.MathUtils.lerp(lidGroupRef.current.position.z, 0, 0.14);
        lidGroupRef.current.rotation.x = THREE.MathUtils.lerp(lidGroupRef.current.rotation.x, 0, 0.14);
      }
    }

    // Internal golden radiant light
    if (insideLightRef.current) {
      const targetIntensity = giftOpened ? 5.2 + Math.sin(time * 3.2) * 0.6 : 0.22;
      insideLightRef.current.intensity = THREE.MathUtils.lerp(
        insideLightRef.current.intensity,
        targetIntensity,
        0.1
      );
    }

    // Volumetric golden reveal beam cone
    if (beamRef.current) {
      const mat = beamRef.current.material as THREE.MeshBasicMaterial;
      const targetOpacity = giftOpened ? 0.2 + Math.sin(time * 2.5) * 0.035 : 0;
      mat.opacity = THREE.MathUtils.lerp(mat.opacity, targetOpacity, 0.08);
      beamRef.current.visible = mat.opacity > 0.005;
      if (!reducedMotion && beamRef.current.visible) {
        beamRef.current.rotation.y += dt * 0.35;
      }
    }

    // Floating dual-ring celestial crystal medallion
    if (surpriseGroupRef.current) {
      const scratch = scratchScaleRef.current;
      if (giftOpened) {
        surpriseGroupRef.current.visible = true;
        surpriseGroupRef.current.position.y = THREE.MathUtils.lerp(
          surpriseGroupRef.current.position.y,
          1.85 + Math.sin(time * 2.0) * 0.08,
          0.07
        );
        scratch.set(1, 1, 1);
        surpriseGroupRef.current.scale.lerp(scratch, 0.08);
      } else {
        surpriseGroupRef.current.position.y = THREE.MathUtils.lerp(surpriseGroupRef.current.position.y, 0.35, 0.12);
        scratch.set(0.01, 0.01, 0.01);
        surpriseGroupRef.current.scale.lerp(scratch, 0.14);
        if (surpriseGroupRef.current.scale.x < 0.03) {
          surpriseGroupRef.current.visible = false;
        }
      }
    }

    if (crystalRef.current && giftOpened && !reducedMotion) {
      crystalRef.current.rotation.y += dt * 1.15;
      crystalRef.current.rotation.x += dt * 0.45;
    }
    if (outerRingRef.current && giftOpened && !reducedMotion) {
      outerRingRef.current.rotation.z += dt * 0.75;
      outerRingRef.current.rotation.x = Math.PI / 3 + Math.sin(time * 0.9) * 0.18;
    }
    if (innerRingRef.current && giftOpened && !reducedMotion) {
      innerRingRef.current.rotation.y -= dt * 1.05;
      innerRingRef.current.rotation.z = Math.PI / 4;
    }

    // Orbiting golden stardust sparkles
    if (sparklesRef.current && !reducedMotion) {
      sparklesRef.current.rotation.y -= dt * (giftOpened ? 0.28 : 0.12);
      sparklesRef.current.position.y = Math.sin(time * 0.95) * 0.1;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!giftOpened) {
      audioManager.playGiftOpenSfx();
      triggerGiftSparkles();
      setGiftOpened(true);
    }
  };

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = () => {
    document.body.style.cursor = 'auto';
  };

  const boxScale = layout.isPortrait ? Math.max(0.76, layout.objScale * 1.02) : 1.0;

  return (
    <group scale={boxScale}>
      {/* Balanced local studio lighting */}
      <directionalLight position={[4, 6, 5]} intensity={1.35} color="#FFF5E6" />
      <pointLight position={[-4, 3, -4]} intensity={1.7} color="#C4B5FD" distance={14} />
      <pointLight position={[0, -2.5, 4]} intensity={0.7} color="#FBCFE8" distance={10} />

      <group
        ref={boxGroupRef}
        position={[0, -0.15, 0]}
        onClick={handleClick}
        onPointerOver={handlePointerOver}
        onPointerOut={handlePointerOut}
      >
        {/* === SCULPTED ROYAL-INDIGO VELVET BASE === */}
        <mesh position={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.16, 1.82, 2.16]} />
          <meshStandardMaterial
            color="#25184B"
            roughness={0.54}
            metalness={0.14}
            emissive="#130A2B"
            emissiveIntensity={0.28}
          />
        </mesh>

        {/* Recessed satin gold interior cavity visible when opened */}
        <mesh position={[0, 0.905, 0]}>
          <boxGeometry args={[1.92, 0.04, 1.92]} />
          <meshStandardMaterial
            color="#D9A94E"
            roughness={0.28}
            metalness={0.72}
            emissive="#78350F"
            emissiveIntensity={0.25}
          />
        </mesh>
        <mesh position={[0, 0.92, 0]}>
          <boxGeometry args={[1.76, 0.03, 1.76]} />
          <meshStandardMaterial
            color="#F5C451"
            roughness={0.26}
            metalness={0.62}
            emissive="#B45309"
            emissiveIntensity={0.42}
          />
        </mesh>

        {/* Brushed-gold plinth base & upper lip molding */}
        <mesh position={[0, -0.92, 0]} receiveShadow>
          <boxGeometry args={[2.26, 0.1, 2.26]} />
          <meshStandardMaterial color="#E5BE62" roughness={0.22} metalness={0.84} />
        </mesh>
        <mesh position={[0, 0.89, 0]}>
          <boxGeometry args={[2.22, 0.05, 2.22]} />
          <meshStandardMaterial color="#E5BE62" roughness={0.22} metalness={0.84} />
        </mesh>

        {/* 4 Vertical brushed-gold corner edge rails */}
        {CORNER_OFFSETS.map(([cx, cz], idx) => (
          <mesh key={`corner-${idx}`} position={[cx, 0, cz]}>
            <boxGeometry args={[0.055, 1.84, 0.055]} />
            <meshStandardMaterial color="#E5BE62" roughness={0.22} metalness={0.84} />
          </mesh>
        ))}

        {/* Silk gold cross-ribbon bands around base with champagne highlight piping */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.3, 1.86, 2.2]} />
          <meshStandardMaterial color="#E8BF5E" roughness={0.22} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.04, 1.87, 2.22]} />
          <meshStandardMaterial color="#FDE68A" roughness={0.18} metalness={0.88} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[2.2, 1.86, 0.3]} />
          <meshStandardMaterial color="#E8BF5E" roughness={0.22} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[2.22, 1.87, 0.04]} />
          <meshStandardMaterial color="#FDE68A" roughness={0.18} metalness={0.88} />
        </mesh>

        {/* === SCULPTED OVERHANGING LID + 4-LOOP SILK BOW === */}
        <group ref={lidGroupRef} position={[0, 1.02, 0]}>
          <mesh position={[0, 0, 0]} castShadow>
            <boxGeometry args={[2.34, 0.4, 2.34]} />
            <meshStandardMaterial
              color="#332166"
              roughness={0.48}
              metalness={0.16}
              emissive="#1E1145"
              emissiveIntensity={0.24}
            />
          </mesh>
          {/* Lower brushed-gold lip trim */}
          <mesh position={[0, -0.19, 0]}>
            <boxGeometry args={[2.38, 0.045, 2.38]} />
            <meshStandardMaterial color="#E5BE62" roughness={0.22} metalness={0.84} />
          </mesh>
          {/* Lid ribbon cross */}
          <mesh position={[0, 0.015, 0]}>
            <boxGeometry args={[0.31, 0.42, 2.38]} />
            <meshStandardMaterial color="#E8BF5E" roughness={0.22} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0.015, 0]}>
            <boxGeometry args={[2.38, 0.42, 0.31]} />
            <meshStandardMaterial color="#E8BF5E" roughness={0.22} metalness={0.8} />
          </mesh>

          {/* Artisanal 4-loop satin bow & curling ribbon tails */}
          <group position={[0, 0.23, 0]}>
            {/* Center satin pillow knot */}
            <mesh scale={[1.15, 0.9, 1.15]}>
              <sphereGeometry args={[0.16, 20, 20]} />
              <meshStandardMaterial color="#F3CA62" roughness={0.2} metalness={0.82} />
            </mesh>
            {/* Champagne pearl brooch on top of knot */}
            <mesh position={[0, 0.12, 0]}>
              <sphereGeometry args={[0.068, 16, 16]} />
              <meshStandardMaterial color="#FFF7D6" roughness={0.14} metalness={0.65} />
            </mesh>

            {/* Primary & secondary sculpted ribbon loops */}
            <mesh geometry={geometries.loopLeftMain} scale={[1, 1, 0.72]}>
              <meshStandardMaterial color="#F3CA62" roughness={0.2} metalness={0.82} />
            </mesh>
            <mesh geometry={geometries.loopRightMain} scale={[1, 1, 0.72]}>
              <meshStandardMaterial color="#F3CA62" roughness={0.2} metalness={0.82} />
            </mesh>
            <mesh geometry={geometries.loopLeftBack} scale={[1, 1, 0.7]}>
              <meshStandardMaterial color="#E5BE62" roughness={0.24} metalness={0.78} />
            </mesh>
            <mesh geometry={geometries.loopRightBack} scale={[1, 1, 0.7]}>
              <meshStandardMaterial color="#E5BE62" roughness={0.24} metalness={0.78} />
            </mesh>

            {/* Trailing S-curved ribbon tails */}
            <mesh geometry={geometries.tailLeft}>
              <meshStandardMaterial color="#E8BF5E" roughness={0.22} metalness={0.8} />
            </mesh>
            <mesh geometry={geometries.tailRight}>
              <meshStandardMaterial color="#E8BF5E" roughness={0.22} metalness={0.8} />
            </mesh>
          </group>
        </group>

        {/* === VOLUMETRIC GOLDEN REVEAL BEAM === */}
        <mesh ref={beamRef} position={[0, 2.25, 0]} visible={false}>
          <cylinderGeometry args={[1.25, 0.42, 2.8, 32, 1, true]} />
          <meshBasicMaterial
            color="#FDE68A"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Internal golden reveal light */}
        <pointLight
          ref={insideLightRef}
          position={[0, 1.0, 0]}
          color="#FACC15"
          intensity={0.22}
          distance={9}
        />

        {/* === FLOATING DUAL-RING CELESTIAL CRYSTAL MEDALLION === */}
        <group ref={surpriseGroupRef} position={[0, 0.35, 0]} scale={[0.01, 0.01, 0.01]} visible={false}>
          <mesh ref={crystalRef}>
            <octahedronGeometry args={[0.46, 0]} />
            <meshStandardMaterial
              color="#7DD3FC"
              emissive="#38BDF8"
              emissiveIntensity={1.4}
              roughness={0.1}
              metalness={0.88}
            />
          </mesh>
          {/* Inner glowing golden star core */}
          <mesh>
            <octahedronGeometry args={[0.24, 0]} />
            <meshStandardMaterial
              color="#FEF08A"
              emissive="#F59E0B"
              emissiveIntensity={2.0}
              roughness={0.14}
              metalness={0.8}
            />
          </mesh>
          {/* Interlocked brushed-gold orbital gyro rings */}
          <mesh ref={outerRingRef}>
            <torusGeometry args={[0.64, 0.024, 12, 48]} />
            <meshStandardMaterial color="#F5CB64" roughness={0.15} metalness={0.9} />
          </mesh>
          <mesh ref={innerRingRef}>
            <torusGeometry args={[0.54, 0.018, 12, 48]} />
            <meshStandardMaterial color="#FDE68A" roughness={0.16} metalness={0.9} />
          </mesh>
        </group>
      </group>

      {/* === ORBITING GOLDEN STARDUST SPARKLES === */}
      <points ref={sparklesRef} geometry={geometries.sparkles}>
        <pointsMaterial
          map={sparkleTexture}
          size={0.18}
          vertexColors
          transparent
          opacity={0.88}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
}
