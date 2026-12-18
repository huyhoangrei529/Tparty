# Báo cáo tiền tệ, XP và nhiệm vụ HOMEGROUND PARTY

## Tiền tệ và dữ liệu cũ

- Ví và cửa hàng công bố hai số dư độc lập là Đồng và Bạc. Máy chủ kiểm số dư, quyền mua, danh mục, lịch sử giao dịch và quyền sở hữu. Hồ sơ mới có 0 Đồng và 0 Bạc.
- Dữ liệu Xu, lịch sử và các vật phẩm đã mua vẫn được giữ trong bản ghi tài khoản. Khoản cấp Xu lúc đăng ký đã dừng. Chưa có tỷ lệ đổi Xu hoặc giá thay thế được phê duyệt cho bộ vest, giày tây, cà vạt, ba mẫu Jersey World T1 và hai bộ MU. Các món này chờ cấu hình giá với `SHOP_PRICES` dạng `{currency, amount}`. Giá cũ dạng số không còn mở giao dịch. Giá Đồng/Bạc của Chùa An Lạc tiếp tục dùng cấu hình hiện có.
- Nhận thưởng cập nhật tiến độ, XP, tiền, số lượng vật phẩm hoặc quyền sở hữu cùng một lần ghi trạng thái. Cơ chế ghi dùng tệp tạm và đổi tên nguyên tử của máy chủ. Nếu ghi thất bại, ví và bản ghi nhiệm vụ được phục hồi. Mỗi quyền nhận thưởng có khóa theo hồ sơ, kỳ và mục.

## XP và chuyển đổi dữ liệu

- `getRequiredXP` là nguồn duy nhất của đường cong cấp. Cấp 0–8 dùng `100 + cấp × 50`. Cấp 9–99 dùng `600 + (cấp − 9) × 100`. Cấp tối đa là 100, yêu cầu lũy kế **466.800 XP**.
- Hồ sơ mới bắt đầu ở cấp 0. Khi nâng cấp, XP còn lại được chuyển qua cấp sau. XP ở cấp tối đa có thể tiếp tục được ghi trong thống kê tích lũy.
- Hồ sơ từng có bản ghi XP được chuyển theo cấp hiển thị cũ và XP dư của cấp đó. Tổng XP cũ được giữ riêng. Các lần thưởng cũ đã tự động trả được đánh dấu đã nhận trong ngày đang hoạt động. Tiến độ còn dở đang hợp lệ được giữ. Các quyền nhận đã tạo theo mô hình mới giữ bản chụp phần thưởng và phiên bản tại thời điểm hoàn thành.
- Linh hương tiếp tục cấp XP trực tiếp và kích hoạt hiệu ứng +10% trong 5 phút. XP lưu theo phần trăm đơn vị và kiểm thời hạn bằng thời gian máy chủ. Tiền và vật phẩm giữ nguyên số lượng cơ bản.

## Theo dõi và nhận thưởng

- Ngày đổi lúc 00:00 Việt Nam. Tuần đổi thứ Hai lúc 00:00 Việt Nam. Thời lượng đang tích lũy được chia tại mốc nửa đêm. Quyền nhận thưởng của kỳ đã hết vẫn xuất hiện trong danh mục tương ứng.
- Máy chủ lấy các mốc từ đăng nhập hợp lệ, vào rạp, ghế, chat đã gửi, động tác hoàn tất, nội dung được nhận, thiền T1, trồng cây, thắp hương, chuông, quét sân, từng lần bái và thả cá. Tiến độ thời lượng dùng các đồng hồ riêng cho ở rạp, xem phim đang chiếu và ngồi bồ đoàn ở chùa. Nhiều tab của một tài khoản được tính theo hợp các khoảng thời gian đang hoạt động.
- Chùa dùng mốc tác động chuông, kết thúc mỗi động tác bái, kết thúc quét và giai đoạn cá được trả về hồ để phát sự kiện. Cây thưởng vào túi cây hiện có. Lễ vật vào kho lễ vật. Ba trang phục thành tựu dùng quyền sở hữu và tính năng trang bị hiện có. Shop hiển thị điều kiện cho từng món.
- Giao diện nhiệm vụ dùng chung ba thẻ, trình bày tên, mô tả, thưởng, tiến độ và trạng thái. Điều khiển nhận thưởng gọi API có xác thực.

## Tổng kiểm tra từ cấu hình

| Nhóm | XP | Đồng | Bạc | Vật phẩm |
| --- | ---: | ---: | ---: | --- |
| 14 nhiệm vụ ngày | 135 | **45** | 10 | 1 Đèn hoa đăng |
| 6 nhiệm vụ tuần | 160 | 105 | 14 | 4 Hoa dâng tổ sư, 2 Nến sáp ong, 5 Linh hương, 1 Đèn hoa đăng |
| 7 ngày đầy đủ và 1 tuần đầy đủ | 1.105 | **420** | 84 | 8 Đèn hoa đăng, 4 Hoa dâng tổ sư, 2 Nến sáp ong, 5 Linh hương |
| 15 thành tựu | 300 | **900** | 385 | 125 Linh hương, 55 Hoa dâng tổ sư, 35 Nến sáp ong, 30 Đèn hoa đăng, 5 Chậu sen, 5 Cây ngô đồng, 15 Cây tùng, 3 món vĩnh viễn |

Tổng Đồng trong bảng đối chiếu của đặc tả lần lượt ghi 40, 385 và 800. Các dòng thưởng riêng cộng thành 45, 420 và 900. Cấu hình giữ toàn bộ số thưởng riêng, theo chỉ dẫn khi tổng kiểm tra có chênh lệch. Các tổng chỉ dùng để kiểm thử.

## Danh mục chi tiết


### Hằng ngày

| Tên | Điều kiện | Thưởng |
| --- | --- | --- |
| Đăng nhập điểm danh | Đăng nhập mỗi ngày · 1 | 10 XP |
| Tham gia một phòng chiếu | Vào một rạp bất kì · 1 | 7 XP · 10 Đồng |
| Chọn một chỗ ngồi | Ngồi vào một ghế trống · 1 | 5 XP |
| Gửi trò chuyện 5 lần | Gửi 5 tin nhắn hợp lệ · 5 | 8 XP |
| Thực hiện một hành động | Hoàn thành một động tác · 1 | 5 XP |
| Chia sẻ một nội dung | Thêm một nội dung media · 1 | 6 XP |
| Tham gia phòng thiền | Hoàn thành một lượt thiền tịnh ở phòng thiền · 1 | 15 XP · 5 Bạc |
| Ở lại cùng bạn bè | Tích lũy 10 phút trong các rạp · 600 giây | 16 XP · 10 Đồng · 1 Bạc |
| Trồng một cây | Trồng cây trong vườn cây ở chùa An Lạc · 1 | 10 XP · 10 Đồng |
| Thắp một nén hương | Thắp hương ở chùa An Lạc · 1 | 7 XP · 5 Đồng |
| Đánh chuông | Thỉnh một hồi chuông · 1 | 8 XP · 5 Đồng |
| Quét sân vườn | Ra sân, di chuyển tới chỗ có lá để quét sân · 1 | 8 XP · 5 Đồng |
| Bái tổ 30 lần | Hoàn thành 30 lần bái tổ sư · 30 | 15 XP · 2 Bạc · 1 Đèn hoa đăng |
| Đả tọa 7 phút | Đả tọa tịnh bồ đoàn ở chùa An Lạc 7 phút · 420 giây | 15 XP · 2 Bạc |

### Hằng tuần

| Tên | Điều kiện | Thưởng |
| --- | --- | --- |
| Chia sẻ nội dung 30 lần | Thêm 30 nội dung media hợp lệ · 30 | 15 XP · 20 Đồng |
| Trồng 20 cây | Trồng 20 cây trong vườn cây ở chùa An Lạc · 20 | 20 XP · 20 Đồng · 5 Bạc · 1 Hoa dâng tổ sư |
| Một giờ xem phim | Tích lũy 60 phút xem nội dung trong các rạp · 3600 giây | 20 XP · 15 Đồng · 2 Bạc |
| Một giờ tĩnh lặng | Tích lũy 60 phút đả tọa tại chùa An Lạc · 3600 giây | 50 XP · 15 Đồng · 2 Bạc · 2 Nến sáp ong · 5 Linh hương |
| Quét sân 15 lần | Hoàn thành 15 lượt quét sân tại chùa An Lạc · 15 | 25 XP · 20 Đồng · 2 Bạc · 1 Đèn hoa đăng |
| Bái tổ 200 lần | Hoàn thành 200 lần bái tổ sư · 200 | 30 XP · 15 Đồng · 3 Bạc · 3 Hoa dâng tổ sư |

### Thành tựu

| Tên | Điều kiện | Thưởng |
| --- | --- | --- |
| Đạt cấp 5 | Bước đầu trên con đường tu luyện · 5 | 30 Đồng · 10 Linh hương |
| Đạt cấp 10 | Con đường tu luyện phía trước · 10 | 50 Đồng · 15 Linh hương · 5 Hoa dâng tổ sư |
| Đạt cấp 15 | Nỗ lực tu luyện · 15 | 70 Đồng · 20 Linh hương · 10 Hoa dâng tổ sư · 5 Nến sáp ong |
| Đạt cấp 30 | Thành tựu đầu tiên · 30 | 100 Đồng · 35 Linh hương · 15 Hoa dâng tổ sư · 10 Nến sáp ong |
| Đạt cấp 50 | Tinh tấn không ngừng · 50 | 150 Đồng · 40 Linh hương · 20 Hoa dâng tổ sư · 20 Nến sáp ong · 10 Đèn hoa đăng |
| 15 ngày tu luyện | Tu luyện 15 ngày liên tục ở chùa An Lạc · 15 | 100 XP · 20 Bạc |
| 1 tháng không ngừng | Tu luyện 30 ngày liên tục ở chùa An Lạc · 30 | 200 XP · 50 Bạc |
| Ngàn phút tĩnh tọa | 1000 phút đả tọa ở chùa An Lạc · 60000 giây | 70 Bạc · 1 Bồ đoàn nhẫn nhục |
| Người gieo bóng râm | Trồng 50 cây · 50 | 20 Bạc · 5 Linh hương · 5 Chậu sen |
| Trăm năm trồng cây | Trồng 200 cây · 200 | 40 Bạc · 5 Cây ngô đồng · 1 Áo hoa sala |
| 5 ngàn lần bái | Bái tổ sư 5000 lần · 5000 | 60 Bạc · 5 Hoa dâng tổ sư · 5 Đèn hoa đăng |
| Vạn lần bái tổ | Bái tổ sư 10000 lần · 10000 | 100 Bạc · 10 Đèn hoa đăng · 1 Đại bào thiên tôn |
| 50 lần thả cá | Câu và thả cá 50 lần · 50 | 100 Đồng · 5 Đèn hoa đăng |
| Trăm lần phóng sanh | Câu và thả cá 100 lần · 100 | 200 Đồng · 10 Bạc |
| Người quét sân chăm chỉ | Quét sân 200 lần · 200 | 200 Đồng · 15 Bạc · 15 Cây tùng |

## Kiểm thử và bằng chứng

| Phạm vi | Kết quả |
| --- | --- |
| Bộ hồi quy Node | 214/214 đạt. Có kiểm tra đường cong XP, tổng thưởng, chuyển đổi hồ sơ đã có, đổi ngày/tuần, ba loại thời lượng, gộp lần ghi và thử lại khi ghi lỗi, quyền nhận thưởng qua kỳ, giao dịch ghi thất bại, quyền quản trị, nhịp bái, quét sân và thả cá. |
| Desktop 1366 px trên Chrome | Mở và chuyển qua 14 nhiệm vụ ngày, 6 nhiệm vụ tuần, 15 thành tựu. Nhận thưởng vào rạp và đọc trạng thái mới qua API. Khung bảng rộng 456 px và nội dung rộng 456 px. |
| Mobile mô phỏng Pixel 7, 412 px trên Chrome | Mở ba thẻ trong rạp, thử nhận thưởng và kiểm tra nội dung dài. Khung bảng và nội dung cùng rộng 394 px. |
| Hai phiên của cùng tài khoản | Hai yêu cầu nhận cùng phần thưởng cho kết quả HTTP 200 và 409. XP chỉ tăng một lần. |
| Khởi động lại máy chủ thử nghiệm | Đăng nhập lại thấy 17 XP, 10 Đồng và hai quyền nhận đã đánh dấu. Yêu cầu nhận lại trả HTTP 409. |
| Linh hương và kho | Kiểm tra 10 XP cơ bản, hiệu ứng hết sau 5 phút, 5,5 XP cho thưởng 5 XP khi đang có hiệu ứng, hoàn tác khi ghi lỗi, nhận cây và quyền sở hữu. Đèn thưởng được đưa vào kho hiện có và được trừ khi gọi luồng sử dụng lễ vật. |
| Hiệu năng | Theo dõi theo sự kiện. Mỗi checkpoint gộp các bộ đếm đến hạn vào một lần ghi và gửi tối đa một bản cập nhật tiến độ cho mỗi tài khoản. Nếu ghi lỗi, hệ thống khôi phục cả tiến độ và mốc thời gian để lần ghi lại tính đúng thời lượng. Chưa benchmark trên điện thoại thật hoặc tải sản xuất. |

[Ảnh Chrome desktop](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/mission-v2/missions-weekly-desktop.png>) · [Ảnh Chrome mobile](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/mission-v2/missions-weekly-mobile.png>) · [Kết quả mobile và yêu cầu đồng thời](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/mission-v2/mobile-results.json>) · [Kiểm tra sau khởi động lại](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/mission-v2/restart-results.json>) · [Nhật ký bộ hồi quy](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/mission-v2/node-tests.log>)

## Tệp thay đổi

- `mission-config.js` và `missions.js` chứa danh mục, luật XP, phân kỳ, tiến độ, quyền nhận thưởng và ràng buộc lần nhận.
- `server.js` lấy sự kiện đã xác thực, ghi thời lượng và cập nhật giao diện của tài khoản. `temple-system.js`, `public/js/temple-rules.js` và `public/js/temple-performance.js` dùng chung thời điểm từng động tác bái và ghi hoàn thành theo hoạt động.
- `shop.js` giữ ví cũ, kiểm giá mới và ghi thưởng vào kho sẵn có. `public/js/temple-shop-ui.js` và `public/js/temple-ui.js` cập nhật kho và điều kiện thành tựu.
- `public/js/mission-ui.js`, `public/js/app.js`, `public/index.html` và `public/style.css` cập nhật thẻ nhiệm vụ, thông báo và hiển thị số dư.
- `tests/missions.test.js`, `tests/shop.test.js`, `tests/temple.test.js`, `tests/temple-part18.test.js` và `tests/temple-part19.test.js` kiểm tra các hợp đồng thay đổi. `README.md` ghi cấu hình giá được phê duyệt và cách giữ dữ liệu Xu.

Các kiểm thử chạy trên hồ sơ thử nghiệm cục bộ, tách khỏi dữ liệu đang sử dụng. Chưa chạy bằng tay một chu kỳ đủ bảy ngày hoặc toàn bộ mốc thành tựu trên thiết bị thật. Chưa có cấu hình chuyển đổi số dư Xu, giá Đồng/Bạc cho nhóm hàng Xu hay khoản cấp Đồng/Bạc thay cho khoản cấp Xu lúc đăng ký.
