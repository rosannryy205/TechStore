# Code Review Guide — Đồng bộ API TechStore

Ngày tạo 26/12/2026 · Mốc 1–5 · [Plan](../task-plans/2026-12-26-dong-bo-api-plan.md) · Baseline `2b4e202a829f98d9acaba75f56651159be70eae9` · Worktree `refactor/restfull-api`

Đã triển khai mốc 1–5, chờ người dùng nghiệm thu. Admin vào **Tương tác & Hỗ trợ → Đánh giá sản phẩm** để chọn sản phẩm và trả lời đánh giá. Banner được bỏ qua theo yêu cầu. Các ghi chú chờ duyệt trong từng mốc phản ánh thời điểm bàn giao mốc đó.

## Mốc 1 · Bộ test OTP

## 1. Điều cần biết trước khi duyệt

- Mốc 1 khôi phục kiểm thử tích hợp đăng ký nội bộ. Express và MySQL chạy thật, còn Resend trả phản hồi giả lập qua `fetch`.
- Chưa xác minh gửi email production. Các sai lệch hợp đồng FE–BE vẫn được theo dõi trong [báo cáo audit](../code-reviews/2026-12-26-dong-bo-api-code-review.md).
- Tại thời điểm bàn giao mốc 1, thay đổi checkout đang chờ duyệt.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Test nhận OTP | Mock Nodemailer không bắt được lời gọi Resend. Bảy ca lỗi ở baseline. | Test nhận OTP qua request Resend giả lập và gửi mã vào Express thật. | AC-01 |
| Test nhà cung cấp lỗi | Fixture ném lỗi SMTP ở đường gọi đã cũ. | Resend giả lập 503. Endpoint trả 500, `success: false`. Test tiếp tục xác minh thử lại và rollback. | AC-01 |

## 3. Luồng xử lý

- Test → `POST /api/admin/auth/register/send-code` trên loopback → Express → dịch vụ OTP → mock Resend. Test lưu mã từ nội dung email theo địa chỉ.
- Email thử nghiệm hợp lệ → endpoint gửi mã trả 200 → gửi mã vào API đăng ký → 201, tài khoản chờ duyệt.
- Phản hồi giả lập 503 → API trả 500 → test xác nhận không ghi nhận việc giao mã. Lần gửi sau thành công và mã vẫn dùng được sau một lỗi ghi hồ sơ đã rollback.

## 4. Mở code theo thứ tự này

| Ưu tiên | File · hàm/khối · dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | [internalAccountApproval.test.js · before · 66](../../BE/tests/internalAccountApproval.test.js#L66) | Chuyển tiếp HTTP đúng origin nội bộ. Mock POST Resend kiểm sender, recipient và OTP, sau đó trả 200 hoặc 503. | Gọi ra ngoài hoặc không bắt được thay đổi contract. | Chạy suite OTP và xem hai nhánh thành công/lỗi. |
| Cao | [internalAccountApproval.test.js · ca gửi lỗi · 384](../../BE/tests/internalAccountApproval.test.js#L384) | Kiểm 500, `success: false`, không ghi nhận giao mã, rồi thử lại. | Có thể báo gửi thành công nhầm hoặc không phát hiện lỗi thử lại. | Đọc assertion trạng thái và kết quả đăng ký sau rollback. |
| Thấp | [internalAccountApproval.test.js · after · 111](../../BE/tests/internalAccountApproval.test.js#L111) | Đóng Express, phục hồi mock và dọn schema riêng của suite. | Mock hoặc schema tồn tại sau test. | Chạy lại suite đầy đủ. |

Câu hỏi tự review. Request nào được phép đi qua `fetch` thật, và assertion nào kiểm API không báo thành công khi Resend từ chối?

## 5. Phạm vi thay đổi

- Sửa `BE/tests/internalAccountApproval.test.js`. Đổi mock nhà cung cấp và thêm assertion phản hồi lỗi. Các assertion cũ về vai trò, OTP và giao dịch được giữ.
- Thêm Guide này và cập nhật trạng thái plan. Báo cáo audit giữ số liệu trước sửa. `package-lock.json` ở root là thay đổi có trước.
- Phạm vi mốc 1 gồm kiểm thử, ảnh hưởng trực tiếp đến suite OTP. API, schema và quyền production giữ nguyên.

## 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng |
| --- | --- | --- |
| AC-01 | Đạt | Suite OTP 7/7 và toàn bộ BE 243/243 trên MySQL 8 cô lập. |

- `node --check tests/internalAccountApproval.test.js`, `git diff --check` và `git diff --cached --check` đạt.
- FE `npm test` 63/63. Lint và build đạt. Vite tiếp tục cảnh báo chunk 662,47 kB.
- Dùng skill `tdd` kiểm qua endpoint hiện có và giả lập tại ranh giới nhà cung cấp. Request và response Resend được đối chiếu bằng Context7. [Tài liệu Send Email](https://resend.com/docs/api-reference/emails/send-email)
- Máy chủ MySQL cô lập đã dừng. Dữ liệu tạm từ đợt audit nằm ngoài worktree.
- Tự review đã đối chiếu diff, luồng mock và kết quả test. Mốc 1 chưa review độc lập hoặc gửi mail thật.

## Mốc 2 · Checkout COD

### 1. Điều cần biết trước khi duyệt

Checkout chỉ hiển thị COD. `POST /api/orders` trả 400 cho `bank`. Người dùng duyệt phạm vi này ngày 26/12/2026. Caller gửi `bank` nhận lỗi sớm, ba phương thức hiện có tiếp tục tạo đơn. [Review độc lập](../code-reviews/2026-12-26-thanh-toan-cod-checkout-code-review.md)

### 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Mở checkout | COD và Bank Transfer | Chỉ COD, chọn sẵn | AC-012-01 |
| Gửi `bank` | Qua validator, lỗi 500 khi ghi đơn | 400 tại validator, dữ liệu giữ nguyên | AC-012-02 |
| COD, VNPay, MoMo | Tạo đơn 201 | Tạo đơn 201. Bỏ trường dùng COD. | AC-012-02, AC-012-03 |

### 3. Luồng xử lý

- Giỏ → CheckoutForm → PaymentMethodSelector hiển thị COD → useCheckout gửi `payment_method: "cod"` → 201 → trang xác nhận.
- `bank` → createOrderRules từ chối → 400 JSON `success: false` với thông báo liệt kê phương thức. Giỏ, số đơn và tồn kho không đổi.

### 4. Mở code theo thứ tự này

| Ưu tiên | File · hàm · dòng | Logic và lý do | Rủi ro nếu sai | Cách kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | [orderValidators.js · kiểm tra payment_method · 43](../../BE/src/validators/orderValidators.js#L43) | Danh sách khớp enum, trường vẫn tùy chọn. | Lỗi ghi đơn hoặc loại nhầm phương thức đang dùng. | Gửi `bank`, bỏ trường và gửi từng giá trị hợp lệ. |
| Cao | [PaymentMethodSelector.jsx · PaymentMethodSelector · 3](../../FE/my-app/src/components/client/checkout/PaymentMethodSelector.jsx#L3) | Bỏ Bank Transfer, giữ radio và focus COD. | UI còn dẫn tới phương thức không hỗ trợ. | Mở checkout từ giỏ và Tab tới COD. |
| Cao | [codebaseOptimization.test.js · ca checkout · 451](../../BE/tests/codebaseOptimization.test.js#L451) | Kiểm HTTP và dữ liệu trước/sau khi từ chối. | Test có thể bỏ sót thay đổi dữ liệu. | Chạy suite trên MySQL cô lập. |

Câu hỏi tự review. Khi request bỏ trường thanh toán, tầng nào gán mặc định COD?

### 5. Phạm vi thay đổi

Sửa hai tệp production và thêm ca hồi quy trong tệp test ở bảng trên. Cập nhật hai plan, Guide này và thêm báo cáo review độc lập. Schema, quyền và endpoint giữ nguyên. Diff OTP và package-lock.json đã có ở đầu mốc.

### 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng |
| --- | --- | --- |
| AC-012-01 | Đạt | Chrome 390×844, 768×1024, 1440×900 chỉ thấy COD đã chọn, không tràn ngang. Vùng nhãn cao 106, 85, 85 px. Desktop Tab tới COD có focus-visible, Tab tới Place Order rồi Enter nhận 201 và mở /order-success. |
| AC-012-02 | Đạt | Test trước sửa nhận 500. Sau sửa nhận 400, giỏ/đơn/tồn giữ nguyên. COD gửi rõ và bỏ trường đều 201. |
| AC-012-03 | Đạt | VNPay và MoMo trả 201. BE 244/244, FE 63/63, lint và build đạt. |

- `node --check` hai tệp BE, `git diff --check` và kiểm index đạt. Build vẫn cảnh báo chunk chính 662,35 kB.
- Đã đóng tab, dọn schema browser fixture và dừng dịch vụ thử nghiệm. Chưa thử production.
- Đã dừng sau mốc 2 để chốt cách nhập mã và nhãn thuộc tính.

## Mốc 3 · Danh mục và bộ lọc

### 1. Điều cần biết trước khi duyệt

Người dùng duyệt nhập mã và nhãn riêng. Mốc này sửa tích hợp ở FE theo hợp đồng BE hiện có. Chưa kiểm production hoặc hoàn thiện các thao tác cập nhật/xóa thuộc tính. [Review độc lập](../code-reviews/2026-12-27-dong-bo-api-danh-muc-code-review.md)

### 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau |
| --- | --- | --- |
| Tạo và đọc thuộc tính | Form gửi thiếu nhãn, gửi chuỗi `values`, bảng không đọc `options`. | Form gửi mã, nhãn và mảng `options`. Bảng tải lại, màn hình tạo sản phẩm gợi ý giá trị đã lưu. |
| Ảnh sản phẩm | FE ghép URL sai cho một số ảnh và nhận tệp quá giới hạn. | Bảng phân giải URL một lần. Uploader giữ ảnh cũ khi đợt chọn vượt 10 ảnh hoặc có ảnh từ 5 MiB. |
| Tìm kiếm đơn | FE gửi được truy vấn dài hơn giới hạn BE. | FE đếm tối đa 100 ký tự sau khi trim, giữ kết quả và báo lỗi nếu vượt. |
| Thương hiệu và danh mục | Lỗi validator thiếu chi tiết trên UI. Thương hiệu mới nối cuối. | Form hiện lỗi cụ thể. Thương hiệu mới đứng đầu, rồi danh sách đồng bộ lại theo thứ tự BE. |

### 3. Luồng xử lý

- `color` và `Màu sắc` + `Đỏ, Xanh` → FE gửi `{ name, display_name, options }` → POST trả 201 → GET đọc lại `options[].value` → bảng và form tạo sản phẩm hiển thị đúng. BE trả 400 nếu thiếu nhãn.
- Ảnh 6 MiB → FE báo giới hạn và giữ ảnh đã chọn trước đó. Nhập tìm kiếm 101 ký tự → giữ truy vấn hợp lệ gần nhất và hiện thông báo.

### 4. Mở code theo thứ tự này

| Ưu tiên | File · hàm · dòng | Logic và cách kiểm |
| --- | --- | --- |
| Cao | [useAdminAttributes.js · handleSubmit · 51](../../FE/my-app/src/hooks/admin/useAdminAttributes.js#L51) | Tạo với mã/nhãn riêng, tách dấu phẩy, tải lại danh sách. Mở màn hình tạo sản phẩm để kiểm cả hai gợi ý. |
| Cao | [useAddProduct.js · handleImageChange · 174](../../FE/my-app/src/hooks/admin/useAddProduct.js#L174) | Kiểm cả đợt chọn trước khi tạo preview. Thử 6 MiB và ảnh thứ 11. |
| Trung bình | [useAdminProducts.js · fetchProducts · 46](../../FE/my-app/src/hooks/admin/useAdminProducts.js#L46) | Truyền URL gốc cho ProductTableRow. Thử `uploads/...` và HTTPS. |
| Trung bình | [useAdminOrders.js · handleSearchChange · 153](../../FE/my-app/src/hooks/admin/useAdminOrders.js#L153) | Tính cả Unicode theo validator. Thử 100 ký tự có khoảng trắng đầu và 101 ký tự. |
| Trung bình | [useAdminBrands.js · handleSubmit · 64](../../FE/my-app/src/hooks/admin/useAdminBrands.js#L64) · [useAdminCategories.js · handleSubmit · 78](../../FE/my-app/src/hooks/admin/useAdminCategories.js#L78) | Hiện lỗi validator và giữ thứ tự thương hiệu theo API. Thử slug chỉ có khoảng trắng rồi tạo hợp lệ. |

Câu hỏi tự review. API tạo thuộc tính trả dữ liệu gì và vì sao bảng tải GET lại sau POST?

### 5. Phạm vi thay đổi

- FE thuộc tính · Sửa `useAdminAttributes.js`, `AttributeForm.jsx`, `AttributeTable.jsx`, `AttributeTableRow.jsx`.
- FE sản phẩm · Sửa `useAdminProducts.js`, `useAddProduct.js`, `ProductImagesUploader.jsx`, `ProductAttributesBuilder.jsx`.
- FE đơn hàng · Sửa `useAdminOrders.js`, `orderFilterBar.jsx`, `orderManagement.jsx`. FE danh mục · Sửa `useAdminBrands.js`, `useAdminCategories.js`.
- Test · Thêm `FE/my-app/tests/adminCatalog.test.mjs`. Sửa `FE/my-app/tests/orderManagement.test.mjs` và `BE/tests/catalogAuthGuard.test.js`.
- Tài liệu · Cập nhật plan, phỏng vấn và Guide của task. Thêm review mốc 3. Các diff OTP, COD và lockfile đã có trước mốc. Hợp đồng, schema và quyền BE giữ nguyên.

### 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng |
| --- | --- | --- |
| AC-03 · thuộc tính | Đạt | API thật trả 400 khi thiếu nhãn, 201 khi tạo, GET giữ thứ tự. Tạo từ UI, tải lại và xem gợi ý trên trang tạo sản phẩm. |
| AC-03 · ảnh | Đạt | Test ảnh tương đối/tuyệt đối, chặn ở 5 MiB và ảnh thứ 11. Chrome xác nhận đợt chọn 6 MiB không tạo preview. |
| AC-03 · tìm kiếm | Đạt | Chrome gửi 100 ký tự sau khoảng trắng và chặn 101. Test FE bao Unicode và giữ dữ liệu khi vượt giới hạn. |
| AC-03 · thương hiệu/danh mục | Đạt | Chrome hiện đúng lỗi slug 400 của hai form. Brand mới đứng đầu trước và sau tải lại. |

- BE 245/245 trên MySQL cô lập. FE 67/67, lint, build, kiểm cú pháp và diff đạt. Cảnh báo chunk chính vẫn còn.
- Chrome 390×844, 768×1024, 1440×900 xác nhận form thuộc tính không tràn ngang, ô nhập và nút lưu cao 44 px. Tab tới nhãn có focus-visible, Enter gửi form thành công. Kiểm luồng bộ lọc và uploader trên desktop. Nút xóa dòng thuộc tính có nhãn và kích thước 44×44 px.
- Dùng `tdd` đối chiếu POST/GET và lỗi qua test, `code-review` để review Standards và Spec độc lập. Đã dọn fixture và dừng dịch vụ local. Chưa thử production. Dừng ở mốc 3, chờ duyệt mốc 4.

## Mốc 4 · HTTP client và phiên

### 1. Điều cần biết trước khi duyệt

HTTP client báo lỗi khi 2xx trả HTML, JSON hỏng hoặc dữ liệu cấp cao không phải object. Ba endpoint xác thực khách kiểm thêm `success: true`. Mốc được duyệt cho FE và phiên. Phần validator BE hồ sơ và biến thể chờ quyết định riêng. [Review độc lập](../code-reviews/2026-12-27-dong-bo-api-http-va-phien-code-review.md)

### 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau |
| --- | --- | --- |
| HTTP thành công sai định dạng | Parse lỗi thành object rỗng. | Phân biệt lỗi định dạng với 204/205 hợp lệ. Lỗi 2xx để trạng thái ghi dữ liệu là chưa rõ, giữ mã thử lại của hủy đơn. |
| Lỗi HTTP và request hủy | Bỏ qua JSON hỏng, thiếu chi tiết validator. | Giữ status/payload, lấy lỗi validator khi thiếu message, bỏ phản hồi request đã hủy. |
| Login, gửi OTP, đăng ký | Form tự dùng fetch. | Dùng service chung với cookie. Sai mật khẩu giữ phiên hiện tại. Nếu 2xx login có body sai, đọc lại `/me` vì cookie có thể đã đổi. |
| Hồ sơ đã lưu, tải lại lỗi | Có thể rời hồ sơ hoặc vẫn báo thành công như lúc đọc lại được. | Tải lại nền. Lỗi tạm thời giữ phiên và dữ liệu nhập, hiện thông báo lưu xong nhưng chưa cập nhật hiển thị. |

### 3. Luồng xử lý

- Form → service xác thực khách → `httpRequest` → BE. Login 200 → `/me` xác nhận phiên → đóng modal. OTP 200, mã đúng → đăng ký 201.
- OTP nhận HTML hoặc thiếu xác nhận thành công → báo lỗi và cho gửi lại. `401` của login không phát sự kiện mất phiên. `401` từ API cần phiên vẫn xóa phiên như trước.
- PUT hồ sơ 200 và GET `/me` 503 → giữ phiên hiện tại, báo đã lưu và đề nghị tải lại. Phản hồi tài khoản khóa hay hết phiên vẫn đi qua xử lý xác thực hiện có.

### 4. Mở code theo thứ tự này

| Ưu tiên | File · hàm · dòng | Logic và cách kiểm |
| --- | --- | --- |
| Cao | [httpClient.js · httpRequest · 16](../../FE/my-app/src/services/api/httpClient.js#L16) | Kiểm parse, status/payload, header, cookie và abort. Thử HTML 200, 404 HTML, 204 và FormData. |
| Cao | [authService.js · submitAuth · 3](../../FE/my-app/src/services/api/client/authService.js#L3) | Ba POST xác thực khách phải xác nhận thành công. Thử OTP với 200 `{}` và 204. |
| Cao | [login.jsx · handleSubmit · 26](../../FE/my-app/src/auth/login.jsx#L26) · [useInternalLogin.js · login · 11](../../FE/my-app/src/hooks/admin/useInternalLogin.js#L11) | Đọc `/me` lại nếu 2xx sai định dạng để UI đồng bộ cookie. Kiểm phiên thay đổi và thông báo lỗi. |
| Cao | [authContext.jsx · refreshMe · 39](../../FE/my-app/src/contexts/authContext.jsx#L39) · [useUserProfile.js · refresh sau lưu · 143](../../FE/my-app/src/hooks/client/useUserProfile.js#L143) | Phản hồi phiên cần user có ID. PUT đã thành công, đọc lại lỗi thì báo đúng kết quả và trạng thái hiển thị. |

Câu hỏi tự review. Vì sao 2xx không đọc được không gán `error.status`, và khi nào login vẫn cần gọi `/me`?

### 5. Phạm vi thay đổi

- FE · Thêm `services/api/client/authService.js`. Sửa `services/api/httpClient.js`, `auth/login.jsx`, `auth/register.jsx`, `contexts/authContext.jsx`, `hooks/admin/useInternalLogin.js`, `hooks/client/useUserProfile.js`.
- Test · Sửa `tests/authSession.test.mjs`, `tests/passwordVisibility.test.mjs` và `tests/orderManagement.test.mjs` trong FE. Tài liệu · Cập nhật plan và Guide, thêm review độc lập. Không sửa BE trong mốc 4, giữ diff có trước.

### 6. Kiểm chứng và nghiệm thu

| AC-04 | Kết quả | Bằng chứng |
| --- | --- | --- |
| HTTP, FormData, abort | Đạt | Test 2xx JSON hỏng, HTML, 204, 400/401/403/404/429/500, header viết thường, credential override, multipart và 401 đến sau abort. |
| Xác thực | Đạt | Chrome local nhận OTP 200, mã sai 400, mã đúng 201, mật khẩu sai 401, login đúng 200, `/me` 200 và đăng xuất xong `/me` 401. Resend được giả lập, BE và MySQL chạy thật. Test giữ phiên khi sai mật khẩu và đồng bộ lại sau 2xx sai định dạng. |
| Hồ sơ | Đạt | PUT thật lưu tên mới. Giả lập `/me` 503 trong Chrome, UI vẫn ở trang hồ sơ và hiện cảnh báo đúng. Test hồi quy FE xác nhận giữ phiên và nội dung nhập. |

- BE 245/245, FE 72/72, lint, build, kiểm cú pháp và diff đạt. Vite cảnh báo chunk chính 663,66 kB.
- Chrome 390×844, 768×1024, 1440×900 kiểm modal login, ô email cao 44 px, không tràn ngang. Tab tới mật khẩu có focus-visible. Luồng đăng ký và hồ sơ được thử trên desktop.
- Dùng `tdd`, `code-review` và Context7 đối chiếu Fetch/AbortSignal. [Request credentials](https://developer.mozilla.org/en-US/docs/Web/API/RequestInit#credentials) · [AbortSignal.throwIfAborted](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal/throwIfAborted)
- Đã dọn schema fixture và dừng dịch vụ local. Chưa xác minh mail thật hay cookie qua proxy production. Dừng sau mốc 4, mốc 5 còn quyết định về banner và vị trí trả lời đánh giá.

## Mốc 5 · Phần xử lý lỗi

### 1. Điều cần biết trước khi duyệt

Form phản hồi dùng chung giữ bản nháp khi gửi lỗi và không gửi lặp khi đang chờ. Người dùng chọn bỏ qua banner và thiết kế màn hình đánh giá trong khu quản trị. Đã hoàn lại đúng diff banner thử ở lượt này. Thiết kế chi tiết dùng API hiện có và chờ duyệt trước khi thêm màn hình. [Thiết kế](../task-plans/2026-12-26-dong-bo-api-plan.md#thiết-kế-màn-hình-đánh-giá)

### 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau |
| --- | --- | --- |
| Gửi phản hồi | Xóa ô nhập ngay, kể cả khi gửi lỗi. | Chỉ đóng và xóa bản nháp sau khi API xác nhận lưu, chặn gửi lặp trong lúc chờ. |
| Tải lại đánh giá | Skeleton thay danh sách và làm mất các bản nháp khác. | Giữ danh sách của sản phẩm đang mở và bản nháp khi làm mới. Đổi sản phẩm ẩn dữ liệu cũ. |
| Thiết kế REST API | Quy tắc nằm rải ở phần kiến trúc, validator và lỗi. | Mục 3.9 ghi rõ chuẩn API mới, tương thích API cũ, tích hợp FE và cách kiểm hồi quy. |

### 3. Luồng xử lý

- Sản phẩm đang chọn → form phản hồi → `useProductReviews` → `POST /api/reviews/:id/replies`. Response xác nhận thành công kèm ID → tải lại đánh giá.
- 503 hoặc response chưa xác nhận lưu → hiện lỗi, giữ bản nháp. Nút **Tải lại đánh giá** đọc lại danh sách mà giữ những dòng đã tải của cùng sản phẩm.

### 4. Mở code theo thứ tự này

| Ưu tiên | File · hàm · dòng | Logic và cách kiểm |
| --- | --- | --- |
| Cao | [useProductReviews.js · handleReply · 80](../../FE/my-app/src/hooks/client/useProductReviews.js#L80) | Kiểm server có xác nhận lưu và chỉ hiện dữ liệu của sản phẩm đang chọn. Thử 503 hoặc 201 thiếu ID, rồi kiểm bản nháp. |
| Cao | [commentItem.jsx · handleReplySubmit · 73](../../FE/my-app/src/components/comments/commentItem.jsx#L73) | Khóa gửi trong lúc chờ và chỉ đóng form khi thành công. Gửi hai lần ngay lập tức, kiểm chỉ có một request. |
| Trung bình | [commentSection.jsx · tải lại · 140](../../FE/my-app/src/components/comments/commentSection.jsx#L140) | Cho tải lại danh sách giữ bản nháp. Thử reload lỗi từ thông báo. |
| Trung bình | [AGENTS.md · Mục 3.9 · 182](../../AGENTS.md#L182) | Đối chiếu route/caller trước khi thêm API, kiểm status và tương thích theo checklist. |

Câu hỏi tự review. Khi POST của dòng A thành công và GET tải lại đang chờ, vì sao bản nháp của dòng B vẫn còn?

### 5. Phạm vi thay đổi

- FE · Sửa `useProductReviews.js`, `commentItem.jsx`, `commentSection.jsx` và `tests/authSession.test.mjs`. Chưa nối route/menu màn hình đánh giá.
- Tài liệu · Sửa `AGENTS.md`, plan, phỏng vấn và Guide. Thêm review độc lập của phần đã triển khai.
- Giữ endpoint, quyền và schema BE hiện có. Diff banner của lượt này đã hoàn lại theo phạm vi mới.

### 6. Kiểm chứng và nghiệm thu

- Test hồi quy xác nhận POST lỗi giữ bản nháp, gửi hai lần chỉ có một request, 201 thiếu ID không được coi là đã lưu, tải lại 503 giữ danh sách, và gửi thành công không làm mất bản nháp dòng khác.
- Chrome kiểm riêng thẻ phản hồi ở 390×844, 768×1024 và 1440×900. Nút trả lời, ô nhập và nút gửi cao 44 px, không tràn ngang. Tab tới ô nhập có focus-visible. Điểm vào màn hình quản trị và luồng hai phiên còn chờ triển khai.
- BE 245/245 trên MySQL cô lập, đã dừng fixture. FE 73/73, lint, build và diff đạt. Vite vẫn cảnh báo chunk lớn.
- Dùng `tdd` để khóa lỗi chung, `code-review` để review độc lập, và `writing-for-agents` khi thêm quy tắc. [Review phần đã làm](../code-reviews/2026-12-27-dong-bo-api-phan-hoi-danh-gia-code-review.md)
- AC-05A–D cho màn hình mới còn chờ duyệt và triển khai. Chưa kiểm production.

## Mốc 5 · Màn hình đánh giá trong khu quản trị

### 1. Điều cần biết trước khi duyệt

Admin có thể chọn sản phẩm và trả lời tại `/admin/comments`. Màn hình dùng API sản phẩm và đánh giá hiện có. Danh sách sản phẩm được tải toàn bộ khi mở màn hình. Chưa đo tốc độ với danh mục production.

### 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Mở đánh giá | Mục bình luận chưa có màn hình. | Admin mở từ menu hoặc URL. Staff đi về trang quản trị được cấp quyền. | AC-05A |
| Tìm đánh giá | Phải mở trang chi tiết sản phẩm. | Lọc theo tên hoặc ID, chọn sản phẩm, lưu ID vào URL để mở lại. | AC-05B |
| Trả lời | Qua thẻ dùng chung ở trang sản phẩm. | Admin trả lời ngay trong khu quản trị. Bản nháp vẫn còn khi API báo lỗi. | AC-05C |
| Thao tác theo vai trò | Trang sản phẩm có form đánh giá và nút thích. | Màn hình Admin có nút trả lời. Tạo và thích đánh giá vẫn thực hiện tại trang sản phẩm. | AC-05D |

### 3. Luồng xử lý

- Menu → guard của `App.jsx` → `ReviewManagement` → hook đọc catalog. Chọn sản phẩm 11 → lưu `?productId=11` → `CommentSection` tải đánh giá của sản phẩm 11. Khi đổi lựa chọn, instance cũ được tháo và GET cũ bị hủy.
- Trả lời → form khóa gửi lặp → `useProductReviews` gọi `POST /api/reviews/:id/replies`. Khi API trả `success: true` kèm ID, form đóng và danh sách tải lại. 400 hoặc 503 hiện lỗi và giữ nội dung.

### 4. Mở code theo thứ tự này

| Ưu tiên | File · hàm · dòng | Cách hoạt động và cách kiểm |
| --- | --- | --- |
| Cao | [App.jsx · route comments · 127](../../FE/my-app/src/App.jsx#L127) | Route dùng guard Admin. Menu dùng cùng phép kiểm từ `adminTaskAccess.js`. Thử mở URL bằng Staff legacy. |
| Cao | [useAdminReviewProducts.js · useAdminReviewProducts · 5](../../FE/my-app/src/hooks/admin/useAdminReviewProducts.js#L5) | Hook giữ bộ lọc và lưu lựa chọn vào URL. Trang chỉ render đánh giá khi tìm được ID trong catalog. |
| Cao | [reviewManagement.jsx · ReviewManagement · 76](../../FE/my-app/src/pages/admin/reviews/reviewManagement.jsx#L76) | Key theo tài khoản và sản phẩm cô lập state và request của từng danh sách. |
| Cao | [commentItem.jsx · handleReplySubmit · 73](../../FE/my-app/src/components/comments/commentItem.jsx#L73) · [useProductReviews.js · handleReply · 80](../../FE/my-app/src/hooks/client/useProductReviews.js#L80) | Chỉ xóa bản nháp khi API trả `success: true` kèm ID. Thử gửi lặp và mô phỏng lỗi. |
| Trung bình | [commentSection.jsx · trạng thái tải · 58](../../FE/my-app/src/components/comments/commentSection.jsx#L58) | Thêm thông báo tải/lỗi cho công nghệ hỗ trợ. Thẻ đánh giá ngắt chữ dài để tránh tràn ngang. |

**Verify.** Chọn sản phẩm A rồi đổi ngay sang B trong lúc GET A đang chờ. Nếu GET A về sau GET B, dữ liệu nào còn trên màn hình? Sau khi gửi phản hồi nhận 400, mở form và kiểm nội dung trước khi thử lại. Chờ người dùng tự kiểm.

### 5. Phạm vi thay đổi

- FE đã có đầu lượt tiếp tục · `App.jsx`, `headerAdmin.jsx`, `adminTaskAccess.js`, `productService.js` (signal), `useProductReviews.js`, `commentItem.jsx`, `commentSection.jsx`, `tests/authSession.test.mjs` (ca phản hồi). File mới trong worktree gồm `useAdminReviewProducts.js`, `reviewManagement.jsx`, `tests/adminReviews.test.mjs`.
- Lượt tiếp tục sửa `commentItem.jsx` để ngắt chữ, `commentSection.jsx` để thông báo trạng thái và `tests/adminReviews.test.mjs` để kiểm thông báo. Cập nhật plan, interview, Guide và báo cáo review M5. Thay đổi thuộc các mốc trước và lockfile đã có từ đầu lượt.
- Dùng lại hợp đồng API, quyền ghi và schema đang có. Luồng tạo/thích ở trang khách được kiểm hồi quy vì dùng chung thẻ và hook.

### 6. Kiểm chứng và nghiệm thu

| AC | Kết quả | Bằng chứng |
| --- | --- | --- |
| AC-05A | Đạt | Chrome mở trang từ menu Admin và URL trực tiếp trong phiên thứ hai. Staff legacy bị đưa về dashboard và không có mục menu. Khách vãng lai về đăng nhập nội bộ. POST trả 401 với khách vãng lai, 403 với Staff và Customer. |
| AC-05B | Đạt | Chrome lọc bằng tên và ID, chỉ đọc đánh giá cho ID đã chọn. Test FE kiểm URL trực tiếp, đổi nhanh bỏ GET cũ, thử lại catalog và đánh giá, danh sách rỗng. |
| AC-05C | Đạt | API thật trả 400 khi nội dung vượt giới hạn. Chrome giả lập 503, cả hai lỗi giữ bản nháp. Hai lượt submit liên tiếp tạo một POST 201 và một bản ghi. Phiên trình duyệt thứ hai đọc được phản hồi. |
| AC-05D | Đạt | Trang sản phẩm trên Chrome thích đánh giá nhận 200 và tạo đánh giá nhận 201. Chrome kiểm 390×844, 768×1024 và 1440×900, gồm chuỗi không dấu cách 255 và 1.000 ký tự, focus khi Tab và vùng chạm từ 44 px. |

- FE `npm test` đạt 76/76, `npm run lint` và `npm run build` đạt. Vite cảnh báo chunk chính 668,74 kB. BE `node --test tests/*.test.js` đạt 245/245 trên MySQL 8.0 cô lập.
- Chrome chạy với Vite và Express local, dùng schema fixture riêng và hai browser context độc lập. Đã dọn schema sau khi chạy. Trạng thái tải/lỗi được kiểm qua DOM. Chưa thử bằng trình đọc màn hình hoặc trên production.
- Dùng `code-review` đánh giá Standards và Spec độc lập. Hai phát hiện đã sửa và review lại. Dùng Context7 đối chiếu API Playwright để kiểm Chrome local. [Review M5](../code-reviews/2026-12-27-dong-bo-api-code-review.md)
- Dừng sau M5, chờ người dùng nghiệm thu.

### Kiểm hồi quy lại M1–M5 · 27/12/2026

| Mốc | Bằng chứng trong lượt chạy lại |
| --- | --- |
| M1 · OTP nội bộ | Suite BE kiểm gửi mã qua Resend giả lập, xác minh OTP và tạo hồ sơ chờ duyệt. |
| M2 · Checkout | Ca checkout kiểm 400 cho bank, giữ giỏ, đơn, tồn kho. COD mặc định và ba phương thức hợp lệ đều tạo đơn. |
| M3 · Danh mục | Suite kiểm mã/nhãn/options, giới hạn ảnh, URL ảnh và bộ lọc 100 ký tự. |
| M4 · HTTP và phiên | Suite kiểm mã lỗi, JSON, multipart, hủy request, giữ phiên và cảnh báo khi tải lại hồ sơ lỗi. |
| M5 · Đánh giá | Suite kiểm quyền route, tìm tên/ID, GET cũ, bản nháp và gửi lặp. Chrome local dùng hai context và MySQL cô lập. Khách tạo đánh giá 201, Admin dùng Tab/Enter gửi đúng một POST 201 và nhận GET 200. Phiên khách thấy phản hồi, có nút thích và không có nút trả lời. |

- Chạy lại toàn bộ `npm test` tại BE và FE, đạt 245/245 và 76/76. Lint, build, kiểm cú pháp hai tệp M5 và `git diff --check` đạt. Build còn cảnh báo chunk lớn.
- Chrome tại 390×844, 768×1024 và 1440×900 không tràn ngang. Nút gửi có focus-visible và ô nhập cao 44 px. Đã dọn schema fixture và dừng các dịch vụ thử nghiệm.
- Lượt này chỉ cập nhật bằng chứng, giữ source/test hiện có. Chưa chạy production, trình đọc màn hình hoặc gửi email thật. Banner vẫn ngoài phạm vi theo quyết định trước.
