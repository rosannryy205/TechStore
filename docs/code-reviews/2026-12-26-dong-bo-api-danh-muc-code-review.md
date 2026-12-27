# Phụ lục đối chiếu danh mục và banner

26/12/2026 · refactor/restfull-api · 2b4e202 · Đọc tĩnh trước sửa, chưa nghiệm thu.

12 API BE, 13 API có lời gọi FE, 7 giao nhau. Có 4 MISMATCH, 3 INCONSISTENT, 5 MISSING FE và 6 MISSING BE. GET /api/categories dùng chung tính bên khách hàng. Mỗi hàng lấy một nhãn chính.

## Danh mục

Tiền tố /api/admin từ BE/src/app.js:76–85. Cột nguồn ghi dòng BE/src/routes/admin/*Routes.js và FE/my-app/src/services/api/admin/*Service.js cùng tên gốc, trừ variantAttribute phía FE là attribute. Không có query hoặc phân trang. Dấu ? chỉ trường tùy chọn. S là success:true, M là message, D là data.

Tất cả yêu cầu cookie JWT, requireAuth rồi BE/src/middleware/requireCatalogOperator.js:5–22. Admin hoặc staff đang hoạt động theo chế độ quyền hiện tại, m2 bị từ chối, task_roles cần ít nhất một nhiệm vụ trong cột quyền. B = brands, C = categories, P = products, V = variant_attributes. Lỗi chung 401/403 hoặc 500 theo BE/src/middleware/errorHandler.js:4–14, JSON success:false, message, code nếu có. Lỗi validator 400 có errors[], riêng brands và categories thêm success:false. File sai MIME trả 400. PUT và DELETE bên dưới không có validator riêng.

|Method và đường dẫn|Quyền|Input và ràng buộc|HTTP và JSON thành công|BE / FE|Phân loại|
|---|---|---|---|---|---|
|GET /brands|B,C,P|Không|200 S,M,D Brand[] giảm dần id|brand:16 / 5|INCONSISTENT|
|POST /brands|B|multipart name,slug không rỗng, status? 0/1, logo? image/* ≤2 MiB, slug trùng 400|201 S,M,D Brand|brand:19 / 10|INCONSISTENT|
|POST /categories|C|JSON name,slug không rỗng, status? 0/1, brandIds? mảng|201 S,M,D Category, liên kết qua CategoryBrand cùng giao dịch|category:10 / 10|INCONSISTENT|
|GET /products|P|Không|200 S,D Product[] có variants,images|product:20 / 5|MISMATCH|
|POST /products|P|multipart name,description không rỗng, category_id,brand_id nguyên, status, variants JSON, images tối đa 10 ảnh ≤5 MiB mỗi ảnh|201 M,D Product|product:12 / 16|MISMATCH|
|GET /variant-attributes|V,P|Không|200 S,D Attribute[] kèm options[], chỉ status=1|variantAttribute:15 / attribute:5 và product:10|MISMATCH|
|POST /variant-attributes|V|name chuỗi, display_name bắt buộc, type? select/text, options? mảng chuỗi hoặc {value,sort_order}|201 M,D Attribute chưa kèm options|variantAttribute:17 / attribute:10|MISMATCH|
|PUT /variant-attributes/:id|V|id, cập nhật từng trường name,display_name,type,sort_order,status|200 M,D Attribute|variantAttribute:23 / —|MISSING FE|
|DELETE /variant-attributes/:id|V|id, ẩn bằng status=0|200 S,M|variantAttribute:24 / —|MISSING FE|
|POST /variant-attributes/:id/options|V|id, value không rỗng, sort_order? nguyên|201 M,D Option|variantAttribute:27 / —|MISSING FE|
|PUT /variant-attributes/:id/options/:optionId|V|id,optionId, các trường value,sort_order,status tùy chọn|200 M,D Option|variantAttribute:33 / —|MISSING FE|
|DELETE /variant-attributes/:id/options/:optionId|V|id,optionId, ẩn bằng status=0|200 S,M|variantAttribute:34 / —|MISSING FE|

## Banner

BE/src/app.js:45–97 không mount banner. Mọi hàng dưới đây chỉ ghi kỳ vọng từ FE, chưa có contract BE về quyền, validation hay JSON. Express mặc định trả 404 khi không có route, proxy production có thể khác. Nguồn thuộc FE/my-app/src/services/api/. Bản ghi form gồm vị trí, tiêu đề, badge, mô tả, ảnh chính và nội tuyến, CTA, màu, chip, metric, specs, display_order và status.

|Method và URL|Input|FE đọc|Nguồn|Phân loại|
|---|---|---|---|---|
|GET /api/banners|query position mặc định hero_slide|data[] khác rỗng|client/bannerService.js:10|MISSING BE|
|GET /api/admin/banners|query position tùy chọn|data[]|admin/bannerService.js:32|MISSING BE|
|POST /api/admin/banners|JSON form|data|admin/bannerService.js:65|MISSING BE|
|PUT /api/admin/banners/:id|id, JSON form hoặc status|data|admin/bannerService.js:104|MISSING BE|
|PATCH /api/admin/banners/:id/status|id, JSON status 0/1|data|admin/bannerService.js:129|MISSING BE|
|DELETE /api/admin/banners/:id|id|thành công HTTP|admin/bannerService.js:146|MISSING BE|

GET /api/admin/banners/:id khai báo ở admin/bannerService.js:50, không có caller. admin/dashboardService.js:8 trả dữ liệu tĩnh. Không tính cả hai vào số FE.

## Kết luận và cách kiểm chứng

Đường dẫn dưới đây tính từ FE/my-app/src và BE/src. Các dòng trên liên kết từng lỗi với endpoint. Mức độ phản ánh ảnh hưởng nghiệp vụ.

- **Cao, thuộc tính** — hooks/admin/useAdminAttributes.js:55–63 gửi name,values,status. validators/variantAttributeValidators.js:4–18 yêu cầu display_name nên tạo trả 400. services/admin/variantAttributeService.js:7–51 dùng options, ép status=1. components/admin/attribute/AttributeTableRow.jsx:4 đọc values nên có thể mất tùy chọn khi hiển thị. Chốt mã và nhãn riêng, gửi options, tải lại sau tạo, hiển thị options[].value. Thử tạo hai giá trị và tải lại cả màn hình tạo sản phẩm. Năm thao tác thiếu FE mức thấp nếu chưa có nhu cầu quản trị, giữ API và chốt yêu cầu trước khi thêm UI.
- **Cao, cả sáu lời gọi banner** — services/api/admin/bannerService.js:24–154 nuốt lỗi, chuyển sang localStorage, PATCH còn thử PUT. hooks/admin/useAdminBanners.js:166,252–267 lưu URL blob và báo thành công. services/api/client/bannerService.js:10–34 còn thay danh sách rỗng bằng dữ liệu mẫu. Máy khác có thể thấy nội dung khác. Tách chế độ demo rõ ràng, không báo đã lưu khi lỗi, chốt lưu file và API trước khi triển khai. Kiểm bằng hai trình duyệt và danh sách rỗng.
- **Trung bình, tạo sản phẩm** — components/admin/products/add/ProductImagesUploader.jsx:29 ghi 10 MB, middleware/uploadProduct.js:29 giới hạn 5 MiB. Đồng bộ hướng dẫn và kiểm file trước gửi, thử ảnh 6 MiB. hooks/admin/useAddProduct.js:195–214 gửi variants gồm sku,price,sale_price,stock,status,attributes. validators/productValidators.js:71–84 chỉ kiểm cú pháp JSON nếu có, services/admin/productServive.js:21–30 đòi ít nhất một biến thể và ném lỗi thường khi rỗng. Đề xuất 400 cho mảng rỗng sau duyệt contract. Kiểm rollback và file vì giao dịch SQL không hoàn tác file.
- **Trung bình, đọc sản phẩm** — hooks/admin/useAdminProducts.js:49 ghép base trực tiếp với đường dẫn thiếu dấu / ở seeders/data/products.js:11. Truyền img_url gốc cho components/admin/products/management/ProductTableRow.jsx:31 dùng resolveProductImageUrl. Kiểm cả URL tuyệt đối và uploads/ khi base khác rỗng.
- **Trung bình, lỗi tạo thương hiệu và danh mục** — validators/brandValidators.js:14 và categoryValidators.js:15 trả errors[] trong khi services/api/httpClient.js:39 ưu tiên message. hooks/admin/useAdminCategories.js:94 chỉ hiện thông báo chung. Đọc thêm errors[0].msg, giữ status và payload, thử thiếu slug và kiểm cả sản phẩm, thuộc tính. **Thấp, thứ tự thương hiệu** — services/admin/brandService.js:9 sắp mới nhất trước, hooks/admin/useAdminBrands.js:87 nối cuối. Chèn đầu rồi so với sau tải lại.
- **Trung bình, lỗi nghiệp vụ thuộc tính** — services/admin/variantAttributeService.js:31–32,55–106 ném Error thường khi trùng hoặc thiếu bản ghi nên đi vào 500. Chốt 409/404 và validation cập nhật trước khi tích hợp UI. Đối chiếu các đường dẫn option lồng nhau vì controllers/admin/variantAttributeController.js:63,77 chỉ chuyển optionId cho service.

Chưa chạy thử riêng các tình huống trên. Kết luận tĩnh cần sửa, chưa có review độc lập sau triển khai.
