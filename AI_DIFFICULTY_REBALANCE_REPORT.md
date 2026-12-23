# Báo cáo hiệu chỉnh độ khó AI – Chùa An Lạc

## 1. Tóm tắt kết quả

Đặc tả được phê duyệt nằm tại [AI_DIFFICULTY_REBALANCE_SPEC.md](AI_DIFFICULTY_REBALANCE_SPEC.md). Báo cáo chẩn đoán ban đầu nằm tại [AI_DIFFICULTY_AUDIT.md](AI_DIFFICULTY_AUDIT.md). Việc hiệu chỉnh áp dụng cho bốn trò, giữ giao thức cấp độ 0–3 và luật hiện có. Các phép đo dưới đây chạy trên máy phát triển Windows. Sức chơi thực tế có thể khác theo tài nguyên triển khai.

Đã thay đổi chính sách chọn nước theo đặc thù từng trò, dùng điểm đánh giá ứng viên ở cờ tướng và cờ vây, bổ sung khả năng dùng Stockfish Full và Pikafish native, điều chỉnh cấu hình Rapfi, tách mạng KataGo theo cấp và hiển thị chẩn đoán engine. Kiểm thử chức năng mục tiêu đạt 27/27, hồi quy đạt 267/268 sau thay đổi Go mục 17. Dữ liệu đối đầu Caro cho thấy hai cặp cấp thấp có khoảng cách thực nghiệm. Các mẫu Chess, Xiangqi và Go cho thấy khác biệt ở một số thế, đồng thời còn nhiều thế chọn cùng nước. Chưa có cơ sở xác nhận các cấp tương đương trình độ con người đã định hoặc Kiện tướng đạt đẳng cấp thi đấu quốc tế.

## 2. Vấn đề gốc và sửa chữa

| Vấn đề chẩn đoán | Thay đổi thực hiện |
|---|---|
| Ánh xạ mức 0–3 vốn đúng | Giữ luồng UI → session → AI, bổ sung thông tin engine thực tế. |
| Go cấp thấp chỉ giảm visits | Analysis JSON, lựa chọn ứng viên có điểm và winrate trong khoảng sai số riêng. |
| Xiangqi Dễ dùng ứng viên thứ hai theo rank | MultiPV cùng iteration, kiểm tra nước hợp lệ, sai số CP hữu hạn, bảo toàn nước mate. |
| Chess ngân sách chung và NNUE Lite | NS riêng theo mức, Skill Level 0/8/17/20; Full ở GM trên Windows đủ RAM hoặc opt-in. |
| Caro mức thấp cùng heuristic cơ bản | Heuristic đường mở/khuyết, độ sâu và chiều rộng riêng; Rapfi strength/depth/hash riêng. |
| Biến môi trường đọc trước khi dotenv khởi tạo | `resolveBoardEngines()` đọc khi cần, test nạp muộn. |
| Fallback thiếu minh bạch | `describeBoardAi()` công bố engine, mạng, chính sách và lý do fallback; UI/session hiển thị thông tin. |
| Ngân sách hàng đợi và đồng hồ | Tính lại thời gian còn lại khi dispatch, giới hạn timeout theo đồng hồ. |

## 3. Thông số trước và sau

Thời gian là ngân sách tìm kiếm (ms), chưa gồm tải mạng hoặc chờ hàng đợi. Các giá trị theo thứ tự Dễ / Trung bình / Khó / Kiện tướng. Nguồn hiện hành `board-game-ai-profiles.js:9–32`; nguồn cũ và thông số kiểm chứng ở báo cáo audit mục 3–7.

| Trò / tham số | Trước | Sau |
|---|---|---|
| Chess movetime | 120 / 400 / 1100 / 2600 | 140 / 450 / 1400 / 3200 |
| Chess Skill Level | 0 / 7 / 14 / 20 | 0 / 8 / 17 / 20 |
| Chess Hash MB | 8 / 8 / 8 / 8 | 8 / 8 / 16 / 32 |
| Xiangqi movetime | 120 / 400 / 1100 / 2600 | 240 / 520 / 1500 / 3500 |
| Xiangqi depth | 2 / 6 / tự do / tự do | 4 / 7 / tự do / tự do |
| Xiangqi MultiPV | 3 / 1 / 1 / 1 | 4 / 3 / 1 / 1 |
| Xiangqi Hash MB | 8 / 8 / 8 / 8 | 8 / 8 / 16 / 32 |
| Gomoku movetime | 120 / 400 / 1100 / 2600 | 140 / 450 / 1450 / 3500 |
| Gomoku search depth nội bộ | 1 / 2 / 3 fallback / 5 fallback | 1 / 3 / 3 fallback / GM cần Rapfi |
| Gomoku candidate width | 5 / 8 / 12 fallback / 18 fallback | 7 / 10 / 12 fallback / GM cần Rapfi |
| Rapfi Hash MB | chưa phân cấp rõ | — / — / 32 / 64 |
| Rapfi strength, max_depth | chưa phân cấp rõ | — / — / 95,99 / 100,200 |
| Go maxTime | 120 / 400 / 1100 / 4500 | 650 / 1000 / 1600 / 5500 |
| Go maxVisits | 4 / 12 / 32 / 160 | 16 / 32 / 48 / 200 |

### 3.1. Engine, mạng neural và giảm sức

| Trò | Dễ | Trung bình | Khó | Kiện tướng |
|---|---|---|---|---|
| Chess | Stockfish 19 Lite NNUE, skill 0 | Lite, skill 8 | Lite, skill 17 | Full NNUE nếu khả dụng và bật, skill 20; Lite có lý do fallback |
| Xiangqi | KuihuaFish `xiangqi-c07e94a5c7cb.nnue` | Cùng mạng | Cùng mạng | Pikafish native 2026-09-06 `pikafish.nnue`, hoặc KuihuaFish nếu native không khả dụng |
| Gomoku | Heuristic và search nội bộ | Heuristic và search sâu hơn | Rapfi `mix9svqfreestyle_bsmix`, strength95 | Rapfi cùng mạng, strength100 |
| Go (cấu hình mục 17–19) | KataGo g170 b6c96-s34290432 analysis | KataGo g170 b6c96-s80559872 analysis | KataGo g170 b10c128-s197428736 genmove | KataGo g170e b15c192-s1305382144 binary trên Windows đủ RAM khi đã cài; g170e b10c128-s1141046784 binary mặc định ở Linux/hosting; tương thích text cũ và fallback có cảnh báo |

Các engine có tùy chọn thread đều dùng một thread. GM sử dụng nước khách quan do engine chọn, không áp dụng lựa chọn ứng viên giảm sức. Stockfish sử dụng Skill Level native (không bật UCI_LimitStrength); mức Elo tối thiểu UCI không được lấy làm Elo của ứng dụng. Rapfi INFO strength và max_depth là tùy chọn giao thức đã kiểm tra với engine. Go giữ Chinese area scoring, komi 7,5, bàn 19×19. Chấm quân chết dùng mức 3 độc lập cấp người chơi.

### 3.2. Chính sách chọn nước và hành vi kỳ vọng

- Chess: engine Skill Level giảm sức theo cơ chế Stockfish. Dễ và Trung bình có thể bỏ qua cơ hội khó hơn, Khó vẫn tìm sâu hơn, GM skill20 dùng tìm kiếm khách quan. Kiểm chứng sức người cần thêm dữ liệu thực chiến.
- Xiangqi: Dễ giới hạn chênh 100 CP, ưu tiên khoảng mất tối thiểu 20 CP nếu có ứng viên; xác suất ưu tiên best 45%. Trung bình tương ứng 45 CP, 8 CP, 72%. Chỉ sử dụng ứng viên từ iteration đã hoàn tất có best khớp, bỏ score bound; giữ best nếu không đủ dữ liệu. CP là thang đánh giá riêng của engine. Khó và GM lấy bestmove.
- Gomoku: Dễ depth1/width7/base7/defense0,88; Trung bình depth3/width10/base9/defense1,12; fallback Khó depth3/width12/base10/defense1,2. Dễ có 30% lựa chọn thay thế giới hạn điểm khi thích hợp, vẫn phát hiện thắng/chặn tức thì. Rapfi Khó/GM dùng tìm kiếm threat và NNUE với cấu hình riêng; GM không giảm sức.
- Go: Dễ giới hạn mất scoreLead 3,5 và winrate 0,12, ưu tiên sai số tối thiểu 0,8, xác suất ưu tiên best 30%, rootPolicyTemperature 1,5, rootFpuReductionMax 0; Trung bình 1,5 / 0,055 / 0,2 / 65% / 1,15 / 0,08. Ứng viên cần ít nhất 2 visits, hợp lệ và không pass ngoại trừ best pass. Sai số giới hạn là theo đánh giá của mạng cơ sở tại thời điểm chọn, không bảo đảm sai số đúng theo đánh giá mạng mạnh hơn. Khó và GM dùng genmove khách quan. Tinh chỉnh root cuối thực hiện sau các phép đo bảng mục 5 và 6, theo [tài liệu Analysis Engine](https://github.com/lightvector/KataGo/blob/master/docs/Analysis_Engine.md).

## 4. Đánh giá chiến thuật

Tập 16 thế × 4 cấp có 64/64 nước hợp lệ, trước tinh chỉnh minLoss cuối, native và lựa chọn Full tự động. Cột lần lượt là Dễ, Trung bình, Khó, Kiện tướng.

| Trò | Đạt yêu cầu cục bộ | Nội dung |
|---|---|---|
| Chess | 3/4, 3/4, 3/4, 4/4 | Mate một nước hai màu, bắt hậu lộ, mate hai nước duy nhất |
| Xiangqi | 2/2 mỗi cấp | Bắt xe lộ, thắng tức thì |
| Gomoku | 3/3 mỗi cấp | Thắng, chặn duy nhất, đòn kép |
| Go | 2/7 mỗi cấp | 2 tiêu chí khai cuộc đạt; 5 tiêu chí bắt/cứu quân cục bộ không phải lúc nào cũng là lựa chọn tối ưu toàn bàn |

Kiểm lại riêng GM sau khi tích hợp Full và native, Chess 4/4, Xiangqi 2/2. Không dùng chỉ tiêu Go cục bộ để khẳng định nước engine là sai chiến thuật khi chưa phân tích mục tiêu toàn bàn. Kết quả này chứng minh năng lực cơ bản và tính hợp lệ, chưa đủ xác nhận trình độ theo bậc.

## 5. Đánh giá chiến lược và chất lượng nước đi

Mỗi hàng sử dụng chung một thế và một bộ tham chiếu cho bốn lựa chọn. Điểm càng cao càng có lợi cho bên đang đi trong chính thế đó. Không so sánh CP giữa các trò, không coi winrate của một nước là tỷ lệ thắng đối đầu.

| Trò / thế | Dễ | Trung bình | Khó | Kiện tướng | Tham chiếu |
|---|---:|---:|---:|---:|---|
| Chess 1 | -96 | -40 | 66 | 66 | Full NNUE, CP, 900 ms/ứng viên |
| Chess 2 | 16 | 13 | 22 | 22 | Như trên |
| Xiangqi 1 | 470 | 567 | 567 | 567 | Pikafish native, CP, 2 s/ứng viên |
| Xiangqi 2 | 73 | 66 | 103 | 103 | Như trên |
| Gomoku 1 | 54 | 54 | 511 | 511 | Rapfi sau nước chọn, trước strength95/100 cuối |
| Gomoku 2 | 1292 | 1292 | 1292 | 1292 | Như trên |
| Go 1 | -1,433 | -1,367 | -1,188 | -1,367 | b10, scoreLead, 36 visits/4 s |
| Go 2 | -0,277 | -0,277 | 0,026 | 0,026 | Như trên |
| Go ván AlphaGo–Ke Jie, ply40 | -2,481 | -2,481 | -2,481 | -2,481 | b10, cả bốn chọn B15 |
| Go ván AlphaGo–Ke Jie, ply140 | -22,986 | -10,252 | -10,252 | -10,252 | b10, L1 / C9 / C9 / C9 |
| Go ván AlphaGo–Ke Jie, ply270 | -2,848 | -2,996 | -2,492 | -2,492 | b10, J13 / L11 / B14 / B14 |

Fixture [tọa độ ván 2017](tests/fixtures/go-alphago-kejie-2017-moves.json) lấy từ [biên bản SGF công khai](https://github.com/akitaonrails/frank_go/blob/main/data/games/famous/2017-alphago-ke-jie-game-1.sgf), toàn bộ 289 nước được phát lại theo luật ứng dụng. Đây là thế cờ từ thực chiến chuyên nghiệp, chưa phải đánh giá đối đầu với kỳ thủ. Thế ply140 cho thấy sự khác biệt thực sự giữa Go Dễ và các cấp còn lại, đồng thời cho thấy sai số theo mạng tham chiếu có thể lớn hơn giới hạn theo mạng cơ sở. Các thế khác có thứ tự không đơn điệu hoặc trùng nước. Không suy ra rank.

## 6. Đối đầu cặp liền kề

Đã chạy 24 lượt khai cuộc 8 ply và 24 lượt trung cuộc 6 ply, đủ các cặp 0–1, 1–2, 2–3 và đổi bên, cả bốn trò. 48/48 đạt số nước quy định, 0 lỗi engine, 48 chưa kết thúc. Lượt khai cuộc Go trước minScoreLoss, lượt trung cuộc dùng Full Chess auto và Xiangqi WASM trước native, Rapfi trước strength95/100 cuối. Đây là kiểm chứng thực thi nhiều cấu hình, không phải kết quả thắng/thua.

Sáu ván Gomoku hoàn chỉnh dùng cấu hình Rapfi cuối cùng, tối đa 48 ply.

| Cặp | Số nước hai ván | Thắng cấp thấp | Thắng cấp cao |
|---|---|---:|---:|
| Dễ–Trung bình | 18 / 9 | 0 | 2 |
| Trung bình–Khó | 24 / 25 | 0 | 2 |
| Khó–Kiện tướng | 29 / 35 | 1 | 1 |

Cả hai ván Khó–Kiện tướng do bên đi đầu thắng. Kết quả này hỗ trợ phân cấp thấp hơn nhưng chưa chứng minh ưu thế GM so với Khó. Các lượt kiểm tra tàn cuộc và bổ sung được ghi ở mục kết quả bổ sung cuối báo cáo.

## 7. Tối ưu Kiện tướng và tài nguyên

Máy Windows phát triển i7-13620H, 10 lõi/16 luồng, 23,67 GiB RAM, khoảng 11,61 GiB trống trước lượt đo. So sánh mỗi tùy chọn trên hai thế, RSS tổng cây process lấy mẫu, CPU là tổng thời gian CPU lấy mẫu tích lũy của process quan sát được, có thể bỏ sót process sống rất ngắn.

| Engine | Peak RSS MiB | CPU lấy mẫu (s) | Tổng elapsed (ms) | Hợp lệ |
|---|---:|---:|---:|---|
| Stockfish Lite | 215,5 | 6,64 | 7792 | 2/2 |
| Stockfish Full | 655,2 | 8,91 | 9679 | 2/2 |
| KuihuaFish WASM | 245,1 | 8,11 | 9032 | 2/2 |
| Pikafish native | 362,2 | 8,94 | 10506 | 2/2 |
| KataGo b10 | 187,2 | 16,39 | 18555 | 2/2 |
| KataGo b15 thử nghiệm | 319,1 | 29,23 | 34472 | 2/2 |

Lượt Xiangqi đầu lỗi do thế thứ hai của script không hợp lệ, đã sửa bằng lịch sử hợp lệ và chạy lại. Full và Lite chọn cùng nước trong hai thế, Full đạt depth20 so với Lite depth18 ở một thế. Native Pikafish cho nước hợp lệ, dùng mạng chính thức. b15 cho nước khác ở một thế, cùng nước ở thế còn lại; chưa chứng minh tốt hơn b10. b15 mất 16,1–17,6 giây/nước, b10 khoảng 8,9–9,1 giây/nước, giữ b10 là cấu hình thực dụng hiện tại. b15 có thể chọn qua `KATAGO_STRONG_MODEL` nếu hạ tầng cho phép.

Full Stockfish và native Pikafish tự động trên Windows khi RAM tổng ≥8 GiB, trống ≥4 GiB, giới hạn process (nếu có) ≥4 GiB. Linux/Render giữ opt-in `BOARD_CHESS_FULL_NNUE=1`, `BOARD_XIANGQI_NATIVE=1`; `0` tắt. Bản native [Pikafish 2026-09-06](https://github.com/official-pikafish/Pikafish/releases/tag/Pikafish-2026-09-06), SHA-256 archive `41952bbfe2520faceb5902c69e6ab4845cc999841d2b49a95cc1be7867a25e5b`, network `7d13d73569a9b571ba0eb20cf1596247bc2a42738967e61afef6482b231e900e`. KataGo b15 thử nghiệm 48.063.827 byte SHA-256 `44f1f1bbb56986bb3787132bd2796ad6cda1739612cc42b02b80d31abb3c48ba`. [KataGo training networks](https://katagotraining.org/networks/). Các file engine cục bộ không được commit.

Human SL đã được thử trực tiếp ở mục 15; do yêu cầu bộ nhớ và khởi tạo lớn, giữ giải pháp thay thế analysis có điểm cho ứng dụng hiện tại. Không thiết lập tablebase ngoài khi chưa có tài nguyên và hỗ trợ UCI phù hợp. Rapfi dùng threat search VCF/VCT sẵn có. [Rapfi giao thức gomocup](https://github.com/dotb1ue/rapfi/blob/master/Rapfi/command/gomocup.cpp).

## 8. Luồng tích hợp, fallback, đồng hồ và kiểm thử

`board-game-ai-profiles.js:37` resolve biến môi trường khi yêu cầu, `:65` mô tả engine; `:110` chọn CP và `:120` chọn Go. `board-game-ai.js:13/42/59/110` dùng Stockfish/Pikafish/KataGo/Rapfi, `:134` hàng đợi tối đa 2, `:174` tạo tác vụ. `board-game-xiangqi-worker.js` kiểm tra iteration; `board-game-xiangqi-uci.js` giữ lịch sử. `board-game-worker.js:10/51/64/88` heuristic, thắng tức thì, candidates và search. `board-game-system.js` truyền `aiProfiles`, `aiInfo`, giữ xử lý timeout, thử lại và luật. `public/js/board-game-ui.js` hiển thị engine/mạng và fallback. Thông tin engine chọn theo khả dụng tại thời điểm tạo tác vụ; thiếu KataGo/Rapfi cấp GM bị từ chối, không tự hạ xuống search nội bộ. Go cấp thấp dùng fallback nội bộ có cảnh báo khi thiếu KataGo, Khó Caro tương tự nếu thiếu Rapfi. Điểm cuối Go yêu cầu KataGo.

Kiểm thử 16/16 tổ hợp engine trả nước hợp lệ. Test cuối `node --test tests/board-ai-profiles.test.js tests/board-games.test.js tests/board-game-repetition.test.js` 26/26. Hồi quy `node --test --test-concurrency=2` 266/267; một lỗi nền ở `tests/temple.test.js:152` chiều cao đèn đá, actual1 expected2; không thuộc phạm vi AI. Các luật FIDE/WXF, Caro freestyle, Go superko/area scoring và tính năng bảng cờ giữ nguyên qua test liên quan.

Edge desktop Chess GM Full, bàn 510×510 px; Chrome Android giả lập Pixel 7 Go Dễ, bàn 365,27×365,27 px. Cả hai tạo bàn, thao tác, rời bàn thành công, không lỗi JS. Fixture Go override tên model `model.txt.gz`, đó là file b6. Thiết bị thật, Safari và Render thực tế chưa kiểm chứng.

Six-table trên máy phát triển, cả 6 bàn GM phản hồi hợp lệ và tiếp tục lượt người chơi, giải phóng 6/6, thời gian tổng 24,735 s, peak RSS cây process 874,4 MiB, CPU lấy mẫu 29,33 s, process cha peak 70 MiB, event-loop p95 143,39 ms, max255,33 ms. Lượt này đồng thời với benchmark khác; số liệu là quan sát thực tế của lượt đo, không phải cam kết hiệu năng hosting.

## 9. Giới hạn trình độ và yêu cầu hạ tầng

| Bậc | Mục tiêu | Trạng thái bằng chứng |
|---|---|---|
| Dễ | Người chơi phổ thông có năng lực | Nước hợp lệ, biết các tác vụ cơ bản; chưa hiệu chuẩn với người chơi thực cả bốn trò. |
| Trung bình | Người có kinh nghiệm vừa | Caro thắng Dễ 2/2, một số thế Chess/Xiangqi/Go tốt hơn; chưa có đối chứng người thật. |
| Khó | Người có nhiều kinh nghiệm | Caro thắng Trung bình 2/2; một số thế tham chiếu cao hơn; chưa có đánh giá người thật đủ lớn. |
| Kiện tướng | Mục tiêu trình độ cạnh tranh quốc tế | Engine/mạng khách quan mạnh hơn khi khả dụng, thử nghiệm hợp lệ; chưa chứng minh trình độ thi đấu quốc tế. |

Để xác nhận trình độ con người, cần tập thế có nhãn chuyên môn, số lượng ván đủ lớn với đối thủ có trình độ đã biết, nhiều khai cuộc và kiểm soát ưu thế bên đi trước. Để xác nhận sức thực tế trên Render cần môi trường thử nghiệm Linux với hạn mức CPU/RAM thực, đo tải có người chơi và thiết bị thật. Chưa có lệnh nâng cấp hosting, chi phí phát sinh hoặc triển khai được cấp phép. Không gán Elo, kyu/dan hoặc danh hiệu thực nghiệm thiếu dữ liệu.

## 10. Tệp liên quan và bằng chứng

- Cấu hình và runtime: `board-game-ai-profiles.js`, `board-game-ai.js`, `board-game-worker.js`, `board-game-xiangqi-worker.js`, `board-game-xiangqi-uci.js`, `board-game-system.js`, `public/js/board-game-ui.js`.
- Kiểm thử và đo: `tests/board-ai-profiles.test.js`, `scripts/evaluate-board-matches.mjs`, `scripts/evaluate-board-rebalance-quality.mjs`, `scripts/evaluate-board-engine-options.mjs`, `scripts/measure-board-ai-resources.ps1`, `tests/fixtures/go-alphago-kejie-2017-moves.json`.
- Báo cáo: `AI_DIFFICULTY_AUDIT.md`, `AI_DIFFICULTY_REBALANCE_SPEC.md`, `BOARD_GAMES_PROGRESS.md`, báo cáo này.
- Nhật ký cục bộ trong `%TEMP%`: `eparty-rebalance-adjacent-initial.jsonl`, `eparty-rebalance-adjacent-mid.jsonl`, `eparty-rebalance-complete-gomoku.jsonl`, `eparty-rebalance-quality*.jsonl`, `eparty-rebalance-res-*.summary.log` và `.stdout.log`, `eparty-rebalance-final-targeted.log`, `eparty-rebalance-final-regression.log`, `eparty-rebalance-browser.log`.
- Checkpoint `0decb41`, `caed779`, `67ca905`, `4a7ebb5`, `7373679`. Nhánh `feature/an-lac-board-games`; cập nhật bổ sung và Git cuối sẽ được ghi khi các lượt kiểm tra đang chạy kết thúc.

## 11. Kết quả bổ sung và hiệu chỉnh cuối

### 11.1. Kiểm tra tàn cuộc và ưu thế bên đi trước

| Trò / cặp | Kết quả bên đi trước cấp thấp | Kết quả bên đi trước cấp cao |
|---|---|---|
| Chess 0–1 | chưa kết thúc 10 ply | chưa kết thúc 10 ply |
| Chess 1–2 | chưa kết thúc 10 ply | chưa kết thúc 10 ply |
| Chess 2–3 | chưa kết thúc 10 ply | GM chiếu hết sau 3 ply |
| Xiangqi 0–1 | chưa kết thúc 10 ply | Medium thắng chiếu hết sau 7 ply |
| Xiangqi 1–2 | chưa kết thúc 10 ply | Hard thắng stalemate-loss sau 3 ply |
| Xiangqi 2–3 | Hard thắng sau 3 ply | GM thắng sau 3 ply |
| Go 0–1 | chưa kết thúc 12 ply | chưa kết thúc 12 ply |
| Go 1–2 | chưa kết thúc 12 ply | chưa kết thúc 12 ply |
| Go 2–3 | chưa kết thúc 12 ply | chưa kết thúc 12 ply |
| Gomoku 2–3 trung cuộc | Hard thắng sau 23 ply | GM thắng sau 25 ply |

Chess bắt đầu tại thế KQK có mate hai nước, Xiangqi tại thế xe+tốt chống tướng, các bên đổi mức đánh tại cùng thế có lợi sẵn cho bên đầu. Đây là thử chuyển hóa ưu thế, không phải ván cân bằng. Go bắt đầu tại ply284 của ván tham chiếu; cả sáu lượt vẫn chơi hợp lệ đến giới hạn, chưa vào scoring. Caro trung cuộc đối chứng vẫn chia 1–1; không đủ bằng chứng về chênh sức Khó–GM. Tổng 74 lượt đấu ngắn/hoàn chỉnh gồm 48 lượt initial/mid, 6 Caro initial, 12 Chess/Xiangqi tàn cuộc, 6 Go cuối ván, 2 Caro mid; 13 ván kết thúc, 61 chưa kết thúc, không có lỗi engine. Các ván bắt đầu trong thế có lợi không được tính điểm Elo hoặc dùng khẳng định tỷ lệ thắng cân bằng. Nhật ký `eparty-rebalance-endgame-*.jsonl`, `eparty-rebalance-complete-go.jsonl`, `eparty-rebalance-complete-gomoku-mid.jsonl`.

### 11.2. Hiệu chỉnh cuối Go

Root candidate exploration được mở rộng có giới hạn và chuyển vào profile tập trung. Probe thực tế với cùng seed và ba thế ván 2017 xác nhận 6/6 nước hợp lệ, engine chấp nhận cả hai tham số. Tại ply140, Dễ chọn C9 thay vì L1 có sai số lớn theo b10; mức Trung bình cũng chọn C9. Tại ply270, Dễ chọn J13, Trung bình K10. Điểm reference lần lượt -2,200/-2,200; -9,585/-9,585; -2,785/-3,365. Trace ở ply270 Dễ có 5 ứng viên từ hai visits trở lên, Medium có 7. Việc mở rộng ứng viên giảm phụ thuộc vào rank và thay thế các nước có sai số cục bộ lớn bằng nước trong giới hạn. Không cho thấy thứ tự điểm đơn điệu trong mẫu nhỏ. Nhật ký `eparty-rebalance-quality-go-calibration.jsonl`.

### 11.3. Đo hiệu năng độc lập, sáu bàn GM

| Windows local | Peak RSS tổng MiB | CPU lấy mẫu s | Tổng phản hồi cuối ms | Event loop p95 / max (ms) | Bàn phản hồi / giải phóng |
|---|---:|---:|---:|---:|---|
| Full/native tự động | 824,4 | 39,00 | 19270 | 86,25 / 167,77 | 6/6, 6/6 |
| Lite/WASM opt-out | 388,6 | 35,78 | 17055 | 73,92 / 126,55 | 6/6, 6/6 |

Chương trình giới hạn hai search đồng thời. Các bàn còn lượt người chơi và đồng hồ riêng; không có lỗi hoặc ván bị hủy. Cấu hình nhẹ giảm bộ nhớ đáng kể, có căn cứ giữ opt-in trên hosting. Hai lượt độc lập `eparty-rebalance-res-isolated.*` và `eparty-rebalance-res-conservative.*`. Node20 chạy test mục tiêu 26/26; đây là kiểm tra tương thích runtime trên Windows, chưa phải môi trường Render.

## 12. Đối chiếu 20 tiêu chí nghiệm thu

| # | Tiêu chí | Kết quả và giới hạn |
|---:|---|---|
| 1 | Dễ tương đương người chơi phổ thông có năng lực | Chưa xác nhận trình độ người thật; các phép kiểm tra hành vi và hợp lệ đã đạt. |
| 2 | Trung bình tương đương người kinh nghiệm vừa | Chưa xác nhận trình độ người thật; Caro thắng Dễ 2/2. |
| 3 | Khó tương đương người chơi giàu kinh nghiệm | Chưa xác nhận trình độ người thật; Caro thắng Medium 2/2, một số điểm tham chiếu tốt hơn. |
| 4 | GM hướng tới elite quốc tế | Đã tối ưu cấu hình khách quan, chưa xác nhận đẳng cấp elite. |
| 5 | Dễ không cố tình chơi vô năng | Đã dùng luật hợp lệ, nhận diện chiến thuật cơ bản, giới hạn sai số ứng viên. Một số thế Go cho thấy cần hiệu chuẩn thêm bằng dữ liệu người chơi. |
| 6 | Medium mạnh hơn Easy có ý nghĩa | Có bằng chứng Caro, Chess 7/12 so với 2/12, Xiangqi 12/16 so với 11/16 với một số thế chưa xác định, Go holdout mất điểm trung bình 1,070 so với 1,795. Mẫu còn hạn chế. |
| 7 | Hard mạnh hơn Medium có ý nghĩa | Có bằng chứng Caro, Chess 10/12 so với 7/12, Xiangqi 13/16 so với 12/16 có thế chưa xác định, Go holdout mất điểm trung bình 0,179 so với 1,070. Mẫu còn hạn chế. |
| 8 | GM dùng cấu hình mạnh nhất thực dụng | Đã so sánh Full/Lite, native/WASM, b10/b15, Rapfi strength100. Giới hạn thực tế Render chưa xác nhận. |
| 9 | GM không cố ý chọn sai | Đạt ở chính sách chọn nước và tham số strength tối đa. |
| 10 | GM ưu tiên kết quả khách quan | Đạt ở thiết lập native engine, genmove và bestmove. |
| 11 | GM tối đa khả năng tính toán thực dụng | Đã tăng tài nguyên và dùng engine/mạng mạnh hơn, chưa chứng minh tối ưu tuyệt đối hoặc trình độ thi đấu. |
| 12 | Nước AI hợp lệ | Đạt trong probe 16 tổ hợp, 64 lượt chiến thuật, các phép so sánh engine và các lượt đối đầu thực hiện. |
| 13 | Giữ luật bốn trò | Test mục tiêu 27/27 sau hiệu chỉnh bổ sung Go, không sửa luật. |
| 14 | Phân cấp được hỗ trợ bởi đánh giá thực tế | Có bằng chứng định lượng qua 80 lượt đối đầu, benchmark Chess/Xiangqi, Gomocup và Go holdout, kể cả một số thế GM vượt cấp Khó. Chưa đủ xác nhận độ chênh thực chiến dài hạn và trình độ kỳ thủ. |
| 15 | Fallback minh bạch | Đạt qua cấu hình, kiểm thử và UI. |
| 16 | Khởi tạo cấu hình chính xác | Đạt test biến môi trường nạp muộn. |
| 17 | Chức năng board game hiện có hoạt động | Mục tiêu 27/27, 2 browser, 6 bàn đồng thời; thiết bị thật và Render còn cần kiểm chứng. |
| 18 | Tài nguyên trong giới hạn chấp nhận | Đạt kiểm tra sáu bàn Windows; giới hạn hosting thực tế chưa được đo. |
| 19 | Không gán Elo/rank thiếu căn cứ | Đạt. |
| 20 | Không deploy/nâng hosting chưa phê duyệt | Đạt. |

## 13. Kết luận triển khai và phần còn cần xác nhận

Các thay đổi AI, kiểm thử có thể thực hiện trực tiếp trên máy phát triển, các thử nghiệm thay thế engine và kiểm tra sáu bàn đã có kết quả. Điều kiện xác nhận cấp độ theo trình độ kỳ thủ thực tế, sức GM so với Hard trên tập ván đủ lớn, và kiểm thử Render/thiết bị thật hiện thiếu nguồn đối chứng hoặc môi trường thực. Các phép thử giới hạn hiện tại không cho phép khẳng định những tiêu chí đó đã đạt. Khuyến nghị dùng kết quả chơi thực tế có kỳ thủ được phân loại để hiệu chỉnh tiếp, thử nghiệm Human SL nếu có hạ tầng đủ và đo trên môi trường staging được cấp phép. Không cần thay đổi luật, cơ chế mạng hay nâng hosting chỉ để kết luận từ mẫu hiện có.


## 14. Checkpoint và Graphify

- Checkpoint triển khai và báo cáo `a079643` trên nhánh `feature/an-lac-board-games`, tiếp theo là commit tài liệu xác nhận này. Graphify `update .` thành công, cập nhật tăng dần 18/316 tệp, 3485 nodes, 10024 edges, 147 communities. `graphify def describeBoardAi` trả `board-game-ai-profiles.js:65` và `graphify def requestBoardMove` trả `board-game-ai.js:174`. Ba file script/test không sinh symbol trong AST extractor; kiểm chứng qua nguồn và chạy test trực tiếp. Chỉ cập nhật đồ thị code, báo cáo Markdown được đọc trực tiếp.
- Kiểm thử cuối sau tinh chỉnh root Go: hồi quy 266/267, lỗi nền `tests/temple.test.js:152`; Node20 26/26, exit 0. Không có thay đổi mã nguồn ngoài phạm vi board games trong các checkpoint. Thay đổi `public/index.html` có sẵn của người dùng được giữ ngoài commit; đồ thị cục bộ vẫn untracked.
- Việc xác nhận đủ tiêu chí sức chơi theo trình độ con người và đẳng cấp quốc tế còn phụ thuộc vào dữ liệu đối chứng kỳ thủ có trình độ đã xác định, số ván đủ lớn và điều kiện runtime thật. Báo cáo không coi các tiêu chí đó đã đạt. Hạng mục Render/thiết bị vật lý cần môi trường thử nghiệm tương ứng. Không merge, push, deploy hay nâng hosting.

## 15. Thử nghiệm mạng Human SL chính thức của KataGo

Thử nghiệm bổ sung nhằm kiểm tra liệu mô hình theo hồ sơ kỳ thủ có thực dụng hơn chính sách giới hạn sai số hiện tại. Dùng KataGo 1.19.0 CPU, mô hình `b18c384nbt-humanv0.bin.gz` chính thức từ [KataGo v1.15.0](https://github.com/lightvector/KataGo/releases/tag/v1.15.0), dung lượng 99.066.230 byte, SHA-256 `637746e44f0efe00ad1245a50aa9bbf0716efe364c43965ead97bd6835d84ab5`. Tệp đặt trong `.board-engines/katago/experimental-humanv0.bin.gz`, không đưa vào commit. Sử dụng hướng dẫn [Human SL Analysis Guide](https://github.com/lightvector/KataGo/blob/master/docs/Analysis_Engine.md#human-sl-analysis-guide) với mô hình đứng độc lập, `maxVisits=1`, `includePolicy=true`, hai hồ sơ thử `rank_10k` và `rank_3k`. Đây là nhãn mô hình thử nghiệm, chưa phải trình độ AI ứng dụng.

| Thế AlphaGo–Ke Jie 2017 | Nước có xác suất cao nhất 10k | Nước có xác suất cao nhất 3k | Total variation giữa hai phân bố |
|---|---|---|---:|
| ply8 | R4, 97,37% | R4, 99,54% | 0,0218 |
| ply40 | B15, 87,13% | B15, 97,32% | 0,1047 |
| ply140 | C9, 62,57% | C9, 76,92% | 0,1461 |

Cả sáu truy vấn thành công, tổng khối lượng xác suất nước được bộ luật xác nhận hợp lệ xấp xỉ 1,0 (sai số dấu phẩy động). Ở ply140, C8/B11 có xác suất 16,96%/11,32% từ hồ sơ 10k, và 11,16%/7,55% từ hồ sơ 3k. Mô hình cho thấy khả năng mô phỏng khác biệt quyết định qua phân bố xác suất, trong khi nước đứng đầu vẫn trùng cả ba thế. Không sử dụng mẫu này làm chứng cứ rank thực tế.

Đo một tiến trình với sáu truy vấn liên tiếp: phản hồi đầu 5268 ms (bao gồm khởi tạo), các phản hồi sau 427–486 ms, tổng 7967 ms, peak RSS cây tiến trình 597,2 MiB, sampled CPU 7,14 s. So với phép đo b10 187,2 MiB ở mục 7, mạng Human SL sử dụng khoảng 3,2 lần RAM (hai phương thức tìm kiếm khác nhau, so sánh mức sử dụng bộ nhớ quan sát). Live AI hiện khởi tạo tiến trình riêng mỗi lượt, nên mức 5,3 s khởi tạo và đỉnh RAM gần 600 MiB ở cấp thấp có tác động đáng kể. Giữ chính sách đang dùng theo giới hạn tài nguyên, không tự chuyển sang Human SL hoặc giữ thêm tiến trình thường trực. Để triển khai Human SL thực dụng trên hosting cần đánh giá worker dùng lại an toàn, bộ nhớ thực tế và đối chứng sức người. Không có thay đổi mã runtime trong thử nghiệm này.

Tái lập bằng `scripts/measure-board-ai-resources.ps1 -Mode human-policy`, dùng `scripts/evaluate-board-go-human-policy.mjs`. Nhật ký `%TEMP%/eparty-rebalance-human-policy.summary.log`, `.stdout.log`, `.stderr.log`. Kiểm tra WSL trên máy phát triển xác nhận chưa cài Linux subsystem; không có Docker CLI. Render và thiết bị thật vẫn cần môi trường được cung cấp.
- Checkpoint probe `de232bc`, Graphify cập nhật 4/317 tệp, 3497 nodes, 10045 edges; `graphify def chooseGoCandidate` tìm đúng `board-game-ai-profiles.js:120`. Script đo đã chạy exit 0, Node/PowerShell kiểm tra cú pháp đạt. Không làm thay đổi runtime đã được hồi quy 266/267 và Node20 26/26 ở checkpoint trước.

## 16. Bộ kiểm tra chiến thuật độc lập mở rộng

### 16.1. Chess – WAC và BT2630

Lấy mẫu cách đều xác định trước khi có kết quả: 8/300 thế WAC đã hiệu đính và 4/30 thế BT2630 từ [Arasan test suites](https://github.com/jdart1/arasan-chess/tree/master/tests). Chạy trực tiếp `requestBoardMove()` với 4 profile ứng dụng, đối chiếu nước SAN trong EPD sang UCI và xác nhận hợp lệ bằng bộ luật. Đây là điểm khớp đáp án lịch sử với ngân sách thực tế của ứng dụng, không phải điểm BT2630 theo quy trình chuẩn 15 phút hoặc Elo đo được.

| Bộ thế | Dễ | Trung bình | Khó | Kiện tướng |
|---|---:|---:|---:|---:|
| WAC | 2/8 | 6/8 | 8/8 | 8/8 |
| BT2630 | 0/4 | 1/4 | 2/4 | 2/4 |
| Tổng khớp | 2/12 | 7/12 | 10/12 | 10/12 |
| Nước hợp lệ | 12/12 | 12/12 | 12/12 | 12/12 |

| ID | Đáp án | Dễ | Trung bình | Khó | Kiện tướng |
|---|---|---|---|---|---|
| WAC.019 | c5c6 | a3c4 | c5c6 | c5c6 | c5c6 |
| WAC.057 | f3f8 | f3f8 | f3f8 | f3f8 | f3f8 |
| WAC.094 | e5e4 | b2b1 | e5e4 | e5e4 | e5e4 |
| WAC.132 | e5e1 | h3g4 | e5e1 | e5e1 | e5e1 |
| WAC.169 | g7h6 | f8f7 | g7f6 | g7h6 | g7h6 |
| WAC.207 | g4g7 | g1f3 | g4g7 | g4g7 | g4g7 |
| WAC.244 | e3c5 | d1d2 | d1d5 | e3c5 | e3c5 |
| WAC.282 | h1h8 | h1h8 | h1h8 | h1h8 | h1h8 |
| BT2630.04 | a2f7 | e1d1 | a2a7 | a2b1 | a2f7 |
| BT2630.12 | e6e4 | f7f8 | b7b5 | e6g4 | e6f5 |
| BT2630.19 | f4f3 | g6g5 | h5g7 | f4f3 | g8g7 |
| BT2630.27 | d6b4 | h2g3 | d6b4 | d6b4 | d6b4 |

Đây là bằng chứng rõ ràng hơn về phân cấp chiến thuật ba bậc đầu của Chess, tuy nhiên Khó/GM cùng tổng điểm và khác nhau ở một số thế. Chỉ đánh giá lại ba thế có tranh chấp Khó/GM bằng Full NNUE skill tối đa, `searchmoves` 6000 ms mỗi ứng viên, không chạy lại benchmark gốc.

| Thế | Điểm đáp án (CP) | Khó | Kiện tướng |
|---|---:|---:|---:|
| BT2630.04 | 70 | -6 | 70 |
| BT2630.12 | 1181 | 721 | 1014 |
| BT2630.19 | 429 | 429 | 346 |
| Tổng mất điểm so với đáp án | — | 536 | 250 |

Trong ba thế này, GM giảm tổng sai số tham chiếu 286 CP so với Khó (khoảng 53,4%). Mức GM tốt hơn ở hai thế và kém ở một thế. Điểm được lấy ở depth18–33 tùy nước, có sai số tìm kiếm và chưa chuẩn hóa theo độ khó thế. Mẫu hỗ trợ phân cấp cả bốn mức trong Chess bằng kết hợp điểm khớp và sai số tham chiếu, chưa phải xác nhận mức chênh sức người chơi. Lệnh tái lập `BOARD_BENCHMARK_REFERENCE_LOG` trỏ tới log gốc rồi chạy script Chess; log kết quả `eparty-rebalance-chess-benchmark-reference.jsonl`, 7/7 ứng viên được đánh giá thành công.

### 16.2. Xiangqi – thế cờ thực chiến có chiếu hết cưỡng bức

Từ [Wukong Xiangqi verified puzzles](https://github.com/maksimKorzh/wukong-xiangqi/blob/main/puzzle_generator/puzzles_verified_sorted.json), lấy cách đều 4 thế trong mỗi nhóm mate 1, 2, 3 và 4. Kiểm tra độc lập bằng cây nước đi hữu hạn của bộ luật server, bên tấn công cần ít nhất một nước thắng và bên phòng thủ cần mọi nước đáp đều cho phép thắng trong số ply còn lại. Giới hạn 20.000 node hoặc 10 s mỗi ứng viên duy nhất; khi vượt giới hạn ghi chưa xác định, không coi là sai. Seed `recognized-xiangqi-v1`. Mọi nước AI hợp lệ.

| Nhóm | Dễ | Trung bình | Khó | Kiện tướng |
|---|---:|---:|---:|---:|
| 1 nước (4 thế) | 4/4 | 4/4 | 4/4 | 4/4 |
| 2 nước (4 thế) | 4/4 | 4/4 | 4/4 | 4/4 |
| 3 nước (4 thế) | 3/4 | 3/4 | 4/4 | 4/4 |
| 4 nước (4 thế), chứng minh thắng | 0/4 | 1/4 | 1/4 | 1/4 |
| 4 nước, chưa xác định | 2 | 3 | 3 | 3 |
| Tổng chứng minh thắng | 11/16 | 12/16 | 13/16 | 13/16 |
| Tổng xác định không ép thắng đúng giới hạn | 3 | 1 | 0 | 0 |
| Tổng hợp lệ | 16/16 | 16/16 | 16/16 | 16/16 |

`puzzle_2555` mate 3: cả Dễ và Trung bình chọn nước không cưỡng bức thắng trong hạn, Khó và GM thành công. `puzzle_2886` mate 4: Dễ chọn 2→19 và bị chứng minh không ép thắng trong hạn; ba cấp cao chọn 22→13, chứng minh thắng. `puzzle_2976`: Dễ chọn 68→87 không ép thắng trong hạn, ba cấp còn lại cùng nước 40→41 nhưng phép chứng minh hết ngân sách. `puzzle_3066` cả bốn cùng chọn 70→66 và chưa xác định; `puzzle_3156` Dễ 86→76, ba cấp cao 83→67, đều chưa xác định. Như vậy có thêm bằng chứng chiến thuật có ý nghĩa giữa các bậc thấp và cao hơn, không suy diễn kết quả chưa xác định. Không có căn cứ xác nhận chênh Khó–GM từ mẫu này.

Kiểm thử bổ sung Chess và Xiangqi cộng 112/112 nước hợp lệ (48+64). Tái lập `scripts/evaluate-board-chess-benchmarks.mjs`, `scripts/evaluate-board-xiangqi-benchmarks.mjs` (lượt riêng `BOARD_XQ_MATE=4`); nhật ký `%TEMP%/eparty-rebalance-chess-benchmarks.jsonl`, `eparty-rebalance-xiangqi-benchmarks.jsonl`, `eparty-rebalance-xiangqi-benchmarks-mate4.jsonl`. Các script kiểm tra cú pháp Node thành công. Không thay đổi runtime.
- Checkpoint `aa98912`, Graphify cập nhật 4/319 tệp, 3512 nodes/10083 edges, truy vấn chessBoardFromFen và verifyForcedWin xác nhận đúng tệp/hàm. Các lượt benchmark mới và reference đã kết thúc với exit 0. Không chạy lại hồi quy runtime vì không sửa runtime.

## 17. Hiệu chỉnh Go bằng ván cờ người thật và mạng riêng theo cấp

### 17.1. Mẫu thực chiến và phương pháp

Ba biên bản công khai OGS do người chơi đưa ra để thảo luận hoặc review, tại các game [46842228](https://online-go.com/game/46842228) (Đen 10k, Trắng 9k), [19898779](https://online-go.com/game/19898779) (7k/6k) và [46889359](https://online-go.com/game/46889359) (4k/3k). Chỉ lưu tọa độ 102 nước đầu và metadata rank/rules/komi cần thiết, không lưu tên người chơi hoặc hội thoại, tại `tests/fixtures/go-amateur-ogs-moves.json`. 306/306 nước phát lại hợp lệ theo luật ứng dụng. Hai ván gốc Japanese 6,5 komi, một Chinese 7,5. Mọi ứng viên AI và nước người thật được đánh giá lại theo cùng luật Chinese 7,5 của ứng dụng, vì vậy mẫu chỉ đánh giá hành vi quyết định trong thế tương ứng, không đo trình độ đối đầu hoặc giữ nguyên bối cảnh luật của hai ván Nhật.

Sáu thế hiệu chỉnh ply20 và ply101 của ba ván, lựa chọn ứng dụng thực tế 4 cấp, seed `amateur-ogs-2026-v1`; đánh giá mỗi nước ứng viên và nước người thật bằng cùng mạng tham chiếu b15, tối đa 80 visits/5 s, một thread, giới hạn ứng viên ở root. Trong một lượt dùng một tiến trình reference tiếp nhận nhiều truy vấn để giảm khởi tạo. Bảng ban đầu dùng profile sau mục 11, trước khi thêm ba model riêng.

| Bậc | Mất điểm trung bình so với ứng viên tốt nhất trong cùng thế | Mất xác suất thắng trung bình | Chọn nước có điểm cao nhất | Điểm trung bình so với nước người thật |
|---|---:|---:|---:|---:|
| Dễ b6 cuối | 0,648 | 0,0210 | 2/6 | +1,828 |
| Trung bình b6 cuối | 0,424 | 0,0061 | 4/6 | +2,052 |
| Khó b6 cuối | 0,567 | 0,0228 | 3/6 | +1,909 |
| Kiện tướng b10 extended | 0,081 | 0,0035 | 4/6 | +2,395 |
| Nước người thật | 2,476 | 0,0521 | 1/6 | 0 |

Điểm Dễ vẫn cao hơn nước của người thật trong mẫu này, và cấp Trung bình/Khó chưa phân cấp theo chỉ số. Đây là lý do tiếp tục điều chỉnh model, thay vì chỉ giảm visits hoặc tăng khả năng cố ý chọn nước kém.

### 17.2. Đối chiếu model giai đoạn huấn luyện và quyết định triển khai

Tải model từ [archive g170 chính thức](https://katagoarchive.org/g170/neuralnets/index.html) và [selfplay history](https://katagoarchive.org/g170/neuralnets/selfplayhistory/index.html), thử bằng chính runtime với override `KATAGO_MODEL` trên sáu thế cố định. Bảng so sánh chênh scoreLead trung bình so với nước người thật trong mỗi lượt cùng reference, bằng điểm, không phải Elo. Reference có biến động giữa lượt; không so sánh chỉ tiêu “bestScore” giữa các nhóm ứng viên khác nhau.

| Thử nghiệm | Kích thước model | Nước hợp lệ | Chênh điểm so với người thật | Quyết định |
|---|---:|---:|---:|---|
| Dễ, b6 s34290432 | 4.974.390 byte | 6/6 | -0,157 | Chọn, gần các nước người thật hơn mẫu b6 ban đầu |
| Trung bình, b6 s80559872 | 4.972.970 byte | 6/6 | +1,869 | Chọn, tách mạng với Dễ, giữ khả năng chiến thuật |
| Trung bình, b6 s55682304 | 4.975.545 byte | 6/6 | +1,605 | Cùng sáu nước với s80559872; ưu tiên mạng được huấn luyện thêm |
| Khó, b10 s197428736 | 11.138.987 byte | 6/6 | +2,560 | Chọn, có nước tốt hơn b6 trên mẫu |

Với Khó mới, cả sáu ứng viên đều đã xuất hiện trong lượt tham chiếu ban đầu, cho phép so sánh sử dụng các điểm chung thay vì lấy chênh giữa tiến trình. Khó mới tăng khoảng 0,320 điểm trung bình so với Khó cũ ở sáu thế. Kiện tướng tốt hơn Khó mới khoảng 0,166 điểm trung bình trên chính các điểm tham chiếu chung. Trung bình mới và Dễ mới có sai số độc lập do tập ứng viên khác; dữ liệu cho thấy hướng điều chỉnh phù hợp, chưa xác nhận rank con người. Đối chứng holdout vị trí mới dùng chính cấu hình runtime được tích hợp.

Model lưu tên chuẩn tại `.board-engines/katago/easy-model.txt.gz`, `medium-model.txt.gz`, `hard-model.bin.gz`, `strong-model.txt.gz`. Mạng b6 cũ vẫn dùng làm cơ sở dự phòng. SHA-256 ba mạng mới lần lượt `bac546fab1dbaffef767cda6aa57755768efea85a4fef0f0457f7551c3819775`, `94ff07189b0e68f4889f5a84c569acb60ec3ccbf79d85391b62bf438caba759a5`, `61bf2a03e3676352c05fb201e6205618cbfb809e53436cc29a549f0721dc3340`. Setup Windows/Linux kiểm tra cả checksum ZIP và model trích ra cho Dễ/Trung bình. Lưu ý lựa chọn model thấp vẫn có thêm chính sách chọn ứng viên theo điểm, b6 và b10 không có hạ tầng GPU bổ sung. Khó dùng mainline b10; GM dùng b10 extended với ngân sách lớn hơn. Tuỳ chỉnh `KATAGO_EASY_MODEL`, `KATAGO_MEDIUM_MODEL`, `KATAGO_HARD_MODEL`; `KATAGO_MODEL` tiếp tục override cả ba khi không có override riêng, duy trì tương thích cấu hình cũ. Model thiếu được ghi fallback công khai. Chấm quân chết luôn dùng model mạnh nhất đã thiết lập, kể cả khi gọi tác vụ với cấp thấp.

Thử nghiệm setup PowerShell trên thư mục engine hiện có và nhánh extract một model trong thư mục tạm thành công, xác minh SHA256 đúng. Git Bash `-n` xác nhận cú pháp shell, chưa chạy Linux thực. Test mục tiêu 27/27 và Node20 27/27, hồi quy 267/268 (lỗi đèn đá nền duy nhất). Nhật ký trong `%TEMP%`: `eparty-rebalance-go-amateur.jsonl`, `eparty-rebalance-go-amateur-early.jsonl`, `eparty-rebalance-go-amateur-intermediate.jsonl`, `eparty-rebalance-go-amateur-medium55.jsonl`, `eparty-rebalance-go-amateur-hard-b10.jsonl`, `eparty-rebalance-go-models-targeted.log`, `eparty-rebalance-go-models-node20.log`, `eparty-rebalance-go-models-regression.log`.

### 17.3. Sáu thế holdout sau tích hợp runtime và kiểm tra đồng thời

Chọn ply40 và ply81 của cùng ba ván (chưa dùng để chọn model), seed `amateur-ogs-holdout-v1`; chạy từ entry point thật, không truyền override model. Cả 24/24 nước AI hợp lệ và diagnostic xác nhận đúng bốn tên mạng tại mục 17.2.

| Bậc | Mất scoreLead trung bình | Mất winrate trung bình | Chọn nước có điểm cao nhất trong tập ứng viên |
|---|---:|---:|---:|
| Dễ | 1,7951 | 0,02790 | 1/6 |
| Trung bình | 1,0698 | 0,02756 | 2/6 |
| Khó | 0,1794 | 0,00432 | 4/6 |
| Kiện tướng | 0,3099 | 0,01230 | 4/6 |
| Người thật | 0,9914 | 0,03442 | 1/6 |

Holdout độc lập với thế hiệu chỉnh cho thấy cả hai cặp thấp có khoảng cách về scoreLead. Khó và Kiện tướng cùng đạt bốn thế điểm cao nhất, Khó nhỉnh hơn trung bình trên sáu thế này, trong khi mẫu hiệu chỉnh cho thấy GM nhỉnh hơn Khó mới. Chưa có căn cứ gọi chênh lệch Khó–GM có ý nghĩa thống kê. Model mới ở Dễ có thể tạo nước kém hơn người thật trong mẫu mà không cần tạo nước ngẫu nhiên hoặc tự thua; Trung bình gần hơn nước người thật về sai số trung bình. Không xem đây là chứng cứ rank cụ thể. Log `eparty-rebalance-go-amateur-holdout.jsonl`.

Chạy sáu bàn Go đồng thời gồm Dễ, Trung bình, Khó, GM, Dễ, Trung bình, cả sáu dùng đúng model, 6/6 phản hồi hợp lệ trong ván còn hoạt động và 6/6 giải phóng. Tổng phản hồi cuối 11.239 ms, peak RSS toàn cây process 263,2 MiB, CPU lấy mẫu 20,19 s, parent RSS peak 68 MiB, event-loop p95 72,55 ms và max119,93 ms. Không dùng Human SL. `eparty-rebalance-res-go-models.summary.log`, `.stdout.log`. Kiểm thử trực tiếp scoring gọi level0 trên bàn đã pass hai lượt vẫn dùng b10 extended, budget5500 và nhận danh sách quân chết hợp lệ (`[]` trong thế thử), log `eparty-rebalance-go-models-scoring.log`.

### 17.4. Kiểm tra chiến thuật Go cuối và đối đầu tàn cuộc sau đổi model

Chạy lại riêng 7 thế chiến thuật Go vì runtime đã đổi mạng: 28/28 nước hợp lệ, mỗi cấp đạt 2/7 tiêu chí cục bộ (hai tiêu chí khai cuộc; năm tiêu chí bắt/cứu quân cục bộ có thể không trùng mục tiêu toàn bàn). Không kết luận rằng 5 nước không khớp là sai chiến thuật đã chứng minh. Log `eparty-rebalance-go-models-tactical.jsonl`.

Mở rộng biên bản OGS 46889359 đến hết 243 nước, gồm hai lượt pass cuối. Tổng fixture Go người thật nay 447/447 nước phát lại hợp lệ. Sáu lượt đối đầu đổi bên dùng vị trí thật sau ply241, giới hạn 10 ply và chấm điểm bằng mạng GM khi hai bên pass. Dễ–Trung bình và Trung bình–Khó đều chưa kết thúc 2/2 lượt. Khó–GM cả hai lượt kết thúc bằng chấm điểm sau 10/8 ply, tỷ số 184–184,5 đều Trắng thắng; GM thắng một, Khó thắng một. 0 lỗi engine. Ưu thế vị trí sẵn và thắng bên Trắng khiến hai lượt không đủ chứng minh cấp GM mạnh hơn Khó. Tổng 80 lượt đối đầu trong các giai đoạn đã báo cáo, 15 kết thúc và 65 chưa kết thúc, không lỗi engine. Log `eparty-rebalance-go-models-adjacent-endgame.jsonl`.

Kiểm tra bổ sung helper trích model của script shell bằng Git Bash với archive local, cả checksum ZIP, checksum tệp tạm và tệp kết quả đều đạt. Đây là kiểm tra logic provisioning shell trên Windows, chưa phải Linux runtime. Checkpoint `fffd908` triển khai model riêng và bộ đánh giá. Các tác vụ kiểm thử mới đã kết thúc. Không merge/push/deploy.

## 18. Đối chứng thực chiến Gomocup và giải đấu Xiangqi

### 18.1. Caro freestyle 15×15 – thế giải Gomocup 2026

Nguồn dữ liệu [w2Tao/gomoku-15x15](https://huggingface.co/datasets/w2Tao/gomoku-15x15), tệp `gomocup15.npz` (2.576.420 byte, SHA256 `688af62cee7c787ba20ff7e72b81ac9ca65279a09ba8505a255b3898f0498a12`) chuyển từ biên bản giải Gomocup 2026 freestyle 15×15. Chọn cố định trước kết quả bằng seed NumPy 20261222, mỗi ply12/24/36 một thế thuộc bên thua và một thế thuộc bên thắng trong ván gốc, từ validation split và game_id khác nhau. Mở rộng thêm ply60/80 tương tự với seed 20261223, chỉ so sánh Khó/GM. Lưu tọa độ trong `tests/fixtures/gomoku-gomocup-2026-sample.json`. Dữ liệu là bitboard theo bên đang đi, vì vậy dựng lại bàn bằng thứ tự đặt xen kẽ hợp lệ, giữ nước cuối của đối phương; thứ tự dựng không phải lịch sử chính xác của ván gốc, nhưng vị trí quân và bên đi giống dữ liệu, luật freestyle không phụ thuộc lịch sử.

Tham chiếu Rapfi strength100, max_depth200, 6000 ms sau ứng viên, đảo dấu về bên đang đi tại thế gốc. `Eval` thường dùng đơn vị riêng của Rapfi; `M` là dự đoán mate/chuỗi thắng của engine. Không cộng số mate với điểm eval. Ban đầu parser chưa nhận ký hiệu `+M5`, đã kiểm tra output protocol, sửa parser và chỉ chạy lại ứng viên có reference null từ log gốc. 32/32 nước AI và 10/10 nước ghi trong biên bản hợp lệ.

| Game ID / ply | Dễ | Trung bình | Khó | Kiện tướng | Nước giải |
|---|---:|---:|---:|---:|---:|
| 10703 / 12 | -488 | -564 | -564 | -564 | -564 |
| 7810 / 12 | thắng tức thì | thắng tức thì | thắng tức thì | thắng tức thì | thắng tức thì |
| 9013 / 24 | -M5 | -M5 | 27 | 27 | -800 |
| 2913 / 24 | 73 | 704 | 639 | 639 | 498 |
| 1129 / 36 | -392 | -392 | -437 | -437 | -437 |
| 70 / 36 | 220 | -1075 | 314 | 314 | 250 |
| 8131 / 60 | — | — | -M21 | -M21 | -M13 |
| 7423 / 60 | — | — | +M10 | +M10 | +M10 |
| 1563 / 80 | — | — | -283 | -101 | -255 |
| 11559 / 80 | — | — | +M8 | +M8 | +M8 |

Ở sáu thế đầu Khó và GM chọn cùng nước cả sáu; Dễ và Trung bình cùng mắc đòn cưỡng bức ở game9013 trong khi cấp cao tránh được. Bốn thế mở rộng cho thấy GM cải thiện 182 đơn vị eval ở game1563, ba thế còn lại cùng đánh giá tham chiếu với Khó. Trace root thật: game8131 depth15 cả hai, -M26; game7423 Khó depth15/27K nodes và GM depth27/103K nodes, đều +M11; game1563 depth13 cả hai nhưng GM chọn nước khác với điểm tham chiếu tốt hơn; game11559 Khó depth15 và GM depth26, đều +M9. Đây là bằng chứng về lựa chọn/khả năng tính toán ở cấp cao hơn nhưng chưa đủ xác nhận độ chênh thi đấu tổng thể. Rapfi release chính thức mới nhất qua API tại thời điểm kiểm tra vẫn là `250615`, cũng là bản đã dùng; [Gomocup 2026](https://gomocup.org/download-gomoku-ai/) liệt kê Rapfi 2025 0.43.01 đứng đầu. Không lấy xếp hạng giải của engine nguyên bản làm xếp hạng AI ứng dụng.

Tái lập `BOARD_QUALITY_GOMOCUP=1` trong `scripts/evaluate-board-rebalance-quality.mjs`; lượt đầu vị trí 0–5, lượt mở rộng `BOARD_QUALITY_POSITIONS=6,7,8,9`, `BOARD_QUALITY_LEVELS=2,3`, `BOARD_AI_TRACE=1`. Log `%TEMP%/eparty-rebalance-gomocup2026-quality.jsonl`, `...-quality-verified.jsonl`, `...-deep.jsonl`. Chế độ `BOARD_GOMOKU_REFERENCE_LOG` chỉ phục hồi mate-formatted reference từ log cũ.

### 18.2. Xiangqi – thế khai cuộc/trung cuộc từ giải đấu lịch sử

Ba biên bản đầu tiên có ít nhất 61 ply tại [Wukong Xiangqi UCI master game sample](https://github.com/maksimKorzh/wukong-xiangqi/blob/main/xqdb/games_pgn/bulk_games_uci.pgn): Zhongli Cup TV fast game Champion 1997, Jiafun Cup National Champion 1997, Chinese National Champion 1991. Mỗi biên bản lấy thế ply21 và ply60, giữ 61 nước đầu. 183/183 nước lịch sử phát lại hợp lệ theo luật WXF hiện có, 24/24 nước AI và 6/6 nước ghi trong biên bản hợp lệ. Tham chiếu Pikafish native 5000 ms `searchmoves` mỗi ứng viên, score CP từ bên đang đi. Đây là chỉ số đánh giá của engine, không phải tỷ lệ thắng hay Elo.

| Thế | Dễ | Trung bình | Khó | Kiện tướng | Nước kỳ thủ |
|---|---:|---:|---:|---:|---:|
| Zhongli ply21 | 37 | 37 | 37 | 37 | 37 |
| Zhongli ply60 | -11 | -11 | -17 | -10 | -11 |
| Jiafun ply21 | -165 | -63 | -27 | -27 | -27 |
| Jiafun ply60 | 35 | 204 | 204 | 204 | 204 |
| Chinese National ply21 | -63 | -36 | -36 | -24 | -36 |
| Chinese National ply60 | 7 | 0 | 4 | 11 | 4 |
| Mất CP trung bình so với ứng viên tốt nhất | 58,50 | 10,00 | 4,33 | 0,00 | 3,33 |
| Chọn nước có điểm cao nhất | 1/6 | 2/6 | 3/6 | 6/6 | 3/6 |

Trong mẫu này CP giảm sai số theo đúng cả bốn cấp, GM chọn mức điểm cao nhất trong tập ứng viên cả sáu thế (bao gồm các nước trùng nhau). Đây là đối chứng chiến lược bổ sung cho bộ mate mục 16, mặc dù reference native cùng họ engine với GM và mẫu nhỏ nên chưa xác nhận tương đương đẳng cấp kỳ thủ quốc tế. Nguồn fixture `tests/fixtures/xiangqi-master-games-sample.json`; lệnh `BOARD_QUALITY_XQ_MASTERS=1` và seed `xiangqi-master-game-v1`; log `%TEMP%/eparty-rebalance-xiangqi-master-quality.jsonl`.

### 18.3. Giữ scoring và fallback mạnh nhất khi thiếu model

Sau khi có b10 mainline Khó, sửa lựa chọn fallback Kiện tướng/scoring để ưu tiên b10 mainline còn khả dụng trước b6 cũ, cập nhật thông báo tên mạng thật. Kiểm tra khả dụng theo model của mỗi mức nên thiếu file cơ sở không làm mất khả năng GM khi model mạnh vẫn tồn tại. Test targeted và Node20 27/27, hồi quy 267/268 lỗi nền như trước. Probe thực tế đặt `KATAGO_STRONG_MODEL` path không tồn tại, scoring gọi level0 tự chọn `g170-b10c128-s197428736-d67404019` và trả danh sách quân chết hợp lệ, log `eparty-rebalance-fallback-scoring.log`. Thay đổi log Rapfi chỉ bật khi `BOARD_AI_TRACE=1`.

## 19. Tối ưu khởi tạo mạng Kiện tướng Go bằng định dạng binary

Tải hai mạng từ [archive g170 Extended Training](https://katagoarchive.org/g170/neuralnets/index.html), b10 binary cùng checkpoint `s1141046784-d204142634` đang dùng dạng text và b15 binary `g170e-b15c192-s1305382144-d335919935`. So sánh trên hai thế cố định của script engine-options với profile GM thực tế; đo các lần chạy tuần tự trên cùng máy.

| Mạng | Peak RSS MiB | CPU lấy mẫu s | Tổng elapsed ms | Nước hai thế | Hợp lệ |
|---|---:|---:|---:|---|---:|
| b10 text hiện có | 184,8 | 18,28 | 20.710 | 42 / 320 | 2/2 |
| b10 binary cùng checkpoint | 184,6 | 12,36 | 14.086 | 42 / 320 | 2/2 |
| b15 binary extended | 317,5 | 16,25 | 18.958 | 42 / 320 | 2/2 |

b10 binary giảm khoảng 32% tổng thời gian quan sát, cùng nước, mức RAM tương đương. Chuyển mặc định sang `strong-model.bin.gz`, dung lượng 11.138.361 byte SHA256 `1a8e05a4ea3fca20dab79410cbb566c760767fcdd2fa0b701cfe259a84cc8b04`. Setup Windows/Linux dùng URL chính thức và checksum, bản text cũ tự nhận diện nếu binary chưa tồn tại, override `KATAGO_STRONG_MODEL` vẫn có hiệu lực. Scoring thực tế với binary mặc định thành công (`dead:[]`, budget5500). Không xoá model text có sẵn. `scripts/evaluate-go-reference.mjs` tham khảo cấu hình đường dẫn chung. b15 binary 36.946.668 byte, SHA256 `b9a6541b4cbe040bbdfdebb488a70324c2640ee771ad5348381208ad7bb20f93b`. Log `%TEMP%/eparty-rebalance-binary-*.summary.log` và `.stdout.log`.

### 19.1. So sánh b10/b15 binary trên sáu thế mới và chọn model local

Sử dụng ply60/91 của ba biên bản OGS, chưa dùng ở các lượt calibration/holdout, cùng profile GM và budget5500. Hai candidate được đánh giá bởi b15 binary với cấu hình tham chiếu cao hơn 150 visits/8s; các ứng viên có 31–42 visits thực tế do CPU/time limit ở các thế được ghi trong log. Cả 12/12 nước engine hợp lệ. B10 và b15 chọn trùng năm thế; tại game46889359 ply91, b10 L13 có scoreLead -3,743 và winrate 0,257, b15 D8 có -2,374 và 0,339, tức tăng 1,369 điểm và 8,14 điểm phần trăm winrate theo reference. Mất scoreLead trung bình so best candidate trong sáu thế b10 0,228, b15 0; b15 không bị reference chấm thấp hơn b10 trong mẫu này. Reference cùng họ model b15 nên đây là bằng chứng hỗ trợ lựa chọn, chưa phải thử nghiệm sức mạnh độc lập quy mô lớn.

B15 binary nhanh hơn b10 text ban đầu trong hai thế benchmark (18.958 so 20.710 ms cho hai nước), dù chậm hơn b10 binary và dùng 317,5 so 184,6 MiB. Do có cải thiện tham chiếu và tài nguyên máy phát triển đủ, cài model `elite-model.bin.gz` trên máy Windows, tự dùng ở GM khi RAM ≥8 GiB, RAM còn trống ≥4 GiB và giới hạn process không thấp hơn 4 GiB. `setup-board-engines.ps1 -InstallEliteGoModel` là hướng dẫn tái cài tùy chọn có kiểm tra checksum. Linux/hosting không tự tải hoặc chọn b15; dùng b10 binary và có thể cấu hình rõ đường dẫn `KATAGO_STRONG_MODEL` nếu hạ tầng sau này cho phép. Khi b15 local không khả dụng, nhận b10 binary/text; khi model mạnh thiếu trong quá trình xử lý, dùng mạng mạnh khả dụng thấp hơn và hiển thị cảnh báo. Chấm điểm trực tiếp trên Windows xác nhận dùng b15, `modelFile=elite-model.bin.gz`, budget5500, trả array quân chết hợp lệ. Người dùng có thể chọn b10 bằng `KATAGO_STRONG_MODEL` trỏ tới `strong-model.bin.gz`.

Lượt tải local b15 sáu bàn Go mixed cùng scoring probe khác, 6/6 phản hồi và 6/6 rời bàn, peak RSS 395,4 MiB, CPU lấy mẫu 25,88 s, phản hồi cuối 14.077 ms, event-loop p95 386,4 ms và max526,65 ms khi có tác vụ song song ngoài benchmark. Kết quả đo độc lập được ghi sau lượt này. Log `eparty-rebalance-go-binary-gm-comparison.jsonl`, `eparty-rebalance-go-elite-local.*`, `eparty-rebalance-go-elite-scoring.log`. Không bật b15 ở hosting hoặc triển khai production.

### 19.2. Kiểm soát tải và tối ưu tạo thông tin bàn cờ

Lượt đo b15 độc lập ban đầu p95 314,57 ms, max492,04 ms. Kiểm tra mã cho thấy `view()` dựng thông tin 16 profile bằng cách resolve lại đường dẫn và dung lượng RAM nhiều lần; riêng mỗi mô tả Go còn resolve lại default chỉ nhằm tra nhãn model. Tối ưu `board-game-system.js` dùng một bộ đường dẫn nhất quán trong mỗi lần tạo view và dùng lại table summaries, `board-game-ai-profiles.js` lưu ánh xạ đường dẫn chuẩn → tên mạng bất biến; vẫn resolve biến môi trường và khả dụng theo thời điểm yêu cầu. Không thay đổi luật hoặc kết quả chọn nước.

| Lượt sáu bàn Go hỗn hợp | Model GM | Peak RSS tổng MiB | Phản hồi cuối ms | CPU cây process s | Event loop p95 / max ms | Bàn phản hồi / giải phóng |
|---|---|---:|---:|---:|---:|---|
| B15 độc lập trước tối ưu view | b15 binary | 395,3 | 13076 | 26,58 | 314,57 / 492,04 | 6/6, 6/6 |
| B15 sau tối ưu view | b15 binary | 395,6 | 14447 | 26,17 | 145,23 / 266,47 | 6/6, 6/6 |
| B10 sau tối ưu view | b10 binary | 274,0 | 3408 | 5,86 | 43,06 / 51,84 | 6/6, 6/6 |

Lượt b10 sau tối ưu có thời gian thấp hơn đáng kể so với các lượt trước, có biến thiên mức tải/cached model trên máy; không coi là tốc độ bảo đảm. Cấu hình b15 local có chi phí CPU, RAM và độ trễ cao hơn, lý do giữ b10 làm mặc định hosting. Log `eparty-rebalance-go-elite-isolated.*`, `eparty-rebalance-go-elite-optimized.*`, `eparty-rebalance-go-b10-optimized.*`. Không thay đổi giới hạn hai tác vụ AI đồng thời.

## 20. Phạm vi xác minh còn thiếu theo quyết định của người dùng

Người dùng đã xác nhận hiện chưa có dữ liệu ván đấu với kỳ thủ đã biết trình độ hoặc môi trường staging được phép kiểm tra, và yêu cầu giữ checkpoint, ghi rõ giới hạn xác minh. Các bài chiến thuật, tham chiếu nước và đối đầu được thực hiện giúp chứng minh sự khác biệt về hành vi và sức chơi tương đối, tuy nhiên chưa đủ khẳng định các mức tương ứng chính xác với năng lực người thật hoặc GM đạt đẳng cấp elite quốc tế. Các lượt đấu ngắn và các thế có lợi thế bên đi trước cũng không phải đối chứng đủ lớn cho mọi cặp Khó–GM. Trình duyệt desktop và Android giả lập đã kiểm tra; thiết bị vật lý/Safari và Linux/Render thực tế chưa có môi trường để kiểm tra. Không tự mở giải đấu lớn, cài hệ thống Linux cần quyền cao, tạo hoặc nâng dịch vụ hosting, hoặc deploy để vượt giới hạn này. Phần triển khai và bằng chứng cục bộ được lưu tại checkpoint cuối, các mục chưa xác minh giữ trạng thái chưa đạt nghiệm thu đầy đủ thay vì gán kết quả không có cơ sở.
- Hồi quy cuối sau tối ưu view và chọn model local: 267/268 (lỗi nền tests/temple.test.js:152); Node20 mục tiêu 27/27. Các kiểm thử và so sánh đã kết thúc. Không có bằng chứng lỗi mới liên quan đến AI trong các lượt chạy. Không sửa public/index.html của người dùng, không merge/push/deploy.
- Checkpoint triển khai cuối `14534ef`, Graphify cập nhật tăng dần 15/323 tệp, 3546 nodes/10146 edges, tra cứu `kataModelForLevel` và `describeBoardAi` tại `board-game-ai-profiles.js:73` và `:90` thành công. Commit xác nhận tài liệu tiếp theo chỉ ghi kết quả kiểm tra. Mọi tiến trình benchmark liên quan đã kết thúc. Nhánh feature/an-lac-board-games; thay đổi public/index.html có sẵn giữ nguyên ngoài commit, graphify-out là dữ liệu cục bộ. Không có triển khai từ xa.
