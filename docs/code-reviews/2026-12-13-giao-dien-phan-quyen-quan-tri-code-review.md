# Code review độc lập — Nâng cấp giao diện phân quyền quản trị

Ngày tạo 2026-12-13 | Mốc 1 | Baseline `ed7b6175d580ff0ac9beea629ea1c58e581c6fda` | Nhánh `UI/giao-dien-phan-quyen`.

[Kế hoạch đã duyệt](../task-plans/2026-12-13-giao-dien-phan-quyen-quan-tri-plan.md) · [Code Review Guide](../code-changes/2026-12-13-giao-dien-phan-quyen-quan-tri-change-log.md)

## Findings

Không còn finding mở trong phạm vi mốc 1. Các mục dưới đây do reviewer độc lập phát hiện và Coding Agent đã sửa, sau đó chạy lại kiểm chứng tương ứng.

| Mức | Điểm mở | Hiện tượng và xử lý | Bằng chứng sau sửa |
| --- | --- | --- | --- |
| Low | [DeliveryAccess · thông báo · 193](../../FE/my-app/src/pages/admin/deliveryAccess.jsx#L193) | Vùng trạng thái mới xuất hiện cùng thông báo có thể bị trình đọc màn hình bỏ qua. Giữ một vùng `role="status"` từ khi mở trang và cập nhật nội dung tại chỗ. | Test JSDOM kiểm cùng node thông báo còn tồn tại sau lần tra mới trả 404. |
| Low | [DeliveryAccess · nút Staff · 158](../../FE/my-app/src/pages/admin/deliveryAccess.jsx#L158) và [nút xác nhận · 176](../../FE/my-app/src/pages/admin/deliveryAccess.jsx#L176) | Nút cập nhật có thể mất focus nếu chuyển sang `disabled` trong lúc lưu. Dùng `aria-disabled` và chặn yêu cầu trùng trong khối điều phối yêu cầu. | Reviewer kiểm khi API cấp Shipper trả 503. Coding Agent kiểm khi API thu hồi quyền trả 409. Cả hai giữ focus nút cập nhật. |
| Low | [DeliveryAccess · BUTTON · 28](../../FE/my-app/src/pages/admin/deliveryAccess.jsx#L28) và [icon tìm · 109](../../FE/my-app/src/pages/admin/deliveryAccess.jsx#L109) | Padding dọc nút và icon tìm lệch 2 px so với mẫu. Đã dùng 11 px và 14 px theo thiết kế. | Rà source và chạy lại Chrome ở ba kích thước. |
| Low | [deliveryAccess.test.mjs · createRoot · 14](../../FE/my-app/tests/deliveryAccess.test.mjs#L14) | Test JSDOM báo `attachEvent` khi đưa focus về ô email sau 404 vì React DOM được nạp trước `document`. Nạp React DOM sau khi thiết lập JSDOM và kiểm trực tiếp `activeElement`. | `npm test` đạt 46/46, log không còn lỗi này. |

## Standards

- Reviewer độc lập đối chiếu yêu cầu đã duyệt, `DESIGN.md`, diff của trang và phần test với source hiện có. Trang tái sử dụng `InlineAlert` và dịch vụ API hiện hành. Điều kiện quyền và validation vẫn thuộc backend.
- Kiểm tra tương tác bàn phím tại xác nhận. Enter mở và đưa focus tới **Quay lại**. Hủy trả focus về nút cấp, Tab đi tới nút xác nhận. Chrome xác nhận thẻ bo 18 px, không bóng và các điều khiển chính đủ vùng chạm.

## Spec

| AC | Kết quả đối chiếu | Bằng chứng |
| --- | --- | --- |
| AC-01 | Đạt | Reviewer chạy test đích về xóa kết quả cũ khi tra lại trả 404. QA kiểm thêm email sai, đang tra và lỗi mạng. |
| AC-02 | Đạt | Reviewer thấy Staff đã khóa vẫn có thao tác đúng, hủy xác nhận không gọi PUT, lỗi cấp Shipper giữ được focus. QA kiểm thêm xác nhận thành công, cấp và thu hồi quyền, dữ liệu PUT và gửi lặp. |
| AC-03 | Đạt trên Chrome | Reviewer xác nhận 390 × 844 và 820 × 1180 xếp dọc, 1440 × 900 có hai cột. Đối chiếu test bổ sung về cuộn và email dài. |
| AC-04 | Đạt trong phạm vi kiểm | Route chuyển Staff về `/`. Diff giữ nguyên frontend API service, API backend và điều kiện phân quyền trên server. |

## Kết luận

- **Đạt** trong phạm vi mốc 1. Reviewer độc lập đã chạy Chrome với API mô phỏng và `node --test tests/deliveryAccess.test.mjs` đạt 1/1. Coding Agent đã chạy lại lint, build, toàn bộ test frontend và kịch bản Chrome sau khi xử lý findings.
- Kiểm còn thiếu gồm backend thực và trình đọc màn hình. Người dùng quyết định nghiệm thu.

## Mốc refactor · Tách hook quản trị phân quyền

Ngày 2026-12-13 | Baseline là page trong worktree ngay trước refactor, đã có giao diện mốc 1 và bổ sung sidebar. Reviewer đọc yêu cầu gốc, [plan được duyệt](../task-plans/2026-12-13-giao-dien-phan-quyen-quan-tri-plan.md#L54), diff so với bản chụp baseline, source và test.

### Findings

Không có finding code mở. Reviewer phát hiện liên kết trong mô tả hiện trạng trỏ vào dòng focus sau khi tách hook. Coding Agent đã đổi mô tả về dòng của bản nền và liên kết kết quả tới hook hiện tại.

### Standards

Page giữ form, focus và JSX. [Hook](../../FE/my-app/src/hooks/admin/useAdminDeliveryAccess.js#L4) sở hữu trạng thái và điều phối `deliveryAccessService`. Reviewer kiểm điều kiện dọn yêu cầu khi unmount cùng nhánh chặn gửi trùng. Route và dịch vụ API khớp baseline.

### Spec và kết quả

| AC | Kết luận | Bằng chứng |
| --- | --- | --- |
| AC-06 | Đạt | `npm exec -- eslint src/hooks/admin/useAdminDeliveryAccess.js src/pages/admin/deliveryAccess.jsx` và diff của hai file xác nhận ranh giới theo Mục 3.6. |
| AC-07 | Đạt với API mô phỏng | Reviewer chạy `node --test tests/deliveryAccess.test.mjs` đạt 1/1, kiểm thêm bằng JSDOM/Vite và assert dưới StrictMode. Bao gồm yêu cầu trùng, payload PUT, giữ tài khoản khi API trả 503, thử lại thành công và phản hồi đến sau khi rời trang. Coding Agent kiểm thêm bằng Chrome phần focus, điều hướng, xác nhận Shipper và bố cục. |

**Đạt** trong phạm vi kiểm. Kiểm còn thiếu gồm backend thực và trình đọc màn hình. Người dùng quyết định nghiệm thu.
