import type { MemoryItem } from '@/config/birthday.config';

export interface DailyMemoryDraw {
  dateKey: string;
  memoryId: string;
  fortune: string;
}

const DAILY_DRAW_STORAGE_KEY = 'galaxy-daily-memory-draw';

export const DAILY_FORTUNES: string[] = [
  'Hôm nay là ngày đẹp để uống một ly trà sữa và cười thật tươi!',
  'Vũ trụ gửi tín hiệu: Hôm nay Lam sẽ gặp một điều may mắn bất ngờ ✨',
  'Đừng quên nghỉ ngơi một chút, Lam đã làm rất tốt rồi đó!',
  'Một nụ cười rạng rỡ hôm nay sẽ mở khóa thêm thật nhiều năng lượng tích cực!',
  'Hôm nay hãy tự thưởng cho mình một món ăn ngon hoặc một bài hát thật chill nhé 🎧',
  'Mọi nỗ lực thầm lặng của Lam rồi sẽ nở hoa rực rỡ đúng lúc nhất 🌸',
  'Chúc Lam một ngày nhẹ nhàng, deadline chạy xa và niềm vui chạy tới!',
  'Dù hôm nay bận rộn thế nào, hãy nhớ luôn có những người bạn ở phía sau ủng hộ Lam.',
  'Thông điệp vũ trụ: Hôm nay rất hợp để nhắn tin rủ hội bạn đi dạo hoặc tám chuyện!',
  'Hãy tin vào bản thân mình — phiên bản tuổi 20 của Lam đang làm rất tuyệt vời!',
  'Gửi Lam một cái ôm tinh thần từ dải ngân hà: mọi chuyện rồi sẽ ổn thôi 💫',
  'Hôm nay là một trang giấy trắng mới, chúc Lam viết lên thật nhiều điều đáng nhớ!',
  'Nhớ uống đủ nước và đừng thức khuya quá nha Lam ơi 🌙',
  'Hôm nay bầu trời có thể nắng hoặc mưa, nhưng nụ cười của Lam vẫn là điểm sáng nhất ☀️',
  'Đừng tự tạo áp lực cho mình quá nhiều nhé — cứ bước từng bước vững chắc là đủ rồi!',
  'Vũ trụ chấm điểm 10/10 cho sự đáng yêu và cố gắng của Lam hôm nay ⭐',
  'Nếu thấy hơi mệt, hãy bật một bài nhạc yêu thích và hít thở thật sâu nhé 🎶',
  'Chúc Lam hôm nay làm việc gì cũng hanh thông, gặp toàn người dễ thương và tử tế!',
  'Mỗi ngày trôi qua đều là một cơ hội nhỏ để Lam gần hơn với ước mơ của mình 🚀',
  'Nhắc nhẹ: Hôm nay Lam xứng đáng nhận được thật nhiều lời khen và niềm vui!',
  'Đừng quên giữ liên lạc nhé — lúc nào rảnh lại rủ nhau đi ăn một bữa thật ngon 🍜',
  'Ánh sáng của những vì sao cũng không rực rỡ bằng tinh thần lạc quan của Lam đâu ✨',
  'Hôm nay hãy thử làm một điều nhỏ khiến bản thân vui — dù chỉ là nghe lại một kỷ niệm cũ!',
  'Chúc Lam một ngày tràn đầy cảm hứng, bình yên và thật nhiều tiếng cười sảng khoái 😄',
];

export function getTodayDateKey(now: Date = new Date()): string {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function loadTodayMemoryDraw(now: Date = new Date()): DailyMemoryDraw | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(DAILY_DRAW_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DailyMemoryDraw;
    if (
      parsed.dateKey === getTodayDateKey(now) &&
      parsed.memoryId &&
      parsed.fortune &&
      DAILY_FORTUNES.includes(parsed.fortune)
    ) {
      return parsed;
    }
  } catch {
    // Ignore invalid storage
  }
  return null;
}

export function drawDailyMemory(
  memories: MemoryItem[],
  now: Date = new Date(),
  forceNew = false
): DailyMemoryDraw | null {
  if (memories.length === 0) return null;

  if (!forceNew) {
    const existing = loadTodayMemoryDraw(now);
    if (existing && memories.some((m) => m.id === existing.memoryId)) {
      return existing;
    }
  }

  const randomMemory = memories[Math.floor(Math.random() * memories.length)];
  const randomFortune = DAILY_FORTUNES[Math.floor(Math.random() * DAILY_FORTUNES.length)];

  const draw: DailyMemoryDraw = {
    dateKey: getTodayDateKey(now),
    memoryId: randomMemory.id,
    fortune: randomFortune,
  };

  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(DAILY_DRAW_STORAGE_KEY, JSON.stringify(draw));
    }
  } catch {
    // Ignore storage errors
  }

  return draw;
}
