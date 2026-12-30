// "Sổ tay làng quê": everybody met, every house entered and every rare moment seen leaves a stamp in it, kept between visits.
import { kept, keep } from './device.js';
import { dialog, toast } from './share.js';

const $ = (id) => document.getElementById(id);
/** [id, name, where to look while it is missing, what the book says once it is found]. People by name, animals by kind, houses by key. */
const PAGES = [
  ['Gặp người làng', [
    ['Bờm', 'Bờm', 'Cậu bé áo đỏ hay chơi gần giếng làng.', 'Thằng Bờm có cái quạt mo, phú ông xin đổi ba bò chín trâu mà Bờm chẳng chịu, chỉ cười khi được đổi nắm xôi.'],
    ['Cụ đồ', 'Cụ đồ', 'Hay ngồi hóng mát dưới gốc đa.', 'Thầy dạy chữ Nho ngày trước gọi là thầy đồ. Đầu xuân, người ta đến xin chữ để cầu may.'],
    ['Cô gánh hàng', 'Cô gánh hàng', 'Đi dọc đường làng với đôi quang gánh.', 'Đôi quang gánh là cái chợ di động: một đầu hàng, một đầu hàng, nhịp đòn gánh đưa theo bước chân.'],
    ['Trâu và cậu bé thổi sáo', 'Cậu bé thổi sáo', 'Vắt vẻo trên lưng trâu, bên bờ sông phía tây.', 'Cảnh trẻ chăn trâu thổi sáo có trong tranh dân gian Đông Hồ, nói về cuộc sống thanh bình.'],
    ['Bà bán bánh', 'Bà bán bánh', 'Ở chợ bên kia cầu tre, buổi sáng.', 'Bánh gai, bánh giò, bánh khúc... gói lá chuối, lá dong, vừa thơm vừa giữ được lâu.'],
    ['Bác lái đò', 'Bác lái đò', 'Xuôi ngược trên sông.', 'Trước khi có cầu, con đò là lối qua sông duy nhất, nên bến nước và cây đa hay đi cùng nhau trong ca dao.'],
    ['Chú quăng chài', 'Chú quăng chài', 'Trên chiếc thuyền cá giữa sông.', 'Chài là tấm lưới tròn viền chì. Người giỏi quăng một vòng tay, lưới xòe tròn như cái nón.'],
    ['Ông câu cá', 'Ông câu cá', 'Ngồi rất yên bên bờ sông.', 'Câu cá cốt ở chữ kiên nhẫn: ngồi cả buổi có khi chỉ để nghe gió.'],
    ['Bé thả diều', 'Bé thả diều', 'Bờ ruộng lộng gió. Kéo chong chóng cho gió mạnh lên.', 'Diều sáo ở đồng bằng Bắc Bộ gắn ống sáo, lên cao gió thổi kêu vi vu.'],
    ['Sư thầy quét lá', 'Sư thầy quét lá', 'Trước sân chùa.', 'Ở chùa, quét lá cũng là một việc tu tập: quét sân và quét cả lòng mình.'],
    ['Thầy giáo', 'Thầy giáo', 'Ở trường làng, phía tây nam.', '"Muốn sang thì bắc cầu kiều, muốn con hay chữ thì yêu lấy thầy."'],
    ['Cô hái măng', 'Cô hái măng', 'Trong rừng tre phía tây.', 'Măng tre mọc rộ sau những trận mưa đầu mùa; tre già thì măng mọc.'],
    ['Võ sư', 'Võ sư', 'Đi kèm học trò ở sân võ đường, sau chùa lớn.', 'Học võ trước hết học lễ: chào thầy, chào bạn, rồi mới xuất quyền.'],
    ['Đại sư huynh múa côn', 'Đại sư huynh', 'Múa côn vù vù ở sân võ đường.', 'Côn là cây gậy dài, nhà quê nào cũng có, nên thành binh khí quen tay nhất.'],
    ['Phú ông', 'Phú ông', 'Phe phẩy quạt trong sân dinh thự, phía đông.', '"Phú ông xin đổi ao sâu cá mè, Bờm rằng Bờm chẳng lấy mè..."'],
    ['Cô Út thêu khăn', 'Cô Út thêu khăn', 'Ngồi thêu trước dãy nhà của phú ông.', 'Con gái nhà khá giả xưa học nữ công: thêu thùa, may vá, gói bánh.'],
    ['Bà chủ trọ', 'Bà chủ trọ', 'Quét sân nhà trọ cạnh chùa lớn.', 'Quán trọ ven đường là chỗ khách lỡ độ đường, trẻ chăn trâu ghé ăn bữa cơm nóng.'],
    ['Chàng trai', 'Đôi bạn trên đồi', 'Có hai người ngồi ngắm trời trên đồi cây gạo.', 'Cây gạo nở hoa đỏ vào tháng ba, đứng trên đồi nhìn thấy từ rất xa.']]],
  ['Muông thú quanh làng', [
    ['rooster', 'Gà trống', 'Bới đất trước sân đình.', 'Gà gáy sáng, người dậy ra đồng. Tranh gà Đông Hồ treo Tết để cầu may.'], ['hen', 'Gà mái', 'Quanh sân các nhà trong làng.', 'Tranh "Đàn gà mẹ con" chúc nhà đông con cháu, sum vầy.'],
    ['buffalo', 'Con trâu', 'Ngoài đê, hoặc trong chuồng cạnh nhà trọ lúc trời tối.', '"Con trâu là đầu cơ nghiệp": cày bừa, kéo xe, cả nhà trông vào nó.'], ['pig', 'Lợn Đông Hồ', 'Ủn ỉn bên nhà phía đông làng.', 'Con lợn có xoáy âm dương trên mình là hình quen nhất của tranh Đông Hồ.'],
    ['dog', 'Con chó', 'Giữ nhà, gặp người lạ là sủa.', '"Con chó có nghĩa": đi xa mấy cũng nhớ đường về nhà.'], ['cat', 'Mèo tam thể', 'Nằm liếm lông bên nhà.', 'Mèo bắt chuột giữ thóc, nên nhà nông nào cũng quý.'],
    ['duck', 'Đàn vịt', 'Bơi trên ao sen và dưới sông.', 'Sau mùa gặt, người ta lùa vịt ra đồng ăn thóc rụng.'], ['egret', 'Cò trắng', 'Đứng giữa ruộng lúa.', '"Con cò bay lả bay la, bay từ cửa phủ bay ra cánh đồng."'],
    ['frog', 'Con ếch', 'Chỉ ra khi trời mưa, bên bờ sông.', 'Ếch kêu uôm uôm, ao chuôm đầy nước.']]],
  ['Vào nhà', [
    ['dinh', 'Đình làng', 'Ngôi nhà lớn giữa làng.', 'Đình thờ Thành hoàng, cũng là nơi họp làng và mở hội.'], ['chua', 'Chùa làng', 'Đầu phía đông làng.', '"Đất vua, chùa làng, phong cảnh Bụt."'], ['chualon', 'Chùa lớn', 'Sau con đê, mái cong ba tầng.', 'Chùa lớn thường có gác chuông; tiếng chuông sớm chiều cho cả vùng biết giờ.'],
    ['A', 'Nhà ngói ba gian', 'Nhà ngói cạnh đình.', 'Nhà ba gian: gian giữa thờ tổ tiên và tiếp khách, hai gian bên để ngủ.'], ['C', 'Nhà của Bờm', 'Nhà tranh phía tây.', 'Nhà tranh vách đất: đông ấm, hè mát, mỗi năm lợp lại một lần.'], ['E', 'Nhà dệt vải', 'Một nhà tranh khác trong làng.', 'Tiếng khung cửi lách cách là tiếng đêm của nhiều làng nghề.'], ['F', 'Nhà làm tranh Đông Hồ', 'Nhà tranh có nghệ nhân đang in tranh.', 'Màu tranh Đông Hồ lấy từ thiên nhiên: than lá tre, sỏi son, hoa hòe, vỏ điệp trên giấy dó.'],
    ['L1', 'Lớp học chữ', 'Trường làng phía tây nam.', 'Bàn gỗ, bảng đen, và cả lớp đọc theo thầy.'],
    ['voduong', 'Võ đường', 'Sau chùa lớn, có cờ chữ VÕ.', 'Giá binh khí có đủ đao, thương, côn, kiếm; người mới chỉ được cầm chổi.'], ['nhavo', 'Trai phòng', 'Nhà của võ sinh, cạnh võ đường.', 'Cơm chay, chiếu cói, dậy từ gà gáy: nếp sống của võ sinh ở chùa.'], ['tro', 'Nhà trọ', 'Cạnh chùa lớn.', 'Trời mưa, trẻ chăn trâu được bà chủ cho vào ăn cơm và ngủ lại.'], ['chuongtrau', 'Chuồng trâu', 'Kế bên nhà trọ.', 'Chuồng lót rơm, đêm đông người ta còn đốt đống rấm cho trâu ấm.'], ['phuong', 'Dinh thự phú ông', 'Nhà gạch lớn phía đông.', 'Sập gụ, tủ chè, hoành phi câu đối: đủ bộ của nhà giàu ngày xưa.']]],
  ['Khoảnh khắc', [
    ['sunrise', 'Bình minh', 'Ngắm làng lúc hơn năm giờ sáng.', 'Sương còn trên sông, khói bếp đầu tiên đã lên.'], ['storm', 'Mưa rào sấm chớp', 'Kéo đám mây xuống thật thấp và đợi.', '"Lúa chiêm lấp ló đầu bờ, hễ nghe tiếng sấm phất cờ mà lên."'], ['rainbow', 'Cầu vồng', 'Cho mưa một lúc giữa ban ngày rồi tạnh hẳn.', 'Cầu vồng mọc phía đối diện mặt trời, sau cơn mưa.'],
    ['firefly', 'Đêm đom đóm', 'Đêm trời quang, lại gần mặt đất.', 'Đêm quê tối hẳn, nên nhìn thấy cả đom đóm lẫn dải trăng trên sông.'], ['kapok', 'Hoa gạo rơi', 'Chạm vào cây gạo đỏ trên đồi.', '"Thần cây đa, ma cây gạo": cây gạo già nào cũng có chuyện kể.'], ['temple', 'Tiếng chuông chùa', 'Chạm vào mái chùa.', 'Chuông chùa đánh thong thả để tiếng trước ngân hết mới đến tiếng sau.'],
    ['wide', 'Toàn cảnh', 'Lùi thật xa để thấy hết bức tranh.', 'Làng, sông, đồi, rừng tre, võ đường, dinh thự: tất cả trên một tờ giấy.'], ['behind', 'Mặt sau bức tranh', 'Xoay góc nhìn ngược hẳn lại.', 'Nhìn từ phía bắc, làng quay lưng lại mà vẫn ngay ngắn.']]],
  ['Việc đã làm', [
    ['q-fete', 'Đêm hội làng', 'Chơi nhiệm vụ Đêm hội làng.', 'Nhờ Bờm, hội làng năm nay đủ xôi, đủ gà, đủ trống.'], ['q-night', 'Thoát ông Ba Bị', 'Chơi Trốn ông Ba Bị và vào được chùa.', 'Ông Ba Bị: "ba bị chín quai, mười hai con mắt", người lớn hay đem ra dọa trẻ không chịu ngủ.'],
    ['q-dojo', 'Một ngày ở võ đường', 'Chơi nhiệm vụ Một ngày ở võ đường.', 'Quét sân, tập quyền, chạy thóc, lùa trâu: học võ là học làm việc trước.'], ['q-star', 'Quyền đúng nhịp', 'Được ba sao ở cả hai bài tập võ.', 'Đúng nhịp thì nhẹ như không. Đại sư huynh cũng phải gật đầu.'],
    ['h-hoc', 'Học trò chăm', 'Vào một lớp ở trường làng, làm xong bài thi.', '"Muốn biết phải hỏi, muốn giỏi phải học."'], ['h-mo', 'Tiếng mõ chùa', 'Vào chùa, gõ mõ được hai sao trở lên.', 'Mõ gỗ giữ nhịp cho lời tụng kinh, tiếng chuông thỉnh mở đầu và khép lại mỗi đoạn.'],
    ['h-que', 'Xin quẻ ở miếu', 'Vào miếu nhỏ, tung hai đồng xu xin quẻ.', 'Xin âm dương: một sấp một ngửa là quẻ Thánh, được; hai ngửa là thánh cười, hỏi lại; hai sấp là chưa nên.'], ['h-co', 'Thắng cờ gánh', 'Vào đình làng, thắng một ván cờ gánh.', 'Cờ gánh là cờ dân gian của làng quê: quân đi theo đường kẻ, đứng giữa hai quân địch là gánh được cả hai.'], ['h-vo', 'Thắng đấu võ', 'Vào võ đường, thắng một trận đấu võ.', 'Biết người biết ta: đoán được đòn của bạn mới là người thắng.'],
    ['h-tranh', 'Tranh tự in', 'In xong một bức ở nhà làm tranh Đông Hồ.', 'Tranh Đông Hồ in bằng ván gỗ, mỗi màu một ván, ván nét đen in sau cùng, trên giấy dó quét điệp óng ánh.']]],
  ['Ngày Tết', [
    ['t-chu', 'Xin chữ đầu năm', 'Bật Đón Tết, tìm ông đồ ở sân đình.', 'Chữ Phúc, chữ Lộc, chữ An... viết trên giấy điều, treo cả năm.'], ['t-lan', 'Múa lân', 'Bật Đón Tết, theo tiếng trống.', 'Lân đến nhà nào là mang may mắn đến nhà ấy.'], ['t-lixi', 'Lì xì', 'Chúc Tết một em nhỏ áo đỏ.', 'Phong bao đỏ mừng tuổi: mong trẻ chóng lớn, ngoan ngoãn.'],
    ['t-banh', 'Nồi bánh chưng', 'Bếp lửa ngoài trời, khi Đón Tết.', 'Bánh chưng luộc mười đến mười hai tiếng, cả nhà thức canh bên bếp lửa.'], ['t-phao', 'Pháo hoa giao thừa', 'Đón Tết, đợi đến nửa đêm.', 'Giao thừa là lúc năm cũ giao lại cho năm mới.']]],
];
const ALL = PAGES.flatMap(([, list]) => list), KNOWN = new Map(ALL.map((s) => [s[0], s]));
const TITLES = [[0, 'Khách ghé làng'], [6, 'Người quen của làng'], [18, 'Bạn của làng'], [32, 'Con của làng'], [46, 'Trưởng thôn'], [ALL.length, 'Trạng nguyên làng quê']];

export function buildBook({ H, env, photo, sound, project, rooms, V }) {
  const got = kept.book && typeof kept.book === 'object' ? kept.book : {}, count = () => ALL.filter(([id]) => got[id]).length, titleAt = (n) => TITLES.findLast(([k]) => n >= k)[1];
  /** Stamp it, once. at: the point of the picture to keep a snapshot of ([x, y, z] and its size), or none for the whole view; pic: a canvas to keep instead (house.js: a print). */
  function stamp(id, at = null, size = 2.4, pic = null) {
    if (got[id] || !KNOWN.has(id)) return; got[id] = 1;
    const save = (src) => {
      const c = document.createElement('canvas'), k = src.height / innerHeight; c.width = c.height = 144; let s = Math.min(src.width, src.height) * (pic ? 1 : 0.8), x = src.width / 2, y = src.height / 2;
      if (at) { const p = project(at), q = project([at[0], at[1] + size, at[2]]); s = Math.max(60 * k, Math.abs(p.y - q.y) * k * 2.1); x = p.x * k; y = p.y * k; } s = Math.min(s, src.width, src.height); x = Math.min(src.width - s, Math.max(0, x - s / 2)); y = Math.min(src.height - s, Math.max(0, y - s / 2));
      c.getContext('2d').drawImage(src, x, y, s, s, 0, 0, 144, 144); got[id] = c.toDataURL('image/jpeg', 0.8); keep({ book: got });
      const n = count(), up = TITLES.some(([t]) => t === n); toast(`Sổ tay thêm: ${KNOWN.get(id)[1]} (${n}/${ALL.length})${up ? `\nDanh hiệu mới: ${titleAt(n)}!` : ''}`, got[id]); sound.play(up ? 'chime' : 'thunk', { k: up ? 0.3 : 0.45 });
    };
    if (pic) save(pic); else photo.snap(save);
  }
  const meet = (a) => { const id = KNOWN.has(a.name) ? a.name : a.name === 'Cô gái' ? 'Chàng trai' : a.kind === 'buffalo' ? 'buffalo' : KNOWN.has(a.kind) ? a.kind : null, h = a.P.h * a.s; if (id) stamp(id, [a.pos.x, a.pos.y + h * 0.5 + (a.up || 0), a.pos.z], h * 0.62); };

  // ---- the moments: looked for twice a second
  let t = 0, dawn = 0, dark = 0, room = null, stay = 0;
  function step(dt) {
    if ((t -= dt) > 0) return; t = 0.5; if (env.folded) return;
    if (rooms.on !== room) { room = rooms.on; stay = 0; } else if (room && (stay += 0.5) === 1.5) stamp(room);
    if (room) return;
    dawn = env.hour > 5 && env.hour < 6.4 && env.rain < 0.2 ? dawn + 0.5 : 0; if (dawn > 3) stamp('sunrise');
    dark = env.night > 0.9 && env.rain < 0.05 && H.cam.dist < 60 ? dark + 0.5 : 0; if (dark > 4) stamp('firefly');
    if (env.bolt) stamp('storm'); if (V.rainbow.p > 0.9) stamp('rainbow'); if (H.cam.dist > 200) stamp('wide'); if (Math.cos(H.cam.yaw) < -0.9) stamp('behind');
  }

  // ---- the book itself
  let d = null; const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
  function open() {
    d ??= dialog('pages', '<header><div><h2>Sổ tay làng quê</h2><p></p></div><button data-close>Đóng</button></header><div id="meter"><i></i></div><div id="leaves"></div><p id="note" role="status"></p>');
    const n = count(), next = TITLES.find(([k]) => k > n); d.querySelector('header p').textContent = `${titleAt(n)} · ${n}/${ALL.length} con dấu${next ? ` · còn ${next[0] - n} dấu nữa là "${next[1]}"` : ''}`; d.querySelector('#meter i').style.width = `${n / ALL.length * 100}%`;
    $('note').textContent = 'Bấm vào từng ô để đọc chuyện hoặc xem gợi ý.';
    $('leaves').replaceChildren(...PAGES.flatMap(([name, list]) => [el('h3', { textContent: `${name} (${list.filter(([id]) => got[id]).length}/${list.length})` }), el('div', { className: 'stamps' }, ...list.map(([id, label, hint, story]) => {
      const pic = el('i', { textContent: got[id] ? (got[id] === 1 ? '✓' : '') : '?' }); if (got[id]?.length) pic.style.backgroundImage = `url(${got[id]})`;
      const b = el('button', { className: got[id] ? 'got' : '' }, pic, el('span', { textContent: label })); b.setAttribute('aria-expanded', 'false');
      b.onclick = () => { d.querySelector('[aria-expanded=true]')?.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-expanded', 'true'); $('note').replaceChildren(el('b', { textContent: label + ': ' }), got[id] ? story : `Chưa gặp. Gợi ý: ${hint}`); }; return b;
    }))])); d.showModal(); d.scrollTop = 0;
  }
  $('book').onclick = open;
  return { stamp, meet, step, open, count, total: ALL.length, has: (id) => !!got[id] };
}
