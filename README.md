# Khung tranh làng quê

Bức tranh giấy sống động về một làng quê Bắc Bộ hai bên sông: sân đình, cây đa, giếng nước bên này; cầu tre, chợ, cổng làng bên kia; phía đông là con đê cỏ xanh với đàn trâu, trẻ thả diều và ngôi chùa lớn; bên trái đình là trường làng ba lớp mái rơm quanh sân cờ, xa hơn về phía tây là rừng tre có người hái măng và chim én chao lượn (bấm vào bụi tre cho lá rụng). Cạnh rừng tre là một ngọn đồi cỏ với ngôi nhà vôi trắng mái ngói đỏ và cây gạo cổ thụ đang mùa hoa, dưới gốc có đôi bạn trẻ ngồi ngắm trời, ngắm sao (bấm vào họ để nghe lời tỏ tình). Trên sông rộng có thuyền quăng chài, hai bờ có người ngồi câu. Vào được trong từng nhà, chơi ngay trên trình duyệt. Dựng bằng [papercraft](https://github.com/xikhar/papercraft) (MIT) và three.js.

**Chơi ngay:** https://nguyentamlong.github.io/lang-que/

## Cách chơi

| Thao tác | Kết quả |
|---|---|
| Kéo mặt trời sang trái, phải | Đổi giờ: bình minh, trưa, hoàng hôn, đêm |
| Kéo đám mây xuống | Mưa: người chạy về nhà, đàn trâu và trẻ chăn trâu trên đê vào chùa lớn trú, thầy trò trường làng vào lớp, thuyền chài neo vào bờ, người hái măng vào lều, ếch ra chơi. Tạnh mưa ban ngày thì có cầu vồng |
| Kéo chong chóng xuống | Gió: cây nghiêng, lúa gợn sóng, lá bay, diều lên |
| Chạm vào người, con vật, cây, nhà, mặt nước | Mỗi thứ phản ứng một kiểu |
| Giữ và kéo nền tranh, hoặc giữ phím mũi tên / W A S D | Bay trên cao đi khắp làng |
| Kéo chuột phải (hoặc xoay hai ngón) | Xoay quanh làng 360 độ, kéo lên xuống để đổi độ nghiêng |
| Lăn chuột (hoặc chụm hai ngón) | Lại gần, ra xa |
| Bấm vào ngôi nhà rồi bấm **Vào...** | Vào xem trong nhà: kéo để ngắm quanh, chạm đồ đạc và người; **Ra ngoài** hoặc phím Esc để trở ra |
| Bảng nút góc phải | Xoay từng góc 90 độ, phóng to nhỏ, về chỗ cũ, Toàn cảnh |
| Nút Đi theo | Bám theo một nhân vật, bấm tiếp để đổi người |
| Nút Gấp tranh | Cả làng gấp phẳng như thiệp, bấm lại thì dựng lên |

## Nhiệm vụ: Đêm hội làng

Bấm **Nhập vai: Đêm hội làng**. Bạn là Bờm, giúp cụ đồ chuẩn bị hội làng: sang chợ xin xôi, dắt gà con lạc về, gióng trống gọi cả làng. Chơi khoảng 3 đến 5 phút.

Bấm **Trò chơi: Trốn ông Ba Bị**. Đêm khuya, bạn là chú Cuội lạc trong rừng tre. Ông Ba Bị mắt đỏ rực, nanh nhọn, vác bị to đang đi tuần quanh làng bắt trẻ con. Lẻn sang chùa làng (hoặc chùa lớn sau đê) mà trốn đến sáng: nấp sau nhà, sau cây để ông ta không thấy; bị thấy thì màn hình viền đỏ, chạy thật nhanh. Bị bắt là thua.

| Thao tác | Kết quả |
|---|---|
| Bấm xuống đất, vào người, nhà, cây | Bờm tự tìm đường đi tới (qua sông thì đi cầu) |
| Phím mũi tên hoặc W A S D | Tự tay điều khiển Bờm |
| Nút Trên cao, Theo sau, Mắt Bờm (phím 1, 2, 3) | Nhìn từ trên xuống ra lệnh, đi theo sau lưng, hoặc nhìn qua mắt Bờm |
| Tới gần dấu chấm than vàng | Nói chuyện, nhận việc tiếp theo |
| Nút Gióng trống hoặc phím cách | Đánh trống khi đứng cạnh trống |

## Bàn phím

Phím Tab tới mặt trời, mây, chong chóng rồi dùng phím mũi tên. Khi không chọn gì: mũi tên hoặc W A S D để bay, Q và E để xoay, + và - để phóng.

## Chạy trên máy

```bash
python3 -m http.server 8741
```

Mở http://localhost:8741. Cần mạng vì three.js tải từ jsDelivr. Mở thẳng file `index.html` sẽ không chạy.

## Cập nhật trang web

Trang tĩnh trên GitHub Pages, không cần build. Đẩy thay đổi lên nhánh `main` là trang tự cập nhật sau một hai phút. Giữ lại `lib/LICENSE`.

## Mã nguồn

- `js/art.js` hình in cây, nhà, đồ vật. `js/cast.js` người và con vật
- `js/village.js` bố cục làng. `js/actors.js` hành vi. `js/sky.js` giờ giấc, thời tiết, nước
- `js/camera.js` góc nhìn: xoay, phóng, trượt, đi theo. `js/main.js` nút bấm và chạm. `js/harness.js`, `lib/` lấy từ papercraft, có chỉnh để chạy mượt
- `js/rooms.js` không gian trong nhà (bảng `ROOMS`), `js/furniture.js` hình in đồ nội thất
- `js/quest.js` nhiệm vụ: lời thoại và các bước (mảng `STEPS`), tìm đường, đêm hội
- `check.py` bài tự kiểm tra (cần Playwright và Chrome)
