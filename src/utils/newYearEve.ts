export type NewYearType = 'solar' | 'lunar';

export interface LunarNewYearEntry {
  year: number;
  monthIndex: number; // 0-indexed (0 = Jan, 1 = Feb)
  day: number;
  zodiacName: string;
}

export interface NewYearTarget {
  type: NewYearType;
  year: number;
  zodiacName?: string;
  targetDate: Date;
  targetDateFormatted: string;
  title: string;
  shortLabel: string;
  emoji: string;
  celebrationHeadline: string;
  celebrationSubline: string;
  wishMessage: string;
  companionQuote: string;
  autoPromptKey: string;
}

export interface CountdownParts {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isMidnightReached: boolean;
}

export interface NewYearEveStatus {
  activeType: NewYearType;
  target: NewYearTarget;
  countdown: CountdownParts;
  isNewYearWindow: boolean;
  isCelebrationLive: boolean;
  isAutoPromptEligible: boolean;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const AUTO_PROMPT_STORAGE_PREFIX = 'galaxy-ny-eve-seen-';

export const LUNAR_NEW_YEAR_ENTRIES: LunarNewYearEntry[] = [
  { year: 2026, monthIndex: 1, day: 17, zodiacName: 'Bính Ngọ' },
  { year: 2027, monthIndex: 1, day: 6, zodiacName: 'Đinh Mùi' },
  { year: 2028, monthIndex: 0, day: 26, zodiacName: 'Mậu Thân' },
  { year: 2029, monthIndex: 1, day: 13, zodiacName: 'Kỷ Dậu' },
  { year: 2030, monthIndex: 1, day: 3, zodiacName: 'Canh Tuất' },
  { year: 2031, monthIndex: 0, day: 23, zodiacName: 'Tân Hợi' },
  { year: 2032, monthIndex: 1, day: 11, zodiacName: 'Nhâm Tý' },
];

function localCalendarDayDiff(from: Date, to: Date): number {
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((utcFrom - utcTo) / MS_PER_DAY);
}

function formatDateVi(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function isSolarSkyWindow(now: Date): boolean {
  const month = now.getMonth();
  const day = now.getDate();
  return (month === 11 && day === 31) || (month === 0 && day >= 1 && day <= 2);
}

function isLunarSkyWindow(now: Date): boolean {
  for (const entry of LUNAR_NEW_YEAR_ENTRIES) {
    const tetDate = new Date(entry.year, entry.monthIndex, entry.day);
    const diffDays = localCalendarDayDiff(now, tetDate);
    if (diffDays >= -1 && diffDays <= 2) {
      return true;
    }
  }
  return false;
}

export function isNewYearSkyDate(now: Date = new Date()): boolean {
  return isSolarSkyWindow(now) || isLunarSkyWindow(now);
}

function buildSolarTarget(now: Date): NewYearTarget {
  const isCelebratingCurrentYear = now.getMonth() === 0 && now.getDate() <= 2;
  const year = isCelebratingCurrentYear ? now.getFullYear() : now.getFullYear() + 1;
  const targetDate = new Date(year, 0, 1, 0, 0, 0);

  return {
    type: 'solar',
    year,
    targetDate,
    targetDateFormatted: formatDateVi(targetDate),
    title: `Giao Thừa Tết Dương Lịch ${year}`,
    shortLabel: `Tết Dương ${year}`,
    emoji: '🎆',
    celebrationHeadline: `CHÚC MỪNG NĂM MỚI ${year}!`,
    celebrationSubline: `Khoảnh khắc chuyển giao sang năm ${year} rực rỡ giữa bầu trời đèn trời & pháo hoa`,
    wishMessage: `Bước sang năm ${year} thật nhiều năng lượng mới, chúc Lam luôn mạnh khỏe, giữ mãi nụ cười tươi tắn và chạm tay tới mọi dự định đang ấp ủ. Dù năm mới có bận rộn thế nào, hãy nhớ rằng chú luôn có một người bạn đồng hành đáng tin cậy ở đây nhé Lam!`,
    companionQuote: `Happy New Year ${year} nha Lam! Chúc năm nay điều ước nào của chú cũng sáng rực như pháo hoa trên kia ✨`,
    autoPromptKey: `solar-${year}`,
  };
}

function buildLunarTarget(now: Date): NewYearTarget {
  const matched = LUNAR_NEW_YEAR_ENTRIES.find((entry) => {
    const endOfMung3 = new Date(entry.year, entry.monthIndex, entry.day + 3, 0, 0, 0);
    return now.getTime() < endOfMung3.getTime();
  });

  if (matched) {
    const targetDate = new Date(matched.year, matched.monthIndex, matched.day, 0, 0, 0);
    return {
      type: 'lunar',
      year: matched.year,
      zodiacName: matched.zodiacName,
      targetDate,
      targetDateFormatted: formatDateVi(targetDate),
      title: `Giao Thừa Tết ${matched.zodiacName} ${matched.year}`,
      shortLabel: `Tết ${matched.zodiacName} ${matched.year}`,
      emoji: '🧧',
      celebrationHeadline: `CHÚC MỪNG NĂM MỚI ${matched.zodiacName.toUpperCase()}!`,
      celebrationSubline: `Mùng 1 Tết ${matched.zodiacName} (${formatDateVi(targetDate)}) — Vạn sự như ý, bình an và rạng rỡ`,
      wishMessage: `Xuân ${matched.zodiacName} ${matched.year} gõ cửa rồi! Chúc Lam và gia đình một năm mới an khang, mạnh khỏe, vạn sự hanh thông và ngập tràn tiếng cười. Chúc tuổi 20 của chú học gì hiểu nấy, làm gì cũng suôn sẻ và luôn gặp toàn điều dịu dàng nhất nha Lam!`,
      companionQuote: `Chúc mừng năm mới ${matched.zodiacName} nha Lam! Lì xì tinh thần một bầu trời pháo hoa cho chú nè 🧧`,
      autoPromptKey: `lunar-${matched.year}`,
    };
  }

  const fallbackYear = now.getFullYear() + 1;
  const fallbackDate = new Date(fallbackYear, 1, 1, 0, 0, 0);
  return {
    type: 'lunar',
    year: fallbackYear,
    targetDate: fallbackDate,
    targetDateFormatted: formatDateVi(fallbackDate),
    title: `Giao Thừa Tết Nguyên Đán ${fallbackYear}`,
    shortLabel: `Tết Âm ${fallbackYear}`,
    emoji: '🧧',
    celebrationHeadline: `CHÚC MỪNG NĂM MỚI ${fallbackYear}!`,
    celebrationSubline: 'Mùng 1 Tết Nguyên Đán — Bình an, sum vầy và ngập tràn niềm vui',
    wishMessage: `Chúc Lam và gia đình một năm mới ${fallbackYear} bình an, mạnh khỏe, vạn sự như ý và luôn rạng rỡ tiếng cười nhé Lam!`,
    companionQuote: `Chúc mừng năm mới nha Lam! Mong cả năm chú luôn vui vẻ và may mắn ✨`,
    autoPromptKey: `lunar-${fallbackYear}`,
  };
}

export function resolveNewYearTarget(
  now: Date = new Date(),
  preferredType?: NewYearType
): NewYearTarget {
  if (preferredType === 'solar') {
    return buildSolarTarget(now);
  }
  if (preferredType === 'lunar') {
    return buildLunarTarget(now);
  }

  if (isSolarSkyWindow(now)) {
    return buildSolarTarget(now);
  }
  if (isLunarSkyWindow(now)) {
    return buildLunarTarget(now);
  }

  const solarTarget = buildSolarTarget(now);
  const lunarTarget = buildLunarTarget(now);
  const solarDiff = solarTarget.targetDate.getTime() - now.getTime();
  const lunarDiff = lunarTarget.targetDate.getTime() - now.getTime();

  return solarDiff <= lunarDiff ? solarTarget : lunarTarget;
}

export function computeCountdownParts(
  targetDate: Date,
  now: Date = new Date()
): CountdownParts {
  const diffMs = targetDate.getTime() - now.getTime();

  if (diffMs <= 0) {
    return {
      totalMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isMidnightReached: true,
    };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    totalMs: diffMs,
    days,
    hours,
    minutes,
    seconds,
    isMidnightReached: false,
  };
}

export function isAutoPromptEligible(now: Date = new Date()): boolean {
  const month = now.getMonth();
  const day = now.getDate();
  const hours = now.getHours();

  // Solar peak: Dec 31 from 18:00 or all day Jan 1
  if ((month === 11 && day === 31 && hours >= 18) || (month === 0 && day === 1)) {
    return true;
  }

  // Lunar peak: Đêm Giao Thừa (diff -1) from 18:00 or all day Mùng 1 Tết (diff 0)
  for (const entry of LUNAR_NEW_YEAR_ENTRIES) {
    const tetDate = new Date(entry.year, entry.monthIndex, entry.day);
    const diffDays = localCalendarDayDiff(now, tetDate);
    if ((diffDays === -1 && hours >= 18) || diffDays === 0) {
      return true;
    }
  }

  return false;
}

export function getNewYearEveStatus(
  now: Date = new Date(),
  preferredType?: NewYearType
): NewYearEveStatus {
  const target = resolveNewYearTarget(now, preferredType);
  const countdown = computeCountdownParts(target.targetDate, now);

  return {
    activeType: target.type,
    target,
    countdown,
    isNewYearWindow: isNewYearSkyDate(now),
    isCelebrationLive: countdown.isMidnightReached,
    isAutoPromptEligible: isAutoPromptEligible(now),
  };
}

export function hasSeenAutoPrompt(key: string): boolean {
  try {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem(`${AUTO_PROMPT_STORAGE_PREFIX}${key}`) === '1';
    }
  } catch {
    // Ignore storage access errors
  }
  return false;
}

export function markAutoPromptSeen(key: string): void {
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(`${AUTO_PROMPT_STORAGE_PREFIX}${key}`, '1');
    }
  } catch {
    // Ignore storage access errors
  }
}
