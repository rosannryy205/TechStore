# Code review độc lập — Tách xác thực Admin và Customer (M1) & Logo cửa hàng/quản trị

Ngày tạo: 2026-12-16 | Mốc: M1 (+ chỉnh UI logo trong cùng worktree) | Baseline: `751e878b732bd93c32c2b94a1b60c8bd18b94489` | Worktree: `TechStore/UI-auth_admin`, nhánh `UI/auth_admin`

Tài liệu đối chiếu:
- [Phỏng vấn yêu cầu](../interviews/2026-12-14-tach-xac-thuc-admin-customer-interview.md)
- [Kế hoạch triển khai](../task-plans/2026-12-14-tach-xac-thuc-admin-customer-plan.md)
- [Code Review Guide M1](../code-changes/2026-12-14-tach-xac-thuc-admin-customer-change-log.md)
- [Code Review Guide Logo](../code-changes/2026-12-14-logo-cua-hang-va-quan-tri-change-log.md)

Phạm vi diff: toàn bộ thay đổi chưa commit trong working tree (`git diff HEAD`) và các file untracked so với `751e878b732bd93c32c2b94a1b60c8bd18b94489`.

## Findings (ưu tiên theo mức độ)

Không có finding **Blocker** hoặc **High**. Không phát hiện lỗi bypass xác thực/phân quyền hay rò rỉ phiên giữa cổng nội bộ và cửa hàng trong phạm vi M1.

### Medium

1. **Standards — Dùng `font-medium` (weight 500) và thiếu cỡ chữ `17px` trên nút chính của cổng nội bộ**
   - Vị trí: `FE/my-app/src/components/admin/auth/internalAuthLayout.jsx:ACTION_CLASS:6`, `FE/my-app/src/pages/admin/internalLogin.jsx:InternalLogin:24,28`, `FE/my-app/src/pages/admin/internalRegisterPreview.jsx:InternalRegisterPreview:19,24,28`.
   - Điều kiện tái hiện: mở `/admin/login` hoặc `/admin/register` (dev).
   - Thực tế vs Mong đợi: `ACTION_CLASS` và `<label>` dùng `font-medium` (weight 500) và `ACTION_CLASS` chưa đặt `17px`. Theo `AGENTS.md` §3.6 và `DESIGN.md` (Typography → Principles & `button-primary`), weight 500 bị cấm rõ ràng (*"Weight 500 is deliberately absent. The ladder is 300 / 400 / 600 / 700"*), `button-primary` dùng `17px / 400` (`typography.body`), còn nhãn nhấn mạnh `14px` dùng `600` (`caption-strong`).
   - Ảnh hưởng: sai thang typographic của `DESIGN.md` trên form auth nội bộ mới.
   - Đề xuất sửa: đổi `ACTION_CLASS` sang `font-normal text-[17px] leading-[1.47] tracking-[-0.374px]` và các `<label>` sang `font-semibold tracking-[-0.224px]`.

2. **Standards — `loginService` chưa kiểm tra `Array.isArray(allowedRoles)` theo hướng fail-closed**
   - Vị trí: `BE/src/services/client/authService.js:loginService:21,44`.
   - Điều kiện tái hiện: gọi `loginService({ email, password })` từ caller mới hoặc test mà thiếu/sai kiểu `allowedRoles`.
   - Thực tế vs Mong đợi: `allowedRoles.includes(user.role)` sẽ ném `TypeError` (HTTP 500) thay vì từ chối an toàn theo `AGENTS.md` §3.2 và §3.7.
   - Ảnh hưởng: dễ gây 500 ngoài ý muốn khi M2 hoặc service khác tái sử dụng `loginService`.
   - Đề xuất sửa: kiểm tra `!Array.isArray(allowedRoles) || !allowedRoles.includes(user.role)` trước khi cho qua.

3. **Standards — `useInternalLogin` chưa có fallback message khi lỗi từ API/mạng thiếu `.message`**
   - Vị trí: `FE/my-app/src/hooks/admin/useInternalLogin.js:useInternalLogin:19`.
   - Điều kiện tái hiện: promise reject không có trường `message` hoặc `message` rỗng (khác HTTP 401).
   - Thực tế vs Mong đợi: `setError(failure.status === 401 ? "Email hoặc mật khẩu không đúng." : failure.message)` để `error` là `undefined`/`""`, làm `<InlineAlert>` trong `InternalLogin` không hiển thị theo `AGENTS.md` §3.7.
   - Ảnh hưởng: người dùng không thấy thông báo lỗi khi gặp lỗi bất thường từ trình duyệt/response.
   - Đề xuất sửa: bổ sung fallback `failure?.message || "Đăng nhập thất bại. Vui lòng thử lại."`.

### Low

4. **Standards — `InternalAuthLayout` chưa khai báo font stack `SF Pro Text` / `SF Pro Display` của `DESIGN.md`**
   - Vị trí: `FE/my-app/src/components/admin/auth/internalAuthLayout.jsx:InternalAuthLayout:8-24`.
   - Thực tế vs Mong đợi: khác với `techStoreBrand.jsx:1` và `footerAdmin.jsx:9`, container của `InternalAuthLayout` chưa áp dụng `SF Pro Text` / `SF Pro Display` nên rơi về font mặc định của app/trình duyệt.

5. **Standards — `useCustomerAuth` tạo object mới mỗi lần render**
   - Vị trí: `FE/my-app/src/contexts/authContext.jsx:useCustomerAuth:108-112`.
   - Thực tế vs Mong đợi: `useAuth` memoize `value`, còn `useCustomerAuth` trả `{ ...auth, user, isAuthenticated }` mới mỗi render. Hiện các hook gọi đều destructure nên chưa lỗi, nhưng nên memoize hoặc trả thẳng `auth` khi `auth.user?.role === "customer"` để tránh re-trigger effect nếu caller dùng cả object làm dependency.

6. **Standards (Docs) — Ghi nhầm tên branch vào mục `Worktree:`**
   - Vị trí: `docs/code-changes/2026-12-14-logo-cua-hang-va-quan-tri-change-log.md:3`.
   - Thực tế: ghi `Worktree: UI/auth_admin` thay vì `TechStore/UI-auth_admin` (như ở change log M1).

## Standards

- **Tuân thủ kiến trúc & quy chuẩn (`AGENTS.md` §2–§4):**
  - Backend giữ đúng luồng `Route → Validator → Controller → Service → Model`: `BE/src/routes/admin/authRoutes.js` gắn `loginLimiter`, `loginRules`, `handleValidationErrors` trước `internalLoginController`; `requireShoppingAccount` tách riêng thành middleware dùng chung trên các route khách hàng; dùng arrow function + `module.exports` ở cuối file đúng §3.2.
  - Frontend tách đúng tầng Page (`internalLogin.jsx`, `internalRegisterPreview.jsx`) → Hook (`useInternalLogin.js`) → Service (`admin/authService.js` qua `httpClient.js`) → Layout/Brand component (`internalAuthLayout.jsx`, `techStoreBrand.jsx`). Tất cả điểm gọi phía cửa hàng (`header.jsx`, `useCart.js`, `useCheckout.js`, `useProductDetail.js`, `useUserProfile.js`, `orderSuccess.jsx`, `productDetail.jsx`) đều chuyển sang `useCustomerAuth`.
  - **Baseline smells (judgement calls):**
    - *Divergent Change / Layer Crossing:* `BE/src/routes/admin/authRoutes.js:2` import `internalLoginController` từ `BE/src/controllers/client/authController.js:30`. Chấp nhận được ở M1 vì dùng chung logic đăng nhập, nhưng sang M2 (khi thêm OTP/đăng ký nội bộ) nên tách controller admin hoặc helper dùng chung.
    - *Duplicated Code:* `FE/my-app/src/components/admin/auth/internalAuthLayout.jsx:4-6` lặp lại chuỗi class Tailwind cho input/pill button thay vì gom preset UI dùng chung trong `FE/my-app/src/`.
- **Chất lượng test (trục Standards):**
  - `BE/tests/accountStatusAuth.test.js:183-216` và `BE/tests/orderStatusApproval.test.js:99` kiểm tra chặt `status`, `code`, `Set-Cookie: null`, phiên `/api/auth/me` và cả 9 endpoint mua hàng trả `403 FORBIDDEN` (không nới lỏng assertion; tăng `LOGIN_RATE_LIMIT_MAX` từ 20 lên 40 ở line 11 để đủ chạy ma trận).
  - Thiếu test tự động mới ở `FE/my-app/tests/` cho `InternalLogin`, `useInternalLogin`, `useCustomerAuth` che phiên nội bộ ở cửa hàng và `TechStoreBrand`/`TechStoreAdminBrand` (mới kiểm tra qua Playwright/Chrome thủ công theo change log).

## Spec

Đối chiếu theo [Kế hoạch M1](../task-plans/2026-12-14-tach-xac-thuc-admin-customer-plan.md), [Phỏng vấn](../interviews/2026-12-14-tach-xac-thuc-admin-customer-interview.md) và [Change log Logo](../code-changes/2026-12-14-logo-cua-hang-va-quan-tri-change-log.md):

| Hạng mục / AC | Đánh giá | Chi tiết & Bằng chứng |
| --- | --- | --- |
| `AC-01` (Cổng đăng nhập theo vai trò, 403 sai cổng không cấp cookie, điều hướng Admin/Staff/Shipper) | Đạt về logic; thiếu 2 case test BE phụ | `createLoginController` (`BE/src/controllers/client/authController.js:13-30`) và `loginService` (`BE/src/services/client/authService.js:43-49`) kiểm mật khẩu, `assertActiveAccount` rồi mới kiểm `allowedRoles`, trả `403 LOGIN_ROLE_FORBIDDEN` và không gọi `res.cookie`. `adminAuthService.login` tắt `notifySessionRejection` nên `401` không xóa phiên Customer đang có. **Ghi chú test:** `accountStatusAuth.test.js:172-181` chỉ thử tài khoản khóa trên `/api/auth/login` (chưa thử khóa `admin`/`staff`/`shipper` hoặc sai mật khẩu `401` trực tiếp trên `/api/admin/auth/login`). |
| `AC-02` (Phiên nội bộ xem trang công khai như khách; API mua hàng chỉ nhận Customer) | Đạt | `requireShoppingAccount` (`BE/src/middleware/requireShoppingAccount.js:1-10`) chặn `!== "customer"` tại `/api/cart/*`, `/api/orders` (`POST`, `GET`, `GET /my-orders`, `PUT /:id/cancel`), `/api/users/profile` (`PUT`), `/api/reviews` (`POST /`, `POST /:id/like`). `useCustomerAuth` (`authContext.jsx:108-112`) ẩn phiên nội bộ ở toàn bộ hook/page mua hàng. `shipper` giữ nguyên `/api/shipper/orders` và điều hướng `/shipper`. |
| `Mẫu form M1` (`InternalRegisterPreview`) | Đạt theo phạm vi preview dev (một phần so với plan mục 3) | `FE/my-app/src/pages/admin/internalRegisterPreview.jsx:12-39` có đủ 6 trường (`name`, `phone`, `address`, `email`, `password` dùng `PasswordInput`, `code`) và nút gửi mã/đăng ký ở trạng thái `disabled`, giới hạn trong `import.meta.env.DEV` (`App.jsx:32,83`). Chưa có `InlineAlert` / trạng thái cooldown đếm ngược vì phần gửi OTP & lưu hồ sơ thuộc M2. |
| Logo `AC-01` & `AC-02` | Đạt trong phạm vi file đã liệt kê; lưu ý `shipperPreviewHeader` | `techStoreBrand.jsx` tách rõ `TechStoreBrand` (chữ T xanh trên nền sáng) và `TechStoreAdminBrand`/`TechStoreAdminMark` (lưới nền đen than + chữ Admin), áp dụng vào `header.jsx`, `headerAdmin.jsx`, `footerAdmin.jsx`, `internalAuthLayout.jsx`. **Lưu ý ngoài danh sách file đã sửa:** `FE/my-app/src/components/admin/shipper/shipperPreviewHeader.jsx:40-53` (dùng cho `/shipper` và `/shipper-preview`) vẫn giữ biểu tượng tia sét cũ; `InternalAuthLayout` (`internalAuthLayout.jsx:12`) đặt `<TechStoreAdminBrand />` dạng tĩnh (không bọc `<Link>`) và có link `Về cửa hàng`. |
| Phạm vi ngoài kế hoạch | Không rò rỉ M2/M3 | Không có code nghiệp vụ M2/M3. `GLOSSARY.md` và `postman/` có cập nhật tương ứng; `package-lock.json` có diff tồn trước task như đã ghi trong plan. |

## Kiểm chứng đã chạy trực tiếp khi review

| Lệnh | Kết quả | Ghi chú |
| --- | --- | --- |
| `git diff --check` | Đạt (exit 0) | Không lỗi khoảng trắng/conflict marker. |
| `node --check` trên 8 file BE sửa/thêm | Đạt (exit 0) | Hợp lệ cú pháp CommonJS. |
| `FE/my-app`: `npm run lint` | Đạt (exit 0) | `eslint .` báo 0 lỗi. |
| `FE/my-app`: `npm run build` | Đạt (exit 0) | `vite build` thành công (còn cảnh báo chunk > 500 kB có từ trước). |
| `FE/my-app`: `npm test` | Đạt (49/49 pass) | Chưa có test tự động riêng cho `InternalLogin`, `useInternalLogin`, `useCustomerAuth` che phiên nội bộ. |
| `BE`: `npm test` | Thất bại do môi trường (exit 1) | `SequelizeConnectionRefusedError` (`ECONNREFUSED`) vì không có MySQL cấu hình đang chạy trong workspace; do đó chưa xác thực trực tiếp lại suite BE 225/225 trong lượt review này. |

## Kết luận

- **Trạng thái:** **Cần sửa** 3 điểm **Medium** ở trục Standards (`font-medium` weight 500 + thiếu `17px` trong `DESIGN.md`, guard `Array.isArray(allowedRoles)` ở `loginService`, và fallback thông báo lỗi ở `useInternalLogin`), đồng thời cân nhắc bổ sung test tự động FE cho luồng cổng nội bộ và `useCustomerAuth`, cùng case `401`/khóa tài khoản trên `/api/admin/auth/login` trong `BE/tests/accountStatusAuth.test.js`.
- **Giới hạn:** Chưa chạy lại được `BE npm test` trên workspace do thiếu MySQL đang chạy (`ECONNREFUSED`), và chưa chạy kiểm thử trình duyệt Chrome trực tiếp trong phiên review này.
- **Thẩm quyền:** Review độc lập không sửa source; quyết định sửa trước khi chốt M1 hoặc gộp vào mốc sửa tiếp theo thuộc về người dùng.
