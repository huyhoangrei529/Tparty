# Báo cáo chẩn đoán độ khó AI – HOMEGROUND PARTY / Chùa An Lạc

## 1. Phạm vi và kết luận

Nhánh đã kiểm tra là `feature/an-lac-board-games`, tại checkpoint triển khai Board Games `e20dceb`. Báo cáo bao gồm Cờ vua quốc tế (Chess), Cờ tướng (Xiangqi), Cờ caro (Gomoku) và Cờ vây (Go), với bốn cấp Dễ, Trung bình, Khó, Kiện tướng.

Cuộc kiểm tra sử dụng đồ thị Graphify hiện có, đọc có mục tiêu mã nguồn, kiểm tra giao thức UCI của các engine đã cài, kiểm thử luồng truyền tham số trong bộ nhớ và đối chiếu các kết quả đánh giá AI đã lưu. Không chạy lại toàn bộ quá trình đánh giá hoặc lập chỉ mục dự án. Không thay đổi mã nguồn, thuật toán, tùy chọn engine, cấu hình triển khai hay dữ liệu của người chơi trong cuộc kiểm tra.

**Nhận xét người chơi về cấp Dễ có cơ sở.** Cả bốn giá trị cấp độ được truyền chính xác tới bộ xử lý AI. Tuy nhiên, giới hạn độ sâu và thời gian tìm kiếm chưa bảo đảm tạo ra khoảng cách sức mạnh phù hợp với người mới. Đặc biệt, Cờ vây và Cờ tướng vẫn sử dụng khả năng đánh giá của mạng neural mạnh ở cấp Dễ. Cờ vua sử dụng mức giảm sức mạnh thấp nhất của Stockfish, còn Cờ caro vẫn chủ động nhận diện nước thắng và nước chặn đòn trong mọi cấp sử dụng bộ tìm kiếm tích hợp.

Không có căn cứ để kết luận rằng tất cả cấp Dễ đều đạt cùng sức mạnh với cấp Khó. Kết quả hiện có cho thấy các cấp khác nhau có thể chọn cùng nước đi tốt trong những thế thử nghiệm, và sự phân cấp chưa được kiểm định đủ rộng. Không có Elo thực tế đã hiệu chuẩn của ứng dụng cho từng cấp.

## 2. Luồng lựa chọn độ khó

### 2.1. Ánh xạ giá trị

| Nhãn giao diện | Giá trị UI | Giá trị lưu trong session | Giá trị truyền tới AI |
|---|---:|---:|---:|
| Dễ – Easy | 0 | 0 | 0 |
| Trung bình – Medium | 1 | 1 | 1 |
| Khó – Hard | 2 | 2 | 2 |
| Kiện tướng – Grandmaster | 3 | 3 | 3 |

### 2.2. Vị trí mã nguồn và chức năng

Các đường dẫn trong báo cáo đều tính từ thư mục gốc `C:/0_CHAMBAI (PHATTRIEN)/eparty-reconstruction`. Số dòng tương ứng với phiên bản mã nguồn đã được kiểm tra.

| Tệp | Dòng / hàm | Nội dung thực tế |
|---|---|---|
| `public/js/board-game-layout.js` | [2](public/js/board-game-layout.js#L2), `BOARD_GAME_LEVELS` | Mảng nhãn `['Dễ','Trung bình','Khó','Kiện tướng']`. |
| `public/js/board-game-ui.js` | [41–69](public/js/board-game-ui.js#L41), `configure()` | Hiển thị cấu hình bàn cờ và chọn cấp độ. |
| `public/js/board-game-ui.js` | [50](public/js/board-game-ui.js#L50) | Mặc định `{game:'chess',mode:'human',level:0,minutes:0}`. |
| `public/js/board-game-ui.js` | [51–59](public/js/board-game-ui.js#L51), `group()` | Nút cấp độ lưu trực tiếp chỉ số số nguyên vào `settings.level`. |
| `public/js/board-game-ui.js` | [17](public/js/board-game-ui.js#L17), `call()` và [66](public/js/board-game-ui.js#L66) | Gửi Socket.IO `board:request`, action `create` cùng `tableId` và `config:settings`. |
| `public/js/board-game-ui.js` | [67](public/js/board-game-ui.js#L67), `update()` | Hiện thông báo thiếu KataGo/Rapfi và vô hiệu hóa bắt đầu ở cấp Kiện tướng khi engine bắt buộc chưa có. |
| `public/js/board-game-ui.js` | [92](public/js/board-game-ui.js#L92), `showMatch()` | Nhãn cấp độ của ván lấy từ `BOARD_GAME_LEVELS[match.level]`. |
| `server.js` | [1638–1660](server.js#L1638), handler `board:request` | Xác thực yêu cầu, kiểm tra người chơi trong chùa, khoảng cách và trạng thái, rồi chuyển cấu hình tới `boardGames.create()`. |
| `server.js` | [1655](server.js#L1655) | Gọi `boardGames.create(member,data.tableId,data.config)`. |
| `board-game-system.js` | [90–103](board-game-system.js#L90), `create()` | Mặc định `level=0`, chấp nhận số nguyên 0–3, lưu `level` vào session và khởi tạo đối thủ AI. |
| `board-game-system.js` | [52–55](board-game-system.js#L52), `start()` | Bắt đầu ván với cấu hình session đang có, đặt lại bàn cờ và đồng hồ. |
| `board-game-system.js` | [56–82](board-game-system.js#L56), `schedule()` | Khi tới lượt AI, sử dụng `s.level` để gọi AI. |
| `board-game-system.js` | [72](board-game-system.js#L72) | `ai(s.board,s.level,s.minutes?s.clocks[1]-(now()-s.turnAt):Infinity)`. |
| `board-game-ai.js` | [124–131](board-game-ai.js#L124), `requestBoardMove()` | Tạo tác vụ có `state`, `level`, `kind`, ngân sách tính toán, rồi đưa vào hàng đợi. |
| `board-game-ai.js` | [96–122](board-game-ai.js#L96), `pump()` | Chọn đúng engine hoặc bộ tìm kiếm dự phòng, tối đa hai tác vụ đồng thời. |

### 2.3. Kiểm thử truyền tham số

Đã sử dụng `createBoardGames()` trong bộ nhớ với hàm AI giả lập ghi nhận tham số nhận được. Kiểm thử tạo ván, xác nhận cấp độ đã lưu, thực hiện nước đầu tiên của người chơi và kiểm tra cấp độ được truyền tới AI. Không khởi động máy chủ sản xuất hay chạy một ván đánh giá sức mạnh mới trong phép thử này.

| Trò chơi | Cấp 0 | Cấp 1 | Cấp 2 | Cấp 3 | Kết quả |
|---|---|---|---|---|---|
| Chess | 0 → 0 → 0 | 1 → 1 → 1 | 2 → 2 → 2 | 3 → 3 → 3 | 4/4 đạt |
| Xiangqi | 0 → 0 → 0 | 1 → 1 → 1 | 2 → 2 → 2 | 3 → 3 → 3 | 4/4 đạt |
| Gomoku | 0 → 0 → 0 | 1 → 1 → 1 | 2 → 2 → 2 | 3 → 3 → 3 | 4/4 đạt |
| Go | 0 → 0 → 0 | 1 → 1 → 1 | 2 → 2 → 2 | 3 → 3 → 3 | 4/4 đạt |

**Tổng cộng 16/16 tổ hợp truyền đúng:** giá trị yêu cầu → giá trị session → tham số AI. Đối chiếu trực tiếp mã UI xác nhận thứ tự nhãn và chỉ số chính xác. Không phát hiện lỗi ánh xạ Dễ thành Khó ở quy trình tạo và chơi ván AI đã kiểm tra.

## 3. Ngân sách tính toán chung

Tại `board-game-ai.js:7`, mã nguồn khai báo:

```javascript
const budgets=[120,400,1100,2600],skills=[0,7,14,20];
```

Tại `requestBoardMove()` (`board-game-ai.js:127–128`), cấp Kiện tướng Cờ vây có ngân sách riêng 4.500 ms khi tính nước đi thông thường. Ngân sách thực tế được giới hạn bằng:

```javascript
const budget=state.game==='go'&&level===3&&kind==='move'?4500:budgets[level];
Math.max(40,Math.min(budget,remaining-100))
```

| Trò chơi | Dễ | Trung bình | Khó | Kiện tướng |
|---|---:|---:|---:|---:|
| Chess | 120 ms | 400 ms | 1.100 ms | 2.600 ms |
| Xiangqi | 120 ms | 400 ms | 1.100 ms | 2.600 ms |
| Gomoku | 120 ms | 400 ms | 1.100 ms | 2.600 ms |
| Go, nước đi thông thường | 120 ms | 400 ms | 1.100 ms | 4.500 ms |

Thời gian trên là ngân sách tìm kiếm, không bao gồm nhất thiết toàn bộ thời gian chờ hàng đợi, khởi tạo tiến trình, tải mạng neural và đồng bộ kết quả. Khi đồng hồ còn rất ít thời gian, các cấp có thể cùng bị giới hạn xuống mức sàn 40 ms. KataGo còn áp dụng mức `maxTime` tối thiểu 0,1 giây. Điều này có thể thu hẹp khác biệt sức mạnh ở giai đoạn gần hết giờ.

`pump()` giới hạn hai tác vụ đồng thời (`board-game-ai.js:97`). Timeout thực thi nước đi là ngân sách cộng 15.000 ms (`board-game-ai.js:106`). Hết thời gian này, lỗi khởi tạo hoặc kết quả không hợp lệ dẫn tới kết quả rỗng để hệ thống xử lý. `board-game-system.js:74–80` thử lại cùng cấp độ, chờ 250 ms giữa các lần; sau ba lỗi kết thúc với kết quả `engine-error`. Không tự nâng cấp độ khi thử lại.

## 4. Cờ vua quốc tế – International Chess

### 4.1. Cấu hình thực tế

Engine là Stockfish 19 Lite WASM. Cài đặt phụ thuộc trong `package.json:21` là `stockfish: ^19.0.2`. Hàm `stockfish()` nằm tại `board-game-ai.js:19–44`.

| Thông số | Dễ | Trung bình | Khó | Kiện tướng |
|---|---:|---:|---:|---:|
| Engine mặc định | Stockfish 19 Lite | Stockfish 19 Lite | Stockfish 19 Lite | Stockfish 19 Lite |
| Skill Level | 0 | 7 | 14 | 20 |
| UCI `movetime` tối đa | 120 ms | 400 ms | 1.100 ms | 2.600 ms |
| Hash | 8 MB | 8 MB | 8 MB | 8 MB |
| Thread | 1 | 1 | 1 | 1 |
| `UCI_LimitStrength` được ứng dụng bật | Không | Không | Không | Không |
| Full NNUE | Không | Không | Không | Có nếu `BOARD_CHESS_FULL_NNUE=1` |

Các vị trí quan trọng:

- `board-game-ai.js:7` – array `skills` và `budgets`.
- `board-game-ai.js:20–22` – chọn `stockfish-19-lite-single.js` hoặc `stockfish-19-single.js` cho cấp 3 khi bật điều kiện Full NNUE, chạy tiến trình Node con.
- `board-game-ai.js:29–30` – gửi `setoption name Hash value 8` và `setoption name Skill Level value ...` tại `uciok`.
- `board-game-ai.js:33–35` – tạo `position fen` từ FEN ban đầu và toàn bộ nước đi, gửi `go movetime`.
- `board-game-ai.js:36–38` – nhận `bestmove`, chuyển tọa độ UCI sang chỉ số ô và xử lý phong cấp nếu có.

### 4.2. Kiểm tra engine thực tế

Đã gửi lệnh đọc khả năng `uci` tới engine đã cài và chỉ đọc thông tin các tùy chọn. Phép thử không thay đổi tùy chọn engine.

| Tùy chọn engine | Giá trị báo về |
|---|---|
| ID | `Stockfish 19 Lite WASM` |
| Threads | mặc định 1, min 1, max 1 |
| Hash | mặc định 16, min 1, max 33554432 |
| MultiPV | mặc định 1, min 1, max 256 |
| Skill Level | mặc định 20, min 0, max 20 |
| UCI_LimitStrength | mặc định `false` |
| UCI_Elo | mặc định 1320, min 1320, max 3190 |

Ứng dụng thực sự gửi `Skill Level`, vì vậy có cơ chế giới hạn sức mạnh Stockfish. `UCI_Elo` chỉ có hiệu lực khi bật `UCI_LimitStrength`; mã hiện tại không bật chế độ đó. Khoảng Elo nội bộ 1320–3190 phản ánh thang hiệu chỉnh của engine, chưa phải Elo đã đo được trong điều kiện phần cứng và ngân sách tính toán của ứng dụng.

Stockfish sử dụng nhiều nước ứng viên và thiên lệch ngẫu nhiên theo cấp kỹ năng để tạo ra nước yếu hơn có kiểm soát. Vì thế, cấp thấp vẫn tận dụng được khả năng đánh giá thế cờ mạnh của engine. Xem [Stockfish FAQ – Skill Level / UCI_Elo](https://official-stockfish.github.io/docs/stockfish-wiki/Stockfish-FAQ.html) và [mã nguồn cấu trúc Skill](https://github.com/official-stockfish/Stockfish/blob/master/src/search.h).

### 4.3. Bằng chứng sức chơi đã ghi nhận

| Thử nghiệm | Dễ | Trung bình | Khó | Kiện tướng |
|---|---:|---:|---:|---:|
| 4 thế chiến thuật, chỉ cấp 3 sử dụng Full NNUE | 2/4 | 3/4 | 3/4 | 4/4 |
| Đối chứng một thế trung cuộc bằng Stockfish Full, centipawn | +69 | +49 | +69 | +69 |
| Nước chọn trong thế trung cuộc | `f3d4` | `d1d4` | `f3d4` | `f3d4` |

Trong bài chiến thuật, chỉ Kiện tướng sử dụng Full NNUE tìm đúng nước chiếu hết hai nước duy nhất. Tuy nhiên, ở thế trung cuộc, Dễ chọn cùng nước với Khó và Kiện tướng.

Nguồn bằng chứng đã lưu là `eparty-board-ai-chess-full.jsonl`, `eparty-board-chess-reference.jsonl`, phần **Sức AI theo cấu hình và kết quả thực tế** của [BOARD_GAMES_REPORT.md](BOARD_GAMES_REPORT.md). Các kết quả này được sử dụng lại, không chạy lại trong cuộc audit.

### 4.4. Chẩn đoán và đề xuất

- **Vấn đề:** dùng Skill Level 0 là mức giảm sức mạnh thấp nhất của engine hiện tại nhưng không chứng minh được phù hợp với người mới hoàn toàn. Lượng sai sót chiến thuật còn có thể quá nhỏ đối với nhóm người dùng học cờ.
- **Vấn đề:** khi cấp 3 không bật Full NNUE, cả bốn cấp vẫn dùng cùng engine Lite; khác biệt chủ yếu nằm ở Skill Level và ngân sách thời gian. Full NNUE là tùy chọn và phải được hiển thị minh bạch trong kết quả đánh giá.
- **Đề xuất:** hiệu chỉnh cấp Dễ theo khả năng chơi của người mới, kết hợp cơ chế giảm sức mạnh Stockfish với lựa chọn nước hợp lệ theo sai số đánh giá được kiểm soát. Nếu mức UCI tối thiểu vẫn quá mạnh, bổ sung thuật toán chọn nước yếu hơn có chủ đích. Không gán Elo dưới mức engine hỗ trợ hoặc Elo thực tế nếu chưa được kiểm định.
- **Đề xuất:** giữ engine mạnh và đánh giá đầy đủ cho cấp cao; kiểm chứng mỗi cấp bằng phân bố sai số so với engine tham chiếu, khả năng nhận ra chiến thuật, và ván đổi màu.

## 5. Cờ tướng – Xiangqi

### 5.1. Cấu hình thực tế

Tất cả cấp độ sử dụng KuihuaFish NNUE, dựa trên Pikafish. `package.json:23` khai báo `xiaokuihua-engine-xiangqi: ^1.0.1`. Worker tương ứng là `board-game-xiangqi-worker.js`.

| Thông số | Dễ | Trung bình | Khó | Kiện tướng |
|---|---:|---:|---:|---:|
| Engine / mạng | KuihuaFish NNUE | KuihuaFish NNUE | KuihuaFish NNUE | KuihuaFish NNUE |
| Giới hạn độ sâu | 2 | 6 | Không đặt riêng | Không đặt riêng |
| MultiPV | 3 | 1 | 1 | 1 |
| Hash | 8 MB | 8 MB | 8 MB | 8 MB |
| `movetime` tối đa | 120 ms | 400 ms | 1.100 ms | 2.600 ms |
| Xác suất thử chọn phương án thứ hai | 25% nếu tồn tại | 0% | 0% | 0% |

Các vị trí quan trọng:

- `board-game-xiangqi-worker.js:6–8` – tải thư viện engine và nhận `state`, `level`, `budget`.
- `board-game-xiangqi-worker.js:25–26` – tải engine, giải nén mạng `xiangqi-c07e94a5c7cb.nnue` vào hệ thống tệp ảo của WebAssembly.
- `board-game-xiangqi-worker.js:29–33` – đặt EvalFile, Hash và MultiPV theo cấp độ.
- `board-game-xiangqi-worker.js:34–39` – dựng FEN/chuỗi nước đi, đặt `go depth 2 movetime ...`, `go depth 6 movetime ...` hoặc `go movetime ...`.
- `board-game-xiangqi-worker.js:40–42` – lưu ứng viên MultiPV theo thứ hạng từ thông tin engine.
- `board-game-xiangqi-worker.js:44–46` – chọn nước đi và trả kết quả khi `applyBoardMove()` xác nhận hợp lệ.

### 5.2. Kiểm tra UCI thực tế

Lệnh `uci` không thiết lập thông số và trả các giá trị sau.

| Tùy chọn | Giá trị engine báo về |
|---|---|
| ID | `KuihuaFish dev-20261210-nogit (modified Pikafish-2026-09-06, Fairy-Stockfish xiangqi NNUE)` |
| Threads | mặc định 1, min 1, max 1024 |
| Hash | mặc định 16, min 1, max 33554432 |
| MultiPV | mặc định 1, min 1, max 128 |
| Skill Level / UCI_LimitStrength / UCI_Elo | Engine hiện tại không công bố các tùy chọn này trong kết quả `uci` đã đọc |

### 5.3. Vấn đề trong chọn nước cấp Dễ

Tại `board-game-xiangqi-worker.js:44`:

```javascript
const raw=level===0&&Math.random()<.25&&alternatives.has(2)
  ? alternatives.get(2)
  : line.split(' ')[1];
```

- Về mặt xác suất, cấp Dễ chọn `bestmove` với xác suất ít nhất khoảng 75%; 25% còn lại có thể chọn ứng viên MultiPV thứ hai khi ứng viên này tồn tại.
- Ứng viên thứ ba được yêu cầu từ engine (`MultiPV=3`) nhưng thuật toán chọn nước hiện tại không sử dụng nó.
- Phương án thứ hai có thể chỉ kém rất ít so với nước tốt nhất. Mã không sử dụng chênh lệch điểm đánh giá để xác định một mức sai sót phù hợp với trình độ người chơi.
- Cùng mạng đánh giá NNUE được sử dụng ở cấp sâu 2 và các cấp cao. Giảm độ sâu không loại bỏ khả năng nhận diện ưu thế chiến thuật đã nằm trong mạng.
- Ứng viên MultiPV được lưu theo thứ hạng, không kèm kiểm tra bắt buộc các thứ hạng thuộc cùng một lần hoàn thành độ sâu. Đây là điểm cần làm chắc chắn hơn khi phân tích bị dừng sớm; chưa có bằng chứng đây là nguyên nhân trực tiếp của hiện tượng cấp Dễ chơi mạnh.

### 5.4. Bằng chứng sức chơi đã lưu

Hai thế chiến thuật hợp lệ đã được diễn giải lại theo kết quả Cờ tướng thực tế, trong đó hết nước hợp lệ là thua theo WXF.

| Cấp | Kết quả sau hiệu chỉnh tiêu chí thắng ngay |
|---|---:|
| Dễ | 1/2 |
| Trung bình | 2/2 |
| Khó | 2/2 |
| Kiện tướng | 2/2 |

Log gốc `eparty-board-ai-xiangqi-valid.jsonl` ghi 0/2, 1/2, 1/2, 1/2 vì tiêu chí một thế ban đầu chỉ chấp nhận `checkmate`. Phát lại bốn nước đã ghi nhận cho thấy tất cả các cấp đều đánh thắng ngay theo `stalemate-loss`. Phân loại hiệu chỉnh trên phản ánh quy tắc WXF của trò chơi; không phải một lượt đánh giá AI mới.

Có dữ liệu về khác biệt Dễ so với các cấp cao trong tập nhỏ, nhưng chưa đủ để tách Trung bình, Khó và Kiện tướng rõ ràng.

### 5.5. Đề xuất

- Tách cơ chế giảm sức mạnh cấp Dễ khỏi việc chỉ đặt độ sâu thấp và chọn ngẫu nhiên nước tốt thứ hai.
- Sử dụng tập ứng viên hợp lệ, điểm đánh giá và khoảng sai số theo cấp độ. Cho phép cấp thấp bỏ sót một số cơ hội bắt quân, phòng thủ hoặc triển khai chiến thuật có kiểm soát; vẫn phải tuân thủ quy tắc Cờ tướng.
- Lưu ứng viên và điểm số từ cùng một chu kỳ tìm kiếm để tránh sử dụng thứ hạng cũ khi search dừng sớm.
- Đối với cấp cao, kiểm chứng riêng tác động của thời gian tìm kiếm, chất lượng mạng NNUE và ván đối đầu; không coi tăng `movetime` đơn thuần là bằng chứng Kiện tướng mạnh hơn đáng kể.

**Đánh giá:** Cấp Dễ chưa được thiết kế đầy đủ cho người mới học Cờ tướng. Đây là một trong các vấn đề nên ưu tiên hiệu chỉnh.

## 6. Cờ caro – Gomoku

### 6.1. Cấu hình khi Rapfi khả dụng

| Thông số | Dễ | Trung bình | Khó | Kiện tướng |
|---|---|---|---|---|
| Engine | Minimax tích hợp | Minimax tích hợp | Rapfi NNUE | Rapfi NNUE |
| Độ sâu tối đa của bộ tìm kiếm tích hợp | 1 | 2 | Không áp dụng | Không áp dụng |
| Số ứng viên giữ lại của bộ tìm kiếm tích hợp | 5 | 8 | Theo engine | Theo engine |
| Thời gian tối đa | 120 ms | 400 ms | 1.100 ms | 2.600 ms |
| Xác suất thử chọn ứng viên thứ hai | 25% khi có >1 ứng viên | Không có cơ chế này | Theo engine | Theo engine |

### 6.2. Thuật toán Dễ và Trung bình

`board-game-worker.js` là bộ tìm kiếm tích hợp; các hàm liên quan gồm:

| Dòng | Hàm / biến | Hành vi thực tế |
|---|---|---|
| [4–7](board-game-worker.js#L4) | `deadline`, `root`, `stop()` | Giới hạn tính toán theo ngân sách từ tác vụ. |
| [8–25](board-game-worker.js#L8) | `evaluate()` | Đánh giá thắng/thua và các chuỗi quân liên tiếp trên bốn hướng. |
| [22](board-game-worker.js#L22) | Heuristic | Điểm `Math.pow(9,n)` nhân 3 nếu chuỗi mở hai đầu, nhân 1 nếu mở một đầu; chuỗi đóng cả hai đầu được 0. |
| [35–46](board-game-worker.js#L35) | `gomokuWin()` | Phát hiện nước tạo từ 5 quân liên tiếp trở lên. |
| [48–57](board-game-worker.js#L48) | `candidates()` | Lọc ô nằm trong khoảng hai ô quanh quân đã có; bàn trống chọn ô giữa chỉ số 112. |
| [58–60](board-game-worker.js#L58) | `candidates()` | Nếu có nước thắng ngay, chỉ xét nước thắng. Nếu không, phát hiện ô thắng ngay của đối thủ và chỉ xét các ô chặn đó nếu tồn tại. |
| [63–69](board-game-worker.js#L63) | `candidates()` | Thử nước hợp lệ, tính điểm, sắp xếp theo bên đang đi và cắt số ứng viên. |
| [71–83](board-game-worker.js#L71) | `search()` | Minimax alpha-beta, có bộ nhớ đệm cho Gomoku, giới hạn thời gian. |
| [85–98](board-game-worker.js#L85) | `widths`, `depths`, chọn nước | `widths=[5,8,12,18]`, `depths=[1,2,3,5]`; ứng viên tốt nhất mặc định, cấp 0 có 25% thử chọn ứng viên thứ hai; các cấp cao tìm sâu hơn nếu đủ thời gian. |

Mặc dù cấp Dễ chỉ đánh giá ở độ sâu 1, thuật toán lọc nước thắng và nước chặn được áp dụng giống các cấp khác sử dụng worker này. Người chơi mới có thể thấy AI liên tục chặn đúng các đường bốn quân và tận dụng ngay cơ hội thắng. Khi chỉ tồn tại một ứng viên thắng hoặc chặn, cơ chế ngẫu nhiên không tạo ra khác biệt.

### 6.3. Thuật toán Khó và Kiện tướng

Hàm `rapfi()` trong `board-game-ai.js:74–95` chạy engine Rapfi native. `pump()` tại dòng 115 sử dụng Rapfi cho cấp 2 trở lên khi engine và cấu hình khả dụng.

| Tùy chọn GOMOCUP/Piskvork | Khó | Kiện tướng |
|---|---|---|
| `START` | 15 | 15 |
| `INFO rule` | 0 (freestyle) | 0 (freestyle) |
| `INFO timeout_turn` | 1.100 ms | 2.600 ms |
| `INFO timeout_match` | 180000 ms | 180000 ms |
| `INFO time_left` | 180000 ms | 180000 ms |
| `INFO max_memory` | 33554432 byte (32 MiB) | 33554432 byte (32 MiB) |
| Thread mặc định từ config | 1 | 1 |
| Evaluator | `mix9svq` | `mix9svq` |
| Mạng freestyle | `mix9svqfreestyle_bsmix.bin.lz4` | `mix9svqfreestyle_bsmix.bin.lz4` |
| Độ sâu tối đa config | 99 | 99 |
| Database tự bật | `false` | `false` |

Nguồn cấu hình cục bộ đã kiểm tra là `.board-engines/rapfi/config.toml:13`, `:37–51`, `:70`, `:94`. Cấu hình giao thức nằm ở `board-game-ai.js:82–87`; kiểm tra kết quả và tính hợp lệ ở `:88–90`. Phiên bản Rapfi đã cài dựa trên release `250615`, theo `scripts/setup-board-engines.ps1:41` và `scripts/setup-board-engines.sh:42`.

Hàm `rapfi()` không thực hiện nhánh giảm sức mạnh riêng theo `level`. Giữa Hard và Grandmaster, sự khác biệt được ứng dụng truyền vào chủ yếu là ngân sách `timeout_turn`.

### 6.4. Đối chiếu kết quả trước đây

| Bài chiến thuật | Dễ | Trung bình | Khó | Kiện tướng |
|---|---:|---:|---:|---:|
| Thắng ngay, phòng thủ, đòn đôi | 3/3 | 3/3 | 3/3 | 3/3 |

Kết quả bốn ván đã kết thúc, giới hạn 48 nửa nước, có đổi màu:

| Cấp bên đi trước | Cấp bên đi sau | Cấp thắng | Số nửa nước | Thời gian chạy đã ghi nhận |
|---|---|---|---:|---:|
| Dễ | Kiện tướng | Kiện tướng | 16 | 21.596 ms |
| Kiện tướng | Dễ | Kiện tướng | 19 | 20.382 ms |
| Khó | Kiện tướng | Khó | 33 | 62.287 ms |
| Kiện tướng | Khó | Kiện tướng | 27 | 54.601 ms |

Kiện tướng thắng Dễ 2/2 và chia kết quả với Khó 1/2. Hai ván Khó–Kiện tướng đều do bên đi trước thắng. Mẫu này chứng minh có khác biệt giữa Dễ và Kiện tướng trong các ván đã thử, nhưng chưa đủ để chứng minh Kiện tướng vượt Khó đáng kể hoặc xác định Elo.

Nguồn dữ liệu là `eparty-board-gomoku-matches-48.jsonl`, phần bổ sung kết quả Caro trong [BOARD_GAMES_REPORT.md](BOARD_GAMES_REPORT.md).

### 6.5. Đề xuất

- Điều chỉnh cấp Dễ để khả năng nhận diện và xử lý đòn tấn công/phòng thủ phù hợp hơn với người mới. Heuristic hiện tại nhận diện thắng và chặn rất mạnh trong các tình huống đơn giản.
- Xây dựng các mức độ bỏ sót chiến thuật, độ rộng tìm kiếm và cách chọn nước được kiểm soát thay vì chỉ dựa vào độ sâu hoặc 25% chọn ứng viên thứ hai.
- Hiệu chỉnh cấu hình Khó và Kiện tướng riêng trong phạm vi khả năng được Rapfi hỗ trợ. Thử nghiệm chiến thuật và đấu đổi màu đủ lớn để xác định khoảng cách thực tế.
- Khi Rapfi không khả dụng, cần thông báo rõ cấp Khó đang dùng thuật toán dự phòng vì sức mạnh có thể khác đáng kể.

## 7. Cờ vây – Go

### 7.1. Cấu hình khi KataGo khả dụng

Engine là KataGo 1.19.0 CPU Eigen AVX2 trong môi trường Windows đã kiểm tra. KataGo được sử dụng cho mọi cấp độ khi engine có sẵn (`board-game-ai.js:114`).

| Thông số | Dễ | Trung bình | Khó | Kiện tướng |
|---|---:|---:|---:|---:|
| Mạng neural mặc định | b6c96 | b6c96 | b6c96 | b10c128 nếu có; nếu thiếu dùng b6c96 |
| `maxVisits` | 4 | 12 | 32 | 160 |
| `maxTime` tối đa thông thường | 0,12 s | 0,4 s | 1,1 s | 4,5 s |
| `numSearchThreads` | 1 | 1 | 1 | 1 |
| Bàn | 19×19 | 19×19 | 19×19 | 19×19 |
| Luật | Chinese area scoring | Chinese | Chinese | Chinese |
| Komi | 7,5 | 7,5 | 7,5 | 7,5 |
| Human SL / profile theo trình độ người chơi | Chưa cấu hình | Chưa cấu hình | Chưa cấu hình | Chưa cấu hình |

Cụ thể tại `board-game-ai.js:45–73`, hàm `kataGo()`:

- Dòng 47 đặt `maxVisits=[4,12,32,160][level]`.
- Dòng 48 chọn model b10c128 ở cấp 3 khi file tồn tại, các trường hợp còn lại dùng model chính.
- Dòng 49–50 gọi KataGo bằng `gtp`, `-model`, `-config` và `-override-config` thiết lập số visits, thời gian, một thread. `Math.max(.1,budget/1000)` đặt thời gian sàn 0,1 giây.
- Dòng 53–55 đặt bàn 19×19, komi 7,5, luật Chinese, phát lại toàn bộ nước đi và gọi `genmove` hoặc `final_status_list dead`.
- Dòng 66–68 đọc tọa độ trả về và xác thực nước đi qua `applyBoardMove()`.

File cấu hình cục bộ `.board-engines/katago/board.cfg` đang có các giá trị:

| Tùy chọn | Giá trị |
|---|---|
| `numSearchThreads` | 1 |
| `nnMaxBatchSize` | 1 |
| `nnCacheSizePowerOfTwo` | 15 |
| `nnMutexPoolSizePowerOfTwo` | 12 |
| `logToStderr` | false |
| `logAllGTPCommunication` | false |
| `logSearchInfo` | false |
| `rules` | chinese |
| `komi` | 7.5 |
| `maxVisits` | 40, được override trên mỗi tác vụ |
| `maxTime` | 1, được override trên mỗi tác vụ |
| `resignThreshold` | -1.0 |
| `allowResignation` | false |

Các model cài đặt được đối chiếu với script và file tồn tại trên máy Windows:

| File local | Model nguồn | Kích thước quan sát được |
|---|---|---:|
| `.board-engines/katago/model.txt.gz` | `kata1-b6c96-s175395328-d26788732` | 4.967.720 byte |
| `.board-engines/katago/strong-model.txt.gz` | `kata1-b10c128-s1141046784-d204142634` | 14.466.254 byte |

Nguồn phiên bản và đường dẫn model là `scripts/setup-board-engines.ps1:17,20–21` và `scripts/setup-board-engines.sh:21,23–24`. Model b10c128 có dữ liệu đấu rating nội bộ cao hơn model b6c96 trên [trang KataGo Networks](https://katagotraining.org/networks/), nhưng rating tự đấu của nhà phát triển chưa phải Elo thực tế của ứng dụng.

### 7.2. Vấn đề nghiêm trọng về độ khó

Cấp Dễ, Trung bình và Khó dùng cùng mạng b6c96. Giới hạn số visits từ 32 xuống 4 giảm khả năng tìm kiếm sâu, nhưng mạng neural vẫn đưa ra dự đoán chính sách nước đi và giá trị thế cờ tốt ngay ở những bước đánh giá đầu tiên. Việc này không bảo đảm AI phù hợp với người chưa biết khai cuộc, sinh tử hoặc vùng đất.

Ứng dụng không sử dụng `-human-model`, `humanSLProfile`, `humanSLChosenMoveProp` hoặc cấu hình Human SL riêng cho cấp thấp. Các cài đặt nhiệt độ lựa chọn nước và sai số theo trình độ cũng không được ứng dụng điều chỉnh riêng giữa các cấp. Không có tham số giới hạn sức mạnh theo kỳ vọng người chơi mới ngoài ngân sách tìm kiếm và lựa chọn mạng neural.

### 7.3. Bằng chứng từ các kết quả đã lưu

| Đối chứng một thế khai cuộc | Dễ | Trung bình | Khó | Kiện tướng |
|---|---|---|---|---|
| Nước được chọn | E17 | E17 | E17 | E17 |
| Điểm dự đoán (score lead, điểm) | −1,12598551 | −1,12598551 | −1,12598551 | −1,12598551 |
| Winrate engine tham chiếu | 0,445884085 | 0,445884085 | 0,445884085 | 0,445884085 |

Phép đối chứng sử dụng KataGo b10c128, giới hạn 20 visits hoặc 3 giây mỗi ứng viên; kết quả cuối của ứng viên có 19 visits được ghi nhận. Đây là đánh giá một thế cờ từ cùng bộ tham chiếu. Cả bốn lựa chọn cùng một nước, vì vậy kết quả đánh giá giống nhau. Con số winrate không phải tỷ lệ thắng giữa các cấp độ trong thực chiến.

Trong năm bài mục tiêu chiến thuật cục bộ (bắt quân hoặc cứu nhóm quân), cả bốn cấp không chọn được các nước theo tiêu chí mục tiêu đã định trước (0/5). Các nước đó không nhất thiết tối ưu trên toàn bàn, do đó dữ liệu này chỉ cho thấy hành vi và không đủ để đánh giá sức AI. Cấp 3 với model b10c128 đạt 2/2 tiêu chí phát triển góc trong mở đầu; kết quả tổng hợp nhóm bài mở rộng là 2/7.

Nguồn log `eparty-board-go-reference-final.jsonl`, `eparty-board-ai-go-expanded.jsonl`, `eparty-board-ai-go-strong.jsonl` và [BOARD_GAMES_REPORT.md](BOARD_GAMES_REPORT.md).

### 7.4. Giai đoạn xác định quân chết luôn sử dụng cấp 3

Tại `board-game-system.js:58–69`, khi ván Cờ vây chuyển sang giai đoạn tính điểm và KataGo khả dụng, hệ thống gọi:

```javascript
const request=ai(s.board,3,Infinity,'dead'),version=s.version;s.pending=request;
```

`board-game-ai.js:55,65` sử dụng `final_status_list dead` để xác định nhóm quân chết. Cấp 3 dùng model mạnh khi khả dụng. Với tác vụ `dead`, ngân sách mặc định là 2.600 ms thay vì 4.500 ms dành cho tác vụ `move` cấp 3; số visits cấu hình cấp 3 là 160.

Đây là hành vi thống nhất xác định kết quả ván. Nó không làm AI cấp Dễ sử dụng cấp 3 trong các lượt `genmove` thông thường. Cần phân biệt chất lượng chơi trong ván với độ tin cậy của việc tính điểm cuối ván. Nếu giữ engine mạnh để xác định quân chết, nên mô tả rõ việc này cho người chơi.

### 7.5. Đề xuất

- Ưu tiên tạo chính sách chơi Cờ vây theo trình độ cho Dễ và Trung bình. KataGo hỗ trợ mô hình Human SL và hồ sơ như `rank_20k` đến `rank_9d`. Có thể thử cấu hình hồ sơ người mới như `rank_20k` hoặc `rank_15k`, sau khi hiệu chỉnh theo kết quả thực tế. Không suy ra kyu/dan thực tế chỉ từ tên hồ sơ.
- Việc sử dụng Human SL cần model người chơi riêng và các tùy chọn phù hợp, ví dụ `-human-model`, `humanSLProfile`, `humanSLChosenMoveProp`. Cần kiểm tra yêu cầu bộ nhớ và thời gian tải trước khi triển khai. Xem [KataGo Analysis Engine – Human SL](https://github.com/lightvector/KataGo/blob/master/docs/Analysis_Engine.md) và [GTP human 5k example](https://github.com/lightvector/KataGo/blob/master/cpp/configs/gtp_human5k_example.cfg).
- Giữ mô hình tự đấu mạnh cho Khó và Kiện tướng, hiệu chỉnh ngân sách và xác nhận sự khác biệt bằng các thế chiến lược đa dạng, bài sinh tử, đấu đổi màu và mức thắng với đối thủ đã hiệu chuẩn.
- Hiển thị rõ model và chế độ dự phòng đang sử dụng trong chẩn đoán. Không tự gán mức kyu/dan hoặc Elo cho cấu hình chưa được kiểm định.

**Đánh giá:** Cờ vây có nguy cơ cao nhất khiến cấp Dễ chơi tương đương cấp Khó trong một số tình huống thực tế.

## 8. Engine khả dụng và hành vi dự phòng

### 8.1. Phân tuyến engine

`board-game-ai.js:9–15` định nghĩa đường dẫn và kiểm tra sự tồn tại của engine/cấu hình:

| Tùy chọn môi trường | Giá trị mặc định / tác dụng |
|---|---|
| `KATAGO_PATH` | `.board-engines/katago/katago.exe` trên Windows, `katago` trên Linux |
| `KATAGO_MODEL` | `.board-engines/katago/model.txt.gz` |
| `KATAGO_STRONG_MODEL` | `.board-engines/katago/strong-model.txt.gz` |
| `KATAGO_CONFIG` | `.board-engines/katago/board.cfg` |
| `RAPFI_PATH` | `.board-engines/rapfi/pbrain-rapfi-windows-avx2.exe` trên Windows hoặc `pbrain-rapfi-linux-clang-avx2` trên Linux |
| `BOARD_CHESS_FULL_NNUE` | Khi bằng `1`, cấp 3 Chess dùng Full NNUE; mặc định Lite |

`kataGoAvailable()` kiểm tra binary, model chính và config tồn tại. `rapfiAvailable()` kiểm tra binary và `config.toml` cùng thư mục. Việc tồn tại file không chứng minh executable, model và cấu hình thực sự chạy được. Sức mạnh của engine trên máy chủ Render chưa được xác nhận từ tình trạng file trên Windows.

Trong môi trường cục bộ tại thời điểm audit, có cả hai model KataGo và binary Rapfi Windows AVX2 (2.485.760 byte). Không thấy giá trị các biến cấu hình engine nêu trên trong môi trường shell kiểm tra hoặc các dòng thiết lập tương ứng trong `.env` đã tìm có mục tiêu. Điều này không khẳng định rằng dịch vụ đang chạy ở một môi trường khác không có biến môi trường riêng.

| Trò chơi | Điều kiện | Engine được `pump()` lựa chọn | Ghi chú về thiếu engine |
|---|---|---|---|
| Chess | Mọi cấp | Stockfish | Lỗi engine trả lỗi, thử lại cùng cấp |
| Xiangqi | Mọi cấp | KuihuaFish worker | Lỗi engine trả lỗi, thử lại cùng cấp |
| Gomoku | Cấp 0–1 | Worker tích hợp | Đường chạy bình thường |
| Gomoku | Cấp 2–3, Rapfi có sẵn | Rapfi | Khác biệt chủ yếu thời gian |
| Gomoku | Cấp 2, thiếu Rapfi | Worker tích hợp | Dùng độ sâu 3 và độ rộng 12 |
| Go | Mọi cấp, KataGo có sẵn | KataGo | Dùng model và visits theo cấp |
| Go | Cấp 0–2, thiếu KataGo | Worker tích hợp | Dùng độ sâu/độ rộng và heuristic điểm diện tích |
| Gomoku / Go | Cấp 3, thiếu engine bắt buộc ngay khi tạo ván | Từ chối tạo | `RAPFI_REQUIRED` hoặc `KATAGO_REQUIRED` |

Vị trí luồng chọn engine: `board-game-ai.js:113–119`. Vị trí chặn tạo ván khi thiếu engine ở cấp 3: `board-game-system.js:95–96`. Giao diện tương ứng ở `public/js/board-game-ui.js:67`.

Nếu engine bị mất sau khi một ván hợp lệ đã bắt đầu, nhánh `pump()` có thể lựa chọn worker tích hợp tại thời điểm xử lý tác vụ vì điều kiện khả dụng được đánh giá lại. Nếu binary tồn tại nhưng không chạy hoặc trả lỗi, bộ xử lý hiện tại thử lại rồi kết thúc bằng `engine-error`, thay vì có cơ chế hiệu chuẩn cấp độ mới. Đề xuất ghi log rõ nhánh engine được chọn và báo tình trạng dự phòng để tránh hiểu nhầm về sức AI.

### 8.2. Bộ tìm kiếm dự phòng

| Thông số | Dễ | Trung bình | Khó | Kiện tướng nội bộ |
|---|---:|---:|---:|---:|
| `depths` | 1 | 2 | 3 | 5 |
| `widths` | 5 | 8 | 12 | 18 |
| Chọn ứng viên thứ hai ngẫu nhiên | 25% nếu khả dụng | Không | Không | Không |

Các array ở `board-game-worker.js:85`, cơ chế lựa chọn ở dòng 86–98. Với Gomoku, worker nhận diện thắng/chặn trực tiếp. Với Go, `evaluate()` ở dòng 10 lấy hiệu số `goScore(s)` giữa hai bên nhân 10. `goArea()` tại `board-game-rules.js:164–179` tính diện tích và komi từ quân đang có và vùng trống được bao quanh. Điểm diện tích dự phòng trong thế đang chơi không phản ánh đầy đủ ảnh hưởng, liên kết nhóm quân và sinh tử; do đó sức mạnh có thể dao động khi dùng thay engine chuyên biệt. Với bàn Go hoàn toàn trống, worker thử các điểm 60, 66, 288, 294, 180 ở `board-game-worker.js:62`.

Kiểm tra này không chứng minh mức Elo hoặc kyu/dan của bất kỳ cấp dự phòng nào.

## 9. Lỗi cấu hình tiềm ẩn do thứ tự nạp môi trường

`server.js:2` dùng static import `createBoardGames` từ `board-game-system.js`; module này tiếp tục import các hàm từ `board-game-ai.js`. Các giá trị `katagoExe`, `katagoModel`, `katagoStrongModel`, `katagoConfig` và `rapfiExe` được tính khi module AI được đánh giá ở `board-game-ai.js:9–14`.

Trong khi đó, `server.js:54` mới gọi:

```javascript
try {process.loadEnvFile?.();} catch (error) {if (error.code !== 'ENOENT') throw error;}
```

Vì module ESM được đánh giá trước khi thực thi phần thân của module nhập, các biến đường dẫn engine chỉ được khai báo trong `.env` có thể chưa được nạp ở thời điểm các hằng số được tính. Nếu chúng đã có trong biến môi trường của tiến trình khi Node khởi động, chúng được sử dụng đúng. Điều kiện `BOARD_CHESS_FULL_NNUE` được đọc bên trong `stockfish()` tại dòng 20 nên có thời điểm đọc khác các hằng số đường dẫn.

**Mức độ:** lỗi cấu hình tiềm ẩn đáng chú ý, đặc biệt khi sử dụng đường dẫn model/engine tùy chỉnh hoặc khi triển khai. Chưa có bằng chứng lỗi này thực tế gây ra trải nghiệm độ khó của người dùng đang báo cáo.

**Đề xuất:** nạp môi trường trước khi import module phụ thuộc, hoặc chuyển việc đọc đường dẫn engine thành hàm được gọi sau quá trình khởi tạo cấu hình. Thêm kiểm thử cấu hình đường dẫn với cả biến được cung cấp trước khi khởi động và biến trong `.env`.

## 10. Tổng hợp sức chơi và giới hạn của bằng chứng

| Trò chơi | Bằng chứng hiện có | Cấp Dễ phù hợp người mới? | Đã chứng minh Kiện tướng mạnh hơn đáng kể Khó? |
|---|---|---|---|
| Chess | 2/4, 3/4, 3/4, 4/4 chiến thuật trong phép thử cấp 3 Full NNUE; một thế trung cuộc Dễ/Khó/GM chọn cùng nước | Chưa đủ căn cứ; có thể quá mạnh | Chỉ có dấu hiệu khác biệt ở một tập chiến thuật nhỏ |
| Xiangqi | 1/2, 2/2, 2/2, 2/2 theo tiêu chí đã hiệu chỉnh | Cần điều chỉnh | Chưa |
| Gomoku | Tất cả 3/3 chiến thuật; GM thắng Easy 2/2 và thắng Hard 1/2 | Có phân cấp, nhưng cấp Dễ có khả năng phòng thủ chiến thuật mạnh | Chưa đủ mẫu |
| Go | Cả bốn cấp chọn E17 trong một thế đối chứng; các cấp 0–2 cùng model | Cần ưu tiên điều chỉnh | Chưa |

Trong phiên đánh giá trước, đã có 16 lượt đấu giới hạn tám nửa nước, mỗi trò bốn lượt, Easy–GM và Hard–GM, đổi màu hai chiều. Các lượt hoàn tất đều sử dụng nước hợp lệ; Go đã được chạy lại riêng sau lỗi quá tải trong lần chạy đồng thời. Không lượt nào hoàn tất trong giới hạn tám nửa nước, vì vậy chúng không cung cấp tỷ lệ thắng/Elo. Bốn ván Gomoku dài hơn mới có kết quả thắng thua cuối cùng.

Việc nhiều cấp chọn cùng một nước trong một thế không chứng minh sức mạnh tổng thể bằng nhau. Một nước thắng tức thì hoặc nước phòng thủ duy nhất tự nhiên có thể giống nhau giữa các cấp. Kết hợp với cấu hình thực tế, các kết quả chứng minh rằng cơ chế phân cấp chưa có dữ liệu kiểm định đủ rộng để bảo đảm trải nghiệm phù hợp với người mới.

## 11. Danh sách vấn đề và thứ tự hiệu chỉnh đề xuất

| Ưu tiên | Vấn đề | Phạm vi | Hướng hiệu chỉnh đề xuất |
|---|---|---|---|
| Cao | Cùng mạng neural mạnh cho các cấp thấp, chủ yếu giới hạn visits | Go | Mô hình Human SL hoặc chính sách chọn nước theo trình độ, hiệu chỉnh rank thực tế. |
| Cao | Dễ vẫn chọn `bestmove` ít nhất khoảng 75%, ứng viên thứ hai không có giới hạn sai số | Xiangqi | Lựa chọn hợp lệ theo điểm đánh giá và sai số chiến thuật phù hợp, kiểm tra MultiPV cùng độ sâu. |
| Cao | Skill 0 của Stockfish chưa chắc đủ yếu cho người mới | Chess | Giảm sức mạnh có kiểm soát bổ sung dưới mức thông thường của engine khi cần, xác nhận bằng đối thủ phù hợp. |
| Trung bình | Dễ chặn đòn ngay và đánh giá chuỗi quân rất mạnh | Gomoku | Điều chỉnh năng lực phát hiện nước phòng thủ/thắng theo cấp, giảm khả năng nhận ra chiến thuật ở mức thấp một cách có kiểm soát. |
| Trung bình | Hard/GM có cấu hình engine gần như giống nhau ngoài thời gian tìm kiếm | Chess, Xiangqi, Gomoku | Hiệu chỉnh search và cấu hình sức mạnh riêng, đánh giá bằng đối chứng, không chỉ tăng thời gian. |
| Trung bình | Thiếu native engine dẫn tới thuật toán dự phòng có sức mạnh khác | Go, Gomoku | Hiển thị engine thực tế, tình trạng model và fallback theo cấp. |
| Trung bình | Biến môi trường engine có thể đọc trước khi `.env` được nạp | Native engine setup | Sửa thứ tự khởi tạo hoặc đọc cấu hình muộn; kiểm thử hai phương thức cấp biến môi trường. |
| Thấp–trung bình | Thời gian còn lại thu hẹp ngân sách giữa các cấp | Cả bốn | Giữ chính sách sức mạnh độc lập với thời gian nhiều nhất có thể, kiểm tra tình huống đồng hồ thấp. |
| Cần xác định hành vi mong muốn | Cấp 3 xác định quân chết cho mọi cấp | Go | Giữ đánh giá kết quả khách quan nếu đó là thiết kế mong muốn; thông báo rõ và kiểm thử chế độ tính điểm. |

Không có đề xuất nào trong bảng đã được triển khai trong cuộc audit này.

## 12. Kế hoạch kiểm chứng nếu được phê duyệt triển khai

1. Thống nhất mức đối thủ dành cho người mới ở từng trò và mục tiêu phân biệt giữa bốn cấp. Không đặt Elo hoặc kyu/dan như một kết quả đã xác nhận trước khi có số liệu.
2. Tách sức mạnh lựa chọn nước đi khỏi ngân sách thời gian. Dễ/Trung bình cần điều chỉnh hành vi chọn nước, Khó/Kiện tướng giữ khả năng phân tích cao hơn.
3. Giữ nguyên luật trò chơi và bảo đảm mọi nước đi do AI lựa chọn luôn hợp lệ, kể cả sai sót có chủ đích về chiến thuật.
4. Dùng bài thế có nhiều mức khó và nhiều đáp án hợp lệ để đo tỷ lệ tìm được nước tốt, độ sai số so với bộ tham chiếu, khả năng phòng thủ và độ ổn định giữa các lần chạy. Không chỉ dựa vào bài thắng ngay vốn có thể quá dễ đối với mọi cấp.
5. Thực hiện ván đối đầu đổi màu giữa cấp liền kề, dùng đối thủ phù hợp đã hiệu chuẩn khi cần ước lượng sức mạnh. Báo cáo riêng kết quả hoàn chỉnh, ván chưa kết thúc, lỗi engine và độ không chắc chắn.
6. Kiểm tra tương thích của engine/model bổ sung và giới hạn CPU, RAM, thời gian trả nước với hàng đợi tối đa hai tác vụ. Không tự bật Stockfish Full hoặc model lớn mặc định trên môi trường giới hạn bộ nhớ trước khi đo.
7. Kiểm thử lại 16 tổ hợp truyền cấp độ, engine khả dụng/không khả dụng, trường hợp hết giờ, lỗi khởi tạo, sáu bàn độc lập và hồi quy chức năng có liên quan.

## 13. Tài liệu, dữ liệu và bằng chứng

### Mã nguồn và báo cáo hiện có

- [BOARD_GAMES_PROGRESS.md](BOARD_GAMES_PROGRESS.md) – tiến độ và checkpoint của hệ thống Board Games.
- [BOARD_GAMES_REPORT.md](BOARD_GAMES_REPORT.md) – báo cáo triển khai, đánh giá sức AI, kiểm thử tương thích và tài nguyên trước đó.
- [board-game-ai.js](board-game-ai.js) – phân tuyến engine, cấu hình, hàng đợi và timeout.
- [board-game-xiangqi-worker.js](board-game-xiangqi-worker.js) – giao tiếp KuihuaFish, MultiPV và chọn nước.
- [board-game-worker.js](board-game-worker.js) – bộ tìm kiếm Gomoku/Go dự phòng.
- [board-game-system.js](board-game-system.js) – session, lịch tính nước và giới hạn độ khó.
- [board-game-rules.js](board-game-rules.js) – luật và xác thực nước đi.
- [public/js/board-game-ui.js](public/js/board-game-ui.js), [public/js/board-game-layout.js](public/js/board-game-layout.js), [server.js](server.js) – giao diện và tuyến Socket.IO.
- [scripts/setup-board-engines.ps1](scripts/setup-board-engines.ps1), [scripts/setup-board-engines.sh](scripts/setup-board-engines.sh) – phiên bản và mạng engine đã cài đặt.
- [scripts/evaluate-board-ai.mjs](scripts/evaluate-board-ai.mjs), [scripts/evaluate-board-matches.mjs](scripts/evaluate-board-matches.mjs), [scripts/evaluate-chess-reference.mjs](scripts/evaluate-chess-reference.mjs), [scripts/evaluate-go-reference.mjs](scripts/evaluate-go-reference.mjs) – các script đánh giá hiện có, được sử dụng để đối chiếu ý nghĩa của log, không chạy lại toàn bộ đánh giá trong audit.

### Nhật ký đã lưu từ lần triển khai trước

Các file dưới đây nằm tại thư mục bằng chứng hiện có `C:/Users/Huy Hoang/.codex/visualizations/2026/11/20/01a1f949-509d-7513-8a47-cf8000f7fdf0/board-games-dec21/`. Chúng đã được đọc có mục tiêu khi thực hiện cuộc chẩn đoán.

| Tệp log | Nội dung |
|---|---|
| `eparty-board-ai-chess-full.jsonl` | 4 thế chiến thuật Chess, cấp 3 Full NNUE |
| `eparty-board-chess-reference.jsonl` | Điểm tham chiếu lựa chọn nước trung cuộc Chess |
| `eparty-board-ai-xiangqi-valid.jsonl` | Hai thế Xiangqi hợp lệ và kết quả nước đi |
| `eparty-board-ai-evaluation.jsonl` | Kết quả lịch sử của các bài chiến thuật gồm Gomoku |
| `eparty-board-gomoku-matches-48.jsonl` | Bốn ván Gomoku hoàn chỉnh, đổi màu |
| `eparty-board-ai-go-expanded.jsonl` | Năm tình huống mục tiêu chiến thuật Go |
| `eparty-board-ai-go-strong.jsonl` | Model Go b10c128 và các thế chiến thuật/khai cuộc |
| `eparty-board-go-reference-final.jsonl` | Đối chứng cùng thế Go bằng KataGo b10c128 |
| `eparty-board-ai-matches.jsonl` | Các lượt đấu Chess, Xiangqi, Gomoku giới hạn 8 nửa nước |
| `eparty-board-ai-matches-go.jsonl` | Các lượt đấu Go giới hạn 8 nửa nước, chạy lại riêng |

### Tài liệu nhà phát triển engine

- [Stockfish FAQ – Skill Level và UCI_Elo](https://official-stockfish.github.io/docs/stockfish-wiki/Stockfish-FAQ.html)
- [Stockfish – định nghĩa Skill trong mã nguồn](https://github.com/official-stockfish/Stockfish/blob/master/src/search.h)
- [KataGo – GTP Extensions](https://github.com/lightvector/KataGo/blob/master/docs/GTP_Extensions.md)
- [KataGo – Analysis Engine và Human SL](https://github.com/lightvector/KataGo/blob/master/docs/Analysis_Engine.md)
- [KataGo – ví dụ cấu hình Human 5k](https://github.com/lightvector/KataGo/blob/master/cpp/configs/gtp_human5k_example.cfg)
- [KataGo – danh sách mạng neural](https://katagotraining.org/networks/)
- [Rapfi – kho mã engine](https://github.com/dhbloo/rapfi)
- [Rapfi – release 250615](https://github.com/dhbloo/rapfi/releases/tag/250615)

## 14. Trạng thái cuối cùng

Cuộc kiểm tra kết luận rằng việc người dùng cảm thấy cấp Dễ còn mạnh là có căn cứ từ cấu hình và kết quả thử nghiệm hiện có. Cần tập trung vào cơ chế điều chỉnh sức chơi của từng cấp, đặc biệt ở Cờ vây và Cờ tướng, rồi kiểm định riêng Cờ vua và Cờ caro.

Tất cả phát hiện và đề xuất trong tài liệu này chỉ là kết quả chẩn đoán. Chưa sửa thuật toán AI, mã nguồn ứng dụng, cấu hình engine, dữ liệu Graphify, cấu hình triển khai hoặc các tệp dự án khác để thực hiện những đề xuất trên. Việc xuất báo cáo chỉ tạo thêm file `AI_DIFFICULTY_AUDIT.md`.

**Chờ phê duyệt rõ ràng của người dùng trước khi thực hiện bất kỳ sửa đổi nào.**
