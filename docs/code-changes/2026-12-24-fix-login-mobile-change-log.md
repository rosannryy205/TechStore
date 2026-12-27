# Code Review Guide — Fix login mobile trên iOS
Ngày tạo: 2026-12-24 | Mốc: Mốc 1 (Same-origin rewrite + xử lý lỗi phiên sau login) | Plan: Đã duyệt trong chat | Baseline: `e0342877b147a3bbbf431ef72ea51373c4334ca5` (pre-existing dirty: `M package-lock.json`) | Worktree: `fix-login-mobile`
Trạng thái: Đã triển khai; Chờ người dùng nghiệm thu

## 1. Điều cần biết trước khi duyệt
- **Kết quả:** Đã cấu hình Vercel rewrite same-origin cho `/api/*` và `/uploads/*` về `https://api.techstorevn.click`, cập nhật `API_BASE_URL` mặc định sang same-origin (`""`) trong production, và sửa luồng `Login` để kiểm tra kết quả `refreshMe()` trước khi đóng modal thay vì im lặng bỏ qua khi cookie phiên bị chặn.
- **Chưa kiểm chứng / rủi ro quan trọng:**
  - Chưa test trực tiếp trên thiết bị iOS thật vì bản sửa chưa được deploy lên Vercel.
  - **Bắt buộc trên Vercel Dashboard:** Nếu đang cấu hình biến môi trường `VITE_API_URL=https://api.techstorevn.click`, cần **xóa hoặc để trống `VITE_API_URL`** rồi redeploy để bundle production gọi `/api/...` same-origin.
- **Quyết định còn cần duyệt và tác động ngoài phạm vi:** Không có thay đổi ngoài phạm vi; chưa tự ý commit/push/deploy.

## 2. Nghiệp vụ trước và sau
| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| Gọi API từ `techstorevn.click` (production) | Gọi thẳng `https://api.techstorevn.click/api/...` (khác host/CNAME, dễ bị iOS WebKit ITP chặn cookie `SameSite=None`) | Gọi `/api/...` same-origin qua Vercel rewrite tới Railway | AC-01 |
| Sau khi `POST /api/auth/login` trả `200` nhưng `/api/auth/me` lỗi `401` | Đóng modal im lặng, không báo lỗi, menu mobile vẫn giữ `"Đăng nhập / Đăng ký"` | Giữ modal mở và hiển thị `InlineAlert` báo không thể xác thực phiên đăng nhập | AC-02 |

## 3. Luồng xử lý

- Sau PR #31, nếu POST login trả 2xx sai định dạng, form đọc lại `/me` vì trình duyệt có thể đã nhận cookie. Modal vẫn mở và hiện lỗi. [Đồng bộ API · M4](2026-12-26-dong-bo-api-change-log.md#mốc-4--http-client-và-phiên)
- **Luồng chính:** User bấm `Login` → `Login.handleSubmit` gọi `clientAuthService.login` → `httpRequest` gửi `POST /api/auth/login` với cookie → Vercel rewrite forward tới `api.techstorevn.click` và trả cookie first-party cho `techstorevn.click` → gọi `await refreshMe()` (`GET /api/auth/me`) → nhận `sessionUser` hợp lệ → `closeModal()` → `navigate("/")` → Mobile drawer hiển thị tên user.
- **Ví dụ thành công:** Đăng nhập tài khoản customer hợp lệ trên iOS Chrome → `/api/auth/login` trả `200` → `/api/auth/me` trả `200` với `data.user` → modal đóng, mở menu mobile thấy tên user và nút `"Đăng xuất"`.
- **Ví dụ lỗi:** Trình duyệt chặn toàn bộ cookie → `/api/auth/login` trả `200` → `refreshMe()` nhận `401`, xóa phiên và kết thúc mà không trả user → `Login.handleSubmit` ném lỗi → modal giữ nguyên và hiện `InlineAlert`.

## 4. Mở code theo thứ tự này
| Ưu tiên | File:hàm:dòng | Logic và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | `FE/my-app/vercel.json:1-18` | Rewrite `/api/:path*` và `/uploads/:path*` về `https://api.techstorevn.click/...` để cookie `auth_token` thành same-origin trên `techstorevn.click`; fallback `/(.*)` → `/index.html` cho SPA | Nếu thiếu fallback SPA, F5 các route con sẽ 404 | Deploy Vercel và kiểm tra Network tab thấy request gọi `https://techstorevn.click/api/auth/login` |
| Cao | `FE/my-app/src/constants/api.js:1-4` | Dùng `import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? "" : "http://localhost:3000")` | Nếu Vercel vẫn giữ `VITE_API_URL`, bundle vẫn gọi cross-origin | Kiểm tra env trên Vercel Dashboard và build output |
| Cao | [login.jsx · handleSubmit](../../FE/my-app/src/auth/login.jsx#L26) | Đợi `const sessionUser = await refreshMe()` trước khi `closeModal()`; nếu `!sessionUser` thì throw lỗi để hiện `InlineAlert` | Đóng modal khi chưa có phiên hợp lệ | Đọc `login.jsx` và `authContext.jsx` |
| Trung bình | [authContext.jsx · refreshMe](../../FE/my-app/src/contexts/authContext.jsx#L39) | Chỉ cập nhật phiên từ phản hồi còn hiệu lực có `data.user.id` | Coi phiên thiếu dữ liệu là hợp lệ | Kiểm tra `refreshMe` trong `authContext.jsx` |

- **Câu hỏi tự review:** Nếu `VITE_API_URL` trên Vercel được để rỗng (`""`) thay vì xóa hẳn, `??` có giữ nguyên `""` không? (Có, vì `"" ?? ...` trả về `""`.)

## 5. Phạm vi thay đổi
- **Thêm mới:** `FE/my-app/vercel.json` (cấu hình rewrite same-origin + SPA fallback cho Vercel).
- **Chỉnh sửa:** `FE/my-app/src/constants/api.js`, `FE/my-app/src/auth/login.jsx`, `FE/my-app/src/contexts/authContext.jsx`, `FE/my-app/tests/authSession.test.mjs` (thêm regression test cho trường hợp `/me` 401 sau khi login `200`).
- **Thay đổi có sẵn trước task (không đụng tới):** `M package-lock.json`.
- **Module dùng chung bị ảnh hưởng:** `constants/api.js` (ảnh hưởng toàn bộ `httpClient`, service xác thực gọi từ `register.jsx` và `imageHelper.js` — đều tương thích với `""` khi có rewrite `/api/*` và `/uploads/*`).

## 6. Kiểm chứng và nghiệm thu
| AC | Đạt / Chưa đạt / Chưa kiểm chứng | Bằng chứng hoặc giới hạn |
| --- | --- | --- |
| AC-01 | Chưa kiểm chứng trên live | Đã kiểm build/lint/test local; cần deploy Vercel + bỏ `VITE_API_URL` để test trên iOS Chrome thật |
| AC-02 | Đạt | [Ca hồi quy login 200 nhưng /me 401](../../FE/my-app/tests/authSession.test.mjs#L418); `npm test` (56/56 pass) |

- **Lệnh đã chạy và kết quả thực tế:**
  - `FE/my-app`: `npm test` → pass (`56/56` tests, đã gồm test mới cho `Login` khi `/me` 401).
  - `FE/my-app`: `npm run lint` → pass (0 lỗi).
  - `FE/my-app`: `npm run build` → pass (`built in 388ms`).
  - `git diff --check` → pass (không có lỗi khoảng trắng).
- **Kiểm tra thủ công còn thiếu:** Deploy lên Vercel (sau khi xóa `VITE_API_URL` trên Vercel Dashboard) và đăng nhập thử trên iOS Chrome / Safari tại `https://techstorevn.click/`.
- **Điểm dừng:** Chờ người dùng review Code Review Guide, kiểm tra cấu hình `VITE_API_URL` trên Vercel và nghiệm thu.
