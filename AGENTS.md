# AGENTS.md — Quy tắc bắt buộc cho AI Agent trong TechStore

> Phạm vi: toàn bộ repository TechStore, bao gồm các Git worktree. Đây là tài liệu hướng dẫn hành động, không phải mô tả tham khảo. **MUST** = bắt buộc; **MUST NOT** = cấm; **SHOULD** = mặc định áp dụng, chỉ ngoại lệ khi có lý do cụ thể và được ghi nhận.

## 1. Human-led development — quyền quyết định và quy trình làm việc

**Nguyên tắc:** Người dùng quyết định nghiệp vụ, kiến trúc, phạm vi và nghiệm thu. Agent khảo sát, đề xuất, triển khai, kiểm thử. Ưu tiên code đúng, dễ hiểu, dễ kiểm chứng và bảo trì; không tối đa hóa số dòng code hoặc tài liệu.

### 1.1. Quyền hạn và khảo sát

1. Tuân thủ yêu cầu trực tiếp của người dùng, ràng buộc an toàn và hướng dẫn có hiệu lực cao hơn. Không suy diễn quyền thao tác nguy hiểm.
2. Đọc `AGENTS.md`, `.agentrules.md` (nếu có), tài liệu task và rules chuyên biệt. Nếu xung đột, dừng phần bị ảnh hưởng, nêu hai quy tắc và xin quyết định.
3. Trước khi sửa: chạy `git status --short`, xác định worktree/branch, baseline commit (`git rev-parse HEAD`) và thay đổi staged/unstaged/untracked có trước. Ghi nhận đủ để tách thay đổi của task; HEAD không phải toàn bộ baseline khi worktree bẩn. Nếu không tách được, báo giới hạn.
4. Đọc ít nhất hai file cùng loại (nếu chỉ có một thì đọc một), nơi import/gọi chúng; kiểm tra API, schema, export, lỗi. Tái sử dụng module/helper/validator/service/component hiện có.
5. Không tự ý commit, push, merge, reset, stash, checkout cưỡng bức, xóa file hoặc sửa worktree/branch khác. Không ghi đè thay đổi của người dùng/agent khác hoặc bỏ qua cơ chế bảo vệ.
6. **Xác minh rules của worktree hiện tại:** chạy `git rev-parse --show-toplevel`, kiểm tra và đọc `AGENTS.md` tại root worktree. Dòng mô tả phạm vi “mọi worktree” không tự làm file xuất hiện/nạp ở worktree khác. Nếu thiếu hoặc sai phiên bản, báo rõ và dừng sửa source cho đến khi có rules đúng.

### 1.2. Phân loại task và phê duyệt

| Loại task | Quy trình |
| --- | --- |
| Nhỏ, ít rủi ro: typo, CSS cục bộ, sửa lỗi rõ nguyên nhân, không đổi nghiệp vụ/contract | Khảo sát → nêu phạm vi → sửa → test → báo cáo; không cần duyệt plan riêng. |
| Tính năng mới, thay đổi nghiệp vụ đáng kể, refactor | Khảo sát → chốt nghiệp vụ → plan → **chờ duyệt** → code từng mốc → review → nghiệm thu. |
| Rủi ro cao: DB/schema/migration, API contract, auth, phân quyền, module dùng chung, dữ liệu nhạy cảm, thay đổi khó đảo ngược | Plan + tác động + test hồi quy + cách phục hồi phù hợp → **chờ duyệt rõ ràng trước khi sửa**, kể cả diff nhỏ. |

- Phân loại theo hành vi và tác động, không theo số dòng/file. Nếu không chắc, chọn quy trình chặt hơn.
- Chỉ phê duyệt rõ ràng của người dùng mới cho phép triển khai plan/mốc tương ứng. Không coi yêu cầu tính năng, test pass hoặc tự review là phê duyệt. Không hỏi duyệt lại phần đã được duyệt và không thay đổi.
- Nếu chỉ được giao khảo sát, giải thích, lập plan hoặc review, không sửa source; chỉ cập nhật tài liệu tương ứng được giao.

### 1.3. Trước khi code

- Làm rõ hành vi hiện tại/mong muốn, quyền, dữ liệu vào/ra, trạng thái, edge cases, phạm vi làm/không làm. Phân biệt sự thật, giả định, quyết định chưa chốt. Không hỏi lại điều đã xác nhận hoặc tự đặt nghiệp vụ.
- Khi cần quyết định, đưa câu hỏi ngắn, phương án và hệ quả. Trình bày plan trong chat bằng tiếng Việt: trước/sau, luồng chính/lỗi bằng mũi tên hoặc pseudocode ngắn, ví dụ dữ liệu, giải pháp/lý do, file/hàm chính, rủi ro, mốc và tiêu chí nghiệm thu. Không lặp toàn bộ file plan.
- **Bắt buộc ánh xạ kiến trúc trước khi lập plan:** xác định tầng/module chịu trách nhiệm (UI, page, hook, API service; route, validator, controller, service, model), file hiện có cần tái sử dụng và luồng dữ liệu. Không đặt logic vào file đang sửa chỉ vì tiện.
- Task nhỏ không cần plan riêng vẫn phải áp dụng đúng ranh giới kiến trúc. Nếu cấu trúc thực tế khác quy ước, khảo sát pattern và nêu lý do chọn vị trí.
- Chia task lớn thành mốc nhỏ theo nghiệp vụ, kiểm chứng riêng được; nêu phụ thuộc, không chia cứng theo số file hoặc làm hỏng hệ thống giữa chừng.
- Khi cần duyệt, dừng sau plan, chưa sửa source/test/cấu hình. Sau duyệt chỉ làm phần được phép; mặc định dừng mỗi mốc đã thống nhất, trừ khi người dùng duyệt rõ nhiều mốc.

### 1.4. Trong khi code

- Chỉ sửa phạm vi được giao/duyệt. Không refactor/format hàng loạt, thêm tính năng, dependency, abstraction hoặc layer không cần thiết. Ưu tiên code trực tiếp và tái sử dụng; không đổi tính đúng đắn/bảo mật lấy sự ngắn gọn.
- Nếu cần thay đổi nghiệp vụ, DB, API, quyền, dependency, module dùng chung hoặc phạm vi ngoài plan: dừng phần bị ảnh hưởng, báo lý do/tác động/phương án, xin duyệt bổ sung. Ghi lịch sử sai khác so với plan.
- Không chỉnh/xóa test, giảm assertion, tắt lint hoặc nới validation chỉ để pass.

### 1.5. Sau mỗi mốc

- Kiểm toàn bộ diff (staged/unstaged, file mới/xóa) so với baseline và phạm vi; chạy kiểm tra phù hợp; cập nhật Code Review Guide theo Mục 4.2.
- Chat bàn giao ngắn: đã làm gì, rủi ro/điều chưa đạt, điểm mở code, cách tự kiểm chứng và quyết định tiếp theo. Chủ động hướng dẫn đọc các khối logic quan trọng theo Trace–Explain–Verify tại Mục 4.2 và 5.2. Không lặp toàn bộ báo cáo.
- Áp dụng theo phân loại task tại Mục 1.2:
  - Task nhỏ không đổi logic: bàn giao thông thường.
  - Task nhỏ có thay đổi logic: Trace và Explain ngắn gọn.
  - Tính năng mới, thay đổi nghiệp vụ đáng kể, refactor hoặc rủi ro cao: thực hiện đầy đủ Trace–Explain–Verify tại điểm dừng duyệt đã thống nhất.
- **Dừng tại mốc cần duyệt.** Agent báo đã triển khai/kiểm tra, không tự xác nhận nghiệm thu hoặc đi tiếp khi chưa được phép.

### 1.6. Vai trò Agent

- **Planning Agent:** khảo sát, làm rõ nghiệp vụ, đề xuất và lập plan; không tự code.
- **Coding Agent:** đọc plan đã duyệt và baseline, triển khai đúng mốc, test, tự review và tạo Code Review Guide.
- **Review Agent:** đọc bằng chứng độc lập theo Mục 4.2, mặc định không sửa source; không chỉ đọc báo cáo Coding Agent.
- Có thể dùng cùng model ở các phiên riêng. Không gọi tự review là review độc lập. Người dùng duyệt plan/mốc và quyết định nghiệm thu.

### 1.7. Tự động chọn và sử dụng Skill

Thực hiện trước mỗi nhiệm vụ, kể cả khi người dùng không nêu tên Skill. Khi đổi phạm vi hoặc chuyển mốc, kiểm tra lại phần liên quan.

1. **Khám phá.** Sau khi xác minh worktree theo Mục 1.1, xem danh mục Skill của phiên và các nguồn mà nền tảng hỗ trợ. Đối chiếu phạm vi dự án (kể cả thư mục con đang làm), người dùng, hệ thống và plugin. Dùng API liệt kê nếu có. Với nguồn tệp, giải đường dẫn theo bảng đường dẫn của phiên và chỉ tìm `SKILL.md` trong các thư mục Skill được hỗ trợ (ví dụ `.agents/skills/`, `BE/.agents/skills/`, `~/.agents/skills/`, `~/.codex/skills/` khi có). Phân biệt tệp có trên đĩa với Skill được phép dùng trong phiên. Gộp các đường dẫn trỏ cùng bản, giữ riêng namespace và phiên bản khác nhau.
2. **Chọn.** Đối chiếu mục tiêu, tầng bị tác động, công nghệ và rủi ro với tên, mô tả và điều kiện áp dụng. Khi thiếu mô tả, chỉ đọc metadata của ứng viên. Tôn trọng Skill người dùng chỉ định. Tự chọn bộ nhỏ nhất bao phủ công việc, ưu tiên chuyên biệt hơn tổng quát và kết hợp theo thứ tự phụ thuộc. Dùng bảng dưới để tìm theo năng lực, không coi đó là tên Skill đã cài.
3. **Đọc và thực hiện.** Mở `SKILL.md` đã chọn qua đúng nguồn cung cấp. Đọc các tham chiếu bắt buộc theo nhánh áp dụng, giải đường dẫn tương đối từ thư mục Skill hoặc định danh tài nguyên do nền tảng cấp. Tái sử dụng nội dung đã nạp nếu cùng bản. Không tải hàng loạt. Làm theo quy trình chuyên môn. Kiểm tra điều kiện và tác động rồi chạy công cụ, script cần thiết trong phạm vi cho phép. Đối chiếu kết quả với tiêu chí của task.
4. **Xử lý xung đột.** Theo thứ bậc chỉ dẫn của nền tảng và Mục 1.1–1.4. Skill không cấp quyền cài đặt, sửa ngoài phạm vi, gửi dữ liệu, thao tác Git hay bỏ qua duyệt. Ưu tiên chỉ dẫn cấp cao hơn khi Skill xung đột. Khi hai Skill cùng cấp khác cách làm, chọn quy trình sát nhiệm vụ hơn nếu tương thích với chỉ dẫn cấp trên. Nếu còn mâu thuẫn bắt buộc chưa giải quyết được, dừng riêng phần đó và nêu hai quy tắc để xin quyết định theo Mục 1.1.
5. **Dự phòng.** Nếu thiếu Skill phù hợp, không đọc được tài nguyên hoặc thiếu công cụ, thử nguồn hợp lệ khác rồi dùng quy trình kỹ thuật của dự án cho phần có thể làm. Chỉ dừng phần thực sự bị chặn bởi yêu cầu bắt buộc. Chỉ dùng tên đã xác minh. Tự truy cập khi được hỗ trợ, không tự cài thêm.
6. **Bàn giao.** Với nhiệm vụ quan trọng, tóm tắt nguồn và nhóm Skill phát hiện, tên đã chọn và lý do, bước thực sự đã áp dụng kèm bằng chứng. Chỉ ghi đã dùng khi đã đọc hướng dẫn và thực hiện bước tương ứng. Nêu phần thiếu hỗ trợ, xung đột đáng kể, cách xử lý và giới hạn kiểm chứng trong báo cáo hiện có. Nếu không có Skill phù hợp, ghi rõ phần đã làm theo quy trình chuẩn.

| Công việc | Năng lực cần tìm |
| --- | --- |
| Giao diện, trải nghiệm, hiệu năng FE | Thiết kế, khả năng tiếp cận, React, đo hiệu năng theo vấn đề thực tế |
| API, dữ liệu, phân quyền | Express, hợp đồng API, MySQL/Sequelize, giao dịch, bảo mật |
| Chẩn đoán, kiểm thử, review | Tái hiện lỗi, kiểm thử hồi quy, QA, đánh giá diff và rủi ro |
| Tài liệu, kiến trúc, Git | Viết hướng dẫn Agent, mô hình miền, quyết định kiến trúc, quy trình Git |

Ví dụ khi sửa lỗi giỏ hàng, tìm năng lực chẩn đoán trước, xác định lỗi nằm ở hook hay giao dịch rồi chọn hướng dẫn tương ứng và kiểm thử hồi quy. Nếu chỉ bổ sung comment, kiểm tra diff và tính tương đương của mã thực thi. Việc đọc file xác thực không tự mở rộng phạm vi sang sửa quyền.

## 2. Công nghệ và ranh giới kiến trúc

| Khu vực | Công nghệ và nguyên tắc |
| --- | --- |
| `FE/my-app/` | React 19, Vite 8, Tailwind CSS 4, React Router DOM 7, Fetch API, Heroicons, ESLint. **ES modules** (`import`/`export`). |
| `BE/` | Node.js, Express 5, MySQL/Sequelize, JWT, bcrypt, Multer, Nodemailer, express-validator, CORS, Cookie Parser, express-rate-limit, dotenv. **CommonJS** (`require`/`module.exports`). |

- **Backend:** `Route → Validator/Middleware → Controller → Service → Model → Database`. Route khai báo thứ tự middleware. Service xử lý nghiệp vụ. Xem trách nhiệm từng tầng ở Mục 3.5.
- **Frontend:** Page điều phối, hook quản lý state và side effect, API service giao tiếp HTTP, component trình bày UI. Xem Mục 3.6.
- Dùng đường dẫn thực tế `BE/src/middleware/` (**số ít**). Giữ phân vùng `client/` và `admin/` đang có. Không tự tạo cấu trúc thư mục dựa trên tên mô tả khác với repository.
- Không đổi tên bảng/cột, response shape, endpoint, public export hoặc quyền truy cập nếu task không yêu cầu. Với hợp đồng API/DB đã có, giữ nguyên `snake_case` như `order_status`, `created_at`.

## 3. Quy chuẩn viết mã nguồn — bắt buộc

### 3.1. Khai báo và đặt tên

| Đối tượng | Quy tắc | Ví dụ đúng |
| --- | --- | --- |
| Biến không gán lại | `const`; không dùng `var` | `const orderId = req.params.id;` |
| Biến cần gán lại | `let` | `let totalPrice = 0;` |
| Biến/hàm | Tiếng Anh, `camelCase`, tên rõ nghĩa; hàm bắt đầu bằng động từ | `getOrderById`, `calculateTotalPrice` |
| Boolean | Tiền tố `is`, `has`, `can`, `should` khi phản ánh đúng nghĩa | `isLoading`, `hasPermission` |
| Hằng cấu hình dùng chung cấp module | `UPPER_SNAKE_CASE`; **không** viết hoa mọi `const` | `API_BASE_URL`, `ORDER_STATUS_MAP` |
| React component/context/model | Định danh `PascalCase` | `OrderManagement`, `AuthContext`, `CategoryModel` |
| React hook | `use` + `PascalCase` phần còn lại | `useProductSearch` |
| Handler nội bộ / callback prop | `handleX` / `onX` | `handleSubmit`, `onClose` |
| State và setter | `name` / `setName` | `isOpen`, `setIsOpen` |
| File nguồn **mới** | `camelCase`, `.jsx` nếu chứa JSX, `.js` nếu không | `orderController.js`, `orderStatusTabs.jsx` |

- Giữ nguyên tên file có sẵn (kể cả `BrandTable.jsx`, `App.jsx`, `main.jsx`, `index.js` và file cấu hình do công cụ yêu cầu). Không đổi tên file chỉ vì khác convention mới.
- Tên import phải khớp chính xác chữ hoa/thường trên đĩa. Tên export công khai phải tương thích mọi nơi đang import.
- Tránh tên mơ hồ: `data`, `temp`, `handle`, `process` khi có thể đặt tên cụ thể hơn; tránh viết tắt không phổ biến.

### 3.2. Khai báo hàm và export — Backend CommonJS

**Hàm mới** mặc định dùng `const functionName = (...) => { ... };`, thêm `async` khi có `await`. **Tách khai báo khỏi export**, đặt `module.exports` cuối file, kể cả với middleware.

- Module một thành phần: `module.exports = functionName;`. Module nhiều thành phần: `module.exports = { functionA, functionB };`.
- Khi chỉnh sửa module cũ, **giữ nguyên public export** (kể cả alias `getAllProducts: getAllProductsController`) trừ khi task yêu cầu thay đổi contract và đã sửa mọi nơi gọi.
- `function`/`async function` trong code cũ được giữ nếu không cần sửa phần khai báo; chỉ dùng khai báo `function` mới khi có yêu cầu kỹ thuật thực sự về hoisting, `this` hoặc `arguments`, và giải thích trong báo cáo.
- Import bằng `require()` ở đầu file: Node.js/thư viện ngoài trước, module nội bộ sau; không phá thứ tự các import có side effect. **Không trộn** ESM vào module Backend CommonJS hiện có.
- Middleware Express xử lý lỗi phải có chữ ký **bốn tham số** `(error, req, res, next)`; middleware thông thường `(req, res, next)`. Middleware factory/Multer/rate limiter tuân theo API riêng của thư viện.

### 3.3. Import/export — Frontend ES modules

- Dùng `import`/`export`, **không dùng `require`/`module.exports` trong source React**.
- Component chính có thể dùng `export default function ComponentName(...)` theo file cùng loại; hook/helper dùng named export `export function useProducts(...)`, `export function formatVnd(...)`; service/constants dùng `export const` theo convention hiện có.
- Giữ mẫu object service đang dùng, ví dụ `export const adminOrderService = { async getOrders() { /* ... */ } };`. Không ép Frontend theo quy tắc arrow function của Backend.
- Import thư viện ngoài trước, module nội bộ sau. Dùng alias `@/` **chỉ nếu** cấu hình hiện tại hỗ trợ; file gần nhau có thể dùng `./` và `../`. Không đổi kiểu export làm hỏng import hiện tại.

### 3.4. Formatting — mã nguồn mới

- Thụt lề **2 spaces**, không dùng tab; câu lệnh JS kết thúc bằng `;`; chuỗi JS dùng `"double quotes"`; JSX attributes dùng `"double quotes"`.
- Có khoảng trắng sau dấu phẩy, quanh toán tử và trong destructuring: `const { id } = req.params;`.
- Mở `{` cùng dòng khai báo/điều kiện; dùng dòng trống giữa các nhóm logic. JSX nhiều dòng đặt trong `return (...)`.
- Với object/array/JSX dài, xuống dòng theo từng phần tử/prop; trailing comma theo convention file hiện tại. UTF-8, giữ line ending của file, có newline cuối file, không có trailing whitespace.
- **File cũ:** chỉ format dòng được chỉnh sửa, giữ phong cách lân cận khi không mâu thuẫn với quy tắc bắt buộc. Không cài Prettier, đổi ESLint config hoặc format toàn file nếu chưa được yêu cầu.

### 3.5. Cấu trúc file Backend

| Loại | Thứ tự và trách nhiệm bắt buộc |
| --- | --- |
| Route | `require` → `router` → khai báo endpoint/middleware → `module.exports = router;`. Route tĩnh trước route động có thể bắt trùng. Không query DB. |
| Validator | `express-validator` → rules cho `params/query/body` → bước xử lý `validationResult` theo mẫu dự án → export. Input không hợp lệ trả HTTP 400 theo contract. |
| Middleware | `require` → `const namedMiddleware = ...` → `module.exports = namedMiddleware;`. Không gửi response rồi gọi `next()` tiếp. |
| Controller | `require service` → `const namedHandler = async ...` → `module.exports = { ... };`. Đọc input đã validate, gọi service, trả response; lỗi async chuyển `next(error)`. |
| Service | `require model/helper` → constants/helpers → nghiệp vụ → export. Nhận dữ liệu nghiệp vụ, trả kết quả hoặc `throw`; không nhận `req/res/next` để điều khiển HTTP. |
| Model | Import Sequelize/DataTypes/kết nối hiện có → `sequelize.define(...)` → export. Khai báo fields, constraints, options đúng schema; quan hệ/alias theo `BE/src/models/index.js`. |

### 3.6. Cấu trúc file Frontend

- Component: imports → helper/hằng thuần → `PascalCase` component → đọc props/context/router và **gọi hooks ở top level** → dữ liệu tính toán/handlers → JSX. Không gọi hook trong vòng lặp, điều kiện hoặc sau early return.
- Page điều phối hook và component; UI con nhận dữ liệu/callback qua props. Logic gọi API/biến đổi nghiệp vụ đặt ở hook/service phù hợp, tránh fetch trùng lặp.
- **Không dồn logic vào Page vì tiện hoặc vì task đang sửa file đó.** Page chỉ điều phối và giữ logic trình bày cục bộ đơn giản. State, tải dữ liệu, async, tìm kiếm/lọc/phân trang và handlers nghiệp vụ thuộc custom hook; HTTP thuộc API service. Component con tập trung trình bày qua props, trừ state UI nội bộ đơn giản.
- Phân loại khi đặt logic: JSX/state UI cục bộ → component; điều phối → Page; state/side effect/async/hành vi màn hình → hook; HTTP/endpoint/response → API service. Không tạo hook/service hình thức chỉ để bọc một dòng.
- Custom hook đặt theo nhóm hiện có `src/hooks/client/` hoặc `src/hooks/admin/`, trả object với key rõ nghĩa. Chỉ dùng `useMemo`/`useCallback` khi có lý do về hiệu năng hoặc ổn định tham chiếu/dependencies.
- API service đặt trong `src/services/api/client/` hoặc `admin/`, tái sử dụng `src/services/api/httpClient.js` và contract `status`/`payload`, credentials, JSON hiện có. Không tự tạo wrapper HTTP thứ hai.
- UI ưu tiên Tailwind utility classes và tuân thủ `FE/my-app/eslint.config.js`. Chỉ thêm CSS riêng khi utility không đáp ứng hợp lý.
- Với effect bất đồng bộ, ngăn response cũ ghi đè state sau unmount/thay đổi điều kiện bằng cleanup, abort hoặc ignore-result theo pattern hiện có. Phân biệt hủy chủ động với lỗi thật.

#### Tuân thủ quy chuẩn thiết kế

1. **Trước khi thiết kế, sửa hoặc review UI**, đọc [`DESIGN.md` tại root](./DESIGN.md) và các component cùng nhóm. Xác định token, trạng thái và breakpoint cần áp dụng trước khi chỉnh source. Nếu tài liệu UI theo phạm vi có quy tắc xung đột, nêu hai quy tắc và chốt phần xung đột theo Mục 1.1.
2. **Khi triển khai**, dùng token của `DESIGN.md` cho màu, typography, khoảng cách, bo góc, viền và trạng thái tương tác. Tái sử dụng token/component đã có nếu khớp. Giữ trạng thái chọn, focus, đang tải, rỗng và lỗi dễ nhận biết. Kiểm đủ vùng chạm và khả năng dùng bàn phím.
3. **Trước khi bàn giao**, mở giao diện đã chạy trên mobile, tablet và desktop. Đối chiếu theo `DESIGN.md` và kiểm thao tác chính, tràn ngang, cuộn, focus và vùng chạm. Ghi kích thước đã kiểm tra, sai khác được duyệt và giới hạn kiểm chứng vào Code Review Guide.

### 3.7. Comment, lỗi, bảo mật

- Comment giải thích **vì sao**, ràng buộc nghiệp vụ, điều kiện biên hoặc contract không hiển nhiên; không mô tả lại từng dòng code. Dùng `//`, JSDoc `/** ... */` khi cần contract, và `{/* ... */}` trong JSX. Giữ ngôn ngữ comment của module đang sửa.
- Controller async: `try/catch` và `next(error)` theo mẫu hiện có; service `throw` lỗi có `statusCode`/`code` nếu contract yêu cầu. Chỉ catch khi xử lý/cleanup/rollback/chuyển lỗi; không nuốt lỗi.
- Tái sử dụng `BE/src/middleware/errorHandler.js`. Lỗi 4xx đúng nguyên nhân; lỗi 5xx không lộ stack trace/SQL/secret. Không trả HTTP 200 cho lỗi.
- Kiểm tra dữ liệu đầu vào bằng validator trước khi gọi nghiệp vụ. Kiểm tra xác thực/phân quyền ở server, không dựa vào việc ẩn nút ở Frontend. Giữ JWT, bcrypt, rate limiter và cơ chế cookie/CORS hiện có.
- Không log hoặc commit password, JWT, API key, `.env` và dữ liệu nhạy cảm. Backend dùng `process.env`; Frontend dùng `import.meta.env.VITE_*` **chỉ cho giá trị công khai**. Khi thêm biến môi trường, cập nhật `.env.example` nếu có, không đưa giá trị thật.
- Frontend xử lý loading/error/empty state, thông báo lỗi dễ hiểu và retry khi phù hợp. Không chỉ `console.error` mà bỏ qua trải nghiệm người dùng.

### 3.8. Code dễ hiểu và có thể bảo trì

- Đặt tên theo nghiệp vụ. Giữ kiểm tra quyền, validation, xử lý dữ liệu và side effect đúng tầng. Giữ đủ kiểm tra bảo mật, xử lý lỗi và edge case.
- Tránh biểu thức lồng ghép khó đọc, magic number nghiệp vụ và helper thừa. Đặt tên cho điều kiện phức tạp khi giúp đọc code. Comment ngắn về invariant cần giữ theo Mục 3.7.

### 3.9. Thiết kế RESTful API và đồng bộ FE–BE

Áp dụng khi thêm, sửa hoặc review endpoint hay tích hợp API. Trước khi code, đối chiếu route đang mount, validator, controller, service, model và mọi nơi gọi. Ghi hợp đồng gồm method, path, params, query, body hoặc multipart, quyền truy cập, response thành công và lỗi. Thay đổi hợp đồng cũ phải qua quy trình duyệt tại Mục 1.2–1.4.

| Quy tắc | Yêu cầu |
| --- | --- |
| Tài nguyên và method | Endpoint mới ưu tiên danh từ số nhiều và `kebab-case`, ví dụ `GET /api/products/:id` và `POST /api/reviews/:id/replies`. Dùng `GET` để đọc, `POST` để tạo hoặc thực hiện thao tác có side effect, `PUT` để thay thế, `PATCH` để cập nhật một phần, `DELETE` để xóa. Nếu thao tác nghiệp vụ cần ngoại lệ, ghi rõ lý do và hành vi khi thử lại. Giữ endpoint và alias cũ khi chưa duyệt thay đổi. |
| Đầu vào và quyền | Kiểm tra kiểu, miền giá trị và độ dài của params, query và body ở BE. Khai báo mặc định, giới hạn và thứ tự ổn định cho API danh sách có phân trang. Đặt xác thực và phân quyền trước nghiệp vụ, kiểm tra quyền với bản ghi và chỉ nhận upload sau khi xác minh quyền sử dụng endpoint. FE kiểm đầu vào để hỗ trợ người dùng, BE là nơi quyết định. |
| HTTP và JSON | Thành công dùng `200` khi trả kết quả, `201` khi tạo hoặc `204` với body rỗng. Dùng `400` cho đầu vào không hợp lệ theo contract, `401` cho thiếu hoặc hết phiên, `403` cho thiếu quyền, `404` khi không có tài nguyên, `409` khi xung đột và `429` khi vượt giới hạn. Giữ dạng `success`/`data`/`message` và mã lỗi nghiệp vụ theo module. API danh sách trả mảng rỗng khi không có kết quả. Lỗi máy chủ qua error handler tại Mục 3.7. |
| Tích hợp FE | Gọi qua service và `httpClient.js` tại Mục 3.6, dùng đúng trạng thái HTTP và cấu trúc payload. Xử lý lỗi, phản hồi cũ và request bị hủy. Endpoint chưa được mount phải được ghi nhận là thiếu. Chỉ dùng dữ liệu demo khi chế độ demo được xác định rõ và không báo đã lưu vào server khi thao tác chỉ ghi cục bộ. Với thao tác ghi, xác định khi nào an toàn để thử lại. |
| Kiểm chứng | Với API thay đổi, chạy request hợp lệ và các lỗi áp dụng cho contract, gồm validation, phiên/quyền, không tìm thấy, xung đột hoặc lỗi máy chủ. Kiểm response thực, trạng thái dữ liệu và hồi quy của bên gọi FE. Ghi môi trường, lệnh, kết quả và phần chưa kiểm trong Code Review Guide. |
## 4. Tài liệu task — quy tắc vận hành

### 4.1. Thư mục và tên file

| Loại | Vị trí bắt buộc | Mẫu tên |
| --- | --- | --- |
| Phỏng vấn yêu cầu | `docs/interviews/` | `YYYY-MM-DD-ten-task-interview.md` |
| Kế hoạch | `docs/task-plans/` | `YYYY-MM-DD-ten-task-plan.md` |
| Code Review Guide | `docs/code-changes/` | `YYYY-MM-DD-ten-task-change-log.md` |
| Code review | `docs/code-reviews/` | `YYYY-MM-DD-ten-task-code-review.md` |

- `ten-task`: chữ thường, tiếng Việt không dấu, các từ nối bằng `-`; **giữ cùng một tên** cho mọi tài liệu thuộc một task. Không dùng hậu tố `final`, `latest`, `v2` để tạo bản sao.
- `YYYY-MM-DD` là **ngày tạo gốc của từng tài liệu**, không phải ngày sửa, ngày đổi tên hay ngày chạy agent. Với file mới dùng ngày thực tế tạo; với file cũ đối chiếu nội dung, metadata và Git history. Nếu không xác minh được ngày gốc, **không đoán/đổi tên**, báo người dùng.
- Không lưu bốn loại tài liệu trên trực tiếp ở `docs/`. Giữ `docs/adr/`, `docs/agents/` và tài liệu tổng quan tại vị trí riêng đã có. Không tạo thêm thư mục tùy tiện.

### 4.2. Điều kiện tạo và nội dung bắt buộc

**1. Interview:** bắt buộc khi nghiệp vụ phức tạp hoặc có quyết định chưa chốt. Khảo sát hiện trạng, ghi câu hỏi/đáp án, các lựa chọn, quyết định đã xác nhận, nội dung còn mở và ranh giới bàn giao. Không tạo cho sửa lỗi nhỏ hoặc task đã đủ đặc tả. Không tạo thêm tài liệu trùng nội dung nếu đã có tài liệu cùng task phù hợp.

**2. Task plan:** bắt buộc cho tính năng mới, thay đổi logic đáng kể, refactor hoặc task rủi ro cao. Tìm và cập nhật/tái sử dụng plan cùng task nếu phù hợp. Nội dung:

- Mục tiêu, hiện trạng có đường dẫn file/hàm, hành vi trước/sau, phạm vi làm/không làm.
- Quy tắc nghiệp vụ đã xác nhận, giả định, quyết định còn mở; luồng dữ liệu chính và lỗi (ví dụ cụ thể hoặc pseudocode ngắn).
- Giải pháp đề xuất và lý do; chỉ so sánh phương án khác khi có đánh đổi đáng kể. Danh sách file dự kiến, module dùng chung, tác động/rủi ro và cách phục hồi nếu liên quan.
- Các mốc triển khai, phụ thuộc, phần được phép làm, điểm dừng duyệt; acceptance criteria (AC-01, AC-02...) kiểm chứng được, test dự kiến cho cả thành công và thất bại.
- Baseline, trạng thái phê duyệt, nội dung người dùng đã duyệt, nội dung thay đổi sau duyệt và lý do. Không tự ghi đã duyệt khi chưa có xác nhận.

Plan phải dễ đọc theo nghiệp vụ trước, kỹ thuật sau; tránh mô tả từng dòng code dự kiến. Không cần file plan riêng cho task nhỏ theo Mục 1.2, trừ khi được yêu cầu.

**3. Code Review Guide (thay thế báo cáo giải thích từng dòng):** sau mỗi mốc có thay đổi code, tạo/cập nhật file tại `docs/code-changes/` theo tên `*-change-log.md` hiện có. Báo cáo là bản đồ để người dùng mở source và tự kiểm chứng, không thay thế Git diff, test hoặc code review độc lập.

- Viết tiếng Việt theo **nghiệp vụ và khối logic**, áp dụng Trace–Explain–Verify theo Mục 1.5:
  - **TRACE:** Theo dấu luồng thực thi dựa trên source thực tế, xác định điểm bắt đầu, thứ tự gọi hàm, input/output, điều kiện rẽ nhánh và thay đổi dữ liệu tại các khối quan trọng. Phân biệt luồng suy ra từ source với hành vi đã kiểm chứng khi chạy.
  - **EXPLAIN:** Giải thích khối code làm gì, hoạt động như thế nào, tại sao cần, tại sao đặt ở tầng đó, hậu quả nếu bỏ hoặc thay đổi và giới hạn nếu có. Giải thích thuật ngữ, cú pháp hoặc hàm không hiển nhiên.
  - **VERIFY:** Chuẩn bị 1–2 tình huống dự đoán kết quả, giải thích logic hoặc tự kiểm chứng source. Chưa cung cấp lời giải trước khi người dùng thử.
- Chỉ tập trung vào logic thay đổi và phần phụ thuộc cần thiết để hiểu luồng xử lý. Không diễn giải từng dòng, chép cả file hoặc lặp lại nội dung plan.
- Mục tiêu đọc trong 5–10 phút, **khoảng 100 dòng trở xuống mỗi mốc**, tối đa 5 khối ưu tiên. Nếu vượt, chia nhóm/mốc trong cùng file. Vẫn kiểm toàn bộ diff, ghi đủ file kể cả test, AC và rủi ro cụ thể.

**Mẫu Code Review Guide bắt buộc (điền dữ liệu thực tế, bỏ hướng dẫn trong ngoặc):**

```markdown
# Code Review Guide — Tên task
Ngày tạo: ... | Mốc: ... | Plan: ... | Baseline: ... | Worktree: ...
Trạng thái: Đã triển khai / Đang triển khai / Bị chặn; Chờ người dùng nghiệm thu

## 1. Điều cần biết trước khi duyệt
- Kết quả: [2–3 câu, chức năng đã làm và phạm vi]
- Chưa đạt / chưa kiểm chứng / rủi ro quan trọng: [nêu rõ hoặc không phát hiện]
- Quyết định còn cần duyệt và tác động ngoài phạm vi: [...]

## 2. Nghiệp vụ trước và sau
| Hành vi | Trước | Sau | AC |
| --- | --- | --- | --- |
| ... | ... | ... | AC-01 |

## 3. Luồng xử lý
- TRACE: [điểm bắt đầu → file/hàm:dòng → input → điều kiện xử lý → output → trạng thái dữ liệu/UI]
- Ví dụ thành công: [input cụ thể → điều kiện → output]
- Ví dụ lỗi: [input/điều kiện sai → lỗi → trạng thái dữ liệu/UI còn lại]

## 4. Mở code theo thứ tự này
| Ưu tiên | File:hàm:dòng | Cách hoạt động và lý do | Rủi ro nếu sai | Cách tự kiểm chứng |
| --- | --- | --- | --- | --- |
| Cao | ... | ... | ... | ... |
- VERIFY (nếu áp dụng): [1–2 tình huống tự kiểm chứng; chưa đưa lời giải. Ghi ngắn trạng thái sau tương tác: đã kiểm chứng / chưa kiểm chứng / bỏ qua theo yêu cầu].

## 5. Phạm vi thay đổi
- [File thêm/sửa/xóa, mục đích; nhóm các file ít rủi ro nếu phù hợp]
- Module dùng chung, API/DB/quyền bị ảnh hưởng và chức năng cũ cần test lại: [...]
- Sai khác so với plan và phê duyệt tương ứng: [...]

## 6. Kiểm chứng và nghiệm thu
| AC | Đạt / Chưa đạt / Chưa kiểm chứng | Bằng chứng hoặc giới hạn |
| --- | --- | --- |
| AC-01 | ... | [test/case, lệnh, kết quả hoặc lý do chưa chạy] |
- Lệnh đã chạy và kết quả thực tế: [...]
- Kiểm tra thủ công: [dữ liệu/điều kiện → thao tác → kết quả mong đợi]
- Chưa kiểm tra, cách tái hiện lỗi còn lại, giới hạn môi trường: [...]
- Điểm dừng: [phần tiếp theo hoặc quyết định người dùng cần đưa ra]
```

Khi tạo báo cáo:

- Phần 1 phải ưu tiên lỗi, AC chưa đạt, thay đổi ngoài dự kiến và rủi ro; không giấu chúng sau danh sách file hoặc số liệu test pass.
- Phần 4 ưu tiên logic nghiệp vụ, truy vấn DB, phân quyền, thay đổi module dùng chung, lỗi/race condition và trạng thái dữ liệu; ghi **đường dẫn tương đối từ root + tên hàm + số dòng thực tế** (code bị xóa dùng dòng baseline). Hai file trùng tên phải ghi rõ FE/BE. Kiểm lại dòng và liên kết từ source cuối; không bịa số dòng.
- Phần 5 phải có danh sách đầy đủ file thay đổi thuộc task; phân biệt thay đổi đã tồn tại trước task. Đánh dấu thêm/sửa/xóa. Liệt kê ảnh hưởng ngoài tính năng và test hồi quy tương ứng.
- Phần 6 đối chiếu từng AC với bằng chứng. Phân biệt test đã chạy, dự kiến và kiểm tra thủ công còn thiếu. Test pass không thay thế nghiệm thu.
- Task nhỏ có thể rút gọn nhưng vẫn nêu phạm vi, điểm mở code, rủi ro và kiểm tra. Cập nhật file cùng task theo mốc, giữ lịch sử và tóm tắt trạng thái hiện tại ở đầu.

**4. Code review độc lập:** lưu tại `docs/code-reviews/`, ghi task, ngày tạo, plan/change log, baseline/diff, phạm vi. Bắt buộc trước nghiệm thu cuối với task tính năng mới, thay đổi nghiệp vụ đáng kể, refactor hoặc rủi ro cao; task nhỏ có thể tự review nếu không có yêu cầu khác.

- Reviewer đọc yêu cầu gốc, plan đã duyệt, source, test và toàn bộ diff; ưu tiên bằng chứng gốc trước kết luận của Coding Agent.
- Đánh giá riêng **Standards** (rules, kiến trúc, security, độ đơn giản, khả năng bảo trì) và **Spec** (từng AC, thiếu/sai/thừa chức năng, regression, quyền, edge cases); đánh giá chất lượng test, không chỉ số test pass.
- Findings ở đầu, theo **Blocker / High / Medium / Low**; ghi file:hàm:dòng, điều kiện tái hiện, thực tế/mong đợi, ảnh hưởng, bằng chứng và đề xuất sửa. Không tự đặt yêu cầu mới hoặc coi sở thích là lỗi.
- Ghi lệnh kiểm tra, kết quả, giới hạn, kết luận **Đạt / Cần sửa / Không đạt**. Nếu chưa review độc lập hoặc thiếu bằng chứng, ghi rõ.
- Reviewer không tự sửa khi chưa được giao. Coding Agent sửa findings trong phạm vi được phép, kiểm tra lại. Blocker/High hoặc AC bắt buộc chưa đạt cần xử lý hoặc có quyết định rõ ràng của người dùng trong phạm vi cho phép; không tự nghiệm thu.

**5. Quản lý thay đổi yêu cầu:** không sửa AC sau khi code để hợp thức hóa kết quả. Nếu yêu cầu thực sự thay đổi, ghi rõ nội dung cũ/mới, lý do và phê duyệt trong plan lẫn change log. Giữ lịch sử truy vết; không chuyển trạng thái phê duyệt bằng suy đoán.

## 5. Kiểm tra trước khi bàn giao

### 5.1. Checklist của Agent — bắt buộc

- [ ] Đã đọc rules, file mẫu và xử lý xung đột. Đã ghi baseline, worktree, thay đổi có sẵn và kiểm phạm vi/phê duyệt theo Mục 1.
- [ ] Đã kiểm `git status --short` và toàn bộ diff đối chiếu baseline, gồm staged/unstaged/untracked, file thêm/xóa. Giữ thay đổi có sẵn và phạm vi worktree.
- [ ] Đã kiểm kiến trúc, contract, naming/formatting theo Mục 2–3, cùng validation, quyền, bảo mật, trạng thái UI, lỗi, edge case và hồi quy.
- [ ] Đã kiểm đúng tầng: Page không ôm state/async/API thuộc hook/service; component không tự gọi API trái pattern; Backend giữ Route → Validator/Middleware → Controller → Service → Model. Ngoại lệ phải có lý do.
- [ ] Đã chạy `git diff --check`, `git diff --cached --check` nếu có staged changes, `node --check` khi sửa JS Backend và lint/build/test phù hợp. Ghi kết quả thực tế và lý do phần chưa chạy. Giữ chất lượng test.
- [ ] Đã đối chiếu từng AC với bằng chứng, ghi rủi ro và phần chưa kiểm. Đã cập nhật tài liệu, Guide và trạng thái review độc lập, findings còn mở theo Mục 4.
- [ ] Đã bàn giao, nêu quyết định cần người dùng và dừng đúng mốc theo Mục 1. Người dùng quyết định nghiệm thu.

### 5.2. Checklist nghiệm thu dành cho người dùng — Agent không tự đánh dấu

- [ ] Tôi hiểu vấn đề, hành vi trước/sau và các quyết định nghiệp vụ.
- [ ] Tôi mô tả được luồng dữ liệu, điều kiện chính và ít nhất một trường hợp lỗi; biết file/hàm cần mở và nơi bắt đầu debug.
- [ ] Tôi hiểu vì sao chọn giải pháp hiện tại và những chức năng khác có thể bị ảnh hưởng.
- [ ] Tôi đã xem diff/khối logic quan trọng và tự kiểm chứng các AC/rủi ro cần thiết bằng source, test hoặc thao tác thực tế.
- [ ] Tôi biết phần chưa đạt, chưa kiểm chứng và findings chưa xử lý; tôi quyết định chấp nhận, yêu cầu sửa hoặc từ chối mốc này.

- Khi task yêu cầu đầy đủ Trace–Explain–Verify, Agent phải hướng dẫn người dùng mở và đọc khối logic quan trọng trong source, sau đó đưa ra 1–2 tình huống kiểm chứng trong chat.
- Agent chờ người dùng dự đoán kết quả, giải thích bằng lời của mình hoặc cung cấp bằng chứng tự kiểm tra. Nhận xét phần đúng, chỉ ra phần chưa hiểu và giải thích lại bằng ví dụ cụ thể khi cần.
- Không xem việc code chạy đúng, test pass hoặc người dùng đã đọc báo cáo là bằng chứng hiểu code. Không tự đánh dấu checklist hoặc tự nghiệm thu.
- Người dùng có thể yêu cầu bỏ qua Verify để tiếp tục. Agent ghi rõ chưa kiểm chứng mức độ hiểu code. Không hỏi lại nội dung người dùng đã chứng minh là hiểu và không thay thế quyền quyết định nghiệm thu.

## 6. File tham chiếu để khảo sát (không thay thế việc đọc code hiện tại)

- Backend middleware: `BE/src/middleware/errorHandler.js`, `BE/src/middleware/requireCatalogOperator.js`.
- Backend controller/service/model: `BE/src/controllers/admin/orderController.js`, `BE/src/services/admin/categoryService.js`, `BE/src/models/categoryModel.js`, `BE/src/models/index.js`.
- Backend route/validator: `BE/src/routes/admin/orderRoutes.js`, `BE/src/validators/adminOrderValidators.js`.
- Frontend component/page/hook: `FE/my-app/src/components/admin/orders/orderStatusTabs.jsx`, `FE/my-app/src/pages/admin/orders/orderManagement.jsx`, `FE/my-app/src/hooks/client/useProductSearch.js`.
- Frontend API/config: `FE/my-app/src/services/api/httpClient.js`, `FE/my-app/src/services/api/admin/orderService.js`, `FE/my-app/src/utils/formatCurrency.js`, `FE/my-app/eslint.config.js`, `FE/my-app/vite.config.js`, `FE/my-app/jsconfig.json`.

> **Giới hạn xác minh:** Danh sách công nghệ, đường dẫn và conventions ở trên được chuẩn hóa từ tài liệu người dùng cung cấp; Agent triển khai phải đối chiếu repository/worktree thực tế trước khi coi đó là sự thật hiện hành. Nếu file tham chiếu không tồn tại, nêu rõ và dùng file cùng loại đang có; không tự tạo file để khớp tài liệu.
