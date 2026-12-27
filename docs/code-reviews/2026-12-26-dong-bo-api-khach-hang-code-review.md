# Đối chiếu API khách hàng

Ngày 26/12/2026 · refactor/restfull-api · 2b4e202a829f98d9acaba75f56651159be70eae9 · Khảo sát trước sửa, chưa nghiệm thu.

## Phát hiện cần xử lý

- **High — POST /api/orders**. FE `components/client/checkout/PaymentMethodSelector.jsx:11` cho chọn bank → `hooks/client/useCheckout.js:80` gửi nguyên giá trị → BE `validators/orderValidators.js:47` nhận → `services/client/orderService.js:154` ghi vào `models/orderModel.js:56` chỉ cho cod/vnpay/momo. Người mua có thể không đặt được hàng. [Plan COD đã có](../task-plans/2026-12-05-thanh-toan-cod-checkout-plan.md) ghi nhận 500 trước đây. Đề nghị duyệt lại phạm vi bỏ bank trên UI và trả 400 trước giao dịch, giữ các phương thức API cũ khác. Kiểm giỏ, đơn, tồn kho khi từ chối.
- **Medium — POST /api/reviews/:id/replies**. FE `pages/client/productDetail.jsx:13,62` lấy user từ `contexts/authContext.jsx:132` chỉ giữ customer. `components/comments/commentSection.jsx:38,171` yêu cầu admin để hiện nút. Dù `hooks/client/useProductReviews.js:84` gọi đúng service, quản trị viên không tới được thao tác này từ trang sản phẩm. BE `routes/client/reviewRoutes.js:47` yêu cầu admin. Đề nghị chốt vị trí thao tác trong khu quản trị cùng PUT status, giữ nguyên quyền và ngữ cảnh khách.
- **Low — quy ước phụ**. BE `controllers/client/productController.js:22,33,44,71` chỉ parseInt cho các feed và related, khác giới hạn truy vấn ở `validators/productValidators.js:34-45`. FE `hooks/client/useHomeProducts.js:70-72` dùng mặc định nên vẫn khớp. Nếu siết khoảng giá trị, kiểm các caller ngoài FE trước. Hai feed features/newarrival cùng sắp theo created_at ở `services/client/productService.js:47-49`. Chưa có căn cứ đổi tiêu chí nổi bật.

## Hợp đồng

23 route BE, 19 có lời gọi FE, gồm một thao tác bị ẩn. 17 MATCH theo mã và dữ liệu FE dùng, 2 MISMATCH, 4 MISSING FE gồm ba alias. Chưa kiểm thử trực tiếp trong phụ lục này.

Tiền tố BE là `BE/src/`, FE là `FE/my-app/src/`. Mỗi nhóm ghi tên gốc X. Ba số cuối là dòng `routes/client/XRoutes.js`, `controllers/client/XController.js` và `services/api/client/XService.js` tương ứng. URL ghép sau /api. P công khai, K cookie auth_token của customer, A cookie admin. ID giỏ và đánh giá là số nguyên dương. Q là query, còn lại là JSON body trừ multipart. Dấu ? chỉ trường tùy chọn. Không ghi tức không cần đầu vào ngoài path.

Thành công trả {success:true,data} với kiểu data bên dưới. Lỗi {success:false,message,code?} theo validator hoặc `middleware/errorHandler.js:4`. Mọi dòng có thể gặp 500, K/A thêm 401,403. FE dùng `services/api/httpClient.js:9` với credentials include trừ khi ghi khác, lỗi kèm status và payload.

| Nhóm X | Method và path | Quyền, đầu vào | HTTP và dữ liệu, lỗi chính | BE/BE/FE | Đối chiếu |
|---|---|---|---|---|---|
|product|GET /products|P Q tìm kiếm bên dưới|200 Product[] + total,page,limit,totalPages ở root, 400|13/14/30|MATCH|
|product|GET /products/features|P Q page=1,limit=10|200 Product[] + total,page,limit|19/25/10|MATCH|
|product|GET /products/popular|P Q page=1,limit=10|200 Product[] + total,page,limit|21/36/15|MATCH|
|product|GET /products/newarrival|P Q page=1,limit=10|200 Product[] + total,page,limit|23/47/5|MATCH|
|product|GET /products/:id|P id sản phẩm|200 Product, 404|25/62/34|MATCH|
|product|GET /products/:id/related|P Q limit=4|200 Product[], thiếu sản phẩm trả []|27/73/39|MATCH|
|category|GET /categories|P|200 Category[]|6/6/5|MATCH|
|review|GET /reviews/home|P FE omit cookie|200 trích đoạn đánh giá[]|25/7/5|MATCH|
|review|GET /reviews|P Q productId|200 Review[] có media,replies,likeCount,isPending, 400|28/23/9|MATCH|
|review|POST /reviews|K multipart productId,productVariantId?,rating 1–5,title? ≤255,content 1–2000,media ≤5 tệp 50 MiB/tệp|201 Review, 400/404|36/49/16|MATCH|
|review|POST /reviews/:id/replies|A content 1–1000|201 Reply, 400/404|47/75/24|MISMATCH|
|review|PUT /reviews/:id/status|A status approved hoặc rejected|200 Review, 400/404|57/92/—|MISSING FE|
|review|POST /reviews/:id/like|K|200 {id,likeCount}, 400/404|67/108/20|MATCH|
|cart|GET /cart|K|200 {cart,items}, giỏ trống null và []|57/32/5|MATCH|
|cart|POST /cart/items|K productId,variantId,quantity? 1–100|200 {cart:{id,user_id,items}}, 400/404|22/22/10|MATCH|
|cart|PUT /cart/items|K variantId,quantity 1–100|200 {success,variantId,quantity}, 400/404|29/57/—|MISSING FE|
|cart|PUT /cart/items/:variantId|K quantity 1–100|200 {success,variantId,quantity}, 400/404|36/57/17|MATCH|
|cart|DELETE /cart/items|K variantId|200 {success,variantId}, 400/404|43/80/—|MISSING FE|
|cart|DELETE /cart/items/:variantId|K|200 {success,variantId}, 400/404|50/80/25|MATCH|
|order|POST /orders|K thông tin nhận hàng bên dưới|201 Order, 400/404|20/37/5|MISMATCH|
|order|GET /orders/my-orders|K|200 Order[] của tài khoản|29/53/13|MATCH|
|order|GET /orders|K|200 cùng dữ liệu my-orders|30/53/—|MISSING FE|
|order|PUT /orders/:id/cancel|K expected_status,request_id 8–64 chữ số/chữ cái ASCII hoặc _ và -,reason? ≤1000|200 {id,order_status:cancelled}, 400/404/409|33/73/18|MATCH|

- Tìm kiếm theo `validators/productValidators.js:10` cho phép q ≤100, brand/category ≤255, price theo nhóm all/under-10m/10m-20m/20m-30m/above-30m, sale true/false, sort newest/price_asc/price_desc/popular, page ≥1, limit 1–100. `hooks/client/useProductSearch.js:38-57` đọc metadata root.
- Đặt đơn theo `validators/orderValidators.js:21` cần receiver_name, receiver_phone kiểu VN, address. Tùy chọn receiver_email hợp lệ, payment_method mặc định cod và note ≤1000. BE lấy giỏ, tính giá trong giao dịch. Hủy đơn pending chưa trả tiền theo `services/orderStatusService.js:139-176`, FE `hooks/client/useUserProfile.js:105-113` lưu mã để thử lại khi chưa biết kết quả.
- Ba alias không có nhu cầu tích hợp riêng. Giữ tương thích. POST giỏ và GET giỏ đặt items ở hai cấp khác nhau theo `services/client/cartService.js:194,221`. FE đọc danh sách từ GET. Khi sửa cần kiểm thêm, đổi số lượng, xóa và mua lại.
