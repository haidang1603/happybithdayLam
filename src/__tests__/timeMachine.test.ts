import { describe, it, expect, beforeEach } from 'vitest';
import { getBirthdayTimeStats } from '@/utils/birthdayTimeMachine';
import { useExperienceStore } from '@/stores/useExperienceStore';

describe('Birthday Time Machine', () => {
  it('detects exact birthday today', () => {
    const stats = getBirthdayTimeStats('2006-12-02', 'Nguyễn Lam', new Date(2026, 11, 2, 14, 30));
    expect(stats.isBirthdayToday).toBe(true);
    expect(stats.currentAge).toBe(20);
    expect(stats.nextAge).toBe(21);
    expect(stats.daysSinceLastBirthday).toBe(0);
    expect(stats.daysUntilNextBirthday).toBe(365);
    expect(stats.yearProgressPercent).toBe(100);
  });

  it('computes post-birthday elapsed days and countdown to next birthday', () => {
    const stats = getBirthdayTimeStats('2006-12-02', 'Nguyễn Lam', new Date(2026, 11, 11, 2, 0));
    expect(stats.isBirthdayToday).toBe(false);
    expect(stats.currentAge).toBe(20);
    expect(stats.nextAge).toBe(21);
    expect(stats.daysSinceLastBirthday).toBe(9);
    expect(stats.daysUntilNextBirthday).toBe(356);
    expect(stats.lastBirthdayFormatted).toBe('02/12/2026');
    expect(stats.nextBirthdayFormatted).toBe('02/12/2027');
  });

  it('handles year rollover after December', () => {
    const stats = getBirthdayTimeStats('2006-12-02', 'Nguyễn Lam', new Date(2027, 0, 1, 9, 0));
    expect(stats.isBirthdayToday).toBe(false);
    expect(stats.currentAge).toBe(20);
    expect(stats.daysSinceLastBirthday).toBe(30);
    expect(stats.daysUntilNextBirthday).toBe(335);
    expect(stats.seasonalNote).toBeTruthy();
  });

  it('shows upcoming birthday message within 30 days', () => {
    const stats = getBirthdayTimeStats('2006-12-02', 'Nguyễn Lam', new Date(2027, 10, 25, 10, 0));
    expect(stats.isBirthdayToday).toBe(false);
    expect(stats.daysUntilNextBirthday).toBe(7);
    expect(stats.greetingTitle).toContain('tuổi 21');
  });

  it('shows 1-week, 1-month, and Tet holiday notes plus letterHiddenQuote', () => {
    const oneWeek = getBirthdayTimeStats('2006-12-02', 'Nguyễn Lam', new Date(2026, 11, 9, 10, 0));
    expect(oneWeek.daysSinceLastBirthday).toBe(7);
    expect(oneWeek.greetingTitle).toContain('1 tuần');
    expect(oneWeek.letterHiddenQuote).toContain('Nguyễn Lam');

    const oneMonth = getBirthdayTimeStats('2006-12-02', 'Nguyễn Lam', new Date(2027, 0, 1, 10, 0));
    expect(oneMonth.daysSinceLastBirthday).toBe(30);
    expect(oneMonth.greetingTitle).toContain('1 tháng');

    const tet = getBirthdayTimeStats('2006-12-02', 'Nguyễn Lam', new Date(2027, 1, 6, 10, 0));
    expect(tet.seasonalNote).toContain('Tết Nguyên Đán');
    expect(tet.letterHiddenQuote).toContain('Tết Nguyên Đán');
  });
});

describe('Experience Store TimeMachineMode', () => {
  beforeEach(() => {
    useExperienceStore.getState().resetExperience();
  });

  it('defaults to today mode and switches to birthday mode', () => {
    expect(useExperienceStore.getState().timeMachineMode).toBe('today');
    useExperienceStore.getState().setTimeMachineMode('birthday');
    expect(useExperienceStore.getState().timeMachineMode).toBe('birthday');
  });
});
