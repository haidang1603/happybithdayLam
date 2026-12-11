import type { SceneId, TimeMachineMode } from '@/stores/useExperienceStore';

export type CompanionExpression =
  | 'calm'
  | 'happy'
  | 'blush'
  | 'excited'
  | 'quiet'
  | 'pout'
  | 'sleepy';

export interface CompanionMessage {
  text: string;
  expression: CompanionExpression;
  autoHideMs?: number;
}

export interface CompanionContext {
  scene: SceneId;
  candleBlown: boolean;
  giftOpened: boolean;
  bouquetBloomed: boolean;
  petalBurstCount: number;
  letterRead: boolean;
  timeMachineMode: TimeMachineMode;
  isBirthdayToday?: boolean;
}

export const COMPANION_NAME = 'Đăng';

export const COMPANION_SPRITES: Record<CompanionExpression, string> = {
  calm: '/images/companion/dang-calm.png',
  sleepy: '/images/companion/dang-calm.png',
  happy: '/images/companion/dang-happy.png',
  excited: '/images/companion/dang-happy.png',
  quiet: '/images/companion/dang-quiet.png',
  blush: '/images/companion/dang-blush.png',
  pout: '/images/companion/dang-pout.png',
};

export const CHEER_QUOTES: CompanionMessage[] = [
  {
    text: 'Hôm nay của chú thế nào? Nhớ uống đủ nước và đừng thức khuya quá nha ✨',
    expression: 'calm',
  },
  {
    text: 'Nếu thấy hơi mệt một chút thì cứ nghỉ ngơi đi, anh luôn ở đây nghe chú kể chuyện!',
    expression: 'happy',
  },
  {
    text: 'Nụ cười của chú lúc nào cũng là điểm sáng xịn nhất trong cả cái vũ trụ này đó.',
    expression: 'blush',
  },
  {
    text: 'Chúc chú tuổi 20 học gì hiểu nấy, deadline né xa, niềm vui tự tìm tới nha 🚀',
    expression: 'excited',
  },
  {
    text: 'Thỉnh thoảng nhớ rủ anh đi ăn lẩu hoặc trà sữa cho đỡ tụt mood nha chú 🍲',
    expression: 'pout',
  },
  {
    text: 'Mọi cố gắng thầm lặng của chú rồi sẽ nở hoa rực rỡ đúng lúc nhất 🌸',
    expression: 'calm',
  },
  {
    text: 'Cứ tự tin làm điều chú thích nhé, phía sau luôn có cốt đồng hành đáng tin cậy đây!',
    expression: 'happy',
  },
  {
    text: 'Vũ trụ chấm 10/10 cho sự đáng yêu và nỗ lực của chú ngày hôm nay ⭐',
    expression: 'excited',
  },
  {
    text: 'Chú đừng thức khuya quá nha, anh mà phát hiện là giận đó 🌙',
    expression: 'pout',
  },
  {
    text: 'Hôm nay bầu trời có ra sao thì chú vẫn xứng đáng nhận được thật nhiều niềm vui 💫',
    expression: 'happy',
  },
  {
    text: 'Này, xoa đầu thế này đủ nạp lại năng lượng cho ngày hôm nay chưa chú? ✦',
    expression: 'blush',
  },
  {
    text: 'Chúc cho mọi dự định chú đang ấp ủ đều thuận lợi và rạng rỡ như chính chú vậy!',
    expression: 'excited',
  },
];

const EASTER_EGG_PAT_RESPONSES: CompanionMessage[] = [
  {
    text: 'Thôi được rồi, hôm nay ưu tiên cho chú xoa đầu thoải mái luôn đó…',
    expression: 'blush',
  },
  {
    text: 'Rối hết cả tóc của anh rồi nè, đền đi nha chú!',
    expression: 'pout',
  },
  {
    text: 'Nạp đủ vitamin xoa đầu chưa chú? Vậy giờ đi dạo tiếp qua các vì sao nha ✨',
    expression: 'excited',
  },
];

export function getSceneCompanionMessage(ctx: CompanionContext): CompanionMessage {
  switch (ctx.scene) {
    case 'portal': {
      if (ctx.isBirthdayToday) {
        return {
          text: 'Chúc mừng sinh nhật chú! Sẵn sàng đi dạo một vòng vũ trụ cùng anh chưa? ✨',
          expression: 'excited',
        };
      }
      if (ctx.timeMachineMode === 'birthday') {
        return {
          text: 'Đang tua lại không khí ngày 02/12 rồi nè! Cùng bước qua cổng nhé chú.',
          expression: 'happy',
        };
      }
      return {
        text: 'Chào chú! Bất cứ hôm nào ghé lại đây, anh cũng ở sẵn cùng chú đi dạo một vòng vũ trụ.',
        expression: 'calm',
      };
    }

    case 'cake': {
      if (ctx.candleBlown) {
        return {
          text: 'Xong rồi! Mong điều ước vừa nãy của chú sẽ sớm thành hiện thực ✨',
          expression: 'happy',
        };
      }
      return {
        text: 'Nhắm mắt ước một điều thật chân thành rồi bấm thổi nến nha chú!',
        expression: 'calm',
      };
    }

    case 'memories': {
      return {
        text: 'Bao nhiêu khoảnh khắc xinh nè! Chú thử bấm “Rút một kỷ niệm hôm nay” xem vũ trụ nhắn gì kìa.',
        expression: 'happy',
      };
    }

    case 'gift': {
      if (ctx.giftOpened) {
        return {
          text: 'Chốt kèo vé lẩu nướng với tổng đài tâm sự 24/7 bất cứ lúc nào chú muốn nha 🍲',
          expression: 'happy',
        };
      }
      return {
        text: 'Trong hộp có chiếc thẻ VIP xịn lắm đó, chú nhấn mở thử xem!',
        expression: 'excited',
      };
    }

    case 'bouquet': {
      if (ctx.petalBurstCount > 0) {
        return {
          text: 'Cánh hoa bay rợp trời luôn kìa! Đẹp thật sự luôn đó chú 🌸',
          expression: 'excited',
        };
      }
      if (ctx.bouquetBloomed) {
        return {
          text: 'Bó hoa nở rực rỡ rồi nè! Chú thử kéo xoay xem mọi góc hoặc bật điều khiển tay nhé.',
          expression: 'happy',
        };
      }
      return {
        text: 'Chạm vào bó hoa để đánh thức từng cánh hoa bung nở nào chú!',
        expression: 'calm',
      };
    }

    case 'letter': {
      return {
        text: 'Anh ngồi yên một góc cho chú đọc thư thật trọn vẹn nha 🤫',
        expression: 'quiet',
        autoHideMs: 3600,
      };
    }

    case 'finale': {
      return {
        text: 'Cảm ơn chú đã đi hết chặng đường này cùng anh. Tuổi 20 thật rực rỡ nhé! 🎆',
        expression: 'happy',
      };
    }
  }
}

export function getPatCompanionResponse(patCount: number): CompanionMessage {
  if (patCount <= 1) {
    return {
      text: 'Ơ kìa, vỗ đầu là rối tóc anh mất đó chú…',
      expression: 'pout',
    };
  }
  if (patCount === 2) {
    return {
      text: 'Cứ quen tay xoa đầu hoài vậy đó hả chú, nhưng mà thấy cũng vui phết ✨',
      expression: 'happy',
    };
  }
  if (patCount === 3) {
    return {
      text: 'Hơi ngại đó nha chú… đừng nhìn kỹ quá, mặt anh sắp đỏ rồi kìa.',
      expression: 'blush',
    };
  }
  if (patCount === 4) {
    return {
      text: 'Lại nữa rồi… sao tay chú nhẹ vậy, làm anh không né được luôn ///',
      expression: 'blush',
    };
  }

  const eggIdx = (patCount - 5) % EASTER_EGG_PAT_RESPONSES.length;
  return EASTER_EGG_PAT_RESPONSES[eggIdx];
}

export function getNextCheerQuote(currentIndex: number): {
  message: CompanionMessage;
  nextIndex: number;
} {
  const safeIndex =
    ((currentIndex % CHEER_QUOTES.length) + CHEER_QUOTES.length) %
    CHEER_QUOTES.length;
  const message = CHEER_QUOTES[safeIndex];
  const nextIndex = (safeIndex + 1) % CHEER_QUOTES.length;
  return { message, nextIndex };
}
