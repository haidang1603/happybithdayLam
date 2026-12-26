# Form Chỉnh Sửa Toàn Bộ Câu Nói Nhân Vật & Lời Nhắn Vũ Trụ

Tổng cộng: **75 câu**
- **51 câu** của nhân vật **Đăng** (`src/features/companion/companionData.ts`)
- **24 câu** **Lời nhắn vũ trụ hôm nay** ở màn Kỷ niệm (`src/utils/dailyMemoryFortune.ts`)

---

## Hướng dẫn chỉnh sửa

1. **Cách sửa:** Chỉnh trực tiếp nội dung sau `- **Câu nói:**` (hoặc sau `- **[FORTUNE-XX]:**`). Bạn cũng có thể đổi giá trị sau `- **Biểu cảm:**` nếu muốn.
2. **Giữ nguyên mã ID:** Không xóa hoặc đổi các mã `[SCENE-01]`, `[CHEER-01]`, `[PAT-01]`, `[PAT-EGG-01]`, `[WAKE-01]`, `[FORTUNE-01]`, ... để khi đồng bộ lại vào code không bị nhầm vị trí.
3. **Xóa / thêm câu:**
   - Muốn bỏ câu nào: ghi `[XÓA]` ở cuối dòng câu nói đó.
   - Muốn thêm câu mới: thêm một mục mới ở cuối phần tương ứng (ví dụ `[CHEER-26]`, `[FORTUNE-25]`).
4. **Cập nhật lại vào web:** Sau khi sửa xong, hãy lưu file này và nhắn lại cho mình để mình đồng bộ vào mã nguồn (và cập nhật test nếu cần).

### Bảng tra cứu biểu cảm của Đăng (`CompanionExpression`)

| Mã biểu cảm | Ý nghĩa ngắn gọn | Ảnh hiển thị |
| --- | --- | --- |
| `calm` | Bình tĩnh, dịu dàng | `dang-calm.png` |
| `happy` | Vui vẻ, mỉm cười | `dang-happy.png` |
| `excited` | Hào hứng, phấn khích | `dang-happy.png` |
| `blush` | Ngại ngùng, đỏ mặt | `dang-blush.png` |
| `quiet` | Yên lặng, lắng nghe | `dang-quiet.png` |
| `pout` | Bĩu môi, nhắc nhở nhẹ | `dang-pout.png` |
| `sulk` | Dỗi nhẹ, phồng má | `dang-sulk.png` |
| `plead` | Năn nỉ, mong đợi | `dang-plead.png` |
| `approve` | Tán thành, chấm 10 điểm / giơ ngón cái | `dang-approve.png` |

> **Ghi chú:** `sleepy` dùng `dang-calm.png` khi nhân vật thu gọn / ngủ ở góc màn hình.

> **Lưu ý kiểm thử hiện tại (`src/__tests__/companion.test.ts`):**
> - Trong các câu của Đăng, test đang kiểm tra **không kết thúc câu bằng từ "chú"** (dùng `"Lam"` ở cuối câu, còn `"chú"` ở giữa câu vẫn giữ bình thường).
> - Danh sách `CHEER_QUOTES` hiện không để **2 câu liên tiếp trùng biểu cảm** và cần dùng đủ **9 biểu cảm** ở bảng trên.
> - Riêng câu `[SCENE-12]` (màn Đọc thư) đang có `autoHideMs: 3600` (tự ẩn sau 3.6 giây để Lam đọc thư trọn vẹn).

---

## Phần 1: Lời thoại của Đăng theo từng màn (`getSceneCompanionMessage` — 13 câu)

### [SCENE-01] Màn `portal` — Đúng ngày sinh nhật (`isBirthdayToday = true`)
- **Biểu cảm:** `excited`
- **Câu nói:** Chúc mừng sinh nhật Lam! Sẵn sàng đi dạo một vòng vũ trụ cùng anh chưa? ✨

### [SCENE-02] Màn `portal` — Tua lại ngày sinh nhật (`timeMachineMode = 'birthday'`)
- **Biểu cảm:** `happy`
- **Câu nói:** Đang tua lại không khí ngày 02/12 rồi nè! Cùng bước qua cổng nhé Lam.

### [SCENE-03] Màn `portal` — Ngày thường (`timeMachineMode = 'today'`)
- **Biểu cảm:** `calm`
- **Câu nói:** Chào Lam! Bất cứ hôm nào ghé lại đây, anh cũng ở sẵn cùng chú đi dạo một vòng vũ trụ.

### [SCENE-04] Màn `cake` — Trước khi thổi nến (`candleBlown = false`)
- **Biểu cảm:** `plead`
- **Câu nói:** Nhắm mắt ước một điều thật chân thành rồi bấm thổi nến nha Lam!

### [SCENE-05] Màn `cake` — Sau khi thổi nến (`candleBlown = true`)
- **Biểu cảm:** `happy`
- **Câu nói:** Xong rồi! Mong điều ước vừa nãy của chú sẽ sớm thành hiện thực ✨

### [SCENE-06] Màn `memories` — Màn Kỷ niệm
- **Biểu cảm:** `happy`
- **Câu nói:** Bao nhiêu khoảnh khắc xinh nè! Chú thử bấm “Rút một kỷ niệm hôm nay” xem vũ trụ nhắn gì kìa.

### [SCENE-07] Màn `gift` — Chưa mở hộp quà (`giftOpened = false`)
- **Biểu cảm:** `excited`
- **Câu nói:** Trong hộp có chiếc thẻ VIP xịn lắm đó, chú nhấn mở thử xem!

### [SCENE-08] Màn `gift` — Đã mở hộp quà (`giftOpened = true`)
- **Biểu cảm:** `approve`
- **Câu nói:** Đặc quyền của riêng chú thôi đấy

### [SCENE-09] Màn `bouquet` — Hoa chưa nở (`bouquetBloomed = false`)
- **Biểu cảm:** `calm`
- **Câu nói:** Chạm vào bó hoa để đánh thức từng cánh hoa bung nở nào Lam!

### [SCENE-10] Màn `bouquet` — Hoa đã nở (`bouquetBloomed = true`)
- **Biểu cảm:** `happy`
- **Câu nói:** Bó hoa nở rực rỡ rồi nè! Chú thử kéo xoay xem mọi góc hoặc bật điều khiển tay nhé.

### [SCENE-11] Màn `bouquet` — Đã tung cánh hoa (`petalBurstCount > 0`)
- **Biểu cảm:** `excited`
- **Câu nói:** Cánh hoa bay rợp trời luôn kìa! Đẹp thật sự luôn đó Lam 🌸

### [SCENE-12] Màn `letter` — Màn Đọc thư (`autoHideMs: 3600`)
- **Biểu cảm:** `quiet`
- **Câu nói:** Anh ngồi yên một góc cho chú đọc thư thật trọn vẹn nha 🤫

### [SCENE-13] Màn `finale` — Màn Kết
- **Biểu cảm:** `happy`
- **Câu nói:** Cảm ơn chú đã đi hết chặng đường này cùng anh. Tuổi 20 thật rực rỡ nhé! 🎆

---

## Phần 2: Lời thoại khi bấm nút "Cổ vũ" (`CHEER_QUOTES` — 23 câu)

### [CHEER-01]
- **Biểu cảm:** `calm`
- **Câu nói:** Hôm nay của chú thế nào? Nhớ uống đủ nước và đừng thức khuya quá nha ✨

### [CHEER-02]
- **Biểu cảm:** `approve`
- **Câu nói:** Vũ trụ chấm 10/10 cho sự đáng yêu và nỗ lực của chú ngày hôm nay ⭐

### [CHEER-04]
- **Biểu cảm:** `sulk`
- **Câu nói:** Lâu lâu chú bận quá quên ghé chơi là anh hơi dỗi nhẹ một xíu đó nha Lam…

### [CHEER-05]
- **Biểu cảm:** `happy`
- **Câu nói:** Nếu thấy hơi mệt một chút thì cứ nghỉ ngơi đi, anh luôn ở đây nghe chú kể chuyện!

### [CHEER-06]
- **Biểu cảm:** `blush`
- **Câu nói:** Nụ cười của chú lúc nào cũng là điểm sáng xịn nhất trong cả cái vũ trụ này đó.

### [CHEER-07]
- **Biểu cảm:** `approve`
- **Câu nói:** Kèo nào chú chốt là anh duyệt thẳng tay, 100 điểm không có nhưng luôn đó 👍

### [CHEER-09]
- **Biểu cảm:** `plead`
- **Câu nói:** Cho anh xin một nụ cười thật tươi hôm nay đi nào, hứa sẽ không chọc chú nữa đâu Lam 🙏

### [CHEER-10]
- **Biểu cảm:** `excited`
- **Câu nói:** Chúc chú tuổi 20 học gì hiểu nấy, deadline né xa, niềm vui tự tìm tới nha 🚀

### [CHEER-11]
- **Biểu cảm:** `quiet`
- **Câu nói:** Nếu hôm nay chú chỉ muốn im lặng một chút thôi, anh ngồi yên ở đây cùng chú cũng được.

### [CHEER-12]
- **Biểu cảm:** `pout`
- **Câu nói:** Chú đừng thức khuya quá nha, anh mà phát hiện là giận đó 🌙

### [CHEER-13]
- **Biểu cảm:** `approve`
- **Câu nói:** Cứ tự tin làm điều chú thích nhé, phía sau luôn có cốt đồng hành đáng tin cậy đây!

### [CHEER-14]
- **Biểu cảm:** `calm`
- **Câu nói:** Mọi cố gắng thầm lặng của chú rồi sẽ nở hoa rực rỡ đúng lúc nhất 🌸

### [CHEER-15]
- **Biểu cảm:** `sulk`
- **Câu nói:** Chú đi chơi đâu vui mà không kể cho anh nghe là anh tự ái nhẹ đó nha Lam…

### [CHEER-16]
- **Biểu cảm:** `plead`
- **Câu nói:** Làm ơn đừng tự tạo áp lực quá nha, cứ bình tĩnh từng bước một thôi được không Lam? ✨

### [CHEER-17]
- **Biểu cảm:** `happy`
- **Câu nói:** Hôm nay bầu trời có ra sao thì chú vẫn xứng đáng nhận được thật nhiều niềm vui 💫

### [CHEER-18]
- **Biểu cảm:** `blush`
- **Câu nói:** Này, xoa đầu thế này đủ nạp lại năng lượng cho ngày hôm nay chưa Lam? ✦

### [CHEER-19]
- **Biểu cảm:** `approve`
- **Câu nói:** Hôm nay chú đã cố gắng rất nhiều rồi, xứng đáng nhận một ngón cái siêu to khổng lồ! ✨

### [CHEER-20]
- **Biểu cảm:** `quiet`
- **Câu nói:** Không cần lúc nào cũng phải tỏ ra mạnh mẽ đâu, cứ thở chậm một nhịp rồi tính tiếp nha Lam.

### [CHEER-21]
- **Biểu cảm:** `pout`
- **Câu nói:** Đã dặn là mệt thì nghỉ rồi mà cứ cố thức làm cho bằng được, anh nhéo má giờ đó Lam!

### [CHEER-22]
- **Biểu cảm:** `excited`
- **Câu nói:** Chúc cho mọi dự định chú đang ấp ủ đều thuận lợi và rạng rỡ như chính chú vậy!

### [CHEER-23]
- **Biểu cảm:** `sulk`
- **Câu nói:** Hơi dỗi một xíu thôi chứ chú gọi một tiếng là anh lại có mặt liền hà.

### [CHEER-24]
- **Biểu cảm:** `plead`
- **Câu nói:** Hôm nào trời mưa hay hơi chán thì nhớ gọi anh đi ăn ngon cho đỡ buồn nha Lam ✨

### [CHEER-25]
- **Biểu cảm:** `approve`
- **Câu nói:** Làm tốt lắm luôn đó Lam! Cứ giữ vững phong độ đỉnh chóp này nha 👍

---

## Phần 3: Phản ứng khi "Xoa đầu" Đăng (`getPatCompanionResponse` & `EASTER_EGG_PAT_RESPONSES` — 11 câu)

### 4 lần xoa đầu đầu tiên

### [PAT-01] Lần 1
- **Biểu cảm:** `pout`
- **Câu nói:** Ơ kìa, xoa đầu là rối tóc anh mất đó Lam…

### [PAT-02] Lần 2
- **Biểu cảm:** `happy`
- **Câu nói:** Cứ quen tay xoa đầu hoài vậy đó hả chú, nhưng mà thấy cũng vui phết ✨

### [PAT-03] Lần 3
- **Biểu cảm:** `blush`
- **Câu nói:** Xoa quài vậy máaa

### [PAT-04] Lần 4
- **Biểu cảm:** `blush`
- **Câu nói:** Chịu đếyy

### Chuỗi câu Easter Egg (lặp lại từ lần xoa thứ 5 trở đi)

### [PAT-EGG-01]
- **Biểu cảm:** `blush`
- **Câu nói:** Thôi được rồi, hôm nay ưu tiên cho chú xoa đầu thoải mái luôn đó…

### [PAT-EGG-02]
- **Biểu cảm:** `sulk`
- **Câu nói:** Xoa nhẹ tay thôi không là anh dỗi thiệt đó nha Lam…

### [PAT-EGG-05]
- **Biểu cảm:** `pout`
- **Câu nói:** Rối hết cả tóc của anh rồi nè, đền đi Lam!

### [PAT-EGG-06]
- **Biểu cảm:** `excited`
- **Câu nói:** Nạp đủ vitamin xoa đầu chưa Lam? Vậy giờ đi dạo tiếp qua các vì sao nha ✨

### [PAT-EGG-07]
- **Biểu cảm:** `sulk`
- **Câu nói:** Nãy giờ xoa đầu anh bao nhiêu lần rồi mà chưa thấy thưởng ly trà sữa nào hết nha Lam…

### [PAT-EGG-08]
- **Biểu cảm:** `plead`
- **Câu nói:** Hứa với anh là xoa xong phải vui vẻ cả ngày hôm nay đó nha Lam ✨

### [PAT-EGG-09]
- **Biểu cảm:** `approve`
- **Câu nói:** Công nhận xoa đầu kiểu này hồi pin nhanh thiệt, duyệt luôn 100 điểm 👍

---

## Phần 4: Lời thoại khi "Đánh thức" Đăng (`WAKE_UP_MESSAGES` — 4 câu)

### [WAKE-01]
- **Biểu cảm:** `happy`
- **Câu nói:** Anh dậy rồi nè! Đi tiếp cùng chú nhé ✨

### [WAKE-02]
- **Biểu cảm:** `sulk`
- **Câu nói:** Ơ đang ngủ ngon mà chú gọi dậy đó nha… thôi được, đi chơi với chú tiếp nè.

### [WAKE-03]
- **Biểu cảm:** `plead`
- **Câu nói:** Dậy liền đây! Chú có chuyện gì vui kể cho anh nghe đi nào Lam ✨

### [WAKE-04]
- **Biểu cảm:** `approve`
- **Câu nói:** Ngủ một giấc hồi đầy năng lượng rồi, sẵn sàng đồng hành cùng chú tiếp 👍

---

## Phần 5: Lời nhắn vũ trụ hôm nay ở màn Kỷ niệm (`DAILY_FORTUNES` — 24 câu)

- **[FORTUNE-01]:** Hôm nay là ngày đẹp để uống một ly trà sữa và cười thật tươi!
- **[FORTUNE-02]:** Vũ trụ gửi tín hiệu: Hôm nay Lam sẽ gặp một điều may mắn bất ngờ ✨
- **[FORTUNE-03]:** Đừng quên nghỉ ngơi một chút, Lam đã làm rất tốt rồi đó!
- **[FORTUNE-04]:** Một nụ cười rạng rỡ hôm nay sẽ mở khóa thêm thật nhiều năng lượng tích cực!
- **[FORTUNE-05]:** Hôm nay hãy tự thưởng cho mình một món ăn ngon hoặc một bài hát thật chill nhé 🎧
- **[FORTUNE-06]:** Mọi nỗ lực thầm lặng của Lam rồi sẽ nở hoa rực rỡ đúng lúc nhất 🌸
- **[FORTUNE-07]:** Chúc Lam một ngày nhẹ nhàng, deadline chạy xa và niềm vui chạy tới!
- **[FORTUNE-08]:** Dù hôm nay bận rộn thế nào, hãy nhớ luôn có những người bạn ở phía sau ủng hộ Lam.
- **[FORTUNE-09]:** Thông điệp vũ trụ: Hôm nay rất hợp để nhắn tin rủ hội bạn đi dạo hoặc tám chuyện!
- **[FORTUNE-10]:** Hãy tin vào bản thân mình — phiên bản tuổi 20 của Lam đang làm rất tuyệt vời!
- **[FORTUNE-11]:** Gửi Lam một cái ôm tinh thần từ dải ngân hà: mọi chuyện rồi sẽ ổn thôi 💫
- **[FORTUNE-12]:** Hôm nay là một trang giấy trắng mới, chúc Lam viết lên thật nhiều điều đáng nhớ!
- **[FORTUNE-13]:** Nhớ uống đủ nước và đừng thức khuya quá nha Lam ơi 🌙
- **[FORTUNE-14]:** Hôm nay bầu trời có thể nắng hoặc mưa, nhưng nụ cười của Lam vẫn là điểm sáng nhất ☀️
- **[FORTUNE-15]:** Đừng tự tạo áp lực cho mình quá nhiều nhé — cứ bước từng bước vững chắc là đủ rồi!
- **[FORTUNE-16]:** Vũ trụ chấm điểm 10/10 cho sự đáng yêu và cố gắng của Lam hôm nay ⭐
- **[FORTUNE-17]:** Nếu thấy hơi mệt, hãy bật một bài nhạc yêu thích và hít thở thật sâu nhé 🎶
- **[FORTUNE-18]:** Chúc Lam hôm nay làm việc gì cũng hanh thông, gặp toàn người dễ thương và tử tế!
- **[FORTUNE-19]:** Mỗi ngày trôi qua đều là một cơ hội nhỏ để Lam gần hơn với ước mơ của mình 🚀
- **[FORTUNE-20]:** Nhắc nhẹ: Hôm nay Lam xứng đáng nhận được thật nhiều lời khen và niềm vui!
- **[FORTUNE-21]:** Đừng quên giữ liên lạc nhé — lúc nào rảnh lại rủ nhau đi ăn một bữa thật ngon 🍜
- **[FORTUNE-22]:** Ánh sáng của những vì sao cũng không rực rỡ bằng tinh thần lạc quan của Lam đâu ✨
- **[FORTUNE-23]:** Hôm nay hãy thử làm một điều nhỏ khiến bản thân vui — dù chỉ là nghe lại một kỷ niệm cũ!
- **[FORTUNE-24]:** Chúc Lam một ngày tràn đầy cảm hứng, bình yên và thật nhiều tiếng cười sảng khoái 😄
