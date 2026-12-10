# Code review độc lập — Sửa tranh chấp giỏ và biến thể review

Ngày 05/12/2026 · [Plan](../task-plans/2026-12-05-sua-tranh-chap-gio-va-bien-the-review-plan.md) · [Guide](../code-changes/2026-12-05-sua-tranh-chap-gio-va-bien-the-review-change-log.md) · HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`, worktree `UI_Shipper` với thay đổi đã có trước.

## Findings và xử lý

| Mức | Điểm rà soát | Kết quả |
| --- | --- | --- |
| Cao | `BE/src/services/client/cartService.js:getOrCreateCartForUpdate:25` · Bản sửa đầu dùng `findOrCreate` với khóa ghi. Năm lượt cùng khởi tạo có thể gặp deadlock khi nâng khóa sau lỗi trùng khóa duy nhất. | Đã xử lý bằng cập nhật trùng khóa không đổi `user_id` trong READ COMMITTED. Kiểm 20 nhóm, mỗi nhóm năm yêu cầu qua MySQL. |
| Thấp | `BE/tests/codebaseOptimization.test.js:373` · Fixture ban đầu mới kiểm checkout lấy khóa trước. | Đã bổ sung chiều PUT lấy khóa trước. Checkout lấy số lượng mới. |
| Thấp | `BE/tests/codebaseOptimization.test.js:54` · Helper hẹn mở khóa dùng API Promise cần Node 22. | Đã đổi sang `new Promise` theo yêu cầu Node hiện có. |

## Standards

Reviewer độc lập đã rà thứ tự khóa, đường tạo giỏ, ranh giới controller/service và file upload. Cả POST, PUT và DELETE lấy khóa giỏ trước khi đọc mục. Controller chỉ dọn file do Multer ghi cho lỗi biến thể vừa thêm. Không có finding còn mở.

## Spec

Reviewer độc lập xác nhận phân quyền và các trường phản hồi giữ ngữ nghĩa trong plan. Ca sai biến thể trả 400, nhánh được phép bỏ biến thể và logic cờ đã mua vận hành như yêu cầu. Hai thiếu sót của fixture đã được xử lý và suite chạy lại.

Backend 216/216 trên MySQL cô lập. Frontend 32/32, lint/build và kiểm tra Git qua. Kết luận **Đạt**, chờ nghiệm thu. Chưa đo tải production.
