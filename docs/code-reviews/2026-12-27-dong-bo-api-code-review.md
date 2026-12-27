# Review độc lập · M5 Đánh giá sản phẩm trong khu quản trị

Ngày tạo 27/12/2026 · Worktree `refactor/restfull-api` · HEAD `2b4e202a829f98d9acaba75f56651159be70eae9`. Hai reviewer đọc diff worktree so với HEAD và các file mới thuộc M5. [Plan](../task-plans/2026-12-26-dong-bo-api-plan.md#thiết-kế-màn-hình-đánh-giá) · [Guide](../code-changes/2026-12-26-dong-bo-api-change-log.md#mốc-5--màn-hình-đánh-giá-trong-khu-quản-trị)

**Đạt trong phạm vi M5.** Hai phát hiện đã được đóng. Chờ người dùng nghiệm thu.

## Standards

- **Medium, đã đóng.** Chuỗi liền hợp lệ trong tiêu đề, tên người dùng hoặc phản hồi có thể tràn khỏi thẻ. Thẻ kế thừa `overflow-wrap: anywhere` xuống nội dung. Chrome kiểm chuỗi 255 và 1.000 ký tự ở 390, 768 và 1440 px. [commentItem.jsx · CommentItem](../../FE/my-app/src/components/comments/commentItem.jsx#L93)
- **Low, đã đóng.** Trạng thái tải và lỗi lần đầu thiếu thông báo ngữ nghĩa. Bổ sung `status` cho tải và `alert` cho lỗi, ẩn skeleton khỏi công nghệ hỗ trợ. Test kiểm cả hai vai trò. [commentSection.jsx · CommentSection](../../FE/my-app/src/components/comments/commentSection.jsx#L58) · [adminReviews.test.mjs](../../FE/my-app/tests/adminReviews.test.mjs#L85)

## Spec

- **AC-05A.** Guard route và menu dùng cùng đường dẫn. BE kiểm quyền ghi. Chrome kiểm Admin, Staff legacy và khách vãng lai. API thật trả 401/403 cho phiên thiếu quyền.
- **AC-05B.** Test FE kiểm lọc, URL, tháo request cũ, thử lại và rỗng. Chrome kiểm chọn sản phẩm qua menu rồi tải đúng ID.
- **AC-05C.** API 400 và 503 giả lập đều giữ bản nháp. Chrome gửi hai lần liên tiếp chỉ tạo một POST 201 và một bản ghi. Browser context thứ hai nhìn thấy phản hồi.
- **AC-05D.** Phát hiện tràn ngang đã đóng theo mục Standards. Chrome kiểm Tab, vùng chạm, tạo và thích đánh giá ở trang sản phẩm.

Reviewer chạy lại `node --test tests/adminReviews.test.mjs` và hai file `adminReviews.test.mjs`, `authSession.test.mjs` tương ứng, đạt 3/3 và 17/17. Hai lượt đều kiểm lại source sau sửa. Lượt triển khai chạy FE 76/76, BE 245/245, lint, build và Chrome như trong Guide. Chưa thử trình đọc màn hình hoặc production.
