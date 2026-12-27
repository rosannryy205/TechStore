# Code Review Guide — Tối ưu codebase TechStore

Ngày tạo 05/12/2026 · Mốc OPT-001 · Kế hoạch gốc `CODEBASE_OPTIMIZATION_PLAN.md` không có trong worktree hiện tại · Worktree UI_Shipper, nhánh `UI/Shipper_UI`

Baseline `a1960e2fe680ac94deeaa2f428545bf770a4bab9` kèm 31 tệp tracked đã sửa và 35 tệp untracked trước audit. Index rỗng.  
Tại mốc 05/12, báo cáo ghi **12/13 mục đã triển khai**. OPT-007 đã xóa file mock. Sau PR #31, OPT-012 đã triển khai checkout chỉ hiện COD và API trả 400 cho `bank`. API vẫn nhận `cod`, `vnpay`, `momo` và dùng COD khi thiếu trường. [Guide đồng bộ API · M2](2026-12-26-dong-bo-api-change-log.md#mốc-2--checkout-cod)

## 1. Điều cần biết trước khi duyệt

- Sửa 59 đường dẫn trong 31 tệp frontend để tên import khớp tên tệp. Production build qua trên Windows và NTFS phân biệt chữ hoa/thường.
- Route quản lý đơn hàng đã tràn ngang trước khi sửa. Phép đo trước và sau giống nhau ở cả ba kích thước. Smoke test dùng dữ liệu giả lập nên phạm vi kiểm chứng là tải route, tiêu đề, focus, tràn ngang và điều hướng từ Checkout về Bag.
- Điểm dừng của kế hoạch nằm sau OPT-001. OPT-002 là mốc triển khai kế tiếp.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Resolve import React và CSS | 59 đường dẫn lệch case, có thể lỗi khi phân biệt hoa/thường | Tất cả 59 đường dẫn khớp tệp đích | AC-001 |
| Mở các route chính | Windows phân giải được các đường dẫn đó | Các route kiểm tra tải được và có hành vi điều hướng tương đương trên Windows | AC-001 |

## 3. Luồng xử lý

- Đường dẫn trong import → Vite xác định tệp theo tên → React render component hoặc nạp CSS.
- Ví dụ thành công. `/admin/dashboard` → `App.jsx` import `./pages/admin/AdminDashboard` → Vite tìm đúng tệp và trang hiển thị Dashboard với phiên admin.
- Ví dụ lỗi trước khi sửa. Trên NTFS phân biệt hoa/thường, `./Loading.css` không tìm thấy tệp `loading.css`. Production build sau sửa đã phân giải được stylesheet này.

## 4. Mở code theo thứ tự này

| Ưu tiên | File:hàm:dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `FE/my-app/src/App.jsx:import AdminDashboard:17` | Import trang Dashboard qua tên đúng trên đĩa | Build hoặc nạp route lỗi | Đối chiếu tên trong Git và mở `/admin/dashboard` |
| Cao | `FE/my-app/src/components/loading.jsx:import stylesheet:3` | Tên stylesheet phải khớp cả chữ thường | Build lỗi khi nạp stylesheet | Kiểm tên `loading.css` trong cùng thư mục |
| Vừa | `FE/my-app/src/pages/client/checkOut.jsx:import CheckoutForm:4` | Import form và phần tóm tắt đơn theo tên tệp | Checkout lỗi khi nạp | Mở Checkout từ Bag với giỏ hợp lệ |

- Câu hỏi tự review. Nếu tên import Dashboard lệch đúng một ký tự hoa/thường, build nào phát hiện được? Checkout điều hướng về đâu khi thiếu state từ Bag?

## 5. Phạm vi thay đổi

Các tệp sau đều được sửa. Đường dẫn trong danh sách tính từ `FE/my-app/src/`.

- `App.jsx`
- `auth/login.jsx`
- `auth/register.jsx`
- `components/admin/attribute/AttributeTable.jsx`
- `components/admin/brands/BrandTable.jsx`
- `components/admin/categories/CategoryTable.jsx`
- `components/admin/products/add/ProductVariantsSection.jsx`
- `components/admin/products/inventory/InventoryTable.jsx`
- `components/admin/products/management/ProductTable.jsx`
- `components/client/cart/CartItemList.jsx`
- `components/client/checkout/CheckoutForm.jsx`
- `components/client/contact/ContactForm.jsx`
- `components/client/contact/ContactInfoCards.jsx`
- `components/client/home/ProductGridSection.jsx`
- `components/client/productDetail/ProductInfo.jsx`
- `components/client/userProfile/ProfileContent.jsx`
- `components/client/userProfile/ProfileDashboardTab.jsx`
- `components/loading.jsx`
- `pages/admin/AdminDashboard.jsx`
- `pages/admin/attribute/attributeManagement.jsx`
- `pages/admin/brands/brandManagement.jsx`
- `pages/admin/categories/categoryManagement.jsx`
- `pages/admin/products/addProduct.jsx`
- `pages/admin/products/inventoryManagement.jsx`
- `pages/admin/products/productManagement.jsx`
- `pages/client/checkOut.jsx`
- `pages/client/contact.jsx`
- `pages/client/orderSuccess.jsx`
- `pages/client/productDetail.jsx`
- `pages/client/routeLoadingGate.jsx`
- `pages/client/userProfile.jsx`

- Thêm tài liệu này và cập nhật trạng thái OPT-001 trong kế hoạch gốc. Phép đảo 59 sửa đổi trong bộ nhớ khôi phục đúng dấu vân tay audit của 937 đường dẫn, gồm mã Shipper có sẵn trong `App.jsx` và `auth/login.jsx`.
- Mốc sửa đường dẫn nhận tự review theo quy trình task nhỏ. Sai khác so với plan nằm ở phạm vi kiểm tra trình duyệt, được ghi ở mục 6.

## 6. Kiểm chứng và nghiệm thu

| AC | Trạng thái | Bằng chứng hoặc giới hạn |
| --- | --- | --- |
| AC-001 | Đạt các kiểm tra build và resolve | Rà import dựa trên tên trong Git còn 0 cạnh lệch case. Lint qua, test 32/32 qua, production build Windows và NTFS phân biệt hoa/thường đều sinh 12 đầu ra trong bộ nhớ. |
| AC-001 | Smoke test có giới hạn | Chrome mở trang chủ, Checkout, Dashboard, quản lý sản phẩm và quản lý đơn ở 390×844, 768×1024 và 1440×900. Có đích focus khi Tab, không có Vite overlay hay ngoại lệ JavaScript chưa xử lý. Breadcrumb Bag điều hướng được từ Checkout. |

- `npm --prefix FE/my-app run lint`, `npm --prefix FE/my-app test`, `vite.build({build:{write:false}})`, `git diff --check` và `git diff --cached --check` đều qua. Test vẫn hiện cảnh báo cổng WebSocket 24678 như baseline.
- Tràn ngang ở `/admin/orders` trước và sau lần lượt là 890, 512 và 80 px tại ba kích thước. Các route còn lại trong mẫu không có tràn ngang cấp trang. Chưa kiểm đủ vùng chạm, cuộn, dữ liệu thật hoặc luồng ghi DB. Lượt trước sửa dùng fixture catalog đưa sai shape nên màn hình catalog đi qua nhánh lỗi tải dữ liệu.
- Có thể hoàn tác 59 chỉnh sửa chữ hoa/thường theo danh mục OPT-001. Với `App.jsx` và `auth/login.jsx`, đảo riêng dòng import để bảo toàn thay đổi Shipper.
- Điểm dừng chờ nghiệm thu OPT-001 và duyệt mốc kế tiếp.

## Mốc OPT-002 — Thu hẹp phụ thuộc không dùng

Ngày triển khai 05/12/2026 · Người dùng duyệt riêng OPT-002 · Đã triển khai, chờ nghiệm thu.  
Baseline nhánh `UI/Shipper_UI`, HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`, index rỗng, 60 tệp tracked đã sửa và 37 tệp untracked. Dấu vân tay 939 đường dẫn trước khi sửa là `60127cabcdc968af1e949359033f4a4a34557876349d0e1684ccc6b38be23b74`.

### 1. Điều cần biết trước khi duyệt

- Bỏ tám tên không được đọc trong bốn tệp backend. Giữ cách khởi tạo model, kiểm ảnh và gọi `findOrCreate`.
- Cảnh báo `err` tại `BE/src/seeders/index.js:58` đã có từ baseline. Seeder và lệnh xác minh seed chưa được chạy với dữ liệu thật.

### 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Seed biến thể, tải model và xử lý đơn | Có tám tên hoặc phụ thuộc được khai báo nhưng không đọc | Giữ lời gọi ORM và kết quả cần dùng, loại bỏ tám khai báo dư | AC-002 |

### 3. Luồng xử lý

- `npm run seed` → `runSeeder` → `ProductVariant.findOrCreate` theo SKU → dùng bản ghi cho thao tác seed tiếp theo.
- SKU đã có vẫn trả về bản ghi hiện hữu. Nếu truy vấn lỗi, lỗi vẫn đi vào nhánh xử lý của seeder.

### 4. Mở code theo thứ tự này

| Ưu tiên | File:hàm:dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `BE/src/models/index.js:1` · khởi tạo registry | Kết nối DB đã nạp Sequelize. Xóa import thừa khỏi registry. | Thay thứ tự đăng ký quan hệ | So metadata và thứ tự association |
| Vừa | `BE/src/seeders/index.js:runSeeder:201` | Đọc bản ghi variant từ kết quả `findOrCreate` | Mất dữ liệu variant ở bước sau | Kiểm SKU mới và SKU có sẵn trên dữ liệu thử |
| Vừa | `BE/src/seeders/verifySeeder.js:verify:19` | Lệnh xác minh tiếp tục nạp registry và dùng `path` để kiểm ảnh | Mất kiểm tra logo/ảnh | Đọc nhánh kiểm file và chạy với fixture được cấp phép |
| Vừa | `BE/src/services/client/orderService.js:createOrder:43` | Service đã dùng model để đọc giỏ. Module cart service chỉ định nghĩa và export hàm. | Mất tác dụng khi nạp module | So export và chạy suite đơn hàng |

- Câu hỏi tự review. Khi SKU tồn tại, seeder dùng phần tử nào mà `findOrCreate` trả về?

### 5. Phạm vi thay đổi

- Sửa `BE/src/models/index.js`, `BE/src/seeders/index.js`, `BE/src/seeders/verifySeeder.js` và `BE/src/services/client/orderService.js`. Association Shipper có sẵn trong diff của registry thuộc baseline.
- Cập nhật kế hoạch gốc và Code Review Guide. Không phát sinh sai khác về mã nguồn so với OPT-002.

### 6. Kiểm chứng và nghiệm thu

| AC | Trạng thái | Bằng chứng hoặc giới hạn |
| --- | --- | --- |
| AC-002 | Đạt kiểm tra tĩnh và hồi quy | ESLint `no-unused-vars` xác nhận hết tám cảnh báo mục tiêu. Snapshot trước/sau khớp về export, metadata 21 model, thứ tự và cấu hình association. |
| AC-002 | Đạt test liên quan | `node --check` qua ở cả bốn tệp. Test model và Shipper preview 6/6. Suite đơn hàng 16/16 trên MySQL 8.0 tạm, bind loopback và dùng thư mục dữ liệu riêng. |

- `git diff --check` và `git diff --cached --check` qua. Đối chiếu hash xác nhận chỉ bốn tệp source đích đổi ở mốc này.
- Chưa chạy lệnh seed và xác minh seed. Có thể hoàn tác riêng các hunk bỏ tên dư, giữ association Shipper đã có.
- Điểm dừng chờ nghiệm thu OPT-002 và duyệt OPT-003.

## Mốc OPT-003 — Tắt WebSocket trên Vite server của test

Ngày triển khai 05/12/2026 · Người dùng duyệt riêng OPT-003 · Đã triển khai, chờ nghiệm thu.  
Baseline nhánh `UI/Shipper_UI`, HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`, index rỗng, 63 tệp tracked đã sửa và 37 tệp untracked. Dấu vân tay 939 đường dẫn là `5288f79d891794919fe8a178010a8d96a940af137b6ebec8fd34ac6fd6fadad1`.

### 1. Điều cần biết trước khi duyệt

- Ba Vite server dùng để nạp module trong test giờ đặt `ws: false`, theo mẫu đã dùng trong suite auth.
- Thử nghiệm với cổng 24678 bị giữ cố ý cho thấy cảnh báo biến mất và kết quả test giữ nguyên. HMR của ứng dụng chạy bằng Vite dev nằm ngoài phạm vi kiểm tra.

### 2. Hành vi trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Chạy toàn bộ frontend test với cổng 24678 bị chiếm | 32/32 qua, có ba cảnh báo WebSocket | Hai lượt 32/32 qua, cả hai lượt đều hết cảnh báo | AC-003 |

### 3. Luồng xử lý

- `node --test` → `createServer` ở chế độ middleware, với `ws: false` → `ssrLoadModule` → test → `close()`.
- Ví dụ lỗi trước sửa. Một tiến trình khác giữ cổng 24678, Vite báo trùng cổng dù test không dùng socket. Sau sửa, test ảnh, tìm kiếm và đơn hàng vẫn chạy khi cổng đang bận.

### 4. Mở code theo thứ tự này

| Ưu tiên | File:hàm:dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `FE/my-app/tests/orderManagement.test.mjs:createServer:14` | Dùng `ws: false` để tắt WebSocket trực tiếp | Vite vẫn mở socket khi chạy suite | Giữ cổng 24678 rồi chạy toàn bộ test frontend |
| Vừa | `FE/my-app/tests/imageHelper.test.mjs:createServer:6` và `FE/my-app/tests/productSearch.test.mjs:createServer:14` | Dùng cùng cấu hình với suite auth, giữ cách nạp module và đóng server | SSR load hoặc teardown lỗi | Kiểm đủ 32 test và trạng thái thoát |

- Câu hỏi tự review. Lời gọi nào vẫn cần Vite server khi WebSocket đã tắt?

### 5. Phạm vi thay đổi

- Sửa đúng ba tệp test liệt kê ở trên. Giữ nguyên assertion, cleanup, cấu hình Vite của ứng dụng và các tệp dependency. Không có sai khác với OPT-003.
- Cập nhật kế hoạch gốc và Code Review Guide.

### 6. Kiểm chứng và nghiệm thu

| AC | Trạng thái | Bằng chứng |
| --- | --- | --- |
| AC-003 | Đạt | Chạy `node --test` một lượt trước và hai lượt sau, giữ cổng 24678 trong mỗi lượt. Ba lượt đều pass 32/32; chỉ lượt trước phát cảnh báo. |

- `npm --prefix FE/my-app run lint`, `git diff --check` và `git diff --cached --check` đều qua. Đối chiếu dấu vân tay từng tệp cho thấy chỉ ba tệp test đích đổi trước khi ghi tài liệu.
- Chưa chạy smoke test HMR bằng trình duyệt. Có thể hoàn tác riêng ba dòng cấu hình test. Điểm dừng chờ nghiệm thu OPT-003 và duyệt OPT-004 theo kế hoạch.

## OPT-004 đến OPT-013 — Tối ưu backend và xử lý tranh chấp

Ngày triển khai 05/12/2026 · Người dùng duyệt toàn bộ các mốc còn lại · Tám mục đã triển khai, hai mục khảo sát còn chờ xác nhận.  
Worktree `UI_Shipper` · Nhánh `UI/Shipper_UI` · HEAD `a1960e2fe680ac94deeaa2f428545bf770a4bab9`. Baseline có 66 tệp tracked sửa, 37 tệp untracked, index rỗng. Dấu vân tay 939 đường dẫn là `384c2bb586971d7ca34140d18b52512be0e7dd4fb7a005dcc54b8aad5eaabe02`.

### 1. Điều cần biết trước khi duyệt

- Checkout dùng khóa giỏ và cập nhật kho có điều kiện để hai yêu cầu cùng giỏ chỉ tạo một đơn. Hai giỏ tranh chiếc cuối sẽ có một đơn thành công và một lỗi 400. Lượt thích đồng thời trả đúng hai giá trị liên tiếp.
- Ở lần rà soát đầu của OPT-007, ứng dụng đã dùng API thật và bundle không chứa mock. Service mẫu được giữ đến khi người dùng yêu cầu xóa. Tại mốc tối ưu, OPT-012 còn chờ chốt phương thức. Khi đó MySQL kiểm thử nhận `cod/vnpay/momo` với HTTP 201, còn `bank` trả 500 do giá trị không có trong enum. Sau lỗi, giỏ vẫn giữ nguyên.
- Chờ người dùng nghiệm thu. Các kết quả đo hiệu năng dùng fixture cô lập.

### 2. Hành vi trước và sau

| AC | Trước | Sau |
| --- | --- | --- |
| AC-004, 005, 006 | Kiểu cột bị ghi đè, truy vấn feed và giỏ lặp | Bỏ khai báo thừa, mỗi nhóm dùng một truy vấn chung với contract cũ |
| AC-008, 009 | Nạp mảng ID đơn để xác nhận đã mua, dò lặp lịch sử | Một truy vấn tồn tại cho review, một lần duyệt lịch sử |
| AC-010, 013 | Tranh chấp checkout trả 500 trên fixture, hai lượt thích có thể cùng trả 1 | Checkout trả lỗi nghiệp vụ và hoàn tác bên thua, lượt thích tăng tuần tự |
| AC-011 | OTP dùng `Math.random` | OTP dùng `crypto.randomInt`, giữ mã sáu chữ số và TTL |

### 3. Luồng chính và ví dụ lỗi

- Checkout → khóa dòng giỏ → đọc mục giỏ và tính giá → tạo đơn → trừ kho với điều kiện tồn đủ, theo ID biến thể tăng dần → ghi dòng hàng, xóa mục giỏ → commit. Khóa biến thể trước khi dòng đơn lấy khóa FK.
- Nếu một giỏ cần SKU còn 0 chiếc, trả 400 và hoàn tác cả đơn lẫn các SKU đã trừ trong giao dịch đó. Yêu cầu thứ hai cùng giỏ trả lỗi giỏ trống khi lượt thứ nhất đã commit.
- Review đã mua → join đơn completed của đúng user và biến thể của đúng sản phẩm → trả boolean trong transaction tạo review. Tăng lượt thích → khóa dòng review → ghi và trả số mới.

### 4. Mở code theo thứ tự này

| Ưu tiên | File:hàm:dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `BE/src/services/client/orderService.js:createOrder:43` và `:169` | Khóa giỏ, cập nhật kho có điều kiện, khóa SKU theo một thứ tự | Bán vượt tồn, đơn trùng hoặc deadlock | Chạy test hai giỏ, cùng giỏ và rollback khi lỗi ghi dòng đơn |
| Cao | `BE/src/services/client/reviewService.js:hasPurchasedProduct:229` và `toggleLike:294` | Join kiểm đã mua và khóa dòng khi tăng lượt thích | Gắn cờ sai hoặc mất lượt thích | Chạy test sai user, sai sản phẩm, sai trạng thái và hai like song song |
| Cao | `BE/src/services/client/registerService.js:randomOtp6:27` | Giữ đủ sáu chữ số từ nguồn ngẫu nhiên của Node | Mất số 0 ở đầu hoặc đổi hạn dùng | Kiểm `000000` và `999999` bằng email giả lập |
| Vừa | `BE/src/services/client/cartService.js:getCartItems:38` và `BE/src/services/client/productService.js:getProductFeed:25` | Dùng lại phần đọc, giữ vỏ phản hồi và sắp xếp của caller | Sai shape, mất transaction hoặc sai thứ tự | So JSON và tùy chọn ORM trước/sau |
| Vừa | `BE/src/services/client/orderService.js:getOrdersByUser:277` | Lấy lần đổi trạng thái đầu tiên khớp sau khi sắp ID giảm dần | Hiển thị nhầm mốc thời gian | Thử dữ liệu có lịch sử mới hơn nhưng khác trạng thái |

- Câu hỏi tự review. Nếu đã trừ SKU đầu tiên rồi phát hiện SKU thứ hai hết hàng, dữ liệu bên thua sẽ ra sao? Nếu trạng thái hiện tại là completed, một dòng history confirmed có ID lớn hơn sẽ ảnh hưởng thế nào?

### 5. Phạm vi và hoàn tác

- Sửa model `BE/src/models/categoryBrandModel.js`, `productModel.js`, `reviewModel.js` và `reviewReplyModel.js` để bỏ chín khai báo kiểu bị ghi đè. Không có migration.
- Sửa service `BE/src/services/client/cartService.js`, `orderService.js`, `productService.js`, `registerService.js` và `reviewService.js`. Thêm `BE/tests/codebaseOptimization.test.js` với chín ca hồi quy.
- Cập nhật kế hoạch và Guide. Thêm biên bản review độc lập. Khôi phục theo hunk của từng ID, đặc biệt ở `orderService.js` và `reviewService.js` có nhiều ID cùng sửa. Hoàn tác code không đảo giao dịch checkout hay lượt thích đã commit.
- Đối chiếu toàn bộ worktree bằng cách tái tạo dấu vân tay trước đợt sửa. Các thay đổi có sẵn của Shipper và OPT-001 đến OPT-003 khớp với baseline.

### 6. Kiểm chứng

| AC | Kết quả |
| --- | --- |
| AC-004 | Metadata và DDL sinh trong bộ nhớ khớp trước/sau cho bốn model. Catalog, model và review qua hồi quy MySQL. |
| AC-005 | Đối chiếu độc lập JSON và tham số ORM ở ba feed, gồm mặc định, trang 2, rỗng, flatten biến thể và lỗi DB. HTTP integration qua. |
| AC-006 | Đối chiếu độc lập JSON, thứ tự, transaction và số lần đọc. Test HTTP qua cho thuộc tính/ảnh, hàng ngừng bán hoặc hết kho, cộng quá tồn, giỏ chưa có và rollback. Chrome production ở 390×844, 768×1024 và 1440×900 xác nhận bảng giỏ, total và badge cùng cập nhật khi tăng số lượng với API giả lập. Nút tăng có focus, chưa kiểm toàn bộ vùng chạm. |
| AC-007 | Khảo sát trong repo và bundle hoàn tất. Chờ xác nhận demo hoặc script ngoài repo. |
| AC-008 | Giữ cờ verified và rollback media. Fixture 100 đơn khớp từ 2 truy vấn xuống 1, MySQL chọn `PRIMARY` cho join đơn hàng. Median cục bộ 3,16 → 0,83 ms qua 40 lượt đo ở mỗi cấu hình. |
| AC-009 | Deep-equal toàn bộ JSON với baseline, 100 đơn/104 dòng lịch sử. Số lần đọc ID 5.348 → 104. Số truy vấn giữ nguyên. |
| AC-010 | Baseline trả 201/500 trong hai ca tranh chấp. Sau sửa, test hai giỏ nhiều SKU và cùng giỏ trả 201/400, số đơn và hàng đúng, rollback qua khi thiếu SKU sau hoặc lỗi ghi dòng hàng. |
| AC-011 | Mã 000000 và 999999 qua mail giả, kiểm hash, TTL và chỉ dùng một lần. Suite auth/privacy qua. |
| AC-012 | Tái hiện trước PR #31. Trên MySQL strict, ba giá trị enum trả 201. `bank` trả 500, MySQL `WARN_DATA_TRUNCATED`, giữ giỏ và không ghi thêm đơn. Chưa chốt hành vi sản phẩm hoặc khảo sát dữ liệu cửa hàng. |
| AC-013 | Baseline trả 1 và 1. Sau sửa trả 1 và 2; lượt tiếp theo trả 3, thiếu review 404, khách vãng lai 401. |

- BE qua 208/208 test trên MySQL 8.0 tạm. FE qua 32/32, lint và production build trong bộ nhớ. `node --check`, `git diff --check`, `git diff --cached --check` qua.
- Chưa đo tải production hoặc thử với cơ sở dữ liệu cửa hàng. Xem báo cáo review để đối chiếu các findings và phần chờ quyết định.

## OPT-007 — Gỡ service giả lập đơn hàng

Ngày triển khai 05/12/2026 · Người dùng yêu cầu xóa đích danh file mock · Đã triển khai, chờ nghiệm thu.  
Baseline `a1960e2fe680ac94deeaa2f428545bf770a4bab9` trên nhánh `UI/Shipper_UI`. Worktree có sẵn 74 tệp tracked sửa và 39 tệp untracked, index rỗng. File mock sạch trước khi xóa.

- Xóa `FE/my-app/src/services/api/admin/mockOrderService.js`. Trước đó file định nghĩa mô phỏng đơn và đọc localStorage. Hook quản lý đơn đã dùng `orderService.js` cho tải, lọc, duyệt, hủy và xuất CSV. Khóa localStorage trên trình duyệt vẫn được giữ.
- Điểm mở code. `FE/my-app/src/hooks/admin/useAdminOrders.js:3` import service và CSV đang dùng. `FE/my-app/src/services/api/admin/orderService.js:28` tạo CSV từ danh sách đơn thật. File bị xóa xem tại baseline, export `mockOrderService` ở dòng 719.
- AC-007. Không còn tham chiếu runtime trong FE/BE. Test FE 32/32, lint và production build qua. Bundle vẫn chứa service thật. Fixture CSV xác nhận nội dung dòng đơn và tên file tải xuống. `git diff --check` và `git diff --cached --check` qua.
- Kiểm tra dùng test có sẵn và fixture CSV. Chưa chạy lại thao tác xuất CSV qua UI hoặc kiểm tra script ngoài repo. Nếu cần phục hồi, lấy đúng file từ baseline.
- Phạm vi gồm một file nguồn bị xóa, cập nhật kế hoạch và tài liệu theo dõi. OPT-012 còn chờ quyết định tại thời điểm xóa mock. Kết quả sau PR #31 được ghi ở đầu Guide.
