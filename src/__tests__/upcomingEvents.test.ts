import { describe, it, expect } from 'vitest';
import { getUpcomingEvents } from '@/utils/upcomingEvents';

describe('Upcoming Shared Events', () => {
  it('returns Christmas as nearest event on Dec 11, 2026', () => {
    const events = getUpcomingEvents(new Date(2026, 11, 11), 3);
    expect(events).toHaveLength(3);
    expect(events[0].id).toBe('christmas');
    expect(events[0].daysRemaining).toBe(14);
    expect(events[0].dateFormatted).toBe('25/12/2026');
    expect(events[1].id).toBe('new-year');
    expect(events[2].id).toBe('tet-lunar');
  });

  it('marks event as today when date matches exactly', () => {
    const events = getUpcomingEvents(new Date(2026, 11, 25), 1);
    expect(events[0].id).toBe('christmas');
    expect(events[0].isToday).toBe(true);
    expect(events[0].daysRemaining).toBe(0);
  });

  it('rolls over to Tet 2027 in mid-January', () => {
    const events = getUpcomingEvents(new Date(2027, 0, 10), 2);
    expect(events[0].id).toBe('tet-lunar');
    expect(events[0].dateFormatted).toBe('06/02/2027');
    expect(events[0].daysRemaining).toBe(27);
    expect(events[1].id).toBe('womens-day');
  });
});
