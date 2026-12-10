export interface UpcomingEvent {
  id: string;
  title: string;
  emoji: string;
  dateFormatted: string;
  daysRemaining: number;
  isToday: boolean;
  description: string;
}

interface RawEventDef {
  id: string;
  title: string;
  emoji: string;
  description: string;
  getNextDate: (today: Date) => Date;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toLocalMidnight(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function diffDays(from: Date, to: Date): number {
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((utcTo - utcFrom) / MS_PER_DAY);
}

function formatDateVi(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function nextAnnualDate(monthIndex: number, day: number, today: Date): Date {
  const thisYear = new Date(today.getFullYear(), monthIndex, day);
  if (thisYear >= today) return thisYear;
  return new Date(today.getFullYear() + 1, monthIndex, day);
}

const TET_DATES: Array<[number, number, number]> = [
  [2027, 1, 6],  // 06/02/2027
  [2028, 0, 26], // 26/01/2028
  [2029, 1, 13], // 13/02/2029
  [2030, 1, 3],  // 03/02/2030
];

const EVENT_DEFS: RawEventDef[] = [
  {
    id: 'christmas',
    title: 'Giáng Sinh An Lành',
    emoji: '🎄',
    description: 'Mùa đông ấm áp cùng ánh đèn lung linh',
    getNextDate: (today) => nextAnnualDate(11, 25, today),
  },
  {
    id: 'new-year',
    title: 'Tết Dương Lịch',
    emoji: '🎆',
    description: 'Khởi đầu năm mới thật nhiều năng lượng',
    getNextDate: (today) => nextAnnualDate(0, 1, today),
  },
  {
    id: 'tet-lunar',
    title: 'Tết Nguyên Đán',
    emoji: '🧧',
    description: 'Mùng 1 Tết sum vầy, bình an và rực rỡ',
    getNextDate: (today) => {
      for (const [y, m, d] of TET_DATES) {
        const candidate = new Date(y, m, d);
        if (candidate >= today) return candidate;
      }
      return new Date(today.getFullYear() + 1, 1, 1);
    },
  },
  {
    id: 'womens-day',
    title: 'Quốc Tế Phụ Nữ 8/3',
    emoji: '💐',
    description: 'Ngày tôn vinh phái đẹp luôn rạng rỡ',
    getNextDate: (today) => nextAnnualDate(2, 8, today),
  },
  {
    id: 'vn-womens-day',
    title: 'Ngày Phụ Nữ Việt Nam 20/10',
    emoji: '🌸',
    description: 'Chúc chú luôn xinh đẹp và thật nhiều hoa',
    getNextDate: (today) => nextAnnualDate(9, 20, today),
  },
  {
    id: 'birthday-lam',
    title: 'Sinh Nhật Mỹ Lam',
    emoji: '🎂',
    description: 'Ngày đặc biệt nhất trong vũ trụ này',
    getNextDate: (today) => nextAnnualDate(11, 2, today),
  },
];

export function getUpcomingEvents(
  now: Date = new Date(),
  limit = 3
): UpcomingEvent[] {
  const today = toLocalMidnight(now);

  return EVENT_DEFS.map((def) => {
    const nextDate = def.getNextDate(today);
    const daysRemaining = diffDays(today, nextDate);

    return {
      id: def.id,
      title: def.title,
      emoji: def.emoji,
      dateFormatted: formatDateVi(nextDate),
      daysRemaining,
      isToday: daysRemaining === 0,
      description: def.description,
    };
  })
    .sort((a, b) => a.daysRemaining - b.daysRemaining)
    .slice(0, limit);
}
