import { describe, it, expect } from 'vitest';
import { computeBackgroundLayout } from '@/utils/responsiveBackground';

describe('computeBackgroundLayout', () => {
  it('returns full desktop framing at 1920x1080', () => {
    const layout = computeBackgroundLayout(1920, 1080);
    expect(layout.isPortrait).toBe(false);
    expect(layout.isMobile).toBe(false);
    expect(layout.isCompact).toBe(false);
    expect(layout.xScale).toBe(1);
    expect(layout.ySpread).toBe(1);
    expect(layout.objScale).toBe(1);
    expect(layout.cameraFov).toBe(50);
    expect(layout.parallaxStrength).toBe(1);
    expect(layout.milkyWayTilt).toBeCloseTo(0.34, 2);
    expect(layout.oceanSunSpread).toBe(1);
  });

  it('keeps flanking landmarks inside the frame on portrait phones (390x844)', () => {
    const layout = computeBackgroundLayout(390, 844);
    expect(layout.isPortrait).toBe(true);
    expect(layout.isMobile).toBe(true);
    expect(layout.isCompact).toBe(true);
    expect(layout.xScale).toBeGreaterThanOrEqual(0.38);
    expect(layout.xScale).toBeLessThan(0.5);
    expect(layout.ySpread).toBeCloseTo(1.24, 2);
    expect(layout.objScale).toBeGreaterThanOrEqual(0.7);
    expect(layout.objScale).toBeLessThan(0.8);
    expect(layout.cameraFov).toBe(56);
    expect(layout.parallaxStrength).toBe(0.3);
    expect(layout.milkyWayTilt).toBeCloseTo(0.62, 2);
    expect(layout.oceanSunSpread).toBeCloseTo(1.35, 2);
  });

  it('handles compact small phones (360x640) cleanly within safe bounds', () => {
    const layout = computeBackgroundLayout(360, 640);
    expect(layout.isPortrait).toBe(true);
    expect(layout.isMobile).toBe(true);
    expect(layout.xScale).toBeGreaterThanOrEqual(0.38);
    expect(layout.xScale).toBeLessThan(0.6);
    expect(layout.objScale).toBeGreaterThanOrEqual(0.7);
    expect(layout.cameraFov).toBeGreaterThan(50);
    expect(layout.cameraFov).toBeLessThanOrEqual(56);
  });

  it('scales gracefully on tablet portrait (768x1024)', () => {
    const layout = computeBackgroundLayout(768, 1024);
    expect(layout.isPortrait).toBe(true);
    expect(layout.isMobile).toBe(false);
    expect(layout.isCompact).toBe(true);
    expect(layout.xScale).toBeGreaterThan(0.5);
    expect(layout.xScale).toBeLessThan(0.75);
    expect(layout.parallaxStrength).toBe(1);
  });

  it('treats landscape phone (844x390) as wide non-portrait layout', () => {
    const layout = computeBackgroundLayout(844, 390);
    expect(layout.isPortrait).toBe(false);
    expect(layout.isMobile).toBe(false);
    expect(layout.xScale).toBe(1);
    expect(layout.ySpread).toBe(1);
    expect(layout.cameraFov).toBe(50);
    expect(layout.oceanSunSpread).toBe(1);
  });
});
