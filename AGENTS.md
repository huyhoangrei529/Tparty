# Quy trình Graphify cho dự án

## Tra cứu trước khi làm việc với mã nguồn

- Trước khi phân tích kiến trúc, tìm nguyên nhân lỗi hoặc lập kế hoạch sửa hay thêm chức năng, hãy dùng đồ thị cục bộ `graphify-out/graph.json` để xác định các tệp, hàm và phụ thuộc liên quan. Chạy lệnh từ thư mục gốc dự án.
- Dùng `graphify query "<câu hỏi>"` cho luồng đi qua nhiều tệp. Dùng `graphify def`, `graphify callers`, `graphify importers` hoặc `graphify tests` khi đã biết tên cần tìm. Dùng `graphify-out/GRAPH_REPORT.md` để xem tổng quan hoặc khi CLI không truy cập được.
- Mở các đoạn mã mà đồ thị dẫn tới để đối chiếu với trạng thái hiện tại, nhất là với tệp vừa thay đổi hoặc cạnh được đánh dấu `INFERRED` hay `AMBIGUOUS`. Nếu đồ thị thiếu dữ liệu hoặc truy vấn không trả lời được câu hỏi, tìm kiếm có mục tiêu trong mã nguồn và tiếp tục công việc.
- Trên PowerShell, nếu `graphify` chưa có trong PATH nhưng đã cài qua uv, gọi `& (Join-Path (uv tool dir --bin) 'graphify.exe') <lệnh>`. Không cần đổi PATH để tra cứu dự án.

## Cập nhật đồ thị theo thay đổi

- Nếu `graphify-out/.needs_update` tồn tại, báo cáo nêu tệp liên quan còn cũ, hoặc nguồn liên quan đã thay đổi so với `graphify-out/manifest.json`, hãy cập nhật tăng dần trước khi dựa vào phần đó. Với mã nguồn, chạy `graphify update .`. Với tài liệu hoặc đa phương tiện, dùng `$graphify . --update` khi các tệp thay đổi cần phân tích ngữ nghĩa. Nếu chưa có đồ thị và công việc cần xem nhiều thành phần, dùng skill `$graphify .` để tạo đồ thị.
- Sau khi hoàn tất và kiểm thử một thay đổi có ảnh hưởng đến đồ thị, tự cập nhật tăng dần một lần. Có thể bỏ qua khi chỉ tra cứu hoặc khi đầu vào của đồ thị không đổi.
- Sau cập nhật, kiểm tra `graphify-out/graph.json` bằng một truy vấn có liên quan. Nếu cập nhật thất bại hoặc công cụ từ chối ghi đè, giữ bản đồ thị đang dùng, báo rõ phần dữ liệu còn cũ và tiếp tục bằng mã nguồn đã đối chiếu. Không dùng `--force` mặc định.
