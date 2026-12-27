# Code Review Guide — Chú thích nghiệp vụ và điều phối Skill
Ngày tạo 2026-12-16 | Mốc duy nhất | Plan theo yêu cầu trực tiếp, chỉ sửa tài liệu và comment | Baseline `b74c7350f50175ea03c66ec3b141f1301b527ace` | Worktree `TechStore/docs-codebase-logic-documentation` trên nhánh `docs/codebase-logic-documentation`

Đã triển khai và tự kiểm tra. Chờ người dùng nghiệm thu.

## 1. Điều cần biết trước khi duyệt

- **Sau PR #31**, [validator thanh toán](../../BE/src/validators/orderValidators.js#L43) chỉ nhận `cod`, `vnpay`, `momo`. `bank` trả 400 theo [ca hồi quy](../../BE/tests/codebaseOptimization.test.js#L451). [Biểu thức kiểm tra số điện thoại](../../BE/src/validators/orderValidators.js#L28) vẫn chứa dấu gạch đứng trong lớp ký tự. [Đồng bộ API · M2](2026-12-26-dong-bo-api-change-log.md#mốc-2--checkout-cod)

- **Đã tái hiện tại mốc 16/12** bằng cách gọi `createOrderRules()` với tên và địa chỉ hợp lệ. Validator ở mốc đó chấp nhận cả số `0|12345678` và phương thức `bank` trong hai ca riêng. Dấu gạch đứng nằm trong lớp ký tự. `BE/src/models/orderModel.js:56` và `BE/src/services/orderStatusService.js:36` chỉ có cod, vnpay, momo. Chưa thử ghi đơn bank vào DB.
- **Qua đọc mã** nếu sale_price lớn hơn giá niêm yết, tìm kiếm dùng giá niêm yết còn giỏ và đơn dùng giá cao hơn. Đối chiếu `BE/src/services/client/productSearchService.js:32`, `FE/my-app/src/hooks/client/useCart.js:81`, `BE/src/services/client/orderService.js:122`. Validator tạo sản phẩm mới kiểm tra cú pháp JSON của variants.
- **Giới hạn sẵn có** kho quản trị dùng dữ liệu mẫu, banner có thể lưu cục bộ, lỗi giao dịch sản phẩm không tự xóa ảnh đã upload. Với ma trận biến thể, giới hạn 500 dòng được kiểm sau khi đã sinh tổ hợp, bỏ một chiều có thể giữ dòng đầu trong nhiều dòng khớp. Chưa thử tải lớn.
- Các điểm còn lại được ghi nhận để người dùng quyết định riêng. Đã khảo sát cấu trúc 362 tệp JS/JSX/MJS gồm test và cấu hình, đọc sâu luồng chính cùng 5 ADR, bổ sung hoặc sửa chú thích ở 38 tệp. Không đánh giá thủ công từng dòng của toàn bộ dự án.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Tra cứu quy tắc nghiệp vụ | Phải đọc chéo nhiều tầng, vài mô tả sai | Giải thích điều kiện và lỗi ngay tại điểm quyết định, giữ nguyên mã chạy | AC-01 |
| Điều phối Skill | Thiếu trình tự chung tại root | Tự khám phá, chọn, đọc, thực hiện, xử lý xung đột, dự phòng và báo cáo | AC-02 |
| Hồi quy | Bộ test hiện có | Giữ nguyên test, API, quyền, DB và cấu hình | AC-03 |

## 3. Luồng xử lý

- Khách gửi thông tin nhận hàng → controller lấy chủ giỏ từ phiên → service khóa giỏ → tính giá và cập nhật kho có điều kiện → ghi chi tiết, xóa món → commit → đọc lại đơn.
- Ví dụ còn 2, mua 2 → cập nhật thành công đưa tồn về 0. Nếu giỏ khác mua hết trước khi ghi → UPDATE không khớp → rollback cả đơn. Nếu chỉ lỗi đọc sau commit, cần kiểm tra lịch sử trước khi thử lại.
- Task Agent → kiểm danh mục và nguồn → đối chiếu mô tả → đọc hướng dẫn cần dùng → chạy phần hợp lệ → báo bằng chứng. Khi gặp Skill chỉ hỗ trợ cài đặt, tiếp tục khảo sát bằng Git và trình phân tích cú pháp có sẵn.

## 4. Mở code theo thứ tự này

| Ưu tiên | File, hàm và dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `AGENTS.md:62`, Mục 1.7 | Phân biệt nguồn, quyền và bước thực thi | Báo đã dùng Skill chỉ mới thấy tên | Đối chiếu ví dụ và danh mục phiên |
| Cao | `BE/src/middleware/requireAuth.js:7`, requireAuth | Nạp trạng thái tài khoản hiện tại | Quyền lỗi thời | Xem accountStatusAuth.test.js |
| Cao | `BE/src/services/client/orderService.js:172`, createOrder | Chặn tranh chấp tại UPDATE | Bán quá tồn | Theo dõi nhánh updated bằng 0 |
| Cao | `BE/src/services/orderStatusService.js:109,131`, finishDelivery và cancelOrder | Thu COD và xử lý hủy lặp | Sai thanh toán, hoàn kho hai lần | Xem orderStatusApproval.test.js |
| Vừa | `FE/my-app/src/hooks/client/useCart.js:22`, useCart | Ẩn giỏ khác chủ ngay khi render | Hiển thị thông tin phiên trước | Xem authSession.test.mjs |

Tự review — Khi thử hủy lại cùng mã nhưng khác lý do, service trả gì? Cờ quyền trên danh sách còn đủ khi Staff vừa bị thu hồi quyền không?

## 5. Phạm vi thay đổi

Các tệp sửa dưới đây gồm một tệp quy tắc và 38 tệp chỉ thay comment. Thêm duy nhất `docs/code-changes/2026-12-16-chu-thich-nghiep-vu-va-dieu-phoi-skill-change-log.md` để ghi bằng chứng. Không xóa tệp. Thay đổi có sẵn ở `package-lock.json` tại root giữ nguyên, không thuộc task.

| File | Nội dung thay đổi | Mục đích |
| --- | --- | --- |
| [`AGENTS.md`](../../AGENTS.md) | Thêm Mục 1.7 | Chọn và kiểm chứng Skill theo nguồn của phiên |
| [`BE/src/middleware/requireAuth.js`](../../BE/src/middleware/requireAuth.js) | Đọc lại tài khoản sau khi xác minh JWT | Phân biệt mất phiên với lỗi truy vấn |
| [`BE/src/middleware/requireOrderOperator.js`](../../BE/src/middleware/requireOrderOperator.js) | Tách quyền xem và duyệt | Giải thích giới hạn của cờ quyền |
| [`BE/src/middleware/errorHandler.js`](../../BE/src/middleware/errorHandler.js) | Mã lỗi hủy đơn trong phản hồi 5xx | Để FE nhận biết kết quả đã xác định |
| [`BE/src/services/client/authService.js`](../../BE/src/services/client/authService.js) | Thứ tự xác thực và xét cổng đăng nhập | Xác định nguồn vai trò cho phép |
| [`BE/src/services/client/registerService.js`](../../BE/src/services/client/registerService.js) | Thời điểm đánh dấu OTP đã dùng | Giải thích đăng ký lại sau lỗi |
| [`BE/src/utils/userSerializer.js`](../../BE/src/utils/userSerializer.js) | Chọn trường được phép xuất | Tránh lộ cột mới qua API |
| [`BE/src/routes/admin/productRoutes.js`](../../BE/src/routes/admin/productRoutes.js) | Thứ tự kiểm quyền, upload và kiểm tra dữ liệu | Xác định khi nào ảnh được ghi |
| [`BE/src/validators/productValidators.js`](../../BE/src/validators/productValidators.js) | Giới hạn kiểm tra JSON | Phân biệt cú pháp với kiểm tra giá, kho |
| [`BE/src/services/admin/productServive.js`](../../BE/src/services/admin/productServive.js) | Phạm vi giao dịch tạo sản phẩm | Phân biệt dữ liệu SQL và ảnh trên đĩa |
| [`BE/src/services/client/productSearchService.js`](../../BE/src/services/client/productSearchService.js) | Biến thể giảm giá và thứ tự trả về | Giải thích vì sao nhãn và giá có thể thuộc hai SKU |
| [`BE/src/services/client/cartService.js`](../../BE/src/services/client/cartService.js) | Khóa giỏ và cộng dồn số lượng | Phân biệt thêm vào giỏ với giữ hàng |
| [`BE/src/controllers/client/orderController.js`](../../BE/src/controllers/client/orderController.js) | Nguồn danh tính và tổng tiền | Xác định dữ liệu do server quyết định |
| [`BE/src/validators/orderValidators.js`](../../BE/src/validators/orderValidators.js) | Ghi chú chênh lệch với ENUM tại mốc 16/12 | Chú thích đã được bỏ khi PR #31 sửa danh sách phương thức hợp lệ |
| [`BE/src/services/client/orderService.js`](../../BE/src/services/client/orderService.js) | Giá, trừ kho có điều kiện, đọc sau commit và JSDoc | Phân biệt lỗi rollback với lỗi đọc lại |
| [`BE/src/validators/adminOrderValidators.js`](../../BE/src/validators/adminOrderValidators.js) | Mã hủy, lý do và giới hạn duyệt lô | Tách yêu cầu khách và quản trị |
| [`BE/src/services/admin/orderService.js`](../../BE/src/services/admin/orderService.js) | Ngày Việt Nam, bộ đếm và xử lý từng đơn | Giải thích tổng khác nhau và thành công một phần |
| [`BE/src/services/orderStatusService.js`](../../BE/src/services/orderStatusService.js) | Quyền, tranh chấp trạng thái, nhận đơn, COD và hủy lặp | Tránh hiểu sai điều kiện ghi |
| [`BE/src/services/orderEmailService.js`](../../BE/src/services/orderEmailService.js) | Giao dịch lưu thư và mã giữ việc | Giải thích vì sao lượt gửi cũ không ghi đè lượt mới |
| [`BE/src/services/admin/deliveryAccessService.js`](../../BE/src/services/admin/deliveryAccessService.js) | Phân biệt false với thiếu trường | Tách thu hồi quyền và cấp vai trò |
| [`BE/src/validators/shipperOrderValidators.js`](../../BE/src/validators/shipperOrderValidators.js) | Lý do giao thất bại và xác nhận COD | Phân biệt kiểm tra đầu vào với kiểm tra trên đơn |
| [`BE/src/services/client/shipperOrderService.js`](../../BE/src/services/client/shipperOrderService.js) | Trường dữ liệu theo phạm vi đơn | Giải thích giới hạn hiển thị điện thoại, số tiền |
| [`BE/src/services/client/shipperGeocodingService.js`](../../BE/src/services/client/shipperGeocodingService.js) | Xác nhận gợi ý còn thuộc địa chỉ | Tránh tự đổi đích giao |
| [`BE/src/services/vietmapClient.js`](../../BE/src/services/vietmapClient.js) | Thứ tự point và xử lý lỗi | Bảo toàn tọa độ và hạn chế lộ URL |
| [`BE/src/services/client/reviewService.js`](../../BE/src/services/client/reviewService.js) | Mua đã xác minh, chờ duyệt và khóa số lượt thích | Phân biệt xác minh với xuất bản |
| [`BE/src/migrations/addShipperDelivery.js`](../../BE/src/migrations/addShipperDelivery.js) | So sánh ENUM trước khi sửa | Giải thích điều kiện chạy lại |
| [`BE/src/seeders/index.js`](../../BE/src/seeders/index.js) | Thứ tự dọn dữ liệu với --fresh | Cảnh báo giới hạn phục hồi |
| [`FE/my-app/src/services/api/httpClient.js`](../../FE/my-app/src/services/api/httpClient.js) | Phân biệt lỗi quyền và mất phiên | Xác định khi nào phát sự kiện |
| [`FE/my-app/src/contexts/authContext.jsx`](../../FE/my-app/src/contexts/authContext.jsx) | Hủy yêu cầu đọc phiên trước | Tránh khôi phục phiên cũ |
| [`FE/my-app/src/hooks/client/useCart.js`](../../FE/my-app/src/hooks/client/useCart.js) | Ràng buộc chủ giỏ và cập nhật trước phản hồi | Giải thích hoàn tác từng món |
| [`FE/my-app/src/hooks/client/useCheckout.js`](../../FE/my-app/src/hooks/client/useCheckout.js) | Giỏ trong lịch sử và dữ liệu gửi đi | Xác định nơi chốt giá |
| [`FE/my-app/src/hooks/client/useProductDetail.js`](../../FE/my-app/src/hooks/client/useProductDetail.js) | Đối chiếu tổ hợp và SKU | Giải thích lựa chọn không có biến thể |
| [`FE/my-app/src/hooks/admin/useAdminInventory.js`](../../FE/my-app/src/hooks/admin/useAdminInventory.js) | Kho mẫu cục bộ | Phân biệt với số lượng khi đặt đơn |
| [`FE/my-app/src/hooks/admin/useAdminOrders.js`](../../FE/my-app/src/hooks/admin/useAdminOrders.js) | Giữ mã hủy và trạng thái gốc | Xử lý thử lại khi chưa biết kết quả |
| [`FE/my-app/src/hooks/client/useShipperDestination.js`](../../FE/my-app/src/hooks/client/useShipperDestination.js) | Gắn gợi ý với đơn và địa chỉ | Loại lựa chọn đã cũ |
| [`FE/my-app/src/hooks/client/useShipperRoute.js`](../../FE/my-app/src/hooks/client/useShipperRoute.js) | Vòng đời GPS và điều kiện tìm lại | Giải thích khi nào giữ tuyến cũ |
| [`FE/my-app/src/utils/geoDistance.js`](../../FE/my-app/src/utils/geoDistance.js) | Haversine, phép chiếu và dữ liệu lỗi | Phân biệt quãng dịch chuyển với độ lệch tuyến |
| [`FE/my-app/src/utils/cartesianGenerator.js`](../../FE/my-app/src/utils/cartesianGenerator.js) | Tích Descartes và chọn dòng đầu khớp | Hiểu cách giữ SKU khi thay thuộc tính |
| [`FE/my-app/src/services/api/admin/bannerService.js`](../../FE/my-app/src/services/api/admin/bannerService.js) | Dữ liệu dự phòng cục bộ | Phân biệt thành công trên FE với ghi ở server |

## 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng hoặc giới hạn |
| --- | --- | --- |
| AC-01 | Đạt | Node và Espree so AST bỏ vị trí, so token bỏ comment với `git cat-file --filters HEAD:<file>` để cùng kiểu xuống dòng. Cả 38 tệp khớp. `node --check` đạt 26/26 tệp BE thay đổi. |
| AC-02 | Đạt trong phiên | Kiểm đủ 6 bước, bỏ riêng Mục 1.7 trong bộ nhớ cho nội dung gốc trùng HEAD sau chuẩn hóa xuống dòng. Mở được các Skill chọn từ hai nguồn. Chưa thử tự nạp ở phiên mới. |
| AC-03 | Đạt | `npm run test` tại BE và FE/my-app đạt 227/227 và 49/49. BE dùng MySQL cục bộ và DB test theo PID. FE `npm run lint`, `npm run build` đều exit 0, Vite cảnh báo gói chính 733,98 kB. |

- Cài phụ thuộc theo lockfile bằng `npm ci --no-audit --no-fund --prefer-offline` trong từng dự án. Chạy lại `node --test --experimental-test-coverage --test-coverage-include="src/**"` đạt 276 test, không bỏ qua. Độ phủ dòng BE 92,40%, FE 99,18% chỉ trên mã mà Node ghi nhận, chưa bao quát toàn bộ giao diện.
- `git diff --check` và `git diff --cached --check` đạt. So khớp mẫu khóa bằng `git grep` có cùng 12 vị trí ở index và worktree, không có log mới. Đây là kiểm tra giới hạn theo mẫu.
- Danh mục phiên có 505 mục gồm 75 dự án, 8 người dùng và hệ thống, 422 plugin và tích hợp. Git theo dõi 133 tệp SKILL.md trong dự án, 34 bản ở `.claude/skills` trùng nội dung với `.agents/skills`. Ba tệp dưới `BE/.agents/skills` không xuất hiện trong danh mục phiên.
- Đã đọc và áp dụng `writing-for-agents` cho điều kiện chọn, nạp theo nhu cầu và tiêu chí kết thúc, `ecc:verification-loop` cho build, lint, test, so mẫu và diff. Đã đọc `ecc:repo-scan`, không chạy trình cài ngoài. Mục 1.7 phụ thuộc việc nền tảng nạp quy tắc, cấp công cụ và công bố Skill.
- Chỉ tự review. Không thay UI, chưa kiểm trình duyệt, GPS, SMTP hay Vietmap thật. Điểm dừng là quyết định nghiệm thu tài liệu và xem xét riêng các chênh lệch ở Mục 1.
