# Code Review Guide — Đánh giá sản phẩm trên trang chủ Client

Tạo ngày 2026-12-03 · Mốc 1 và 2 · Baseline `a1960e2fe680ac94deeaa2f428545bf770a4bab9` · Worktree `chuc-nang-reviews`. [Plan đã duyệt](../task-plans/2026-12-03-danh-gia-san-pham-trang-chu-plan.md) · [Review độc lập](../code-reviews/2026-12-03-danh-gia-san-pham-trang-chu-code-review.md).

Hai mốc đã triển khai trên giao diện trang chủ cũ. Bảng nghiệm thu bên dưới ghi kết quả của giao diện đó.

## 1. Điều cần biết trước khi duyệt

- Giao diện trang chủ hiện hành đã bỏ khối đánh giá trong đợt thiết kế lại. `GET /api/reviews/home` vẫn được mount, còn `useHomeReviews` và `HomeReviewSection` là mã của giao diện trước đây. [home.jsx](../../FE/my-app/src/pages/client/home.jsx#L9) · [reviewRoutes.js](../../BE/src/routes/client/reviewRoutes.js#L25) · [Guide thiết kế lại trang chủ](2026-12-18-thiet-ke-lai-trang-chu-change-log.md)

- API trang chủ trả tối đa 6 đánh giá đã duyệt của sản phẩm đủ điều kiện xuất hiện trong danh mục. Khối giao diện cũ dùng kết quả đó cho các trạng thái tải, lỗi và rỗng, kèm liên kết tới chi tiết.
- Đã xử lý hai finding Low về focus khi thử lại và kiểm thử thứ tự giữa nhiều Product. API chi tiết vẫn có thể trả đánh giá chờ duyệt hoặc bị từ chối theo hành vi trước task. Các kiểm tra dùng môi trường cục bộ và schema MySQL riêng.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Đọc đánh giá | Chỉ có API theo từng Product | Có API công khai trả tối đa 6 đánh giá phù hợp | AC-01–03 |
| Xem trên trang chủ | Trang chủ chỉ tải dữ liệu các nhóm Product | Khách có thể đọc đánh giá, mở chi tiết hoặc thử lại khi lỗi API | AC-04–05 |
| Đọc, viết và duyệt ở luồng hiện có | Đọc theo Product, gửi khi đăng nhập, Admin có quyền duyệt | Hồi quy GET theo Product và quyền tạo/duyệt đạt ở API | AC-06 |

## 3. Luồng xử lý

- `GET /api/reviews/home` → controller → service lọc trạng thái và điều kiện danh mục → sắp xếp, giới hạn → chỉ trả trường cần cho thẻ.
- Ở giao diện trước khi thiết kế lại, `Home` gọi `useHomeReviews` cùng lúc với tải sản phẩm. Khi API trả dữ liệu, khối hiển thị thẻ và liên kết về `/product_detail?id=<id>`.
- Review 2 sao đã duyệt và viết gần đây vẫn xuất hiện khi chưa có xác minh mua hàng. Review chờ duyệt bị loại, kể cả khi mới hơn. `200` với `data: []` hiển thị “Chưa có đánh giá”.
- Nếu lỗi truy vấn, controller chuyển lỗi đến `errorHandler`. Trang chủ hiển thị lỗi tại khối đánh giá. “Thử lại” chuyển focus về tiêu đề rồi yêu cầu lại dữ liệu đánh giá.

- Sau PR #31, Admin có thể trả lời đánh giá theo sản phẩm tại `/admin/comments`. Luồng này đọc danh sách theo ID sản phẩm và gửi phản hồi qua API riêng. [Guide đồng bộ API · M5](2026-12-26-dong-bo-api-change-log.md#mốc-5--màn-hình-đánh-giá-trong-khu-quản-trị)

## 4. Mở code theo thứ tự này

| Ưu tiên | File:hàm:dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `BE/src/services/client/reviewService.js:getHomeReviews:30` | Lọc ở database, dùng `EXISTS` cho Variant để một đánh giá chỉ chiếm một vị trí | Lộ đánh giá chưa duyệt hoặc thiếu kết quả khi có nhiều Variant | Chạy `node --test tests/homeReviews.test.js` từ `BE` |
| Vừa | `BE/src/controllers/client/reviewController.js:getHomeReviewsController:4` | Trả dữ liệu đã chọn và chuyển lỗi cho middleware chung | Trả response sai contract | Gọi API bằng HTTP từ môi trường kiểm thử |
| Vừa | `FE/my-app/src/hooks/client/useHomeReviews.js:useHomeReviews:4` | Request và lượt thử lại riêng, hủy request khi rời trang | Request cũ về muộn cập nhật UI hoặc tải lại các khối khác | Giả lập API chậm, rời trang rồi quay lại |
| Vừa | `FE/my-app/src/components/client/home/homeReviewSection.jsx:HomeReviewSection:7` | Dùng sao chỉ đọc, tên Product làm liên kết và trả focus về tiêu đề lúc thử lại | Link sai Product hoặc mất focus bàn phím khi nút biến mất | Dùng phím Enter ở liên kết và nút thử lại |

- Câu hỏi tự review. Hai đánh giá cùng thời điểm được xếp thế nào? Product hết hàng vẫn có đánh giá trên trang chủ trong điều kiện nào?

## 5. Phạm vi thay đổi

- Sửa `BE/src/routes/client/reviewRoutes.js`, `BE/src/controllers/client/reviewController.js`, `BE/src/services/client/reviewService.js`. Thêm `BE/tests/homeReviews.test.js`.
- Sửa `FE/my-app/src/services/api/client/reviewService.js`, `FE/my-app/src/pages/client/home.jsx`. Thêm `FE/my-app/src/hooks/client/useHomeReviews.js`, `FE/my-app/src/components/client/home/homeReviewSection.jsx`.
- Thêm API đọc theo plan. Truy vấn dùng model hiện có, cùng điều kiện công khai với danh mục Client. Kiểm tra hồi quy quyền ghi/duyệt và `GET /api/reviews?productId=…`.
- Thêm plan, biên bản phỏng vấn, Code Review Guide và review độc lập theo tên task. Sửa `GLOSSARY.md` để ghi thuật ngữ Product Review. `package-lock.json` tại root có diff từ trước task.
- Chi tiết bổ sung trong phạm vi thẻ đã duyệt gồm tên dự phòng “Khách hàng” khi thiếu tên và giữ điểm focus sau khi thử lại. Các AC được giữ theo plan.

## 6. Kiểm chứng và nghiệm thu

| AC | Trạng thái | Bằng chứng |
| --- | --- | --- |
| AC-01 | Đạt ở API | HTTP không cookie, allowlist, `data: []` |
| AC-02 | Đạt ở API | Kiểm tra trạng thái Review, Product, Brand, Category và Variant, bao gồm Variant hết hàng |
| AC-03 | Đạt ở API | Hơn 6 Review thuộc hai Product, trùng thời điểm, nhiều Variant, giữ cả 2 sao |
| AC-04 | Đạt trên trình duyệt | 3/2/1 cột tại 1440/768/390 px. Tên người viết, số sao, trích đoạn dài và nhãn mua hàng đúng dữ liệu. Enter mở đúng chi tiết Product. |
| AC-05 | Đạt trên trình duyệt | Response rỗng hiển thị “Chưa có đánh giá”. Giả lập độ trễ và rời trang trong lúc tải. Khi gặp 503, các khối Product vẫn hiện. Enter thử lại giữ focus và phát đúng một yêu cầu `/api/reviews/home`. |
| AC-06 | Đạt qua BE và trình duyệt | GET cũ cần `productId`. Qua HTTP, tài khoản Customer gửi đánh giá `pending` và bị 403 khi thử duyệt. Admin duyệt thành công và đánh giá xuất hiện. Trình duyệt mở chi tiết và đọc đánh giá. |

- `node --check`, `git diff --check`, test API 5/5, suite BE 197/197, suite FE 32/32, ESLint và Vite build đều đạt. Vite có cảnh báo bundle chính trên 500 kB.
- Số liệu trình duyệt lấy từ dữ liệu thử cục bộ. Chưa đo kế hoạch truy vấn với dữ liệu cửa hàng hoặc kiểm tra trên môi trường triển khai.
- Mốc 1 hoàn tất API và test riêng trước khi nối giao diện. Mốc 2 đã qua kiểm tra trình duyệt, review và kiểm tra lại findings. Điểm dừng là chờ người dùng nghiệm thu.
