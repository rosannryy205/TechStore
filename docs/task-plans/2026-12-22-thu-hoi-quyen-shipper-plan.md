# Kế hoạch thu hồi quyền Shipper

Ngày tạo 2026-12-22 · Trạng thái **Đã triển khai và kiểm trên môi trường cô lập, chờ người dùng nghiệm thu**. Đây là phần thu hồi Shipper của FUNC-ENH-012. [Kế hoạch phân quyền hiện hữu](2026-12-20-phan-quyen-admin-plan.md#func-enh-012--quản-trị-tài-khoản-hiện-hữu) · [Biên bản quyết định](../interviews/2026-12-22-thu-hoi-quyen-shipper-interview.md)

## Hành vi đề xuất

Admin tra cứu Shipper trong trang **Phân quyền** → chọn **Thu hồi quyền Shipper** → đọc trạng thái sau thu hồi, nhập lý do, xác nhận → hệ thống kiểm quyền và đơn đang phụ trách → ghi vai trò mới cùng lịch sử → cập nhật hồ sơ trên màn hình.

- Tài khoản từ đăng ký nội bộ quay về **Chờ phê duyệt**, có thể được Admin duyệt lại theo luồng hiện hành. Tài khoản đã chuyển từ Khách hàng trở lại **Khách hàng**. Backend xác định nguồn tạo từ dấu phê duyệt nội bộ hiện có, sau khi đối chiếu tài khoản cũ. Nếu có dữ liệu thiếu hoặc mâu thuẫn, bảo toàn tài khoản và trả xung đột để Admin kiểm tra.
- Thao tác áp dụng cho Shipper đang hoạt động. Tài khoản đã khóa không có quyền giao hàng và cần quy trình quản trị trạng thái riêng để tránh vô tình kích hoạt tài khoản khi đổi vai trò.
- Khi còn đơn đang phụ trách chưa có kết quả, ví dụ đơn ở trạng thái **Chờ nhận hàng**, trả xung đột và số đơn cần xử lý. Giữ người phụ trách, trạng thái, thanh toán và lịch sử đơn. Đơn đã có kết quả giữ liên kết Shipper và không cản thu hồi. Dùng dữ liệu mẫu xác nhận quy tắc trước khi thử trên dữ liệu dự án.
- Ghi người thực hiện, tài khoản đích, vai trò và trạng thái trước/sau, lý do và thời điểm. Cookie phát trước thu hồi phải đăng nhập lại khi dùng tiếp, kể cả sau khi cấp lại quyền. Không ảnh hưởng phiên của tài khoản khác.
- Phạm vi là thu hồi từng Shipper. Việc khóa/mở tài khoản tổng quát, phân công lại đơn và giao diện xem lịch sử thuộc các mốc riêng.

## Kiến trúc và hợp đồng dự kiến

| Tầng | Luồng triển khai |
| --- | --- |
| BE route, validator, controller | `POST /api/admin/users/:id/shipper/revoke` dành cho Admin đang hoạt động, nhận `reason` từ 1–500 ký tự sau khi trim. Thành công trả tài khoản theo mẫu tra cứu hiện hành. Tra cứu bổ sung `shipper_revoke_target` (`pending_internal`, `customer` hoặc `null`) để FE hiển thị đích trước xác nhận. Lỗi phân biệt 400/401/403/404 và 409. Lỗi còn đơn trả `SHIPPER_ACTIVE_ORDERS` cùng `active_order_count`, lỗi xung đột tài khoản trả `SHIPPER_REVOKE_CONFLICT`. |
| BE service và dữ liệu | Mở rộng `deliveryAccessService.js`, tái dùng `loadActor` và transaction. Khóa dòng người dùng đích trước khi đọc đơn để tuần tự hóa với nhận đơn hoặc chốt giao, vốn khóa Shipper trước đơn. Kiểm trạng thái hiện tại sau khi khóa. Ghi vai trò, trạng thái, mốc vô hiệu phiên và lịch sử trong cùng transaction. Khảo sát lại cột/index và audit trước khi chốt migration tối thiểu. Không dùng dấu duyệt cũ để thay thế lịch sử thu hồi. |
| Phiên | `requireAuth.js` hiện đọc lại role/status theo từng yêu cầu, còn token hiện chỉ xác định danh tính. BE thống nhất cơ chế vô hiệu riêng cho tài khoản bị thu hồi, tương thích token cũ và cấp lại quyền. FE cập nhật phiên và đưa người dùng khỏi trang Shipper ở yêu cầu kế tiếp bị từ chối. |
| FE page, hook, API | Dùng lại `deliveryAccess.jsx`, `useAdminDeliveryAccess.js`, API service và mẫu xác nhận sẵn có. Hiện lý do, trạng thái gửi, trạng thái mới, lỗi giao dịch và thông báo đơn còn mở. Giữ focus khi xác nhận/hủy, ngăn gửi lặp, xử lý phản hồi từ tra cứu cũ. Mở lại tài khoản đang chờ từ danh sách phê duyệt hiện có. Áp dụng `DESIGN.md`. |

**Tác động và phục hồi.** Rủi ro chính là đơn COD đang phụ trách bị bỏ lại, cookie cũ hoạt động sau khi cấp lại, hoặc thu hồi và nhận đơn xảy ra đồng thời. Kiểm migration trên MySQL cô lập. Khi cần dừng tính năng, tắt thao tác ghi và giữ dữ liệu audit cùng cơ chế vô hiệu phiên. Phục hồi quyền từng tài khoản qua luồng Admin hiện có sau khi đối chiếu lịch sử. Việc áp dụng migration lên `pj26` cần duyệt riêng.

## Tiêu chí nghiệm thu

| AC | Bằng chứng cần có |
| --- | --- |
| AC-01 | Active Admin thu hồi thành công hai nguồn tài khoản và thấy trạng thái đúng. Khách, tài khoản khóa, Staff và Shipper bị từ chối. ID, lý do sai hoặc tài khoản sai vai trò được xử lý đúng hợp đồng. |
| AC-02 | Đơn chưa có kết quả chặn thu hồi và không ghi audit thành công. Đơn đã có kết quả giữ nguyên gán, trạng thái và thanh toán. Khi nhận đơn chạy đồng thời, hoặc thu hồi thắng và nhận đơn bị từ chối, hoặc nhận đơn thắng và thu hồi bị chặn. |
| AC-03 | Gửi trùng hoặc hai Admin thu hồi đồng thời chỉ ghi một thay đổi và một bản audit. Lỗi lúc ghi audit rollback thay đổi tài khoản. |
| AC-04 | Phiên Shipper đã mở bị chặn khi đọc hoặc ghi ở yêu cầu sau thu hồi. Cookie trước thu hồi vẫn hết hiệu lực sau khi cấp lại. Đăng nhập mới chỉ vào đúng cổng của vai trò và trạng thái hiện tại. |
| AC-05 | TESTER chạy luồng Admin và Shipper trên Chrome ở 390 × 844, 820 × 1180 và 1440 × 900. Kiểm Tab, focus, vùng chạm, lỗi, gửi lặp và tràn ngang. Hồi quy cấp Shipper, Staff task roles và đăng nhập Customer. |

## Phân công, mốc và điểm dừng

| Agent | Mô hình đề xuất | Việc và đầu ra |
| --- | --- | --- |
| BE | `gpt-6.2-sol` · medium | Chốt hợp đồng với agent chính. Sở hữu BE, migration và test giao dịch/quyền. Bàn giao contract, diff có điểm mở code và bằng chứng chạy trên MySQL cô lập. |
| FE | `gpt-6.2-sol` · low | Làm song song sau khi khóa hợp đồng. Sở hữu FE, xác nhận, lỗi, trạng thái phiên và test UI. Bàn giao lint/build và bằng chứng kiểm trình duyệt. |
| TESTER | `gpt-6.1-terra` · low | Chuẩn bị ma trận AC ngay khi được giao. Sau khi FE/BE bàn giao, kiểm độc lập qua UI/API và đọc yêu cầu, source, diff, test theo Standards và Spec của `AGENTS.md`. Gửi finding có bước kiểm và mức độ cho agent chính cùng chủ phần sửa. Kiểm lại và nộp báo cáo độc lập. |
| Agent chính | Phiên hiện tại | Chụp baseline thực tế trước code, điều phối ba agent, chốt hợp đồng và phân quyền sở hữu file. Rà diff tích hợp, xử lý vòng finding, viết Code Review Guide và tổng hợp từng AC để người dùng nghiệm thu. |

Mốc 1 là duyệt đề xuất trên. Mốc 2 là FE/BE triển khai và TESTER kiểm độc lập. Agent chính gửi lại từng finding cho FE/BE sửa và TESTER kiểm lại trước bàn giao. Chỉ chọn mô hình và mức suy luận đã có trong runtime, ưu tiên cấu hình nhẹ cho công việc UI và tăng mức BE khi có bằng chứng cần phân tích sâu hơn.

Baseline đầu lượt triển khai là nhánh `feat/phan-quyen-admin`, HEAD `1a4dd91f3982ab3387b42896083b2ccad81ddae7`, index trống. Có 66 mục trong tình trạng worktree rút gọn từ trước, gồm thay đổi M2/M3 và hai tài liệu của mốc này. Agent chính lưu status, diff và hash file ngoài repository để đối chiếu lại sau triển khai.

Ngày 2026-12-22 người dùng duyệt các quy tắc trong plan và giao triển khai ngay. Đã giao BE, FE và TESTER theo cấu hình ở bảng. Phiên bị thu hồi sẽ nhận HTTP 401 với mã `SESSION_REVOKED` và xóa cookie. Việc áp dụng migration lên `pj26` chưa thuộc phê duyệt này.

FE và BE đã bàn giao. TESTER xác minh hai nguồn tài khoản, lỗi còn đơn, phiên đang mở và giao diện ở ba kích thước. Báo cáo ghi các giới hạn còn lại của AC-05 và đối chiếu diff độc lập. [Code Review Guide](../code-changes/2026-12-22-thu-hoi-quyen-shipper-change-log.md) · [Báo cáo TESTER](../code-reviews/2026-12-22-thu-hoi-quyen-shipper-code-review.md)
