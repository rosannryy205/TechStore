# Đơn giản hóa logic phân quyền admin

Ngày tạo 2026-12-25 · Nhánh `feat/phan-quyen-admin` · Người dùng đã duyệt cả M1 và M2 với điều kiện giữ nguyên kết quả hiện tại.

## Mục tiêu và phạm vi đề xuất

Lấy hành vi của worktree hiện tại làm chuẩn. Mỗi đoạn sau khi sửa phải cho người nghiệm thu thấy ngay điều kiện, lỗi trả về và dữ liệu được ghi. Phạm vi đề xuất là luồng Phân quyền trên nhánh hiện tại. Quy tắc đã chốt nằm trong [plan phân quyền](2026-12-20-phan-quyen-admin-plan.md), [plan thu hồi Shipper](2026-12-22-thu-hoi-quyen-shipper-plan.md) và [ADR về quyền giao hàng](../adr/0004-order-shipping-role-boundary.md).

| Điểm đọc | Hiện tại | Cách viết đề xuất |
| --- | --- | --- |
| [`deliveryAccessService.js`](../../BE/src/services/admin/deliveryAccessService.js) · `updateDeliveryAccess` | Ba thao tác nằm trong một chuỗi nhánh, mỗi nhánh vừa kiểm quyền theo loại tài khoản vừa ghi dữ liệu. | Làm rõ từng nhánh quyết định dữ liệu cập nhật. Đọc được thứ tự ưu tiên `staffTaskRoles` → `grantApproval` → cấp Shipper. Dùng chung một điểm ghi và trả kết quả trong transaction hiện có. |
| Cùng file · `getShipperRevokeTarget`, `revokeShipperAccess` | Điều kiện nguồn tài khoản nằm trong biểu thức ghép. Trong luồng thu hồi, biến `role` là vai trò đích nhưng đứng cùng dữ liệu của vai trò cũ. | Đặt tên điều kiện nguồn và vai trò/trạng thái đích theo nghiệp vụ. Đọc luồng theo thứ tự khóa tài khoản → kiểm tra đích → kiểm tra đơn → ghi thay đổi và lịch sử. |
| [`internalAccountService.js`](../../BE/src/services/admin/internalAccountService.js) · `approvePendingAccount` | Điều kiện trả `404` gộp thiếu tài khoản và hồ sơ ngoài luồng. Kiểm tra hồ sơ chờ được gọi hai lần. | Kiểm tra tài khoản tồn tại, sau đó xét hồ sơ chờ một lần. Giữ dấu phê duyệt làm căn cứ phân biệt `404 NOT_FOUND` với `409 ACCOUNT_ALREADY_APPROVED`. |
| [`useAdminDeliveryAccess.js`](../../FE/my-app/src/hooks/admin/useAdminDeliveryAccess.js) · `runRequest` | Một chuỗi `if/else` xử lý chung kết quả tra cứu và các lỗi riêng của thu hồi. | Dùng các nhánh thoát sớm theo tình huống. Giữ thứ tự xử lý, hành vi đóng hoặc giữ xác nhận, nội dung thông báo và dọn trạng thái trong `finally`. |

## Luồng và giới hạn thay đổi

- Backend đi từ `deliveryAccessRoutes.js` qua middleware/validator và hai controller hiện có đến service cập nhật `User`, đọc `Order`, ghi `ShipperRevocation`. Tái sử dụng `loadActor`, `problem`, `getStaffAccess` và `isPendingInternalAccount`. Giữ nguyên route, validator, export, mã lỗi, trường trả về, thứ tự khóa, mức cô lập và thứ tự ghi. Ví dụ `staff_task_roles: []` vẫn thu hồi hết vai trò tác vụ. Kiểm tra nguồn Shipper vẫn phân biệt hai cột cùng `null`, dấu phê duyệt hợp lệ và dữ liệu thiếu hoặc không hợp lệ.
- Frontend đi từ `deliveryAccess.jsx` qua `useAdminDeliveryAccess` đến `deliveryAccessService` và `httpClient`. Giữ quyết định phản hồi ở hook và giữ nguyên JSX, hợp đồng hook, endpoint, chống gửi lặp và bỏ qua phản hồi cũ. Ví dụ `SHIPPER_ACTIVE_ORDERS` với số đếm hợp lệ giữ xác nhận và hiện số đơn. `SHIPPER_REVOKE_CONFLICT` xóa kết quả tra cứu cũ để Admin tra cứu lại.
- Chỉ ba file triển khai trong bảng và test bổ sung khi một nhánh có thể hồi quy mà test hiện tại chưa giữ được. Giữ nguyên schema, migration, middleware xác thực, phân quyền route và các bước nghiệp vụ Order.

## Mốc và tiêu chí nghiệm thu

**M1 · Backend.** Giữ nguyên quyết định cấp, duyệt và thu hồi quyền. **M2 · Frontend.** Kiểm cách màn hình phản hồi với cùng hợp đồng Backend. Mỗi mốc có thể kiểm riêng. Dừng sau mốc được duyệt để bàn giao Code Review Guide. Review độc lập trước nghiệm thu cuối theo `AGENTS.md` mục 4.2.

| AC | Bằng chứng dự kiến |
| --- | --- |
| AC-01 · M1 | Test luồng API phê duyệt chờ, Staff cũ/M2/vai trò tác vụ, danh sách rỗng và quyền của phiên đang mở. Đối chiếu response, `403`, `404`, `409` và phạm vi dữ liệu trả về. |
| AC-02 · M1 | Test MySQL cô lập cho hai nguồn Shipper, thiếu dấu phê duyệt, còn đơn, giao dịch rollback khi ghi audit lỗi, cạnh tranh nhận đơn/thu hồi, thu hồi lặp và vô hiệu phiên. Chạy `node --check` cho file sửa. |
| AC-03 · M2 | Test UI cho tra cứu `404`, thu hồi lỗi do còn đơn hoặc xung đột, thu hồi thành công và phản hồi đến muộn. Chạy lint/build và kiểm thao tác, focus, tràn ngang ở 390 × 844, 820 × 1180, 1440 × 900. |
| AC-04 · Cả hai | Người nghiệm thu đối chiếu từng nhánh với bảng trước/sau và ví dụ trong Guide. Diff giữ phạm vi đã duyệt và qua `git diff --check`. |

## Baseline, rủi ro và phục hồi

- HEAD `1a4dd91f3982ab3387b42896083b2ccad81ddae7`. Index không có thay đổi staged. `deliveryAccessService.js` và `useAdminDeliveryAccess.js` đã có thay đổi unstaged, `internalAccountService.js` là file untracked có sẵn. Hash nội dung lần lượt `dc4a2c219072fed80d299dacb4450d04c6e31b20`, `ecb24fd6c52ec9b5963a1869f6c2b6ac7f79b005`, `2040c637768ca3743cfc9c6597aea3f44b9694e4`. Giữ toàn bộ thay đổi có sẵn làm baseline và ghi nhận bản chụp trước khi sửa để có thể hoàn tác riêng phần refactor khi cần. Hoàn tác không cần migration hoặc sửa dữ liệu.
- Baseline FE đạt 8/8 với `node --test tests/internalAccess.test.mjs tests/deliveryAccess.test.mjs`. Tại lần chạy đầu, các bộ Backend phụ thuộc MySQL dừng ở bước kết nối (`ECONNREFUSED`). Cần MySQL thử nghiệm sẵn sàng để xác minh transaction và cạnh tranh trước nghiệm thu Backend.
- Đã dùng `ask-matt` để chọn khảo sát cục bộ và đối chiếu quy tắc dự án. Phê duyệt xác nhận phạm vi trên, gồm kiểm tra hồi quy theo các tiêu chí đã nêu.
