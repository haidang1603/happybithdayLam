import { useRef, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { resolveCosmicMood } from '@/utils/cosmicMood';

// Procedurally generate a soft radial circular sprite texture
function createCircleTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.2, 'rgba(255, 255, 255, 0.8)');
    gradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.25)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

// Procedurally generate a very soft cloudy texture for nebulae
function createCloudTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
    gradient.addColorStop(0.4, 'rgba(255, 255, 255, 0.2)');
    gradient.addColorStop(0.8, 'rgba(255, 255, 255, 0.05)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 128, 128);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function GalaxyBackground() {
  const currentScene = useExperienceStore((state) => state.currentScene);
  const isLowPerformance = useExperienceStore((state) => state.isLowPerformance);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);
  const cosmicMood = useExperienceStore((state) => state.cosmicMood);
  const resolvedMood = useMemo(() => resolveCosmicMood(cosmicMood), [cosmicMood]);

  const starsRef = useRef<THREE.Points>(null!);
  const nebulaRef = useRef<THREE.Points>(null!);
  const ringPlanetGroup = useRef<THREE.Group>(null!);
  const cyanPlanet = useRef<THREE.Mesh>(null!);
  const goldMoon = useRef<THREE.Mesh>(null!);

  const { camera } = useThree();
  const mouseTarget = useRef({ x: 0, y: 0 });
  const prevSceneRef = useRef(currentScene);

  // Textures
  const starTexture = useMemo(() => createCircleTexture(), []);
  const cloudTexture = useMemo(() => createCloudTexture(), []);

  // Starfield: strictly kept in the deep background (Z from -5 to -45)
  // Camera is at Z = 14..18, so particles are NEVER in front of the camera!
  const starCount = isLowPerformance ? 800 : 2200;
  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(starCount * 3);
    const col = new Float32Array(starCount * 3);

    const insideColor = new THREE.Color(
      resolvedMood === 'dawn'
        ? '#FB7185'
        : resolvedMood === 'snow'
          ? '#E0F2FE'
          : resolvedMood === 'meteor'
            ? '#6366F1'
            : '#E879F9'
    );
    const outsideColor = new THREE.Color(
      resolvedMood === 'dawn'
        ? '#FBBF24'
        : resolvedMood === 'snow'
          ? '#7DD3FC'
          : resolvedMood === 'meteor'
            ? '#22D3EE'
            : '#38BDF8'
    );
    const goldColor = new THREE.Color(resolvedMood === 'snow' ? '#FDE047' : '#FACC15');
    const whiteColor = new THREE.Color('#FFFFFF');

    for (let i = 0; i < starCount; i++) {
      const i3 = i * 3;
      // Spread stars widely across background dome
      const radius = Math.random() * 35 + 4;
      const angle = Math.random() * Math.PI * 2;
      const spreadY = (Math.random() - 0.5) * 25;
      // Z is pushed into deep background (-8 to -45)
      const depthZ = -Math.random() * 38 - 6;

      pos[i3] = Math.cos(angle) * radius;
      pos[i3 + 1] = spreadY;
      pos[i3 + 2] = depthZ;

      const mixedColor = insideColor.clone();
      mixedColor.lerp(outsideColor, radius / 35);
      if (Math.random() > 0.85) {
        mixedColor.lerp(goldColor, 0.8);
      } else if (Math.random() > 0.75) {
        mixedColor.lerp(whiteColor, 0.9);
      }

      col[i3] = mixedColor.r;
      col[i3 + 1] = mixedColor.g;
      col[i3 + 2] = mixedColor.b;
    }

    return { positions: pos, colors: col };
  }, [starCount, resolvedMood]);

  // Nebulae cloud particles: placed safely in background (Z from -10 to -35)
  const nebulaCount = isLowPerformance ? 80 : 200;
  const { nebPositions, nebColors } = useMemo(() => {
    const pos = new Float32Array(nebulaCount * 3);
    const col = new Float32Array(nebulaCount * 3);
    const purple = new THREE.Color(
      resolvedMood === 'dawn'
        ? '#F43F5E'
        : resolvedMood === 'snow'
          ? '#0EA5E9'
          : resolvedMood === 'meteor'
            ? '#312E81'
            : '#6D4AFF'
    );
    const pink = new THREE.Color(
      resolvedMood === 'dawn'
        ? '#F59E0B'
        : resolvedMood === 'snow'
          ? '#BAE6FD'
          : resolvedMood === 'meteor'
            ? '#1E1B4B'
            : '#E879F9'
    );
    const cyan = new THREE.Color(
      resolvedMood === 'dawn'
        ? '#FDE68A'
        : resolvedMood === 'snow'
          ? '#38BDF8'
          : '#0284C7'
    );

    for (let i = 0; i < nebulaCount; i++) {
      const i3 = i * 3;
      const spreadX = (Math.random() - 0.5) * 36;
      const spreadY = (Math.random() - 0.5) * 20;
      const depthZ = -Math.random() * 25 - 10;

      pos[i3] = spreadX;
      pos[i3 + 1] = spreadY;
      pos[i3 + 2] = depthZ;

      const choice = Math.random();
      const c = choice < 0.4 ? purple : choice < 0.75 ? pink : cyan;
      col[i3] = c.r;
      col[i3 + 1] = c.g;
      col[i3 + 2] = c.b;
    }
    return { nebPositions: pos, nebColors: col };
  }, [nebulaCount, resolvedMood]);

  // Animation frame loop
  useFrame((state, delta) => {
    const rotSpeed = reducedMotion ? 0.005 : 0.02;

    if (starsRef.current) {
      starsRef.current.rotation.z += delta * rotSpeed;
    }
    if (nebulaRef.current) {
      nebulaRef.current.rotation.z -= delta * (rotSpeed * 0.7);
    }

    // Orbiting celestial bodies
    if (ringPlanetGroup.current) {
      ringPlanetGroup.current.rotation.y += delta * 0.15;
      ringPlanetGroup.current.position.y = Math.sin(state.clock.elapsedTime * 0.4) * 0.4 + 2;
    }
    if (cyanPlanet.current) {
      cyanPlanet.current.rotation.y += delta * 0.2;
      cyanPlanet.current.position.y = Math.cos(state.clock.elapsedTime * 0.35) * 0.5 - 3;
    }
    if (goldMoon.current) {
      goldMoon.current.rotation.x += delta * 0.15;
    }

    // Mouse parallax tracking
    mouseTarget.current.x = THREE.MathUtils.lerp(mouseTarget.current.x, state.pointer.x * 1.2, 0.05);
    mouseTarget.current.y = THREE.MathUtils.lerp(mouseTarget.current.y, state.pointer.y * 0.8, 0.05);

    // When entering the 360° interactive bouquet scene, position camera once then hand full control to OrbitControls
    if (currentScene === 'bouquet') {
      if (prevSceneRef.current !== 'bouquet') {
        camera.position.set(0, 1.2, 10.2);
        camera.lookAt(0, 0, 0);
        prevSceneRef.current = 'bouquet';
      }
      return;
    }

    prevSceneRef.current = currentScene;

    // Dynamic camera adjustment based on scene
    let targetCameraZ = 16;
    let targetCameraY = 1;

    if (currentScene === 'portal') {
      targetCameraZ = 18;
      targetCameraY = 0;
    } else if (currentScene === 'cake') {
      targetCameraZ = 13;
      targetCameraY = 2;
    } else if (currentScene === 'finale') {
      targetCameraZ = 19;
      targetCameraY = 2.5;
    } else {
      targetCameraZ = 15;
      targetCameraY = 1;
    }

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, mouseTarget.current.x, 0.05);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetCameraY + mouseTarget.current.y, 0.05);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetCameraZ, 0.04);
    camera.lookAt(0, 0, 0);
  });

  return (
    <group>
      {/* Lighting */}
      <ambientLight intensity={resolvedMood === 'dawn' ? 0.9 : 0.7} />
      <directionalLight
        position={[10, 15, 10]}
        intensity={resolvedMood === 'dawn' ? 1.4 : 1.2}
        color={resolvedMood === 'dawn' ? '#FDE68A' : '#FFFFFF'}
      />
      <pointLight
        position={[-15, -10, -5]}
        intensity={1.5}
        color={
          resolvedMood === 'dawn'
            ? '#FB7185'
            : resolvedMood === 'snow'
              ? '#38BDF8'
              : resolvedMood === 'meteor'
                ? '#4F46E5'
                : '#6D4AFF'
        }
      />
      <pointLight
        position={[12, 10, -10]}
        intensity={1.8}
        color={
          resolvedMood === 'dawn'
            ? '#FBBF24'
            : resolvedMood === 'snow'
              ? '#E0F2FE'
              : '#38BDF8'
        }
      />

      {/* Main Spiral Stars - with soft circular sprite map */}
      <points ref={starsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color" args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={starTexture}
          size={0.4}
          vertexColors
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation={true}
        />
      </points>

      {/* Volumetric Nebulae Glow - with soft cloud sprite map */}
      <points ref={nebulaRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[nebPositions, 3]} />
          <bufferAttribute attach="attributes-color" args={[nebColors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={cloudTexture}
          size={3.5}
          vertexColors
          transparent
          opacity={0.25}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation={true}
        />
      </points>

      {/* Mood-specific 3D Background Landmarks */}
      {resolvedMood === 'galaxy' && (
        <>
          {/* Planet 1: Saturn-like Ringed Cosmic Body in deep background */}
          <group ref={ringPlanetGroup} position={[-8, 2, -14]}>
            <mesh>
              <sphereGeometry args={[1.5, 32, 32]} />
              <meshStandardMaterial
                color="#8B5CF6"
                roughness={0.4}
                metalness={0.3}
                emissive="#4C1D95"
                emissiveIntensity={0.3}
              />
            </mesh>
            <mesh rotation={[Math.PI / 3, 0.2, 0]}>
              <ringGeometry args={[2.0, 3.4, 48]} />
              <meshStandardMaterial
                color="#F472B6"
                side={THREE.DoubleSide}
                transparent
                opacity={0.65}
                roughness={0.6}
              />
            </mesh>
          </group>

          {/* Planet 2: Glowing Cyan Gas Planet in background */}
          <mesh ref={cyanPlanet} position={[9, -3, -12]}>
            <sphereGeometry args={[1.1, 32, 32]} />
            <meshStandardMaterial
              color="#38BDF8"
              roughness={0.3}
              metalness={0.4}
              emissive="#0369A1"
              emissiveIntensity={0.5}
            />
          </mesh>

          {/* Planet 3: Golden Orbital Moon in background */}
          <mesh ref={goldMoon} position={[-4, -5, -8]}>
            <sphereGeometry args={[0.5, 24, 24]} />
            <meshStandardMaterial
              color="#FACC15"
              roughness={0.5}
              metalness={0.2}
              emissive="#CA8A04"
              emissiveIntensity={0.4}
            />
          </mesh>
        </>
      )}

      {resolvedMood === 'snow' && (
        <>
          <ChristmasScenery3D />
          <SnowfallOverlay texture={starTexture} isLowPerformance={isLowPerformance} />
        </>
      )}

      {resolvedMood === 'meteor' && (
        <>
          <MeteorScenery3D />
          <MeteorShowerOverlay texture={starTexture} isLowPerformance={isLowPerformance} />
        </>
      )}

      {resolvedMood === 'dawn' && (
        <>
          <DawnScenery3D />
          <DawnDustOverlay texture={starTexture} isLowPerformance={isLowPerformance} />
        </>
      )}

      {/* Ambient Floating Stardust: Tiny glowing particles drifting in foreground and midground */}
      <FloatingStardust texture={starTexture} isLowPerformance={isLowPerformance} />
    </group>
  );
}

// Ambient Floating Stardust: Tiny glowing particles drifting in foreground and midground
function FloatingStardust({ texture, isLowPerformance }: { texture: THREE.Texture; isLowPerformance: boolean }) {
  const pointsRef = useRef<THREE.Points>(null!);
  const count = isLowPerformance ? 220 : 500;

  const [positions, colors, velocities] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#FDE047'), // Warm sparkling gold
      new THREE.Color('#FFFFFF'), // Pure diamond starlight
      new THREE.Color('#67E8F9'), // Celestial cyan
      new THREE.Color('#F472B6'), // Magical fairy pink
      new THREE.Color('#C084FC'), // Soft nebula violet
      new THREE.Color('#FEF08A'), // Light golden stardust
    ];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      pos[i3] = (Math.random() - 0.5) * 26; // X
      pos[i3 + 1] = (Math.random() - 0.5) * 20; // Y
      pos[i3 + 2] = (Math.random() - 0.5) * 16 + 4; // Z: -4 to +12 (in front of background!)

      const c = palette[Math.floor(Math.random() * palette.length)];
      col[i3] = c.r;
      col[i3 + 1] = c.g;
      col[i3 + 2] = c.b;

      vel[i3] = Math.random() * 0.28 + 0.12; // speedY
      vel[i3 + 1] = Math.random() * Math.PI * 2; // phase
      vel[i3 + 2] = Math.random() * 0.5 + 0.25; // sway amp
    }

    return [pos, col, vel];
  }, [count]);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const array = posAttr.array as Float32Array;
    const t = state.clock.elapsedTime;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const speedY = velocities[i3];
      const phase = velocities[i3 + 1];
      const amp = velocities[i3 + 2];

      // Gentle upward drift
      array[i3 + 1] += delta * speedY;
      // Soft horizontal sway
      array[i3] += Math.sin(t * 1.2 + phase) * delta * amp * 0.4;

      // Wrap when floating out of camera view
      if (array[i3 + 1] > 11) {
        array[i3 + 1] = -11;
        array[i3] = (Math.random() - 0.5) * 26;
      }
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={texture}
        size={0.16}
        vertexColors
        transparent
        opacity={0.92}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation={true}
      />
    </points>
  );
}

// Gentle Christmas Snowfall particles
function SnowfallOverlay({ texture, isLowPerformance }: { texture: THREE.Texture; isLowPerformance: boolean }) {
  const pointsRef = useRef<THREE.Points>(null!);
  const count = isLowPerformance ? 180 : 420;

  const [positions, speeds] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      pos[i3] = (Math.random() - 0.5) * 28;
      pos[i3 + 1] = (Math.random() - 0.5) * 22;
      pos[i3 + 2] = -Math.random() * 14 + 4;
      spd[i] = 0.8 + Math.random() * 1.4;
    }

    return [pos, spd];
  }, [count]);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const array = posAttr.array as Float32Array;
    const t = state.clock.elapsedTime;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      array[i3 + 1] -= speeds[i] * delta;
      array[i3] += Math.sin(t * 0.8 + i) * 0.25 * delta;

      if (array[i3 + 1] < -11) {
        array[i3 + 1] = 11;
        array[i3] = (Math.random() - 0.5) * 28;
      }
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={texture}
        size={0.22}
        color="#E0F2FE"
        transparent
        opacity={0.78}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation={true}
      />
    </points>
  );
}

// Midnight Meteor Shower streaking stars
function MeteorShowerOverlay({ texture, isLowPerformance }: { texture: THREE.Texture; isLowPerformance: boolean }) {
  const pointsRef = useRef<THREE.Points>(null!);
  const count = isLowPerformance ? 60 : 120;

  const [positions, velocities] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const vel = new Float32Array(count * 2);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const i2 = i * 2;
      pos[i3] = (Math.random() - 0.5) * 34;
      pos[i3 + 1] = Math.random() * 20 - 4;
      pos[i3 + 2] = -Math.random() * 18 - 4;

      const speed = 6 + Math.random() * 8;
      vel[i2] = -speed * 0.85;
      vel[i2 + 1] = -speed * 0.55;
    }

    return [pos, vel];
  }, [count]);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;
    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const array = posAttr.array as Float32Array;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const i2 = i * 2;
      array[i3] += velocities[i2] * delta;
      array[i3 + 1] += velocities[i2 + 1] * delta;

      if (array[i3] < -18 || array[i3 + 1] < -12) {
        array[i3] = 10 + Math.random() * 14;
        array[i3 + 1] = 6 + Math.random() * 10;
      }
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={texture}
        size={0.28}
        color="#A5F3FC"
        transparent
        opacity={0.95}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation={true}
      />
    </points>
  );
}

// 3D Christmas Tree with layered pine cones, star topper, and glowing ornaments
function ChristmasTree3D({
  position,
  scale = 1,
}: {
  position: [number, number, number];
  scale?: number;
}) {
  const treeRef = useRef<THREE.Group>(null!);
  const starRef = useRef<THREE.Mesh>(null!);

  useFrame((state, delta) => {
    if (treeRef.current) {
      treeRef.current.rotation.y += delta * 0.12;
    }
    if (starRef.current) {
      starRef.current.rotation.y += delta * 0.8;
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.12;
      starRef.current.scale.setScalar(pulse);
    }
  });

  const ornaments: Array<{ pos: [number, number, number]; color: string }> = [
    { pos: [0.85, 0.3, 0.55], color: '#EF4444' },
    { pos: [-0.75, 0.45, 0.65], color: '#FACC15' },
    { pos: [0.1, 0.2, -0.95], color: '#38BDF8' },
    { pos: [-0.65, 1.3, -0.45], color: '#F472B6' },
    { pos: [0.6, 1.4, 0.45], color: '#FACC15' },
    { pos: [0.35, 2.25, -0.35], color: '#EF4444' },
    { pos: [-0.35, 2.35, 0.3], color: '#38BDF8' },
  ];

  return (
    <group ref={treeRef} position={position} scale={scale}>
      {/* Trunk */}
      <mesh position={[0, -0.75, 0]}>
        <cylinderGeometry args={[0.28, 0.35, 1.0, 12]} />
        <meshStandardMaterial color="#78350F" roughness={0.85} />
      </mesh>

      {/* Pine Layers */}
      <mesh position={[0, 0.4, 0]}>
        <coneGeometry args={[1.6, 1.8, 16]} />
        <meshStandardMaterial color="#15803D" roughness={0.65} emissive="#064E3B" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 1.45, 0]}>
        <coneGeometry args={[1.25, 1.6, 16]} />
        <meshStandardMaterial color="#16A34A" roughness={0.6} emissive="#065F46" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 2.4, 0]}>
        <coneGeometry args={[0.85, 1.4, 16]} />
        <meshStandardMaterial color="#22C55E" roughness={0.55} emissive="#047857" emissiveIntensity={0.3} />
      </mesh>

      {/* Topper Star */}
      <mesh ref={starRef} position={[0, 3.35, 0]}>
        <octahedronGeometry args={[0.32, 0]} />
        <meshStandardMaterial color="#FDE047" emissive="#FACC15" emissiveIntensity={1.4} roughness={0.2} />
      </mesh>

      {/* Ornaments */}
      {ornaments.map((orn, idx) => (
        <mesh key={idx} position={orn.pos}>
          <sphereGeometry args={[0.14, 12, 12]} />
          <meshStandardMaterial
            color={orn.color}
            emissive={orn.color}
            emissiveIntensity={0.75}
            roughness={0.25}
          />
        </mesh>
      ))}
    </group>
  );
}

// Christmas Scenery: Two 3D Christmas Trees + Winter Moon
function ChristmasScenery3D() {
  const moonRef = useRef<THREE.Mesh>(null!);

  useFrame((state) => {
    if (moonRef.current) {
      moonRef.current.position.y = 4.6 + Math.sin(state.clock.elapsedTime * 0.4) * 0.25;
    }
  });

  return (
    <group>
      <ChristmasTree3D position={[-8.2, -2.5, -13]} scale={1.15} />
      <ChristmasTree3D position={[9.0, -3.1, -16]} scale={0.85} />
      <mesh ref={moonRef} position={[6.5, 4.6, -15]}>
        <sphereGeometry args={[1.15, 28, 28]} />
        <meshStandardMaterial
          color="#E0F2FE"
          emissive="#7DD3FC"
          emissiveIntensity={0.55}
          roughness={0.4}
        />
      </mesh>
    </group>
  );
}

// Midnight Meteor Scenery: Glowing Full Moon with Halo + Floating Cosmic Crystals
function MeteorScenery3D() {
  const moonGroup = useRef<THREE.Group>(null!);
  const crystalGroup = useRef<THREE.Group>(null!);

  useFrame((state, delta) => {
    if (moonGroup.current) {
      moonGroup.current.position.y = 4.2 + Math.sin(state.clock.elapsedTime * 0.35) * 0.25;
    }
    if (crystalGroup.current) {
      crystalGroup.current.rotation.y += delta * 0.25;
      crystalGroup.current.rotation.x += delta * 0.1;
    }
  });

  return (
    <group>
      <group ref={moonGroup} position={[-7.5, 4.2, -14]}>
        <mesh>
          <sphereGeometry args={[1.35, 32, 32]} />
          <meshStandardMaterial
            color="#E2E8F0"
            emissive="#67E8F9"
            emissiveIntensity={0.45}
            roughness={0.35}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2.4, 0.15, 0]}>
          <ringGeometry args={[1.8, 2.25, 48]} />
          <meshStandardMaterial
            color="#38BDF8"
            side={THREE.DoubleSide}
            transparent
            opacity={0.35}
          />
        </mesh>
      </group>

      <group ref={crystalGroup} position={[8.5, -2.2, -13]}>
        <mesh>
          <octahedronGeometry args={[1.1, 0]} />
          <meshStandardMaterial
            color="#6366F1"
            emissive="#22D3EE"
            emissiveIntensity={0.6}
            roughness={0.2}
            metalness={0.5}
          />
        </mesh>
        <mesh position={[1.4, 0.9, -0.5]}>
          <octahedronGeometry args={[0.45, 0]} />
          <meshStandardMaterial
            color="#A5F3FC"
            emissive="#38BDF8"
            emissiveIntensity={0.8}
            roughness={0.2}
          />
        </mesh>
      </group>
    </group>
  );
}

// Warm Dawn Scenery: Rising Sun with Halo Rings + Pastel Clouds
function DawnScenery3D() {
  const sunGroup = useRef<THREE.Group>(null!);
  const cloudsRef = useRef<THREE.Group>(null!);

  useFrame((state) => {
    if (sunGroup.current) {
      sunGroup.current.position.y = -4.2 + Math.sin(state.clock.elapsedTime * 0.3) * 0.2;
    }
    if (cloudsRef.current) {
      cloudsRef.current.position.x = Math.sin(state.clock.elapsedTime * 0.15) * 0.6;
    }
  });

  return (
    <group>
      <group ref={sunGroup} position={[0, -4.2, -18]}>
        <mesh>
          <sphereGeometry args={[3.2, 36, 36]} />
          <meshStandardMaterial
            color="#FDE047"
            emissive="#F97316"
            emissiveIntensity={1.1}
            roughness={0.3}
          />
        </mesh>
        <mesh>
          <ringGeometry args={[3.7, 4.7, 48]} />
          <meshStandardMaterial
            color="#FB7185"
            side={THREE.DoubleSide}
            transparent
            opacity={0.35}
          />
        </mesh>
        <mesh>
          <ringGeometry args={[5.1, 6.2, 48]} />
          <meshStandardMaterial
            color="#FBBF24"
            side={THREE.DoubleSide}
            transparent
            opacity={0.18}
          />
        </mesh>
      </group>

      {/* Soft Dawn Clouds */}
      <group ref={cloudsRef}>
        <group position={[-8, 2.5, -14]}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[1.1, 20, 20]} />
            <meshStandardMaterial color="#FDA4AF" emissive="#FB7185" emissiveIntensity={0.25} transparent opacity={0.6} />
          </mesh>
          <mesh position={[1.1, -0.2, 0]}>
            <sphereGeometry args={[0.85, 20, 20]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={0.25} transparent opacity={0.55} />
          </mesh>
        </group>
        <group position={[8.5, 3.0, -15]}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[1.0, 20, 20]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={0.25} transparent opacity={0.55} />
          </mesh>
          <mesh position={[-1.0, -0.15, 0]}>
            <sphereGeometry args={[0.8, 20, 20]} />
            <meshStandardMaterial color="#FDA4AF" emissive="#FB7185" emissiveIntensity={0.25} transparent opacity={0.6} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

// Rising Golden Motes for Dawn Mood
function DawnDustOverlay({ texture, isLowPerformance }: { texture: THREE.Texture; isLowPerformance: boolean }) {
  const pointsRef = useRef<THREE.Points>(null!);
  const count = isLowPerformance ? 140 : 320;

  const [positions, speeds] = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      pos[i3] = (Math.random() - 0.5) * 28;
      pos[i3 + 1] = (Math.random() - 0.5) * 20;
      pos[i3 + 2] = -Math.random() * 14 + 3;
      spd[i] = 0.5 + Math.random() * 0.9;
    }

    return [pos, spd];
  }, [count]);

  useFrame((state, delta) => {
    if (!pointsRef.current) return;
    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const array = posAttr.array as Float32Array;
    const t = state.clock.elapsedTime;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      array[i3 + 1] += speeds[i] * delta;
      array[i3] += Math.sin(t * 0.6 + i) * 0.2 * delta;

      if (array[i3 + 1] > 11) {
        array[i3 + 1] = -11;
        array[i3] = (Math.random() - 0.5) * 28;
      }
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={texture}
        size={0.24}
        color="#FDE68A"
        transparent
        opacity={0.75}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation={true}
      />
    </points>
  );
}
