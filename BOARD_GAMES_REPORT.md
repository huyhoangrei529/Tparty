# Báo cáo triển khai hệ thống cờ bàn đá — Chùa An Lạc

## 1. Phạm vi và Git

- Bản sao lưu mã nguồn gốc: commit b22ba839e6f5d968f2b69d130e59b41136b1ee67, tag stable-before-board-games. Kho trước đó ở master chưa có commit. Đã kiểm tra danh sách tệp và chỉ stage mã nguồn, tài sản công khai, test, tài liệu; không stage .env, data, node_modules hoặc chỉ mục Graphify.
- Nhánh phát triển: feature/an-lac-board-games. Không merge, không push, không triển khai Render. Tệp trạng thái thật không được sử dụng để chơi thử, fixture dùng kho dữ liệu độc lập.
- [Đặc tả đầy đủ](BOARD_GAMES_SPEC.md), [tiến độ](BOARD_GAMES_PROGRESS.md).
- Baseline: 240/241 test đạt, lỗi có sẵn về chiều cao đèn đá ở tests/temple.test.js:152.

## 2. Kiến trúc và môi trường

Sáu bàn được đặt phía z dương (cùng phía tượng Quan Âm), ngoài hành lang tại x=-42, -33, -24 và z=54, 62. Mỗi bàn có mặt đá vuông 2,2 × 2,2, đỉnh cao 1,12, hai ghế đối diện để chơi, hai ghế khán giả, tâm ghế cách bàn 1,78. Dùng đá/vật liệu có sẵn của chùa. Không đổi vị trí cây, công trình, hành lang hoặc khu vườn. Va chạm đi qua chỉ mục không gian chung trong temple-layout.js. Có sáu mã bàn độc lập.

Hình học đá được instanced chung. Bốn mẫu bàn tĩnh dùng CanvasTexture và vật liệu dùng lại, chỉ bật khi bàn được chọn trò chơi. Thông tin bàn nổi có tên trò, người chơi và thời gian; cập nhật nội dung khi thay đổi. NPC dùng hệ thống nhân vật hiện có. Bàn thực không vẽ quân cờ hoặc nước đi. Mọi thao tác chơi và xem dùng SVG 2D, không cần camera nhìn từ trên xuống, thời gian cập nhật riêng khỏi SVG.

## 3. Luật và AI

| Trò | Luật triển khai | AI |
|---|---|---|
| Cờ vua | chess.js, đi quân hợp lệ, nhập thành, bắt tốt qua đường, phong cấp, chiếu/hết nước, chiếu hết, thế chết phổ biến, quyền hòa 3 lần/50 nước, tự hòa 5 lần/75 nước, xin thua/hết giờ | Stockfish 19 Lite single-threaded WASM, Skill Level 0/7/14/20, ngân sách 120/400/1100/2600 ms |
| Cờ tướng | Cung, sông, chặn chân mã, mắt tượng, pháo, tướng đối mặt, bị chiếu, chiếu hết, hết nước thua, lặp thế, chiếu dai, nhận diện trường hợp đuổi dai cùng quân không được bảo vệ; các biến thể WXF phức tạp chưa được xác minh đầy đủ | KuihuaFish dựa trên Pikafish 2026-09-06 với Fairy-Stockfish NNUE. Dễ depth 2 và MultiPV 3, Trung bình depth 6, Khó/Kiện tướng tìm trong ngân sách 1100/2600 ms |
| Caro | Freestyle 15×15, đen trước, 5 quân trở lên theo hàng/cột/chéo thắng, đầy bảng hòa | Dễ/Trung bình tìm kiếm alpha-beta theo mẫu, nước thắng/chặn, sắp thứ tự, bộ nhớ đệm; Khó/Kiện tướng dùng Rapfi NNUE với ngân sách 1100/2600 ms |
| Cờ vây | 19×19, tự do, bắt quân, cấm tự sát, positional superko, bỏ lượt, hai lượt bỏ chuyển tính điểm theo diện tích, komi 7,5, đánh dấu quân chết và xác nhận hai bên, tiếp tục khi bất đồng | KataGo 1.19 Eigen AVX2, model b6c96-s175395328-d26788732, cấu hình 4/12/32/100 visits theo cấp, giới hạn thời gian, tối đa một thread mỗi engine. KataGo xác định quân chết ở ván với máy |

Máy chủ xác thực tất cả nước đi, kể cả nước AI và gợi ý. Hàng đợi tối đa hai tác vụ tính toán cùng lúc, hủy worker hoặc process khi phiên kết thúc, nước thay đổi hoặc yêu cầu không còn hiệu lực. Khởi động engine có giới hạn thời gian riêng vì tải model. Không đánh giá Elo hoặc trình độ kiện tướng chuyên nghiệp từ các bài kiểm tra hợp lệ. Đã thử 16/16 tổ hợp cấp độ/trò chơi, kết quả đều là nước hợp lệ; Rapfi cũng được kiểm tra ở thế giữa ván. KataGo trả thành công danh sách quân chết với thế đã bỏ lượt hai lần.

Khi thiết bị chủ chỉ chạy bản mã nguồn mà chưa có Rapfi/KataGo, giao diện thông báo cấp Kiện tướng của trò liên quan cần engine, máy chủ cũng từ chối yêu cầu đó. Các cấp thấp hơn có thể dùng bộ tìm kiếm tích hợp. Máy Windows hiện tại đã cài và thử cả hai engine thật.

## 4. Giao diện và chức năng

- Danh sách sáu bàn với trạng thái, đi tới bàn, tham gia lời mời, hướng dẫn Desktop/điện thoại. Nút E hiện chơi/xem/mở lại theo trạng thái gần bàn; thiết bị di động dùng nút tương tác.
- Panel cấu hình tiếng Việt có lựa chọn trò, đấu người/máy, bốn độ khó, bấm hoặc không bấm thời gian, 3/5/10/15/30/60 phút hoặc tùy chỉnh 1–180 phút.
- Bàn cờ vua hình vuông sáng/tối, quân dạng ký tự đồ họa, phong cấp bằng lựa chọn tương tác. Cờ tướng có lưới 9×10, sông và cung, chữ Trung chính xác, font Noto Serif TC subset đóng gói cục bộ. Caro/vây dùng chung quân tròn. Có chỉ báo nước đi gần nhất, nước hợp lệ, chiếu, thắng, điểm, quân chết, gợi ý riêng.
- Panel dùng màu kem/nâu/vàng, viền tròn nhẹ, cấu trúc tương ứng 4 ảnh mẫu. Ảnh mẫu 1–2 chỉ thể hiện danh sách/tóm tắt và hướng dẫn; ảnh 3–4 thể hiện bàn cờ tướng/caro. Không có ảnh cấu hình riêng hoặc cờ vua/vây, nên bố cục của các phần đó được thiết kế cùng ngôn ngữ màu/kiểu nút.
- Mời người chơi qua chat toàn phòng, đặt chỗ trước chuyển chùa, khóa nguyên tử, hết hạn, từ chối khi người chơi đang bận. Kết nối lại trong 60 giây có thể lấy phiên, chỗ ngồi, trạng thái, đồng hồ và lượt gợi ý. Khán giả không gửi nước đi, gợi ý hoặc xin thua; đóng panel vẫn ngồi, E mở lại, Rời bàn giải phóng ghế.
- Phiên được định danh bằng UUID và phiên bản nước cờ, cùng thông tin tài khoản xác thực. Đồng hồ do server tính, hai bên tách riêng, dừng khi kết thúc. Ván mới cần cả hai đồng ý (đấu người). Rời khi chờ tự hủy bàn; rời khi đang chơi ghi thua, đối thủ xem được kết quả.

## 5. Tệp triển khai

Tệp mới:
- board-game-rules.js — luật và cách tính điểm.
- board-game-system.js — phiên, trạng thái, lời mời, quyền, đồng hồ, kết thúc.
- board-game-ai.js — giới hạn tác vụ tìm kiếm, tích hợp Stockfish/Rapfi/KataGo.
- board-game-worker.js — tìm kiếm caro/vây dự phòng ở cấp phù hợp.
- board-game-xiangqi-worker.js — worker NNUE cờ tướng.
- public/js/board-game-layout.js — tọa độ, mã bàn/ghế và tên trò.
- public/js/temple-board-tables.js — hình học bàn/ghế, mẫu mặt bàn, thông tin nổi.
- public/js/board-game-ui.js — giao diện, input SVG, hiển thị người chơi/khán giả.
- public/assets/board-games/xiangqi-characters.ttf và OFL.txt — font subset và giấy phép.
- scripts/setup-board-engines.ps1 — cài engine Windows từ các nguồn đã kiểm tra với checksum.
- tests/board-games.test.js — kiểm thử mới.
- BOARD_GAMES_SPEC.md, BOARD_GAMES_PROGRESS.md, BOARD_GAMES_REPORT.md.

Tệp sửa: server.js, public/index.html, public/style.css, public/js/app.js, public/js/scene3d.js, public/js/temple-layout.js, public/js/temple-scene.js, package.json, package-lock.json, Dockerfile, .gitignore. Dockerfile sao chép đầy đủ các module JS gốc vào ảnh build phát triển; không có thao tác triển khai. Thư mục .board-engines được bỏ qua trong Git.

## 6. Phụ thuộc và giấy phép

- chess.js 1.4.0 (BSD-2-Clause), stockfish 19.0.2 (GPL-3.0), xiaokuihua-engine-xiangqi 1.0.1 (GPL-3.0-or-later, NNUE CC0 theo gói). Được cài bằng npm và khóa trong package-lock.json.
- Rapfi bản 250615, bản AVX2 Windows và weights/config trong gói engine chính thức (GPL; kiểm tra điều khoản weights trong kho networks trước phân phối). KataGo 1.19.0 bản CPU AVX2/FMA, bản Windows, model do KataGo Training cung cấp. Kho mã KataGo MIT; điều khoản model riêng xem nguồn dưới đây.
- Font Noto Serif TC dùng giấy phép SIL OFL kèm file.
- Khi phân phối các engine, giữ giấy phép, thông báo bản quyền, và mã nguồn/bản tham chiếu tương ứng theo điều khoản thực tế. Các engine native và model không được đưa vào Git hay tải cho trình duyệt.

Nguồn kỹ thuật:
- [chess.js license](https://github.com/jhlywa/chess.js/blob/master/LICENSE)
- [Stockfish](https://github.com/official-stockfish/Stockfish), [Stockfish.js](https://github.com/nmrugg/stockfish.js)
- [WXF điều luật cờ tướng](https://www.wxf-xiangqi.org/images/wxf-rules/2018_World_XiangQi_Rules_English2018.pdf)
- [Rapfi](https://github.com/dhbloo/rapfi), [Rapfi networks](https://github.com/dhbloo/rapfi-networks)
- [KataGo](https://github.com/lightvector/KataGo), [KataGo Training](https://katagotraining.org/networks/), [giấy phép mạng neural](https://katagotraining.org/network_license/)
- [Noto Serif TC](https://github.com/google/fonts/tree/main/ofl/notoseriftc)

## 7. Chạy thử

Nhánh feature/an-lac-board-games trên máy hiện tại có đầy đủ mã nguồn/engine. Dùng npm start, đăng nhập tài khoản, Thăm chùa, chọn Cờ bàn đá ở thanh chức năng, đi gần bàn, nhấn E hoặc chạm nút.
Lệnh kiểm thử riêng: node --test tests/board-games.test.js.
Bộ hồi quy: node --test --test-concurrency=2.
Trên Windows mới, npm ci và chạy scripts/setup-board-engines.ps1 trước khi thử cấp Kiện tướng caro/vây. Script dùng đường dẫn .board-engines trong repo và checksum đã xác minh. Trên Linux dùng binary tương thích với CPU, đặt KATAGO_PATH, KATAGO_MODEL, KATAGO_CONFIG và RAPFI_PATH trỏ vào engine/config/weights tương ứng. Không yêu cầu WebAssembly phía browser vì engine chạy máy chủ. Chưa kiểm chứng tải Render, ảnh Docker hoặc trình duyệt Safari thật.

## 8. Nghiệm thu

- Kiểm thử đơn vị: 10/10 test mới đạt, bao gồm 6 bàn active độc lập, luật cơ bản/bắt quân/chiếu hết, ko, chặn trùng lời mời, đồng hồ, gợi ý, khán giả, rematch, hủy worker.
- Hồi quy chạy trên máy với concurrency=2: 250/251 đạt, còn đúng lỗi đèn đá cũ. Các lượt chạy mặc định đồng thời với nhiều tác vụ nặng từng gặp timeout khởi tạo Stockfish/KataGo; bản kiểm thử riêng và hồi quy giới hạn concurrency đã chạy thành công.
- Kiểm thử trình duyệt: hình học đủ 6 bàn, cấu hình, cờ tướng vs AI, caro desktop vs mobile giả lập, cờ vua/vây với máy và đồng hồ. Tách thêm lượt socket để kiểm tra lời mời liên phòng, đặt chỗ nguyên tử, khán giả nhận nước, không được gửi nước, gợi ý riêng, reconnect, kết quả và giải phóng ghế. Lượt trình duyệt riêng cho khán giả xác nhận đóng/mở và rời bàn.
- Đã quan sát ảnh desktop/mobile và kiểm thử cảm ứng bằng Playwright. Lượt bài test 3 trình duyệt 3D đồng thời bị timeout khi tạo tài khoản thứ hai, đã thay bằng bài socket riêng và bài khán giả riêng. Chưa kiểm chứng chuyển phòng bằng thao tác click lời mời từ một giao diện 3D đầy đủ đến giao diện khác trong cùng lượt test; đường đi server và thao tác API đã được xác minh.
- Đo hiệu năng, 6 bàn AI hoạt động, 6 NPC, Chrome trình kết xuất phần mềm: trước tối ưu instancing 52,85 FPS desktop, 19,88 FPS mobile giả lập, trong khoảng 4 giây. Sau tối ưu instancing đá, đo lại 54,89 FPS desktop (220 khung/4,008 s, 749 draw calls, 1.438.409 tam giác) và 53,89 FPS mobile giả lập (216 khung/4,008 s, 642 draw calls, 1.079.073 tam giác); cả hai thấy đủ 6 NPC. Số khung hình chịu ảnh hưởng của tải hệ thống, không suy rộng mức cải thiện này sang thiết bị thật.

## 9. Giới hạn còn lại

- Các trường hợp phức tạp của quy tắc đuổi dai WXF (phân loại quân được bảo vệ và các ngoại lệ quấy rối), quy trình đếm nước tự nhiên và hòa/timeout theo toàn bộ trường hợp đặc biệt FIDE cần bộ test thế cờ chính thức mở rộng. Quy tắc đã triển khai chưa đủ căn cứ để tuyên bố tuân thủ 100% quy trình trọng tài giải đấu.
- Chưa có số liệu Elo hoặc đối chứng bài thế chuyên nghiệp để xác nhận trình độ Kiện tướng. Các công cụ được tích hợp là engine thật, cấp độ dùng cấu hình tìm kiếm khác nhau.
- Chưa kiểm thử thiết bị Android/iOS vật lý, Safari/macOS, Render hoặc tải dài hạn nhiều người/memory profiling. Phải đo lại trước phát hành production.
- Phiên hiện lưu trong bộ nhớ server, hỗ trợ mất kết nối/refresh khi tiến trình vẫn chạy, chưa hỗ trợ phục hồi ván đang chơi sau khi tiến trình server khởi động lại.
- Baseline còn lỗi chiều cao đèn đá ngoài phạm vi.
- Không tuyên bố đã hoàn thành toàn bộ tiêu chí đặc tả khi các hạng mục nêu trên chưa được xác minh.



## 10. Bằng chứng kiểm thử
- [Sáu bàn đang hoạt động](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/six-active-desktop.png>)
- [Cấu hình desktop](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/configuration-desktop.png>)
- [Cờ tướng](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/xiangqi-desktop.png>)
- [Cờ caro mobile](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/gomoku-mobile-after-move.png>)
- [Cờ vua và đồng hồ](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/chess-timed-desktop.png>)
- [Cờ vây và đồng hồ](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/go-timed-desktop.png>)
- [Chế độ khán giả](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/spectator-reopened.png>)
- [Đo hiệu năng sau tối ưu](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/performance.json>)
- [Nhật ký 16 tổ hợp AI và tính quân chết](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/eparty-board-engine-final-all.log>)
- [Nhật ký hồi quy mới nhất](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/eparty-board-acceptance-latest.log>)
- [Kiểm thử qua Socket.IO](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/socket-results.json>)

## 11. Kết quả tiếp tục nghiệm thu – phiên hoàn thiện luật và AI

### Luật thi đấu

| Mục | Kết quả đã kiểm chứng | Phần còn giới hạn |
|---|---|---|
| FIDE lặp thế, 50/75 nước | Yêu cầu hòa trực tiếp và theo nước dự định; 3 lần/50 nước cho phép yêu cầu, 5 lần/75 nước tự động hòa, chiếu hết được ưu tiên; yêu cầu sai thực hiện nước đã khai báo và cộng 2 phút đối phương. | Chưa có chứng nhận toàn bộ quy trình trọng tài giải đấu. |
| FIDE thế chết, hết giờ, xin thua | CHA-Solver 3.0.0 WASM, kiểm tra nhanh trong nước đi và tìm khả năng chiếu hết khi xử kết quả. 25 thế công khai, 50 phân loại hai bên đạt; gồm tốt khóa, khả năng chiếu hết bất đối xứng và quân không đủ. | Bộ giải có thể không quyết định được thế chưa từng biết. Khi mất quá 5 giây xử lý hoặc không có kết luận, thông báo cần trọng tài; không ghi nhận thắng/hòa thiếu căn cứ. |
| WXF chuỗi lặp | Phân loại chiếu dai, đuổi dai, bảo vệ thật/giả, ngoại lệ quân tốt, đổi quân, trách nhiệm cao hơn, nhận dạng cùng mục tiêu. 173/173 kết quả phân loại đối chiếu với bộ thế nghiên cứu; test riêng chu kỳ trực tiếp xác nhận cảnh báo và xử thua hoặc hòa đúng bên. | Đuổi qua nhiều điểm không có chu kỳ hoàn chỉnh chỉ cảnh báo vì cần xét tình huống theo điều khoản trọng tài 17.3.G.IV. Chưa tự động xử phạt mọi trường hợp cần trọng tài. |
| WXF nước tự nhiên | Đếm nước không bắt quân, giới hạn số nước chiếu tính vào bộ đếm mỗi bên, hòa ở 100 nửa nước, reset khi bắt quân; test giới hạn và thế không còn quân tấn công. | Chưa có kiểm chứng toàn bộ các ngoại lệ giải đấu WXF ngoài bộ thế và test hiện có. |

Tài liệu đối chiếu: [FIDE Laws of Chess 2023](https://handbook.fide.com/chapter/E012023), [WXF Rules 2018](https://www.wxf-xiangqi.org/images/wxf-rules/2018_World_XiangQi_Rules_English2018.pdf), [nghiên cứu Tan & Medina](https://arxiv.org/abs/2412.17334), [bộ thế WXF](https://github.com/danieltan1517/orange-xiangqi/blob/master/tests.jai), [CHA-Solver](https://github.com/miguel-ambrona/chasolver), [bộ thế CHA tham chiếu](https://github.com/miguel-ambrona/chasolver/blob/master/tests/positions.txt). Các fixture chứa FEN, nước đi và kết quả thực tế của thế cờ. Mã WASM có source, Cargo.lock và giấy phép đi kèm; SHA-256 `6CB75BA0FA8507B70C30AC23891CC7419149791BD4CCF261417685F1A8E7E56A`. Có thể dựng bằng `cargo build --manifest-path board-rules-native/Cargo.toml --target wasm32-unknown-unknown --release` trên host có Rust và linker phù hợp, rồi sao chép wasm từ thư mục target release vào dist. File dựng sẵn được theo dõi trong Git nên không cần Rust lúc chạy ứng dụng.

### Sức AI theo cấu hình và kết quả thực tế

| Trò | Cấp dễ / trung bình / khó / kiện tướng | Kết quả chiến thuật |
|---|---|---|
| Chess | Stockfish 19 Lite, Skill Level 0/7/14/20, movetime 120/400/1100/2600 ms. Tùy chọn `BOARD_CHESS_FULL_NNUE=1` dùng Stockfish 19 full cho cấp 3. UCI giữ lịch sử nước đi. | Mẫu 4 thế với full cấp 3: 2/4, 3/4, 3/4, 4/4. Chỉ cấp 3 tìm đúng nước chiếu hết 2 nước duy nhất. |
| Xiangqi | KuihuaFish NNUE, mức dễ MultiPV và xác suất chọn phương án thứ hai; mức trung bình giới hạn depth 6, khó/kiện tướng dùng ngân sách 1100/2600 ms; UCI giữ lịch sử. | 1/2, 2/2, 2/2, 2/2 trong hai thế đã hiệu chỉnh, gồm bắt xe và thắng ngay (hết nước là thua theo WXF). Chưa phân tách Hard/GM. |
| Gomoku | Dễ/trung bình tìm minimax chuyên biệt với heuristic đường quân; khó/kiện tướng dùng Rapfi freestyle, giới hạn 1100/2600 ms. | 3/3 cho mọi mức, thắng ngay/phòng thủ/đòn đôi. Chưa phân tách Hard/GM. |
| Go | KataGo b6c96 cho cấp 0–2, 4/12/32 visits giới hạn; cấp 3 ưu tiên b10c128 nếu cài, 160 visits và tối đa 4500 ms. | Bài mục tiêu bắt quân hoặc cứu nhóm cục bộ 0/5 mọi mức; đây là chỉ báo hành vi, các nước đó không nhất thiết tối ưu toàn bàn. Model b10 đạt 2/2 tiêu chí chiến lược khai cuộc. |

KataGo b10 có dữ liệu đấu rating nội bộ của nhà phát triển cao hơn b6, nhưng hệ số đó không phải Elo của ứng dụng. [KataGo networks](https://katagotraining.org/networks/). Bộ thử độc lập về ngân sách: Stockfish full 700 ms mỗi phương án ở một thế trung cuộc cho cp +69/+49/+69/+69 theo cấp; KataGo b10 ở một thế khai cuộc 20 visits/3 giây mỗi phương án sau chỉnh mức 3, cả bốn chọn E17 (điểm dự đoán -1,13, winrate ~44,6%). Trước khi nâng ngân sách mức 3 chọn C15 (-1,35) trong cùng thế. Kết quả có ngẫu nhiên ở các cấp dễ và tính toán theo thời gian. [KataGo Analysis Engine](https://github.com/lightvector/KataGo/blob/master/docs/Analysis_Engine.md).

Đã thực hiện 16 lượt đấu 8 nửa nước, mỗi trò 4 lượt, Easy đối GM và Hard đối GM, đổi màu hai chiều. Tất cả nước trong lượt hoàn tất hợp lệ; chạy Go lần đầu gặp lỗi quá tải khi đồng thời tải/biên dịch, lần chạy riêng 4/4 hoàn tất. Không lượt nào kết thúc trong 8 nửa nước, vì vậy không thể tính tỉ lệ thắng hay Elo. Cần nhiều ván hoàn chỉnh, khai cuộc đa dạng, đối thủ có rating đã hiệu chuẩn và tài nguyên chạy liên tục để chứng minh khoảng cách đáng kể giữa Hard/Grandmaster ở cả bốn trò. Hiện chỉ có bằng chứng khác biệt chiến thuật cờ vua ở tập nhỏ, mô hình cờ vây mạnh hơn theo rating riêng của nhà cung cấp và khác biệt nước đi; tiêu chí cấp Kiện tướng vượt hẳn Hard ở cả bốn trò còn mở.

### Kiểm thử tương thích và tài nguyên

| Hạng mục | Kết quả |
|---|---|
| Hồi quy Node 26 | 260/261 đạt; 1 lỗi nền `the central approach stays open and veranda posts, side rails and tower grounds preserve access` (chiều cao đèn đá như checkpoint cũ). Không sửa ngoài phạm vi. |
| Node 20 (cùng major Docker) | 20/20 bài Board Games, WASM, worker, các luật bổ sung đạt. |
| Edge desktop | Bàn cờ 510×510 CSS px; yêu cầu hòa theo nước dự định sai sau click, nước đi được thực hiện, đối thủ được cộng 2 phút; không lỗi JS. |
| Chrome giả lập Android Pixel 7 | Bàn 365,27×365,27 CSS px vừa viewport; chạm chọn đúng quân/ô, xử lý yêu cầu hòa và đồng hồ đạt, không lỗi JS. |
| Kiểm thử Chrome desktop/mobile trước checkpoint | 6 bàn AI, spectator, mời chéo phòng, reconnect, văn bản chữ Hán, 54,89/53,89 FPS trung bình trong mẫu 4 giây. Kết quả đã lưu, không chạy lại các luồng đã đạt. |
| Sáu bàn cấp 3 thực tế sau thay đổi | 2 Chess, 1 Xiangqi, 1 Gomoku, 2 Go; 6/6 AI trả lời, tất cả ván tiếp tục độc lập; 6/6 giải phóng. Từ 3,257 s tới 14,218 s khi có hàng đợi 2 tác vụ. |
| Tài nguyên | Node RSS 66 → 218 MiB (tiến trình chính gồm worker, chưa tính các tiến trình con); CPU Node 4,765 s trong 14,218 s thực; event-loop p95 33,29 ms, max 110,3 ms; mẫu KataGo khoảng 55 MiB RSS; một tiến trình Stockfish full lúc phân tích đạt 473 MiB RSS, nên full chỉ opt-in. |
| Thiết bị thực | Không có Android/iOS vật lý, macOS hoặc Safari trong môi trường Windows hiện tại; các kết quả mobile ở trên là giả lập trình duyệt Chromium. |

### Render và Linux

- Kiểm tra ELF file Rapfi Linux đã đóng gói xác nhận cần `/lib64/ld-linux-x86-64.so.2`, glibc 2.34, libatomic, libstdc++, libgcc. KataGo Linux archive checksum đã đối chiếu digest release chính thức. Điều này dẫn tới đổi ảnh Docker nhánh phát triển từ Alpine sang Debian bookworm-slim, vẫn Node 20, thêm cài đặt Linux cố định phiên bản/checksum cho Rapfi, KataGo và hai mạng neural. `BOARD_NATIVE_ENGINES=0` cho phép build chỉ với engine JS/WASM và sẽ báo thiếu khi chọn cấp tương ứng cần native. Script kiểm tra x86_64 AVX2, chạy lệnh version và smoke check. Docker copy WASM và giấy phép; `.dockerignore` bỏ thư mục công cụ cài cục bộ/target. Không có thay đổi production hoặc dịch vụ Render.
- Máy hiện tại không có Docker/WSL Linux, vì vậy chỉ kiểm tra cú pháp shell, cấu trúc archive/ELF, checksum và chạy Node 20 trên Windows. Chưa xác nhận image build, glibc runtime, thực thi binary Linux, gói hosting hay kết nối WSS của Render. Nguồn: [KataGo release v1.19.0](https://github.com/lightvector/KataGo/releases/tag/v1.19.0), [Rapfi release](https://github.com/dhbloo/rapfi/releases/tag/250615).
- Checklist môi trường staging được ủy quyền: (1) build Docker x86_64 AVX2, chạy `katago version` và Rapfi START; (2) xác nhận `.board-engines`/models có đủ, kiểm tra WASM bằng Node 20; (3) chạy 6 bàn đồng thời, theo dõi tổng RSS cả tiến trình con, event-loop, CPU và thời gian hàng đợi; giữ Stockfish Lite mặc định khi bộ nhớ hạn chế; (4) kiểm tra Socket.IO/WSS qua HTTPS, reconnect, khán giả và mời từ phòng khác, giữ một instance trong kiến trúc ván in-memory hiện có; (5) kiểm tra iOS Safari và Android Chrome vật lý, Safari macOS, bàn/khán giả, glyph Hán, thao tác chạm, đồng hồ, fullscreen và xoay màn hình; (6) chạy soak test và kiểm tra giải phóng tiến trình AI. Chưa biết cấu hình CPU/RAM Render thực tế; chưa nâng cấp/mua tài nguyên. Kiểm định rating cần máy chuyên chạy engine hoặc thời gian kiểm tra dài hạn, không lấy số liệu giả lập làm rating thực.

### Bằng chứng và tệp thay đổi

- [Yêu cầu hòa trên Android giả lập](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/claim-android-chrome-emulated.png>), [kết quả Edge desktop](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/claim-after-edge-desktop.png>), [log giao diện](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/eparty-board-claim-qa.log>).
- [Log sáu bàn và tài nguyên](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/eparty-board-concurrency-final.jsonl>), [Stockfish reference](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/eparty-board-chess-reference.jsonl>), [KataGo reference](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/eparty-board-go-reference-final.jsonl>).
- Mã: `board-game-rules.js`, `board-game-system.js`, `board-game-ai.js`, `board-game-xiangqi-worker.js`, `board-game-chess-adjudicator.js`, `board-game-chess-adjudication-worker.js`, `public/js/board-game-ui.js`, `board-rules-native/` (Rust/WASM), `Dockerfile`, `.dockerignore`, `.gitignore`, `scripts/setup-board-engines.ps1`, `scripts/setup-board-engines.sh`.
- Kiểm thử: `tests/board-game-repetition.test.js`, hai fixture WXF/FIDE trong `tests/fixtures/`, các script `scripts/evaluate-board-ai.mjs`, `scripts/evaluate-board-matches.mjs`, `scripts/evaluate-board-concurrency.mjs`, `scripts/evaluate-chess-reference.mjs`, `scripts/evaluate-go-reference.mjs`. Checkpoint đầu `1cd812e`; checkpoint tiếp theo lưu trong Git và `BOARD_GAMES_PROGRESS.md`.

### Bổ sung kết quả cuối cùng sau checkpoint `4193070`

- Cờ caro bốn ván hoàn chỉnh với giới hạn 48 nửa nước, đổi màu. Grandmaster thắng Easy hai ván (16 và 19 nửa nước), thắng Hard một và thua Hard một (27 và 33 nửa nước). Cả hai ván Hard/Grandmaster đều do người đi trước thắng. Đây là bằng chứng Grandmaster vượt Easy trong mẫu này, chưa chứng minh vượt Hard đáng kể. [Log kết quả đầy đủ](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/eparty-board-gomoku-matches-48.jsonl>).
- Edge desktop chạy thật trên fixture sau khi tích hợp worker: xác nhận hộp thoại xin thua, kết quả đối thủ thắng đúng, rời bàn, không lỗi JS. [Ảnh kết quả](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/fide-resignation-edge-desktop.png>).
- Bổ sung kiểm thử FIDE đồng thuận hòa sau khi cả hai đã đi quân, yêu cầu còn hiệu lực qua nước của người đề xuất. 11 bài luật đặc biệt đều đạt. Hồi quy cuối Node 26: 261/262 đạt, đúng một lỗi nền đèn đá. [Log hồi quy](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/eparty-board-regression-acceptance.log>).
- Node 20 cuối 21/21 đạt sau bài kiểm thử đồng thuận hòa bổ sung. [Log Node 20](<C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/eparty-board-node20-acceptance.log>).
