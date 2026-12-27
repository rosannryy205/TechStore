# Code Review Guide — Sửa tranh chấp giỏ và biến thể review

Ngày tạo 05/12/2026 · [Plan](../task-plans/2026-12-05-sua-tranh-chap-gio-va-bien-the-review-plan.md) · Nhánh `UI/Shipper_UI` · HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`.
Trạng thái đã triển khai, chờ nghiệm thu.

## 1. Điều cần biết trước khi duyệt

- Hai lỗi ở hậu kiểm đã có kiểm thử HTTP hồi quy. Thao tác ghi giỏ và checkout chạy tuần tự trên cùng giỏ. Review sai biến thể trả 400 và dọn media của yêu cầu bị từ chối.
- DB test dùng MySQL 8.0 tạm. Phép thử đồng thời dùng fixture, chưa đo tải production.

## 2. Nghiệp vụ trước và sau

| Luồng | Trước | Sau |
| --- | --- | --- |
| Ghi giỏ lúc checkout | PUT, DELETE và POST có thể báo thành công rồi thay đổi bị checkout xóa | Hai bên lấy cùng khóa. Checkout đọc số lượng mới nếu ghi giỏ đi trước. Nếu checkout đi trước, PUT/DELETE trả 404 cho mục đã vào đơn, POST tạo lại mục cho giỏ tiếp theo. |
| Thêm lần đầu đồng thời | Hai yêu cầu có thể tranh tạo giỏ và một yêu cầu trả 500 | Một giỏ duy nhất. Mỗi yêu cầu thành công cộng đủ số lượng vào giỏ. |
| Review kèm biến thể | ID biến thể của sản phẩm khác vẫn lưu được | Kiểm cặp sản phẩm và biến thể trước khi lưu. Review hợp lệ có thể bỏ biến thể và cờ đã mua vẫn tính theo sản phẩm. |

## 3. Luồng và điểm mở code

| Ưu tiên | File:hàm:dòng | Lý do và cách kiểm |
| --- | --- | --- |
| Cao | `BE/src/services/client/cartService.js:findCartForUpdate:18` và `getOrCreateCartForUpdate:26` | Khóa dòng trước khi đọc mục giỏ. Lần tạo đầu dùng khóa duy nhất của user. Chạy test PUT/DELETE/POST và năm POST đồng thời. |
| Cao | `BE/src/services/client/reviewService.js:createReview:159` | Kiểm cả hai ID trong giao dịch. Gửi biến thể của sản phẩm khác để xác nhận 400 và không tạo review. |
| Vừa | `BE/src/controllers/client/reviewController.js:createReviewController:35` | Dọn file vừa được Multer lưu khi sai cặp ID. Gửi multipart và kiểm thư mục upload thử nghiệm rỗng. |

- Sau PR #31, validator trả 400 cho `bank` trước khi luồng checkout vào service lấy khóa giỏ. Ca hồi quy kiểm giỏ, số đơn và tồn kho sau khi từ chối. [orderValidators.js](../../BE/src/validators/orderValidators.js#L43) · [codebaseOptimization.test.js](../../BE/tests/codebaseOptimization.test.js#L451) · [Guide đồng bộ API · M2](2026-12-26-dong-bo-api-change-log.md#mốc-2--checkout-cod)

- Câu hỏi tự review. Khi tab sửa giỏ lấy khóa trước, checkout sẽ mua số lượng nào? Điều gì xảy ra với file ảnh nếu biến thể bị từ chối?

## 4. Phạm vi thay đổi

- Sửa ba tệp backend ở bảng trên và `BE/tests/codebaseOptimization.test.js`. Tạo plan, Guide và biên bản review. Cập nhật liên kết trong báo cáo hậu kiểm.
- Giữ schema, phân quyền và lịch sử. Kiểm rộng hơn plan ở ca tạo giỏ, từ hai lên năm yêu cầu sau khi phát hiện deadlock. Khi tạo giỏ trùng, câu lệnh chỉ ghi lại cùng `user_id` để lấy khóa, giữ timestamp.
- Có thể hoàn tác đúng các hunk của đợt này. Các sửa đổi tối ưu và Shipper có sẵn là một phần của baseline.

## 5. Kiểm chứng

| AC | Bằng chứng |
| --- | --- |
| AC-01 | Test checkout lấy khóa trước ở ba thao tác. Test ngược xác nhận PUT lấy khóa trước, checkout mua đúng số lượng 2. |
| AC-02 | Năm POST cùng tạo một giỏ, đủ năm món. Phép thử thêm 20 nhóm năm yêu cầu trên MySQL tạm giữ đủ cả 100 lượt thêm. Test rollback khi đọc lại giỏ vẫn qua. |
| AC-03 | Kiểm HTTP cho cặp ID sai, ID không tồn tại, cặp đúng và bỏ biến thể. Test multipart xác nhận 400, thư mục upload rỗng và số bản ghi media giữ nguyên. |

- Backend **216/216**, frontend **32/32**. ESLint, production build trong bộ nhớ, `node --check` và các phép kiểm Git đều qua.
- [Review độc lập](../code-reviews/2026-12-05-sua-tranh-chap-gio-va-bien-the-review-code-review.md) đã rà Standards và Spec. Điểm dừng chờ người dùng nghiệm thu.
