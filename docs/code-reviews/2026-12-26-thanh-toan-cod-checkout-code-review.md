# Review độc lập · Checkout COD

Ngày tạo 26/12/2026 · Mốc 2 · Baseline `2b4e202a829f98d9acaba75f56651159be70eae9` · Worktree `refactor/restfull-api`

**Kết luận Đạt.** Standards 0 findings. Spec 0 findings. Hai lượt đọc độc lập đối chiếu yêu cầu đã duyệt, kế hoạch, source, test và diff ba tệp đích. Kiểm chứng MySQL và Chrome do phiên triển khai thực hiện.

[Plan](../task-plans/2026-12-05-thanh-toan-cod-checkout-plan.md) · [Guide và kết quả kiểm thử](../code-changes/2026-12-26-dong-bo-api-change-log.md#mốc-2--checkout-cod)

## Standards

- Validator chạy trước controller, danh sách phương thức khớp enum và dùng dạng lỗi hiện có. [orderValidators.js](../../BE/src/validators/orderValidators.js#L43)
- UI giữ radio, nhãn, trạng thái chọn và focus của COD. [PaymentMethodSelector.jsx](../../FE/my-app/src/components/client/checkout/PaymentMethodSelector.jsx#L3)
- Test dùng helper HTTP và schema cô lập sẵn có, kiểm giỏ, đơn và tồn kho. [codebaseOptimization.test.js](../../BE/tests/codebaseOptimization.test.js#L451)

## Spec

| AC | Nhận xét độc lập | Kiểm chứng từ phiên triển khai |
| --- | --- | --- |
| AC-012-01 | Chỉ còn COD. Hook mặc định và gửi COD. | Chrome ba viewport theo plan, Tab/Enter gửi đơn 201. |
| AC-012-02 | Validator từ chối bank. Test kiểm 400, dữ liệu giữ nguyên và COD khi bỏ trường. | Tái hiện 500 trước sửa và xác nhận 400 sau sửa trên MySQL. |
| AC-012-03 | Test bao COD gửi rõ, VNPay và MoMo, mỗi phương thức trả 201. | BE 244/244, FE 63/63, lint và build đạt. |

Không thấy caller app hoặc Postman nào khác gửi `bank`. Hai phiên review đọc `git diff HEAD --` cho ba tệp trong phạm vi. Kiểm `git diff --check` và `node --check` hai tệp BE đạt. Chưa kiểm production.
