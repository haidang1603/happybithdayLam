import { describe, it, expect, beforeEach } from 'vitest';
import {
  computeCountdownParts,
  getNewYearEveStatus,
  isAutoPromptEligible,
  isNewYearSkyDate,
  resolveNewYearTarget,
} from '@/utils/newYearEve';
import { useExperienceStore } from '@/stores/useExperienceStore';

describe('New Year Eve utilities', () => {
  it('detects solar and lunar sky windows accurately', () => {
    expect(isNewYearSkyDate(new Date(2026, 11, 11))).toBe(false);
    expect(isNewYearSkyDate(new Date(2026, 11, 30))).toBe(false);
    expect(isNewYearSkyDate(new Date(2026, 11, 31))).toBe(true);
    expect(isNewYearSkyDate(new Date(2027, 0, 1))).toBe(true);
    expect(isNewYearSkyDate(new Date(2027, 0, 2))).toBe(true);
    expect(isNewYearSkyDate(new Date(2027, 0, 3))).toBe(false);

    // Lunar New Year 2027: 06/02/2027 (Đinh Mùi)
    expect(isNewYearSkyDate(new Date(2027, 1, 4))).toBe(false);
    expect(isNewYearSkyDate(new Date(2027, 1, 5))).toBe(true);
    expect(isNewYearSkyDate(new Date(2027, 1, 6))).toBe(true);
    expect(isNewYearSkyDate(new Date(2027, 1, 8))).toBe(true);
    expect(isNewYearSkyDate(new Date(2027, 1, 9))).toBe(false);
  });

  it('resolves solar and lunar targets automatically and when forced', () => {
    const dec20 = resolveNewYearTarget(new Date(2026, 11, 20, 12, 0));
    expect(dec20.type).toBe('solar');
    expect(dec20.year).toBe(2027);

    const jan1Status = getNewYearEveStatus(new Date(2027, 0, 1, 0, 19));
    expect(jan1Status.activeType).toBe('solar');
    expect(jan1Status.target.year).toBe(2027);
    expect(jan1Status.isCelebrationLive).toBe(true);

    const jan10 = resolveNewYearTarget(new Date(2027, 0, 10, 12, 0));
    expect(jan10.type).toBe('lunar');
    expect(jan10.zodiacName).toBe('Đinh Mùi');
    expect(jan10.targetDateFormatted).toBe('06/02/2027');

    const feb6Status = getNewYearEveStatus(new Date(2027, 1, 6, 8, 0));
    expect(feb6Status.activeType).toBe('lunar');
    expect(feb6Status.target.zodiacName).toBe('Đinh Mùi');
    expect(feb6Status.isCelebrationLive).toBe(true);

    const forcedLunarOnJan1 = getNewYearEveStatus(new Date(2027, 0, 1, 0, 0), 'lunar');
    expect(forcedLunarOnJan1.target.type).toBe('lunar');
    expect(forcedLunarOnJan1.target.zodiacName).toBe('Đinh Mùi');
    expect(forcedLunarOnJan1.countdown.days).toBe(36);
    expect(forcedLunarOnJan1.isCelebrationLive).toBe(false);

    const forcedSolarOnJan10 = resolveNewYearTarget(new Date(2027, 0, 10, 12, 0), 'solar');
    expect(forcedSolarOnJan10.type).toBe('solar');
    expect(forcedSolarOnJan10.year).toBe(2028);
    expect(forcedSolarOnJan10.targetDateFormatted).toBe('01/01/2028');
  });

  it('computes countdown parts cleanly and clamps at midnight', () => {
    const target = new Date(2027, 0, 1, 0, 0, 0);
    const before = computeCountdownParts(target, new Date(2026, 11, 30, 22, 29, 45));
    expect(before.isMidnightReached).toBe(false);
    expect(before.days).toBe(1);
    expect(before.hours).toBe(1);
    expect(before.minutes).toBe(30);
    expect(before.seconds).toBe(15);

    const after = computeCountdownParts(target, new Date(2027, 0, 1, 0, 0, 5));
    expect(after.isMidnightReached).toBe(true);
    expect(after.totalMs).toBe(0);
    expect(after.days).toBe(0);
    expect(after.hours).toBe(0);
    expect(after.minutes).toBe(0);
    expect(after.seconds).toBe(0);
  });

  it('gates auto-prompt strictly to peak solar and lunar eve/day windows', () => {
    expect(isAutoPromptEligible(new Date(2026, 11, 31, 17, 59))).toBe(false);
    expect(isAutoPromptEligible(new Date(2026, 11, 31, 18, 0))).toBe(true);
    expect(isAutoPromptEligible(new Date(2027, 0, 1, 23, 59))).toBe(true);
    expect(isAutoPromptEligible(new Date(2027, 0, 2, 0, 0))).toBe(false);

    expect(isAutoPromptEligible(new Date(2027, 1, 5, 17, 59))).toBe(false);
    expect(isAutoPromptEligible(new Date(2027, 1, 5, 18, 0))).toBe(true);
    expect(isAutoPromptEligible(new Date(2027, 1, 6, 10, 0))).toBe(true);
    expect(isAutoPromptEligible(new Date(2027, 1, 7, 0, 0))).toBe(false);
  });

  it('keeps Vietnamese pronoun rule (no sentence-ending chú) across generated copy', () => {
    const sentenceEndingChuPattern = /(^|\s)chú(?=\s*[.!?…]|\s*(?:[^\p{L}\p{N},;:-]+\s*)*$)/iu;
    const targets = [
      resolveNewYearTarget(new Date(2026, 11, 31, 23, 0), 'solar'),
      resolveNewYearTarget(new Date(2027, 1, 5, 23, 0), 'lunar'),
      resolveNewYearTarget(new Date(2040, 0, 10), 'lunar'),
    ];
    targets.forEach((t) => {
      expect(sentenceEndingChuPattern.test(t.wishMessage)).toBe(false);
      expect(sentenceEndingChuPattern.test(t.companionQuote)).toBe(false);
    });
  });
});

describe('Experience Store New Year Eve state', () => {
  beforeEach(() => {
    useExperienceStore.getState().resetExperience();
  });

  it('manages open/close, celebration, salvo count, and newyear mood', () => {
    expect(useExperienceStore.getState().newYearEveOpen).toBe(false);
    expect(useExperienceStore.getState().newYearEveActiveCelebration).toBe(false);
    expect(useExperienceStore.getState().fireworkSalvoCount).toBe(0);

    useExperienceStore.getState().openNewYearEve();
    expect(useExperienceStore.getState().newYearEveOpen).toBe(true);

    useExperienceStore.getState().setNewYearEveCelebration(true);
    useExperienceStore.getState().triggerFireworkSalvo();
    expect(useExperienceStore.getState().newYearEveActiveCelebration).toBe(true);
    expect(useExperienceStore.getState().fireworkSalvoCount).toBe(1);

    useExperienceStore.getState().setCosmicMood('newyear');
    expect(useExperienceStore.getState().cosmicMood).toBe('newyear');

    useExperienceStore.getState().closeNewYearEve();
    expect(useExperienceStore.getState().newYearEveOpen).toBe(false);
    expect(useExperienceStore.getState().newYearEveActiveCelebration).toBe(false);
  });
});
