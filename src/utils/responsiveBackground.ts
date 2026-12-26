export interface BackgroundLayout {
  aspect: number;
  isPortrait: boolean;
  isMobile: boolean;
  isCompact: boolean;
  /** Horizontal multiplier (0.38..1.0) so side landmarks stay inside narrow phone frames. */
  xScale: number;
  /** Vertical separation multiplier (>1 on portrait) to frame upper & lower vistas cleanly. */
  ySpread: number;
  /** Subtle scale factor (0.7..1.0) for distant landmarks on narrow screens. */
  objScale: number;
  /** Smoothly widened FOV (50..56 deg) on portrait screens for a broader horizon. */
  cameraFov: number;
  /** Reduced touch parallax factor on mobile so taps never jerk the scene. */
  parallaxStrength: number;
  /** Tilted galactic band angle in radians (steeper sweep on portrait). */
  milkyWayTilt: number;
  /** Sun reflection path width multiplier on the sunrise ocean shader. */
  oceanSunSpread: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Computes responsive framing metrics for the 3D GalaxyBackground so every mood
 * (Galaxy, Snow, Meteor, Sunrise Beach) stays balanced across portrait phones,
 * tablets, and widescreen desktops without cropping flanking landmarks.
 */
export function computeBackgroundLayout(width: number, height: number): BackgroundLayout {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const aspect = safeW / safeH;

  const isPortrait = aspect < 0.85;
  const isMobile = safeW < 640;
  const isCompact = aspect < 1.1;

  // Map aspect 0.46 (tall phone) -> 1.35 (desktop) into xScale 0.42 -> 1.0
  const xT = clamp((aspect - 0.46) / (1.35 - 0.46), 0, 1);
  const xScale = clamp(lerp(0.42, 1.0, xT), 0.38, 1.0);

  // Use vertical headroom on portrait viewports to separate sky & horizon elements
  const ySpread = isPortrait ? 1.24 : 1.0;

  // Slightly scale down landmarks on narrow portrait phones so clusters don't crowd
  const objT = clamp((aspect - 0.46) / (1.2 - 0.46), 0, 1);
  const objScale = clamp(lerp(0.72, 1.0, objT), 0.7, 1.0);

  // Smoothly widen vertical FOV from 50 (aspect >= 1.0) up to 56 (aspect <= 0.6)
  const fovT = clamp((1.0 - aspect) / (1.0 - 0.6), 0, 1);
  const cameraFov = lerp(50, 56, fovT);

  const parallaxStrength = isMobile ? 0.3 : 1.0;
  const milkyWayTilt = isPortrait ? 0.62 : 0.34;
  const oceanSunSpread = isPortrait ? 1.35 : 1.0;

  return {
    aspect,
    isPortrait,
    isMobile,
    isCompact,
    xScale,
    ySpread,
    objScale,
    cameraFov,
    parallaxStrength,
    milkyWayTilt,
    oceanSunSpread,
  };
}
