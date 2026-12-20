# Kế hoạch thiết kế lại trang chủ TechStore

Ngày tạo 2026-12-17 · Worktree `refactor-home-ui` · Branch `refactor/home-ui`

**Trạng thái: Người dùng đã duyệt toàn bộ mốc triển khai** qua tin nhắn “tôi duyệt plan, triển khai đi.” Baseline `b305408283bfb218e4f593713466b56720a8e59e`. `package-lock.json` ở root có thay đổi unstaged từ trước.

## Mục tiêu và phạm vi

Chuyển trang chủ từ bảy khối với hero, studio và thẻ sản phẩm 3D sang năm khối sáng, ưu tiên ảnh sản phẩm. Người dùng đã chọn Thu cũ đổi mới thay cho Đánh giá khách hàng và giới hạn thiết kế banner ở trang chủ.

| Thứ tự | Khối | Thiết kế |
| --- | --- | --- |
| 1 | Banner chính | Một chiến dịch mỗi slide. Nội dung và ảnh đặt cạnh nhau trên desktop, xếp dọc trên mobile. Mỗi slide giữ CTA hợp lệ theo dữ liệu hiện hành. Khi có nhiều slide, có nút chuyển bằng tay. |
| 2 | Danh mục | Lối tắt hiện có với nhãn rõ ràng, nền sáng, bố cục tự xuống hàng trên màn hình hẹp. |
| 3 | Sản phẩm mới | Lưới 2D với ảnh, tên và giá. Giữ nhóm sản phẩm nổi bật làm dữ liệu thay thế khi danh sách sản phẩm mới rỗng. |
| 4 | Sản phẩm phổ biến | Cùng bố cục với Sản phẩm mới, dùng danh sách phổ biến hiện hành. |
| 5 | Thu cũ đổi mới | Một khối ảnh và nội dung sáng, giữ CTA hiện hành. Các đặc quyền hiện có nằm trong cùng khối. |

Áp dụng nền trắng, `#f5f5f7` hoặc `#fafafc`, chữ `#1d1d1f` và điểm nhấn `#0066cc` từ DESIGN.md. Studio 3D và khu vực đánh giá rời khỏi trang chủ. Phạm vi là nội dung chính tại route `/`. Admin, khung xem trước banner admin, header/footer dùng chung, API, DB và quyền nằm ngoài phạm vi.

## Kiến trúc và luồng dữ liệu

- `FE/my-app/src/pages/client/home.jsx` điều phối năm khối, giữ báo lỗi sản phẩm và dừng gọi `useHomeReviews` từ trang chủ.
- Banner chính dùng `useHomeBanners("hero_slide")` → API banner hiện có → ảnh, nội dung và CTA theo dữ liệu đã có → component banner 2D. Khi API lỗi hoặc trả danh sách rỗng, dùng banner mẫu theo hook hiện tại. Kiểm tra `components/banner.jsx` khi chuyển điểm render để giữ tương thích với export hiện tại.
- `useHomeProducts` → nhóm sản phẩm mới/nổi bật và phổ biến → tái sử dụng `ProductGridSection.jsx` và `ProductCard.jsx` nếu bố cục sáng phù hợp. Giữ liên kết sản phẩm. Nếu nhóm thực sự rỗng, hiển thị trạng thái rỗng trong khối tương ứng.
- `categoryRibbon.jsx` giữ đích điều hướng danh mục. `HighlightSection.jsx` tiếp tục dùng `useHomeBanners("trade_in")` và ảnh dự phòng hiện hành. `HomeSkeleton.jsx` phản ánh bố cục mới.
- Ví dụ thành công: API trả chiến dịch có ảnh và CTA → banner hiển thị ảnh và CTA → người mua đến đúng đích. Ví dụ lỗi: API banner lỗi → banner mẫu vẫn hiển thị. Kiểm tra riêng ảnh hỏng, danh sách sản phẩm rỗng và lỗi tải sản phẩm.

## Mốc và nghiệm thu

| AC | Tiêu chí | Cách kiểm |
| --- | --- | --- |
| AC-01 | Trang chủ có đúng năm khối theo thứ tự trên, không có nền đen, xoay/nghiêng 3D hoặc lớp kính tối. | Mở route `/`, kiểm tra từng khối và nền thực tế. |
| AC-02 | Banner chính và Thu cũ đổi mới dùng dữ liệu hiện có, giữ đích CTA và có ảnh thay thế khi cần. | Kiểm banner có một/nhiều mục, API rỗng/lỗi và ảnh hỏng. |
| AC-03 | Danh mục và sản phẩm đi đúng đích, có trạng thái tải, rỗng và lỗi phù hợp. | Mở một danh mục và một sản phẩm ở mỗi lưới, kiểm nhóm mới rỗng và API lỗi. |
| AC-04 | Bố cục vừa màn hình, ảnh không bị cắt mất chủ thể, thao tác được bằng bàn phím. | Kiểm ở 390, 768 và 1440 px, cuộn ngang, thứ tự focus và vùng chạm tối thiểu 44 × 44 px cho điều khiển banner. |

Sau khi duyệt, triển khai trong một mốc vì banner, các khối nội dung và skeleton cần cùng bố cục để nghiệm thu. Chạy lint, build, test frontend hiện có và kiểm diff. Ghi kết quả vào Code Review Guide và thực hiện review độc lập trước nghiệm thu cuối.

Rủi ro chính là ảnh banner cũ có nền tối, chữ nhúng hoặc tỷ lệ lệch, và CTA của dữ liệu cũ có thể thiếu. Kiểm ảnh thật và ảnh mẫu ở ba kích thước trước khi bàn giao. Nếu cần hoàn nguyên, đảo riêng diff của mốc này dựa trên baseline và giữ thay đổi có sẵn ở lockfile.

Ask Matt được dùng để chốt hai lựa chọn về nội dung và phạm vi banner. Hai lựa chọn đã xác nhận ở trên là đầu vào của plan. Phê duyệt triển khai và mọi thay đổi sau duyệt sẽ được ghi tại đây.

## Mốc 2 ngày 2026-12-18 — Đã duyệt triển khai

Người dùng muốn thêm nội dung, banner tự chuyển mượt và nhiều thao tác trên thẻ. Xác nhận “tôi duyệt plan mốc 2, triển khai đi.” áp dụng cho cả ba thay đổi dưới đây. AC-05 nâng giới hạn 5 khối ở AC-01 lên 7. Mốc 1 đã triển khai ở worktree trên cùng HEAD, gồm các file mới ghi trong Guide. Trước mốc 2 đã ghi nhận 23 file thay đổi và chưa theo dõi, bao gồm lockfile gốc đã có sẵn.

| Trước | Đề xuất sau | Lý do |
| --- | --- | --- |
| 5 khối, hai lưới liền nhau | 7 khối theo thứ tự Banner → Danh mục → Sản phẩm mới → Ưu đãi → Sản phẩm phổ biến → Mua theo ngân sách → Thu cũ đổi mới và đặc quyền | Xen một dải ảnh dẫn đến sản phẩm giảm giá giữa hai lưới. Bốn khoảng giá cho phép duyệt nhanh theo ngân sách. |
| Banner chuyển tay | Banner chính có từ hai slide tự chuyển mỗi 6 giây. Ảnh mờ dần, chữ dịch nhẹ trong khoảng 300 ms. Có nút trước, sau và tạm dừng/phát. | Đọc trọn nội dung, tránh nhảy bố cục. |
| Cả thẻ là một liên kết | Ảnh và tên mở chi tiết. Xem nhanh mở hộp thoại có ảnh, mô tả ngắn, giá và thông tin phiên bản sẵn có. Chọn mua mở chi tiết để chọn phiên bản. | Giữ vị trí cuộn khi tham khảo, tránh tự chọn biến thể. |

### Kiến trúc, phạm vi và kiểm chứng

- Một mốc FE tại `FE/my-app/src`. `pages/client/home.jsx` điều phối hai khối mới trong `components/client/home/`. Dùng `constants/productFilters.js` và `utils/productSearch.js` cho link lọc. Ví dụ Dưới 10 triệu → `/products?price=under-10m`, Ưu đãi → `/products?sale=true`. Dùng ảnh minh họa sáng, tránh hứa mức giảm khi chưa có dữ liệu.
- `components/banner.jsx` và hook cục bộ trong `hooks/client/` quản lý chuyển slide, dọn bộ hẹn giờ khi rời trang. Giữ `useHomeBanners`, CTA, ảnh dự phòng và banner thu cũ tĩnh. Dừng khi rê chuột, focus bàn phím, tab ẩn hoặc người dùng chọn tạm dừng. Tắt tự chạy mặc định và giảm hiệu ứng khi hệ điều hành yêu cầu giảm chuyển động.
- `ProductCard.jsx` và `ProductGridSection.jsx` dùng dữ liệu `useHomeProducts` cho xem nhanh. Nút tách khỏi liên kết. Khi thiếu giá, giữ lời mời liên hệ. Chọn mua → `/product_detail?id=55` → luồng chọn phiên bản, kiểm tồn kho và đăng nhập hiện có. Phạm vi giới hạn ở trang chủ, ngoài phạm vi gồm sửa admin, giỏ hàng, API và DB.
- **AC-05** thay số khối ở AC-01 theo phê duyệt. Kiểm đủ 7 khối sáng và 5 đích lọc, kể cả khi danh sách sản phẩm rỗng.
- **AC-06** kiểm một/nhiều slide, chuyển vòng, chuyển tay liên tiếp, tạm dừng, giảm chuyển động, ảnh chậm/hỏng, tránh lệch CTA với ảnh hoặc nhiều bộ hẹn giờ cùng chạy.
- **AC-07** kiểm hai nút ở cả hai lưới, đúng ID và giá, Escape đóng và trả focus, giữ vị trí cuộn. Kiểm lại AC-02–04 ở 390/768/1440 px, lint, test, build và review độc lập.
- Nếu cần phục hồi, đảo riêng phần thay đổi của mốc 2. Sau triển khai dừng chờ nghiệm thu.
