# Code review độc lập — Tối ưu codebase TechStore

Ngày tạo 05/12/2026 · Phạm vi OPT-004 đến OPT-013 · Baseline HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9` và fingerprint worktree `384c2bb586971d7ca34140d18b52512be0e7dd4fb7a005dcc54b8aad5eaabe02`.  
Nguồn yêu cầu [kế hoạch gốc](../../CODEBASE_OPTIMIZATION_PLAN.md) và [Code Review Guide](../code-changes/2026-12-05-toi-uu-codebase-change-log.md).

## Findings

| Mức | Trục | Điểm rà soát | Kết quả |
| --- | --- | --- | --- |
| Medium | Standards | `BE/tests/codebaseOptimization.test.js:49,93` · Teardown cũ có thể thử xóa schema đã tồn tại khi CREATE thất bại. Điều kiện cố định host loopback cũng không tương thích hostname MySQL của CI. | Đã sửa. Chỉ xóa schema do lượt test hiện tại tạo, đóng kết nối trong `finally` và dùng host do runner cấu hình. Runner của lượt này chỉ dùng loopback. |
| Low | Standards và Spec | `BE/tests/codebaseOptimization.test.js:175` · Ca tranh kho ban đầu chỉ có một SKU, chưa thử thứ tự khóa khác nhau. | Đã bổ sung hai SKU với thứ tự thêm ngược nhau, kiểm giỏ bên thua và số tồn của cả hai SKU. |
| Low | Spec | `BE/tests/codebaseOptimization.test.js:128,222,287` · Cần bằng chứng thêm cho giỏ thiếu sản phẩm, rollback khi đọc lại giỏ, JSON lịch sử đầy đủ, TTL và HTTP khi dùng lại mã. | Đã bổ sung test giỏ và OTP, reviewer so JSON lịch sử và số lần đọc ID với baseline. |

Hai phiên review độc lập đọc yêu cầu, source, test và diff chưa commit. Review giới hạn ở chín tệp source và một tệp test của đợt này, loại trừ các thay đổi Shipper và OPT-001 đến OPT-003 có sẵn.

## Standards

- Backend giữ CommonJS, truy vấn trong service và quyền ở route/middleware. Checkout khóa các biến thể tăng dần theo ID, tương thích hướng khóa trong hủy đơn. Like khóa đúng dòng review bên trong transaction.
- DDL sinh trong bộ nhớ khớp baseline. Rà diff và dấu vân tay xác nhận phạm vi, giữ hunk Shipper có sẵn.
- Các findings về fixture đã được xử lý. Không có Blocker hoặc High còn mở trong phạm vi đã triển khai.

## Spec

- AC-004 đến AC-006, AC-008 đến AC-011 và AC-013 có bằng chứng trong Guide. Reviewer đối chiếu độc lập các option ORM và JSON của feed, giỏ, lịch sử bằng fixture dùng cùng dữ liệu cho baseline và bản hiện tại.
- AC-007 chờ xác nhận về bản demo hoặc script ngoài repo. AC-012 đã tái hiện lỗi trên MySQL cô lập, chờ quyết định về phương thức thanh toán. Hai điểm này chưa đủ điều kiện nghiệm thu tính năng.
- Backend qua 208/208 test trên MySQL 8.0 tạm. Frontend qua 32/32 test, lint và Vite production build. Smoke test Chrome ở ba kích thước kiểm tăng số lượng, tổng tiền, badge và tràn ngang với API giả lập. Các phép đo DB dùng fixture cục bộ và SMTP được giả lập.

Kết luận **Đạt đối với các mốc đã triển khai**. Hai mốc khảo sát chờ quyết định của người dùng.

## Cập nhật sau review

Người dùng yêu cầu xóa file mock ở OPT-007. Agent triển khai đã tự kiểm tham chiếu, test frontend 32/32, lint, production build và fixture xuất CSV. Kết luận review độc lập ở trên phản ánh thời điểm trước khi xóa. OPT-012 vẫn chờ quyết định về phương thức thanh toán.

## Hậu kiểm nghiệp vụ theo Ponytail Review

Ngày 05/12/2026 · Nhánh `UI/Shipper_UI` · HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`. Kiểm các luồng dự án trên worktree sau tối ưu. Loại OPT-012 theo yêu cầu. Không chỉnh source hoặc test trong lượt review.

### Cần sửa

1. **High · Checkout làm mất lần sửa giỏ đã báo thành công.** `BE/src/services/client/orderService.js:createOrder:70,194` và `BE/src/services/client/cartService.js:updateCartItemQuantity:232,290`.
   - Checkout khóa dòng giỏ rồi đọc mục giỏ. Luồng sửa số lượng đọc giỏ thường nên có thể ghi qua một giao dịch khác.
   - Fixture bắt checkout dừng sau khi đọc 1 sản phẩm. Tab khác sửa thành 3 và nhận HTTP 200. Checkout sau đó trả 201 với số lượng 1, giỏ trống.
   - Cho thao tác ghi giỏ và checkout lấy cùng khóa dòng giỏ trước khi đọc mục. Giữ thứ tự khóa đồng nhất và bổ sung hồi quy HTTP cho hai thao tác chồng nhau.
   - Nếu giữ nguyên, người dùng có thể mất một chỉnh sửa vừa được xác nhận và nhận số lượng khác kỳ vọng.

2. **Medium · Review lưu biến thể thuộc sản phẩm khác.** `BE/src/services/client/reviewService.js:createReview:125,130`.
   - Review kiểm việc mua theo sản phẩm và lưu riêng biến thể tùy chọn. Validator chỉ kiểm định dạng ID.
   - Fixture mua và nhận sản phẩm 1, rồi gửi `productId: 1, productVariantId: 3` với biến thể 3 thuộc sản phẩm 2. API trả 201 và lưu cả cặp ID cùng cờ đã mua.
   - Khi có biến thể, kiểm ID biến thể thuộc đúng sản phẩm trong giao dịch tạo review. Trả 400 nếu sai cặp. Giữ quyền review không kèm biến thể.
   - Nếu giữ nguyên, dữ liệu review theo biến thể có thể mâu thuẫn với sản phẩm đang được đánh giá.

Cả hai tình huống cho cùng kết quả khi nạp riêng bản cũ của order service và review service từ HEAD vào cùng fixture, đồng thời dùng cùng phần còn lại của ứng dụng. Kết quả này xác nhận hai lỗi đã tồn tại trong logic trước tối ưu. Các test tái hiện chạy từ bộ nhớ trên MySQL riêng.

### Kết quả chạy lại

| Phạm vi | Kết quả |
| --- | --- |
| Backend/MySQL 8.0 cô lập | 208/208. Bao phủ OTP, phiên và quyền, catalog, giỏ, checkout, quản trị đơn, hủy/hoàn tồn, Shipper, review, lịch sử và hàng đợi email. |
| Frontend | 32/32. Bao phủ phiên, tìm kiếm, giỏ/checkout, danh sách và chi tiết đơn, ảnh và preset banner. ESLint và production build qua. |
| Luồng COD bổ sung qua HTTP thật | Feed → thêm 2 sản phẩm → đặt COD → Admin duyệt và chuyển giao → Shipper nhận, giao và xác nhận thu tiền → khách thấy completed/paid, viết review đã mua → Admin duyệt. Tổng tiền, tồn kho và giỏ khớp kỳ vọng. |
| Ba ca HTTP bổ sung | Một luồng COD đạt. Hai ca kỳ vọng từ chối review sai biến thể và giữ thay đổi giỏ thất bại như findings trên. |
| Kiểm tra tĩnh | `node --check` qua ở 129 tệp JS backend. `git diff --check` và `git diff --cached --check` qua. |

Giả định nhiều người mua và một khách có thể thao tác qua hai tab. Repo không có ngưỡng lưu lượng production để đối chiếu. Hậu kiểm chưa chạy E2E toàn bộ bằng trình duyệt, SMTP hoặc bản đồ thật và chưa đo tải production.

**Kết luận hậu kiểm. Cần sửa 1 và 2 trước khi nghiệm thu toàn bộ nghiệp vụ.**

Hai findings trên đã được sửa và qua hồi quy ở mốc kế tiếp. [Code Review Guide](../code-changes/2026-12-05-sua-tranh-chap-gio-va-bien-the-review-change-log.md)
