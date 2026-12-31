import { describe, it, expect } from 'vitest';
import { resolveCosmicMood } from '@/utils/cosmicMood';
import { getTimeCapsuleStatus } from '@/utils/timeCapsule';
import { DAILY_FORTUNES, drawDailyMemory, getTodayDateKey } from '@/utils/dailyMemoryFortune';
import { birthdayConfig } from '@/config/birthday.config';

describe('Cosmic Mood', () => {
  it('resolves auto mood to snow in December, newyear on solar/lunar eve, and galaxy in other months', () => {
    expect(resolveCosmicMood('auto', new Date(2026, 11, 11))).toBe('snow');
    expect(resolveCosmicMood('auto', new Date(2027, 0, 1))).toBe('newyear');
    expect(resolveCosmicMood('auto', new Date(2027, 1, 6))).toBe('newyear');
    expect(resolveCosmicMood('auto', new Date(2027, 2, 15))).toBe('galaxy');
  });

  it('returns explicit mood directly', () => {
    expect(resolveCosmicMood('meteor', new Date(2026, 11, 11))).toBe('meteor');
    expect(resolveCosmicMood('dawn', new Date(2026, 11, 11))).toBe('dawn');
    expect(resolveCosmicMood('newyear', new Date(2027, 2, 15))).toBe('newyear');
  });
});

describe('Time Capsule', () => {
  it('stays locked with remaining countdown before unlock date', () => {
    const status = getTimeCapsuleStatus('2027-01-02T00:00:00', new Date(2026, 11, 31, 22, 30, 0));
    expect(status.isUnlocked).toBe(false);
    expect(status.days).toBe(1);
    expect(status.hours).toBe(1);
    expect(status.minutes).toBe(30);
    expect(status.seconds).toBe(0);
  });

  it('unlocks automatically on or after unlock date', () => {
    const status = getTimeCapsuleStatus('2027-01-02T00:00:00', new Date(2027, 0, 2, 0, 0, 1));
    expect(status.isUnlocked).toBe(true);
    expect(status.days).toBe(0);
  });
});

describe('Daily Memory Fortune', () => {
  it('draws a valid memory and fortune for today', () => {
    const today = new Date(2026, 11, 11);
    const draw = drawDailyMemory(birthdayConfig.memories, today, true);
    expect(draw).not.toBeNull();
    expect(draw?.dateKey).toBe(getTodayDateKey(today));
    expect(birthdayConfig.memories.some((m) => m.id === draw?.memoryId)).toBe(true);
    expect(draw?.fortune.length).toBeGreaterThan(10);
  });

  it('uses "Lam" instead of standalone "chú" in all daily fortunes', () => {
    const standaloneChuPattern = /(^|[\s—–-])chú([\s.,!?]|$)/i;
    DAILY_FORTUNES.forEach((fortune) => {
      expect(standaloneChuPattern.test(fortune)).toBe(false);
    });
  });
});
