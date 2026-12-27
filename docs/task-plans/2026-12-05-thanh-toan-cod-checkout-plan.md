# OPT-012 — Checkout chỉ hiển thị COD

Ngày tạo 05/12/2026 · Người dùng duyệt mốc 2 ngày 26/12/2026. Đã triển khai và kiểm chứng, chờ nghiệm thu. [Kết quả mốc 2](../code-changes/2026-12-26-dong-bo-api-change-log.md#mốc-2--checkout-cod)

## Mục tiêu và quyết định nghiệp vụ

Người dùng xác nhận TechStore hiện chỉ triển khai COD. Checkout vẫn hiện Bank Transfer, còn validator chấp nhận `bank` và chuyển yêu cầu xuống tầng ghi đơn. Trên MySQL cô lập, `bank` trả HTTP 500 vì enum của model chỉ nhận `cod`, `vnpay` và `momo`. Giao dịch thất bại giữ nguyên giỏ.

Đề xuất bỏ lựa chọn Bank Transfer khỏi checkout và từ chối `payment_method: "bank"` bằng HTTP 400 ngay ở validator. Tiếp tục chấp nhận `vnpay` và `momo` ở API để bảo toàn hành vi hiện có cho bên gọi trực tiếp. Giữ enum, dữ liệu đơn cũ và quy tắc vận hành. Phạm vi này chỉ xử lý lựa chọn và đầu vào bị lệch.

## Luồng và thay đổi dự kiến

| Đầu vào | Kết quả dự kiến |
| --- | --- |
| Mở checkout từ giỏ có hàng | Hiện COD đã chọn, giữ nội dung mô tả và form hiện tại. |
| Gửi `payment_method: "cod"` hoặc bỏ trường | Tạo đơn COD với HTTP 201 khi các điều kiện đặt hàng đáp ứng. |
| Gửi trực tiếp `payment_method: "bank"` | Validator trả HTTP 400 theo shape lỗi hiện có, giữ nguyên giỏ, đơn và tồn kho. |
| Gửi `vnpay` hoặc `momo` qua API như trước | Tiếp tục qua validator và vào luồng tạo đơn hiện có. |

- `FE/my-app/src/components/client/checkout/PaymentMethodSelector.jsx` · Bỏ lựa chọn Bank Transfer. Giữ nhãn và trạng thái chọn, focus và vùng chạm của COD. Component cha và hook đang dùng COD mặc định.
- `BE/src/validators/orderValidators.js:createOrderRules` · Bỏ `bank` khỏi danh sách giá trị và nội dung thông báo. Route vẫn gọi validator trước controller.
- Điểm tác động là bên gọi API trực tiếp gửi `bank` sẽ nhận 400 thay cho 500 đã tái hiện. Hoàn tác bằng các hunk UI và validator nếu cần. Không phát sinh migration hay thao tác sửa dữ liệu.

## Mốc và nghiệm thu

Mốc duy nhất gồm thay đổi hai tệp đích, hồi quy và review. Bắt đầu khi người dùng duyệt phạm vi UI và API.

| AC | Điều kiện |
| --- | --- |
| AC-012-01 | Chrome ở 390×844, 768×1024 và 1440×900 chỉ thấy COD đã chọn. Checkout từ giỏ hợp lệ, Tab qua form và gửi COD được. |
| AC-012-02 | HTTP integration trên MySQL cô lập xác nhận `bank` trả 400 và giữ giỏ, đơn, tồn kho. Kiểm luồng tạo đơn COD cả khi gửi rõ và khi bỏ trường. |
| AC-012-03 | `vnpay` và `momo` giữ hành vi API hiện có. Chạy lại frontend lint, test, production build và suite backend liên quan. |

Baseline `a1960e2fe680ac94deeaa2f428545bf770a4bab9`, nhánh `UI/Shipper_UI`, index rỗng. Trước khi ghi plan có 74 tệp tracked sửa, một tệp mock đã xóa và 39 tệp untracked. `CheckoutForm.jsx`, `orderModel.js` và `orderStatusService.js` có thay đổi từ các mốc trước. Hai tệp đích sạch.
