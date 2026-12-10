export interface TimeCapsuleLetter {
  id: string;
  title: string;
  subtitle: string;
  unlockDateIso: string; // Local ISO-like 'YYYY-MM-DDTHH:mm:ss'
  unlockLabel: string;
  salutation: string;
  paragraphs: string[];
  signature: string;
  emoji: string;
}

export interface TimeCapsuleStatus {
  isUnlocked: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export const TIME_CAPSULE_LETTERS: TimeCapsuleLetter[] = [
  {
    id: 'capsule-one-month',
    title: 'Thư gửi Lam sau 1 tháng',
    subtitle: 'Kỷ niệm tròn 1 tháng bước sang tuổi 20',
    unlockDateIso: '2027-01-02T00:00:00',
    unlockLabel: '02/01/2027',
    emoji: '🌙',
    salutation: 'Gửi Lam của những ngày đầu năm 2027,',
    paragraphs: [
      'Vậy là đã tròn 1 tháng kể từ sinh nhật tuổi 20 của chú rồi đó! Không biết tháng vừa qua của Lam có thật nhiều niềm vui và những trải nghiệm mới mẻ không?',
      'Năm mới 2027 cũng vừa gõ cửa rồi. Mong rằng những dự định mà chú đang ấp ủ sẽ bắt đầu khởi sắc, mọi áp lực đều hóa nhẹ nhàng và nụ cười rạng rỡ vẫn luôn ở trên môi chú mỗi ngày.',
      'Nếu có lúc nào thấy mệt mỏi, hãy nhớ mở lại vũ trụ nhỏ này để thấy mình luôn có một người bạn đồng hành tin cậy nhé!',
    ],
    signature: 'Cốt của chú — Lê Hải Đăng ✨',
  },
  {
    id: 'capsule-tet-2027',
    title: 'Mở vào dịp Tết 2027',
    subtitle: 'Lời chúc năm mới Đinh Mùi dành riêng cho Mỹ Lam',
    unlockDateIso: '2027-02-06T00:00:00',
    unlockLabel: '06/02/2027 (Mùng 1 Tết)',
    emoji: '🧧',
    salutation: 'Chúc mừng năm mới nha Lam!',
    paragraphs: [
      'Mùng 1 Tết đến rồi! Chúc Lam và gia đình một năm mới thật nhiều sức khỏe, bình an, vạn sự hanh thông và lúc nào cũng ngập tràn tiếng cười.',
      'Chúc chú tuổi 20 trong năm mới học gì hiểu nấy, làm gì cũng suôn sẻ, gặp toàn những người tử tế và đón nhận thật nhiều cơ hội rực rỡ.',
      'Nhớ giữ gìn sức khỏe, ăn ngon ngủ kỹ!',
    ],
    signature: 'Chúc mừng năm mới! — Lê Hải Đăng 🎆',
  },
];

function parseLocalDateTime(iso: string): Date {
  const [datePart, timePart = '00:00:00'] = iso.split('T');
  const [y, m, d] = datePart.split('-').map(Number);
  const [hh, mm, ss] = timePart.split(':').map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0, ss || 0);
}

export function getTimeCapsuleStatus(
  unlockDateIso: string,
  now: Date = new Date()
): TimeCapsuleStatus {
  const unlockAt = parseLocalDateTime(unlockDateIso);
  const diffMs = unlockAt.getTime() - now.getTime();

  if (diffMs <= 0) {
    return {
      isUnlocked: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    isUnlocked: false,
    days,
    hours,
    minutes,
    seconds,
  };
}
