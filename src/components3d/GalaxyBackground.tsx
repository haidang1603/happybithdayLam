import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '@/stores/useExperienceStore';
import type { ResolvedCosmicMood } from '@/utils/cosmicMood';
import { resolveCosmicMood } from '@/utils/cosmicMood';
import { computeBackgroundLayout, type BackgroundLayout } from '@/utils/responsiveBackground';
import {
  createBandedPlanetTexture,
  createBeachSandTexture,
  createBuildingFacadeTexture,
  createGlowOrbTexture,
  createMilkyWayBandTexture,
  createMoonTexture,
  createNebulaCloudTexture,
  createRadialRingGeometry,
  createRingTexture,
  createSeededRandom,
  createSnowflakeTexture,
  createSpiralGalaxyTexture,
  createStarFlareTexture,
  createStarGlowTexture,
  createSunbeamTexture,
} from './backgroundTextures';

// ---------------------------------------------------------------------------
// Color palettes per mood
// ---------------------------------------------------------------------------
const SKY_PALETTES: Record<
  ResolvedCosmicMood,
  { zenith: string; mid: string; horizon: string; glow: string; auroraA: string; auroraB: string; auroraOpacity: number }
> = {
  galaxy: {
    zenith: '#03040c',
    mid: '#0c0b24',
    horizon: '#1e1238',
    glow: '#4c1d95',
    auroraA: '#7c5cff',
    auroraB: '#e879f9',
    auroraOpacity: 0.28,
  },
  snow: {
    zenith: '#030a18',
    mid: '#081b33',
    horizon: '#11304d',
    glow: '#0ea5e9',
    auroraA: '#2dd4bf',
    auroraB: '#38bdf8',
    auroraOpacity: 0.42,
  },
  meteor: {
    zenith: '#010208',
    mid: '#060a1e',
    horizon: '#0f1736',
    glow: '#312e81',
    auroraA: '#6366f1',
    auroraB: '#22d3ee',
    auroraOpacity: 0.3,
  },
  dawn: {
    zenith: '#100820',
    mid: '#2d1438',
    horizon: '#6b2745',
    glow: '#f97316',
    auroraA: '#fb7185',
    auroraB: '#fbbf24',
    auroraOpacity: 0.34,
  },
  newyear: {
    zenith: '#04030c',
    mid: '#0e071d',
    horizon: '#240d22',
    glow: '#d97706',
    auroraA: '#f59e0b',
    auroraB: '#fb7185',
    auroraOpacity: 0.26,
  },
};

// ---------------------------------------------------------------------------
// Root GalaxyBackground component
// ---------------------------------------------------------------------------
export function GalaxyBackground() {
  const currentScene = useExperienceStore((state) => state.currentScene);
  const isLowPerformance = useExperienceStore((state) => state.isLowPerformance);
  const reducedMotion = useExperienceStore((state) => state.reducedMotion);
  const cosmicMood = useExperienceStore((state) => state.cosmicMood);
  const newYearEveOpen = useExperienceStore((state) => state.newYearEveOpen);
  const resolvedMood = useMemo(() => resolveCosmicMood(cosmicMood), [cosmicMood]);
  const effectiveMood: ResolvedCosmicMood = newYearEveOpen ? 'newyear' : resolvedMood;

  const { camera, size } = useThree();
  const layout = useMemo(
    () => computeBackgroundLayout(size.width, size.height),
    [size.width, size.height]
  );
  const mouseTarget = useRef({ x: 0, y: 0 });
  const prevSceneRef = useRef(currentScene);

  // Smoothly adapt PerspectiveCamera FOV for narrow portrait phones
  useEffect(() => {
    if ('fov' in camera && typeof camera.fov === 'number') {
      camera.fov = layout.cameraFov;
      camera.updateProjectionMatrix();
    }
  }, [camera, layout.cameraFov]);

  // Shared procedural textures (created once and cleanly disposed on unmount)
  const textures = useMemo(() => {
    const starGlow = createStarGlowTexture();
    const starFlare = createStarFlareTexture();
    const nebulaCloud = createNebulaCloudTexture(101);
    const snowflake = createSnowflakeTexture();
    const sunbeam = createSunbeamTexture();
    return { starGlow, starFlare, nebulaCloud, snowflake, sunbeam };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((tex) => tex.dispose());
    };
  }, [textures]);

  // Smooth camera parallax + scene transitions (preserving Bouquet OrbitControls handoff)
  useFrame((state) => {
    const damp = reducedMotion ? 0.02 : 0.05;
    mouseTarget.current.x = THREE.MathUtils.lerp(
      mouseTarget.current.x,
      state.pointer.x * 1.15 * layout.parallaxStrength,
      damp
    );
    mouseTarget.current.y = THREE.MathUtils.lerp(
      mouseTarget.current.y,
      state.pointer.y * 0.72 * layout.parallaxStrength,
      damp
    );

    if (currentScene === 'bouquet') {
      if (prevSceneRef.current !== 'bouquet') {
        camera.position.set(0, 1.2, 10.2);
        camera.lookAt(0, 0, 0);
        prevSceneRef.current = 'bouquet';
      }
      return;
    }

    prevSceneRef.current = currentScene;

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
      {/* Mood-tuned lighting */}
      <ambientLight intensity={effectiveMood === 'dawn' ? 0.92 : effectiveMood === 'newyear' ? 0.8 : 0.68} />
      <directionalLight
        position={[10, 15, 10]}
        intensity={effectiveMood === 'dawn' ? 1.45 : effectiveMood === 'newyear' ? 1.35 : 1.25}
        color={effectiveMood === 'dawn' || effectiveMood === 'newyear' ? '#FDE68A' : '#FFFFFF'}
      />
      <pointLight
        position={[-15, -10, -5]}
        intensity={1.5}
        color={
          effectiveMood === 'dawn' || effectiveMood === 'newyear'
            ? '#FB7185'
            : effectiveMood === 'snow'
              ? '#38BDF8'
              : effectiveMood === 'meteor'
                ? '#4F46E5'
                : '#7C5CFF'
        }
      />
      <pointLight
        position={[12, 10, -10]}
        intensity={1.8}
        color={
          effectiveMood === 'dawn' || effectiveMood === 'newyear'
            ? '#FBBF24'
            : effectiveMood === 'snow'
              ? '#E0F2FE'
              : '#38BDF8'
        }
      />

      {/* Layer 1: Atmospheric Gradient Sky Dome */}
      <AtmosphericSkyDome mood={effectiveMood} reducedMotion={reducedMotion} />

      {/* Layer 1B: Panoramic Milky Way Dust-Lane Band & Distant Spiral Galaxies */}
      <MilkyWayBandMesh mood={effectiveMood} reducedMotion={reducedMotion} layout={layout} />
      <DistantSpiralGalaxies mood={effectiveMood} reducedMotion={reducedMotion} layout={layout} />

      {/* Layer 2: Dual-Layer Flowing Aurora / Nebula Ribbon Curtains */}
      <AuroraRibbon
        mood={effectiveMood}
        reducedMotion={reducedMotion}
        position={[0, effectiveMood === 'dawn' ? -1.5 : layout.isPortrait ? 6.8 : 5.2, -24]}
        scale={[Math.max(0.65, layout.xScale), 1, 1]}
      />
      <AuroraRibbon
        mood={effectiveMood}
        reducedMotion={reducedMotion}
        position={[0, effectiveMood === 'dawn' ? 0.5 : layout.isPortrait ? 9.0 : 7.4, -29]}
        scale={[Math.max(0.75, layout.xScale * 1.15), 0.85, 1]}
        phaseOffset={2.1}
        opacityMultiplier={0.55}
      />

      {/* Layer 3: Deep Pinpoint Starfield + Tilted Milky Way Band */}
      <DeepStarfieldAndMilkyWay
        starTexture={textures.starGlow}
        mood={effectiveMood}
        isLowPerformance={isLowPerformance}
        reducedMotion={reducedMotion}
        layout={layout}
      />

      {/* Layer 4: Painterly Wispy Nebulae Clouds */}
      <LayeredNebulae
        cloudTexture={textures.nebulaCloud}
        mood={effectiveMood}
        isLowPerformance={isLowPerformance}
        reducedMotion={reducedMotion}
        layout={layout}
      />

      {/* Layer 5: Delicate Astronomical Constellations & Celestial Meridian Arcs */}
      <ConstellationOverlay flareTexture={textures.starFlare} mood={effectiveMood} layout={layout} />
      <CelestialAstrolabeArcs mood={effectiveMood} reducedMotion={reducedMotion} layout={layout} />

      {/* Layer 6: Twinkling Diamond Flare Hero Stars */}
      <TwinklingFlareStars
        flareTexture={textures.starFlare}
        mood={effectiveMood}
        isLowPerformance={isLowPerformance}
        reducedMotion={reducedMotion}
      />

      {/* Layer 7: Mood-specific Detailed 3D Landmarks & Atmospheric Overlays */}
      {effectiveMood === 'galaxy' && (
        <>
          <GalaxyLandmarks3D
            starTexture={textures.starGlow}
            flareTexture={textures.starFlare}
            sunbeamTexture={textures.sunbeam}
            isLowPerformance={isLowPerformance}
            reducedMotion={reducedMotion}
            layout={layout}
          />
          <DistantShootingStars
            isLowPerformance={isLowPerformance}
            reducedMotion={reducedMotion}
            layout={layout}
          />
        </>
      )}

      {effectiveMood === 'snow' && (
        <>
          <ChristmasScenery3D
            cloudTexture={textures.nebulaCloud}
            flareTexture={textures.starFlare}
            reducedMotion={reducedMotion}
            layout={layout}
          />
          <SnowfallOverlay
            snowflakeTexture={textures.snowflake}
            dotTexture={textures.starGlow}
            isLowPerformance={isLowPerformance}
            reducedMotion={reducedMotion}
          />
        </>
      )}

      {effectiveMood === 'meteor' && (
        <>
          <MeteorScenery3D
            cloudTexture={textures.nebulaCloud}
            reducedMotion={reducedMotion}
            layout={layout}
          />
          <MeteorShowerOverlay
            dotTexture={textures.starGlow}
            flareTexture={textures.starFlare}
            isLowPerformance={isLowPerformance}
            reducedMotion={reducedMotion}
            layout={layout}
          />
        </>
      )}

      {effectiveMood === 'dawn' && (
        <>
          <DawnScenery3D
            sunbeamTexture={textures.sunbeam}
            cloudTexture={textures.nebulaCloud}
            reducedMotion={reducedMotion}
            layout={layout}
          />
          <DawnDustOverlay
            texture={textures.starGlow}
            isLowPerformance={isLowPerformance}
            reducedMotion={reducedMotion}
          />
        </>
      )}

      {effectiveMood === 'newyear' && (
        <NewYearScenery3D
          starTexture={textures.starGlow}
          isLowPerformance={isLowPerformance}
          reducedMotion={reducedMotion}
          layout={layout}
        />
      )}

      {(effectiveMood === 'newyear' || currentScene === 'finale') && (
        <NightCitySkyline3D
          starTexture={textures.starGlow}
          isLowPerformance={isLowPerformance}
          reducedMotion={reducedMotion}
          layout={layout}
        />
      )}

      {/* Layer 8: Foreground & Midground Floating Stardust */}
      <FloatingStardust
        texture={textures.starGlow}
        mood={effectiveMood}
        isLowPerformance={isLowPerformance}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Layer 1: Atmospheric Sky Dome Shader
// ---------------------------------------------------------------------------
const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uGlow;
  uniform float uTime;
  varying vec3 vWorldPos;

  void main() {
    vec3 dir = normalize(vWorldPos);
    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 col = mix(uHorizon, uMid, smoothstep(0.18, 0.52, h));
    col = mix(col, uZenith, smoothstep(0.5, 0.94, h));

    // Subtle organic horizon atmospheric bloom
    float horizonBand = exp(-pow((dir.y + 0.16) * 3.1, 2.0));
    float wave = 0.5 + 0.5 * sin(dir.x * 2.6 + uTime * 0.08) * cos(dir.z * 2.1 - uTime * 0.05);
    col += uGlow * horizonBand * (0.20 + 0.10 * wave);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function AtmosphericSkyDome({
  mood,
  reducedMotion,
}: {
  mood: ResolvedCosmicMood;
  reducedMotion: boolean;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null!);
  const palette = SKY_PALETTES[mood];

  const uniforms = useMemo(
    () => ({
      uZenith: { value: new THREE.Color(palette.zenith) },
      uMid: { value: new THREE.Color(palette.mid) },
      uHorizon: { value: new THREE.Color(palette.horizon) },
      uGlow: { value: new THREE.Color(palette.glow) },
      uTime: { value: 0 },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    if (!matRef.current) return;
    matRef.current.uniforms.uZenith.value.set(palette.zenith);
    matRef.current.uniforms.uMid.value.set(palette.mid);
    matRef.current.uniforms.uHorizon.value.set(palette.horizon);
    matRef.current.uniforms.uGlow.value.set(palette.glow);
  }, [palette]);

  useFrame((_, delta) => {
    if (matRef.current && !reducedMotion) {
      matRef.current.uniforms.uTime.value += delta;
    }
  });

  return (
    <mesh>
      <sphereGeometry args={[52, 32, 24]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={SKY_VERTEX_SHADER}
        fragmentShader={SKY_FRAGMENT_SHADER}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
      />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Layer 2: Flowing Aurora / Nebula Ribbon Curtain
// ---------------------------------------------------------------------------
const AURORA_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 pos = position;
    pos.z += sin(uv.x * 7.5 + uTime * 0.35) * 2.2 + cos(uv.x * 4.2 - uTime * 0.2) * 1.1;
    pos.y += sin(uv.x * 5.0 + uTime * 0.25) * 0.85;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const AURORA_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uOpacity;
  uniform float uTime;
  varying vec2 vUv;

  void main() {
    float edgeX = smoothstep(0.0, 0.22, vUv.x) * smoothstep(1.0, 0.78, vUv.x);
    float edgeY = smoothstep(0.0, 0.32, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
    float shimmer = 0.55 + 0.45 * sin(vUv.x * 18.0 + uTime * 0.55) * cos(vUv.x * 9.0 - uTime * 0.3);
    float streaks = 0.65 + 0.35 * sin(vUv.x * 42.0 - uTime * 0.4);
    float alpha = edgeX * edgeY * shimmer * streaks * uOpacity;
    vec3 col = mix(uColorA, uColorB, clamp(vUv.y * 0.9 + 0.1 * sin(vUv.x * 6.0 + uTime * 0.2), 0.0, 1.0));
    gl_FragColor = vec4(col, alpha);
  }
`;

function AuroraRibbon({
  mood,
  reducedMotion,
  position,
  scale = [1, 1, 1],
  phaseOffset = 0,
  opacityMultiplier = 1,
}: {
  mood: ResolvedCosmicMood;
  reducedMotion: boolean;
  position?: [number, number, number];
  scale?: [number, number, number];
  phaseOffset?: number;
  opacityMultiplier?: number;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null!);
  const palette = SKY_PALETTES[mood];

  const uniforms = useMemo(
    () => ({
      uColorA: { value: new THREE.Color(palette.auroraA) },
      uColorB: { value: new THREE.Color(palette.auroraB) },
      uOpacity: { value: palette.auroraOpacity * opacityMultiplier },
      uTime: { value: phaseOffset },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    if (!matRef.current) return;
    matRef.current.uniforms.uColorA.value.set(palette.auroraA);
    matRef.current.uniforms.uColorB.value.set(palette.auroraB);
    matRef.current.uniforms.uOpacity.value = palette.auroraOpacity * opacityMultiplier;
  }, [palette, opacityMultiplier]);

  useFrame((_, delta) => {
    if (matRef.current && !reducedMotion) {
      matRef.current.uniforms.uTime.value += delta;
    }
  });

  const resolvedPos: [number, number, number] = position ?? [0, mood === 'dawn' ? -1.5 : 5.2, -24];

  return (
    <mesh position={resolvedPos} scale={scale} rotation={[0.14, 0, -0.08]}>
      <planeGeometry args={[52, 11, 48, 8]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={AURORA_VERTEX_SHADER}
        fragmentShader={AURORA_FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Layer 1B: Panoramic Milky Way Dust-Lane Band & Distant Spiral Galaxies
// ---------------------------------------------------------------------------
function MilkyWayBandMesh({
  mood,
  reducedMotion,
  layout,
}: {
  mood: ResolvedCosmicMood;
  reducedMotion: boolean;
  layout: BackgroundLayout;
}) {
  const meshRef = useRef<THREE.Mesh>(null!);

  const bandTex = useMemo(() => {
    const core =
      mood === 'dawn' || mood === 'newyear'
        ? '#FDBA74'
        : mood === 'snow'
          ? '#BAE6FD'
          : mood === 'meteor'
            ? '#A5B4FC'
            : '#F5D0FE';
    const arm =
      mood === 'dawn' || mood === 'newyear'
        ? '#FB7185'
        : mood === 'snow'
          ? '#0284C7'
          : mood === 'meteor'
            ? '#1D4ED8'
            : '#6D4AFF';
    return createMilkyWayBandTexture(core, arm, 606 + mood.length * 13);
  }, [mood]);

  useEffect(() => {
    return () => bandTex.dispose();
  }, [bandTex]);

  useFrame((_, delta) => {
    if (meshRef.current && !reducedMotion) {
      meshRef.current.rotation.z += delta * 0.002;
    }
  });

  return (
    <mesh
      ref={meshRef}
      position={[0, 1.2, -34]}
      rotation={[0, 0, layout.milkyWayTilt]}
      scale={[Math.max(0.75, layout.xScale), layout.isPortrait ? 1.15 : 1, 1]}
    >
      <planeGeometry args={[62, 20]} />
      <meshBasicMaterial
        map={bandTex}
        transparent
        opacity={mood === 'dawn' ? 0.45 : 0.72}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </mesh>
  );
}

function DistantSpiralGalaxies({
  mood,
  reducedMotion,
  layout,
}: {
  mood: ResolvedCosmicMood;
  reducedMotion: boolean;
  layout: BackgroundLayout;
}) {
  const g1 = useRef<THREE.Mesh>(null!);
  const g2 = useRef<THREE.Mesh>(null!);
  const g3 = useRef<THREE.Mesh>(null!);

  const texSet = useMemo(() => {
    const warm = createSpiralGalaxyTexture('#FEF3C7', '#A78BFA', 511);
    const ice = createSpiralGalaxyTexture('#E0F2FE', '#38BDF8', 512);
    const rose = createSpiralGalaxyTexture('#FCE7F3', '#E879F9', 513);
    return { warm, ice, rose };
  }, []);

  useEffect(() => {
    return () => {
      texSet.warm.dispose();
      texSet.ice.dispose();
      texSet.rose.dispose();
    };
  }, [texSet]);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    if (g1.current) g1.current.rotation.z += delta * 0.025;
    if (g2.current) g2.current.rotation.z -= delta * 0.02;
    if (g3.current) g3.current.rotation.z += delta * 0.018;
  });

  const baseOpacity = mood === 'dawn' ? 0.22 : 0.58;
  const xs = layout.xScale;
  const ys = layout.ySpread;
  const os = layout.objScale;

  return (
    <group>
      <mesh
        ref={g1}
        position={[-16.2 * xs, 6.2 * ys, -31]}
        rotation={[0.65, 0.25, 0.3]}
        scale={os}
      >
        <planeGeometry args={[7.2, 7.2]} />
        <meshBasicMaterial
          map={mood === 'snow' ? texSet.ice : texSet.warm}
          transparent
          opacity={baseOpacity}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {mood !== 'dawn' && (
        <>
          <mesh
            ref={g2}
            position={[15.6 * xs, -5.8 * ys, -32]}
            rotation={[-0.55, -0.35, -0.2]}
            scale={os}
          >
            <planeGeometry args={[6.4, 6.4]} />
            <meshBasicMaterial
              map={texSet.ice}
              transparent
              opacity={baseOpacity * 0.88}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh
            ref={g3}
            position={[2.8 * xs, 9.2 * ys, -34]}
            rotation={[0.8, 0.1, 0.45]}
            scale={os}
          >
            <planeGeometry args={[5.2, 5.2]} />
            <meshBasicMaterial
              map={texSet.rose}
              transparent
              opacity={baseOpacity * 0.72}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </>
      )}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Layer 3: Deep Pinpoint Starfield + Tilted Milky Way Galactic Band
// ---------------------------------------------------------------------------
function DeepStarfieldAndMilkyWay({
  starTexture,
  mood,
  isLowPerformance,
  reducedMotion,
  layout,
}: {
  starTexture: THREE.Texture;
  mood: ResolvedCosmicMood;
  isLowPerformance: boolean;
  reducedMotion: boolean;
  layout: BackgroundLayout;
}) {
  const deepRef = useRef<THREE.Points>(null!);
  const milkyRef = useRef<THREE.Points>(null!);

  const deepCount = isLowPerformance ? 750 : 1800;
  const milkyCount = isLowPerformance ? 450 : 1100;

  const deepData = useMemo(() => {
    const rand = createSeededRandom(1101 + mood.length * 17);
    const pos = new Float32Array(deepCount * 3);
    const col = new Float32Array(deepCount * 3);

    const tempPalette = [
      new THREE.Color('#FFFFFF'),
      new THREE.Color('#DBEAFE'),
      new THREE.Color('#FEF3C7'),
      new THREE.Color('#F5D0FE'),
      new THREE.Color('#BAE6FD'),
    ];

    for (let i = 0; i < deepCount; i++) {
      const i3 = i * 3;
      const radius = 14 + rand() * 30;
      const angle = rand() * Math.PI * 2;
      pos[i3] = Math.cos(angle) * radius;
      pos[i3 + 1] = (rand() - 0.5) * 34;
      pos[i3 + 2] = -10 - rand() * 34;

      const c = tempPalette[Math.floor(rand() * tempPalette.length)];
      col[i3] = c.r;
      col[i3 + 1] = c.g;
      col[i3 + 2] = c.b;
    }
    return { pos, col };
  }, [deepCount, mood]);

  const milkyData = useMemo(() => {
    const rand = createSeededRandom(2202 + mood.length * 31);
    const pos = new Float32Array(milkyCount * 3);
    const col = new Float32Array(milkyCount * 3);

    const coreColor = new THREE.Color(
      mood === 'dawn' || mood === 'newyear'
        ? '#FDBA74'
        : mood === 'snow'
          ? '#BAE6FD'
          : mood === 'meteor'
            ? '#A5B4FC'
            : '#F0ABFC'
    );
    const armColor = new THREE.Color(
      mood === 'dawn' || mood === 'newyear'
        ? '#FB7185'
        : mood === 'snow'
          ? '#38BDF8'
          : mood === 'meteor'
            ? '#22D3EE'
            : '#818CF8'
    );
    const white = new THREE.Color('#FFFFFF');

    for (let i = 0; i < milkyCount; i++) {
      const i3 = i * 3;
      // Gaussian-like spread along a diagonal galactic band
      const u = (rand() - 0.5) * 58;
      const spread = (rand() + rand() + rand() - 1.5) * 4.2;
      const tilt = layout.milkyWayTilt;
      pos[i3] = (u * Math.cos(tilt) - spread * Math.sin(tilt)) * Math.max(0.65, layout.xScale);
      pos[i3 + 1] = u * Math.sin(tilt) + spread * Math.cos(tilt) + 1.2;
      pos[i3 + 2] = -20 - rand() * 20;

      const distFactor = Math.min(1, Math.abs(spread) / 5.2);
      const c = coreColor.clone().lerp(armColor, distFactor);
      if (rand() > 0.78) c.lerp(white, 0.7);
      col[i3] = c.r;
      col[i3 + 1] = c.g;
      col[i3 + 2] = c.b;
    }
    return { pos, col };
  }, [milkyCount, mood, layout.milkyWayTilt, layout.xScale]);

  useFrame((_, delta) => {
    const speed = reducedMotion ? 0 : 0.008;
    if (deepRef.current) deepRef.current.rotation.z += delta * speed;
    if (milkyRef.current) milkyRef.current.rotation.z += delta * speed * 0.6;
  });

  return (
    <group>
      <points ref={deepRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[deepData.pos, 3]} />
          <bufferAttribute attach="attributes-color" args={[deepData.col, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={starTexture}
          size={0.34}
          vertexColors
          transparent
          opacity={0.86}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      <points ref={milkyRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[milkyData.pos, 3]} />
          <bufferAttribute attach="attributes-color" args={[milkyData.col, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={starTexture}
          size={0.52}
          vertexColors
          transparent
          opacity={0.72}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Layer 4: Painterly Wispy Layered Nebulae
// ---------------------------------------------------------------------------
function LayeredNebulae({
  cloudTexture,
  mood,
  isLowPerformance,
  reducedMotion,
  layout,
}: {
  cloudTexture: THREE.Texture;
  mood: ResolvedCosmicMood;
  isLowPerformance: boolean;
  reducedMotion: boolean;
  layout: BackgroundLayout;
}) {
  const nebRef = useRef<THREE.Points>(null!);
  const count = isLowPerformance ? 65 : 150;

  const { pos, col } = useMemo(() => {
    const rand = createSeededRandom(3303 + mood.length * 13);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const c1 = new THREE.Color(
      mood === 'dawn' || mood === 'newyear'
        ? '#F43F5E'
        : mood === 'snow'
          ? '#0284C7'
          : mood === 'meteor'
            ? '#312E81'
            : '#6D4AFF'
    );
    const c2 = new THREE.Color(
      mood === 'dawn' || mood === 'newyear'
        ? '#F59E0B'
        : mood === 'snow'
          ? '#7DD3FC'
          : mood === 'meteor'
            ? '#1E3A8A'
            : '#D946EF'
    );
    const c3 = new THREE.Color(
      mood === 'dawn' || mood === 'newyear'
        ? '#FDE68A'
        : mood === 'snow'
          ? '#2DD4BF'
          : '#0EA5E9'
    );

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const u = (rand() - 0.5) * 44;
      const v = (rand() - 0.5) * 14;
      const tilt = layout.milkyWayTilt;
      positions[i3] = (u * Math.cos(tilt) - v * Math.sin(tilt)) * Math.max(0.65, layout.xScale);
      positions[i3 + 1] = u * Math.sin(tilt) + v * Math.cos(tilt);
      positions[i3 + 2] = -16 - rand() * 18;

      const pick = rand();
      const chosen = pick < 0.4 ? c1 : pick < 0.78 ? c2 : c3;
      colors[i3] = chosen.r;
      colors[i3 + 1] = chosen.g;
      colors[i3 + 2] = chosen.b;
    }
    return { pos: positions, col: colors };
  }, [count, mood, layout.milkyWayTilt, layout.xScale]);

  useFrame((_, delta) => {
    if (nebRef.current && !reducedMotion) {
      nebRef.current.rotation.z -= delta * 0.006;
    }
  });

  return (
    <points ref={nebRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[col, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={cloudTexture}
        size={5.8}
        vertexColors
        transparent
        opacity={mood === 'dawn' ? 0.24 : 0.22}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

// ---------------------------------------------------------------------------
// Layer 5: Delicate Astronomical Constellations
// ---------------------------------------------------------------------------
const CONSTELLATIONS: Array<{
  stars: Array<[number, number, number]>;
  edges: Array<[number, number]>;
}> = [
  // Upper-left celestial dipper-like asterism
  {
    stars: [
      [-15.5, 6.8, -25],
      [-13.4, 7.6, -25],
      [-11.8, 6.9, -25],
      [-10.1, 7.2, -25],
      [-9.2, 5.7, -25],
      [-7.4, 5.8, -25],
      [-7.1, 7.4, -25],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
    ],
  },
  // Upper-right crown-like constellation
  {
    stars: [
      [9.5, 7.9, -26],
      [11.0, 6.6, -26],
      [12.7, 7.4, -26],
      [14.2, 6.2, -26],
      [15.8, 7.8, -26],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  // Lower-right delicate diamond constellation
  {
    stars: [
      [12.5, -5.8, -26],
      [14.2, -4.4, -26],
      [15.9, -5.7, -26],
      [14.3, -7.6, -26],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [1, 3],
    ],
  },
  // Lower-left winged asterism
  {
    stars: [
      [-15.2, -3.5, -26],
      [-13.5, -2.4, -26],
      [-12.1, -3.8, -26],
      [-11.0, -2.6, -26],
      [-13.2, -5.2, -26],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [2, 4],
    ],
  },
  // Upper-center faint crescent arc
  {
    stars: [
      [-3.2, 8.8, -27],
      [-1.1, 9.6, -27],
      [1.2, 9.5, -27],
      [3.3, 8.6, -27],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
    ],
  },
];

function ConstellationOverlay({
  flareTexture,
  mood,
  layout,
}: {
  flareTexture: THREE.Texture;
  mood: ResolvedCosmicMood;
  layout: BackgroundLayout;
}) {
  const { linePositions, starPositions } = useMemo(() => {
    const lines: number[] = [];
    const stars: number[] = [];
    const xMult = Math.max(0.46, layout.xScale);
    const yMult = layout.isPortrait ? 1.15 : 1.0;

    CONSTELLATIONS.forEach((c) => {
      c.stars.forEach(([x, y, z]) => stars.push(x * xMult, y * yMult, z));
      c.edges.forEach(([a, b]) => {
        const sA = c.stars[a];
        const sB = c.stars[b];
        lines.push(
          sA[0] * xMult,
          sA[1] * yMult,
          sA[2],
          sB[0] * xMult,
          sB[1] * yMult,
          sB[2]
        );
      });
    });

    return {
      linePositions: new Float32Array(lines),
      starPositions: new Float32Array(stars),
    };
  }, [layout.xScale, layout.isPortrait]);

  const lineColor =
    mood === 'dawn' || mood === 'newyear' ? '#FDE68A' : mood === 'snow' ? '#BAE6FD' : '#C4B5FD';

  return (
    <group>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[linePositions, 3]} />
        </bufferGeometry>
        <lineBasicMaterial
          color={lineColor}
          transparent
          opacity={mood === 'dawn' ? 0.16 : 0.22}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>

      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[starPositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={flareTexture}
          size={1.05}
          color="#FFFFFF"
          transparent
          opacity={0.92}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

// Delicate slowly-precessing astronomical meridian arcs in deep space
function CelestialAstrolabeArcs({
  mood,
  reducedMotion,
  layout,
}: {
  mood: ResolvedCosmicMood;
  reducedMotion: boolean;
  layout: BackgroundLayout;
}) {
  const groupRef = useRef<THREE.Group>(null!);

  useFrame((_, delta) => {
    if (groupRef.current && !reducedMotion) {
      groupRef.current.rotation.z += delta * 0.009;
      groupRef.current.rotation.y += delta * 0.005;
    }
  });

  const color = mood === 'dawn' || mood === 'newyear' ? '#FDE68A' : mood === 'snow' ? '#BAE6FD' : '#A78BFA';

  return (
    <group ref={groupRef} position={[0, 0, -30]} scale={Math.max(0.58, layout.xScale)}>
      <mesh rotation={[0.45, 0.25, 0]}>
        <torusGeometry args={[16.5, 0.03, 6, 96]} />
        <meshBasicMaterial color={color} transparent opacity={0.075} depthWrite={false} />
      </mesh>
      <mesh rotation={[-0.55, 0.15, 0.4]}>
        <torusGeometry args={[19.2, 0.025, 6, 96]} />
        <meshBasicMaterial color={color} transparent opacity={0.06} depthWrite={false} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Layer 6: Twinkling 4-point Diamond Flare Hero Stars
// ---------------------------------------------------------------------------
function TwinklingFlareStars({
  flareTexture,
  mood,
  isLowPerformance,
  reducedMotion,
}: {
  flareTexture: THREE.Texture;
  mood: ResolvedCosmicMood;
  isLowPerformance: boolean;
  reducedMotion: boolean;
}) {
  const matRef = useRef<THREE.PointsMaterial>(null!);
  const count = isLowPerformance ? 36 : 80;

  const { pos, col } = useMemo(() => {
    const rand = createSeededRandom(4404 + mood.length * 19);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#FFFFFF'),
      new THREE.Color('#FEF08A'),
      new THREE.Color('#BAE6FD'),
      new THREE.Color('#F5D0FE'),
    ];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3] = (rand() - 0.5) * 44;
      positions[i3 + 1] = (rand() - 0.5) * 26;
      positions[i3 + 2] = -14 - rand() * 24;

      const c = palette[Math.floor(rand() * palette.length)];
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;
    }
    return { pos: positions, col: colors };
  }, [count, mood]);

  useFrame((state) => {
    if (matRef.current && !reducedMotion) {
      const t = state.clock.elapsedTime;
      matRef.current.opacity = 0.72 + Math.sin(t * 1.45) * 0.2;
      matRef.current.size = 1.25 + Math.sin(t * 1.1 + 0.8) * 0.16;
    }
  });

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[col, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={matRef}
        map={flareTexture}
        size={1.25}
        vertexColors
        transparent
        opacity={0.85}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

// ---------------------------------------------------------------------------
// Layer 7A: Detailed Galaxy Landmarks (Textured Planets, Cassini Rings, Halos)
// ---------------------------------------------------------------------------
function GalaxyLandmarks3D({
  starTexture,
  flareTexture,
  sunbeamTexture,
  isLowPerformance,
  reducedMotion,
  layout,
}: {
  starTexture: THREE.Texture;
  flareTexture: THREE.Texture;
  sunbeamTexture: THREE.Texture;
  isLowPerformance: boolean;
  reducedMotion: boolean;
  layout: BackgroundLayout;
}) {
  const xs = layout.xScale;
  const os = layout.objScale;
  const saturnBaseY = layout.isPortrait ? 5.4 : 2.3;
  const cyanBaseY = layout.isPortrait ? -5.2 : -2.5;
  const moonY = layout.isPortrait ? -6.2 : -4.6;
  const pulsarY = layout.isPortrait ? 8.2 : 5.4;
  const saturnRef = useRef<THREE.Group>(null!);
  const saturnSphereRef = useRef<THREE.Mesh>(null!);
  const moonletOrbitRef = useRef<THREE.Group>(null!);
  const innerMoonOrbitRef = useRef<THREE.Group>(null!);
  const ringBeltRef = useRef<THREE.Points>(null!);
  const cyanPlanetRef = useRef<THREE.Group>(null!);
  const goldMoonRef = useRef<THREE.Mesh>(null!);

  const beltCount = isLowPerformance ? 55 : 130;

  const assets = useMemo(() => {
    const saturnTex = createBandedPlanetTexture(
      ['#3b0764', '#6d28d9', '#a78bfa', '#c084fc', '#f0abfc', '#581c87', '#312e81'],
      501
    );
    const saturnRingTex = createRingTexture('#f5d0fe', '#38bdf8');
    const saturnRingGeom = createRadialRingGeometry(2.05, 3.65, 72);

    const cyanTex = createBandedPlanetTexture(
      ['#082f49', '#0369a1', '#38bdf8', '#7dd3fc', '#0284c7', '#0c4a6e'],
      502
    );
    const cyanRingTex = createRingTexture('#bae6fd', '#818cf8');
    const cyanRingGeom = createRadialRingGeometry(1.42, 2.02, 56);

    const moonTex = createMoonTexture('#FACC15', '#A16207', '#FEF9C3', 503);

    const rand = createSeededRandom(555);
    const beltPos = new Float32Array(beltCount * 3);
    for (let i = 0; i < beltCount; i++) {
      const i3 = i * 3;
      const angle = rand() * Math.PI * 2;
      const r = 2.2 + rand() * 1.65;
      beltPos[i3] = Math.cos(angle) * r;
      beltPos[i3 + 1] = Math.sin(angle) * r;
      beltPos[i3 + 2] = (rand() - 0.5) * 0.14;
    }

    return {
      saturnTex,
      saturnRingTex,
      saturnRingGeom,
      cyanTex,
      cyanRingTex,
      cyanRingGeom,
      moonTex,
      beltPos,
    };
  }, [beltCount]);

  useEffect(() => {
    return () => {
      assets.saturnTex.dispose();
      assets.saturnRingTex.dispose();
      assets.saturnRingGeom.dispose();
      assets.cyanTex.dispose();
      assets.cyanRingTex.dispose();
      assets.cyanRingGeom.dispose();
      assets.moonTex.dispose();
    };
  }, [assets]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (saturnRef.current) {
      saturnRef.current.position.y = saturnBaseY + Math.sin(t * 0.35) * 0.35;
    }
    if (saturnSphereRef.current) {
      saturnSphereRef.current.rotation.y += delta * 0.08;
    }
    if (moonletOrbitRef.current) {
      moonletOrbitRef.current.rotation.y += delta * 0.32;
    }
    if (innerMoonOrbitRef.current) {
      innerMoonOrbitRef.current.rotation.y -= delta * 0.48;
    }
    if (ringBeltRef.current) {
      ringBeltRef.current.rotation.z += delta * 0.12;
    }
    if (cyanPlanetRef.current) {
      cyanPlanetRef.current.rotation.y += delta * 0.12;
      cyanPlanetRef.current.position.y = cyanBaseY + Math.cos(t * 0.3) * 0.42;
    }
    if (goldMoonRef.current) {
      goldMoonRef.current.rotation.y += delta * 0.14;
    }
  });

  return (
    <group>
      {/* Hero Ringed Gas Giant with Atmospheric Halo, Dust Belt & Twin Orbiting Moonlets */}
      <group ref={saturnRef} position={[-8.6 * xs, saturnBaseY, -15]} scale={os}>
        <mesh ref={saturnSphereRef}>
          <sphereGeometry args={[1.55, 40, 40]} />
          <meshStandardMaterial
            map={assets.saturnTex}
            roughness={0.55}
            metalness={0.12}
            emissive="#4C1D95"
            emissiveIntensity={0.22}
          />
        </mesh>
        {/* Soft atmospheric rim glow */}
        <mesh>
          <sphereGeometry args={[1.72, 32, 32]} />
          <meshBasicMaterial
            color="#C084FC"
            transparent
            opacity={0.14}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* Concentric Cassini Ring + Orbiting Icy Dust Belt */}
        <group rotation={[Math.PI / 2.8, 0.24, -0.18]}>
          <mesh geometry={assets.saturnRingGeom}>
            <meshBasicMaterial
              map={assets.saturnRingTex}
              side={THREE.DoubleSide}
              transparent
              opacity={0.85}
              depthWrite={false}
            />
          </mesh>
          <points ref={ringBeltRef}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[assets.beltPos, 3]} />
            </bufferGeometry>
            <pointsMaterial
              map={starTexture}
              size={0.14}
              color="#F5D0FE"
              transparent
              opacity={0.78}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </points>
        </group>
        {/* Gossamer outer orbital path */}
        <mesh rotation={[Math.PI / 2.65, 0.22, -0.16]}>
          <torusGeometry args={[4.1, 0.015, 6, 72]} />
          <meshBasicMaterial color="#E0F2FE" transparent opacity={0.2} />
        </mesh>
        {/* Outer ice moonlet */}
        <group ref={moonletOrbitRef} rotation={[0.25, 0, -0.15]}>
          <mesh position={[4.1, 0.25, 0]}>
            <sphereGeometry args={[0.18, 16, 16]} />
            <meshStandardMaterial
              color="#E0F2FE"
              emissive="#7DD3FC"
              emissiveIntensity={0.4}
              roughness={0.4}
            />
          </mesh>
        </group>
        {/* Inner rose moonlet */}
        <group ref={innerMoonOrbitRef} rotation={[-0.22, 0.6, 0.1]}>
          <mesh position={[2.65, -0.18, 0]}>
            <sphereGeometry args={[0.11, 14, 14]} />
            <meshStandardMaterial
              color="#FBCFE8"
              emissive="#E879F9"
              emissiveIntensity={0.5}
              roughness={0.35}
            />
          </mesh>
        </group>
      </group>

      {/* Banded Aqua-Cyan Exoplanet with Gossamer Ring */}
      <group ref={cyanPlanetRef} position={[9.4 * xs, cyanBaseY, -13.5]} scale={os}>
        <mesh>
          <sphereGeometry args={[1.1, 36, 36]} />
          <meshStandardMaterial
            map={assets.cyanTex}
            roughness={0.45}
            metalness={0.2}
            emissive="#0369A1"
            emissiveIntensity={0.28}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[1.24, 28, 28]} />
          <meshBasicMaterial
            color="#38BDF8"
            transparent
            opacity={0.16}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh geometry={assets.cyanRingGeom} rotation={[Math.PI / 2.4, -0.35, 0.2]}>
          <meshBasicMaterial
            map={assets.cyanRingTex}
            side={THREE.DoubleSide}
            transparent
            opacity={0.55}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Cratered Golden Orbital Moon */}
      <group position={[-4.4 * Math.max(0.55, xs), moonY, -10.2]} scale={os}>
        <mesh ref={goldMoonRef}>
          <sphereGeometry args={[0.56, 28, 28]} />
          <meshStandardMaterial
            map={assets.moonTex}
            roughness={0.68}
            metalness={0.08}
            emissive="#CA8A04"
            emissiveIntensity={0.3}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.68, 24, 24]} />
          <meshBasicMaterial
            color="#FDE047"
            transparent
            opacity={0.14}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Radiant Pulsar Star with Polar Light Jets & Accretion Disk */}
      <PulsarStar3D
        position={[11.8 * xs, pulsarY, -21]}
        flareTexture={flareTexture}
        sunbeamTexture={sunbeamTexture}
        reducedMotion={reducedMotion}
        scale={os}
      />

      {/* Drifting Mineral-Veined Space Asteroids in far margins */}
      <SpaceAsteroids3D reducedMotion={reducedMotion} layout={layout} />
    </group>
  );
}

function PulsarStar3D({
  position,
  flareTexture,
  sunbeamTexture,
  reducedMotion,
  scale = 1,
}: {
  position: [number, number, number];
  flareTexture: THREE.Texture;
  sunbeamTexture: THREE.Texture;
  reducedMotion: boolean;
  scale?: number;
}) {
  const groupRef = useRef<THREE.Group>(null!);
  const coreRef = useRef<THREE.Mesh>(null!);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    if (groupRef.current) {
      groupRef.current.rotation.z += delta * 0.14;
    }
    if (coreRef.current) {
      const s = 1 + Math.sin(state.clock.elapsedTime * 2.6) * 0.12;
      coreRef.current.scale.setScalar(s);
    }
  });

  return (
    <group ref={groupRef} position={position} rotation={[0.2, 0, -0.52]} scale={scale}>
      {/* Bright core */}
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.38, 20, 20]} />
        <meshBasicMaterial color="#FFFFFF" />
      </mesh>
      {/* Opposing polar light jets */}
      <mesh position={[0, 2.5, 0]}>
        <planeGeometry args={[0.9, 5.0]} />
        <meshBasicMaterial
          map={sunbeamTexture}
          color="#67E8F9"
          transparent
          opacity={0.55}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, -2.5, 0]} rotation={[0, 0, Math.PI]}>
        <planeGeometry args={[0.9, 5.0]} />
        <meshBasicMaterial
          map={sunbeamTexture}
          color="#C084FC"
          transparent
          opacity={0.5}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Tilted accretion disk */}
      <mesh rotation={[Math.PI / 2.2, 0, 0]}>
        <ringGeometry args={[0.55, 1.85, 48]} />
        <meshBasicMaterial
          color="#A78BFA"
          side={THREE.DoubleSide}
          transparent
          opacity={0.35}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      {/* 4-point diamond flare */}
      <mesh>
        <planeGeometry args={[3.4, 3.4]} />
        <meshBasicMaterial
          map={flareTexture}
          color="#E0F2FE"
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function SpaceAsteroids3D({
  reducedMotion,
  layout,
}: {
  reducedMotion: boolean;
  layout: BackgroundLayout;
}) {
  const r1 = useRef<THREE.Group>(null!);
  const r2 = useRef<THREE.Group>(null!);
  const xs = layout.xScale;
  const os = layout.objScale;
  const y1 = layout.isPortrait ? -7.2 : -3.8;
  const y2 = layout.isPortrait ? 3.4 : 2.6;

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (r1.current) {
      r1.current.rotation.x += delta * 0.14;
      r1.current.rotation.y += delta * 0.18;
      r1.current.position.y = y1 + Math.sin(t * 0.5) * 0.25;
    }
    if (r2.current) {
      r2.current.rotation.x -= delta * 0.12;
      r2.current.rotation.z += delta * 0.16;
      r2.current.position.y = y2 + Math.cos(t * 0.42) * 0.22;
    }
  });

  return (
    <group>
      <group ref={r1} position={[-13.2 * xs, y1, -16.5]} scale={os}>
        <mesh scale={[1.15, 0.85, 1]}>
          <dodecahedronGeometry args={[0.62, 0]} />
          <meshStandardMaterial color="#312E81" roughness={0.82} metalness={0.2} />
        </mesh>
        <mesh position={[0.45, 0.25, 0.35]}>
          <octahedronGeometry args={[0.18, 0]} />
          <meshStandardMaterial color="#E879F9" emissive="#C084FC" emissiveIntensity={0.8} roughness={0.2} />
        </mesh>
      </group>
      <group ref={r2} position={[12.8 * xs, y2, -18.5]} scale={os}>
        <mesh scale={[0.95, 1.1, 0.85]}>
          <dodecahedronGeometry args={[0.52, 0]} />
          <meshStandardMaterial color="#1E293B" roughness={0.85} metalness={0.25} />
        </mesh>
        <mesh position={[-0.38, -0.2, 0.32]}>
          <octahedronGeometry args={[0.15, 0]} />
          <meshStandardMaterial color="#67E8F9" emissive="#22D3EE" emissiveIntensity={0.85} roughness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

// Occasional distant shooting star streaks for Galaxy mood
function DistantShootingStars({
  isLowPerformance,
  reducedMotion,
  layout,
}: {
  isLowPerformance: boolean;
  reducedMotion: boolean;
  layout: BackgroundLayout;
}) {
  const geomRef = useRef<THREE.BufferGeometry>(null!);
  const count = isLowPerformance ? 2 : 5;
  const xSpan = Math.max(0.52, layout.xScale);

  const metaRef = useRef<
    Array<{ x: number; y: number; z: number; vx: number; vy: number; len: number; delay: number; timer: number }>
  >([]);

  const buffers = useMemo(() => {
    const positions = new Float32Array(count * 6);
    const colors = new Float32Array(count * 6);
    const head = new THREE.Color('#FFFFFF');
    const tail = new THREE.Color('#6D4AFF');

    for (let i = 0; i < count; i++) {
      const i6 = i * 6;
      colors[i6] = head.r;
      colors[i6 + 1] = head.g;
      colors[i6 + 2] = head.b;
      colors[i6 + 3] = tail.r;
      colors[i6 + 4] = tail.g;
      colors[i6 + 5] = tail.b;
    }
    return { positions, colors };
  }, [count]);

  useEffect(() => {
    const rand = createSeededRandom(6006);
    metaRef.current = Array.from({ length: count }, (_, i) => ({
      x: (-10 + rand() * 34) * xSpan,
      y: 6 + rand() * 10,
      z: -18 - rand() * 10,
      vx: -(7 + rand() * 5),
      vy: -(3.6 + rand() * 2.4),
      len: 2.2 + rand() * 1.4,
      delay: i * 2.6 + rand() * 1.5,
      timer: 0,
    }));
  }, [count, xSpan]);

  useFrame((_, delta) => {
    if (!geomRef.current || reducedMotion) return;
    const posAttr = geomRef.current.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const meta = metaRef.current;

    for (let i = 0; i < meta.length; i++) {
      const m = meta[i];
      m.timer += delta;
      const i6 = i * 6;

      if (m.timer < m.delay) {
        arr[i6] = arr[i6 + 1] = arr[i6 + 2] = 999;
        arr[i6 + 3] = arr[i6 + 4] = arr[i6 + 5] = 999;
        continue;
      }

      m.x += m.vx * delta;
      m.y += m.vy * delta;
      const mag = Math.hypot(m.vx, m.vy);
      const dx = (m.vx / mag) * m.len;
      const dy = (m.vy / mag) * m.len;

      arr[i6] = m.x;
      arr[i6 + 1] = m.y;
      arr[i6 + 2] = m.z;
      arr[i6 + 3] = m.x - dx;
      arr[i6 + 4] = m.y - dy;
      arr[i6 + 5] = m.z;

      if (m.x < -24 || m.y < -14) {
        m.x = 12 + ((i * 5.3) % 14);
        m.y = 7 + ((i * 3.1) % 8);
        m.timer = 0;
        m.delay = 2.8 + (i % 3) * 1.9;
      }
    }
    posAttr.needsUpdate = true;
  });

  if (reducedMotion) return null;

  return (
    <lineSegments>
      <bufferGeometry ref={geomRef}>
        <bufferAttribute attach="attributes-position" args={[buffers.positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[buffers.colors, 3]} />
      </bufferGeometry>
      <lineBasicMaterial
        vertexColors
        transparent
        opacity={0.78}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </lineSegments>
  );
}

// ---------------------------------------------------------------------------
// Layer 7B: Detailed Christmas Scenery & Crystalline Snowfall
// ---------------------------------------------------------------------------
function ChristmasTree3D({
  position,
  scale = 1,
  reducedMotion,
  seed = 700,
}: {
  position: [number, number, number];
  scale?: number;
  reducedMotion: boolean;
  seed?: number;
}) {
  const treeRef = useRef<THREE.Group>(null!);
  const starRef = useRef<THREE.Mesh>(null!);

  const fairyLights = useMemo(() => {
    const rand = createSeededRandom(seed);
    const pts: Array<{ pos: [number, number, number]; color: string }> = [];
    const colors = ['#FEF08A', '#FDE047', '#F9A8D4', '#7DD3FC'];
    const total = 22;
    for (let i = 0; i < total; i++) {
      const t = i / (total - 1);
      const y = -0.15 + t * 3.25;
      const radius = 1.62 * (1 - t * 0.72);
      const angle = t * Math.PI * 6.5;
      pts.push({
        pos: [Math.cos(angle) * radius, y, Math.sin(angle) * radius],
        color: colors[Math.floor(rand() * colors.length)],
      });
    }
    return pts;
  }, [seed]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    if (treeRef.current) {
      treeRef.current.rotation.y += delta * 0.1;
    }
    if (starRef.current) {
      starRef.current.rotation.y += delta * 0.75;
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.12;
      starRef.current.scale.setScalar(pulse);
    }
  });

  const ornaments: Array<{ pos: [number, number, number]; color: string }> = [
    { pos: [0.95, 0.25, 0.65], color: '#EF4444' },
    { pos: [-0.82, 0.42, 0.7], color: '#FACC15' },
    { pos: [0.12, 0.2, -1.08], color: '#38BDF8' },
    { pos: [-0.72, 1.32, -0.52], color: '#F472B6' },
    { pos: [0.68, 1.42, 0.5], color: '#FACC15' },
    { pos: [0.42, 2.25, -0.4], color: '#EF4444' },
    { pos: [-0.4, 2.38, 0.36], color: '#38BDF8' },
  ];

  const tiers = [
    { y: 0.25, r: 1.72, h: 1.65, color: '#14532D', emissive: '#052E16' },
    { y: 1.25, r: 1.4, h: 1.5, color: '#15803D', emissive: '#064E3B' },
    { y: 2.18, r: 1.04, h: 1.35, color: '#16A34A', emissive: '#065F46' },
    { y: 3.0, r: 0.68, h: 1.1, color: '#22C55E', emissive: '#047857' },
  ];

  return (
    <group ref={treeRef} position={position} scale={scale}>
      {/* Trunk */}
      <mesh position={[0, -0.82, 0]}>
        <cylinderGeometry args={[0.26, 0.34, 1.0, 12]} />
        <meshStandardMaterial color="#78350F" roughness={0.85} />
      </mesh>

      {/* Pine Tiers + Frosted Snow-Dusted Rim Rings */}
      {tiers.map((tier, idx) => (
        <group key={idx} position={[0, tier.y, 0]}>
          <mesh>
            <coneGeometry args={[tier.r, tier.h, 20]} />
            <meshStandardMaterial
              color={tier.color}
              roughness={0.62}
              emissive={tier.emissive}
              emissiveIntensity={0.28}
            />
          </mesh>
          <mesh position={[0, -tier.h * 0.44, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[tier.r * 0.92, 0.08, 8, 24]} />
            <meshStandardMaterial
              color="#E0F2FE"
              emissive="#BAE6FD"
              emissiveIntensity={0.18}
              roughness={0.7}
            />
          </mesh>
        </group>
      ))}

      {/* Double-layered Star Topper */}
      <mesh ref={starRef} position={[0, 3.8, 0]}>
        <octahedronGeometry args={[0.32, 0]} />
        <meshStandardMaterial color="#FDE047" emissive="#FACC15" emissiveIntensity={1.45} roughness={0.18} />
      </mesh>

      {/* Ornaments */}
      {ornaments.map((orn, idx) => (
        <mesh key={idx} position={orn.pos}>
          <sphereGeometry args={[0.14, 12, 12]} />
          <meshStandardMaterial
            color={orn.color}
            emissive={orn.color}
            emissiveIntensity={0.72}
            roughness={0.22}
          />
        </mesh>
      ))}

      {/* Helical Fairy Lights */}
      {fairyLights.map((l, idx) => (
        <mesh key={`light-${idx}`} position={l.pos}>
          <sphereGeometry args={[0.055, 8, 8]} />
          <meshBasicMaterial color={l.color} />
        </mesh>
      ))}
    </group>
  );
}

function SnowyCabin3D({
  position,
  scale = 1,
  rotationY = 0,
  reducedMotion,
}: {
  position: [number, number, number];
  scale?: number;
  rotationY?: number;
  reducedMotion: boolean;
}) {
  const s1 = useRef<THREE.Mesh>(null!);
  const s2 = useRef<THREE.Mesh>(null!);
  const s3 = useRef<THREE.Mesh>(null!);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    const puffs = [s1.current, s2.current, s3.current];
    puffs.forEach((p, idx) => {
      if (!p) return;
      const phase = ((t * 0.32 + idx * 0.33) % 1);
      p.position.y = 1.65 + phase * 1.4;
      p.position.x = 0.58 + Math.sin(phase * 4 + idx) * 0.14;
      const sc = 0.7 + phase * 1.1;
      p.scale.setScalar(sc);
      const mat = p.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - phase) * 0.32;
    });
  });

  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      {/* Timber cabin body */}
      <mesh position={[0, 0.32, 0]}>
        <boxGeometry args={[1.65, 1.05, 1.25]} />
        <meshStandardMaterial color="#451A03" roughness={0.85} />
      </mesh>
      {/* Stone chimney */}
      <mesh position={[0.56, 1.25, -0.15]}>
        <boxGeometry args={[0.3, 0.85, 0.3]} />
        <meshStandardMaterial color="#475569" roughness={0.9} />
      </mesh>
      {/* Pitched dark roof */}
      <mesh position={[0, 1.18, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.42, 0.96, 4]} />
        <meshStandardMaterial color="#334155" roughness={0.78} />
      </mesh>
      {/* Snow blanket cap on roof */}
      <mesh position={[0, 1.26, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.38, 0.88, 4]} />
        <meshStandardMaterial color="#E0F2FE" emissive="#BAE6FD" emissiveIntensity={0.2} roughness={0.7} />
      </mesh>
      {/* Warm glowing amber windows */}
      <mesh position={[-0.36, 0.36, 0.64]}>
        <planeGeometry args={[0.38, 0.38]} />
        <meshBasicMaterial color="#FDE68A" />
      </mesh>
      <mesh position={[0.36, 0.36, 0.64]}>
        <planeGeometry args={[0.38, 0.38]} />
        <meshBasicMaterial color="#FBBF24" />
      </mesh>
      {/* Warm doorway light spill on snow */}
      <mesh position={[0, -0.2, 0.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.2, 0.7]} />
        <meshBasicMaterial color="#FDE68A" transparent opacity={0.18} depthWrite={false} />
      </mesh>
      {/* Soft rising chimney smoke puffs */}
      <mesh ref={s1} position={[0.58, 1.8, -0.15]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshBasicMaterial color="#E2E8F0" transparent opacity={0.24} depthWrite={false} />
      </mesh>
      <mesh ref={s2} position={[0.58, 2.2, -0.15]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshBasicMaterial color="#E2E8F0" transparent opacity={0.18} depthWrite={false} />
      </mesh>
      <mesh ref={s3} position={[0.58, 2.6, -0.15]}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshBasicMaterial color="#E2E8F0" transparent opacity={0.12} depthWrite={false} />
      </mesh>
    </group>
  );
}

function AlpinePeak({
  position,
  radius,
  height,
}: {
  position: [number, number, number];
  radius: number;
  height: number;
}) {
  return (
    <group position={position}>
      <mesh>
        <coneGeometry args={[radius, height, 5]} />
        <meshStandardMaterial color="#0F172A" emissive="#0C4A6E" emissiveIntensity={0.18} roughness={0.95} />
      </mesh>
      {/* Snow cap */}
      <mesh position={[0, height * 0.3, 0]}>
        <coneGeometry args={[radius * 0.42, height * 0.42, 5]} />
        <meshStandardMaterial color="#DBEAFE" emissive="#7DD3FC" emissiveIntensity={0.22} roughness={0.75} />
      </mesh>
    </group>
  );
}

function ChristmasScenery3D({
  cloudTexture,
  flareTexture,
  reducedMotion,
  layout,
}: {
  cloudTexture: THREE.Texture;
  flareTexture: THREE.Texture;
  reducedMotion: boolean;
  layout: BackgroundLayout;
}) {
  const xs = layout.xScale;
  const os = layout.objScale;
  const moonY = layout.isPortrait ? 7.6 : 4.6;
  const prism1Y = layout.isPortrait ? 3.2 : 1.6;
  const prism2Y = layout.isPortrait ? 3.6 : 2.0;
  const cabinLY = layout.isPortrait ? -6.2 : -4.4;
  const cabinRY = layout.isPortrait ? -6.6 : -4.9;
  const tree1Y = layout.isPortrait ? -4.8 : -2.9;
  const tree2Y = layout.isPortrait ? -5.2 : -3.4;
  const tree3Y = layout.isPortrait ? -6.0 : -4.4;
  const tree4Y = layout.isPortrait ? -6.2 : -4.6;
  const hill1Y = layout.isPortrait ? -11.4 : -10.8;
  const hill2Y = layout.isPortrait ? -12.0 : -11.4;
  const moonRef = useRef<THREE.Group>(null!);
  const prism1Ref = useRef<THREE.Mesh>(null!);
  const prism2Ref = useRef<THREE.Mesh>(null!);
  const hill1Ref = useRef<THREE.Mesh>(null!);
  const hill2Ref = useRef<THREE.Mesh>(null!);
  const snowGrowthRef = useRef(0);

  const frostMoonTex = useMemo(
    () => createMoonTexture('#E0F2FE', '#60A5FA', '#FFFFFF', 711),
    []
  );
  const trailPts = useMemo(() => {
    const pts: number[] = [];
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      pts.push((2.0 + t * 8.5) * xs, (moonY + 1.6) - Math.sin(t * Math.PI) * 2.1 + t * 0.4, -18);
    }
    return new Float32Array(pts);
  }, [xs, moonY]);

  useEffect(() => {
    return () => frostMoonTex.dispose();
  }, [frostMoonTex]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    snowGrowthRef.current = Math.min(1, snowGrowthRef.current + delta / 80);
    if (hill1Ref.current) {
      hill1Ref.current.scale.y = 0.86 + snowGrowthRef.current * 0.24;
    }
    if (hill2Ref.current) {
      hill2Ref.current.scale.y = 0.9 + snowGrowthRef.current * 0.26;
    }
    if (moonRef.current) {
      moonRef.current.position.y = moonY + Math.sin(t * 0.35) * 0.22;
    }
    if (prism1Ref.current) {
      prism1Ref.current.rotation.y += delta * 0.35;
      prism1Ref.current.position.y = prism1Y + Math.sin(t * 0.8) * 0.22;
    }
    if (prism2Ref.current) {
      prism2Ref.current.rotation.y -= delta * 0.28;
      prism2Ref.current.position.y = prism2Y + Math.cos(t * 0.7) * 0.24;
    }
  });

  return (
    <group>
      {/* Distant Snow-Capped Alpine Mountain Range */}
      <group position={[0, layout.isPortrait ? -7.2 : -5.8, -23.5]} scale={[Math.max(0.68, xs), os, 1]}>
        <AlpinePeak position={[-15, 1.5, 0]} radius={6.5} height={10.5} />
        <AlpinePeak position={[-7.5, 0.2, -1]} radius={5.8} height={8.4} />
        <AlpinePeak position={[0.5, -0.5, -1.5]} radius={6.2} height={7.2} />
        <AlpinePeak position={[8.5, 0.6, -0.8]} radius={6.0} height={8.8} />
        <AlpinePeak position={[16, 1.8, 0.2]} radius={7.0} height={11.0} />
      </group>

      {/* Distant Moonlit Snow Hills along lower horizon (soft matte winter tones, thickening gently) */}
      <mesh ref={hill1Ref} position={[-10 * xs, hill1Y, -19]} scale={[2.6, 0.86, 1]}>
        <sphereGeometry args={[5.5, 28, 18]} />
        <meshStandardMaterial color="#94A3B8" emissive="#CBD5E1" emissiveIntensity={0.14} roughness={0.96} />
      </mesh>
      <mesh ref={hill2Ref} position={[9 * xs, hill2Y, -21]} scale={[3.0, 0.9, 1]}>
        <sphereGeometry args={[5.5, 28, 18]} />
        <meshStandardMaterial color="#64748B" emissive="#94A3B8" emissiveIntensity={0.12} roughness={0.96} />
      </mesh>

      {/* Cozy Glowing Winter Cabins */}
      <SnowyCabin3D position={[-10.9 * xs, cabinLY, -15.2]} scale={0.92 * os} rotationY={0.36} reducedMotion={reducedMotion} />
      <SnowyCabin3D position={[11.4 * xs, cabinRY, -17.6]} scale={0.78 * os} rotationY={-0.42} reducedMotion={reducedMotion} />

      {/* Hero Flanking Snow-Dusted Pine Trees + Wrapped Gift Boxes */}
      <group position={[-8.6 * xs, tree1Y, -13.5]} scale={os}>
        <ChristmasTree3D position={[0, 0, 0]} scale={1.12} reducedMotion={reducedMotion} seed={701} />
        <mesh position={[-0.75, -1.15, 0.8]}>
          <boxGeometry args={[0.45, 0.4, 0.45]} />
          <meshStandardMaterial color="#EF4444" roughness={0.4} />
        </mesh>
        <mesh position={[0.65, -1.18, 0.85]}>
          <boxGeometry args={[0.38, 0.34, 0.38]} />
          <meshStandardMaterial color="#FACC15" roughness={0.35} />
        </mesh>
      </group>
      <group position={[9.2 * xs, tree2Y, -15.8]} scale={os}>
        <ChristmasTree3D position={[0, 0, 0]} scale={0.86} reducedMotion={reducedMotion} seed={702} />
        <mesh position={[0.55, -0.95, 0.7]}>
          <boxGeometry args={[0.38, 0.32, 0.38]} />
          <meshStandardMaterial color="#38BDF8" roughness={0.4} />
        </mesh>
      </group>
      <ChristmasTree3D position={[-12.8 * xs, tree3Y, -19]} scale={0.62 * os} reducedMotion={reducedMotion} seed={703} />
      <ChristmasTree3D position={[12.8 * xs, tree4Y, -20.5]} scale={0.56 * os} reducedMotion={reducedMotion} seed={704} />

      {/* Floating translucent ice-prism crystals on side margins */}
      <mesh ref={prism1Ref} position={[-11.8 * xs, prism1Y, -15.5]} scale={os}>
        <octahedronGeometry args={[0.42, 0]} />
        <meshStandardMaterial
          color="#BAE6FD"
          emissive="#38BDF8"
          emissiveIntensity={0.55}
          transparent
          opacity={0.78}
          roughness={0.12}
        />
      </mesh>
      <mesh ref={prism2Ref} position={[11.6 * xs, prism2Y, -16.8]} scale={os}>
        <octahedronGeometry args={[0.36, 0]} />
        <meshStandardMaterial
          color="#E0F2FE"
          emissive="#7DD3FC"
          emissiveIntensity={0.6}
          transparent
          opacity={0.76}
          roughness={0.12}
        />
      </mesh>

      {/* Subtle golden starlight trail arching near the winter moon */}
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[trailPts, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={flareTexture}
          size={0.72}
          color="#FEF08A"
          transparent
          opacity={0.65}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>

      {/* Soft valley frost mist */}
      <mesh position={[0, -5.8, -20.5]}>
        <planeGeometry args={[36, 6]} />
        <meshBasicMaterial
          map={cloudTexture}
          color="#BAE6FD"
          transparent
          opacity={0.16}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Luminous Cratered Winter Moon with Double Ice Halo */}
      <group ref={moonRef} position={[6.8 * xs, moonY, -15.5]} scale={os}>
        <mesh>
          <sphereGeometry args={[1.22, 32, 32]} />
          <meshStandardMaterial
            map={frostMoonTex}
            emissive="#7DD3FC"
            emissiveIntensity={0.48}
            roughness={0.45}
          />
        </mesh>
        <mesh>
          <ringGeometry args={[1.55, 1.85, 48]} />
          <meshBasicMaterial color="#BAE6FD" side={THREE.DoubleSide} transparent opacity={0.24} depthWrite={false} />
        </mesh>
        <mesh>
          <ringGeometry args={[2.1, 2.55, 48]} />
          <meshBasicMaterial color="#7DD3FC" side={THREE.DoubleSide} transparent opacity={0.1} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

function SnowfallOverlay({
  snowflakeTexture,
  dotTexture,
  isLowPerformance,
  reducedMotion,
}: {
  snowflakeTexture: THREE.Texture;
  dotTexture: THREE.Texture;
  isLowPerformance: boolean;
  reducedMotion: boolean;
}) {
  const crystalRef = useRef<THREE.Points>(null!);
  const mistRef = useRef<THREE.Points>(null!);
  const crystalCount = isLowPerformance ? 75 : 170;
  const mistCount = isLowPerformance ? 130 : 300;

  const crystalData = useMemo(() => {
    const rand = createSeededRandom(8001);
    const pos = new Float32Array(crystalCount * 3);
    const spd = new Float32Array(crystalCount);
    for (let i = 0; i < crystalCount; i++) {
      const i3 = i * 3;
      pos[i3] = (rand() - 0.5) * 28;
      pos[i3 + 1] = (rand() - 0.5) * 22;
      pos[i3 + 2] = -rand() * 10 + 4;
      spd[i] = 0.65 + rand() * 1.1;
    }
    return { pos, spd };
  }, [crystalCount]);

  const mistData = useMemo(() => {
    const rand = createSeededRandom(8002);
    const pos = new Float32Array(mistCount * 3);
    const spd = new Float32Array(mistCount);
    for (let i = 0; i < mistCount; i++) {
      const i3 = i * 3;
      pos[i3] = (rand() - 0.5) * 32;
      pos[i3 + 1] = (rand() - 0.5) * 24;
      pos[i3 + 2] = -rand() * 16 - 2;
      spd[i] = 0.9 + rand() * 1.3;
    }
    return { pos, spd };
  }, [mistCount]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;

    if (crystalRef.current) {
      const attr = crystalRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < crystalCount; i++) {
        const i3 = i * 3;
        arr[i3 + 1] -= crystalData.spd[i] * delta;
        arr[i3] += Math.sin(t * 0.75 + i) * 0.3 * delta;
        if (arr[i3 + 1] < -11) arr[i3 + 1] = 11;
      }
      attr.needsUpdate = true;
    }

    if (mistRef.current) {
      const attr = mistRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      for (let i = 0; i < mistCount; i++) {
        const i3 = i * 3;
        arr[i3 + 1] -= mistData.spd[i] * delta;
        arr[i3] += Math.cos(t * 0.6 + i * 0.5) * 0.18 * delta;
        if (arr[i3 + 1] < -12) arr[i3 + 1] = 12;
      }
      attr.needsUpdate = true;
    }
  });

  return (
    <group>
      <points ref={crystalRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[crystalData.pos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={snowflakeTexture}
          size={0.44}
          color="#FFFFFF"
          transparent
          opacity={0.86}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
      <points ref={mistRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[mistData.pos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={dotTexture}
          size={0.18}
          color="#E0F2FE"
          transparent
          opacity={0.62}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Layer 7C: Midnight Meteor Scenery & True Elongated Meteor Streaks
// ---------------------------------------------------------------------------
function MeteorScenery3D({
  cloudTexture,
  reducedMotion,
  layout,
}: {
  cloudTexture: THREE.Texture;
  reducedMotion: boolean;
  layout: BackgroundLayout;
}) {
  const xs = layout.xScale;
  const os = layout.objScale;
  const moonY = layout.isPortrait ? 7.4 : 4.2;
  const crystalY = layout.isPortrait ? -5.4 : -2.2;
  const moonGroup = useRef<THREE.Group>(null!);
  const cloudWispRef = useRef<THREE.Mesh>(null!);
  const crystalGroup = useRef<THREE.Group>(null!);
  const gyro1Ref = useRef<THREE.Mesh>(null!);
  const gyro2Ref = useRef<THREE.Mesh>(null!);
  const gyro3Ref = useRef<THREE.Mesh>(null!);
  const shardsRef = useRef<THREE.Group>(null!);

  const superMoonTex = useMemo(
    () => createMoonTexture('#E2E8F0', '#475569', '#F8FAFC', 901),
    []
  );
  const ringGeom = useMemo(() => createRadialRingGeometry(1.75, 2.35, 56), []);
  const ringTex = useMemo(() => createRingTexture('#67E8F9', '#818CF8'), []);

  const shardOffsets = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        angle: (i / 6) * Math.PI * 2,
        radius: 1.55 + (i % 2) * 0.45,
        y: ((i % 3) - 1) * 0.55,
      })),
    []
  );

  useEffect(() => {
    return () => {
      superMoonTex.dispose();
      ringGeom.dispose();
      ringTex.dispose();
    };
  }, [superMoonTex, ringGeom, ringTex]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (moonGroup.current) {
      moonGroup.current.position.y = moonY + Math.sin(t * 0.35) * 0.22;
    }
    if (cloudWispRef.current) {
      cloudWispRef.current.position.x = -0.3 + Math.sin(t * 0.22) * 0.9;
    }
    if (crystalGroup.current) {
      crystalGroup.current.rotation.y += delta * 0.16;
    }
    if (gyro1Ref.current) gyro1Ref.current.rotation.z += delta * 0.24;
    if (gyro2Ref.current) gyro2Ref.current.rotation.x -= delta * 0.3;
    if (gyro3Ref.current) gyro3Ref.current.rotation.y += delta * 0.38;
    if (shardsRef.current) shardsRef.current.rotation.y -= delta * 0.42;
  });

  return (
    <group>
      {/* Cratered Supermoon with Corona, Orbital Ring & Drifting Cloud Wisp */}
      <group ref={moonGroup} position={[-7.5 * xs, moonY, -14.5]} scale={os}>
        <mesh>
          <sphereGeometry args={[1.38, 36, 36]} />
          <meshStandardMaterial
            map={superMoonTex}
            emissive="#67E8F9"
            emissiveIntensity={0.34}
            roughness={0.48}
          />
        </mesh>
        <mesh>
          <sphereGeometry args={[1.58, 28, 28]} />
          <meshBasicMaterial
            color="#38BDF8"
            transparent
            opacity={0.14}
            side={THREE.BackSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh geometry={ringGeom} rotation={[Math.PI / 2.4, 0.18, 0]}>
          <meshBasicMaterial
            map={ringTex}
            side={THREE.DoubleSide}
            transparent
            opacity={0.5}
            depthWrite={false}
          />
        </mesh>
        <mesh ref={cloudWispRef} position={[-0.3, -0.75, 1.55]}>
          <planeGeometry args={[4.4, 1.8]} />
          <meshBasicMaterial
            map={cloudTexture}
            color="#94A3B8"
            transparent
            opacity={0.28}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Nested Rotating Celestial Astrolabe & Orbiting Crystal Shards */}
      <group ref={crystalGroup} position={[8.6 * xs, crystalY, -13.5]} scale={os}>
        <mesh>
          <octahedronGeometry args={[0.92, 0]} />
          <meshStandardMaterial
            color="#6366F1"
            emissive="#22D3EE"
            emissiveIntensity={0.58}
            roughness={0.18}
            metalness={0.55}
          />
        </mesh>
        <mesh ref={gyro1Ref} rotation={[Math.PI / 2.2, 0.4, 0]}>
          <torusGeometry args={[1.75, 0.022, 8, 64]} />
          <meshBasicMaterial color="#67E8F9" transparent opacity={0.6} />
        </mesh>
        <mesh ref={gyro2Ref} rotation={[Math.PI / 3.2, -0.5, 0.2]}>
          <torusGeometry args={[2.12, 0.018, 8, 64]} />
          <meshBasicMaterial color="#FDE047" transparent opacity={0.42} />
        </mesh>
        <mesh ref={gyro3Ref} rotation={[Math.PI / 1.5, 0.25, -0.45]}>
          <torusGeometry args={[2.46, 0.014, 8, 64]} />
          <meshBasicMaterial color="#A5B4FC" transparent opacity={0.34} />
        </mesh>
        <group ref={shardsRef}>
          {shardOffsets.map((s, idx) => (
            <mesh
              key={idx}
              position={[Math.cos(s.angle) * s.radius, s.y, Math.sin(s.angle) * s.radius]}
            >
              <octahedronGeometry args={[0.16 + (idx % 2) * 0.08, 0]} />
              <meshStandardMaterial
                color={idx % 2 === 0 ? '#A5F3FC' : '#C4B5FD'}
                emissive={idx % 2 === 0 ? '#38BDF8' : '#818CF8'}
                emissiveIntensity={0.8}
                roughness={0.18}
              />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

function MeteorShowerOverlay({
  dotTexture,
  flareTexture,
  isLowPerformance,
  reducedMotion,
  layout,
}: {
  dotTexture: THREE.Texture;
  flareTexture: THREE.Texture;
  isLowPerformance: boolean;
  reducedMotion: boolean;
  layout: BackgroundLayout;
}) {
  const xSpan = Math.max(0.52, layout.xScale);
  const streakGeomRef = useRef<THREE.BufferGeometry>(null!);
  const headsRef = useRef<THREE.Points>(null!);
  const bolideGeomRef = useRef<THREE.BufferGeometry>(null!);
  const bolideHeadsRef = useRef<THREE.Points>(null!);
  const count = isLowPerformance ? 32 : 65;
  const bolideCount = isLowPerformance ? 2 : 5;

  const metaRef = useRef<
    Array<{ x: number; y: number; z: number; vx: number; vy: number; len: number }>
  >([]);
  const bolideMetaRef = useRef<
    Array<{ x: number; y: number; z: number; vx: number; vy: number; len: number }>
  >([]);

  const buffers = useMemo(() => {
    const segPos = new Float32Array(count * 6);
    const segCol = new Float32Array(count * 6);
    const headPos = new Float32Array(count * 3);
    const headColor = new THREE.Color('#E0F2FE');
    const tailColor = new THREE.Color('#1E1B4B');

    for (let i = 0; i < count; i++) {
      const i6 = i * 6;
      segCol[i6] = headColor.r;
      segCol[i6 + 1] = headColor.g;
      segCol[i6 + 2] = headColor.b;
      segCol[i6 + 3] = tailColor.r;
      segCol[i6 + 4] = tailColor.g;
      segCol[i6 + 5] = tailColor.b;
    }

    const bPos = new Float32Array(bolideCount * 6);
    const bCol = new Float32Array(bolideCount * 6);
    const bHead = new Float32Array(bolideCount * 3);
    const bHeadC = new THREE.Color('#FEF08A');
    const bTailC = new THREE.Color('#38BDF8');
    for (let i = 0; i < bolideCount; i++) {
      const i6 = i * 6;
      bCol[i6] = bHeadC.r;
      bCol[i6 + 1] = bHeadC.g;
      bCol[i6 + 2] = bHeadC.b;
      bCol[i6 + 3] = bTailC.r;
      bCol[i6 + 4] = bTailC.g;
      bCol[i6 + 5] = bTailC.b;
    }

    return { segPos, segCol, headPos, bPos, bCol, bHead };
  }, [count, bolideCount]);

  useEffect(() => {
    const rand = createSeededRandom(9100);
    metaRef.current = Array.from({ length: count }, () => {
      const speed = 6 + rand() * 8.5;
      return {
        x: (rand() - 0.5) * 38 * xSpan,
        y: rand() * 22 - 4,
        z: -rand() * 18 - 5,
        vx: -speed * 0.85,
        vy: -speed * 0.54,
        len: 1.5 + rand() * 2.1,
      };
    });

    const bRand = createSeededRandom(9200);
    bolideMetaRef.current = Array.from({ length: bolideCount }, () => {
      const speed = 9 + bRand() * 4.5;
      return {
        x: (bRand() - 0.5) * 36 * xSpan,
        y: bRand() * 18,
        z: -bRand() * 12 - 8,
        vx: -speed * 0.86,
        vy: -speed * 0.52,
        len: 3.4 + bRand() * 1.6,
      };
    });
  }, [count, bolideCount, xSpan]);

  useFrame((_, delta) => {
    if (reducedMotion) return;

    if (streakGeomRef.current && headsRef.current) {
      const sAttr = streakGeomRef.current.attributes.position as THREE.BufferAttribute;
      const hAttr = headsRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const sArr = sAttr.array as Float32Array;
      const hArr = hAttr.array as Float32Array;
      const meta = metaRef.current;

      for (let i = 0; i < meta.length; i++) {
        const m = meta[i];
        m.x += m.vx * delta;
        m.y += m.vy * delta;
        if (m.x < -20 || m.y < -13) {
          m.x = 12 + ((i * 3.7) % 16);
          m.y = 6 + ((i * 2.3) % 11);
        }
        const mag = Math.hypot(m.vx, m.vy);
        const dx = (m.vx / mag) * m.len;
        const dy = (m.vy / mag) * m.len;
        const i6 = i * 6;
        const i3 = i * 3;
        sArr[i6] = m.x;
        sArr[i6 + 1] = m.y;
        sArr[i6 + 2] = m.z;
        sArr[i6 + 3] = m.x - dx;
        sArr[i6 + 4] = m.y - dy;
        sArr[i6 + 5] = m.z;
        hArr[i3] = m.x;
        hArr[i3 + 1] = m.y;
        hArr[i3 + 2] = m.z;
      }
      sAttr.needsUpdate = true;
      hAttr.needsUpdate = true;
    }

    if (bolideGeomRef.current && bolideHeadsRef.current) {
      const bsAttr = bolideGeomRef.current.attributes.position as THREE.BufferAttribute;
      const bhAttr = bolideHeadsRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const bsArr = bsAttr.array as Float32Array;
      const bhArr = bhAttr.array as Float32Array;
      const bMeta = bolideMetaRef.current;

      for (let i = 0; i < bMeta.length; i++) {
        const m = bMeta[i];
        m.x += m.vx * delta;
        m.y += m.vy * delta;
        if (m.x < -24 || m.y < -15) {
          m.x = 16 + ((i * 6.1) % 14);
          m.y = 9 + ((i * 3.3) % 9);
        }
        const mag = Math.hypot(m.vx, m.vy);
        const dx = (m.vx / mag) * m.len;
        const dy = (m.vy / mag) * m.len;
        const i6 = i * 6;
        const i3 = i * 3;
        bsArr[i6] = m.x;
        bsArr[i6 + 1] = m.y;
        bsArr[i6 + 2] = m.z;
        bsArr[i6 + 3] = m.x - dx;
        bsArr[i6 + 4] = m.y - dy;
        bsArr[i6 + 5] = m.z;
        bhArr[i3] = m.x;
        bhArr[i3 + 1] = m.y;
        bhArr[i3 + 2] = m.z;
      }
      bsAttr.needsUpdate = true;
      bhAttr.needsUpdate = true;
    }
  });

  return (
    <group>
      <lineSegments>
        <bufferGeometry ref={streakGeomRef}>
          <bufferAttribute attach="attributes-position" args={[buffers.segPos, 3]} />
          <bufferAttribute attach="attributes-color" args={[buffers.segCol, 3]} />
        </bufferGeometry>
        <lineBasicMaterial
          vertexColors
          transparent
          opacity={0.78}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
      <points ref={headsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[buffers.headPos, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={dotTexture}
          size={0.34}
          color="#A5F3FC"
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {/* Bright golden-cyan fireball bolides */}
      <lineSegments>
        <bufferGeometry ref={bolideGeomRef}>
          <bufferAttribute attach="attributes-position" args={[buffers.bPos, 3]} />
          <bufferAttribute attach="attributes-color" args={[buffers.bCol, 3]} />
        </bufferGeometry>
        <lineBasicMaterial
          vertexColors
          transparent
          opacity={0.92}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </lineSegments>
      <points ref={bolideHeadsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[buffers.bHead, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={flareTexture}
          size={1.25}
          color="#FEF08A"
          transparent
          opacity={0.96}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Layer 7D: Warm Dawn Scenery (Radiant Sun, Crepuscular Rays, Mountain Ridge, Clouds)
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Layer 7D: Warm Dawn Sunrise Beach (Shimmering GLSL Ocean, Sandy Shore, Palms, Sailboat)
// ---------------------------------------------------------------------------
const OCEAN_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const OCEAN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uSunSpread;
  varying vec2 vUv;

  void main() {
    // vUv.y = 0 at near shoreline, 1 at far sunrise horizon
    float y = vUv.y;
    vec3 nearCol = vec3(0.082, 0.098, 0.204);   // Deep twilight teal-indigo
    vec3 midCol = vec3(0.420, 0.184, 0.322);    // Warm dusty rose-violet
    vec3 farCol = vec3(0.961, 0.620, 0.043);    // Molten sunrise amber-gold

    vec3 col = mix(nearCol, midCol, smoothstep(0.0, 0.56, y));
    col = mix(col, farCol, smoothstep(0.48, 1.0, y));

    // Gentle scrolling ocean wave ripples
    float wave1 = sin(vUv.x * 36.0 + y * 28.0 + uTime * 1.15);
    float wave2 = sin(vUv.x * 58.0 - y * 44.0 + uTime * 1.65);
    float ripple = 0.5 + 0.28 * wave1 + 0.22 * wave2;

    // Subtle sunlit wave crest highlights
    float crest = smoothstep(0.68, 0.96, ripple) * (0.28 + 0.72 * y);
    col += vec3(0.99, 0.78, 0.52) * crest * 0.16;

    // Narrowing golden sun-path reflection dancing down the center toward shore
    float spread = mix(0.22, 0.055, pow(y, 0.75)) * uSunSpread;
    float dx = (vUv.x - 0.5) / spread;
    float sunBand = exp(-dx * dx * 2.1);
    float sparkle = smoothstep(0.32, 0.95, 0.5 + 0.5 * sin(y * 92.0 + uTime * 2.4 + wave1 * 2.2) * cos(vUv.x * 110.0 - uTime * 1.7));
    vec3 sunGlint = mix(vec3(0.98, 0.58, 0.28), vec3(1.0, 0.96, 0.76), sparkle);
    col += sunGlint * sunBand * (0.34 + 0.66 * sparkle) * (0.35 + 0.65 * y);

    // Animated lapping sea-foam waves along the near shoreline
    float foamShift1 = 0.032 + 0.016 * sin(uTime * 1.1 + vUv.x * 8.0);
    float foamShift2 = 0.088 + 0.018 * sin(uTime * 0.9 + vUv.x * 6.5 + 1.8);
    float f1 = exp(-pow((y - foamShift1) * 58.0, 2.0)) * (0.7 + 0.3 * wave1);
    float f2 = exp(-pow((y - foamShift2) * 52.0, 2.0)) * (0.55 + 0.45 * wave2) * 0.55;
    float foam = clamp(f1 + f2, 0.0, 1.0);
    col = mix(col, vec3(1.0, 0.91, 0.84), foam * 0.78);

    // Soft side vignette so outer edges blend into twilight horizon
    float sideFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
    gl_FragColor = vec4(col, sideFade);
  }
`;

function SunriseOcean3D({
  reducedMotion,
  sunSpread,
}: {
  reducedMotion: boolean;
  sunSpread: number;
}) {
  const matRef = useRef<THREE.ShaderMaterial>(null!);
  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uSunSpread: { value: sunSpread } }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(() => {
    if (matRef.current) {
      matRef.current.uniforms.uSunSpread.value = sunSpread;
    }
  }, [sunSpread]);

  useFrame((_, delta) => {
    if (matRef.current && !reducedMotion) {
      matRef.current.uniforms.uTime.value += delta;
    }
  });

  return (
    <mesh position={[0, -5.55, -17.5]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[64, 24, 1, 1]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={OCEAN_VERTEX_SHADER}
        fragmentShader={OCEAN_FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
      />
    </mesh>
  );
}

function SandyShore3D({
  reducedMotion,
  layout,
}: {
  reducedMotion: boolean;
  layout: BackgroundLayout;
}) {
  const xs = layout.xScale;
  const os = layout.objScale;
  const sandTex = useMemo(() => createBeachSandTexture(707), []);
  const lanternLRef = useRef<THREE.Mesh>(null!);
  const lanternRRef = useRef<THREE.Mesh>(null!);

  useEffect(() => {
    return () => sandTex.dispose();
  }, [sandTex]);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (lanternLRef.current) {
      const s = 1 + Math.sin(t * 2.8) * 0.08;
      lanternLRef.current.scale.setScalar(s);
    }
    if (lanternRRef.current) {
      const s = 1 + Math.cos(t * 2.4 + 0.8) * 0.08;
      lanternRRef.current.scale.setScalar(s);
    }
  });

  return (
    <group>
      {/* Sloped warm sandy foreground beach plane meeting the ocean waterline */}
      <mesh position={[0, -5.98, -4.0]} rotation={[-Math.PI / 2 + 0.16, 0, 0]}>
        <planeGeometry args={[52, 6.2]} />
        <meshStandardMaterial map={sandTex} roughness={0.82} metalness={0.08} />
      </mesh>

      {/* Glossy wet-sand reflection glint right along the shoreline */}
      <mesh position={[0, -5.62, -6.35]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[28, 1.05]} />
        <meshBasicMaterial
          color="#FDBA74"
          transparent
          opacity={0.18}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Flanking undulating sandbank mounds */}
      <mesh position={[-10.6 * xs, -6.15, -10.8]} scale={[2.4 * os, 0.58, 1.5]}>
        <sphereGeometry args={[2.8, 22, 14]} />
        <meshStandardMaterial color="#7C5145" emissive="#451A24" emissiveIntensity={0.2} roughness={0.9} />
      </mesh>
      <mesh position={[11.2 * xs, -6.2, -11.4]} scale={[2.6 * os, 0.6, 1.5]}>
        <sphereGeometry args={[2.9, 22, 14]} />
        <meshStandardMaterial color="#7C5145" emissive="#451A24" emissiveIntensity={0.2} roughness={0.9} />
      </mesh>

      {/* Smooth coastal rocks catching warm sunrise rim light */}
      <group position={[-8.8 * xs, -5.82, -11.5]} scale={os}>
        <mesh scale={[1.35, 0.62, 0.95]}>
          <dodecahedronGeometry args={[0.72, 0]} />
          <meshStandardMaterial color="#3B2330" emissive="#6B2745" emissiveIntensity={0.18} roughness={0.85} />
        </mesh>
        <mesh position={[0.92, -0.14, 0.28]} scale={[1.1, 0.5, 0.9]}>
          <dodecahedronGeometry args={[0.48, 0]} />
          <meshStandardMaterial color="#2D1B2A" roughness={0.88} />
        </mesh>
      </group>
      <group position={[9.4 * xs, -5.86, -12.0]} scale={os}>
        <mesh scale={[1.45, 0.58, 1.0]}>
          <dodecahedronGeometry args={[0.68, 0]} />
          <meshStandardMaterial color="#3B2330" emissive="#6B2745" emissiveIntensity={0.18} roughness={0.85} />
        </mesh>
        <mesh position={[-0.85, -0.16, 0.35]} scale={[1.0, 0.48, 0.85]}>
          <dodecahedronGeometry args={[0.44, 0]} />
          <meshStandardMaterial color="#2D1B2A" roughness={0.88} />
        </mesh>
      </group>

      {/* Tiny warm glowing beach lanterns near the palm groves */}
      <group position={[-9.5 * xs, -5.42, -10.4]} scale={os}>
        <mesh ref={lanternLRef}>
          <sphereGeometry args={[0.14, 12, 12]} />
          <meshBasicMaterial color="#FEF08A" />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.32, 12, 12]} />
          <meshBasicMaterial
            color="#F59E0B"
            transparent
            opacity={0.28}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
      <group position={[9.9 * xs, -5.46, -11.0]} scale={os}>
        <mesh ref={lanternRRef}>
          <sphereGeometry args={[0.13, 12, 12]} />
          <meshBasicMaterial color="#FEF08A" />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.3, 12, 12]} />
          <meshBasicMaterial
            color="#F59E0B"
            transparent
            opacity={0.26}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

function PalmTree3D({
  position,
  scale = 1,
  leanDir = 1,
  reducedMotion,
  swayPhase = 0,
}: {
  position: [number, number, number];
  scale?: number;
  leanDir?: 1 | -1;
  reducedMotion: boolean;
  swayPhase?: number;
}) {
  const crownRef = useRef<THREE.Group>(null!);

  // Build 7 curved trunk segment transforms
  const trunkSegments = useMemo(() => {
    const segs: Array<{ pos: [number, number, number]; rotZ: number; rBot: number; rTop: number }> = [];
    let x = 0;
    let y = 0.25;
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const angle = leanDir * -(0.08 + t * 0.24);
      const rBot = 0.22 - t * 0.095;
      const rTop = 0.205 - t * 0.095;
      segs.push({ pos: [x, y, 0], rotZ: angle, rBot, rTop });
      x += -Math.sin(angle) * 0.62;
      y += Math.cos(angle) * 0.62;
    }
    return { segs, topPos: [x, y - 0.12, 0] as [number, number, number] };
  }, [leanDir]);

  const frondAngles = useMemo(
    () => Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2 + 0.15),
    []
  );

  useFrame((state) => {
    if (crownRef.current && !reducedMotion) {
      const t = state.clock.elapsedTime;
      crownRef.current.rotation.z = Math.sin(t * 0.9 + swayPhase) * 0.055;
      crownRef.current.rotation.x = Math.cos(t * 0.7 + swayPhase) * 0.035;
    }
  });

  return (
    <group position={position} scale={scale}>
      {/* Curved tapered trunk */}
      {trunkSegments.segs.map((seg, i) => (
        <mesh key={i} position={seg.pos} rotation={[0, 0, seg.rotZ]}>
          <cylinderGeometry args={[seg.rTop, seg.rBot, 0.72, 9]} />
          <meshStandardMaterial color="#2a1829" emissive="#4a1d32" emissiveIntensity={0.14} roughness={0.88} />
        </mesh>
      ))}

      {/* Swaying palm frond crown */}
      <group ref={crownRef} position={trunkSegments.topPos}>
        {/* Coconuts */}
        <mesh position={[0.16, -0.16, 0.1]}>
          <sphereGeometry args={[0.14, 10, 10]} />
          <meshStandardMaterial color="#3b2314" roughness={0.8} />
        </mesh>
        <mesh position={[-0.14, -0.18, 0.08]}>
          <sphereGeometry args={[0.13, 10, 10]} />
          <meshStandardMaterial color="#3b2314" roughness={0.8} />
        </mesh>
        <mesh position={[0.02, -0.14, -0.16]}>
          <sphereGeometry args={[0.13, 10, 10]} />
          <meshStandardMaterial color="#3b2314" roughness={0.8} />
        </mesh>

        {/* 8 arching drooping fronds */}
        {frondAngles.map((ang, i) => (
          <group key={i} rotation={[0, ang, 0]}>
            {/* Inner upward-arching segment */}
            <mesh position={[0.82, 0.28, 0]} rotation={[0, 0, -0.22]}>
              <boxGeometry args={[1.68, 0.075, 0.38]} />
              <meshStandardMaterial color="#1f242d" emissive="#4a2835" emissiveIntensity={0.14} roughness={0.78} />
            </mesh>
            {/* Outer sunlit drooping tip */}
            <mesh position={[2.02, -0.24, 0]} rotation={[0, 0, -0.68]}>
              <boxGeometry args={[1.38, 0.055, 0.22]} />
              <meshStandardMaterial color="#4a3540" emissive="#7c2d4a" emissiveIntensity={0.18} roughness={0.75} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function Sailboat3D({
  position,
  reducedMotion,
}: {
  position: [number, number, number];
  reducedMotion: boolean;
}) {
  const boatRef = useRef<THREE.Group>(null!);

  const sailGeo = useMemo(() => {
    const main = new THREE.Shape();
    main.moveTo(0, 0);
    main.lineTo(0, 2.05);
    main.lineTo(-1.15, 0.12);
    main.closePath();

    const jib = new THREE.Shape();
    jib.moveTo(0.1, 0.08);
    jib.lineTo(0.1, 1.55);
    jib.lineTo(0.95, 0.12);
    jib.closePath();

    return {
      mainGeom: new THREE.ShapeGeometry(main),
      jibGeom: new THREE.ShapeGeometry(jib),
    };
  }, []);

  useEffect(() => {
    return () => {
      sailGeo.mainGeom.dispose();
      sailGeo.jibGeom.dispose();
    };
  }, [sailGeo]);

  useFrame((state) => {
    if (boatRef.current && !reducedMotion) {
      const t = state.clock.elapsedTime;
      boatRef.current.position.y = position[1] + Math.sin(t * 1.1) * 0.1;
      boatRef.current.rotation.z = Math.sin(t * 0.85) * 0.045;
      boatRef.current.rotation.x = Math.cos(t * 0.7) * 0.02;
    }
  });

  return (
    <group ref={boatRef} position={position} rotation={[0, -0.22, 0]} scale={0.72}>
      {/* Sleek curved hull */}
      <mesh position={[0, 0.08, 0]} scale={[1.8, 0.42, 0.55]}>
        <sphereGeometry args={[0.72, 16, 12]} />
        <meshStandardMaterial color="#1f112b" roughness={0.7} />
      </mesh>
      {/* Slim mast */}
      <mesh position={[0, 1.28, 0]}>
        <cylinderGeometry args={[0.028, 0.036, 2.35, 8]} />
        <meshStandardMaterial color="#2d1b2e" />
      </mesh>
      {/* Warm sunlit mainsail & jib */}
      <mesh geometry={sailGeo.mainGeom} position={[0, 0.34, 0]}>
        <meshStandardMaterial
          color="#FEF3C7"
          emissive="#F59E0B"
          emissiveIntensity={0.28}
          side={THREE.DoubleSide}
          roughness={0.65}
        />
      </mesh>
      <mesh geometry={sailGeo.jibGeom} position={[0, 0.34, 0]}>
        <meshStandardMaterial
          color="#FDE68A"
          emissive="#FB7185"
          emissiveIntensity={0.22}
          side={THREE.DoubleSide}
          roughness={0.65}
        />
      </mesh>
      {/* Tiny warm cabin lantern dot */}
      <mesh position={[-0.25, 0.3, 0.25]}>
        <sphereGeometry args={[0.065, 8, 8]} />
        <meshBasicMaterial color="#FEF08A" />
      </mesh>
    </group>
  );
}

function DawnBirds3D({
  reducedMotion,
  xScale = 1,
  yOffset = 0,
}: {
  reducedMotion: boolean;
  xScale?: number;
  yOffset?: number;
}) {
  const flockRef = useRef<THREE.Group>(null!);
  const wingRefs = useRef<Array<THREE.Group | null>>([]);

  const birds = useMemo(
    () => [
      { x: -3.2 * xScale, y: 1.8 + yOffset, z: -15.5, s: 1.0, phase: 0.0 },
      { x: -2.1 * xScale, y: 2.3 + yOffset, z: -15.8, s: 0.8, phase: 1.1 },
      { x: -4.2 * xScale, y: 1.4 + yOffset, z: -16.0, s: 0.72, phase: 2.3 },
      { x: 2.6 * xScale, y: 2.5 + yOffset, z: -15.6, s: 0.92, phase: 0.7 },
      { x: 3.7 * xScale, y: 2.0 + yOffset, z: -16.1, s: 0.75, phase: 1.8 },
      { x: 1.5 * xScale, y: 2.9 + yOffset, z: -16.3, s: 0.65, phase: 2.9 },
      { x: 0.2 * xScale, y: 1.5 + yOffset, z: -15.9, s: 0.82, phase: 3.5 },
    ],
    [xScale, yOffset]
  );

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (flockRef.current) {
      flockRef.current.position.x = Math.sin(t * 0.16) * 2.2;
      flockRef.current.position.y = Math.cos(t * 0.24) * 0.35;
    }
    birds.forEach((b, idx) => {
      const g = wingRefs.current[idx];
      if (!g) return;
      const flap = Math.sin(t * 3.6 + b.phase) * 0.28;
      g.scale.y = 0.85 + flap;
    });
  });

  return (
    <group ref={flockRef}>
      {birds.map((b, idx) => (
        <group
          key={idx}
          ref={(el) => {
            wingRefs.current[idx] = el;
          }}
          position={[b.x, b.y, b.z]}
          scale={b.s}
        >
          <mesh position={[-0.22, 0, 0]} rotation={[0, 0, 0.38]}>
            <boxGeometry args={[0.48, 0.055, 0.04]} />
            <meshBasicMaterial color="#1f0f24" />
          </mesh>
          <mesh position={[0.22, 0, 0]} rotation={[0, 0, -0.38]}>
            <boxGeometry args={[0.48, 0.055, 0.04]} />
            <meshBasicMaterial color="#1f0f24" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function DawnScenery3D({
  sunbeamTexture,
  cloudTexture,
  reducedMotion,
  layout,
}: {
  sunbeamTexture: THREE.Texture;
  cloudTexture: THREE.Texture;
  reducedMotion: boolean;
  layout: BackgroundLayout;
}) {
  const xs = layout.xScale;
  const os = layout.objScale;
  const cloudYBoost = layout.isPortrait ? 2.2 : 0;
  const sunGroup = useRef<THREE.Group>(null!);
  const raysRef = useRef<THREE.Group>(null!);
  const cloudsRef = useRef<THREE.Group>(null!);

  const beamAngles = useMemo(
    () => Array.from({ length: 12 }, (_, i) => (i / 12) * Math.PI * 2),
    []
  );
  const valleyMistTex = useMemo(
    () => createGlowOrbTexture('rgba(253, 186, 116, 0.45)', 'rgba(251, 113, 133, 0.14)'),
    []
  );

  useEffect(() => {
    return () => valleyMistTex.dispose();
  }, [valleyMistTex]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    if (sunGroup.current) {
      sunGroup.current.position.y = -3.55 + Math.sin(t * 0.28) * 0.14;
    }
    if (raysRef.current) {
      raysRef.current.rotation.z += delta * 0.04;
    }
    if (cloudsRef.current) {
      cloudsRef.current.position.x = Math.sin(t * 0.14) * 0.7;
    }
  });

  return (
    <group>
      {/* Lowered Sunrise Beach Panorama (keeps sun, horizon, sea, sand, palms & boat aligned) */}
      <group position={[0, -2.6, 0]}>
        {/* Radiant Rising Sun directly above the open ocean horizon */}
        <group ref={sunGroup} position={[0, -3.55, -21.5]}>
          <mesh>
            <sphereGeometry args={[3.15, 36, 36]} />
            <meshStandardMaterial
              color="#FEF08A"
              emissive="#F97316"
              emissiveIntensity={1.15}
              roughness={0.3}
            />
          </mesh>
          <mesh>
            <ringGeometry args={[3.65, 4.9, 56]} />
            <meshBasicMaterial color="#FB7185" side={THREE.DoubleSide} transparent opacity={0.32} depthWrite={false} />
          </mesh>
          <mesh>
            <ringGeometry args={[5.3, 6.7, 56]} />
            <meshBasicMaterial color="#FBBF24" side={THREE.DoubleSide} transparent opacity={0.16} depthWrite={false} />
          </mesh>

          <group ref={raysRef} position={[0, 0, -0.4]}>
            {beamAngles.map((angle, idx) => (
              <mesh
                key={idx}
                rotation={[0, 0, angle]}
                position={[Math.sin(-angle) * 5.2, Math.cos(angle) * 5.2, 0]}
              >
                <planeGeometry args={[2.1, 10.5]} />
                <meshBasicMaterial
                  map={sunbeamTexture}
                  transparent
                  opacity={0.36}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}
          </group>
        </group>

        {/* Soft sea-horizon golden mist */}
        <mesh position={[0, -5.0, -20.5]}>
          <planeGeometry args={[46, 5.2]} />
          <meshBasicMaterial
            map={valleyMistTex}
            transparent
            opacity={0.5}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>

        {/* Animated Shimmering GLSL Ocean with Sun-Path Reflection & Foam Shoreline */}
        <SunriseOcean3D reducedMotion={reducedMotion} sunSpread={layout.oceanSunSpread} />

        {/* Warm Sandy Shoreline, Wet-Sand Glint, Coastal Rocks & Glowing Beach Lanterns */}
        <SandyShore3D reducedMotion={reducedMotion} layout={layout} />

        {/* Distant Low Coastal Headlands framing the open bay */}
        <mesh position={[-17.2 * xs, -5.9, -22.5]} scale={[2.8 * os, 0.72, 1.2]}>
          <sphereGeometry args={[3.4, 24, 16]} />
          <meshStandardMaterial color="#271233" emissive="#581c4f" emissiveIntensity={0.2} roughness={0.95} />
        </mesh>
        <mesh position={[17.5 * xs, -6.0, -22.5]} scale={[3.0 * os, 0.75, 1.2]}>
          <sphereGeometry args={[3.5, 24, 16]} />
          <meshStandardMaterial color="#271233" emissive="#581c4f" emissiveIntensity={0.2} roughness={0.95} />
        </mesh>

        {/* Distant Bobbing Sailboat on the golden bay */}
        <Sailboat3D
          position={[5.6 * Math.max(0.48, xs), -5.32, -16.8]}
          reducedMotion={reducedMotion}
        />

        {/* 4 Swaying Tropical Palm Trees framing the left & right beach wings */}
        <PalmTree3D position={[-11.0 * xs, -5.9, -12.2]} scale={1.08 * os} leanDir={1} reducedMotion={reducedMotion} swayPhase={0} />
        <PalmTree3D position={[-13.8 * xs, -5.7, -15.4]} scale={0.86 * os} leanDir={1} reducedMotion={reducedMotion} swayPhase={1.4} />
        <PalmTree3D position={[11.4 * xs, -5.9, -13.0]} scale={1.05 * os} leanDir={-1} reducedMotion={reducedMotion} swayPhase={0.7} />
        <PalmTree3D position={[14.0 * xs, -5.6, -16.0]} scale={0.82 * os} leanDir={-1} reducedMotion={reducedMotion} swayPhase={2.2} />
      </group>

      {/* Gliding Morning Seagull Silhouettes */}
      <DawnBirds3D
        reducedMotion={reducedMotion}
        xScale={Math.max(0.58, xs)}
        yOffset={layout.isPortrait ? 1.1 : 0}
      />

      {/* Sculpted Multi-Puff Pastel Dawn Clouds + Wispy Streaks */}
      <group ref={cloudsRef}>
        <group position={[-8.6 * xs, 2.7 + cloudYBoost, -14.5]} scale={os}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[1.15, 22, 22]} />
            <meshStandardMaterial color="#FDA4AF" emissive="#FB7185" emissiveIntensity={0.24} transparent opacity={0.58} />
          </mesh>
          <mesh position={[1.15, -0.22, 0.1]}>
            <sphereGeometry args={[0.92, 22, 22]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={0.24} transparent opacity={0.54} />
          </mesh>
          <mesh position={[-1.05, -0.25, -0.1]}>
            <sphereGeometry args={[0.82, 20, 20]} />
            <meshStandardMaterial color="#FBCFE8" emissive="#F472B6" emissiveIntensity={0.22} transparent opacity={0.52} />
          </mesh>
        </group>

        <group position={[8.8 * xs, 3.1 + cloudYBoost, -15.5]} scale={os}>
          <mesh position={[0, 0, 0]}>
            <sphereGeometry args={[1.05, 22, 22]} />
            <meshStandardMaterial color="#FDE68A" emissive="#F59E0B" emissiveIntensity={0.24} transparent opacity={0.55} />
          </mesh>
          <mesh position={[-1.05, -0.18, 0.1]}>
            <sphereGeometry args={[0.85, 20, 20]} />
            <meshStandardMaterial color="#FDA4AF" emissive="#FB7185" emissiveIntensity={0.24} transparent opacity={0.58} />
          </mesh>
          <mesh position={[1.0, -0.26, -0.1]}>
            <sphereGeometry args={[0.75, 20, 20]} />
            <meshStandardMaterial color="#FBCFE8" emissive="#FB7185" emissiveIntensity={0.2} transparent opacity={0.48} />
          </mesh>
        </group>

        <mesh position={[-4.5 * xs, 4.5 + cloudYBoost, -18]} scale={os}>
          <planeGeometry args={[12, 3.4]} />
          <meshBasicMaterial map={cloudTexture} color="#FDBA74" transparent opacity={0.22} depthWrite={false} />
        </mesh>
        <mesh position={[5.2 * xs, 5.2 + cloudYBoost, -19]} scale={os}>
          <planeGeometry args={[11, 3.2]} />
          <meshBasicMaterial map={cloudTexture} color="#FDA4AF" transparent opacity={0.2} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

function DawnDustOverlay({
  texture,
  isLowPerformance,
  reducedMotion,
}: {
  texture: THREE.Texture;
  isLowPerformance: boolean;
  reducedMotion: boolean;
}) {
  const pointsRef = useRef<THREE.Points>(null!);
  const count = isLowPerformance ? 130 : 300;

  const { pos, spd } = useMemo(() => {
    const rand = createSeededRandom(9500);
    const positions = new Float32Array(count * 3);
    const speeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3] = (rand() - 0.5) * 28;
      positions[i3 + 1] = (rand() - 0.5) * 20;
      positions[i3 + 2] = -rand() * 14 + 3;
      speeds[i] = 0.45 + rand() * 0.85;
    }

    return { pos: positions, spd: speeds };
  }, [count]);

  useFrame((state, delta) => {
    if (!pointsRef.current || reducedMotion) return;
    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const array = posAttr.array as Float32Array;
    const t = state.clock.elapsedTime;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      array[i3 + 1] += spd[i] * delta;
      array[i3] += Math.sin(t * 0.6 + i) * 0.2 * delta;

      if (array[i3 + 1] > 11) {
        array[i3 + 1] = -11;
      }
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={texture}
        size={0.24}
        color="#FDE68A"
        transparent
        opacity={0.75}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

// ---------------------------------------------------------------------------
// Layer 7D: New Year's Eve Floating 3D Sky Lanterns & Rising Golden Embers
// ---------------------------------------------------------------------------
interface SkyLanternDef {
  baseX: number;
  startY: number;
  z: number;
  speed: number;
  scale: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  bodyColor: string;
  glowColor: string;
}

function NewYearScenery3D({
  starTexture,
  isLowPerformance,
  reducedMotion,
  layout,
}: {
  starTexture: THREE.Texture;
  isLowPerformance: boolean;
  reducedMotion: boolean;
  layout: BackgroundLayout;
}) {
  const lanternCount = isLowPerformance ? 14 : 26;
  const emberCount = isLowPerformance ? 80 : 180;
  const lanternRefs = useRef<Array<THREE.Group | null>>([]);
  const embersRef = useRef<THREE.Points>(null!);

  const bodyGeometry = useMemo(() => new THREE.CylinderGeometry(0.32, 0.2, 0.56, 12, 1, false), []);
  const rimGeometry = useMemo(() => new THREE.TorusGeometry(0.2, 0.018, 6, 16), []);
  const capGeometry = useMemo(() => new THREE.TorusGeometry(0.32, 0.014, 6, 16), []);
  const rimMaterial = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#451a03', transparent: true, opacity: 0.72 }),
    []
  );
  const bodyMaterials = useMemo(
    () => [
      new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.86 }),
      new THREE.MeshBasicMaterial({ color: '#fb923c', transparent: true, opacity: 0.84 }),
      new THREE.MeshBasicMaterial({ color: '#f43f5e', transparent: true, opacity: 0.82 }),
      new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.88 }),
    ],
    []
  );
  const flameHaloMaterial = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: starTexture,
        color: '#fef08a',
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    [starTexture]
  );

  useEffect(() => {
    return () => {
      bodyGeometry.dispose();
      rimGeometry.dispose();
      capGeometry.dispose();
      rimMaterial.dispose();
      bodyMaterials.forEach((m) => m.dispose());
      flameHaloMaterial.dispose();
    };
  }, [bodyGeometry, rimGeometry, capGeometry, rimMaterial, bodyMaterials, flameHaloMaterial]);

  const lanterns = useMemo<SkyLanternDef[]>(() => {
    const rand = createSeededRandom(20270101);
    const xSpan = (layout.isPortrait ? 8.5 : 18) * Math.max(0.7, layout.xScale);
    const colors = [
      { body: '#fbbf24', glow: '#fef08a' },
      { body: '#fb923c', glow: '#fed7aa' },
      { body: '#f43f5e', glow: '#fda4af' },
      { body: '#fde68a', glow: '#ffffff' },
    ];

    return Array.from({ length: lanternCount }, (_, i) => {
      const c = colors[i % colors.length];
      return {
        baseX: (rand() - 0.5) * 2 * xSpan,
        startY: -6.5 + rand() * 19.5,
        z: -22 + rand() * 15,
        speed: 0.42 + rand() * 0.48,
        scale: (0.72 + rand() * 0.78) * layout.objScale,
        swayAmp: 0.35 + rand() * 0.65,
        swayFreq: 0.35 + rand() * 0.45,
        phase: rand() * Math.PI * 2,
        bodyColor: c.body,
        glowColor: c.glow,
      };
    });
  }, [lanternCount, layout.isPortrait, layout.xScale, layout.objScale]);

  const emberData = useMemo(() => {
    const rand = createSeededRandom(20270206);
    const pos = new Float32Array(emberCount * 3);
    const col = new Float32Array(emberCount * 3);
    const vel = new Float32Array(emberCount * 3);
    const palette = [
      new THREE.Color('#FEF08A'),
      new THREE.Color('#F59E0B'),
      new THREE.Color('#FB7185'),
      new THREE.Color('#FFFFFF'),
    ];

    for (let i = 0; i < emberCount; i++) {
      const i3 = i * 3;
      pos[i3] = (rand() - 0.5) * 28;
      pos[i3 + 1] = (rand() - 0.5) * 22;
      pos[i3 + 2] = -20 + rand() * 20;

      const c = palette[Math.floor(rand() * palette.length)];
      col[i3] = c.r;
      col[i3 + 1] = c.g;
      col[i3 + 2] = c.b;

      vel[i3] = 0.5 + rand() * 0.75; // upward speed
      vel[i3 + 1] = rand() * Math.PI * 2; // sway phase
      vel[i3 + 2] = 0.25 + rand() * 0.4; // sway strength
    }

    return { pos, col, vel };
  }, [emberCount]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    for (let i = 0; i < lanterns.length; i++) {
      const grp = lanternRefs.current[i];
      if (!grp) continue;
      const def = lanterns[i];
      grp.position.y += def.speed * dt;
      if (grp.position.y > 13) {
        grp.position.y = -11;
      }
      grp.position.x = def.baseX + Math.sin(t * def.swayFreq + def.phase) * def.swayAmp;
      grp.rotation.z = Math.sin(t * def.swayFreq * 0.9 + def.phase) * 0.08;
      grp.rotation.y += dt * 0.14;
    }

    if (embersRef.current) {
      const posAttr = embersRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < emberCount; i++) {
        const i3 = i * 3;
        arr[i3 + 1] += emberData.vel[i3] * dt;
        arr[i3] += Math.sin(t * 1.1 + emberData.vel[i3 + 1]) * emberData.vel[i3 + 2] * dt;
        if (arr[i3 + 1] > 12) {
          arr[i3 + 1] = -11;
        }
      }
      posAttr.needsUpdate = true;
    }
  });

  return (
    <group>
      {lanterns.map((def, idx) => (
        <group
          key={`sky-lantern-${idx}`}
          ref={(el) => {
            lanternRefs.current[idx] = el;
          }}
          position={[def.baseX, def.startY, def.z]}
          scale={def.scale}
        >
          <mesh geometry={bodyGeometry} material={bodyMaterials[idx % bodyMaterials.length]} />
          <mesh
            geometry={rimGeometry}
            material={rimMaterial}
            position={[0, -0.27, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <mesh
            geometry={capGeometry}
            material={rimMaterial}
            position={[0, 0.27, 0]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <sprite material={flameHaloMaterial} position={[0, -0.05, 0]} scale={[1.85, 1.85, 1]} />
        </group>
      ))}

      <points ref={embersRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[emberData.pos, 3]} />
          <bufferAttribute attach="attributes-color" args={[emberData.col, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={starTexture}
          size={0.26}
          vertexColors
          transparent
          opacity={0.9}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Layer 7E: Dark Night City Skyline with Illuminated Windows & Reflections
// ---------------------------------------------------------------------------
interface SkylineBuildingDef {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  matIdx: number;
  hasAntenna: boolean;
  isSpire?: boolean;
  beaconPhase: number;
}

function NightCitySkyline3D({
  starTexture,
  isLowPerformance,
  reducedMotion,
  layout,
}: {
  starTexture: THREE.Texture;
  isLowPerformance: boolean;
  reducedMotion: boolean;
  layout: BackgroundLayout;
}) {
  const { size } = useThree();

  // Compute exact frustum bounds at city depth with generous side & bottom overscan
  const { halfW, bottomY } = useMemo(() => {
    const d = 34; // camera z≈19 to mid skyline z≈-15
    const fovRad = THREE.MathUtils.degToRad(layout.cameraFov);
    const aspect = size.width / Math.max(1, size.height);
    const halfH = d * Math.tan(fovRad / 2);
    return {
      halfW: halfH * aspect * 1.25,
      bottomY: -halfH - 1.6,
    };
  }, [size.width, size.height, layout.cameraFov]);

  const frontCount = isLowPerformance ? 26 : 46;
  const midCount = isLowPerformance ? 24 : 42;
  const backCount = isLowPerformance ? 22 : 38;

  const beaconRefs = useRef<Array<THREE.Mesh | null>>([]);
  const reflectionRef = useRef<THREE.Points>(null!);

  // Procedural illuminated building facade textures & materials
  const resources = useMemo(() => {
    const facades = [
      createBuildingFacadeTexture(8101, '#FBBF24'),
      createBuildingFacadeTexture(8102, '#38BDF8'),
      createBuildingFacadeTexture(8103, '#FB7185'),
      createBuildingFacadeTexture(8104, '#FDE68A'),
    ];
    const horizonGlowTex = createGlowOrbTexture(
      'rgba(245, 158, 11, 0.55)',
      'rgba(36, 13, 34, 0)'
    );

    const frontMaterials = facades.map(
      (tex) =>
        new THREE.MeshBasicMaterial({
          map: tex,
          color: '#e2e8f0',
        })
    );
    const midMaterials = facades.map(
      (tex) =>
        new THREE.MeshBasicMaterial({
          map: tex,
          color: '#cbd5e1',
        })
    );
    const backMaterials = facades.map(
      (tex) =>
        new THREE.MeshBasicMaterial({
          map: tex,
          color: '#64748b',
        })
    );
    const sideDarkMat = new THREE.MeshBasicMaterial({ color: '#050812' });
    const groundMat = new THREE.MeshBasicMaterial({ color: '#03050c' });
    const antennaMat = new THREE.MeshBasicMaterial({ color: '#1e293b' });
    const beaconMat = new THREE.MeshBasicMaterial({
      color: '#ef4444',
      transparent: true,
      opacity: 0.9,
    });
    const spireMat = new THREE.MeshBasicMaterial({ color: '#0b1120' });
    const spireBandMat = new THREE.MeshBasicMaterial({
      color: '#fde68a',
      transparent: true,
      opacity: 0.6,
    });

    const boxGeom = new THREE.BoxGeometry(1, 1, 1);
    const antennaGeom = new THREE.CylinderGeometry(0.03, 0.05, 1.5, 6);
    const beaconGeom = new THREE.SphereGeometry(0.11, 8, 8);
    const spireGeom = new THREE.CylinderGeometry(0.22, 1.15, 11.5, 8);
    const groundGeom = new THREE.PlaneGeometry(1, 14);
    const hazeGeom = new THREE.PlaneGeometry(1, 12);

    return {
      facades,
      horizonGlowTex,
      frontMaterials,
      midMaterials,
      backMaterials,
      sideDarkMat,
      groundMat,
      antennaMat,
      beaconMat,
      spireMat,
      spireBandMat,
      boxGeom,
      antennaGeom,
      beaconGeom,
      spireGeom,
      groundGeom,
      hazeGeom,
    };
  }, []);

  useEffect(() => {
    return () => {
      resources.facades.forEach((t) => t.dispose());
      resources.horizonGlowTex.dispose();
      resources.frontMaterials.forEach((m) => m.dispose());
      resources.midMaterials.forEach((m) => m.dispose());
      resources.backMaterials.forEach((m) => m.dispose());
      resources.sideDarkMat.dispose();
      resources.groundMat.dispose();
      resources.antennaMat.dispose();
      resources.beaconMat.dispose();
      resources.spireMat.dispose();
      resources.spireBandMat.dispose();
      resources.boxGeom.dispose();
      resources.antennaGeom.dispose();
      resources.beaconGeom.dispose();
      resources.spireGeom.dispose();
      resources.groundGeom.dispose();
      resources.hazeGeom.dispose();
    };
  }, [resources]);

  const { frontBuildings, midBuildings, backBuildings, beaconItems } = useMemo(() => {
    const rand = createSeededRandom(20270815);
    const front: SkylineBuildingDef[] = [];
    const mid: SkylineBuildingDef[] = [];
    const back: SkylineBuildingDef[] = [];
    const beacons: Array<{ x: number; y: number; z: number; phase: number }> = [];

    // Tier 1: Closely-packed foreground illuminated apartment blocks sealing the bottom edge
    for (let i = 0; i < frontCount; i++) {
      const t = (i / (frontCount - 1)) * 2 - 1;
      const w = 1.45 + rand() * 1.4;
      const h = 4.6 + rand() * 3.0;
      const x = t * halfW + (rand() - 0.5) * 0.45;
      const z = -13.0 + rand() * 1.2;
      front.push({
        x,
        y: bottomY - 1.0 + h * 0.5,
        z,
        w,
        h,
        d: 1.15,
        matIdx: Math.floor(rand() * 4),
        hasAntenna: false,
        beaconPhase: 0,
      });
    }

    // Tier 2: Midground tall illuminated skyscrapers with rooftop beacons
    for (let i = 0; i < midCount; i++) {
      const t = (i / (midCount - 1)) * 2 - 1;
      const isHero = i % 4 === 1;
      const w = 1.35 + rand() * 1.5;
      const h = isHero ? 8.2 + rand() * 4.4 : 5.4 + rand() * 3.8;
      const x = t * halfW * 1.08 + (rand() - 0.5) * 0.7;
      const z = -16.8 + rand() * 2.6;
      const hasAntenna = isHero && beacons.length < (isLowPerformance ? 7 : 12);
      const phase = rand() * Math.PI * 2;
      mid.push({
        x,
        y: bottomY - 0.5 + h * 0.5,
        z,
        w,
        h,
        d: 1.25,
        matIdx: Math.floor(rand() * 4),
        hasAntenna,
        beaconPhase: phase,
      });
      if (hasAntenna) {
        beacons.push({ x, y: bottomY - 0.5 + h + 1.52, z, phase });
      }
    }

    // Tier 3: Distant taller silhouette skyscrapers spanning full horizon
    for (let i = 0; i < backCount; i++) {
      const t = (i / (backCount - 1)) * 2 - 1;
      const w = 1.65 + rand() * 1.9;
      const h = 8.5 + rand() * 5.7;
      const x = t * halfW * 1.2 + (rand() - 0.5) * 1.0;
      const z = -21.8 + rand() * 2.6;
      back.push({
        x,
        y: bottomY + h * 0.5,
        z,
        w,
        h,
        d: 1.0,
        matIdx: i % 4,
        hasAntenna: false,
        beaconPhase: rand() * Math.PI * 2,
      });
    }

    return {
      frontBuildings: front,
      midBuildings: mid,
      backBuildings: back,
      beaconItems: beacons,
    };
  }, [frontCount, midCount, backCount, bottomY, halfW, isLowPerformance]);

  // Dense golden boulevard streetlights & lower city-floor bokeh points
  const { streetPos, streetCol, refPos, refCol, refBaseX, refPhases } = useMemo(() => {
    const rand = createSeededRandom(20270999);
    const streetCount = isLowPerformance ? 60 : 120;
    const refCount = isLowPerformance ? 65 : 130;

    const sPos = new Float32Array(streetCount * 3);
    const sCol = new Float32Array(streetCount * 3);
    const sPalette = [
      new THREE.Color('#FDE68A'),
      new THREE.Color('#FBBF24'),
      new THREE.Color('#FB923C'),
      new THREE.Color('#E0F2FE'),
      new THREE.Color('#FB7185'),
    ];
    for (let i = 0; i < streetCount; i++) {
      const i3 = i * 3;
      const t = (i / (streetCount - 1)) * 2 - 1;
      sPos[i3] = t * halfW + (rand() - 0.5) * 0.65;
      sPos[i3 + 1] = bottomY + 0.4 + rand() * 2.4;
      sPos[i3 + 2] = -11.4 + (rand() - 0.5) * 0.5;
      const c = sPalette[Math.floor(rand() * sPalette.length)];
      sCol[i3] = c.r;
      sCol[i3 + 1] = c.g;
      sCol[i3 + 2] = c.b;
    }

    const rPos = new Float32Array(refCount * 3);
    const rCol = new Float32Array(refCount * 3);
    const rBaseX = new Float32Array(refCount);
    const rPhases = new Float32Array(refCount);
    const rPalette = [
      new THREE.Color('#FDE047'),
      new THREE.Color('#FB923C'),
      new THREE.Color('#38BDF8'),
      new THREE.Color('#FB7185'),
    ];
    for (let i = 0; i < refCount; i++) {
      const i3 = i * 3;
      const bx = (rand() - 0.5) * halfW * 2;
      rBaseX[i] = bx;
      rPos[i3] = bx;
      rPos[i3 + 1] = bottomY + 0.25 + rand() * 1.4;
      rPos[i3 + 2] = -11.35 + (rand() - 0.5) * 0.4;
      rPhases[i] = rand() * Math.PI * 2;
      const c = rPalette[Math.floor(rand() * rPalette.length)];
      rCol[i3] = c.r;
      rCol[i3 + 1] = c.g;
      rCol[i3 + 2] = c.b;
    }

    return {
      streetPos: sPos,
      streetCol: sCol,
      refPos: rPos,
      refCol: rCol,
      refBaseX: rBaseX,
      refPhases: rPhases,
    };
  }, [bottomY, halfW, isLowPerformance]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!reducedMotion) {
      for (let i = 0; i < beaconItems.length; i++) {
        const mesh = beaconRefs.current[i];
        if (!mesh) continue;
        const pulse = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.8 + beaconItems[i].phase), 3);
        mesh.scale.setScalar(0.75 + pulse * 0.55);
      }

      if (reflectionRef.current) {
        const posAttr = reflectionRef.current.geometry.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const count = refBaseX.length;
        for (let i = 0; i < count; i++) {
          arr[i * 3] = refBaseX[i] + Math.sin(t * 1.6 + refPhases[i]) * 0.14;
        }
        posAttr.needsUpdate = true;
      }
    }
  });

  const fullWidth = halfW * 2.8;

  return (
    <group>
      {/* Layer 1: Full-width warm urban horizon haze glow */}
      <mesh
        geometry={resources.hazeGeom}
        scale={[fullWidth, 1, 1]}
        position={[0, bottomY + 7.5, -24.5]}
      >
        <meshBasicMaterial
          map={resources.horizonGlowTex}
          transparent
          opacity={0.38}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Tier 3: Distant silhouette skyscrapers spanning entire horizon */}
      {backBuildings.map((b, idx) => (
        <mesh
          key={`city-back-${idx}`}
          geometry={resources.boxGeom}
          position={[b.x, b.y, b.z]}
          scale={[b.w, b.h, b.d]}
          material={[
            resources.sideDarkMat,
            resources.sideDarkMat,
            resources.sideDarkMat,
            resources.sideDarkMat,
            resources.backMaterials[b.matIdx],
            resources.sideDarkMat,
          ]}
        />
      ))}

      {/* Iconic central tapered skyscrapers rising above the horizon */}
      <group position={[-halfW * 0.22, bottomY + 5.75, -20.2]}>
        <mesh geometry={resources.spireGeom} material={resources.spireMat} />
        <mesh
          position={[0, 5.75, 0]}
          scale={[1.0, 1.5, 1.0]}
          geometry={resources.antennaGeom}
          material={resources.spireBandMat}
        />
      </group>
      <group position={[halfW * 0.34, bottomY + 4.9, -20.8]} scale={[0.85, 0.85, 0.85]}>
        <mesh geometry={resources.spireGeom} material={resources.spireMat} />
        <mesh
          position={[0, 5.75, 0]}
          scale={[1.0, 1.4, 1.0]}
          geometry={resources.antennaGeom}
          material={resources.spireBandMat}
        />
      </group>

      {/* Tier 2: Midground tall illuminated 3D skyscrapers */}
      {midBuildings.map((b, idx) => (
        <group key={`city-mid-${idx}`}>
          <mesh
            geometry={resources.boxGeom}
            position={[b.x, b.y, b.z]}
            scale={[b.w, b.h, b.d]}
            material={[
              resources.sideDarkMat,
              resources.sideDarkMat,
              resources.sideDarkMat,
              resources.sideDarkMat,
              resources.midMaterials[b.matIdx],
              resources.sideDarkMat,
            ]}
          />
          {b.hasAntenna && (
            <mesh
              geometry={resources.antennaGeom}
              material={resources.antennaMat}
              position={[b.x, bottomY - 0.5 + b.h + 0.75, b.z]}
            />
          )}
        </group>
      ))}

      {/* Tier 1: Closely-packed foreground illuminated blocks filling the entire bottom edge */}
      {frontBuildings.map((b, idx) => (
        <mesh
          key={`city-front-${idx}`}
          geometry={resources.boxGeom}
          position={[b.x, b.y, b.z]}
          scale={[b.w, b.h, b.d]}
          material={[
            resources.sideDarkMat,
            resources.sideDarkMat,
            resources.sideDarkMat,
            resources.sideDarkMat,
            resources.frontMaterials[b.matIdx],
            resources.sideDarkMat,
          ]}
        />
      ))}

      {/* Layer 4: Pulsing red rooftop aviation beacons */}
      {beaconItems.map((b, idx) => (
        <mesh
          key={`city-beacon-${idx}`}
          ref={(el) => {
            beaconRefs.current[idx] = el;
          }}
          geometry={resources.beaconGeom}
          material={resources.beaconMat}
          position={[b.x, b.y, b.z]}
        />
      ))}

      {/* Solid midnight city-floor backing sealing zero empty gap at the bottom */}
      <mesh
        geometry={resources.groundGeom}
        material={resources.groundMat}
        scale={[fullWidth, 1, 1]}
        position={[0, bottomY - 5.5, -11.2]}
      />

      {/* Boulevard warm streetlights & city traffic glow */}
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[streetPos, 3]} />
          <bufferAttribute attach="attributes-color" args={[streetCol, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={starTexture}
          size={0.55}
          vertexColors
          transparent
          opacity={0.94}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>

      {/* Shimmering lower city bokeh lights */}
      <points ref={reflectionRef} frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[refPos, 3]} />
          <bufferAttribute attach="attributes-color" args={[refCol, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={starTexture}
          size={0.62}
          vertexColors
          transparent
          opacity={0.62}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          sizeAttenuation
        />
      </points>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Layer 8: Deterministic Foreground & Midground Floating Stardust
// ---------------------------------------------------------------------------
function FloatingStardust({
  texture,
  mood,
  isLowPerformance,
  reducedMotion,
}: {
  texture: THREE.Texture;
  mood: ResolvedCosmicMood;
  isLowPerformance: boolean;
  reducedMotion: boolean;
}) {
  const pointsRef = useRef<THREE.Points>(null!);
  const count = isLowPerformance ? 180 : 420;

  const { pos, col, vel } = useMemo(() => {
    const rand = createSeededRandom(9900 + mood.length * 11);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);

    const palette =
      mood === 'snow'
        ? [new THREE.Color('#FFFFFF'), new THREE.Color('#E0F2FE'), new THREE.Color('#7DD3FC'), new THREE.Color('#FDE047')]
        : mood === 'dawn'
          ? [new THREE.Color('#FDE68A'), new THREE.Color('#FDA4AF'), new THREE.Color('#FFFFFF'), new THREE.Color('#FDBA74')]
          : mood === 'newyear'
            ? [
                new THREE.Color('#FDE047'),
                new THREE.Color('#F59E0B'),
                new THREE.Color('#FB7185'),
                new THREE.Color('#FFFFFF'),
              ]
            : [
                new THREE.Color('#FDE047'),
                new THREE.Color('#FFFFFF'),
                new THREE.Color('#67E8F9'),
                new THREE.Color('#F472B6'),
                new THREE.Color('#C084FC'),
              ];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3] = (rand() - 0.5) * 26;
      positions[i3 + 1] = (rand() - 0.5) * 20;
      positions[i3 + 2] = (rand() - 0.5) * 16 + 4;

      const c = palette[Math.floor(rand() * palette.length)];
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;

      velocities[i3] = rand() * 0.24 + 0.1;
      velocities[i3 + 1] = rand() * Math.PI * 2;
      velocities[i3 + 2] = rand() * 0.45 + 0.22;
    }

    return { pos: positions, col: colors, vel: velocities };
  }, [count, mood]);

  useFrame((state, delta) => {
    if (!pointsRef.current || reducedMotion) return;
    const posAttr = pointsRef.current.geometry.attributes.position as THREE.BufferAttribute;
    const array = posAttr.array as Float32Array;
    const t = state.clock.elapsedTime;

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      array[i3 + 1] += delta * vel[i3];
      array[i3] += Math.sin(t * 1.2 + vel[i3 + 1]) * delta * vel[i3 + 2] * 0.35;

      if (array[i3 + 1] > 11) {
        array[i3 + 1] = -11;
      }
    }

    posAttr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[col, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={texture}
        size={0.15}
        vertexColors
        transparent
        opacity={0.88}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}
