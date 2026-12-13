# Code Review Guide — Tự động cuộn lên đầu trang khi chuyển trang

Ngày tạo: 2026-12-10 | Mốc: Sửa lỗi điều hướng (nhỏ, ít rủi ro theo Mục 1.2 của `AGENTS.md`) | Plan: Không yêu cầu plan riêng | Baseline: `7f1603ae75c7949109e6200d8ec857da91d1c5fc` | Worktree: `chinh-sua-giao-dien-checkOut` (`UI/chinh-sua-UI-checkOut`)
Trạng thái: Đã triển khai, kiểm thử và tự review; chờ người dùng nghiệm thu

## 1. Điều cần biết trước khi duyệt
- Kết quả: Gắn `ScrollToTop` trong `BrowserRouter` tại `App.jsx` để mọi lần chuyển route (khách, admin, shipper, 404) tự động cuộn tức thì về `(0, 0)` trước khi vẽ khung hình mới, đồng thời bổ sung cuộn đầu trang khi bấm link điều hướng trong Header/Footer/Sidebar hoặc gửi tìm kiếm.
- Giới hạn kiểm chứng / rủi ro: Đã kiểm chứng tự động bằng JSDOM + Vite (`npm test` 42/42), ESLint và `vite build`; chưa chạy kiểm tra trực quan trên trình duyệt thật ở các kích thước mobile/tablet/desktop nên hiệu ứng với `html { scroll-behavior: smooth }` và overlay loading trên Chrome thực tế cần mở app kiểm tra nhanh.
- Không có thay đổi API, cơ sở dữ liệu hay phân quyền.

## 2. Nghiệp vụ trước và sau
| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Chuyển trang giữa các giao diện (khách, admin, shipper) | Giữ vị trí cuộn cũ; `MainLayout` ẩn `<Outlet />` trong lúc loading làm trang co lại và rơi xuống Footer | Cuộn tức thì về `(0, 0)` (`behavior: "instant"`) ngay trong `useLayoutEffect` khi đổi route | AC-01 |
| Chuyển sản phẩm `/product_detail?id=...` hoặc đổi tab trạng thái `/admin/orders?status=...` | Đổi query trên cùng `pathname` không đưa màn hình về đầu trang | Tự động cuộn về `(0, 0)` kể cả khi bấm Back/Forward | AC-02 |
| Bấm link Header/Footer/Sidebar hoặc gửi tìm kiếm trong khi đang ở `/products` | Bấm link Footer hoặc Header khi đang cuộn dưới `/products` vẫn bị kẹt ở cuối trang | Cuộn tức thì lên đầu trang khi bấm link điều hướng, nhưng giữ nguyên vị trí cuộn khi tick bộ lọc `ProductFilter` hoặc dùng split-view `/shipper?order=...` | AC-03 |

## 3. Luồng xử lý
- Luồng chính: Bấm `<Link>` / `navigate()` / Back → `BrowserRouter` cập nhật `location` → `ScrollToTop` (`useLayoutEffect`) kiểm tra đổi `pathname` hoặc query của `/product_detail`, `/admin/orders` → gọi `scrollWindowToTop()` với `{ top: 0, left: 0, behavior: "instant" }` trước khi browser paint và trước khi `MainLayout` bật overlay loading.
- Ví dụ thành công: Khách cuộn xuống `Footer` ở `/contact` (`scrollY = 1800`) → bấm `Chính sách bảo mật` (`/privacy`) → `scrollWindowToTop()` đặt `scrollY = 0` tức thì → sau khi loading gate 1500ms kết thúc, trang `/privacy` vẫn ở đầu trang.
- Ví dụ bảo toàn nội trang & fallback: Ở `/products?cate=iphone` (`scrollY = 500`), bấm checkbox lọc trong `ProductFilter` → `pathname` không đổi và không đi qua container điều hướng → `scrollY` giữ nguyên `500`. Nếu trình duyệt cũ ném lỗi với `ScrollToOptions`, `scrollWindowToTop()` tạm đặt `documentElement.style.scrollBehavior = "auto"`, gọi `window.scrollTo(0, 0)` rồi khôi phục giá trị cũ.

## 4. Mở code theo thứ tự này
| Ưu tiên | File:hàm:dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `FE/my-app/src/components/common/scrollToTop.js:ScrollToTop:11-35` | Theo dõi `location` qua `useLayoutEffect`; chỉ cuộn khi đổi `pathname` hoặc đổi query ở `/product_detail`, `/admin/orders`. | Cuộn nhảy ngoài ý muốn ở bộ lọc `/products` hoặc split-view `/shipper`. | Đổi route, đổi `/product_detail?id=...`, tick `ProductFilter` và bấm `?order=` ở `/shipper`. |
| Cao | `FE/my-app/src/utils/scroll.js:scrollWindowToTop:3-38` | Dùng `behavior: "instant"` để vượt qua `html { scroll-behavior: smooth }` ở `index.css`; `handleNavigationLinkClick` bỏ qua click chuột giữa/Ctrl/link `target="_blank"` và vẫn xử lý `<Link>` đã `preventDefault()`. | Bị cuộn chậm hoặc kẹt giữa chừng khi `MainLayout` co chiều cao lúc loading. | Cuộn xuống Footer, bấm link sang `/products` hoặc trang khác. |
| Thường | `FE/my-app/src/App.jsx:App:64` | Gắn `<ScrollToTop />` trong `<BrowserRouter>` bao phủ cả khách, admin, `/shipper`, `/shipper-preview`. | Route ngoài `MainLayout` (như admin, shipper) không cuộn khi chuyển trang. | Chuyển giữa khách ↔ admin ↔ shipper. |
| Thường | `FE/my-app/src/components/footer.jsx:103`, `footerAdmin.jsx:81`, `header.jsx:289,533`, `headerAdmin.jsx:505,786`, `productSearchOverlay.jsx:67` | Bắt click link trên container nav/footer và submit tìm kiếm để cuộn đầu trang ngay cả khi đang ở sẵn `/products`. | Bấm link Footer/Header khi đang ở `/products` không cuộn lên đầu trang. | Đang ở cuối `/products`, bấm link danh mục trong Footer hoặc Header. |

- Câu hỏi tự review: Vì sao `handleNavigationLinkClick` không được kiểm tra `if (event.defaultPrevented) return;` như các handler click thông thường?

## 5. Phạm vi thay đổi
- Thêm mới: `FE/my-app/src/utils/scroll.js`, `FE/my-app/src/components/common/scrollToTop.js`, `FE/my-app/tests/scrollToTop.test.mjs`, tài liệu này.
- Chỉnh sửa: `FE/my-app/src/App.jsx`, `FE/my-app/src/components/footer.jsx`, `FE/my-app/src/components/footerAdmin.jsx`, `FE/my-app/src/components/header.jsx`, `FE/my-app/src/components/headerAdmin.jsx`, `FE/my-app/src/components/client/search/productSearchOverlay.jsx`.
- Thay đổi có sẵn trước task (không đụng tới): `AGENTS.md`, `package-lock.json`, cụm checkout/order-success (`CheckoutForm.jsx`, `OrderItemsSummary.jsx`, `useCart.js`, `useCheckout.js`, `orderSuccess.jsx`, `authSession.test.mjs`, `2026-12-10-can-chinh-checkout-va-sua-anh-xac-nhan-don-change-log.md`).
- Hồi quy: `ProductPagination.jsx` (vẫn dùng smooth scroll cho phân trang `/products`), `shipper.jsx` (giữ split-view `?order=`), `MainLayout` loading gate.

## 6. Kiểm chứng và nghiệm thu
| AC | Đạt / Chưa đạt / Chưa kiểm chứng | Bằng chứng hoặc giới hạn |
| --- | --- | --- |
| AC-01 | Đạt (JSDOM) / Chưa kiểm tra trình duyệt thật | `scrollToTop.test.mjs`: chuyển từ Footer `/contact` → `/privacy` và Admin Footer `/admin/orders` → `/admin/settings/general` đặt `scrollY = 0` với `{ top: 0, left: 0, behavior: "instant" }` và giữ `0` sau loading gate 1500ms. |
| AC-02 | Đạt (JSDOM) | `scrollToTop.test.mjs`: đổi `/product_detail?id=1` → `?id=2`, chuyển `/admin/orders` → `?status=processing` và bấm `history.back()` đều cuộn tức thì về `0`; `/shipper?order=5` giữ nguyên `scrollY = 450`. |
| AC-03 | Đạt (JSDOM) | `scrollToTop.test.mjs`: ở `/products?cate=iphone`, bấm checkbox `ProductFilter` giữ `scrollY = 500`, bấm link `/products` ở Footer cuộn về `0`. |

- Lệnh đã chạy và kết quả thực tế (sau chỉnh sửa cuối): `npm test` (42/42 pass), `npm run lint` (exit 0), `npm run build` (exit 0), `git diff --check` (exit 0).
- Kiểm tra thủ công đề nghị: Mở ứng dụng trên Chrome ở mobile (`390×844`), tablet (`768×1024`) và desktop (`1440×900`); cuộn xuống Footer ở trang chủ/sản phẩm rồi bấm chuyển trang để xác nhận mở ngay đầu trang, không dừng ở Footer.
- Điểm dừng: Chờ người dùng nghiệm thu thực tế trên trình duyệt.
