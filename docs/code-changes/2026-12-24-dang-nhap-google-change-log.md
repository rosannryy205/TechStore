# Code Review Guide — Đăng nhập Google

Ngày tạo 24/12/2026 · Mốc WORKER và TESTER · [Plan](../task-plans/2026-12-24-dang-nhap-google-plan.md) · Baseline `e0342877b147a3bbbf431ef72ea51373c4334ca5` · Worktree `feat/login-google`

Đã triển khai và kiểm thử độc lập cục bộ. Trên Chrome desktop, đã kiểm thành công đăng nhập lần đầu, đăng xuất rồi đăng nhập lại và hủy hộp thoại Google thật. Chờ người dùng nghiệm thu.

## 1. Điều cần biết trước khi duyệt

- Khách có thể chọn Google trong hộp thoại đăng nhập. TechStore xác minh credential, nhận diện theo định danh Google và cấp cookie phiên hiện có.
- Google thật đã được kiểm ở `http://localhost:5174` trên Chrome desktop. Mobile và tablet được kiểm bằng mô phỏng. Cần chạy migration trước khi dùng phiên bản mới với schema cũ.
- Nếu tắt cấu hình để phục hồi, khách chỉ có phương thức Google sẽ tạm mất đường đăng nhập. Giữ cột và chỉ mục khi lùi ứng dụng.

## 2. Nghiệp vụ trước và sau

| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Đăng nhập cửa hàng | Mật khẩu | Có thêm nút Google khi frontend có Client ID | AC-01, AC-05 |
| Khách dùng Google đã xác minh | Chưa hỗ trợ | Tạo khách với mật khẩu trống hoặc mở lại cùng ID theo `sub` | AC-01, AC-02 |
| Trùng email tài khoản khác | Chưa có luồng Google | Trả 409 và giữ tài khoản hiện có | AC-03 |
| Kiểm tra nguồn và quyền | Theo route đăng nhập mật khẩu | Route Google yêu cầu JSON từ origin được cấu hình, token hợp lệ và vai trò khách | AC-04 |
| Triển khai schema | Bảng chưa có định danh Google | Migration thêm cột nullable và chỉ mục duy nhất | AC-06 |

## 3. Luồng xử lý

- Nút GIS → hook nhận credential → API service gửi JSON tới `POST /api/auth/google` → validator và giới hạn tần suất → service xác minh với Google → trả `data.user` và cookie theo cấu hình hiện có → `refreshMe()` → đóng hộp thoại, về trang chủ.
- Ví dụ thành công. Google trả `sub` mới với email đã xác minh `google@example.test` → tạo khách → `/api/auth/me` trả đúng ID vừa tạo. Hai yêu cầu đồng thời được ràng buộc bởi chỉ mục; yêu cầu đến sau tra lại theo `sub`.
- Ví dụ lỗi. Email đã thuộc khách khác → `409` với “Tài khoản email đã được sử dụng” → giữ hộp thoại và hiển thị thông báo.

## 4. Mở code theo thứ tự này

| Ưu tiên | File, hàm và dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `BE/src/services/client/authService.js:68`, `loginWithGoogle` | Kiểm audience và claims, tra `sub` trước email, phân giải xung đột khi tạo | Gắn sai người dùng hoặc tạo hai tài khoản | Kiểm ca đồng thời và thay đổi email |
| Cao | `BE/src/validators/authValidators.js:33`, `requireGoogleLoginOrigin` | Bắt buộc Content-Type JSON và origin cụ thể trong `CORS_ORIGIN` | Yêu cầu ngoài cửa hàng được chấp nhận | Kiểm 403 và 415 |
| Cao | `BE/src/migrations/addGoogleSignIn.js:6`, `migrate` | Cột nullable, so khớp chính xác và chỉ mục duy nhất | Dữ liệu cũ ảnh hưởng hoặc sinh trùng định danh | Chạy 2 lần trên schema thử |
| Vừa | `FE/my-app/src/hooks/client/useGoogleLogin.js:35`, `useGoogleLogin` và `FE/my-app/src/auth/login.jsx:25`, `Login` | Tải nút chính thức, xử lý phản hồi, hủy theo vòng đời modal và đồng bộ phiên | Phản hồi cũ điều hướng sau khi đóng hoặc lỗi làm rớt phiên đang có | Đóng/mở modal và thử lại sau lỗi |

- Câu hỏi tự review. Cùng `sub` gửi email mới đã thuộc tài khoản khác thì service chọn tài khoản nào? Nếu tab đóng hộp thoại trong lúc request đang chạy thì phần nào của luồng có thể hoàn tất?

## 5. Phạm vi thay đổi

- Sửa `BE/package.json`, `BE/package-lock.json` để cài SDK và đăng ký lệnh migration. Thêm `BE/src/migrations/addGoogleSignIn.js`, sửa `BE/src/models/userModel.js`.
- Sửa `BE/src/routes/client/authRoutes.js`, `BE/src/validators/authValidators.js`, `BE/src/controllers/client/authController.js`, `BE/src/services/client/authService.js`. Cấu hình cookie, serializer và kiểm tra trạng thái dùng chung với luồng mật khẩu. Thêm `BE/tests/googleSignIn.test.js`.
- Sửa `FE/my-app/src/auth/login.jsx`, thêm `FE/my-app/src/hooks/client/useGoogleLogin.js` và `FE/my-app/src/services/api/client/authService.js`. Sửa `README.md` và thêm Guide này.
- `package-lock.json` ở root là thay đổi có từ trước task. `GLOSSARY.md`, tài liệu phỏng vấn, plan và báo cáo độc lập là phần tài liệu của task. API mới dùng cấu hình `VITE_API_URL` hiện có, mặc định `http://localhost:3000`.
- Context7 cung cấp tài liệu Google Identity và React về SDK, callback và vòng đời effect. Kiểm hồi quy dùng schema cô lập và mô phỏng tại ranh giới SDK theo quy trình kiểm chứng của skill `diagnosing-bugs`.

## 6. Kiểm chứng và nghiệm thu

| AC | Trạng thái | Bằng chứng hoặc giới hạn |
| --- | --- | --- |
| AC-01 | Đạt trong kiểm thử tự động và Google thật | Tài khoản Google mới tạo một khách hàng và phiên còn hiệu lực sau khi tải lại. Kiểm thử tự động xác nhận `/me` trả đúng ID |
| AC-02 | Đạt trong kiểm thử tự động và ca đăng nhập lại Google thật | Cùng tài khoản Google đăng nhập lại vào ID `1` và số bản ghi giữ nguyên. Ca đồng thời và việc Google đổi email được kiểm thử tự động |
| AC-03 | Đạt trong kiểm thử API và UI giả lập | 409 đúng nội dung, không phát cookie, hàng cũ giữ nguyên. TESTER kiểm thông báo tại 390, 768 và 1440 px |
| AC-04 | Đạt trong kiểm thử API tại ranh giới SDK | SDK được gọi với đúng audience, lỗi SDK và claims thiếu bị từ chối. Bao phủ sai origin, form không phải JSON, tài khoản khóa và route nội bộ. Các ca từ chối token được mô phỏng |
| AC-05 | Đã kiểm Google thật trên desktop, còn giới hạn | Đăng nhập, hủy và mở lại bộ chọn Google thật hoạt động trên Chrome desktop. Kiểm thử mô phỏng bao phủ lỗi và các kích thước 390, 768, 1440 px. Chưa kiểm focus và vùng chạm của nút chính thức trên mobile/tablet |
| AC-06 | Đạt trong kiểm thử tự động | Hai lần migration trên schema thử giữ hàng cũ. Bộ hồi quy kiểm đăng nhập mật khẩu, cookie, đăng xuất, `/me` và cổng nội bộ |

- Backend `npm --prefix BE test` đạt 234/234 trên MySQL tạm ở loopback. MySQL có sẵn của máy dùng cổng 3307 và từ chối kết nối theo cấu hình repo, nên lần chạy đầu trên cấu hình đó không thực hiện được các ca phụ thuộc DB.
- Frontend `npm --prefix FE/my-app test` đạt 55/55. Lint và build đạt, build cảnh báo kích thước chunk. `git diff --check`, `git diff --cached --check` và `node --check` trên file backend sửa/thêm đạt.
- TESTER phát hiện cảnh báo ResizeObserver khi mock nút. Hook chuyển phần render sang animation frame và hủy frame khi đóng modal. Kiểm lại ở ba chiều rộng không còn cảnh báo trong console trình duyệt và log Vite.
- Kiểm thủ công khi cấu hình được cấp. Mở hộp thoại, đăng nhập bằng một email mới rồi đăng xuất. Đăng nhập lại với cùng tài khoản để xác nhận ID không đổi. Thử email đã thuộc tài khoản TechStore và kiểm thông báo vẫn nằm trong hộp thoại.
- WORKER (`gpt-6.2-sol`) triển khai và sửa lỗi giao diện phát hiện trong lúc kiểm thử. TESTER (`gpt-6.1-terra`) kiểm lại bản sửa và không ghi nhận lỗi còn mở trong phạm vi đã kiểm. ORCHESTRATOR chạy lại bộ backend và frontend, đối chiếu các kết quả theo từng AC. [Báo cáo kiểm thử độc lập](../code-reviews/2026-12-24-dang-nhap-google-code-review.md)
- Giới hạn nghiệm thu còn lại là kiểm focus và vùng chạm của nút Google chính thức trên mobile/tablet. Ca email trùng đã được kiểm qua API và UI mô phỏng. Migration mới chỉ được chạy trên dữ liệu kiểm thử.

### Kiểm thử localhost ngày 26/12/2026

- Đã cấu hình Web Client ID trong hai tệp môi trường cục bộ được Git bỏ qua. Cổng 5173 đang được một worktree khác sử dụng trên localhost, nên phiên Chrome kiểm thử chạy tại `http://localhost:5174`, với backend và MySQL thử nghiệm cô lập.
- Google Cloud xác nhận đã lưu thêm `http://localhost:5174` vào JavaScript origins sau khi lần đầu bị `origin_mismatch`. Sau khi người dùng xác nhận trên Google, DB thử nghiệm có đúng một tài khoản Google hoạt động với quyền `customer`. Chrome hiển thị Trang cá nhân và giữ phiên sau khi tải lại.
- Đã dùng **Sign Out**, xác nhận trạng thái khách rồi đăng nhập Google thật bằng email của tài khoản gốc. Hồ sơ hiển thị đúng email và DB giữ ID `1`. Số bản ghi trước và sau lần thử đúng tài khoản đều là hai, với hai định danh Google riêng biệt. Bản ghi ID `2` được tạo khi lần thử đầu tiên chọn nhầm một tài khoản Google khác có cùng tên hiển thị.
- Ca hủy Google thật. Từ trạng thái khách trên Chrome desktop, bấm **Cancel** trong bộ chọn tài khoản Google. Bộ chọn đóng, hộp thoại TechStore vẫn mở và khách có thể mở lại bộ chọn. Hủy lần hai rồi tải lại trang vẫn thấy nút Đăng nhập. MySQL thử nghiệm giữ đúng hai tài khoản, ID `1` và `2`, trước và sau ca hủy.
- Khi bật cấu hình Google, suite mật khẩu phát hiện cleanup gọi `cancelAnimationFrame` khi chưa có frame. `useGoogleLogin` chỉ hủy frame đã đặt lịch và xóa tham chiếu khi callback chạy. Kiểm lại 55/55 frontend, 234/234 backend, lint và build đạt. Build vẫn cảnh báo kích thước chunk.
