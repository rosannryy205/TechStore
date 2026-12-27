# Code Review Guide — Ngăn trùng index khi khởi động

Ngày tạo 2026-12-06 · Mốc bỏ đồng bộ sửa cột tại startup và seeder chính · [Kế hoạch](../task-plans/2026-12-06-ngan-trung-index-khi-khoi-dong-plan.md) · Baseline `a1960e2fe680ac94deeaa2f428545bf770a4bab9` · Worktree `UI_Shipper`.

Trạng thái **Đã triển khai** · Chờ review độc lập và người dùng nghiệm thu.

## 1. Điều cần biết trước khi duyệt

- Startup và seeder chính dùng `sequelize.sync()`. Database mới vẫn tạo được bảng, còn cập nhật cấu trúc bảng hiện hữu dùng migration.
- Tại mốc bỏ `alter`, lượt này chưa migrate `pj26` và chưa xử lý index trùng. Guide của mốc sửa duyệt đơn sau đó đã ghi nhận chạy migration Shipper trên `pj26`. [Kết quả migration ở mốc sau](2026-12-06-sua-duyet-don-den-shipping-change-log.md)

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Khởi động và seed | `sync({ alter: true })` có thể thêm lại UNIQUE cho cột hiện hữu | Hai lượt startup và hai lượt seed trên MySQL cô lập giữ nguyên 58 index | AC-01, AC-02 |
| Nâng cấp database đã có đơn | Startup có thể tự sửa cột trước khi mở cổng | Chạy migration tường minh, giữ dữ liệu đơn cũ | AC-03 |

## 3. Luồng xử lý

- Database thử trống → startup → 22 bảng, 58 index → startup lại và seed hai lần → giữ nguyên danh sách index, có 3 người dùng mẫu và 3 giỏ.
- Schema cũ → migration Shipper hai lần → đơn cũ giữ trạng thái, cột mới và FK hoạt động. Nếu chưa migrate, startup có thể mở cổng nhưng truy vấn đơn hàng cần cột mới có thể lỗi.

## 4. Mở code theo thứ tự này

| Ưu tiên | File, hàm và dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | [BE/src/config/db.js · connectDB:16](../../BE/src/config/db.js#L16) | Tạo bảng thiếu qua `sync()`, chuyển việc sửa cấu trúc bảng hiện hữu sang migration | Database cũ chưa chạy migration có thể lỗi khi sử dụng | Chạy server hai lần trên schema thử, so sánh `information_schema.STATISTICS` |
| Cao | [BE/src/seeders/index.js · runSeeder:68](../../BE/src/seeders/index.js#L68) | Seeder dùng cùng cách sync để các lần tạo dữ liệu mẫu giữ nguyên index | Index tiếp tục tích lũy qua các lần seed | Chạy seeder thường hai lần với tài nguyên ảnh giả lập, so lại index |

- Câu hỏi tự review — Nếu model có cột mới mà database đã có bảng thì bước nào cập nhật cột? Tại sao cần kiểm schema trước khi chạy backend trên `pj26`?

## 5. Phạm vi thay đổi

- **Sửa** `BE/src/config/db.js` và `BE/src/seeders/index.js`. Dòng xử lý biến thể ở seeder là thay đổi có sẵn.
- **Sửa** kế hoạch để ghi nhận duyệt. **Thêm** Guide này. Phạm vi triển khai theo kế hoạch. Không áp dụng DDL trên `pj26`.

## 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng hoặc giới hạn |
| --- | --- | --- |
| AC-01 | Đạt | Chạy entry point `server.js` hai lần trên `techstore_sync_test_16516_fdae05d5`. Có 22 bảng, 58 index và mỗi cột `users.email`, `carts.user_id` có một UNIQUE riêng. Danh sách index giữ nguyên. |
| AC-02 | Đạt | Seeder chính chạy hai lần trên cùng schema thử, giữ nguyên danh sách index và số người dùng/giỏ. Bước tạo ảnh được giả lập để tránh ghi thư mục uploads. |
| AC-03 | Đạt | `node --test --test-reporter=spec tests/shipperMigration.test.js tests/orderStatusApproval.test.js` tại `BE` đạt 17/17, gồm nâng cấp schema cũ chạy lặp, duyệt, nhận và chốt kết quả giao. |

- `node --check` trên hai file JS, `git diff --check` và `git diff --cached --check` đạt.
- Database thử của bài startup và seeder đã dọn. Chưa chạy seed với bước tạo ảnh thật, chưa chạy `--fresh` và chưa dùng `pj26` để chạy ứng dụng sau thay đổi.
- Tại mốc này, điểm dừng là review độc lập. Bằng chứng chạy migration Shipper nằm trong Guide mốc sau. Tài liệu này chưa có bằng chứng dọn index trùng trên `pj26`.
