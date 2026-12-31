# Sổ triển khai

Ghi lại đã làm gì, nằm ở đâu, vì sao làm thế, và còn phải làm gì. Cách chơi và cách chạy nằm ở [README](../README.md). Cập nhật lần cuối: 31/12/2026.

## Đã làm

| Phần | Ngày | Tìm ở đâu |
|---|---|---|
| Làng giấy 3D, xoay 360 độ | 11/12 | `9d6fa75` |
| Nhiệm vụ Đêm hội làng, ba góc nhìn | 11/12 | `7c0c384` |
| Sông rộng, trường làng, rừng tre | 12/12 | `7d5c426` |
| Trốn ông Ba Bị | 13/12 | `9b4634c` |
| Thành phố bên hồ | 15/12 | nhánh `thanh-pho`, gộp ở `8c90978` |
| Võ đường, nhà trọ, dinh thự, âm thanh, sổ tay, Tết, điện thoại | 17/12 | nhánh `vo-duong-dinh-thu`, gộp ở `4445773` |
| Radar, nút Ba Bị dò tìm, vật cản chớp mờ | 17/12 | nhánh `phong-chung` |
| Phòng chung, bước 1 của bản online | 17/12 | nhánh `phong-chung` |
| Chat tự do, tốc độ đi, bám theo bạn, bơi qua sông | 17/12 | nhánh `phong-chung` |
| Thành phố: thiên thạch | 30/12 | `47e42c8` |
| Thành phố: bão lũ, lốc xoáy, động đất, công viên sáng sớm, phố cổ, hầm chui, cầu vượt, tháp Bitexco, cháy tháp, Bờm xem thiên tai | 31/12 | commit "Thành phố: thiên tai..." trên `main` (`git log --grep 'Bờm xem thiên tai'`) |

Xem một phần đã đổi những gì: `git show <mã>`. Xem lịch sử một file: `git log -p -- js/quest.js`.

## Thành phố: thiên tai và công trình mới (31/12)

Mọi thứ nằm trong `js/city/`, `city.html`, `city.css`, không đụng logic làng (riêng `js/camera.js` có thêm xoay 360 độ, kéo nghiêng, nút và lăn chuột phóng to, dùng chung cho cả hai).

| Phần | File | Ghi chú |
|---|---|---|
| Bộ đồ nghề chung của thiên tai | `disaster.js` | Thiên thạch và `kit`: mảnh vỡ, khói, lửa, nhà đổ, người ngã, `walkers()` (không bao giờ có Bờm), `mend()` dựng lại phố |
| Bão lũ | `flood.js` | Nước tràn từ hồ, người vào nhà, ghim **Cứu!** gửi xuồng, sét, nước rút để lại bùn |
| Lốc xoáy | `tornado.js` | Thả từ trên cao, cuốn người, xe, mái tôn lên trời rồi rơi xuống |
| Động đất | `quake.js` | Chạm là tâm chấn, vết nứt, sóng loang, dư chấn, nhà đổ theo độ mạnh |
| Xe cứu thương, cứu hỏa | `rescue.js` | Tới chỗ người ngã và đám cháy dưới đất |
| Tiếng kêu theo nghề | `cries.js` | Câu la hét của từng người khi có thiên tai |
| Công viên sáng sớm, phố cổ vỉa hè | `park.js`, `actors.js`, `map.js` | Người tập, cầu lông, chim bồ câu, đá bóng; hàng quán vỉa hè |
| Hầm chui, cầu vượt, vạch qua đường | `crossings.js`, `map.js`, `traffic.js` | Xe chui hầm, người lên cầu vượt |
| Thanh nút thu gọn | `main.js`, `city.css` | Thu thành cột biểu tượng, nhớ lựa chọn |
| Tháp Bitexco, vườn anh đào, trực thăng | `bitexco.js` | Tháp cao 42, sân đỗ ở 30,6; trực thăng đáp định kỳ; vườn có người tập, shipper |
| Cháy tháp | `blaze.js` | Nổ ở tầng cao, lửa lan, người chạy, hai trực thăng cứu hỏa phun nước tới khi tắt |
| Bờm xem thiên tai | `roam.js`, `quest.js` (`roam()`) | Bờm dạo tự do; bảng nhỏ có bản đồ chọn chỗ, gọi thiên tai trước mặt Bờm; camera luôn theo Bờm |

Không làm: cảnh máy bay đâm vào tháp (mô phỏng vụ khủng bố có thật), thay bằng cháy tháp. Chưa có sóng thần riêng: dùng Bão lũ.

## Radar, dò tìm, vật cản chớp mờ

- `js/radar.js` vẽ bản đồ tròn. `js/quest.js`: `switches()` là hai nút bật tắt, `stalk()` là ông Ba Bị mỗi khung hình, `smell()` là lúc ông đánh hơi.
- Vật cản: `cards`, `unveil()` quyết định cái nào đang che, `blink()` và `ghost()` làm nó chớp rồi mờ. Nhà có `fixed`, tháp và hòn non bộ có `big`, hai loại này không bao giờ mờ.

## Bơi và tốc độ

- `js/quest.js`: `land()` cho biết mỗi chỗ là khô, nước nông, nước sâu, mặt cầu hay bị chặn; `cell()` nhớ lại kết quả theo ô 1/4 đơn vị. `can()` là luật bước từ chỗ này sang chỗ kia: không ai trèo qua lan can cầu.
- `route()` tìm đường bằng A*, nước sâu tính đắt gấp đôi, nên chỉ bơi khi gần hơn hẳn so với đi cầu. Tham số cuối là có biết bơi không: ông Ba Bị thì không.
- `free()` vẫn nghĩa là "khô và trống" như cũ: ông Ba Bị nhìn và đánh hơi dựa vào nó, nên xuống sông là khuất mắt ông.
- `wade()` đặt `a.afloat` và cho tốc độ bơi (`SWIM`). Dáng bơi và vòng sóng ở `pose()` trong `js/actors.js`.
- Nhảy: phím cách đặt `leap` trong `drive()` (`HOP` giây, nhanh gấp `BOOST` khi đang ở trên không). Thành phố có bản riêng trong `js/city/quest.js`. Bạn bè thấy nhờ tin `hop`.
- Tốc độ: `PACES`, `pace()`, `buildPace()` trong `js/share.js`, dùng chung cho làng và thành phố, nhớ trong trình duyệt. Hồ ở thành phố chưa bơi được.

## Phòng chung

### Hai đầu

| Đầu | File | Việc |
|---|---|---|
| Người chơi | `js/online.js` | Hộp đặt tên, link mời, hình bạn bè, bảng tên, gửi và nhận tin, nối lại |
| Máy chủ | `server/worker.js` | Mỗi phòng một Durable Object: kiểm tra tin, nhớ ai đang ở đâu, phát cho người khác |

Chỗ nối vào game cũ:

- `js/quest.js`: `visit()` cho đi dạo không nhiệm vụ, `bound()` cho biết đang đi tới đâu, `along()` đi theo một đường, `route()` tìm đường, `follow()` bám theo một người
- `js/main.js`: gọi `online.step()` mỗi khung hình, `online.weather()` khi ai kéo mặt trời, mây, chong chóng, `online.wave()` khi chạm vào bạn bè
- `js/camera.js`: người thêm vào sau cũng xoay theo người xem

### Tin nhắn

Nối tới `/phong/<mã 16 ký tự>` bằng WebSocket, mỗi tin là một JSON có `t` là loại.

| `t` | Chiều | Nội dung |
|---|---|---|
| `join` | lên | `key` (mã bí mật của trang, để nối lại), `name`, `look`, chỗ đứng, `sky` |
| `room` | xuống | `you`, `name`, `sky`, `all`: mọi người đang có |
| `join` | xuống | Một người vừa vào |
| `left` | xuống | `id` vừa rời |
| `go` | cả hai | `x, z` đang đứng, `tx, tz` muốn tới, `place` đang trong nhà nào (rỗng là ngoài trời), `v` nhanh gấp mấy lần thường (thiếu thì là 1). `join` và `room` cũng có `v` |
| `hi` | cả hai | `i`: câu chào thứ mấy, 0 là vẫy tay |
| `chat` | cả hai | `s`: lời nhắn, tối đa 120 chữ. Máy chủ lọc ký tự lạ rồi gửi cho cả phòng, gồm cả người nói |
| `hop` | cả hai | Vừa nhảy. Máy nhận cho người đó nhảy và đi nhanh hơn trong lúc nhảy, như máy gửi |
| `sky` | cả hai | `hour, rain, wind, auto` |
| `emote` | cả hai | `i`: biểu cảm thứ mấy (0-7, như `EMOTES` trong `js/emote.js`) |
| `play` | lên | `kind`: `babi`, `boi`, `thuyen`, hoặc `van`, `chu`, `tinh` (thi đố của ba lớp học, mở từ trong lớp). Chỉ mở được khi không có ván nào đang chơi và đủ người |
| `game` | xuống | Ván mới: `kind, by, start, end` (giờ máy chủ, ms), `players`, `it` (ai làm Ba Bị), `caught`, `done`, `now` (để máy khách tính lệch giờ). `room` cũng có `game` (ván đang chơi, nếu có) và `now` |
| `ask` | lên / xuống | Lên: `kind` (`co` cờ gánh, `vo` đấu võ), `to`: mời một người đang ở cùng nhà, khi cả hai chưa đấu ván nào. Xuống (chỉ người được mời): `kind, from`. Lời mời có hạn 60 giây |
| `yes` / `no` | lên | `from`: nhận lời hay từ chối. `no` báo lại người mời (`no {by}`); `yes` mở ván |
| `duel` | xuống | Ván hai người: `kind, a, b`. `a` là người mời, đi trước, ở phía dưới bàn cờ |
| `move` | lên / xuống | Cờ gánh: `m: [từ, tới]`, hai điểm 0-24. Máy chủ chỉ nhận đúng lượt và chuyển cho người kia (`move {m, by}`); nước có hợp luật hay không do hai bàn cờ tự xét |
| `pick` / `picks` | lên / xuống | Đấu võ: `pick {i}` (0 Đấm, 1 Đỡ, 2 Đá). Máy chủ giữ kín đến khi cả hai đã ra đòn, rồi gửi `picks {a, b}` cho cả hai |
| `quit` | lên / xuống | Bỏ ván, hoặc ván đã xong. Người kia nhận `quit {by}`; người rời phòng cũng tính là bỏ ván |
| `catch` | lên | `id`: Ba Bị báo bắt được ai. Máy chủ chỉ tin khi người gửi là Ba Bị, ván đã bắt đầu, và chỗ đứng hay chỗ đang tới của hai người cách nhau dưới 6 bước |
| `caught` | xuống | `id` bị bắt, `by` ai bắt |
| `finish` | lên | Đã qua vạch đích. Máy chủ chỉ tin khi đã đủ thời gian tối thiểu từ lúc xuất phát (8 giây bơi, 10 giây thuyền) và chỗ người đó báo gần vạch. Với thi đố: làm xong 10 câu, sau ít nhất 5 giây. Máy chủ không chấm đáp án, chỉ hợp chơi với người quen |
| `done` | xuống | `id`, `ms` thời gian, `rank` hạng |
| `ping` / `pong` | | 25 giây một lần, Cloudflare tự trả lời, phòng không phải thức dậy |

Mã đóng: `1008` tin sai hoặc gửi quá 20 tin/giây, `4000` im lặng quá 150 giây, `4001` đã vào lại ở đường dây khác, `4002` phòng đủ 20 người.

### Vì sao làm thế

- **Gửi đích đến, không gửi vị trí.** Các máy tự tìm ra cùng một đường, nên tốn rất ít tin. Lệch quá 4 đơn vị thì đặt lại đúng chỗ.
- **Máy chủ không chạy đồng hồ.** Phòng không ai động đậy thì ngủ và không tính tiền. Vì vậy thứ gì cần nhớ phải nằm trong `serializeAttachment` (người) hoặc `storage` (trời), đừng để trong biến của `Room`.
- **Chat không lưu trên máy chủ.** Lịch sử nằm ở từng trang, tính từ lúc vào phòng, tối đa 200 dòng, rời phòng là mất. Lúc rớt mạng thì lời nhắn của người khác trong khoảng đó không lấy lại được. Quá 6 lời trong 10 giây thì máy chủ bỏ qua, không ngắt.
- **Bám theo là việc của máy người bám:** vẫn chỉ gửi đích đến như đi bình thường, máy chủ không biết ai bám ai.
- **Tìm đường nhớ lại ô đi được** (`known`, `cell()` trong `js/quest.js`). Trước đó mỗi lần tìm mất 120 ms, 20 người cùng đi làm game còn 5 hình/giây.

### Sửa chỗ nào

| Muốn | Sửa |
|---|---|
| Đổi số người mỗi phòng | `MOST` trong `server/worker.js`, và câu "đủ 20 người" trong `js/online.js` |
| Thêm câu chào | `LINES` ở **cả hai** file: danh sách trong `js/online.js`, số lượng trong `server/worker.js` |
| Thêm trang phục | `LOOKS` ở **cả hai** file, như trên |
| Đổi tốc độ giờ trôi | `secondsPerHour` trong `js/main.js` và `SECONDS_PER_HOUR` trong `server/worker.js` |
| Mở rộng làng | Giới hạn toạ độ trong `way()` của `server/worker.js` |

### Giới hạn đang có

- Dân làng, con vật, Tết do mỗi máy tự chạy, không giống hệt nhau.
- Máy chủ tin vị trí người chơi báo, chỉ kiểm tra còn nằm trong làng. Với trò chơi có thắng thua, máy chủ kiểm tra thêm: bắt chỉ tính khi hai người ở gần nhau, về đích không được sớm hơn thời gian tối thiểu. Người cố tình sửa code vẫn có thể gian lận một chút (ví dụ báo vị trí sai), chỉ hợp với phòng người quen.
- Máy chủ không có đồng hồ: ván hết giờ do mỗi máy tự tính từ `end`, máy chủ chỉ biết ván đã xong khi có tin tiếp theo.
- Ai có địa chỉ máy chủ đều mở được phòng mới, nhưng mỗi địa chỉ mạng chỉ nối được khoảng 60 lần mỗi phút (`ratelimits` trong `server/wrangler.jsonc`). Con số này là gần đúng và tính riêng từng trung tâm của Cloudflare.
- Chat chưa có kiểm duyệt, chặn hay báo cáo: chỉ hợp với phòng toàn người quen.
- Chưa thử trên điện thoại thật, chưa thử giữa hai máy khác nhau.

## Kiểm tra

Máy chủ, không cần trình duyệt: `cd server && npm test` (tự bật `wrangler dev` ở cổng 8770-8789, khoảng nửa phút; hai lần chạy cách nhau một phút vì giới hạn 60 lần nối mỗi phút). Chưa có GitHub Actions: token đăng nhập trên máy thiếu quyền `workflow`, muốn thêm thì chạy `gh auth refresh -s workflow` trước khi đẩy file `.github/workflows/*.yml`.

Các bài còn lại cần Playwright và Chrome. Làng: `python3 -m http.server 8741`. Phòng chung: `cd server && npm start`.

| Bài | Kiểm tra |
|---|---|
| `check.py` | Làng, dân làng, nhà cửa, bơi, tốc độ, đêm hội, ông Ba Bị |
| `check_play.py` | Âm thanh, sổ tay, võ đường, radar, vật cản, Tết, bố cục điện thoại |
| `check_city.py` | Thành phố (cả thiên thạch: nhà đổ, người chạy, rồi phố dựng lại; và bão lũ: nước dâng, người vào nhà, xuồng cứu đủ người trên mái, sét, nước rút, phố dọn dẹp; và công viên, phố cổ: người ra vào đúng giờ, quả cầu bay, bồ câu bay lên rồi đáp; và lốc xoáy: cuốn người, giật đổ đồ, tan, phố dọn dẹp; và bờ sông, sân bóng, nhà hát: thuyền chạy, bóng lăn, khán giả tối đến, xe rác ra đêm; và cứu hộ: xe cứu hỏa dập lửa, xe cấp cứu tới; và động đất: khung rung, đất nứt, đồ đổ, người núp hoặc chạy, rồi phố dựng lại; và hầm chui, cầu vượt: có xe xuống hầm, chạm mở nắp hầm, có người trên cầu; và tháp Bitexco: trực thăng đáp xuống sân đỗ, thiên thạch làm tháp đổ thì trực thăng bỏ đi, phố dựng lại thì tháp đứng lên; cháy tháp: lửa bùng, người chạy, hai trực thăng cứu hỏa phun nước tới khi tắt lửa; Bờm xem thiên tai: bảng nhỏ gọi động đất, lốc xoáy trước mặt Bờm, camera vẫn theo Bờm; và thanh nút thu gọn rồi mở lại) |
| `check_contest.py` | Biểu cảm, Trốn ông Ba Bị nhiều người (đêm, đóng cửa, bắt, hết ván), đua bơi (đứng yên trước khi xuất phát, xếp hạng, kỷ lục), đua thuyền (nhanh hơn bơi), thi đố cả phòng (cùng câu hỏi, xếp hạng), cờ gánh hai người (mời, nhận lời, hai bàn cờ như nhau, bỏ ván), đấu võ hai người (không thấy trước đòn của nhau, cùng một kết quả) |
| `check_house.py` | Trò chơi trong nhà: ba lớp thi đố (bằng phím và chạm), gõ mõ ở chùa, xin quẻ ở miếu, in tranh Đông Hồ lưu vào sổ tay, luật cờ gánh (gánh, vây, máy biết ăn quân, một ván máy với máy tới cùng), cờ gánh với ông thủ từ, đấu võ với võ sư, tám trò ở nhà dân, chợ và dinh phú ông (Bờm đổi quạt, bà kể chuyện, bán hàng có phạt khi trả sai, gói bánh chưng, bày mâm cỗ không cho chọn khi đang nhìn mẫu, dệt hoa văn, vá lưới, giã gạo), nút Chơi ở đây cả khi đang nhập vai |
| `check_folk.py` | Nhảy dây, ô ăn quan (không mất quân nào, chơi tới hết), thả diều, câu cá, nhảy sạp, thi gặt lúa, Trung thu, mùa gặt |
| `server/test.mjs` | Máy chủ không cần trình duyệt: vào phòng, các loại tin, lọc chat, tin lạ, nối lại, Ba Bị (2 và 4 người), đua, thi đố lớp học, ván hai người (mời, đúng lượt, giữ kín đòn, bỏ ván, rời phòng), phòng đầy |
| `check_online.py` | Vào phòng, đi lại, nhà cửa, chào, chat, tốc độ, bám theo, bơi, thời tiết chung, nối lại, tin lạ, phòng đầy |

Đo ngày 17/12 (Intel UHD 630, 1280×720): một mình 50 hình/giây, 20 người đứng yên 47, 20 người cùng đi 41. Đo lại sau khi có bơi và chat, lúc máy đang bận hơn: một mình 44, đứng yên 41, 20 người cùng đi, bơi, chat 43 (game tự hạ độ nét còn 88%). Tìm đường trung bình 16 ms, trước khi sửa `onWater()` là 33.

## Làm tiếp

- [x] **Bước 1.** Phòng chung, chạy trên máy
- [ ] **Bước 1b.** Đưa máy chủ lên Cloudflare (đã lên 17/12, còn thử trên điện thoại)
  - [x] Giới hạn số lần nối từ mỗi địa chỉ, trong `fetch` của `server/worker.js`
  - [x] Tạo tài khoản Cloudflare, gói miễn phí
  - [x] `cd server`, rồi `npx wrangler login --device --scopes account:read user:read workers_scripts:write`, `npx wrangler deploy`. Có `--device` vì cách thường dễ báo "localhost refused to connect"
  - [x] Chạy `python3 check_online.py https://<địa chỉ>/` (hai lần chạy cách nhau ít nhất một phút, vì bài này thử cả giới hạn)
  - [ ] Thử bằng hai điện thoại, hai mạng khác nhau
  - [ ] Tuỳ chọn: điền địa chỉ `wss://` vào `SERVER` trong `js/online.js` để nút hiện cả trên trang GitHub Pages. Không điền thì chơi thẳng ở địa chỉ Cloudflare, nơi đó phát luôn cả game
- [x] **Bước 2.** Trốn ông Ba Bị nhiều người: máy chủ chọn người làm Ba Bị và quyết định ai bị bắt (cần ít nhất 2 người; chưa có máy làm Ba Bị khi chỉ có một người). Thêm đua bơi, đua thuyền, biểu cảm
- [ ] **Bước 3.** Thử tải 20 đến 100 người giả, so với mức miễn phí
- [ ] **Bước 4.** Nhiệm vụ chung, lưu tiến độ, tài khoản (chỉ khi mở rộng)

Đã chạy `npx wrangler deploy --dry-run` ngày 17/12: đóng gói được, phần máy chủ nặng 5,7 KB.

Cập nhật bản trên mạng: sửa code, chạy `check_online.py` trên máy, rồi `cd server && npx wrangler deploy`. Quay về bản trước: `npx wrangler rollback`.
