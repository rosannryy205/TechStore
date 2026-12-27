# Review độc lập · Mốc 3 danh mục và bộ lọc

Ngày tạo 27/12/2026 · Baseline `2b4e202a829f98d9acaba75f56651159be70eae9` · Worktree `refactor/restfull-api`

**Đạt.** Ba phát hiện ban đầu đã được hai lượt review độc lập kiểm lại. Một điểm trợ năng mức thấp được chỉnh sau review và kiểm trên Chrome. [Plan](../task-plans/2026-12-26-dong-bo-api-plan.md) · [Guide](../code-changes/2026-12-26-dong-bo-api-change-log.md#mốc-3--danh-mục-và-bộ-lọc)

## Standards

| Mức | Phát hiện và ảnh hưởng | Xử lý |
| --- | --- | --- |
| Medium | Datalist áp lên chuỗi đầy đủ, chọn gợi ý có thể ghi đè giá trị trước. | Đã thay bằng gợi ý dạng văn bản liên kết qua aria-describedby. [ProductAttributesBuilder.jsx](../../FE/my-app/src/components/admin/products/add/ProductAttributesBuilder.jsx#L66) |
| Low | GET thương hiệu ban đầu trả trễ có thể ghi đè dòng vừa tạo. | Đã thêm tải lại theo reloadKey và bỏ qua phản hồi effect cũ. [useAdminBrands.js](../../FE/my-app/src/hooks/admin/useAdminBrands.js#L24) |
| Low | Nút xóa dòng thiếu nhãn và vùng chạm thấp hơn 44 px. | Đã thêm nhãn và focus, Chrome xác nhận 44×44 px. [ProductAttributesBuilder.jsx](../../FE/my-app/src/components/admin/products/add/ProductAttributesBuilder.jsx#L81) |

## Spec

| Mức | Phát hiện và ảnh hưởng | Xử lý |
| --- | --- | --- |
| Low | Giới hạn native đếm chuỗi thô UTF-16. BE trim rồi đếm Unicode. | Đã tính sau trim theo validator và giữ truy vấn cũ khi vượt. Reviewer đối chiếu 60 mẫu quanh biên, kết quả trùng BE. [useAdminOrders.js](../../FE/my-app/src/hooks/admin/useAdminOrders.js#L154) |

Mã/nhãn riêng, danh sách options, URL ảnh, giới hạn upload, lỗi form và thứ tự thương hiệu phù hợp với AC-03. Reviewer đọc diff scope mốc 3, test FE mới và test BE. `node --check` ba tệp test và `git diff --check` đạt. Phiên triển khai chạy BE 245/245, FE 67/67, lint, build và Chrome local. Chưa kiểm production hoặc mở rộng contract ngoài mốc.
