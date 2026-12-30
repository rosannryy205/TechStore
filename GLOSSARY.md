# TechStore

Hệ thống thương mại điện tử chuyên cung cấp thiết bị công nghệ với giao diện phong cách Apple và quy trình quản trị chuyên sâu.

## Language

**Product**:
Sản phẩm gốc/cha chứa thông tin cơ bản định danh chung như tên, thương hiệu, danh mục và mô tả tổng quan.
_Avoid_: Item, Good, Article

**Variant**:
Biến thể cụ thể có thể bán của sản phẩm, gắn liền với mã SKU riêng biệt, đơn giá (price), giá khuyến mãi (sale_price) và số lượng tồn kho (stock).
_Avoid_: Sub-product, Product detail, Model

**Attribute**:
Đặc tính phân loại dùng để tạo biến thể sản phẩm (ví dụ: Màu sắc, Dung lượng lưu trữ, Bộ nhớ RAM).
_Avoid_: Property, Characteristic, Field

**Attribute Option**:
Giá trị lựa chọn cụ thể thuộc về một Attribute (ví dụ: "Titan Sa Mạc", "256GB", "16GB").
_Avoid_: Option value, Variant value

**Cartesian Matrix**:
Bảng tổ hợp Descartes sinh ra từ danh sách các Attribute Option được chọn, tạo nên danh sách toàn bộ các Variant tự động cho một Product.
_Avoid_: Combination table, Product matrix

**Starting Price**:
Mức giá bán thấp nhất của các Variant đang hoạt động và còn hàng thuộc một Product; nếu tất cả Variant đang hoạt động đều hết hàng, lấy mức thấp nhất trong các Variant đang hoạt động. Giá bán dùng giá khuyến mãi hợp lệ nếu có, nếu không dùng giá niêm yết.
_Avoid_: Base price, Minimum price

**Promotional Product**:
Sản phẩm có ít nhất một Variant đang hoạt động áp dụng giá khuyến mãi lớn hơn 0 và thấp hơn giá niêm yết, kể cả khi Variant đó đã hết hàng.
_Avoid_: Discounted good, Sale item, Deal product

**Product Filter**:
Tập hợp các tiêu chí lọc và sắp xếp đa chiều (Danh mục, Thương hiệu, Khoảng giá Starting Price, Trạng thái khuyến mãi) trên trang danh sách sản phẩm, đồng bộ 2 chiều với URL Search Parameters.
_Avoid_: Product searcher, Query filter, Search facet

**Product Search**:
Tra cứu Product bằng từ khóa dành cho người mua; mỗi Product xuất hiện tối đa một lần trong tập kết quả dù có nhiều Variant.
_Avoid_: Variant search, Product Filter (khi nói về tra cứu bằng từ khóa)

**Product Review**:
Đánh giá của khách hàng về một Product, gồm điểm từ 1 đến 5 sao và nội dung nhận xét.
_Avoid_: Bình luận chung về TechStore

**Cart**:
Giỏ hàng trực tuyến lưu trữ trên hệ thống, gắn liền với tài khoản người dùng đã đăng nhập, lưu trữ danh sách các Variant và số lượng chọn mua.
_Avoid_: Bag, Shopping basket

**Order**:
Đơn đặt hàng được tạo sau khi khách hàng xác nhận giỏ hàng và thông tin thanh toán. Luồng giao thành công đi tuần tự qua Pending → Confirmed → Processing → Shipping → Chờ nhận hàng → Completed. Admin và Staff có quyền duyệt xử lý đến Shipping. Shipper phụ trách các bước tiếp theo.

Completed, Giao thất bại và Cancelled là trạng thái kết thúc. Quyền hủy trước Shipping tùy vai trò và điều kiện thanh toán, bắt buộc có lý do khi Admin/Staff hủy.
_Avoid_: Purchase, Transaction, Checkout session

**Shipper**:
Vai trò do Admin cấp, phụ trách nhận Order từ trạng thái Shipping và xác nhận kết quả giao hàng.
_Avoid_: Admin giao hàng, Staff giao hàng

**Tài khoản nội bộ chờ phê duyệt**:
Tài khoản đăng ký ở khu nội bộ đã xác thực quyền truy cập email, đang chờ Admin đối chiếu nhân sự và cấp vai trò. Tài khoản chưa có quyền đăng nhập hay thực hiện tác vụ.
_Avoid_: Tài khoản bị khóa, Tài khoản đã kích hoạt

**Tài khoản khách hàng tạo bằng Google**:
Tài khoản TechStore được tạo trong lần đầu khách hàng đăng nhập bằng tài khoản Google. Những lần đăng nhập bằng cùng tài khoản Google đưa khách về tài khoản TechStore đó.
**Vai trò tác vụ**:
Vai trò gắn với một nhóm công việc quản trị cụ thể mà Admin có thể giao cho Staff, chẳng hạn quản lý danh mục hoặc quản lý sản phẩm.

**Delivery Claim** (Nhận đơn):
Thao tác Shipper tự nhận trách nhiệm giao một Order ở trạng thái Đang giao. Thao tác chuyển Order sang Chờ nhận hàng và xác định Shipper phụ trách.

**Chờ nhận hàng**:
Trạng thái của Order đã có Shipper nhận giao và đang chờ hoàn tất việc giao hàng.

**Giao thất bại**:
Kết quả kết thúc việc giao một Order khi Shipper phụ trách xác nhận không thể giao và cung cấp lý do. Order còn dự kiến giao lại vẫn ở trạng thái Chờ nhận hàng.

**Điểm giao hàng**:
Tọa độ địa lý được xác định từ địa chỉ giao của một Order (hoặc từ các vị trí gợi ý tương ứng) làm đích đến cho Shipper.
_Avoid_: Tọa độ khách, Điểm nhận hàng

**Vị trí hiện tại của Shipper**:
Tọa độ GPS thực tế lấy từ thiết bị đang đăng nhập của Shipper, đóng vai trò điểm xuất phát để chỉ đường tới Điểm giao hàng.
_Avoid_: Thiết bị nguồn, Tọa độ kho

**Tuyến giao hàng**:
Lộ trình đường bộ gợi ý nối từ Vị trí hiện tại của Shipper đến Điểm giao hàng của một Order, kèm quãng đường và thời gian di chuyển dự kiến.
_Avoid_: Tuyến mẫu, Bản đồ đơn hàng

**Order Item**:
Hàng mục sản phẩm cụ thể nằm trong một Order, lưu vết cố định thông tin tại thời điểm mua gồm Variant được chọn, đơn giá chốt, số lượng và thành tiền.
_Avoid_: Order product, Order line, Bought item

**Order Status Approval**:
Thao tác người có quyền trực tiếp chuyển trạng thái của một Order theo quy tắc nghiệp vụ áp dụng. Admin có quyền duyệt đến Shipping và có thể cấp quyền này cho từng tài khoản Staff.
_Avoid_: Two-step approval, Approval request

**Cancellation Reason**:
Lý do hủy đơn hàng được ghi nhận khi Order chuyển sang trạng thái Cancelled, bắt buộc phải cung cấp khi Admin hoặc Staff can thiệp hủy đơn.
_Avoid_: Cancel note, Reason text

**Order Status History**:
Lịch sử các lần chuyển trạng thái của một Order, ghi nhận người thực hiện, thời điểm, trạng thái trước và sau cùng lý do hủy nếu có.
_Avoid_: Order activity feed, Approval log

**Cancellation Attempt**:
Một lần yêu cầu hủy Order có kết quả thành công hoặc thất bại; khi thất bại phải có lý do từ chối và Order không chuyển sang Cancelled.
_Avoid_: Failed cancellation status, Cancellation transition (khi yêu cầu bị từ chối)

**Order Notification**:
Thông báo email cho khách hàng về việc giao hàng hoặc kết quả Cancellation Attempt, gồm lý do khi yêu cầu hủy thất bại.
_Avoid_: Staff activity email, Order Status History

**Reorder**:
Hành động tạo lại giỏ hàng (Cart) từ danh sách các Variant còn tồn kho khả dụng thuộc về một Order đã hoàn tất hoặc bị hủy.
_Avoid_: Repurchase, Order again, Buy again


**Seeder**:
Tiện ích tự động hóa việc khởi tạo dữ liệu mẫu cho cơ sở dữ liệu (danh mục, thương hiệu, sản phẩm, biến thể, tài khoản) theo đúng ràng buộc quan hệ toàn vẹn.
_Avoid_: Data filler, Fake script

**Local Asset Bundle**:
Tập hợp các tài nguyên hình ảnh được lưu trữ trực tiếp dưới dạng tệp vật lý trong dự án (`BE/uploads/`), đảm bảo tính tự chủ và khả năng hiển thị ổn định không phụ thuộc vào dịch vụ bên ngoài.
_Avoid_: Online assets, CDN links

**User Allowlist Serialization**:
Cơ chế lọc và chuẩn hóa dữ liệu người dùng tại tầng Backend chỉ cho phép các trường an toàn đã xác định trước (như id, name, email, phone, address, avatar, role, created_at) được xuất ra trong phản hồi API, loại bỏ triệt để và chủ động các trường nhạy cảm như password hash, mã OTP verification code hash hoặc token nội bộ.
_Avoid_: Blacklist exclusion, Raw model toJSON

**User Privacy Boundary**:
Ranh giới phân quyền bảo vệ dữ liệu người dùng, quy định danh sách toàn bộ tài khoản (danh bạ khách hàng) là tài nguyên bảo mật chỉ dành riêng cho quản trị viên tối cao (Admin đang hoạt động), từ chối triệt để mọi truy cập từ khách vãng lai (401) hoặc tài khoản khách hàng và nhân viên không có thẩm quyền (403).
_Avoid_: Public user list, Open user directory

**Account Status Boundary**:
Rào chắn kiểm soát trạng thái tài khoản bắt buộc tại tầng xác thực (`requireAuth` và `authService`), yêu cầu mọi định danh người dùng không chỉ có chữ ký JWT hợp lệ mà phải tồn tại thực tế trong cơ sở dữ liệu và ở trạng thái hoạt động (`status = 1`). Mọi tài khoản bị khóa (`status = 0`) hoặc đã bị xóa lập tức bị từ chối truy cập (401/403) và dọn dẹp phiên làm việc.
_Avoid_: Soft check, Client-side auth guard, Unverified JWT session

**Immediate Session Invalidation**:
Cơ chế vô hiệu hóa phiên làm việc tức thời, đảm bảo rằng ngay khi trạng thái tài khoản bị chuyển sang khóa (`status = 0`) hoặc bị xóa trên cơ sở dữ liệu, mọi JWT đã phát hành trước đó đều mất hiệu lực ngay lập tức trước khi bất kỳ thao tác đọc hoặc ghi dữ liệu nào diễn ra.
_Avoid_: Delayed logout, Token expiration waiting, Silent session keep-alive


