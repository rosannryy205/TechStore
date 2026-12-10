# Ngăn trùng index khi khởi động

Ngày tạo 2026-12-06 · Worktree `UI_Shipper` · Nhánh `UI/Shipper_UI` · HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`.

Người dùng chọn phương án 1 và ngày 2026-12-06 xác nhận triển khai startup, seeder chính và kiểm thử trên MySQL cô lập. Seeder có thay đổi sẵn ở đoạn tạo biến thể. Worktree còn nhiều thay đổi có trước, không có thay đổi staged.

## Mục tiêu và phạm vi

- [connectDB](../../BE/src/config/db.js#L16) và [runSeeder](../../BE/src/seeders/index.js#L68) đang gọi `sequelize.sync({ alter: true })`. Sequelize có thể tạo thêm index UNIQUE cho các cột như `users.email` và `carts.user_id` qua mỗi lần chạy.
- Đổi hai nơi trên sang `sequelize.sync()` để vẫn tạo bảng còn thiếu. Các cột và kiểu dữ liệu của bảng đã có được cập nhật bằng migration được chạy riêng. Giữ nguyên API, dữ liệu, model và ràng buộc hiện hành.
- Việc dọn index cũ trên `pj26` cần kế hoạch riêng. Script thủ công [seedVariantAttributes.js](../../BE/src/migrations/seedVariantAttributes.js#L42) cũng dùng `alter: true` và nằm ngoài hai đường chạy đã chọn.

## Luồng dữ liệu và rủi ro

- Database trống đã được tạo trong MySQL → startup hoặc seeder gọi `sync()` → Sequelize tạo bảng theo các model hiện tại. Database đã có bảng → chạy migration đang thiếu → startup hoặc seed → số index ổn định qua các lần chạy liên tiếp.
- Đã đối chiếu metadata chỉ đọc của `pj26`. Có `users.can_approve_orders`. Còn thiếu `orders.shipper_id`, role `shipper`, hai trạng thái giao hàng mới, index và khóa ngoại Shipper. Nếu bỏ đồng bộ cột khi schema còn thiếu, backend có thể lên nhưng thao tác đơn hàng có thể lỗi vì truy vấn model chứa cột mới.
- [Migration Shipper](../../BE/src/migrations/addShipperDelivery.js#L21) đã có và phù hợp với các enum cũ quan sát được. Kiểm chứng chạy lặp trên schema cô lập trước khi xem xét áp dụng vào `pj26`. Cần duyệt riêng database đích trước khi chạy DDL vì database có thể được dùng chung.

## Mốc và tiêu chí nghiệm thu

| AC | Kiểm chứng |
| --- | --- |
| AC-01 | Khởi động hai lần trên MySQL cô lập. Lần đầu tạo bảng khi database trống. Lần sau số index ổn định và vẫn có UNIQUE cho email và giỏ hàng. |
| AC-02 | Kiểm tra seeder chính trên database cô lập với tài nguyên test, xác nhận hai lần chạy không làm tăng số index. Kiểm tra cú pháp của các file sửa. |
| AC-03 | Chạy test migration trên schema cũ, gồm chạy lặp và giữ dữ liệu cũ. Chạy bộ test trạng thái đơn để kiểm duyệt, nhận và ghi kết quả giao. |

Mốc triển khai gồm hai điểm sửa và kiểm chứng cô lập. Nếu phát hiện schema cũ cần bổ sung ngoài migration có sẵn, dừng ở phần bị ảnh hưởng. Để phục hồi nếu thay đổi startup hoặc seed gặp lỗi, hoàn nguyên riêng diff của hai điểm sửa khi đã xác định database thử an toàn. Nếu môi trường thật thiếu schema, giữ ứng dụng dừng và xử lý migration trước khi thử lại. Không tự đảo DDL hoặc dùng startup cũ để sửa schema trên database này.
