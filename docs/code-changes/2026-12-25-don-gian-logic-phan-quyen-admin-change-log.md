# Code Review Guide — Đơn giản hóa logic phân quyền admin

Ngày tạo 2026-12-25 · Mốc M1 Backend và M2 Frontend · Nhánh `feat/phan-quyen-admin` · HEAD `1a4dd91f3982ab3387b42896083b2ccad81ddae7`.
Trạng thái đã triển khai, chờ người dùng nghiệm thu. [Plan đã duyệt](../task-plans/2026-12-25-don-gian-logic-phan-quyen-admin-plan.md)

## 1. Điều cần biết trước khi duyệt

- Mỗi nhánh cấp quyền giờ trả về dữ liệu cần ghi, sau đó transaction cập nhật tài khoản tại một chỗ. Phê duyệt phân biệt hồ sơ thiếu hoặc ngoài luồng với hồ sơ đã duyệt. Hook dùng nhánh thoát sớm cho các lỗi cần xử lý riêng.
- Kết quả kiểm tra Backend trước và sau đều 187/187 trên MySQL cô lập. Frontend đạt 62/62. Review độc lập theo Standards và Spec ghi nhận 0 findings. [Báo cáo review](../code-reviews/2026-12-25-don-gian-logic-phan-quyen-admin-code-review.md)

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Cập nhật quyền | Ba nhánh cùng tự ghi tài khoản. | Ba nhánh quyết định dữ liệu, dùng chung một điểm ghi. | AC-01 |
| Phê duyệt hồ sơ | Kiểm tra trạng thái chờ hai lần để chọn `404` hoặc `409`. | Kiểm tra một lần và đọc dấu phê duyệt để chọn lỗi. | AC-01 |
| Thu hồi Shipper | Vai trò và trạng thái đích dùng tên chung. | Tên biến chỉ rõ đích để đối chiếu với dữ liệu cũ trong audit. | AC-02 |
| Lỗi màn hình Phân quyền | Nhiều lỗi đi qua chuỗi `if/else`. | Mỗi trường hợp đặc biệt thoát sớm, cùng dọn trạng thái trong `finally`. | AC-03 |

## 3. Luồng xử lý

- Phân quyền → controller → service kiểm Admin → khóa tài khoản → chọn dữ liệu cập nhật → ghi trong transaction → trả tài khoản.
- Gửi `staff_task_roles: []` vẫn chủ động thu hồi hết vai trò tác vụ của Staff. Với thu hồi Shipper, tài khoản có nguồn nội bộ hợp lệ quay về trạng thái chờ phê duyệt. Ghi tài khoản, tăng phiên và ghi audit cùng một transaction.
- Nếu Shipper còn hai đơn chưa có kết quả, Backend trả `409 SHIPPER_ACTIVE_ORDERS` kèm số đơn. Frontend hiển thị số đơn và giữ lý do đã nhập. Nếu nhận `SHIPPER_REVOKE_CONFLICT`, màn hình đóng xác nhận, xóa kết quả cũ và đưa focus về ô email.

## 4. Mở code theo thứ tự này

| Ưu tiên | File, hàm và dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | [`deliveryAccessService.js`, `getDeliveryAccessChanges`, dòng 32](../../BE/src/services/admin/deliveryAccessService.js#L32) | Quyền theo vai trò, quyền duyệt riêng, cấp Shipper theo đúng thứ tự hiện tại. | Mảng rỗng hoặc `false` có thể bị đọc sai. | Đối chiếu ba nhánh và điểm `account.update` ở dòng 58. |
| Cao | [`deliveryAccessService.js`, `revokeShipperAccess`, dòng 62](../../BE/src/services/admin/deliveryAccessService.js#L62) | Dùng vai trò/trạng thái đích cho cả ghi tài khoản và audit. | Lịch sử có thể lệch trạng thái hoặc sai khi nhận đơn đồng thời. | Tìm phần khóa tài khoản, đếm đơn và hai thao tác ghi trong cùng transaction. |
| Cao | [`internalAccountService.js`, `approvePendingAccount`, dòng 25](../../BE/src/services/admin/internalAccountService.js#L25) | Hồ sơ không còn chờ trả lỗi dựa trên dấu phê duyệt. | Hiện sai trạng thái hồ sơ khi xử lý đồng thời. | Gửi yêu cầu duyệt cho Customer hiện hữu và gửi hai lần cho một hồ sơ chờ. |
| Vừa | [`useAdminDeliveryAccess.js`, `runRequest`, dòng 20](../../FE/my-app/src/hooks/admin/useAdminDeliveryAccess.js#L20) | Lỗi đặc biệt thoát sớm và `finally` vẫn dọn yêu cầu. | Có thể kẹt trạng thái đang xử lý hoặc mất nội dung xác nhận. | Chạy kịch bản còn đơn và xung đột, kiểm có thể thao tác tiếp. |

- Câu hỏi tự review. Hai yêu cầu duyệt cùng một hồ sơ nhận mã nào? Khi Shipper còn đơn chưa có kết quả, màn hình giữ dữ liệu nào để Admin thử lại?

## 5. Phạm vi thay đổi

- Sửa ba file source trong bảng. Bổ sung kiểm tra `404 NOT_FOUND` và `409 ACCOUNT_ALREADY_APPROVED` trong [`BE/tests/internalAccountApproval.test.js`](../../BE/tests/internalAccountApproval.test.js#L179). Các file đó đã có thay đổi trước task, nên diff nghiệm thu dựa trên bản sao worktree trước refactor và các dòng test vừa bổ sung.
- Hồi quy đi qua route, validation, transaction, dữ liệu trả về, trạng thái phiên và UI hiện có. Không cần cập nhật DB hoặc cấu hình để triển khai.
- Thêm plan đã duyệt, Guide này và báo cáo review độc lập. Không có sai khác về phạm vi được duyệt.

## 6. Kiểm chứng và nghiệm thu

| AC | Trạng thái | Bằng chứng |
| --- | --- | --- |
| AC-01 | Đạt kiểm thử | `internalAccountApproval`, `catalogAuthGuard` và `orderStatusApproval` chạy qua API. Hai mã lỗi phê duyệt cũng pass với source baseline. |
| AC-02 | Đạt kiểm thử | `shipperRevocation` chạy trên MySQL cô lập, gồm cạnh tranh nhận đơn, duyệt lặp, rollback audit và vô hiệu phiên. |
| AC-03 | Đạt kiểm thử | `npm test` 62/62, lint/build đạt. Chrome headless kiểm trang Phân quyền ở 390 × 844, 820 × 1180 và 1440 × 900 với phản hồi API giả lập. |
| AC-04 | Đạt kiểm tra diff | `git diff --check` và kiểm cú pháp JS Backend đạt. Người dùng tự đối chiếu trước/sau tại mục 4 khi nghiệm thu. |

- Backend chạy `node --test tests/internalAccountApproval.test.js tests/shipperRevocation.test.js tests/catalogAuthGuard.test.js tests/orderStatusApproval.test.js` trên instance MySQL riêng, 187/187 cả trước và sau. Không dùng dữ liệu MySQL của ứng dụng.
- Chrome kiểm tra Tab/Enter khi tra cứu, focus sau phản hồi, nút tra cứu cao ít nhất 44 px và chiều rộng trang ở trạng thái thường và xác nhận. Cả ba kích thước đều qua các ca `404`, còn đơn, xung đột và thu hồi thành công. Giả lập API cho lượt trình duyệt, còn Backend được kiểm riêng qua API thật trên MySQL thử nghiệm.
- Build Frontend báo cảnh báo bundle trên 500 kB và vẫn hoàn tất.
- Điểm dừng sau khi bàn giao cả hai mốc đã duyệt. Quyết định nghiệm thu thuộc người dùng.

## Kiểm tra GitGuardian trên PR #30

- GitGuardian phát hiện hai mật khẩu test trong commit `eb9e753`, tại `internalAccountApproval.test.js` và `internalAccountsMigration.test.js`. Commit `649f8f0` đã bỏ hai giá trị cố định. Đã xác minh chúng vắng mặt ở cả đầu nhánh PR và đầu `main` trước khi đồng bộ.
- Đã phân loại từng cảnh báo với lý do `Test credential` trên GitGuardian. Hai giá trị test vẫn nằm trong lịch sử của `main`.
- Cả hai file test qua `node --check`. Lần chạy lại test tích hợp dừng ở bước kết nối MySQL cục bộ (`ECONNREFUSED`).
