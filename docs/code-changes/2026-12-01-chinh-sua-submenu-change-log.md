# Chỉnh khoảng cách submenu trang chủ

Ngày tạo 2026-12-01.

## Bố cục hiện hành

Sau đợt thiết kế lại trang chủ, `CategoryRibbon` vẫn nằm dưới banner và mở danh sách theo danh mục. Bố cục hiện dùng `flex-wrap`, ô rộng 1/4 hàng trên mobile và 1/7 từ breakpoint `md`. Thêm danh mục sẽ xuống hàng. Các số đo cuộn ngang và chiều rộng cố định bên dưới thuộc giao diện ngày 01/12. [CategoryRibbon](../../FE/my-app/src/components/client/home/categoryRibbon.jsx#L103) · [Guide thiết kế lại trang chủ](2026-12-18-thiet-ke-lai-trang-chu-change-log.md)

## Thay đổi tại mốc 01/12

- Sửa `CategoryRibbon`. Trước đây, chiều rộng link phụ thuộc vào nhãn một dòng, còn hàng luôn căn giữa từ breakpoint `md`. Vì vậy, các ô icon có khoảng cách khác nhau và mục đầu bị cắt khi hàng tràn ở tablet. Sau thay đổi, các link có cùng chiều rộng theo breakpoint, nhãn tự xuống dòng và icon thẳng hàng theo mép trên. Nhãn có chiều cao tối thiểu hai dòng để chỉ số hover thẳng hàng với các tên dài một hoặc hai dòng. Hàng dùng `justify-center-safe` để tự căn giữa khi đủ chỗ và căn trái khi cần cuộn ngang. [categoryRibbon.jsx](../../FE/my-app/src/components/client/home/categoryRibbon.jsx)
- Thêm báo cáo này để lưu số đo trước và sau, phạm vi thay đổi và kết quả kiểm tra.

Trang chủ render `CategoryRibbon` ngay dưới banner. Các danh mục từ API hoặc danh sách dự phòng đi qua cùng bố cục. Chiều rộng đồng nhất xử lý được nhãn có độ dài khác nhau. Căn hàng dựa trên phần không gian thực tế cũng xử lý được trường hợp số lượng danh mục tăng. [home.jsx](../../FE/my-app/src/pages/client/home.jsx)

## Đối chiếu tiêu chí nghiệm thu

| Tiêu chí | Kết quả | Bằng chứng |
| --- | --- | --- |
| Các ô icon cách đều và thẳng hàng | Đạt | Đo trên trang chủ ở 320, 390, 768, 820, 1024 và 1440 px. Tại 1440 px, khoảng cách trước sửa là 48–95,9 px và sau sửa là 80 px cho mọi cặp kề nhau. |
| Căn giữa khi đủ chỗ, cuộn đến cả hai đầu khi tràn | Đạt | Ở 1440 px, hai lề trong vùng cuộn đều là 164 px. Ở 768 px, phần mục đầu bị cắt giảm từ 50,2 px xuống 0 px. Các mục đầu và cuối đều hiển thị trọn vẹn ở vị trí cuộn tương ứng. |
| Nhãn dài tự xuống dòng, kể cả khi số danh mục tăng | Đạt | Trên DOM của trang chủ, mô phỏng 12 mục với một nhãn dài liền ký tự tại 320, 768 và 1440 px. Nhãn nằm trong vùng bấm, hàng icon đều và hai đầu đều cuộn tới được. |
| Link vẫn mở trang sản phẩm theo danh mục | Đạt | Bấm “Tai nghe & Âm thanh” và xác nhận trình duyệt chuyển tới `/products?cate=am-thanh`. |

## Kiểm tra

- `npm run lint` và `git diff --check` đạt.
- `npm test` đạt 32/32. Vite báo cổng WebSocket 24678 đang được sử dụng trong khi chạy bộ test.
- `npm run build` thành công. Vite cảnh báo có chunk JavaScript vượt 500 kB sau minify.
- Kiểm tra bố cục và điều hướng bằng trình duyệt Chromium tích hợp trong Orca. Trường hợp 12 mục được mô phỏng trong DOM. Chưa kiểm tra Firefox, Safari hoặc trên thiết bị thật.

## Tinh chỉnh nhãn theo phản hồi

“Tai nghe & Âm thanh” và “Đồng hồ thông minh” còn xuống hai dòng với kích thước cũ. Tăng chiều rộng chung của mỗi vùng bấm lên 120 px trên mobile và 128 px từ breakpoint `sm`. Phần chữ có 112 hoặc 120 px để hiển thị, đủ cho hai nhãn hiện tại. Giảm `gap` xuống 8 px và 16 px từ breakpoint `xl`, giữ khoảng cách giữa các icon trên tablet và desktop. Trên mobile dưới `sm`, khoảng cách giữa các icon tăng từ 56 px lên 72 px. [categoryRibbon.jsx](../../FE/my-app/src/components/client/home/categoryRibbon.jsx)

| Tiêu chí bổ sung | Kết quả | Bằng chứng |
| --- | --- | --- |
| Hai nhãn hiển thị đầy đủ trên một dòng | Đạt | Đo các dòng chữ trên trang chủ bằng Chromium ở 320, 390, 768, 820, 1024 và 1440 px. Cả 7 nhãn hiện tại đều nằm trên một dòng tại các kích thước đã kiểm tra. |
| Icon tiếp tục cách đều và cuộn được tới cả hai đầu | Đạt | Đo lại ở sáu kích thước với danh mục hiện tại. Mô phỏng thêm trường hợp 12 danh mục và một nhãn dài liền ký tự ở 320, 768 và 1440 px. Nhãn dài vẫn tự xuống dòng trong vùng bấm. |

Chạy lại `npm run lint`, `npm run build`, `npm test` và `git diff --check`. Kết quả đều đạt, gồm 32/32 test. Hai cảnh báo Vite đã ghi ở trên vẫn xuất hiện.
