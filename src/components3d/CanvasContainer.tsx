import { Suspense, lazy, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { useExperienceStore } from '@/stores/useExperienceStore';
import { resolveCosmicMood } from '@/utils/cosmicMood';
import { GalaxyBackground } from './GalaxyBackground';
import { WebGLFallback } from '@/components/effects/WebGLFallback';
import type { FireworksIntensity } from './Fireworks3D';

const BirthdayCake3D = lazy(() =>
  import('./BirthdayCake3D').then((m) => ({ default: m.BirthdayCake3D }))
);
const GiftBox3D = lazy(() =>
  import('./GiftBox3D').then((m) => ({ default: m.GiftBox3D }))
);
const FlowerBouquet3D = lazy(() =>
  import('./FlowerBouquet3D').then((m) => ({ default: m.FlowerBouquet3D }))
);
const Fireworks3D = lazy(() =>
  import('./Fireworks3D').then((m) => ({ default: m.Fireworks3D }))
);

export function CanvasContainer() {
  const currentScene = useExperienceStore((state) => state.currentScene);
  const webGLSupported = useExperienceStore((state) => state.webGLSupported);
  const isLowPerformance = useExperienceStore((state) => state.isLowPerformance);
  const cosmicMood = useExperienceStore((state) => state.cosmicMood);
  const newYearEveOpen = useExperienceStore((state) => state.newYearEveOpen);
  const newYearEveActiveCelebration = useExperienceStore(
    (state) => state.newYearEveActiveCelebration
  );

  const resolvedMood = useMemo(() => resolveCosmicMood(cosmicMood), [cosmicMood]);

  if (!webGLSupported) {
    return <WebGLFallback />;
  }

  const fireworksActive =
    currentScene === 'finale' ||
    newYearEveActiveCelebration ||
    resolvedMood === 'newyear' ||
    newYearEveOpen;
  const fireworksIntensity: FireworksIntensity = newYearEveActiveCelebration
    ? 'grand'
    : currentScene === 'finale'
      ? 'normal'
      : 'ambient';

  return (
    <div className="fixed inset-0 z-0 pointer-events-auto">
      <Canvas
        camera={{ position: [0, 1, 16], fov: 50 }}
        dpr={isLowPerformance ? [1, 1] : [1, 1.5]}
        gl={{
          antialias: !isLowPerformance,
          powerPreference: 'high-performance',
          alpha: true,
        }}
      >
        <Suspense fallback={null}>
          {/* Universal Galactic Starfield & Nebulae */}
          <GalaxyBackground />

          {/* Interactive 3D Birthday Cake */}
          {!newYearEveOpen && currentScene === 'cake' && <BirthdayCake3D />}

          {/* Interactive 3D Secret Gift Box */}
          {!newYearEveOpen && currentScene === 'gift' && <GiftBox3D />}

          {/* Interactive 3D Flower Bouquet */}
          {!newYearEveOpen && currentScene === 'bouquet' && <FlowerBouquet3D />}

          {/* Dynamic 3D Fireworks Finale / New Year's Eve */}
          {fireworksActive && (
            <Fireworks3D active={fireworksActive} intensity={fireworksIntensity} />
          )}

          {/* Controls for user interactive viewing (free 3D rotation & zoom in bouquet scene) */}
          <OrbitControls
            enableZoom={currentScene === 'bouquet'}
            minDistance={5.5}
            maxDistance={16.5}
            enablePan={false}
            rotateSpeed={0.9}
            enableDamping={true}
            dampingFactor={0.06}
            maxPolarAngle={currentScene === 'bouquet' ? Math.PI - 0.2 : Math.PI / 1.7}
            minPolarAngle={currentScene === 'bouquet' ? 0.2 : Math.PI / 2.5}
            enabled={
              !newYearEveOpen &&
              (currentScene === 'cake' || currentScene === 'gift' || currentScene === 'bouquet')
            }
          />
        </Suspense>
      </Canvas>
    </div>
  );
}

