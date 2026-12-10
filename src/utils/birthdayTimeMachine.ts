export interface BirthdayTimeStats {
  isBirthdayToday: boolean;
  currentAge: number;
  nextAge: number;
  daysSinceLastBirthday: number;
  daysUntilNextBirthday: number;
  daysAlive: number;
  yearProgressPercent: number;
  lastBirthdayFormatted: string;
  nextBirthdayFormatted: string;
  greetingTitle: string;
  greetingMessage: string;
  seasonalNote: string | null;
  letterHiddenQuote: string;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toLocalMidnight(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function parseIsoDateLocal(isoDate: string): Date {
  const [yearStr, monthStr, dayStr] = isoDate.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr) - 1;
  const day = Number(dayStr);
  return new Date(year, month, day);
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

function getSeasonalNote(today: Date): string | null {
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const day = today.getDate();

  if (month === 12 && day >= 20 && day <= 26) {
    return '🎄 Giáng Sinh an lành nhé! Chúc chú một mùa đông thật ấm áp.';
  }
  if ((month === 12 && day >= 30) || (month === 1 && day <= 3)) {
    return '🎆 Năm mới rực rỡ — chúc mọi dự định của chú đều thành hiện thực!';
  }
  // Tết Nguyên Đán (Đinh Mùi 2027: 06/02/2027, Mậu Thân 2028: 26/01/2028)
  if (
    (year === 2027 && month === 2 && day >= 5 && day <= 12) ||
    (year === 2028 && ((month === 1 && day >= 25) || (month === 2 && day <= 1)))
  ) {
    return '🧧 Chúc mừng Tết Nguyên Đán! Chúc chú năm mới bình an, vạn sự như ý và luôn rạng rỡ!';
  }
  if (month === 2 && day === 14) {
    return '💝 Ngày 14/02 thật nhiều niềm vui và yêu thương nhé!';
  }
  if (month === 3 && day === 8) {
    return '💐 Chúc mừng ngày Quốc tế Phụ nữ 8/3 thật nhiều niềm vui!';
  }
  if (month === 10 && day === 20) {
    return '🌸 Chúc mừng ngày 20/10 thật nhiều hoa và tiếng cười!';
  }
  return null;
}

export function getBirthdayTimeStats(
  birthdayIsoDate: string,
  nickname = 'chú',
  now: Date = new Date()
): BirthdayTimeStats {
  const birthDate = parseIsoDateLocal(birthdayIsoDate);
  const today = toLocalMidnight(now);

  const birthMonth = birthDate.getMonth();
  const birthDay = birthDate.getDate();

  const isBirthdayToday =
    today.getMonth() === birthMonth && today.getDate() === birthDay;

  const thisYearBirthday = new Date(today.getFullYear(), birthMonth, birthDay);

  const lastBirthday =
    today >= thisYearBirthday
      ? thisYearBirthday
      : new Date(today.getFullYear() - 1, birthMonth, birthDay);

  const nextBirthday = isBirthdayToday
    ? new Date(today.getFullYear() + 1, birthMonth, birthDay)
    : today < thisYearBirthday
      ? thisYearBirthday
      : new Date(today.getFullYear() + 1, birthMonth, birthDay);

  const currentAge = lastBirthday.getFullYear() - birthDate.getFullYear();
  const nextAge = currentAge + 1;

  const daysSinceLastBirthday = diffDays(lastBirthday, today);
  const daysUntilNextBirthday = diffDays(today, nextBirthday);
  const daysAlive = Math.max(0, diffDays(birthDate, today));

  const totalCycleDays = Math.max(1, diffDays(lastBirthday, nextBirthday));
  const yearProgressPercent = isBirthdayToday
    ? 100
    : Math.min(100, Math.max(0, Math.round((daysSinceLastBirthday / totalCycleDays) * 100)));

  const seasonalNote = getSeasonalNote(today);

  let greetingTitle = `Ủa, quay lại thăm vũ trụ nhỏ này hả? ✨`;
  let greetingMessage = `Hôm nay của ${nickname} thế nào? Đã ${daysSinceLastBirthday} ngày trôi qua kể từ sinh nhật tuổi ${currentAge} rồi đó!`;

  if (isBirthdayToday) {
    greetingTitle = `Hôm nay chính là ngày đặc biệt!`;
    greetingMessage = `Chúc mừng sinh nhật tuổi ${currentAge} của ${nickname}! Vũ trụ hôm nay sáng nhất vì chú đó.`;
  } else if (daysSinceLastBirthday === 7) {
    greetingTitle = `Tròn 1 tuần từ ngày sinh nhật rồi đó! ⏳`;
    greetingMessage = `Hôm nay của ${nickname} thế nào? Dư âm tuổi ${currentAge} vẫn còn ở đây chờ chú ghé thăm nè.`;
  } else if (daysSinceLastBirthday >= 28 && daysSinceLastBirthday <= 32) {
    greetingTitle = `Đã 1 tháng kể từ sinh nhật tuổi ${currentAge}! 🌙`;
    greetingMessage = `Tháng đầu tiên của tuổi ${currentAge} có nhiều kỷ niệm vui chưa? Chúc chú luôn giữ vững nụ cười rạng rỡ nhé!`;
  } else if (daysSinceLastBirthday === 100) {
    greetingTitle = `Cột mốc 100 ngày tuổi ${currentAge}! 💯`;
    greetingMessage = `100 ngày trôi qua nhanh thật — nhớ giữ gìn sức khỏe và luôn tỏa sáng nha!`;
  } else if (daysSinceLastBirthday >= 178 && daysSinceLastBirthday <= 185) {
    greetingTitle = `Nửa chặng đường tuổi ${currentAge} rồi nè! ✨`;
    greetingMessage = `Đã nửa năm kể từ 02/12 — hy vọng mọi điều tốt đẹp nhất vẫn luôn tìm đến ${nickname}.`;
  } else if (daysSinceLastBirthday <= 14) {
    greetingTitle = `Ủa, quay lại thăm vũ trụ nhỏ này hả? ✨`;
    greetingMessage = `Hôm nay của chú thế nào? Mới ${daysSinceLastBirthday} ngày kể từ sinh nhật tuổi ${currentAge} thôi nè!`;
  } else if (daysUntilNextBirthday <= 30) {
    greetingTitle = `Sắp tới sinh nhật tuổi ${nextAge} rồi đó! 🚀`;
    greetingMessage = `Chỉ còn ${daysUntilNextBirthday} ngày nữa là chạm mốc tuổi ${nextAge} — chuẩn bị đón điều bất ngờ mới nhé!`;
  }

  const letterHiddenQuote = isBirthdayToday
    ? `Chúc mừng sinh nhật tuổi ${currentAge} của ${nickname}! Cảm ơn vì đã mở lá thư này hôm nay.`
    : seasonalNote
      ? `${seasonalNote} (P/S: Đã ${daysSinceLastBirthday} ngày kể từ sinh nhật tuổi ${currentAge} rồi đó!)`
      : `Ủa, quay lại đọc lại thư hả? Hôm nay của ${nickname} thế nào? Dù là ngày thứ ${daysSinceLastBirthday} của tuổi ${currentAge}, vẫn luôn có một người bạn ở đây ủng hộ chú ✦`;

  return {
    isBirthdayToday,
    currentAge,
    nextAge,
    daysSinceLastBirthday,
    daysUntilNextBirthday,
    daysAlive,
    yearProgressPercent,
    lastBirthdayFormatted: formatDateVi(lastBirthday),
    nextBirthdayFormatted: formatDateVi(nextBirthday),
    greetingTitle,
    greetingMessage,
    seasonalNote,
    letterHiddenQuote,
  };
}
