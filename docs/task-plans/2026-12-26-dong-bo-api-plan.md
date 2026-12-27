# Đồng bộ API TechStore · 26/12/2026

Mốc 1–4 đã triển khai, chờ nghiệm thu. Ngày 27/12/2026, người dùng chốt bỏ qua banner vì chưa có API và yêu cầu màn hình đánh giá trong khu quản trị. Chỉ dẫn “tiếp tục thực hiện M5” xác nhận triển khai phần màn hình theo thiết kế dưới đây. Route, màn hình và test FE đã có trong worktree khi tiếp tục. Worktree refactor-restfull-api, HEAD 2b4e202a829f98d9acaba75f56651159be70eae9, package-lock.json root sửa sẵn. Xem [báo cáo trước sửa](../code-reviews/2026-12-26-dong-bo-api-code-review.md), [quyết định người dùng](../interviews/2026-12-26-dong-bo-api-interview.md) và [kết quả các mốc](../code-changes/2026-12-26-dong-bo-api-change-log.md).

## Mục tiêu và luồng

Giữ nghiệp vụ, endpoint, quyền, schema và các alias cũ. FE component → hook → services/api → httpClient → BE route, middleware, validator → controller → service → model. Lỗi đầu vào dừng trước ghi dữ liệu. Lỗi khác qua errorHandler → status/payload → hook hiển thị, không báo thành công khi ghi thất bại.

## Mốc và điều kiện

Ngày 26/12/2026, người dùng duyệt bỏ Bank Transfer khỏi checkout và trả HTTP 400 cho `payment_method: "bank"`, giữ COD, VNPay và MoMo ở API. Mốc 2 đã triển khai và kiểm chứng. Ca hồi quy nằm trong suite checkout hiện có. [Kết quả mốc 2](../code-changes/2026-12-26-dong-bo-api-change-log.md#mốc-2--checkout-cod)

1. **AC-01 · chỉ test OTP**. BE/tests/internalAccountApproval.test.js:62–78 đang mock Nodemailer, trong khi BE/src/services/client/emailService.js:89–106 gửi qua Resend. Chặn đúng request Resend bằng mock trong suite với cấu hình giả, chuyển tiếp HTTP loopback tới Express thật, phục hồi mock sau test. Kiểm người nhận, mã 6 số, gửi thành công → 200 → xác minh → 201 chờ duyệt. Nhà cung cấp lỗi → 500, không báo đã gửi. Giữ assertion cũ về OTP, vai trò, thử lại và giao dịch. Không gửi mail thật, không sửa production. Chạy suite riêng rồi npm test trên MySQL cô lập, mục tiêu hết 7 lỗi và không phát sinh lỗi mới.
2. **AC-02 · thanh toán**. Đã đạt. Dùng [plan COD](2026-12-05-thanh-toan-cod-checkout-plan.md) cho PaymentMethodSelector và createOrderRules. COD → 201, bank → 400 giữ giỏ, tồn, đơn. Giữ vnpay/momo.
3. **AC-03 · danh mục và bộ lọc**. Đã duyệt nhập mã và nhãn riêng, đã kiểm chứng. Tạo name=color, display_name=Màu sắc, options gồm hai giá trị → tải lại đủ hai giá trị. Thiếu nhãn trả 400. URL ảnh qua helper sẵn có. Tối đa 10 ảnh, mỗi ảnh nhỏ hơn 5 MiB theo giới hạn thực tế của Multer. Tìm đơn đếm sau trim và giữ truy vấn gần nhất khi vượt 100 ký tự. Thương hiệu và danh mục hiện lỗi validator, thương hiệu mới đứng đầu. [Kết quả mốc 3](../code-changes/2026-12-26-dong-bo-api-change-log.md#mốc-3--danh-mục-và-bộ-lọc)
4. **AC-04 · HTTP và phiên**. Người dùng đã duyệt và mốc đã kiểm chứng. Login, gửi OTP, đăng ký khách dùng httpClient qua service. Client giữ status/payload, chấp nhận 204/205, từ chối 2xx sai JSON và bỏ phản hồi request đã hủy. Login đọc lại phiên kể cả khi cookie có thể đã nhận nhưng body sai. Hồ sơ đã lưu có cảnh báo riêng nếu đọc phiên lỗi. Validator hồ sơ và biến thể, TTL, CORS và quyền nằm ngoài diff. [Kết quả mốc 4](../code-changes/2026-12-26-dong-bo-api-change-log.md#mốc-4--http-client-và-phiên)
5. **AC-05 · phản hồi đánh giá trong khu quản trị**. Admin chọn sản phẩm rồi trả lời đánh giá. Form phản hồi giữ bản nháp nếu POST lỗi, chặn yêu cầu trùng khi đang gửi và tải lại khi API xác nhận. Bỏ qua banner theo quyết định ngày 27/12. [Code Review Guide](../code-changes/2026-12-26-dong-bo-api-change-log.md#mốc-5--màn-hình-đánh-giá-trong-khu-quản-trị)

### Thiết kế màn hình đánh giá

**Mục tiêu.** Admin chọn một sản phẩm và trả lời đánh giá trong khu quản trị. Tái sử dụng liên kết `/admin/comments` đang có trong nhóm **Tương tác & Hỗ trợ**, đổi nhãn thành **Đánh giá sản phẩm**. Trang chi tiết sản phẩm vẫn dùng luồng khách hiện tại.

**Bố cục.** Tiêu đề **Đánh giá sản phẩm** → ô **Tìm sản phẩm theo tên hoặc mã** → danh sách khớp tên kèm ID → danh sách đánh giá của sản phẩm đã chọn. Mỗi thẻ hiển thị khách, số sao, trạng thái, nội dung, ảnh và phản hồi hiện có. Nút **Trả lời** mở ô soạn tại thẻ đó. Khu chọn sản phẩm ở trên cùng trên mọi màn hình, thẻ xếp một cột và điều khiển chạm tối thiểu 44 px theo `DESIGN.md`. Giữ phân đoạn «Xem thêm» hiện có. Không thêm tìm kiếm toàn bộ đánh giá hoặc thao tác duyệt/xóa.

**Tìm đánh giá.** Nạp danh sách một lần từ `GET /api/admin/products`, ánh xạ `id` và `name`, lọc ngay trên FE theo tên hoặc ID. Admin chọn sản phẩm rõ ràng trước khi gọi `GET /api/reviews?productId=:id`. Lưu ID sản phẩm đã chọn trong query `productId` để tải lại hoặc mở lại cùng danh sách. Backend hiện trả đánh giá theo từng sản phẩm, bao gồm trạng thái và phản hồi. Chưa có API tìm đánh giá trên toàn danh mục, nên không tạo thêm contract.

**Ranh giới kỹ thuật.** `App.jsx` dùng `RequireRole` hiện có cho route mới. `adminTaskAccess.js` kiểm riêng `/admin/comments` trước nhánh quyền legacy để Staff không thấy menu. `headerAdmin.jsx` dùng danh sách menu sẵn có. Page dự kiến `pages/admin/reviews/reviewManagement.jsx` điều phối hook chọn sản phẩm, `adminProductService.getProducts` và `useProductReviews`. Tách chế độ trình bày của `CommentSection` để khu quản trị dùng thẻ và form phản hồi hiện có, không hiện nút Thích hoặc form tạo đánh giá của khách. Kiểm tra quyền ghi vẫn do `requireAuth → requireAdmin` của `POST /api/reviews/:id/replies`.

| AC | Cách kiểm chứng |
| --- | --- |
| AC-05A · phạm vi và quyền | Admin mở được từ menu hoặc URL trực tiếp. Staff kể cả legacy không thấy mục và không mở route. Khách chưa đăng nhập quay lại luồng login nội bộ. POST trái quyền vẫn bị BE từ chối. |
| AC-05B · tìm theo sản phẩm | Tìm theo tên/ID, chọn một kết quả và xác nhận chỉ gọi GET với ID đã chọn. Chuyển sản phẩm trong lúc request chờ, response cũ không ghi đè. Có trạng thái chưa chọn, đang tải, rỗng, lỗi và thử lại. |
| AC-05C · phản hồi | Admin gửi nội dung hợp lệ → 201 → thấy phản hồi sau GET. Gửi trùng khi đang chờ chỉ tạo một request. 400 hoặc 503 giữ bản nháp và hiện lỗi. Xác nhận phản hồi đã lưu vẫn thấy trong phiên trình duyệt thứ hai. |
| AC-05D · hồi quy | Trang sản phẩm giữ flow tạo/thích của khách. Kiểm di động, tablet và desktop, Tab tới ô soạn và gửi bằng bàn phím. Chạy suite BE/FE, lint và build. |

**Rủi ro và khôi phục.** API sản phẩm hiện trả cả danh sách nên chọn sản phẩm tải toàn bộ một lần. Kiểm với dữ liệu mẫu lớn hơn trước khi cân nhắc phân trang phía server. Nếu cần hoàn tác, tháo route/menu và phần tích hợp UI tương ứng. Giữ API và dữ liệu phản hồi đã lưu. Sau duyệt, triển khai một mốc FE và review độc lập.

Dừng sau từng mốc. Kiểm diff, node --check khi sửa BE, npm test hai phía, lint/build FE, thử HTTP thành công và lỗi, kiểm UI theo DESIGN.md khi đổi giao diện. Cập nhật Guide rồi review độc lập trước nghiệm thu. Rủi ro gồm mock che lỗi, mất tương thích và xóa nhầm phiên. Hoàn tác đúng phần diff của mốc theo cặp FE/BE, giữ thay đổi có trước, không reset hay thay dữ liệu.
