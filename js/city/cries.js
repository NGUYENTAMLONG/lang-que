// What the townspeople shout when the sky falls, the wind takes them, the water comes up or the ground shakes. Some lines belong
// to a trade (the doctor keeps calm, the noodle seller mourns her broth); the rest anybody may cry. cry(a, kind) picks one.

const ALL = {
  meteor: ['Nổ rồi!', 'Chạy đi các cháu ơi!', 'Thiên thạch kìa!', 'Trời sập à?!', 'Ai đốt pháo giữa ban ngày thế?!', 'Ước... ước được sống sót!', 'Sao băng gì to như cái nồi!', 'Chạy mau!', 'Cứu với!', 'Mẹ ơi!', 'Nấp đi!', 'Á á á!', 'Hôm nay quên đội mũ bảo hiểm!'],
  twist: ['Lốc xoáy kìa!', 'Chạy mau!', 'Nấp vào nhà!', 'Giữ chặt cái nón!', 'Gió hút mất dép rồi!', 'Mái tôn bay kìa!', 'Trời ơi!', 'Chạy đi các cháu ơi!', 'Ôm cột điện đi!'],
  fire: ['Cháy! Cháy rồi!', 'Gọi 114 mau lên!', 'Khói đen kìa, chạy đi!', 'Đừng đi thang máy, đi thang bộ!', 'Bịt mũi lại mà chạy!', 'Chạy đi các cháu ơi!', 'Ai nướng chả trên tầng 40 thế?!',
    'Nóng quá, nóng quá!', 'Cứu với!', 'Trực thăng cứu hỏa đâu rồi?!', 'Bình tĩnh, ra chỗ thoáng!', 'Mất cái ảnh hoa anh đào rồi!'],
  flood: ['Nước lên rồi!', 'Lụt rồi, vào nhà mau!', 'Chạy lên chỗ cao!', 'Cứu cái xe máy!', 'Cá bơi vào bếp kìa!', 'Ướt hết rồi!', 'Dép trôi mất rồi!'],
  quake: ['Động đất! Ra chỗ trống!', 'Chạy đi các cháu ơi!', 'Nhà rung như cái sàng gạo!', 'Ai rung cái bàn thế?!', 'Ôm đầu, núp xuống!', 'Đất nhảy múa kìa!', 'Đừng đi thang máy!', 'Tránh xa cột điện ra!', 'Cái ghế nhựa nó tự chạy!',
    'Rung thế này khỏi cần tập thể dục!', 'Đừng hoảng... á á, hoảng thật rồi!', 'Mất sóng wifi rồi!', 'Bát phở đổ hết rồi!', 'Ối giời ơi, chóng mặt quá!'],
};
/** [who, lines for any disaster]: the trades with something of their own to say. */
const TRADE = [
  [/Bác sĩ|y tá/, ['Bình tĩnh! Có bác sĩ đây!', 'Ai đau ở đâu giơ tay lên!', 'Tôi vừa khám xong, lại thêm việc!']],
  [/cảnh sát/, ['Tuýt tuýt! Giữ trật tự!', 'Mọi người ra chỗ trống!', 'Đèn xanh đèn đỏ gì nữa, chạy đi!']],
  [/Cô giáo/, ['Các em ơi, nắm tay nhau chạy!', 'Bài kiểm tra hoãn nhé!']],
  [/Học sinh|Bé|Bạn trẻ/, ['Hôm nay được nghỉ học à?', 'Mẹ ơi cứu con!', 'Như đi tàu lượn ấy!', 'Chưa làm bài tập mà!']],
  [/phở|bún|chè|bánh mì|ngô|xôi|kem|hoa quả|hàng rong|bóng bay|bán hoa/i, ['Nồi nước dùng của tôi!', 'Hàng của tôi đổ hết rồi!', 'Ai chưa trả tiền bát vừa ăn đấy?!', 'Mất cả gánh hàng rồi!']],
  [/Ông cụ|Bà cụ|dưỡng sinh/, ['Ối giời ơi, cái lưng tôi!', 'Sống ngần này tuổi chưa thấy bao giờ!', 'Răng giả tôi rơi đâu rồi?!']],
  [/du lịch/, ['Oh my god! Ối giời ơi!', 'Bình thường ở đây thế à?!', 'Help! Cứu với!']],
  [/lập trình/, ['Chưa kịp lưu code!', 'Lỗi này không phải do tôi!']],
  [/Cô dâu|Chú rể|chụp ảnh/, ['Váy cưới của tôi!', 'Ảnh cưới độc nhất vô nhị luôn!']],
  [/thợ xây|kỹ sư/, ['Tường này tôi xây chắc lắm mà!', 'Mũ bảo hộ đâu rồi?!']],
  [/Nhạc công/, ['Bài này tên là: Chạy Ngay Đi!', 'Đàn lạc dây hết rồi!']],
  [/phóng viên/, ['Tin nóng! Tin cực nóng!', 'Quay lại đi, đừng tắt máy!']],
  [/lao công/, ['Lại phải quét cả phố rồi!', 'Rác đâu ra lắm thế này!']],
  [/chạy bộ/, ['Chạy bộ hôm nay hơi quá sức!', 'Phá kỷ lục cá nhân luôn!']],
  [/câu cá/, ['Cá chạy hết rồi!', 'Cần câu đâu mất rồi?!']],
  [/giao hàng|bưu phẩm|shipper/, ['Đơn hàng để sau, chạy đã!', 'Hàng dễ vỡ đấy!', 'Giao trễ không phải tại tôi nhé!']],
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/** A line for `a` to cry out in a `kind` of trouble ('meteor', 'twist', 'flood', 'quake', 'fire'): now and then one of its trade's. */
export function cry(a, kind) {
  const own = TRADE.find(([re]) => re.test(a.name));
  return own && Math.random() < 0.4 ? pick(own[1]) : pick(ALL[kind] || ALL.meteor);
}
