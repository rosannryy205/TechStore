# Code Review Guide — Sửa ảnh đính kèm trong đánh giá

Tạo ngày 2026-12-03 · Mốc sửa lỗi cục bộ · Baseline `a1960e2fe680ac94deeaa2f428545bf770a4bab9` · Worktree `chuc-nang-reviews`. Đã triển khai, chờ người dùng nghiệm thu.

## 1. Điều cần biết trước khi duyệt

- API trả đường dẫn tương đối `/uploads/reviews/…`. Backend trả HTTP 200 cho tệp PNG gốc. Trước khi sửa, thẻ media dùng trực tiếp đường dẫn tương đối khiến trình duyệt yêu cầu tệp trên origin Frontend.
- Đã xác minh ảnh PNG người dùng cung cấp tải và giải mã ở trang chi tiết chạy cục bộ. Video được kiểm tra URL ở test component. Chưa kiểm tra playback video trên trình duyệt.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Hiện ảnh/video đính kèm | Trỏ đường dẫn tương đối về origin trang | Dùng địa chỉ Backend cấu hình cho đường dẫn `/uploads/`, giữ URL tuyệt đối đã có | AC-01 |

## 3. Luồng xử lý

- Trang sản phẩm và trang quản trị `/admin/comments` hiện dùng chung thẻ đánh giá và đoạn phân giải URL ảnh/video. [Đồng bộ API · M5](2026-12-26-dong-bo-api-change-log.md#mốc-5--màn-hình-đánh-giá-trong-khu-quản-trị)

- API đánh giá → `CommentSection` → `CommentItem` → `resolveProductImageUrl` → thẻ ảnh hoặc video.
- Ví dụ `/uploads/reviews/1796298589613-861020105.png` → URL cùng đường dẫn trên Backend → HTTP 200 `image/png`. Tệp hỏng hoặc thiếu vẫn thất bại theo cơ chế tải media của trình duyệt.

## 4. Mở code theo thứ tự này

| Ưu tiên | File:hàm:dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | [commentItem.jsx · URL media](../../FE/my-app/src/components/comments/commentItem.jsx#L186) | Dùng helper URL ảnh có sẵn cho `src` của ảnh và video | Media gửi request sang sai origin | Mở Network trên trang chi tiết và kiểm tra Request URL của ảnh |
| Vừa | [authSession.test.mjs · ảnh và video đính kèm](../../FE/my-app/tests/authSession.test.mjs#L149) | Kiểm tra URL thực tế của các thẻ sau khi nhận response đánh giá | Tái xuất hiện URL tương đối hoặc sửa nhầm URL tuyệt đối | Chạy test hồi quy từ `FE/my-app` |

- Câu hỏi tự review. Trình duyệt gửi yêu cầu tới máy chủ nào nếu `src` chỉ là `/uploads/reviews/…`?

## 5. Phạm vi thay đổi

- Sửa `FE/my-app/src/components/comments/commentItem.jsx` và `FE/my-app/tests/authSession.test.mjs`. Thêm tài liệu này. Tái sử dụng helper `imageHelper.js` hiện có.
- API, dữ liệu trong MySQL và thư mục upload tiếp tục dùng contract hiện có. Diff tính năng đánh giá trên trang chủ và `package-lock.json` đã có từ trước lần sửa này.

## 6. Kiểm chứng và nghiệm thu

| AC | Trạng thái | Bằng chứng |
| --- | --- | --- |
| AC-01 | Đạt | Test thất bại trước sửa và đạt sau sửa. Orca mở `/product_detail?id=12` trên một origin khác Backend, tải tệp PNG thật và giải mã được 1920 × 1080. |

- Suite Frontend đạt 33/33. Lint, build và `git diff --check` đều đạt. Vite báo cảnh báo bundle chính trên 500 kB.
- Kiểm tra thủ công trên môi trường của người dùng bằng cách mở lại trang chi tiết, xem ảnh và đối chiếu Request URL với địa chỉ Backend. Điểm dừng là chờ nghiệm thu.
