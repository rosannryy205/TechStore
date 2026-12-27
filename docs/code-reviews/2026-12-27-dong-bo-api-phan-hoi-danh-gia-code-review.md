# Review độc lập · Phần xử lý lỗi phản hồi đánh giá

Ngày tạo 27/12/2026 · Mốc 5 · Baseline `2b4e202a829f98d9acaba75f56651159be70eae9` · Worktree `refactor/restfull-api`

**Đạt trong phạm vi form dùng chung.** Màn hình quản trị vẫn ở bước thiết kế. Người dùng bỏ qua banner, nên diff thử nghiệm banner đã được hoàn lại. [Plan](../task-plans/2026-12-26-dong-bo-api-plan.md) · [Guide](../code-changes/2026-12-26-dong-bo-api-change-log.md#mốc-5--phần-xử-lý-lỗi)

## Standards

- **Medium, đã đóng.** Skeleton khi tải lại một phản hồi làm unmount các dòng khác và làm mất bản nháp. Hook giữ các dòng của cùng sản phẩm trong lúc tải lại, kể cả khi tải lại lỗi. [useProductReviews.js](../../FE/my-app/src/hooks/client/useProductReviews.js#L24)
- **Low, đã đóng.** Thông báo phản hồi chưa xác nhận lưu từng yêu cầu tải lại nhưng không có nút trong danh sách có dữ liệu. Đã bổ sung thao tác tải lại giữ bản nháp. [commentSection.jsx](../../FE/my-app/src/components/comments/commentSection.jsx#L134)

## Spec

- Đã kiểm bản nháp, chống gửi lặp và xác nhận thành công qua ID từ API. Test bao 503, 201 thiếu ID, tải lại thất bại và bản nháp thứ hai khi bản thứ nhất gửi thành công. [authSession.test.mjs](../../FE/my-app/tests/authSession.test.mjs#L214)
- Không còn phát hiện mở cho phần form. Quyền và hợp đồng API giữ nguyên, banner ngoài phạm vi cuối. Màn hình quản trị mới và thử hai phiên sẽ được review ở mốc triển khai.

Hai lượt review đọc diff và test. Kiểm cú pháp và diff đạt. Phiên triển khai chạy BE/FE, lint và build, kiểm trình bày thẻ phản hồi bằng Chrome. Reviewer chưa tự chạy MySQL hoặc Chrome.
