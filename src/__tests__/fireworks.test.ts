import { describe, it, expect, beforeEach } from 'vitest';
import {
  FIREWORK_COLOR_PAIRS,
  FIREWORK_PATTERNS,
  GREETING_HALF_W,
  computeLamVelocityScale,
  generateBurstSamples,
} from '@/utils/fireworksPatterns';
import { createSeededRandom } from '@/components3d/backgroundTextures';
import { useExperienceStore } from '@/stores/useExperienceStore';

describe('Fireworks pyrotechnic patterns', () => {
  it('keeps 6 repeatable shell patterns (textLam reserved for 1-time grand finale) and valid hex palettes', () => {
    expect(FIREWORK_PATTERNS).toEqual([
      'chrysanthemum',
      'brocadeWillow',
      'doubleRing',
      'palm',
      'crossette',
      'strobePeony',
    ]);
    expect(FIREWORK_PATTERNS).not.toContain('textLam');
    expect(FIREWORK_COLOR_PAIRS.length).toBeGreaterThanOrEqual(6);
    const hexPattern = /^#[0-9A-F]{6}$/i;
    FIREWORK_COLOR_PAIRS.forEach((pair) => {
      expect(hexPattern.test(pair.primary)).toBe(true);
      expect(hexPattern.test(pair.secondary)).toBe(true);
      expect(hexPattern.test(pair.flash)).toBe(true);
    });
  });

  it('generates valid finite samples for every pattern and scales for low performance', () => {
    const validRoles = new Set(['primary', 'secondary', 'gold', 'core']);
    FIREWORK_PATTERNS.forEach((pattern, idx) => {
      const full = generateBurstSamples(pattern, 1.0, createSeededRandom(100 + idx));
      const low = generateBurstSamples(pattern, 0.5, createSeededRandom(100 + idx));

      expect(full.length).toBeGreaterThan(10);
      expect(low.length).toBeLessThan(full.length);

      full.forEach((s) => {
        expect(Number.isFinite(s.vx)).toBe(true);
        expect(Number.isFinite(s.vy)).toBe(true);
        expect(Number.isFinite(s.vz)).toBe(true);
        expect(s.maxLife).toBeGreaterThan(0);
        expect(s.size).toBeGreaterThan(0);
        expect(validRoles.has(s.colorRole)).toBe(true);
      });
    });
  });

  it('marks crossette comets with splitAfter > 0 for 2-stage detonation', () => {
    const samples = generateBurstSamples('crossette', 1.0, createSeededRandom(42));
    const splitters = samples.filter((s) => typeof s.splitAfter === 'number' && s.splitAfter > 0);
    expect(splitters.length).toBeGreaterThanOrEqual(8);
  });

  it('computes uniform single-line greeting velocity scale without distorting letter proportions', () => {
    const drag = 0.935;
    const dragFactor = 60 * (1 - drag);

    const desktop = computeLamVelocityScale(34, 19.2, drag);
    expect(desktop.scaleX).toBe(desktop.scaleY);
    expect((GREETING_HALF_W * desktop.scaleX) / dragFactor).toBeCloseTo(34 * 0.4, 2);

    const portrait = computeLamVelocityScale(14, 24.8, drag);
    expect(portrait.scaleX).toBe(portrait.scaleY);
    expect((GREETING_HALF_W * portrait.scaleX) / dragFactor).toBeCloseTo(14 * 0.45, 2);
  });

  it('shapes crisp single-line HAPPY NEW YEAR LAM greeting with near-zero gravity and >=6.0s linger', () => {
    const full = generateBurstSamples('textLam', 1.0, createSeededRandom(2027)).filter(
      (s) => s.colorRole !== 'core'
    );
    const low = generateBurstSamples('textLam', 0.5, createSeededRandom(2027)).filter(
      (s) => s.colorRole !== 'core'
    );

    expect(low.length).toBeLessThan(full.length);
    const textSparks = full.filter((s) => s.gravity <= 0.08);
    expect(textSparks.length).toBeGreaterThan(250);

    // Every letter spark stays on 1 clean horizontal baseline
    expect(textSparks.every((s) => Math.abs(s.vy) <= 0.65)).toBe(true);
    expect(textSparks.some((s) => s.vx < -6.0)).toBe(true);
    expect(textSparks.some((s) => s.vx > 6.0)).toBe(true);

    const minTextLife = Math.min(...textSparks.map((s) => s.maxLife));
    expect(minTextLife).toBeGreaterThanOrEqual(6.0);
  });

  it('produces wide burst speeds and extended lingering lifetimes for blooming patterns', () => {
    const longPatterns = [
      'chrysanthemum',
      'brocadeWillow',
      'doubleRing',
      'palm',
      'strobePeony',
    ] as const;

    longPatterns.forEach((pattern, idx) => {
      const samples = generateBurstSamples(pattern, 1.0, createSeededRandom(500 + idx)).filter(
        (s) => s.colorRole !== 'core'
      );
      const maxSpeed = Math.max(...samples.map((s) => Math.hypot(s.vx, s.vy, s.vz)));
      const maxLife = Math.max(...samples.map((s) => s.maxLife));
      expect(maxSpeed).toBeGreaterThanOrEqual(4.5);
      expect(maxLife).toBeGreaterThanOrEqual(2.5);
    });
  });
});

describe('Experience Store firework targeting queue', () => {
  beforeEach(() => {
    useExperienceStore.getState().resetExperience();
  });

  it('increments seq when queuing target shots and clears on close/reset', () => {
    expect(useExperienceStore.getState().queuedFireworkTarget).toBeNull();

    useExperienceStore.getState().queueFireworkAt(0.25, 0.5);
    expect(useExperienceStore.getState().queuedFireworkTarget).toEqual({
      nx: 0.25,
      ny: 0.5,
      seq: 1,
    });

    useExperienceStore.getState().queueFireworkAt(-0.4, 0.2);
    expect(useExperienceStore.getState().queuedFireworkTarget).toEqual({
      nx: -0.4,
      ny: 0.2,
      seq: 2,
    });

    useExperienceStore.getState().closeNewYearEve();
    expect(useExperienceStore.getState().queuedFireworkTarget).toBeNull();

    useExperienceStore.getState().queueFireworkAt(0, 0.3);
    expect(useExperienceStore.getState().queuedFireworkTarget?.seq).toBe(1);

    useExperienceStore.getState().resetExperience();
    expect(useExperienceStore.getState().queuedFireworkTarget).toBeNull();
  });

  it('tracks fireworksShowPlaying lifecycle with WebGL guard', () => {
    expect(useExperienceStore.getState().fireworksShowPlaying).toBe(false);

    useExperienceStore.getState().setWebGLSupported(true);
    useExperienceStore.getState().setScene('finale');
    expect(useExperienceStore.getState().fireworksShowPlaying).toBe(true);

    useExperienceStore.getState().setScene('portal');
    expect(useExperienceStore.getState().fireworksShowPlaying).toBe(false);

    useExperienceStore.getState().setNewYearEveCelebration(true);
    expect(useExperienceStore.getState().fireworksShowPlaying).toBe(true);

    useExperienceStore.getState().setFireworksShowPlaying(false);
    expect(useExperienceStore.getState().fireworksShowPlaying).toBe(false);

    useExperienceStore.getState().setNewYearEveCelebration(true);
    useExperienceStore.getState().closeNewYearEve();
    expect(useExperienceStore.getState().fireworksShowPlaying).toBe(false);

    useExperienceStore.getState().setWebGLSupported(false);
    useExperienceStore.getState().setScene('finale');
    expect(useExperienceStore.getState().fireworksShowPlaying).toBe(false);

    useExperienceStore.getState().setNewYearEveCelebration(true);
    expect(useExperienceStore.getState().fireworksShowPlaying).toBe(false);

    useExperienceStore.getState().resetExperience();
    expect(useExperienceStore.getState().fireworksShowPlaying).toBe(false);
  });
});
