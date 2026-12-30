# Code review độc lập — Đăng nhập Google
Ngày tạo: 24/12/2026 | Baseline: e0342877b147a3bbbf431ef72ea51373c4334ca5 | Worktree: feat/login-google
Plan: docs/task-plans/2026-12-24-dang-nhap-google-plan.md | Guide: docs/code-changes/2026-12-24-dang-nhap-google-change-log.md

## Findings
Chưa phát hiện lỗi xác định được trong phạm vi đã kiểm tra. Đây không phải xác nhận mọi tiêu chí đã đạt: kiểm thử trình duyệt và Google thật còn thiếu.

## Standards
Luồng đã xem giữ các tầng route, validator, controller, service; HTTP frontend dùng httpClient hiện có. `BE/src/services/client/authService.js:94` và `:109` tắt SQL logging tại các thao tác chứa định danh; serializer không trả `google_sub` theo kiểm thử. Migration `BE/src/migrations/addGoogleSignIn.js:6` kiểm tra index và có thể chạy lại trên fixture. Không phát hiện vi phạm tiêu chuẩn rõ ràng trong phần đã xem. Đọc skill code-review và áp dụng hai trục Standards/Spec trong cùng phiên reviewer độc lập; không gọi thêm agent.

## Spec
- AC-01: Đạt trong môi trường mô phỏng SDK: tạo customer, cookie HttpOnly và `/me` qua `BE/tests/googleSignIn.test.js`, bài concurrent Google requests. Chưa kiểm token Google thực.
- AC-02: Đạt trên fixture cho hai yêu cầu đồng thời, cùng ID và đổi email giữ hồ sơ cũ.
- AC-03: Backend đạt với email trùng, HTTP 409, không cookie, không thay đổi `google_sub`; callback giả lập hiển thị thông báo tại ba viewport.
- AC-04: Một phần: nguồn, JSON, payload thiếu, SDK từ chối, tài khoản khóa và route nội bộ được kiểm; các token hết hạn/sai audience thực được mô phỏng bằng lỗi SDK, chưa kiểm xác minh với Google thực.
- AC-05: Một phần: Chrome headless qua CDP, viewport 390×844, 768×1024, 1440×900: callback GIS và HTTP giả lập cho 409 hiển thị đúng thông báo; thành công đóng hộp thoại, về `/`, tài khoản fixture hiện trong nội dung ở mobile/tablet. Nút giả nhận focus, đóng hộp thoại không gọi callback rồi mở lại có nút, document không tràn ngang. Nút giả đo 240×40 px, không đại diện vùng chạm hay focus của nút Google thật; desktop tên fixture không hiện trong text trang nên chưa xác minh header desktop. Chưa kiểm hủy popup Google thực. CUA báo `Browsers: Error: The browser access host is unavailable`, đã dùng Chrome dự phòng. Không có Google Client ID/tài khoản thử thực.
- AC-06: Migration hai lần và giữ tài khoản cũ, `/me`, logout và đăng nhập mật khẩu tài khoản không có mật khẩu đã kiểm trên fixture. Bộ backend đầy đủ kiểm thêm đăng nhập mật khẩu thành công và vai trò cổng nội bộ.

## Phạm vi và bằng chứng
Đã đối chiếu diff tracked, các file source/test mới, interview và plan; `package-lock.json` ở root là thay đổi có trước theo plan. Logic chính: `BE/src/validators/authValidators.js:33` kiểm origin và JSON; `BE/src/services/client/authService.js:68` xác minh credential và giải quyết trùng; `FE/my-app/src/hooks/client/useGoogleLogin.js:35` xử lý callback và cleanup; `FE/my-app/src/auth/login.jsx:34` refresh phiên và điều hướng. Chưa đánh giá độc lập từng thay đổi tài liệu nhị phân README hoặc mọi tương tác UI.

## Kiểm tra và kết luận
- `node --test tests/googleSignIn.test.js` với MySQL fixture `127.0.0.1:13307`: 7/7 pass; test tạo và dọn schema riêng.
- `npm run lint` và `npm run build` tại FE: pass; build cảnh báo chunk > 500 kB.
- `node --check` cho các JS backend thay đổi và test: pass. `git diff --check`, `git diff --cached --check`: pass.
- `npm test` tại BE với MySQL loopback fixture: 234/234 pass, bao gồm đăng nhập mật khẩu và cổng nội bộ.
- Chrome headless với Vite cổng 5179, Google SDK và HTTP giả lập: kiểm callback thành công/lỗi và đóng/mở tại ba viewport; không kiểm nút Google thật. Kiểm tràn bằng `document.documentElement.scrollWidth > innerWidth`. Sau sửa ResizeObserver của worker, không thấy cảnh báo lặp lại trong lần chạy giả lập.
- Chất lượng test: có fixture DB và HTTP thật, nhưng `verifyIdToken` được mock nên không chứng minh xác minh Google thật; không có test tự động UI.
- Kết luận: **Chưa đủ bằng chứng nghiệm thu** do AC-05 và các giới hạn nêu trên chưa kiểm. Không có review song song khác; báo cáo này do reviewer độc lập so với worker thực hiện.


