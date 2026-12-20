# Review độc lập — Thiết kế lại trang chủ TechStore

Ngày tạo: 2026-12-18 | [Plan](../task-plans/2026-12-17-thiet-ke-lai-trang-chu-plan.md) | [Code Review Guide](../code-changes/2026-12-18-thiet-ke-lai-trang-chu-change-log.md)

## Mốc 2 — Đạt sau kiểm lại

Hai reviewer độc lập Standards và Spec cùng phát hiện hai lỗi Medium dưới đây. Cả hai đã kiểm lại bản sửa và không còn phát hiện mở. Không có Blocker, High hoặc Low cần xử lý.

| Mức | Vị trí và cách tái hiện | Ảnh hưởng và cách sửa đã kiểm lại |
| --- | --- | --- |
| Medium, đã sửa | `FE/my-app/src/hooks/client/useBannerPlayback.js:useBannerPlayback:6`. Rê chuột lên banner, bật giảm chuyển động rồi rời chuột. Lịch cũ bỏ qua thay đổi trong lúc dừng. | Banner tự chuyển sau 6 giây dù cần giữ nguyên. Tách listener ở dòng 16 khỏi effect hẹn giờ. Chrome giữ nguyên slide sau 6,2 giây và test tại `FE/my-app/tests/bannerPlayback.test.mjs:8` bao phủ tình huống này. |
| Medium, đã sửa | `FE/my-app/src/hooks/client/useHomeProducts.js:mapProductsForHome:4`. Bản tắt giá 12 triệu và bản đang bán giá 30 triệu khiến thẻ báo 12 triệu. Giá 0 ở đầu cũng có thể che giá dương kế tiếp. | Khách thấy giá sai so với danh sách phiên bản. Lọc trạng thái trước khi tính giá ở dòng 16, bỏ giá không hợp lệ trong vòng lặp dòng 24. Chrome hiện 30 triệu và chọn đúng giá 20 triệu sau giá 0. Test `FE/my-app/tests/homeProducts.test.mjs:9` kiểm thêm giá giảm 28 triệu và trường hợp rỗng. |

### Standards

- Reviewer rà nguồn, nơi gọi, test và thay đổi so với mốc 1. Page điều phối các khối, hook quản lý lịch phát và giá, component giữ trạng thái xem nhanh. Dùng lại bộ lọc, định dạng giá, trình xử lý ảnh và dialog gốc. Không đổi API, DB, quyền hay luồng mua.
- Đã kiểm lại việc dọn bộ hẹn giờ, listener, lọc phiên bản trước khi tính giá và hai test hồi quy. Reviewer Standards đọc test, không chạy lại riêng.

### Spec

- AC-01 theo AC-05 và AC-02–04 đạt trong phạm vi giao diện. Đủ 7 khối sáng, giữ đích banner, liên kết sản phẩm, trạng thái tải, rỗng và lỗi. Giới hạn là API banner cục bộ trả 404.
- AC-05 có đủ một lối lọc ưu đãi và bốn khoảng giá. AC-06 kiểm nhiều và một slide, dừng và chạy tiếp, giảm chuyển động. AC-07 kiểm mở đúng sản phẩm, giá và phiên bản, đóng bằng Escape, trả focus và giữ cuộn. Reviewer Spec tái hiện lại hai ca Medium trên Chrome sau sửa.

### Phạm vi và bằng chứng

- Worktree `refactor-home-ui`, nhánh `refactor/home-ui`, HEAD `b305408283bfb218e4f593713466b56720a8e59e`. Phạm vi là phần tăng thêm của mốc 2 trên 23 file có sẵn, gồm 6 file FE sửa, 5 file FE mới và ba tài liệu cập nhật. Đối chiếu `git status --short -uall`, `git diff b3054082 -- FE` và `git diff --no-index` với bản trước mốc 2, đọc riêng file mới.
- Reviewer Spec chạy `node --test tests/homeBanner.test.mjs tests/bannerPlayback.test.mjs tests/homeProducts.test.mjs` tại `FE/my-app` đạt 6/6. Sau phản hồi về đường dẫn khi chạy từ root, test giá đã đặt thư mục gốc Vite theo vị trí file test. Agent triển khai chạy lại `node --test FE/my-app/tests/homeProducts.test.mjs FE/my-app/tests/bannerPlayback.test.mjs` từ root đạt 2/2.
- Kết quả tổng hợp của agent triển khai gồm 55/55 test, lint, build và kiểm Chrome ở ba kích thước trong Guide. Hai test mới bao phủ logic hook. Kiểm giao diện dùng Chrome tự động trong phiên, chưa có E2E thường trực hay máy vật lý. Việc nghiệm thu thuộc người dùng.

# Lịch sử mốc 1

**Kết luận sau kiểm lại: Đạt ở phạm vi giao diện.** Hai agent độc lập rà Standards và Spec, sau đó kiểm lại các sửa đổi. Tài liệu tổng hợp phản hồi của hai agent. Không có Blocker hoặc High. Luồng sản phẩm với DB thật chưa được xác minh.

## Standards

| Mức | Vị trí và phát hiện ban đầu | Xử lý và xác nhận |
| --- | --- | --- |
| Medium | `FE/my-app/src/components/client/home/ProductGridSection.jsx:ProductGridSection:15`, `FE/my-app/src/components/banner.jsx:Banner:42`. Lưới 390, 768 px có 2, 3 cột và banner ngang ở 768 px, lệch DESIGN.md §Collapsing Strategy. | Đổi sang 1, 2 cột, banner xếp dọc dưới 834 px. Reviewer xác nhận mã và đối chiếu kết quả đo chín chiều rộng. |
| Medium | `FE/my-app/src/components/banner.jsx:Banner:73`, `FE/my-app/src/components/client/home/ProductCard.jsx:ProductCard:16`. Khi hai ảnh đều lỗi, URL tuyệt đối và tương đối khác nhau dẫn tới lặp request. | So sánh thuộc tính src trước khi gọi helper. Đã kiểm dừng tải trên Chrome. |
| Low | `FE/my-app/src/hooks/client/useHomeCategories.js:useHomeCategories:4` trả mảng, lệch AGENTS.md §3.6. | Hook trả object có thuộc tính categories và component đọc đúng khóa. |
| Low | `FE/my-app/src/components/banner.jsx:Banner:22`, `FE/my-app/src/pages/client/home.jsx:Home:26`. Cỡ chữ mobile và trạng thái nhấn lệch DESIGN.md. | Đã dùng mô tả 17 px, nút có active:scale-95. |

Standards đạt sau kiểm lại bốn phát hiện. Reviewer rà mã và test, tham chiếu kiểm tra trình duyệt của agent triển khai.

## Spec

| Mức | Điều kiện và ảnh hưởng | Xử lý và xác nhận |
| --- | --- | --- |
| Medium | AC-02, `FE/my-app/src/components/client/home/bannerContent.js:getBannerContent:6`. Liên kết #new-arrivals bị đổi thành /products và mất nhãn. | Hỗ trợ fragment, query và đường dẫn tương đối an toàn. Test mới và Chrome xác nhận đúng nhãn, đúng vị trí cuộn. |
| Medium | AC-02, `FE/my-app/src/components/banner.jsx:Banner:73`. Chặn cả hai ảnh, Chrome gửi 16 yêu cầu trong lần tái hiện. | Kiểm thuộc tính src. Reviewer xác nhận hết vòng lặp. |
| Low | Khối 5, `FE/my-app/src/components/client/home/HighlightSection.jsx:HighlightSection:16`. Bị mất thời hạn hỗ trợ trọn đời. | Bổ sung thời hạn cùng thông tin 24/7 và xác nhận lại trên giao diện. |

Spec đạt sau kiểm lại ba phát hiện. AC-01 và AC-04 đã xác nhận trên Chrome với 390, 768, 1440 px. AC-03 được kiểm tra qua phản hồi giả lập của agent triển khai. Tình trạng kết nối MySQL giới hạn kiểm chứng tích hợp.

## Phạm vi và bằng chứng

- Baseline `b305408283bfb218e4f593713466b56720a8e59e`, branch `refactor/home-ui`. Lệnh `git diff b3054082 -- FE` và `git status --short -uall` bao gồm rà riêng các file mới. Không có commit mới, thay đổi sẵn trong lockfile gốc nằm ngoài task.
- Reviewer Spec chạy `node --test tests/homeBanner.test.mjs` tại `FE/my-app`, đạt 4/4 sau sửa. Test bao phủ mẫu có token, định dạng cũ, link nội bộ và đích không an toàn. Các ca giao diện, ảnh hỏng, keyboard và API đã kiểm bằng Chrome tự động trong phiên, chưa có bộ E2E thường trực trong repo.
- Đối chiếu AC, lệnh lint, build và toàn bộ test tại Guide. Người dùng quyết định nghiệm thu.
