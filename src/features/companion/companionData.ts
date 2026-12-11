import type { SceneId, TimeMachineMode } from '@/stores/useExperienceStore';

export type CompanionExpression =
  | 'calm'
  | 'happy'
  | 'blush'
  | 'excited'
  | 'quiet'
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

export const CHEER_QUOTES: CompanionMessage[] = [
  {
    text: 'Hôm nay của Lam thế nào? Nhớ uống đủ nước và đừng thức khuya quá nha ✨',
    expression: 'calm',
  },
  {
    text: 'Nếu thấy hơi mệt một chút thì cứ nghỉ ngơi đi, anh luôn ở đây nghe Lam kể chuyện!',
    expression: 'happy',
  },
  {
    text: 'Nụ cười của Lam lúc nào cũng là điểm sáng xịn nhất trong cả cái vũ trụ này đó.',
    expression: 'blush',
  },
  {
    text: 'Chúc Lam tuổi 20 học gì hiểu nấy, deadline né xa, niềm vui tự tìm tới nha 🚀',
    expression: 'excited',
  },
  {
    text: 'Thỉnh thoảng nhớ rủ anh đi ăn lẩu hoặc trà sữa cho đỡ tụt mood nha Lam 🍲',
    expression: 'happy',
  },
  {
    text: 'Mọi cố gắng thầm lặng của Lam rồi sẽ nở hoa rực rỡ đúng lúc nhất 🌸',
    expression: 'calm',
  },
  {
    text: 'Cứ tự tin làm điều Lam thích nhé, phía sau luôn có một người bạn đồng hành đáng tin cậy đây!',
    expression: 'happy',
  },
  {
    text: 'Vũ trụ chấm 10/10 cho sự đáng yêu và nỗ lực của Lam ngày hôm nay ⭐',
    expression: 'excited',
  },
  {
    text: 'Đừng ôm hết áp lực một mình nhé, có chuyện gì cứ nhắn thẳng cho anh biết liền.',
    expression: 'calm',
  },
  {
    text: 'Hôm nay bầu trời có ra sao thì Lam vẫn xứng đáng nhận được thật nhiều niềm vui 💫',
    expression: 'happy',
  },
  {
    text: 'Này, xoa đầu thế này đủ nạp lại năng lượng cho ngày hôm nay chưa? ✦',
    expression: 'blush',
  },
  {
    text: 'Chúc cho mọi dự định Lam đang ấp ủ đều thuận lợi và rạng rỡ như chính Lam vậy!',
    expression: 'excited',
  },
];

const EASTER_EGG_PAT_RESPONSES: CompanionMessage[] = [
  {
    text: 'Thôi được rồi, hôm nay ưu tiên cho Lam xoa đầu thoải mái luôn đó…',
    expression: 'blush',
  },
  {
    text: 'Rối hết cả cọng tóc vểnh của anh rồi nè, nhưng mà không sao, Lam vui là được!',
    expression: 'happy',
  },
  {
    text: 'Nạp đủ vitamin xoa đầu chưa? Vậy giờ đi dạo tiếp qua các vì sao nha ✨',
    expression: 'excited',
  },
];

export function getSceneCompanionMessage(ctx: CompanionContext): CompanionMessage {
  switch (ctx.scene) {
    case 'portal': {
      if (ctx.isBirthdayToday) {
        return {
          text: 'Chúc mừng sinh nhật Lam! Sẵn sàng đi dạo một vòng vũ trụ cùng anh chưa? ✨',
          expression: 'excited',
        };
      }
      if (ctx.timeMachineMode === 'birthday') {
        return {
          text: 'Đang tua lại không khí ngày 02/12 rồi nè! Cùng bước qua cổng nhé Lam.',
          expression: 'happy',
        };
      }
      return {
        text: 'Chào Lam! Bất cứ hôm nào ghé lại đây, anh cũng ở sẵn cùng Lam đi dạo một vòng vũ trụ.',
        expression: 'calm',
      };
    }

    case 'cake': {
      if (ctx.candleBlown) {
        return {
          text: 'Xong rồi! Mong điều ước vừa nãy của Lam sẽ sớm thành hiện thực ✨',
          expression: 'happy',
        };
      }
      return {
        text: 'Nhắm mắt ước một điều thật chân thành rồi bấm thổi nến nha Lam!',
        expression: 'calm',
      };
    }

    case 'memories': {
      return {
        text: 'Bao nhiêu khoảnh khắc xinh nè! Lam thử bấm “Rút một kỷ niệm hôm nay” xem vũ trụ nhắn gì kìa.',
        expression: 'happy',
      };
    }

    case 'gift': {
      if (ctx.giftOpened) {
        return {
          text: 'Chốt kèo vé lẩu nướng với tổng đài tâm sự 24/7 bất cứ lúc nào Lam muốn nha 🍲',
          expression: 'happy',
        };
      }
      return {
        text: 'Trong hộp có chiếc thẻ VIP xịn lắm đó, Lam nhấn mở thử xem!',
        expression: 'excited',
      };
    }

    case 'bouquet': {
      if (ctx.petalBurstCount > 0) {
        return {
          text: 'Cánh hoa bay rợp trời luôn kìa! Đẹp thật sự luôn đó Lam 🌸',
          expression: 'excited',
        };
      }
      if (ctx.bouquetBloomed) {
        return {
          text: 'Bó hoa nở rực rỡ rồi nè! Lam thử kéo xoay xem mọi góc hoặc bật điều khiển tay nhé.',
          expression: 'happy',
        };
      }
      return {
        text: 'Chạm vào bó hoa để đánh thức từng cánh hoa bung nở nào!',
        expression: 'calm',
      };
    }

    case 'letter': {
      return {
        text: 'Anh ngồi yên một góc cho Lam đọc thư thật trọn vẹn nha 🤫',
        expression: 'quiet',
        autoHideMs: 3600,
      };
    }

    case 'finale': {
      return {
        text: 'Cảm ơn Lam đã đi hết chặng đường này cùng anh. Tuổi 20 thật rực rỡ nhé! 🎆',
        expression: 'happy',
      };
    }
  }
}

export function getPatCompanionResponse(patCount: number): CompanionMessage {
  if (patCount <= 1) {
    return {
      text: 'Ơ kìa, vỗ đầu là rối tóc anh mất đó Lam…',
      expression: 'happy',
    };
  }
  if (patCount === 2) {
    return {
      text: 'Cứ quen tay xoa đầu hoài vậy đó hả, nhưng mà thấy cũng vui phết ✨',
      expression: 'happy',
    };
  }
  if (patCount === 3) {
    return {
      text: 'Hơi ngại đó nha… đừng nhìn kỹ quá, mặt anh sắp đỏ rồi kìa.',
      expression: 'blush',
    };
  }
  if (patCount === 4) {
    return {
      text: 'Lại nữa rồi… sao tay Lam nhẹ vậy, làm anh không né được luôn ///',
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
