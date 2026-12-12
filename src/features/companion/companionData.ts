import type { SceneId, TimeMachineMode } from '@/stores/useExperienceStore';

export type CompanionExpression =
  | 'calm'
  | 'happy'
  | 'blush'
  | 'excited'
  | 'quiet'
  | 'pout'
  | 'sleepy'
  | 'sulk'
  | 'plead'
  | 'approve';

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
  sulk: '/images/companion/dang-sulk.png',
  plead: '/images/companion/dang-plead.png',
  approve: '/images/companion/dang-approve.png',
};

export const CHEER_QUOTES: CompanionMessage[] = [
  {
    text: 'Hôm nay của chú thế nào? Nhớ uống đủ nước và đừng thức khuya quá nha ✨',
    expression: 'calm',
  },
  {
    text: 'Vũ trụ chấm 10/10 cho sự đáng yêu và nỗ lực của chú ngày hôm nay ⭐',
    expression: 'approve',
  },
  {
    text: 'Thỉnh thoảng nhớ rủ anh đi ăn lẩu hoặc trà sữa cho đỡ tụt mood nha Lam 🍲',
    expression: 'plead',
  },
  {
    text: 'Lâu lâu chú bận quá quên ghé chơi là anh hơi dỗi nhẹ một xíu đó nha Lam…',
    expression: 'sulk',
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
    text: 'Kèo nào chú chốt là anh duyệt thẳng tay, 100 điểm không có nhưng luôn đó 👍',
    expression: 'approve',
  },
  {
    text: 'Hừm, chú mà bỏ bữa hay quên uống nước là anh ngồi phồng má dỗi nguyên ngày luôn đó.',
    expression: 'sulk',
  },
  {
    text: 'Cho anh xin một nụ cười thật tươi hôm nay đi nào, hứa sẽ không chọc chú nữa đâu Lam 🙏',
    expression: 'plead',
  },
  {
    text: 'Chúc chú tuổi 20 học gì hiểu nấy, deadline né xa, niềm vui tự tìm tới nha 🚀',
    expression: 'excited',
  },
  {
    text: 'Nếu hôm nay chú chỉ muốn im lặng một chút thôi, anh ngồi yên ở đây cùng chú cũng được.',
    expression: 'quiet',
  },
  {
    text: 'Chú đừng thức khuya quá nha, anh mà phát hiện là giận đó 🌙',
    expression: 'pout',
  },
  {
    text: 'Cứ tự tin làm điều chú thích nhé, phía sau luôn có cốt đồng hành đáng tin cậy đây!',
    expression: 'approve',
  },
  {
    text: 'Mọi cố gắng thầm lặng của chú rồi sẽ nở hoa rực rỡ đúng lúc nhất 🌸',
    expression: 'calm',
  },
  {
    text: 'Chú đi chơi đâu vui mà không kể cho anh nghe là anh tự ái nhẹ đó nha Lam…',
    expression: 'sulk',
  },
  {
    text: 'Làm ơn đừng tự tạo áp lực quá nha, cứ bình tĩnh từng bước một thôi được không Lam? ✨',
    expression: 'plead',
  },
  {
    text: 'Hôm nay bầu trời có ra sao thì chú vẫn xứng đáng nhận được thật nhiều niềm vui 💫',
    expression: 'happy',
  },
  {
    text: 'Này, xoa đầu thế này đủ nạp lại năng lượng cho ngày hôm nay chưa Lam? ✦',
    expression: 'blush',
  },
  {
    text: 'Hôm nay chú đã cố gắng rất nhiều rồi, xứng đáng nhận một ngón cái siêu to khổng lồ! ✨',
    expression: 'approve',
  },
  {
    text: 'Không cần lúc nào cũng phải tỏ ra mạnh mẽ đâu, cứ thở chậm một nhịp rồi tính tiếp nha Lam.',
    expression: 'quiet',
  },
  {
    text: 'Đã dặn là mệt thì nghỉ rồi mà cứ cố thức làm cho bằng được, anh nhéo má giờ đó Lam!',
    expression: 'pout',
  },
  {
    text: 'Chúc cho mọi dự định chú đang ấp ủ đều thuận lợi và rạng rỡ như chính chú vậy!',
    expression: 'excited',
  },
  {
    text: 'Hơi dỗi một xíu thôi chứ chú gọi một tiếng là anh lại có mặt liền hà.',
    expression: 'sulk',
  },
  {
    text: 'Hôm nào trời mưa hay hơi chán thì nhớ gọi anh đi ăn ngon cho đỡ buồn nha Lam ✨',
    expression: 'plead',
  },
  {
    text: 'Làm tốt lắm luôn đó Lam! Cứ giữ vững phong độ đỉnh chóp này nha 👍',
    expression: 'approve',
  },
];

const EASTER_EGG_PAT_RESPONSES: CompanionMessage[] = [
  {
    text: 'Thôi được rồi, hôm nay ưu tiên cho chú xoa đầu thoải mái luôn đó…',
    expression: 'blush',
  },
  {
    text: 'Xoa nhẹ tay thôi không là anh dỗi thiệt đó nha Lam…',
    expression: 'sulk',
  },
  {
    text: 'Thôi được rồi, vỗ thêm cái nữa rồi đi ăn trà sữa với anh nha Lam ✨',
    expression: 'plead',
  },
  {
    text: 'Chấm 10 điểm tay nghề xoa đầu của chú luôn đó, siêu êm luôn!',
    expression: 'approve',
  },
  {
    text: 'Rối hết cả tóc của anh rồi nè, đền đi nha Lam!',
    expression: 'pout',
  },
  {
    text: 'Nạp đủ vitamin xoa đầu chưa Lam? Vậy giờ đi dạo tiếp qua các vì sao nha ✨',
    expression: 'excited',
  },
  {
    text: 'Nãy giờ xoa đầu anh bao nhiêu lần rồi mà chưa thấy thưởng ly trà sữa nào hết nha Lam…',
    expression: 'sulk',
  },
  {
    text: 'Hứa với anh là xoa xong phải vui vẻ cả ngày hôm nay đó nha Lam ✨',
    expression: 'plead',
  },
  {
    text: 'Công nhận xoa đầu kiểu này hồi pin nhanh thiệt, duyệt luôn 100 điểm 👍',
    expression: 'approve',
  },
];

export const WAKE_UP_MESSAGES: CompanionMessage[] = [
  {
    text: 'Anh dậy rồi nè! Đi tiếp cùng chú nhé ✨',
    expression: 'happy',
  },
  {
    text: 'Ơ đang ngủ ngon mà chú gọi dậy đó nha… thôi được, đi chơi với chú tiếp nè.',
    expression: 'sulk',
  },
  {
    text: 'Dậy liền đây! Chú có chuyện gì vui kể cho anh nghe đi nào Lam ✨',
    expression: 'plead',
  },
  {
    text: 'Ngủ một giấc hồi đầy năng lượng rồi, sẵn sàng đồng hành cùng chú tiếp 👍',
    expression: 'approve',
  },
];

export function getWakeUpCompanionMessage(wakeCount: number): CompanionMessage {
  const safeIndex =
    ((wakeCount % WAKE_UP_MESSAGES.length) + WAKE_UP_MESSAGES.length) %
    WAKE_UP_MESSAGES.length;
  return WAKE_UP_MESSAGES[safeIndex];
}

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
        text: 'Chào Lam! Bất cứ hôm nào ghé lại đây, anh cũng ở sẵn cùng chú đi dạo một vòng vũ trụ.',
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
        text: 'Nhắm mắt ước một điều thật chân thành rồi bấm thổi nến nha Lam!',
        expression: 'plead',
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
          expression: 'approve',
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
          text: 'Cánh hoa bay rợp trời luôn kìa! Đẹp thật sự luôn đó Lam 🌸',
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
        text: 'Chạm vào bó hoa để đánh thức từng cánh hoa bung nở nào Lam!',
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
      text: 'Ơ kìa, vỗ đầu là rối tóc anh mất đó Lam…',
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
      text: 'Hơi ngại đó nha Lam… đừng nhìn kỹ quá, mặt anh sắp đỏ rồi kìa.',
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
