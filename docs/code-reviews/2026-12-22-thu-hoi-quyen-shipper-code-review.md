# Code review độc lập — Thu hồi quyền Shipper

Ngày 2026-12-22 · Plan: `docs/task-plans/2026-12-22-thu-hoi-quyen-shipper-plan.md` · Baseline HEAD `1a4dd91f3982ab3387b42896083b2ccad81ddae7`; worktree đã có thay đổi M2/M3. Review tập trung phần thu hồi, không xác nhận toàn bộ diff M2/M3.

## Findings

Chưa xác nhận finding Blocker/High/Medium trong phần đã kiểm. Báo cáo ban đầu nghi thiếu `internal_approved_at` đã rút lại vì trường được đưa vào qua `STAFF_ACCESS_FIELDS`. Các giới hạn bên dưới ngăn kết luận nghiệm thu đầy đủ.

## Standards và Spec

- Đã đọc route/service, cơ chế xác thực và luồng FE liên quan; kiểm thử dùng MySQL cô lập 127.0.0.1:33486, schema tổng hợp riêng, không dùng pj26.
- AC-01: Chrome thực hiện thu hồi cả nguồn khách và nguồn nội bộ, giao diện hiển thị lần lượt Khách hàng hoạt động và Chờ phê duyệt; danh sách chờ được cập nhật. Test BE kiểm các vai trò và validation.
- AC-02/03: tự chạy `node --test tests/shipperRevocation.test.js` với DB_HOST=127.0.0.1, DB_PORT=33486, DB_USER=root, DB_PASSWORD rỗng: 6/6 pass. Bộ test của BE bao gồm đơn mở, dữ liệu thanh toán, thu hồi đồng thời, nhận đơn đồng thời và rollback audit. Chrome tại 390×844 báo đúng một đơn chưa có kết quả và giữ vai trò Shipper. Đây là chạy độc lập bộ test do người triển khai viết, không phải bộ test độc lập.
- AC-04: bộ test BE kiểm cookie cũ sau cấp lại và cookie bị xóa; chưa tự xác minh luồng Shipper trên trình duyệt.
- AC-05: Chrome DevTools context cô lập, kết quả không tràn ngang ở 390×844, 820×1180 và 1440×900 (scrollWidth lần lượt 390, 820, 1425). Ở 390×844 form xác nhận không tràn, mở focus vào Quay lại, Shift+Tab đến lý do, và lỗi 409 hiển thị số đơn. Chưa kiểm đầy đủ Tab, vùng chạm, gửi lặp, hồi quy Staff/Customer và thao tác Shipper ở cả ba kích thước.

## Kết luận

**Chưa đủ bằng chứng nghiệm thu đầy đủ**: chưa review độc lập toàn bộ diff tích hợp, chưa kiểm giao diện Shipper và toàn bộ AC-05. Kết quả pass không thay thế nghiệm thu người dùng. Không sửa source; dữ liệu thử nằm trên instance cô lập.

## Kiểm tra bổ sung

- Hai context Chrome độc lập: Shipper đã đăng nhập `/shipper`; Admin thu hồi; Shipper chọn Đơn của tôi, request `/api/shipper/orders?scope=mine&page=1` trả 401 và trình duyệt chuyển `/admin/login`.
- Form xác nhận tại 820×1180: focus Quay lại, Shift+Tab tới lý do; textarea 673×101 px, nút Quay lại 104×49 px, xác nhận 165×49 px; scrollWidth 805. Tại 1440×900: textarea 461×101 px, các nút cùng kích thước; Tab qua Quay lại tới Xác nhận, scrollWidth 1425. Chưa gửi form bằng bàn phím ở hai kích thước này; không kiểm thao tác chạm trên thiết bị vật lý.
- Agent chính báo regression owner: FE 62/62 và BE 243/243; chưa tự chạy lại hai suite này.
- Phạm vi review source là các điểm thực hiện và test thu hồi đã đọc; chưa đối chiếu đầy đủ từng thay đổi của feature với snapshot baseline hash, nên không khẳng định đã review toàn bộ diff. Kết luận vẫn là chưa đủ bằng chứng review toàn diện.

## Bổ sung sau lần chạy lại

- Chrome context mới, 390×844: nhập lý do, Tab hai lần đến nút xác nhận rồi nhấn Enter; request hoàn thành và UI hiện Khách hàng cùng thông báo thành công. Chưa thực hiện Enter ở 820/1440.
- `FE/my-app/tests/deliveryAccess.test.mjs` gọi xác nhận hai lần khi promise fetch chưa resolve và kiểm chỉ phát một request; đây là kiểm thử jsdom do tác giả viết, không phải hai click thực tế trên Chrome khi mạng chậm.
- Đã đọc thêm route, validator, controller, service, model/migration, kiểm tra phiên và fixture/test liên quan; chưa dựng được từng diff của các file vốn untracked tại baseline từ snapshot chỉ chứa hash. Vì vậy không khẳng định đối chiếu toàn bộ diff feature. Không phát hiện finding mới trong phần đã đọc.
