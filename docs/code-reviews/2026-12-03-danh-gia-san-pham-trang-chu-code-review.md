# Code review — Đánh giá sản phẩm trên trang chủ Client

Tạo ngày 2026-12-03. Hai reviewer độc lập kiểm tra worktree `chuc-nang-reviews` theo hai trục. [Plan đã duyệt](../task-plans/2026-12-03-danh-gia-san-pham-trang-chu-plan.md) · [Code Review Guide](../code-changes/2026-12-03-danh-gia-san-pham-trang-chu-change-log.md).

Baseline `a1960e2fe680ac94deeaa2f428545bf770a4bab9`. Dùng `git diff a1960e2fe680ac94deeaa2f428545bf770a4bab9 -- BE/src FE/my-app/src` và đọc thêm ba file source/test mới chưa được Git theo dõi. `package-lock.json` tại root có diff trước task. Standards đối chiếu `AGENTS.md`, ADR 0001 và cấu hình ESLint. Spec đối chiếu yêu cầu trong chat, biên bản phỏng vấn, kế hoạch, source và test.

## Standards

**Low, đã đóng — Focus khi thử lại.** `FE/my-app/src/components/client/home/homeReviewSection.jsx:handleRetry:10`. Bấm Enter vào “Thử lại” làm nút biến mất khi skeleton hiện, khiến focus quay về `body`. Code hiện chuyển focus về tiêu đề khối trước khi tải lại. Reviewer xác nhận trên component thật qua JSDOM. Kiểm tra Orca xác nhận Enter giữ focus ở tiêu đề trong lúc API chậm và chỉ gửi một yêu cầu đánh giá.

Điều kiện SQL là tĩnh, `EXISTS` giữ một dòng cho mỗi Review qua nhiều Variant, payload có danh sách trường công khai. Hook giới hạn kết quả tương ứng với lượt đang hiển thị và hủy request khi rời trang. `git diff --check`, `node --check` và ESLint các file FE liên quan đều đạt. Chưa đo kế hoạch thực thi trên dữ liệu cửa hàng.

**Kết luận Standards — Đạt.** Một finding Low đã đóng. Không có Blocker, High hoặc Medium.

## Spec

**Low, đã đóng — Kiểm thử thứ tự giữa nhiều Product.** `BE/tests/homeReviews.test.js:160`, test giới hạn sáu đánh giá. Trước khi sửa, fixture chỉ chứa các Review hợp lệ của một Product và khó phát hiện hồi quy nếu về sau áp dụng giới hạn riêng từng Product. Fixture hiện gồm hai Product đủ điều kiện và xác nhận Review mới nhất thuộc Product thứ hai đứng đầu kết quả chung. Reviewer chạy lại và thấy 5/5 test API đạt.

| AC | Bằng chứng |
| --- | --- |
| AC-01 | HTTP không cookie, kiểm tra toàn bộ shape của response và tập rỗng. |
| AC-02 | Kiểm tra `pending`/`rejected`, trạng thái Product/Brand/Category/Variant và Product có Variant hoạt động hết hàng. |
| AC-03 | Tối đa 6 Review theo mới nhất, phá hòa theo ID, nhiều Product và Variant, giữ điểm sao thấp. |
| AC-04 | Orca kiểm tra 1440/768/390 px, tên người viết, nhãn mua hàng, trích đoạn dạng văn bản và mở đúng Product bằng Enter. |
| AC-05 | Orca kiểm tra tải chậm, điều hướng rời trang khi đang tải, tập rỗng, lỗi 503 và thử lại với đúng một request. |
| AC-06 | API cũ vẫn kiểm tra `productId`. Suite quyền tài khoản đạt. Smoke qua HTTP đăng nhập, gửi Review `pending`, thấy Customer bị 403 khi duyệt và Admin duyệt được. Trình duyệt đọc Review tại chi tiết Product. |

**Kết luận Spec — Đạt.** Một finding Low đã đóng. Không phát hiện phần thiếu hoặc vượt phạm vi.

## Kiểm chứng và giới hạn

- Reviewer chạy `git diff --check`, kiểm tra cú pháp/ESLint, `node --test tests/homeReviews.test.js` và `accountStatusAuth.test.js`. Lượt kiểm tra cuối của Coding Agent chạy toàn bộ suite BE 197/197, FE 32/32, lint và build thành công.
- Luồng trình duyệt chạy FE, Express và MySQL với dữ liệu thử cục bộ. Lỗi 503, dữ liệu rỗng và độ trễ được giả lập ở lớp test. Chưa kiểm tra môi trường triển khai.
- Các findings đã được kiểm tra lại. Chờ người dùng nghiệm thu.
