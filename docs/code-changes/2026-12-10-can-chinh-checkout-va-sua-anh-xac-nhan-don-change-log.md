# Code Review Guide — Căn chỉnh checkout và sửa ảnh xác nhận đơn

Ngày tạo 2026-12-10 · Mốc sửa giao diện · Sửa nhỏ theo Mục 1.2 của `AGENTS.md`

Baseline `7f1603ae75c7949109e6200d8ec857da91d1c5fc` · Worktree `chinh-sua-giao-dien-checkOut` · Nhánh `UI/chinh-sua-UI-checkOut`

Đã triển khai và tự review theo Ponytail Review. Chờ người dùng nghiệm thu.

## 1. Điều cần biết trước khi duyệt

- Checkout đã bỏ mã bưu chính. Ô tỉnh/thành phố và ô địa chỉ có cùng chiều rộng. Gợi ý nhập địa chỉ được rút gọn để dễ đọc trên điện thoại.
- Trang xác nhận lấy ảnh theo mã biến thể trong giỏ. Nếu đơn trả về một biến thể chưa có ảnh trong dữ liệu checkout và API tạo đơn cũng thiếu ảnh, trang dùng ảnh mặc định.
- Đã đặt đơn COD qua giao diện Chrome với Express và MySQL 8.4.3. Hai biến thể của cùng một sản phẩm thử hiển thị đúng hai ảnh khác nhau. Phạm vi tự review là luồng mua hàng tương tác với giỏ thông thường.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Nhập địa chỉ | Tỉnh/thành phố chia hàng với mã bưu chính từ breakpoint `sm` | Bỏ mã bưu chính, tỉnh/thành phố rộng bằng địa chỉ. Hai ô tên chia đều hàng từ 640px và xếp dọc trên điện thoại. | AC-01 |
| Ảnh trên trang xác nhận | Phản hồi tạo đơn thiếu ảnh nên giao diện hiển thị ảnh mặc định | Ghép ảnh theo mã biến thể. Trường hợp thiếu ảnh hoặc ảnh tải lỗi dùng ảnh mặc định. | AC-02 |

## 3. Luồng xử lý

- Sau PR #31, [checkout chỉ hiển thị COD](../../FE/my-app/src/components/client/checkout/PaymentMethodSelector.jsx#L3). API nhận `cod`, `vnpay`, `momo`, dùng COD khi thiếu trường và [trả 400 cho bank](../../BE/src/validators/orderValidators.js#L43). [Đồng bộ API · M2](2026-12-26-dong-bo-api-change-log.md#mốc-2--checkout-cod)

- Giỏ chọn ảnh theo biến thể → checkout gửi địa chỉ gồm đường và tỉnh/thành phố → API trả đơn → trang xác nhận ghép từng dòng đơn với ảnh từ giỏ.
- Giỏ có biến thể 7 màu đen và 9 màu xanh. API trả dòng 9 trước dòng 7. Hai ảnh vẫn đi với đúng biến thể.
- Khi API trả lỗi tạo đơn, checkout giữ thông tin đã nhập để khách thử lại. Ảnh trả HTTP 404 được đổi sang ảnh mặc định.

## 4. Điểm mở code

| Ưu tiên | File, hàm và dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `FE/my-app/src/hooks/client/useCart.js:74` · `useCart` | Chọn ảnh theo mã biến thể. Có thể dùng ảnh chung nếu dữ liệu cũ không gắn mã biến thể. | Giỏ dùng ảnh của màu khác. | Đặt hai màu của cùng sản phẩm. |
| Cao | `FE/my-app/src/hooks/client/useCheckout.js:77` · `handleSubmit` | Gửi địa chỉ đã bỏ khoảng trắng thừa và chuyển bảng ảnh theo mã biến thể khi đơn thành công. | Địa chỉ thừa dấu phân cách hoặc sai ảnh khi API đảo thứ tự các dòng. | Đối chiếu payload tạo đơn và đổi thứ tự phản hồi. |
| Cao | `FE/my-app/src/pages/client/orderSuccess.jsx:39` · `OrderSuccess` và `FE/my-app/src/components/client/orderSuccess/OrderItemsSummary.jsx:22` · `OrderItemsSummary` | Chuyển dữ liệu ảnh vào danh sách và ghép theo `product_variant_id`. Dùng helper ảnh hiện có cho đường dẫn và lỗi tải. | Ảnh mặc định xuất hiện dù giỏ có đúng ảnh. | Xem ảnh trên trang xác nhận và thử một URL ảnh trả 404. |
| Thường | `FE/my-app/src/components/client/checkout/CheckoutForm.jsx:70` · `CheckoutForm` | Ô địa chỉ và tỉnh/thành phố chiếm đủ hàng. | Cạnh phải lệch hoặc còn một ô trống trong lưới. | Mở checkout trên điện thoại, tablet và desktop. |

Câu hỏi tự review. Nếu API trả các dòng đơn theo thứ tự ngược lại, trang dựa vào dữ liệu nào để chọn đúng ảnh?

## 5. Phạm vi thay đổi

- Sửa `CheckoutForm.jsx` và `useCheckout.js` cho bố cục, dữ liệu địa chỉ và chuyển ảnh đến trang xác nhận.
- Sửa `useCart.js`, `orderSuccess.jsx` và `OrderItemsSummary.jsx` cho nguồn ảnh tại giỏ, checkout và xác nhận.
- Sửa [ca hồi quy ảnh theo biến thể](../../FE/my-app/tests/authSession.test.mjs#L341) để kiểm tra luồng giỏ → checkout → xác nhận. Thêm tài liệu này. Hồi quy gồm tải giỏ, mất phiên khi gửi đơn và quyền xem trang xác nhận.
- Hợp đồng API, cơ sở dữ liệu và quyền truy cập nằm ngoài phần sửa. `package-lock.json` đã thay đổi lúc bắt đầu. `AGENTS.md` thay đổi trong lúc làm việc, tách khỏi diff của task.

## 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng |
| --- | --- | --- |
| AC-01 | Đạt với API mô phỏng | Chrome ở 390×844, 768×1024 và 1440×900. Ô tỉnh/thành phố rộng 358, 720 và 488 px tương ứng, bằng ô địa chỉ. Sáu ô nhập đều cao 51,5 px, không tràn ngang. Tab từ địa chỉ sang tỉnh/thành phố có viền focus. |
| AC-02 | Đạt trên MySQL 8.4.3 cô lập | Chrome đặt đơn `TS-1` qua API thật, nhận HTTP 201. Biến thể 71 tải `galaxy-s24-ultra.png` và biến thể 92 tải `xiaomi-14-ultra.png`. Cả hai ảnh trả HTTP 200, hiển thị được và trùng nội dung tệp tương ứng. Test hồi quy với API mô phỏng bao phủ thứ tự dòng thay đổi, ảnh thiếu, ảnh 404 và thử lại khi API tạo đơn báo lỗi. |

- `npm test` đạt 36/36. `npm run lint`, `npm run build` và `git diff --check` chạy thành công. Build báo một gói JavaScript vượt ngưỡng cảnh báo 500 kB.
- Kiểm tra cuộn đến nút đặt hàng và liên kết ở trang xác nhận. Đơn thử được lưu với COD, trạng thái thanh toán `pending`, hai dòng hàng và tổng 275.000 ₫. Giỏ đã rỗng sau đặt hàng. Database thử đã được dọn sau khi chạy.
- Đã tự review theo tiêu chí đúng, an toàn, kiểm thử và độ đơn giản. Nghiệm thu tại mốc sửa giao diện này.
