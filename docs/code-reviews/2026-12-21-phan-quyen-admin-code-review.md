# Code review độc lập — Phân quyền Admin, M2

Ngày tạo: 2026-12-21. Plan: `docs/task-plans/2026-12-20-phan-quyen-admin-plan.md`; Guide: `docs/code-changes/2026-12-20-phan-quyen-admin-change-log.md`. Worktree `feat-phan-quyen-admin`, HEAD `1a4dd91f3982ab3387b42896083b2ccad81ddae7`; diff gồm thay đổi chưa commit và file mới. `package-lock.json` đã thay đổi trước mốc theo plan.

## Findings và kết luận

Không còn finding mở theo kết quả QA độc lập trước đó. Hai vấn đề thông báo OTP ở FE đã được sửa và kiểm lại theo bàn giao QA; báo cáo này không coi việc kiểm lại đó là do người viết chạy. Kết luận: **Đạt trong phạm vi bằng chứng môi trường thử, chờ người dùng nghiệm thu**. SMTP và migration trên môi trường triển khai chưa được kiểm.

## Standards

QA trước đã kiểm source, diff và hành vi tích hợp. Lượt hoàn tất báo cáo này đối chiếu lại plan, Guide, thống kê diff, dịch vụ phê duyệt, middleware quyền đơn và hook đăng ký. Dịch vụ phê duyệt dùng giao dịch và khóa hồ sơ; middleware đọc lại quyền; hook phân biệt lỗi OTP và hủy request. Không phát hiện thêm vấn đề trong phần đọc lại. Đây là kiểm tra bổ sung có giới hạn, không tuyên bố tự đọc lại toàn bộ diff hoặc chạy lại bộ test.

## Spec và bằng chứng

| AC | Kết quả QA trước và bằng chứng được bàn giao |
| --- | --- |
| AC-01 | Test BE trên MySQL cô lập bao phủ mã sai, hết hạn, đã dùng, sai mục đích, cạnh tranh và rollback; Chrome kiểm đăng ký, mã sai và thử lại. |
| AC-02 | Test HTTP bao phủ quyền Admin, trường dữ liệu và cạnh tranh phê duyệt; Chrome xác nhận đăng nhập chờ 403 và phê duyệt Staff, Shipper. |
| AC-03 | Test HTTP bao phủ quyền Staff cũ/mới và Shipper; Chrome kiểm Staff đọc đơn 200, thu hồi qua API cũ trong cùng phiên rồi đọc đơn 403 trong khi `/me` 200; catalog, pending và dev-preview trả 403; Shipper vào `/shipper`. |
| AC-07 | Chrome 390×844, 820×1180 và 1440×900: form và phê duyệt, focus/bàn phím, vùng chạm tối thiểu 44 px, không tràn ngang. Test FE bao phủ gửi lặp và phản hồi cũ. |

QA trước báo BE 234/234, FE 59/59, lint và build FE đạt, `node --check` cho 24 file BE đạt; build cảnh báo chunk lớn hơn 500 kB. Lượt này chạy `git diff --check` thành công. Các số liệu trước được ghi theo bàn giao, không chạy lại trong lượt hoàn tất báo cáo. Kiểm tra cơ sở dữ liệu ứng dụng chỉ đọc được thực hiện riêng; kết quả không thuộc bằng chứng báo cáo này.

Không sửa source trong lượt hoàn tất báo cáo. Chưa kiểm SMTP thực tế hoặc chạy migration trên môi trường triển khai; cần đối chiếu kết quả kiểm tra DB riêng trước quyết định phát hành.

## M3

**Kết luận: Đạt trong phạm vi bằng chứng, chờ người dùng nghiệm thu.** Finding Medium đã được sửa và kiểm lại. Review độc lập ngày 2026-12-21 đối chiếu plan M3 và snapshot worktree trước M3 tại `techstore-m3-baseline-5e64cf72b8d0438792b6f254c4888eee/files`; HEAD `1a4dd91f3982ab3387b42896083b2ccad81ddae7` không chứa toàn bộ baseline M2. Đã đọc các phần thay đổi còn lại trong `m3-resume-final.diff`; kiểm trình duyệt và bộ test đầy đủ do agent chính thực hiện riêng.

### Finding đã sửa — Medium: sự kiện thu hồi quyền có thể bị bỏ qua

`FE/my-app/src/contexts/authContext.jsx:39` (`refreshMe`), dòng 40 và 90–99: nếu lượt đọc `/me` nền đã lấy quyền cũ nhưng phản hồi đang chờ, Admin thu hồi quyền và yêu cầu tác vụ trả `STAFF_TASK_FORBIDDEN`, listener gọi refresh nền nhưng bị bỏ qua vì request trước còn chạy. Phản hồi cũ sau đó cập nhật state quyền cũ; menu và trang có thể còn hiển thị đến lần đồng bộ khác. Server vẫn kiểm quyền mới và từ chối thao tác; AC-04 yêu cầu giao diện cập nhật sau thu hồi. Cần bảo đảm sự kiện từ 403 kích hoạt một lượt đọc mới sau request đang chạy hoặc thay thế request cũ; thêm test điều khiển thứ tự hai phản hồi.

**Kiểm lại:** sự kiện 403 thay lượt đọc nền đang chờ, hủy controller cũ và bỏ qua kết quả cũ. Test điều khiển phản hồi cũ đến sau khi 403 đã kích hoạt lượt đọc mới xác nhận chuyển về trang không có vai trò. Chạy độc lập `node --test tests/internalAccess.test.mjs tests/deliveryAccess.test.mjs` tại `FE/my-app`: 8/8 đạt. Lượt đọc foreground đang chạy vẫn không bị thay thế; test này chỉ xác nhận race của lượt đọc nền được báo ở trên.

### Standards

Guard đọc quyền hiện hành trước thao tác và trước upload; validator kiểm danh sách vai trò và trùng lặp; cập nhật quyền dùng transaction. Không phát hiện thêm vi phạm standards có bằng chứng khi đối chiếu các phần diff cuối. Hai nhánh phụ Standards và Spec chỉ kiểm một phần diff; lượt tổng hợp này đọc bổ sung các phần còn lại.

### Spec và bằng chứng

| AC | Đánh giá |
| --- | --- |
| AC-04 | Race đồng bộ phiên nền đã sửa và test lại đạt. Agent chính kiểm Chrome tám vai trò, menu tương ứng, URL bị cấm chuyển về Đơn hàng, lưu quyền rỗng và tải lại cùng phiên vẫn đăng nhập. HTTP trước đó kiểm tổ hợp, quyền phụ thuộc và thu hồi. |
| AC-07 | Theo bàn giao agent chính: Chrome 390×844, 820×1180 và 1440×900 kiểm duyệt hai vai trò, bắt buộc chọn ít nhất một, focus H3, thông báo, không tràn ngang, vùng chạm 44 px, Space/Tab và drawer mobile/tablet. |

Trước khi khởi động lại, Tester báo bốn bộ BE 182/182 trên MySQL cô lập cổng 33316; HTTP kiểm tám vai trò, tổ hợp, thu hồi cùng cookie, phụ thuộc đọc và hủy đơn. Sau sửa, người review chạy FE tập trung 8/8 và `git diff --check` đạt; agent chính báo chạy mới BE 237/237 trên MySQL 8.0.46 cô lập, FE 62/62, lint và build đạt. Các kết quả và Chrome của agent chính là bằng chứng bàn giao, không phải do người review tự chạy. Chưa áp dụng migration trên `pj26` trong lượt review này.
