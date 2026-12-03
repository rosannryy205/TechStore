# Kế hoạch đánh giá sản phẩm trên trang chủ Client

Tạo ngày 2026-12-03. Người dùng đã duyệt cả hai mốc. Đã triển khai và chờ người dùng nghiệm thu. [Biên bản phỏng vấn](../interviews/2026-12-03-danh-gia-san-pham-trang-chu-interview.md) · [Code Review Guide](../code-changes/2026-12-03-danh-gia-san-pham-trang-chu-change-log.md) · [Review độc lập](../code-reviews/2026-12-03-danh-gia-san-pham-trang-chu-code-review.md).

Baseline: nhánh `feature/reviews`, worktree `chuc-nang-reviews`, HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`. `package-lock.json` tại root đã có một thay đổi unstaged trước task. Baseline không có thay đổi staged hay file untracked.

## 1. Hành vi và phạm vi

Hiện tại trang chủ chưa có khối Product Review. Trang chi tiết Product dùng `CommentSection` và API `GET /api/reviews?productId=…`, chỉ truy vấn theo từng Product. API cũ lọc theo Product ID và hiện có thể trả cả đánh giá `pending` hoặc `rejected`.

### Quyết định đã chốt

- Trang chủ hiển thị cho khách truy cập xem. Người muốn viết đánh giá đi tới trang chi tiết Product.
- Lấy Review ở trạng thái `approved`, thuộc Product đủ điều kiện xuất hiện trong danh mục Client. Áp dụng quy tắc từ `getProductPage` ở `BE/src/services/client/productSearchService.js`: Product, Brand, Category hoạt động và có ít nhất một Variant hoạt động. Product đủ điều kiện vẫn có thể hết hàng.
- Lấy tối đa 6 đánh giá mới nhất trên toàn bộ tập đủ điều kiện, gồm cả đánh giá chưa xác minh mua hàng và mọi mức sao.
- Thẻ có tên Product dẫn tới trang chi tiết, số sao, trích đoạn, tên hiển thị của người viết và nhãn “Đã mua hàng” khi có xác minh.
- Khi tập kết quả rỗng, giữ khối đánh giá và hiện “Chưa có đánh giá”.

Đề xuất đặt khối dưới “Sản phẩm được tin dùng nhất”, trước `HighlightSection`, với 1/2/3 cột tùy chiều rộng màn hình. Sắp theo ngày viết `created_at DESC`, phân thứ tự theo `id DESC` khi trùng ngày giờ. Một Product có thể xuất hiện nhiều lần nếu có nhiều đánh giá nằm trong 6 kết quả.

Phạm vi triển khai gồm API đọc mới và khối hiển thị ở trang chủ. Ngoài phạm vi: biểu mẫu viết đánh giá, lượt thích, phản hồi trên trang chủ, thay đổi quyền kiểm duyệt hoặc UI Admin, thay đổi API trang chi tiết, schema và migration.

## 2. Luồng và giải pháp

- Luồng đọc đi qua `GET /api/reviews/home` công khai → `getHomeReviewsController` → `getHomeReviews`. Truy vấn lọc `approved` và điều kiện danh mục trước khi sắp xếp và giới hạn 6 bản ghi. Dùng điều kiện tồn tại Variant hoạt động để nhiều Variant không nhân kết quả. Tái sử dụng quan hệ Review–Product và các model hiện có. Một request cho cả khối giúp tránh gọi API theo từng Product.
- API trả `200 { success: true, data: [...] }`. Trường dự kiến gồm `id`, `product: { id, name }`, `rating`, `excerpt`, `authorName` và `hasPurchased`. `authorName` lấy từ tên hiển thị. Trích đoạn là văn bản thuần, đề xuất giới hạn 180 ký tự. Danh sách trường cho phép ở server loại trừ định danh tài khoản, email, điện thoại, Order ID, media và replies. Nhãn mua hàng lấy từ `is_verified_purchase`.
- `Home` gọi `useHomeReviews` → `reviewService.getHomeReviews` → `httpClient`, rồi truyền dữ liệu và trạng thái cho `HomeReviewSection`. Dùng `StarRating` ở chế độ chỉ đọc. Tên Product dẫn tới `/product_detail?id=<id>` theo route hiện có. Hook hủy request khi unmount hoặc thay lượt tải. Khối có skeleton riêng và nút “Thử lại” chỉ tải lại đánh giá khi gặp lỗi.
- Review 2 sao đã duyệt của Product 42 có ngày viết mới hơn Review 5 sao thì xuất hiện trước. Review 2 sao chưa xác minh vẫn xuất hiện, thẻ không có nhãn mua hàng. Review `pending` mới hơn cả hai bị loại trước giới hạn. Khi tập kết quả rỗng, API trả `200` với `data: []` và khối hiện “Chưa có đánh giá”. Lỗi truy vấn chuyển vào `errorHandler`, FE hiển thị lỗi tại khối đánh giá và các khối Product vẫn dùng dữ liệu của chúng.

## 3. Mốc triển khai và điểm dừng

| Mốc | File/hàm dự kiến | Điểm kiểm chứng |
| --- | --- | --- |
| 1. API đọc | `BE/src/routes/client/reviewRoutes.js`, `BE/src/controllers/client/reviewController.js` (`getHomeReviewsController`), `BE/src/services/client/reviewService.js` (`getHomeReviews`), `BE/tests/homeReviews.test.js` | Kiểm chứng AC-01, AC-02, AC-03, AC-06 bằng test HTTP và schema MySQL kiểm thử riêng. Cập nhật Code Review Guide. Dừng bàn giao API trước khi nối FE, trừ khi người dùng duyệt cả hai mốc. |
| 2. Khối đánh giá | `FE/my-app/src/services/api/client/reviewService.js`, `FE/my-app/src/hooks/client/useHomeReviews.js`, `FE/my-app/src/components/client/home/homeReviewSection.jsx`, `FE/my-app/src/pages/client/home.jsx` | Phụ thuộc mốc 1. Kiểm chứng AC-04, AC-05, AC-06 bằng lint/build/test và thao tác trên Client. Cập nhật Code Review Guide và thực hiện review độc lập Standards/Spec trước nghiệm thu cuối. |

## 4. Tiêu chí nghiệm thu và test dự kiến

| AC | Kỳ vọng | Kiểm chứng dự kiến |
| --- | --- | --- |
| AC-01 | Khách chưa đăng nhập đọc được dữ liệu thật với schema công khai theo allowlist. | Gọi API không cookie. Kiểm tra response khi có dữ liệu và `data: []` khi không có đánh giá đủ điều kiện. Soát các trường công khai trên từng bản ghi. |
| AC-02 | Chỉ hiện đánh giá `approved` gắn với Product đủ điều kiện. Đánh giá chưa xác minh vẫn được chọn và Product hết hàng vẫn hợp lệ. | Seed `pending`/`rejected`, Product/Brand/Category tắt, Product chỉ có Variant tắt và Product có Variant hoạt động hết hàng. Gọi lại sau khi đổi trạng thái duyệt. |
| AC-03 | Tối đa 6 đánh giá theo ngày viết giảm dần, thứ tự ổn định khi trùng ngày, giữ cả sao thấp. | Seed hơn 6 bản ghi hợp lệ, timestamp trùng, Product có nhiều Variant hoạt động và đánh giá khác mức sao. So sánh ID theo thứ tự và kiểm tra không lặp bản ghi. |
| AC-04 | Thẻ hiển thị đúng tên Product, số sao, trích đoạn, tên người viết và nhãn “Đã mua hàng” với đánh giá có xác minh. Liên kết mở đúng chi tiết Product trên desktop/mobile và dùng được bằng bàn phím. | Đối chiếu với payload, thử đánh giá dài, 1–5 sao, đối tượng đã/chưa mua, kiểm tra liên kết và thao tác Tab/Enter. |
| AC-05 | Response rỗng giữ khối và hiện “Chưa có đánh giá”. Khi tải hiển thị skeleton. Khi lỗi hiện nút thử lại tại khối và phần còn lại của trang chủ vẫn sử dụng được. | Thử response chậm, `[]`, lỗi rồi khôi phục, điều hướng khỏi trang trong lúc tải. Đếm request và xác nhận retry chỉ tải API đánh giá. |
| AC-06 | Luồng trang chi tiết và quyền ghi/duyệt hiện có tiếp tục hoạt động. | Chạy suite BE, kể cả `accountStatusAuth.test.js`, kiểm tra API GET cũ vẫn yêu cầu `productId`. Smoke test mở trang chi tiết, gửi bằng tài khoản hợp lệ và đọc kết quả; kiểm tra quyền Admin với duyệt. |

Các lệnh dự kiến gồm `git diff --check`, `node --check` các file BE, `npm --prefix BE test`, `npm --prefix FE/my-app run lint`, `npm --prefix FE/my-app run build` và `npm --prefix FE/my-app test`. Kết quả thực tế nằm trong Code Review Guide.

## 5. Rủi ro, phục hồi và phê duyệt

- Endpoint công khai mới cần chốt allowlist, lọc trước giới hạn và kiểm độ ổn định của truy vấn với nhiều Variant. Kiểm tra kế hoạch truy vấn khi chạy mốc 1 nếu dữ liệu thử cho thấy truy vấn chậm. Schema chưa cần đổi theo phương án hiện tại.
- Truy vấn trang chi tiết có hành vi công khai rộng hơn khối trang chủ. AC-02 áp dụng riêng cho API mới. Việc đổi endpoint cũ cần phạm vi và duyệt riêng. Repo có API Admin để duyệt; khi môi trường chưa có dữ liệu `approved`, kiểm thử bằng dữ liệu mẫu trên schema kiểm thử.
- Nếu cần phục hồi, khôi phục phần tích hợp FE trước, sau đó bỏ route mới khi không còn client gọi. Không có dữ liệu cần hoàn tác vì cả hai mốc chỉ bổ sung luồng đọc.
- Người dùng đã chốt Q1–Q5 và xác nhận “Duyệt cả 2 mốc”. Phạm vi được phép gồm API công khai mới và khối hiển thị trên trang chủ, cùng các kiểm thử ở Mục 4.
- Triển khai giữ các AC đã duyệt. Bổ sung tên dự phòng “Khách hàng” cho tài khoản thiếu tên và chuyển focus về tiêu đề khối khi bấm “Thử lại” để hỗ trợ bàn phím.
