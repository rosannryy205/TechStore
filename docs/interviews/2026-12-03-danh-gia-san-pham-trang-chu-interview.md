# Phỏng vấn đánh giá sản phẩm trên trang chủ Client

Ngày tạo: 2026-12-03. Kế hoạch: [Đánh giá sản phẩm trên trang chủ](../task-plans/2026-12-03-danh-gia-san-pham-trang-chu-plan.md).

## Hiện trạng

- Trang chủ dùng `FE/my-app/src/pages/client/home.jsx` và `useHomeProducts` để lấy các nhóm Product. Đánh giá xuất hiện ở `FE/my-app/src/pages/client/productDetail.jsx` qua `CommentSection`.
- `GET /api/reviews?productId=…` yêu cầu ID của một Product. Truy vấn ở `BE/src/services/client/reviewService.js` chưa lọc trạng thái ở server. Đánh giá mới có trạng thái `pending` và Admin có API chuyển sang `approved` hoặc `rejected`.
- Đơn `completed` xác định cờ đã mua. Quy tắc hiện tại vẫn cho tài khoản chưa mua gửi đánh giá. Không thấy màn hình Admin duyệt đánh giá trong FE khi khảo sát source.
- Danh sách tìm kiếm Client kiểm tra trạng thái Product, Brand, Category và Variant. Các truy vấn Product khác có điều kiện hiển thị riêng.

## Vòng 1 — Phạm vi và thuật ngữ

**Q1. Trang chủ hỗ trợ luồng đánh giá nào?**

- Phương án đã chốt: hiển thị Product Review đã duyệt ở trang chủ. Người muốn viết đánh giá đi tới trang chi tiết Product.
- Người dùng chọn “Chỉ hiển thị trên trang chủ (Đề xuất)”. Thuật ngữ [Product Review](../../GLOSSARY.md) được ghi nhận theo phạm vi này.

## Vòng 2 — Quy tắc chọn đánh giá

**Q2. Đánh giá nào được xuất hiện?** Người dùng chọn “Mọi đánh giá đã duyệt đủ điều kiện (Đề xuất)”. Lấy Product Review đã duyệt của Product đủ điều kiện xuất hiện trong danh mục Client, kể cả đánh giá chưa có xác minh mua hàng.

**Q3. Chọn theo thứ tự nào?** Người dùng chọn “6 đánh giá mới nhất (Đề xuất)”. Lấy tối đa 6 đánh giá theo ngày viết mới nhất, giữ đủ các mức sao.

Ví dụ để kiểm tra cách hiểu: nếu một đánh giá 2 sao đã duyệt và mới hơn một đánh giá 5 sao, đánh giá 2 sao đứng trước. Đánh giá còn chờ duyệt hoặc đã bị từ chối nằm ngoài phạm vi hiển thị.

## Vòng 3 — Thẻ đánh giá và kết quả rỗng

**Q4. Thẻ hiển thị thông tin gì?** Người dùng chọn “Hiện tên người viết (Đề xuất)”. Thẻ có tên Product dẫn tới trang chi tiết, số sao, trích đoạn, tên hiển thị của người viết và nhãn “Đã mua hàng” khi có xác minh.

**Q5. Hiển thị gì khi không có đánh giá đủ điều kiện?** Người dùng chọn giữ khối và hiện “Chưa có đánh giá”. Đề xuất ban đầu là ẩn khối, được thay bằng lựa chọn này.

## Điểm bàn giao

Đã ghi nhận Q1–Q5 trong kế hoạch. Người dùng xác nhận “Duyệt cả 2 mốc”, gồm API mới và khối đánh giá trên trang chủ.
