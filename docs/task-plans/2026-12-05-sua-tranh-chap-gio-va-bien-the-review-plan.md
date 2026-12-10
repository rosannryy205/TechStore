# Sửa tranh chấp giỏ hàng và kiểm biến thể review

Ngày tạo 05/12/2026 · Người dùng đã duyệt sửa hai findings của hậu kiểm. OPT-012 nằm ngoài phạm vi.

## Hành vi và phạm vi

- Checkout đã khóa dòng giỏ, nhưng tab khác vẫn có thể ghi mục giỏ và nhận 200 trước khi checkout xóa mục. Cho POST, PUT và DELETE lấy khóa dòng giỏ trong cùng giao dịch trước khi đọc các mục. Nếu checkout đi trước, PUT/DELETE trả lỗi mục không tồn tại và POST có thể thêm vào giỏ sau khi đơn được tạo. Nếu thao tác giỏ đi trước, checkout đọc nội dung đã cập nhật.
- Review thuộc sản phẩm 1 có thể lưu ID biến thể của sản phẩm 2. Nếu request gửi biến thể, tìm biến thể theo cả ID và sản phẩm trong giao dịch. Trả 400 nếu sai cặp hoặc ID không tồn tại. Review hợp lệ, kể cả khi bỏ biến thể, giữ xử lý cờ đã mua như hiện có.
- Giữ shape API giỏ, tồn kho, quyền, schema và dữ liệu lịch sử. Thay đổi nằm trong `cartService.js`, `reviewService.js`, xử lý upload bị từ chối tương ứng và test hồi quy `codebaseOptimization.test.js`.

## Kiểm chứng và hoàn tác

| AC | Điều kiện |
| --- | --- |
| AC-01 | Checkout đọc 1 món trước, PUT đồng thời sau checkout trả 404 và đơn vẫn chứa 1. DELETE đồng thời không báo đã xóa mục đã vào đơn. POST đồng thời được giữ trong giỏ sau checkout. |
| AC-02 | Hai request cùng thêm lần đầu tạo một giỏ và cộng đủ số lượng. Thêm vào giỏ vẫn rollback nếu lỗi. |
| AC-03 | Review sai cặp hoặc biến thể không có trả 400, kể cả khi kèm media. Cặp đúng và trường biến thể không gửi trả 201. Cờ đã mua giữ ngữ nghĩa theo sản phẩm. |

Chạy hồi quy HTTP trên MySQL cô lập, toàn bộ suite backend và frontend, lint/build. Có thể hoàn tác riêng hunk service/controller và test, không có migration.

Baseline nhánh `UI/Shipper_UI`, HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`, index rỗng. Worktree có sẵn 74 tệp tracked sửa, một tệp mock đã xóa và 40 tệp untracked, gồm code tối ưu và code Shipper. Giữ các thay đổi đó.
