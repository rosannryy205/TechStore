# Code Review Guide — Thu hồi quyền Shipper

Ngày tạo 2026-12-22 · Mốc Thu hồi quyền Shipper · Baseline `1a4dd91f3982ab3387b42896083b2ccad81ddae7` và snapshot worktree trước triển khai · Worktree `feat-phan-quyen-admin`. [Kế hoạch đã duyệt](../task-plans/2026-12-22-thu-hoi-quyen-shipper-plan.md)

Trạng thái **Đã triển khai, chờ nghiệm thu**.

## 1. Điều cần biết trước khi duyệt

- Admin đang hoạt động có thể thu hồi quyền của từng Shipper đang hoạt động trên màn Phân quyền. Kết quả phụ thuộc nguồn tài khoản, đồng thời lưu lịch sử và vô hiệu phiên đã phát.
- Trường hợp còn đơn chưa có kết quả bị chặn để tránh bỏ lại đơn đang phụ trách. Dấu duyệt thiếu hoặc không nhất quán cần kiểm tra thủ công. Thu hồi và nhận đơn đồng thời được tuần tự hóa trên dòng Shipper.
- Migration đã thử trên MySQL 8.0.46 cô lập. `pj26` cần phê duyệt riêng trước khi chạy `npm --prefix BE run migrate:shipper-revocation` và khởi động lại backend với mã mới. Phục hồi phiên bản phải giữ kiểm tra phiên bị thu hồi để cookie cũ tiếp tục hết hiệu lực.
- TESTER chưa phát hiện lỗi xác nhận trong phần đã đọc. Đối chiếu độc lập từng dòng của các file đã untracked từ baseline còn giới hạn vì snapshot lưu hash cho các file đó. Chrome chưa thử Enter ở hai viewport lớn và chưa thử hai click khi mạng chậm. Test jsdom đã kiểm gửi lặp.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Thu hồi từ màn Phân quyền | Có cấp quyền Shipper | Admin xác nhận và nhập lý do. Shipper nguồn nội bộ trở lại Chờ phê duyệt, nguồn Khách hàng trở lại Khách hàng đang hoạt động. | AC-01, AC-05 |
| Còn đơn chưa có kết quả | Chưa có thao tác thu hồi | Báo số đơn và giữ nguyên tài khoản, đơn, thanh toán. | AC-02 |
| Thu hồi trùng hoặc lỗi khi ghi | Chưa có thao tác thu hồi | Một lần thành công ghi một bản lịch sử. Lỗi khi ghi lịch sử hoàn tác thay đổi tài khoản. | AC-03 |
| Cookie Shipper đã phát | Dùng theo phiên hiện tại | Server trả 401 từ yêu cầu tiếp theo, kể cả khi tài khoản được cấp lại quyền. | AC-04 |

## 3. Luồng xử lý

- Tra cứu → backend xác định trạng thái đích → Admin nhập lý do → API khóa dòng tài khoản, đếm đơn chưa có kết quả → lưu vai trò, phiên và lịch sử → FE hiển thị kết quả; hồ sơ nội bộ xuất hiện lại trong danh sách chờ.
- Hồ sơ nguồn nội bộ không có đơn mở → `pending_internal`, status `2` → cổng nội bộ báo chờ duyệt với thông tin đăng nhập đúng.
- Shipper có một đơn Chờ nhận hàng → 409 `SHIPPER_ACTIVE_ORDERS`, `active_order_count: 1` → trạng thái tài khoản và đơn được giữ lại.

- Khi cookie cũ gọi API cần phiên và nhận 401, `httpRequest` phát sự kiện để `AuthProvider` xóa phiên. Cổng đăng nhập nội bộ xử lý 401 của chính form như lỗi đăng nhập. [httpClient.js](../../FE/my-app/src/services/api/httpClient.js#L16) · [useInternalLogin.js](../../FE/my-app/src/hooks/admin/useInternalLogin.js#L11) · [Guide đồng bộ API · M4](2026-12-26-dong-bo-api-change-log.md#mốc-4--http-client-và-phiên)

## 4. Mở code theo thứ tự này

| Ưu tiên | File, hàm và dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | [deliveryAccessService.js · revokeShipperAccess · 62](../../BE/src/services/admin/deliveryAccessService.js#L62) | Dùng cùng dòng khóa với nhận/chốt đơn. Đổi tài khoản, tăng phiên và ghi lịch sử trong một giao dịch. | Đơn còn mở bị bỏ lại hoặc tài khoản đổi khi audit thất bại. | Chạy hai thao tác đồng thời và test giả lập lỗi audit. |
| Cao | [requireAuth.js · requireAuth · 7](../../BE/src/middleware/requireAuth.js#L7) | Đối chiếu phiên token và dữ liệu hiện tại. Cookie cũ của tài khoản chưa thu hồi được quy về phiên 0. | Cookie trước thu hồi hoạt động lại hoặc tài khoản khác bị đăng xuất. | Chạy ca cookie trước thu hồi, sau thu hồi, sau cấp lại và cookie của Customer khác. |
| Cao | [addShipperRevocation.js · migrate · 5](../../BE/src/migrations/addShipperRevocation.js#L5) | Thêm phiên mặc định 0 và bảng audit. Chạy lại được trên schema tương thích. | Backend mới không đọc được tài khoản trên schema cũ. | Migrate hai lần từ schema trước tính năng và đọc lại tài khoản mẫu. |
| Vừa | [deliveryAccess.jsx · handleRevoke · 93](../../FE/my-app/src/pages/admin/deliveryAccess.jsx#L93) · [useAdminDeliveryAccess.js · revokeShipper · 88](../../FE/my-app/src/hooks/admin/useAdminDeliveryAccess.js#L88) | Xác nhận đích, khóa yêu cầu lặp, báo số đơn nếu có xung đột và làm mới danh sách chờ sau thành công. | Thông báo sai, gửi lặp hoặc bỏ sót hồ sơ chờ. | Dùng Tab, xác nhận hai lần nhanh và thử tài khoản có đơn mở. |

- Câu hỏi tự review. Khi lệnh nhận đơn khóa được Shipper trước, kết quả thu hồi là gì? Sau khi duyệt lại, cookie nào được dùng để đọc danh sách giao hàng?

## 5. Phạm vi thay đổi

- BE thêm `src/migrations/addShipperRevocation.js`, `src/models/shipperRevocationModel.js`, `tests/shipperRevocation.test.js`.
- BE sửa `package.json`, `src/routes/admin/deliveryAccessRoutes.js`, `src/validators/internalAccountValidators.js`, `src/controllers/admin/deliveryAccessController.js`, `src/services/admin/deliveryAccessService.js`, `src/models/index.js`, `src/models/userModel.js`, `src/services/client/authService.js`, `src/middleware/requireAuth.js`, `src/middleware/errorHandler.js`, `tests/shipperDirections.test.js` và `tests/shipperPreview.test.js`. Hai fixture xác thực thêm phiên 0 để kiểm hồi quy cookie cũ.
- FE sửa page và hook ở bảng trên, `src/services/api/admin/deliveryAccessService.js`, `src/components/admin/access/pendingInternalAccounts.jsx`, `src/hooks/admin/usePendingInternalAccounts.js` và `tests/deliveryAccess.test.mjs` dưới `FE/my-app/`.
- Cập nhật hai tài liệu plan/biên bản của mốc, bổ sung Guide này và báo cáo TESTER. Diff được đối chiếu với snapshot trước triển khai để giữ các thay đổi M2/M3 có sẵn. Mô hình phiên theo từng người dùng và phát hiện đơn có trạng thái cũ `NULL` là chi tiết triển khai của quy tắc đã duyệt.

## 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng |
| --- | --- | --- |
| AC-01 | Đạt trên dữ liệu thử | Hai nguồn tài khoản; quyền, ID, lý do sai và dấu duyệt thiếu. |
| AC-02 | Đạt trên dữ liệu thử | Đơn đang giao và trạng thái cũ NULL chặn thu hồi. Đơn kết thúc giữ nguyên. Ca chạy đồng thời với nhận đơn giữ dữ liệu nhất quán. |
| AC-03 | Đạt trên dữ liệu thử | Hai Admin thu hồi cùng lúc chỉ ghi một bản audit. Lỗi audit hoàn tác giao dịch. |
| AC-04 | Đạt trên dữ liệu thử | Cookie cũ, kể cả phiên phát trước nâng cấp, bị từ chối sau thu hồi và cấp lại. Chrome dùng hai context riêng và xác nhận Shipper đang mở nhận 401 rồi chuyển về trang đăng nhập. |
| AC-05 | Đã kiểm phần chính, còn giới hạn | Chrome 390 × 844, 820 × 1180 và 1440 × 900 kiểm form và tràn ngang. Enter gửi thành công ở 390 × 844. Tab và vùng chạm của nút được kiểm ở hai viewport lớn. Hai click lúc chờ được kiểm ở jsdom. |

- BE `npm test` đạt 243/243 trên MySQL cô lập. Agent chính và TESTER chạy lại `node --test tests/shipperRevocation.test.js`, đều đạt 6/6. `node --check` cho JS backend của mốc đạt.
- FE `npm test` đạt 62/62, `npm run lint` và `npm run build` đạt. Build báo cảnh báo chunk JS vượt ngưỡng. `git diff --check` và `git diff --cached --check` đạt.
- Điểm dừng là nghiệm thu mốc và duyệt riêng nếu cần dùng migration trên `pj26`. [Báo cáo TESTER](../code-reviews/2026-12-22-thu-hoi-quyen-shipper-code-review.md)
