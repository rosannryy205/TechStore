# Code Review Guide — Thiết kế lại trang chủ TechStore

Ngày tạo: 2026-12-18 | Mốc: 2/2 | [Plan đã duyệt](../task-plans/2026-12-17-thiet-ke-lai-trang-chu-plan.md) | Baseline: `b305408283bfb218e4f593713466b56720a8e59e` | Worktree: `refactor-home-ui` trên `refactor/home-ui`

Trạng thái: Đã triển khai, [review độc lập đã đạt](../code-reviews/2026-12-18-thiet-ke-lai-trang-chu-code-review.md), chờ người dùng nghiệm thu.

## Bản hiện tại — Phóng toàn bộ thẻ khi rê chuột

- Người dùng yêu cầu ảnh, tên, giá và hai nút cùng phóng theo cả thẻ. Trong `FE/my-app/src/components/client/home/ProductCard.jsx`, `ProductCard` đặt scale 1,03 và chuyển tiếp 200 ms trên thẻ ở dòng 40. Ảnh ở dòng 45 được hiển thị như một phần của thẻ. Thay đổi CSS này áp dụng ở cả hai lưới trang chủ trên cùng baseline của mốc 2.
- Đã kiểm thẻ phóng đều, trở về kích thước ban đầu khi rời chuột và còn khoảng cách với thẻ kế bên. Với chế độ giảm chuyển động, viền và tên vẫn đổi màu. Mô phỏng cảm ứng xác nhận thẻ giữ nguyên kích thước khi chạm. Xem nhanh và Chọn mua vẫn có vùng bấm tối thiểu 44 × 44 px. Enter mở hộp thoại, Escape đóng và trả focus, liên kết Chọn mua trỏ đúng sản phẩm.
- Chrome dùng dữ liệu sản phẩm thật tại 1440 × 920, 768 × 1024 và 390 × 844, không tràn ngang. Đã tự review, chạy lint, build và 55/55 test đạt. Vite vẫn cảnh báo dung lượng tệp JS chính. Chưa kiểm thiết bị vật lý.
- Mở trang chủ và rê lên nút Chọn mua trong từng lưới để xem cả thẻ phóng theo. Chờ người dùng nghiệm thu.

## Lịch sử — Bản hiệu ứng ảnh trước phản hồi

- Yêu cầu sau mốc 2 là thêm hiệu ứng cho thẻ ở hai lưới trang chủ. Đây là thay đổi CSS cục bộ. Trạng thái ban đầu từng chỉ đổi màu tên sản phẩm khi rê vào liên kết. Khi rê vào thẻ, viền rõ hơn, tên chuyển xanh, ảnh nhích lên 2 px và phóng 4% trong 200 ms. Hai nút có phản hồi nhấn trong 150 ms.
- Mở `FE/my-app/src/components/client/home/ProductCard.jsx:ProductCard:38`. Tailwind chuyển trạng thái từ cả thẻ đến ảnh và tên qua nhóm `card`, với viền và màu có sẵn trong `DESIGN.md`. Dùng `motion-safe` để bỏ dịch chuyển và phóng ảnh khi người dùng yêu cầu giảm chuyển động. Cùng file có `BUY_CLASS` ở dòng 7, dùng chung cho nút Chọn mua trên thẻ và trong hộp thoại. Thiết lập phản hồi nhấn cũng áp dụng cho nút trong hộp thoại.
- Rủi ro kiểm tra là ảnh tràn thẻ, bố cục xê dịch hoặc hover còn giữ sau khi chạm. Chrome kiểm cả hai lưới ở 1440 × 920 và 768 × 1024 bằng chuột, bàn phím, và 390 × 844 bằng mô phỏng cảm ứng. Ảnh phóng đúng mức trên desktop, thẻ giữ kích thước và trang không tràn ngang. Khi chạm hoặc dùng chế độ giảm chuyển động, ảnh giữ nguyên. Hai nút vẫn đủ 44 × 44 px, Enter mở Xem nhanh, Escape trả focus và Chọn mua giữ đích chi tiết.
- Chỉ sửa `ProductCard.jsx` và bổ sung Guide này. Baseline kế thừa phần đã triển khai của mốc 2 trên cùng HEAD. Áp dụng skill `emil-design-eng` để giới hạn chuyển động và kiểm thiết lập giảm chuyển động. Đã tự review phần CSS, chạy 55/55 test, lint, build, `git diff --check` và `git diff --cached --check`. Chưa kiểm trên thiết bị vật lý.
- Để nghiệm thu, rê chuột trên một thẻ trong Sản phẩm mới hoặc Sản phẩm phổ biến, chuyển xuống hai nút rồi rời thẻ. Bật giảm chuyển động trong hệ điều hành để kiểm chỉ còn phản hồi màu. Chờ người dùng nghiệm thu.

## 1. Điều cần biết trước khi duyệt

- Mốc 2 tăng từ 5 lên 7 khối sáng, thêm tự chuyển banner, Xem nhanh và Chọn mua cho cả hai lưới. Người dùng đã duyệt giới hạn mới trong plan.
- API sản phẩm và danh mục cục bộ đã hoạt động. `/api/banners` vẫn trả 404, nên Chrome dùng ba slide dự phòng. Các ca dữ liệu banner tùy chỉnh đã kiểm bằng phản hồi mô phỏng.
- Đã xử lý hai lỗi Medium về giá và giảm chuyển động. Hai reviewer đã kiểm lại. Vite cảnh báo dung lượng tệp JS chính 700,59 kB sau khi nén gọn mã.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Khám phá sản phẩm | Hai lưới liền nhau | Ưu đãi nổi bật xen giữa, Mua theo ngân sách sau lưới phổ biến | AC-05 thay số khối của AC-01 |
| Banner chính | Chuyển tay | Từ hai slide tự chuyển mỗi 6 giây, có điều khiển tạm dừng và phát | AC-02, AC-06 |
| Thẻ sản phẩm | Mở trang chi tiết | Xem nhanh tại chỗ hoặc Chọn mua để chọn phiên bản ở trang chi tiết | AC-03, AC-04, AC-07 |

## 3. Luồng xử lý

- Ưu đãi hoặc khoảng giá → `changeProductCriteria` → danh sách đã lọc. Ví dụ Dưới 10 triệu mở `/products?price=under-10m`.
- Banner chính → hẹn một lần → đổi slide → hẹn lại. Dừng khi rê chuột, focus bàn phím, ẩn tab hoặc chủ động tạm dừng. Bật giảm chuyển động sẽ dừng tự phát. Banner thu cũ giữ tĩnh.
- API sản phẩm → lọc phiên bản đang bán → tính giá thấp nhất hợp lệ → thẻ và hộp thoại dùng cùng dữ liệu. Ví dụ iPhone 16 Pro Max có 4 phiên bản, giá 33.490.000 ₫, Chọn mua mở `/product_detail?id=1`.
- Thiếu giá hợp lệ → “Liên hệ để nhận báo giá”. Lỗi danh sách → hiện trạng thái lỗi và giữ các lối lọc. Ảnh banner hỏng → dùng ảnh thay thế và giữ đúng đích liên kết.

## 4. Mở code theo thứ tự này

| Ưu tiên | File, hàm và dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `FE/my-app/src/hooks/client/useHomeProducts.js:mapProductsForHome:4` | Lọc trạng thái ở dòng 16 rồi so giá | Hiện giá phiên bản đã tắt | Chạy test giá có bản tắt và giá 0 |
| Cao | `FE/my-app/src/hooks/client/useBannerPlayback.js:useBannerPlayback:6` | Theo dõi giảm chuyển động độc lập với lịch phát | Tự chạy lại ngoài ý muốn | Rê chuột, bật giảm chuyển động rồi rời banner, chờ hơn 6 giây |
| Cao | `FE/my-app/src/components/banner.jsx:BannerSlide:23`, `Banner:86` | Chồng slide trong cùng khung, chỉ slide đang hiện nhận focus | Nhảy chiều cao hoặc mở sai đích | Bấm tiếp liên tục rồi dùng Tab |
| Cao | `FE/my-app/src/components/client/home/ProductGridSection.jsx:ProductGridSection:5`, `FE/my-app/src/components/client/home/ProductCard.jsx:ProductCard:38`, `ProductQuickView:71` | Chọn đúng sản phẩm và mở dialog gốc của trình duyệt | Sai ID, mất vị trí cuộn | Mở bằng Enter ở mỗi lưới và đóng bằng Escape |
| Vừa | `FE/my-app/src/pages/client/home.jsx:Home:9`, `FE/my-app/src/components/client/home/shoppingSections.jsx:getProductsLink:7`, `OfferSection:12`, `BudgetSection:37` | Dùng chung quy ước lọc của danh sách | Sai khoảng giá | Bấm đủ năm liên kết và xem bộ lọc |

- Câu hỏi tự review — Nếu bật giảm chuyển động khi banner đang dừng thì điều gì xảy ra khi rời chuột? Nếu phiên bản rẻ nhất ngừng bán thì giá nào xuất hiện?

## 5. Phạm vi thay đổi

- Sửa trong `FE/my-app/src/` gồm `pages/client/home.jsx`, `components/banner.jsx`, `components/client/home/ProductCard.jsx`, `components/client/home/ProductGridSection.jsx`, `components/client/home/HomeSkeleton.jsx` (khung tải cho hai nút) và `hooks/client/useHomeProducts.js`.
- Thêm trong `FE/my-app/src/` gồm `components/client/home/shoppingSections.jsx`, `hooks/client/useBannerPlayback.js`, `assets/home/ipadOffer.jpg` (ảnh minh họa từ [Apple Store Việt Nam](https://www.apple.com/vn/shop/buy-ipad/ipad-air)).
- Thêm `FE/my-app/tests/bannerPlayback.test.mjs` và `FE/my-app/tests/homeProducts.test.mjs`. Cập nhật plan, Guide này và biên bản review liên kết ở đầu trang.
- Đối chiếu với 23 file đã thay đổi hoặc chưa theo dõi trước mốc 2 trên cùng HEAD. Giữ nguyên phần mốc 1 ngoài phạm vi và `package-lock.json` gốc. Không xóa file, đổi API, DB, quyền, admin, giỏ hàng hay dependency. Không có sai khác ngoài plan đã duyệt.

## 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng hoặc giới hạn |
| --- | --- | --- |
| AC-01, AC-05 | Đạt theo mốc 2 | 7 khối sáng cả khi danh sách rỗng. Cả 5 bộ lọc trả HTTP 200, lần lượt 12 sản phẩm trên trang đầu ưu đãi và 2, 2, 5, 6 sản phẩm theo khoảng giá. |
| AC-02 | Đạt trên dữ liệu dự phòng và mô phỏng | Kiểm một và nhiều slide, ảnh chậm, ảnh hỏng, đích liên kết và thu cũ tĩnh. Chưa có phản hồi thành công từ API banner cục bộ. |
| AC-03 | Đạt | Sản phẩm và danh mục thật, kiểm thêm trạng thái tải, rỗng và lỗi mô phỏng. Chọn mua mở đúng chi tiết. |
| AC-04 | Đạt trên Chrome | 390 × 844, 768 × 1024 và 1440 × 920, không tràn ngang, điều khiển banner tối thiểu 44 × 44 px, dùng được Tab và Enter. Chưa thử máy vật lý. |
| AC-06 | Đạt | Hiệu ứng 300 ms có độ mờ trung gian, khung giữ chiều cao. Kiểm chuyển vòng, bấm nhanh 10 lần với 9 slide, tạm dừng, phát lại, hover, focus, đổi giảm chuyển động và mô phỏng ẩn tab. |
| AC-07 | Đạt | Xem nhanh ở hai lưới với ID 1 và 10, Escape trả focus và giữ vị trí cuộn. Kiểm giá khuyến mại, bản ngừng bán và thiếu giá. |

- Tại `FE/my-app`, `npm test` đạt 55/55, `npm run lint` và `npm run build` thành công. Hai test mới chạy từ root cũng đạt 2/2. `git diff --check` và `git diff --cached --check` sạch.
- Chọn từ nhóm kỹ năng UI và review trong `.agents/skills` của dự án. Dùng `redesign-existing-projects` để rà bố cục và trạng thái, `emil-design-eng` để kiểm chuyển động và giảm chuyển động, `code-review` để rà Standards và Spec độc lập.
- Mở `/`, đợi một lượt chuyển, thử tạm dừng rồi mở Xem nhanh ở lưới phổ biến. Nhấn Escape và chọn một khoảng giá. Điểm dừng hiện tại là chờ người dùng nghiệm thu mốc 2.

# Lịch sử mốc 1

Các kết quả bên dưới phản ánh môi trường tại thời điểm kiểm tra mốc 1.

## 1. Điều cần biết trước khi duyệt

- **Giới hạn dữ liệu thật.** Backend cục bộ trả 500 cho sản phẩm và danh mục vì kết nối MySQL theo cấu hình hiện tại bị từ chối. Route công khai `/api/banners` trả 404. Trang hiển thị trạng thái lỗi sản phẩm và cho phép thử lại. Đã kiểm luồng thành công bằng phản hồi giả lập trên Chrome.
- **Kết quả.** Trang chủ có năm khối sáng. Banner dùng ảnh tĩnh và nút chuyển thủ công. Khu vực Thu cũ đổi mới bao gồm các quyền lợi hiện hành.
- **Chờ quyết định.** Người dùng duyệt giao diện. Ảnh riêng do quản trị viên tải lên có thể chứa chữ hoặc nền tối bên trong ảnh. Giao diện hiển thị toàn bộ ảnh trên nền sáng.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Duyệt trang | Bảy khối, studio xoay và đánh giá | Banner, danh mục, hai lưới sản phẩm và Thu cũ đổi mới | AC-01 |
| Xem chiến dịch | Thẻ 3D, tiêu đề xen ảnh, nền tối | Ảnh riêng, tiêu đề sạch, nút theo dữ liệu, có dự phòng | AC-02 |
| Chọn sản phẩm | Lưới cũ chèn sản phẩm mẫu khi ít hơn ba kết quả | Danh sách thật, phân biệt đang tải, rỗng và lỗi | AC-03 |
| Màn hình nhỏ | Dải danh mục cuộn ngang | Danh mục xuống hàng, thẻ sản phẩm một cột trên điện thoại | AC-04 |

## 3. Luồng xử lý

- `Home` → `useHomeProducts` → sản phẩm mới hoặc nổi bật, phổ biến → `ProductGridSection` → `ProductCard` → trang chi tiết. Ví dụ sản phẩm 55 mở `/product_detail?id=55`.
- `Banner` → `useHomeBanners` → API → dữ liệu quản trị cục bộ → mẫu theo vị trí. Ví dụ banner trỏ tới `#new-arrivals` cuộn đến lưới mới. Ảnh hỏng chỉ thử ảnh dự phòng một lần.
- Khi một yêu cầu sản phẩm lỗi, hook hiện hành trả lỗi cho cả hai nhóm → thông báo và nút Thử lại. Khi yêu cầu thành công nhưng nhóm trống, từng lưới hiển thị trạng thái rỗng.

## 4. Mở code theo thứ tự này

| Ưu tiên | File:hàm:dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `FE/my-app/src/pages/client/home.jsx:Home:8` | Điều phối năm khối, chọn nhóm nổi bật dự phòng | Mất nhóm khi mới trống | Trả mảng mới trống và một sản phẩm nổi bật |
| Cao | `FE/my-app/src/components/banner.jsx:Banner:22`, `FE/my-app/src/components/client/home/bannerContent.js:getBannerContent:1` | Tách chữ và ảnh, xử lý đích liên kết, chuyển slide | Sai CTA hoặc lặp tải ảnh | Thử một và nhiều slide, liên kết neo và ảnh 404 |
| Vừa | `FE/my-app/src/components/client/home/categoryRibbon.jsx:CategoryRibbon:103`, `FE/my-app/src/hooks/client/useHomeCategories.js:useHomeCategories:4` | Danh mục theo slug có mã hóa | Sai bộ lọc | Bấm iPhone và kiểm query |
| Cao | `FE/my-app/src/components/client/home/ProductGridSection.jsx:ProductGridSection:4`, `FE/my-app/src/components/client/home/ProductCard.jsx:ProductCard:5` | Hiện giá bán, giá gốc và liên kết theo ID | Sai giá hoặc trang đích | Bấm thẻ có giảm giá ở cả hai lưới |
| Vừa | `FE/my-app/src/components/client/home/HighlightSection.jsx:HighlightSection:22` | Dùng banner trade_in và ba đặc quyền | CTA sai hoặc thiếu quyền lợi | Kiểm nút định giá và hỗ trợ trọn đời |

Câu hỏi tự review: Nếu danh sách mới và nổi bật đều trống thì khối nào còn hiển thị? Khi chỉ có một banner, Tab đi đến đâu sau CTA?

## 5. Phạm vi thay đổi

- Sửa `FE/my-app/src/pages/client/home.jsx`, `FE/my-app/src/components/banner.jsx` và các file trong `FE/my-app/src/components/client/home/` gồm `categoryRibbon.jsx`, `ProductGridSection.jsx`, `ProductCard.jsx`, `HomeSkeleton.jsx`, `HighlightSection.jsx`.
- Thêm `FE/my-app/src/components/client/home/bannerContent.js`, `FE/my-app/src/hooks/client/useHomeCategories.js` và `FE/my-app/tests/homeBanner.test.mjs`.
- Thêm ảnh tại `FE/my-app/src/assets/home/` gồm `phone.png`, `mac.png`, `ipad.png`, `watch.png`, `audio.png`, `accessories.png`, `macBook.png`, `airPodsMax.png`, `tradeIn.png`. Nguồn ảnh từ [Apple Store](https://www.apple.com/vn/store), [MacBook Pro](https://www.apple.com/vn/shop/buy-mac/macbook-pro), [AirPods Max](https://www.apple.com/vn/shop/buy-airpods/airpods-max), [Trade In](https://www.apple.com/vn/shop/trade-in).
- Cập nhật trạng thái plan đã có trong worktree, thêm Guide này và biên bản review liên kết ở đầu. `package-lock.json` tại root đã sửa trước task. Không xóa file, đổi API, DB, quyền, cấu hình hay admin.
- Trong phạm vi đã duyệt, ba đường dẫn ảnh mẫu Mac, âm thanh, thu cũ được ánh xạ sang ảnh phù hợp ngay ở banner trang chủ. Giữ export mặc định của Banner. Kiểm tra nơi gọi cho thấy banner này chỉ phục vụ trang chủ.

## 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng hoặc giới hạn |
| --- | --- | --- |
| AC-01 | Đạt | Chrome đếm bốn section và một nav danh mục. Đối chiếu ảnh chụp năm khối, nền sáng, thẻ phẳng. |
| AC-02 | Đạt trên FE | Một và nhiều slide, quay vòng bằng bàn phím, API 404/rỗng, dữ liệu cục bộ với ảnh uploads, liên kết neo, fallback và lỗi kép dừng tải. |
| AC-03 | Đạt trên FE | Giả lập thành công, có giá giảm, featured thay thế, rỗng, lỗi 500, thử lại và loading. Bấm danh mục và sản phẩm ID 55, 59 ra đúng URL. Chưa xác nhận với MySQL thật. |
| AC-04 | Đạt trên Chrome | Kiểm 390×844, 768×1024 và 1440×920, cuộn, Tab, Enter, focus và vùng chạm ≥44 px. Đo thêm 640, 641, 834, 835, 1068, 1069 px. Không tràn ngang, số cột đúng. |

- Tại `FE/my-app`, `npm test` đạt 53/53, `npm run lint` và `npm run build` thành công. Vite cảnh báo bundle chính 692,38 kB sau minify. `git diff --check` và `git diff --cached --check` sạch.
- Đã dùng skill dự án `redesign-existing-projects` để rà màu, bố cục và trạng thái, `code-review` cho hai lượt rà độc lập Standards và Spec. Kết quả và các lỗi đã sửa nằm trong biên bản.
- Tự kiểm bằng cách mở `/`, dùng Tab và Enter đổi banner, chọn danh mục, mở sản phẩm rồi kiểm nút định giá. Cần API sản phẩm hoạt động để mở thẻ từ dữ liệu thật.
- Điểm dừng: chờ người dùng nghiệm thu giao diện.

## Yêu cầu bổ sung ngày 2026-12-18

Người dùng muốn tăng nội dung, tự chuyển banner và thêm thao tác trên thẻ sản phẩm. Đề xuất mốc 2 trong plan tăng từ 5 lên 7 khối, bổ sung chuyển slide tự động và hai nút Xem nhanh, Chọn mua. Người dùng đã duyệt mốc 2 và giới hạn mới. Kết quả kiểm tra ở trên thuộc mốc 1.
