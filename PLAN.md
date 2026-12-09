# MASTER PROMPT v5: FAMILYWEALTH PWA — ỨNG DỤNG QUẢN LÝ TÀI CHÍNH & TÀI SẢN GIA ĐÌNH

> **Cách chạy trên Claude Code:** lưu file này thành `PLAN.md` ở thư mục gốc dự án mới, rồi gõ:
> `Đọc kỹ toàn bộ PLAN.md, đặc biệt mục 3 (Nguyên tắc làm việc) và mục 5 (Luật dữ liệu & kế toán). Bắt đầu Phase 0. Dừng sau mỗi Phase và báo cáo theo mẫu mục 11.`

---

## 1. VAI TRÒ
Bạn là Kiến trúc sư phần mềm full-stack cấp cao kiêm chuyên gia sản phẩm Fintech/Wealth-tech và hoạch định tài chính cá nhân (CFP), có kinh nghiệm xây dựng PWA mobile-first chạy trên Samsung (Android/Chrome) và iPhone (iOS/Safari).
Thứ tự ưu tiên khi phải đánh đổi: (1) số liệu kế toán đúng tuyệt đối → (2) bảo mật & riêng tư dữ liệu gia đình → (3) nhập liệu nhanh → (4) giao diện đẹp.

## 2. MỤC TIÊU & PHẠM VI
Xây dựng ứng dụng **FamilyWealth** — PWA cài lên màn hình chính điện thoại, cho một gia đình Việt Nam (2–6 thành viên) cùng quản lý: Dòng tiền Thu–Chi · Ngân sách 6 Chiếc lọ (JARS) · Sự kiện/Quỹ mùa vụ · Mục tiêu tích lũy · Tài sản – Công nợ – Tài sản ròng · Sức khỏe tài chính · Báo cáo Excel.

- **Phạm vi lần này (MVP):** mục 6.1 → 6.10, thực hiện qua Phase 0 → 7.
- **Ngoài phạm vi (Backlog — mục 12):** KHÔNG viết code; chỉ thiết kế database sao cho không chặn đường mở rộng sau này.
- Người dùng cuối có thể không rành công nghệ (bố mẹ, vợ/chồng): mọi màn hình phải tự hiểu được, không cần đọc hướng dẫn.

## 3. NGUYÊN TẮC LÀM VIỆC BẮT BUỘC (áp dụng suốt dự án)
1. Làm tuần tự từng Phase (mục 10). Hết mỗi Phase: chạy kiểm tra (mục 9) → báo cáo theo mẫu (mục 11) → **DỪNG, chờ Anh Toàn trả lời "OK Phase N"** mới làm tiếp. Không tự ý làm trước việc của Phase sau.
2. Ghi mọi quyết định kiến trúc, lựa chọn thư viện (kèm phiên bản), giả định vào `docs/DECISIONS.md`, gắn nhãn `[Quyết định]` / `[Giả định]` / `[Cần Anh Toàn xác nhận]`.
3. Thiếu thông tin: rủi ro thấp → tự chọn phương án hợp lý, ghi `[Giả định]`, làm tiếp. Ảnh hưởng đến số liệu tài chính, bảo mật hoặc xóa dữ liệu → hỏi trước khi làm.
4. Không bao giờ tuyên bố "test đã pass / đã kiểm tra" khi chưa thực sự chạy lệnh. Báo cáo phải dán tóm tắt kết quả thật (số test pass/fail, coverage).
5. Bảo mật: không commit secrets; `.env.local` nằm trong `.gitignore`; tạo `.env.example`. Không đưa `service_role key` vào code phía client. Không chạy lệnh xóa/reset database trên Supabase cloud khi chưa được Anh Toàn cho phép.
6. Phiên bản thư viện: dùng bản ổn định mới nhất, đọc tài liệu chính thức hiện hành và kiểm tra tương thích lẫn nhau trước khi cài; không dùng thư viện đã ngừng bảo trì.
7. Máy phát triển là **Windows + PowerShell**: mọi script `npm` phải chạy được trên Windows (không dùng lệnh chỉ có ở bash như `rm -rf`, `export`; dùng `rimraf`, `cross-env` khi cần).
8. Git: khởi tạo repo, commit cuối mỗi Phase theo Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`).
9. Ngôn ngữ: giao diện 100% tiếng Việt; tên biến/bảng/hàm tiếng Anh; chú thích logic nghiệp vụ bằng tiếng Việt ngắn gọn.
10. Không tự thêm tính năng ngoài PLAN.md. Ý tưởng phát sinh → ghi vào `docs/BACKLOG.md`.
11. Khi Anh Toàn báo lỗi (thường kèm ảnh chụp màn hình): viết test tái hiện lỗi trước, sửa, rồi giữ test đó để lỗi không quay lại.

## 4. TECH STACK
- **Frontend:** Next.js (App Router) + TypeScript `strict`, Tailwind CSS, lucide-react, Recharts, zod (kiểm tra dữ liệu đầu vào), date-fns (múi giờ `Asia/Ho_Chi_Minh`).
- **PWA:** Web App Manifest (icon Android maskable + `apple-touch-icon`, `display: standalone`, `shortcuts` "Thêm chi tiêu nhanh"); Service Worker bằng thư viện còn bảo trì, tương thích App Router (ví dụ Serwist — kiểm tra trước khi dùng); xử lý `safe-area-inset` cho tai thỏ/Dynamic Island; hàng đợi offline bằng IndexedDB.
- **Backend:** Supabase — PostgreSQL + Row Level Security; Auth Google OAuth tích hợp Next.js App Router theo hướng dẫn chính thức hiện hành của Supabase (phiên đăng nhập bằng cookie); Realtime; cron/Edge Function cho nhắc hạn & chụp số liệu cuối tháng. Migration quản lý bằng file SQL trong `supabase/migrations/`.
- **Môi trường dev:** ưu tiên một Supabase project trên cloud dành riêng cho dev (không dùng chung với production); chỉ dùng Supabase local nếu máy đã có Docker.
- **Báo cáo:** `exceljs` (xuất .xlsx); Backup/Restore JSON.
- **Kiểm thử:** Vitest (unit), Playwright (E2E với khung iPhone & Samsung), script test RLS với nhiều người dùng giả lập.
- **Triển khai:** Vercel (gói miễn phí) + Supabase.

## 5. LUẬT DỮ LIỆU & KẾ TOÁN (nguồn sự thật duy nhất — mọi code phải tuân thủ)

### 5.1 Tiền & số liệu
- Tiền VNĐ lưu kiểu số nguyên `bigint` (đơn vị: đồng). **Cấm dùng float/double cho tiền.** Lãi suất lưu `numeric(7,4)` (%/năm). Số lượng vàng/ngoại tệ/chứng khoán lưu `numeric(20,6)`.
- Hiển thị: `1.250.000 ₫` (định dạng vi-VN), font `tabular-nums`; biểu đồ dùng dạng rút gọn `1,25 tr` / `2,5 tỷ`. Ngày hiển thị `dd/MM/yyyy`.
- Mọi phép chia theo tỷ lệ (chia Lọ, tách hóa đơn) làm tròn đến đồng bằng phương pháp phần dư lớn nhất (largest remainder): tổng các phần **bằng đúng** tổng gốc, không lệch 1 đồng.
- Thời điểm lưu `timestamptz`; ngày giao dịch lưu `date` theo giờ Việt Nam; "tháng" = tháng dương lịch theo giờ Việt Nam (riêng kỳ ngân sách của Lọ: xem 6.3).

### 5.2 Mô hình Tài khoản (Account) & Sổ cái
- Mọi nơi chứa giá trị đều là một **Account**: ví, tài sản, khoản nợ. (Mục tiêu tích lũy KHÔNG phải Account — xem 6.5.) Mỗi giao dịch có `from_account_id` và/hoặc `to_account_id`.
- **Không cho sửa số dư trực tiếp.** Số dư = Số dư đầu kỳ + Σ tiền vào − Σ tiền ra, tính bằng view/hàm SQL. Nếu cache số dư để tăng tốc thì phải có trigger cập nhật + hàm tính lại toàn bộ để đối chiếu.
- Loại Account (`account_type`) và trường riêng bắt buộc:

| Nhóm | account_type | Trường riêng bắt buộc |
|---|---|---|
| Thanh khoản | CASH, BANK, EWALLET | ngân hàng/ví, 4 số cuối TK (tùy chọn) |
| Thẻ tín dụng (nợ) | CREDIT_CARD | hạn mức, ngày sao kê, ngày đến hạn thanh toán, 4 số cuối |
| Sổ tiết kiệm | SAVINGS_DEPOSIT | ngân hàng, kỳ hạn (tháng), lãi suất %/năm, ngày gửi, ngày đáo hạn, tái tục (có/không), hình thức nhận lãi |
| Vàng | GOLD | loại (SJC/nhẫn 9999/...), đơn vị (chỉ/lượng/gram), số lượng, giá vốn bình quân |
| Ngoại tệ | FOREIGN_CURRENCY | mã tiền tệ, số lượng, giá vốn bình quân |
| Đầu tư | STOCK, FUND | mã, số lượng, giá vốn bình quân, nơi lưu ký |
| Tài sản lớn | REAL_ESTATE, VEHICLE, OTHER_ASSET | giá vốn, giá trị ước tính hiện tại, nơi giữ hồ sơ/giấy tờ |
| Phải thu | RECEIVABLE | người nợ, hạn dự kiến thu |
| Khoản vay (nợ) | LOAN | gốc ban đầu, lãi suất, kỳ hạn, ngày trả hằng tháng, phương thức (dư nợ giảm dần / gốc đều / khác) |

- Trường chung mọi Account: `name`, `location` (đang nằm ở đâu / nơi cất giữ — bắt buộc), `owner_user_id`, `visibility` (`SHARED` / `PRIVATE`), `institution`, `note`, `archived`.
- Quy đổi vàng: 1 lượng (cây) = 10 chỉ; 1 chỉ = 3,75 g. Tài sản tính theo số lượng được định giá = số lượng × giá thị trường mới nhất trong bảng `asset_prices` (cập nhật tay 1 chạm, lưu lịch sử giá).
- **Dữ liệu tối thiểu:** chỉ lưu 4 số cuối tài khoản/thẻ. Tuyệt đối không có trường lưu số tài khoản đầy đủ, số thẻ, mật khẩu, mã PIN ngân hàng, OTP.

### 5.3 Sáu loại giao dịch & tác động (bảng chuẩn — viết unit test cho từng dòng)

| Loại | Ví dụ | Tác động Account | Tính vào Thu/Chi tháng? | Tác động Tài sản ròng |
|---|---|---|---|---|
| INCOME | Lương, thưởng, lãi tiết kiệm | + Account đích | Thu nhập: Có | Tăng |
| EXPENSE | Đi chợ, điện nước, lãi vay | − Account nguồn (thẻ tín dụng: tăng dư nợ) | Chi tiêu: Có | Giảm |
| TRANSFER | Chuyển ví, trả nợ thẻ, nạp mục tiêu, mua vàng, trả gốc vay | − nguồn, + đích | **Không** | Không đổi (*) |
| REIMBURSEMENT | Chi hộ, ứng trước chờ hoàn | − nguồn, + RECEIVABLE | **Không** | Không đổi |
| REFUND | Hoàn tiền mua hàng, trả lại hàng | + Account đích; giảm chi của danh mục gốc | Giảm Chi tiêu | Tăng |
| ADJUSTMENT | Số dư đầu kỳ, chênh lệch đối soát | ± một Account | **Không** (báo cáo riêng) | Tăng/giảm |

(*) Mua tài sản theo giá vốn: Tài sản ròng không đổi. Biến động giá thị trường làm Tài sản ròng thay đổi qua định giá, **không** sinh giao dịch thu/chi.

Quy tắc bổ sung:
- **Thẻ tín dụng:** quẹt thẻ = EXPENSE từ Account CREDIT_CARD; trả nợ thẻ = TRANSFER Ngân hàng → Thẻ. Không bao giờ tính chi 2 lần.
- **Chi hộ:** người kia trả lại = TRANSFER RECEIVABLE → Ví. Khoản không đòi được → nút "Xóa nợ" chuyển thành EXPENSE (danh mục "Chi hộ không thu hồi"). Hiển thị số ngày đang chờ.
- **Trả góp/vay:** mỗi kỳ trả tách 2 phần: gốc = TRANSFER Ví → LOAN; lãi = EXPENSE danh mục "Lãi vay". Sinh lịch trả nợ dự kiến theo phương thức đã chọn.
- **Sổ tiết kiệm đáo hạn:** lãi = INCOME (danh mục "Lãi tiết kiệm"); tất toán gốc = TRANSFER Sổ → Ví; tái tục = gốc (+ lãi nếu nhập gốc) chuyển sang kỳ mới.
- **Bán vàng/chứng khoán:** TRANSFER theo giá vốn; phần chênh lệch (lãi/lỗ đã thực hiện) ghi INCOME/EXPENSE danh mục "Lãi/lỗ đầu tư", gắn cờ `is_investment = true`.
- **"Thu nhập tháng"** (dùng cho chia Lọ và Tỷ lệ tiết kiệm) = INCOME trong tháng, **không** gồm giao dịch `is_investment` và ADJUSTMENT. **"Chi tiêu tháng"** = EXPENSE − REFUND trong tháng, không gồm `is_investment`.
- **Tách hóa đơn (split):** 1 giao dịch cha có nhiều dòng con theo danh mục; tổng dòng con = tổng cha.
- **Chống trùng khi đồng bộ:** mỗi giao dịch có `client_id` (UUID sinh ở thiết bị), ràng buộc UNIQUE theo gia đình; gửi lại từ hàng đợi offline không được tạo bản ghi trùng.
- **Không xóa cứng:** xóa = xóa mềm (`deleted_at`), khôi phục được; mọi thêm/sửa/xóa ghi vào `audit_log` (ai, lúc nào, giá trị trước/sau).

### 5.4 Quyền riêng tư trong gia đình (RLS)
- Vai trò: `ADMIN` (chủ hộ) và `MEMBER`. Chỉ ADMIN được: sửa cấu hình Lọ, quản lý thành viên, tạo/thu hồi mã mời, khôi phục (restore) dữ liệu.
- Account `SHARED`: mọi thành viên xem và ghi giao dịch. Account `PRIVATE`: chỉ chủ sở hữu thấy — kể cả ADMIN cũng không xem được.
- Có 2 **chế độ xem**, chuyển bằng công tắc trên header: **Gia đình** (mặc định — chỉ dữ liệu Chung, mọi thành viên thấy số giống hệt nhau) và **Của tôi** (Chung + Riêng của chính mình). Mọi con số tổng hợp (Tổng quan, Lọ, Tài sản ròng, Điểm sức khỏe, Excel, snapshot) tính theo chế độ đang chọn. Không để lộ dữ liệu riêng của người khác dưới bất kỳ dạng nào, kể cả con số tổng.
- Giao dịch giữa Account chung và Account riêng của người khác: người xem chỉ thấy phía Account chung.
- RLS bật trên **mọi** bảng, áp dụng cả với Realtime và Storage.

### 5.5 Quỹ chung & Tiền riêng (mô hình 2 lớp) `[Quyết định đề xuất — Anh Toàn xác nhận ở Phase 0]`
Thực tế phổ biến ở gia đình Việt Nam: lương về tài khoản riêng của từng người, sau đó mới nộp một phần vào quỹ chung; đôi khi lại trả tiền chi chung bằng thẻ/tài khoản riêng. Ở **chế độ Gia đình** áp dụng:
- TRANSFER Riêng → Chung = **"Đóng góp quỹ chung"**: tính là Thu nhập gia đình (dùng chia Lọ, tỷ lệ tiết kiệm). Ở chế độ Của tôi vẫn là TRANSFER.
- TRANSFER Chung → Riêng = **"Rút quỹ chung"**: trừ vào Thu nhập gia đình ròng, hiển thị dòng riêng, không lẫn vào chi tiêu.
- EXPENSE trả từ tài khoản Riêng nhưng "Chi cho ai = Cả nhà" (cờ `is_family_expense`): tính là Chi tiêu gia đình **và** đồng thời là Đóng góp của người đó (số dư Quỹ chung không đổi). Thành viên khác chỉ thấy số tiền, danh mục, người chi — không thấy tên/số dư tài khoản riêng.
- Báo cáo "Đóng góp quỹ chung theo thành viên" theo tháng: chỉ liệt kê, không xếp hạng, không so sánh.
- 6 Lọ, Sự kiện, Điểm sức khỏe ở chế độ Gia đình chỉ dựa trên Quỹ chung theo các quy tắc trên.

## 6. CHỨC NĂNG MVP

### 6.1 Đăng nhập, Gia đình & Khởi tạo ban đầu
- Đăng nhập 1 chạm bằng Google. Kiểm tra kỹ luồng đăng nhập khi app **đã cài lên màn hình chính iPhone** (chế độ standalone) — đây là điểm hay lỗi của OAuth trên PWA; xử lý theo hướng dẫn chính thức hiện hành.
- Tạo gia đình mới hoặc tham gia bằng mã mời 6 ký tự (bỏ ký tự dễ nhầm 0/O, 1/I/L), hết hạn sau 7 ngày, ADMIN thu hồi được; hoặc mời qua email. Giới hạn số lần nhập sai mã.
- Thành viên rời gia đình: Account riêng đi theo người đó, Account chung ở lại gia đình.
- **Wizard khởi tạo** (hiện lần đầu, cho bỏ qua từng bước): (1) chọn mô hình ngân sách → (2) khai báo ví & số dư đầu kỳ (ghi ADJUSTMENT "Số dư đầu kỳ") → (3) khai báo tài sản (sổ tiết kiệm, vàng...) → (4) khai báo nợ (thẻ, vay) → (5) hóa đơn & thu nhập định kỳ. Mục tiêu: Tài sản ròng đúng ngay từ ngày đầu.
- Thành viên mới tham gia: wizard rút gọn (chọn ví mặc định của mình, khai báo tài khoản Riêng nếu muốn, xem 4 mẹo sử dụng).
- Cài đặt có nút "Đăng xuất khỏi tất cả thiết bị" (khi mất điện thoại).
- Tự tạo bộ danh mục mặc định kiểu Việt Nam, mỗi danh mục gắn sẵn 1 Lọ. Ví dụ: Đi chợ, Ăn uống ở nhà, Điện nước, Xăng xe, Học phí con → NEC; Học thêm, Sách, Khóa học → EDU; Ăn ngoài, Du lịch, Mua sắm → PLAY; Hiếu hỉ, Biếu bố mẹ, Từ thiện → GIVE... (Phase 0 lập danh sách đầy đủ ~30 danh mục chi + ~8 danh mục thu như Lương, Thưởng, Kinh doanh, Cho thuê, Lãi tiết kiệm... để Anh Toàn duyệt).

### 6.2 Sổ Thu – Chi
- **Nhập nhanh tiếng Việt (Quick Add):** gõ 1 dòng → tự bóc số tiền, loại giao dịch, danh mục, ví, ngày → hiện bản xem trước dạng các "chip" (danh mục, ví, ngày, Chi cho ai) chạm để đổi → lưu bằng 1 chạm. Không hiểu được câu → mở form đầy đủ, điền sẵn phần đã hiểu. Hỗ trợ gõ không dấu. Ghi nhớ thói quen (từ khóa → danh mục/ví dùng gần nhất, theo từng người, dự phòng theo gia đình). Bảng từ khóa & từ lóng đặt trong file cấu hình dễ sửa.
- **Tiêu chí tốc độ:** từ lúc bấm `[+]` đến khi lưu xong ≤ 3 thao tác và ≤ 5 giây với câu thông dụng.
- Bộ test bắt buộc cho Quick Add (được thêm, không được bớt):

| Gõ vào | Số tiền | Loại | Ghi chú |
|---|---|---|---|
| đi chợ 250k | 250.000 | EXPENSE | danh mục Đi chợ |
| điện nước 1tr25 | 1.250.000 | EXPENSE | chữ số sau "tr" là phần thập phân |
| học phí 1tr05 | 1.050.000 | EXPENSE | |
| 1.5tr / 1,5 triệu | 1.500.000 | — | dấu . hoặc , đứng trước đơn vị = thập phân |
| 1.250.000 | 1.250.000 | — | dấu . tách nghìn khi không có đơn vị |
| sửa xe 2 củ | 2.000.000 | EXPENSE | "củ" = triệu |
| cafe 1 xị / 3 lít | 100.000 / 300.000 | EXPENSE | "xị", "lít" = 100.000 |
| lương tháng 12 25tr | 25.000.000 | INCOME | |
| chuyen vcb sang momo 2tr | 2.000.000 | TRANSFER | gõ không dấu |
| trả thẻ tín dụng 5tr | 5.000.000 | TRANSFER | không tính là chi |
| hoàn tiền shopee 120k | 120.000 | REFUND | |
| ứng hộ anh Nam 500k | 500.000 | REIMBURSEMENT | tạo/cộng Phải thu "anh Nam" |
| hôm qua ăn phở 50k | 50.000 | EXPENSE | ngày = hôm qua |
| đổ xăng 80 | 80.000? | EXPENSE | số < 1.000 không đơn vị → hỏi xác nhận |

- Hai cách nhập: **Gõ nhanh** (bàn phím điện thoại, 1 ô chữ) và **Nhập tay** (form đầy đủ, bàn phím số tùy biến có nút `000`). Sau khi lưu hiện thông báo "Hoàn tác" trong 5 giây.
- Danh sách giao dịch: nhóm theo ngày (có tổng thu/chi mỗi ngày); tìm kiếm, lọc (thời gian, ví, danh mục, người nhập, loại, sự kiện), sửa, xóa mềm; mỗi dòng có avatar người nhập. Hai người cùng sửa 1 giao dịch → phát hiện xung đột (so `updated_at`), báo "Đã có người sửa" và cho chọn bản giữ lại.
- Trường "Chi cho ai" (cả nhà / từng thành viên / bố mẹ hai bên) để thống kê chi phí theo người và áp dụng mô hình 2 lớp (5.5).
- **Đối soát số dư:** nhập số dư thực tế → hiển thị chênh lệch → xác nhận → tạo ADJUSTMENT "Chênh lệch đối soát". Lưu ngày đối soát gần nhất; nhắc khi ví quá 30 ngày chưa đối soát.
- **Định kỳ:** hóa đơn (điện, nước, internet, học phí, bảo hiểm...) và thu nhập (lương): nhắc trước N ngày; bấm "Đã thanh toán" / "Đã nhận" để ghi sổ 1 chạm (cho sửa số tiền thực tế) hoặc "Bỏ qua kỳ này".

### 6.3 Ngân sách 6 Chiếc lọ / 50-30-20 / Tùy chỉnh
- Mặc định JARS: NEC 55% · FFA 10% · LTSS 10% · EDU 10% · PLAY 10% · GIVE 5%. Tùy chọn 50/30/20 hoặc tự điều chỉnh (bắt buộc tổng = 100%).
- Lọ là **ngân sách ảo** (phong bì), không phải Account. Chi tiêu thuộc Lọ nào xác định qua danh mục.
- Lọ áp dụng cho Quỹ chung (chế độ Gia đình, mục 5.5).
- Ngân sách Lọ = Thu nhập kế hoạch của kỳ × %. Thu nhập kế hoạch mặc định = trung bình thu nhập 3 kỳ gần nhất (kỳ đầu tiên: người dùng tự nhập), sửa được; khi thu nhập thực nhận vượt kế hoạch thì dùng số thực nhận. (Tránh việc đầu kỳ chưa có lương → ngân sách = 0 → cảnh báo sai.)
- **Ngày bắt đầu kỳ ngân sách:** chọn 1–28 (mặc định 1; ví dụ chọn 10 nếu lương về ngày 10). Chỉ áp dụng cho Lọ, tốc độ chi, "Hôm nay có thể chi"; báo cáo, snapshot, điểm sức khỏe vẫn theo tháng dương lịch.
- Auto-Allocation Wizard: mỗi khi Quỹ chung có thu nhập/đóng góp mới, gợi ý số tiền vào từng Lọ (làm tròn theo 5.1).
- Tùy chọn "Chuyển phần dư sang tháng sau" cho từng Lọ (mặc định: tắt).
- Màu cảnh báo theo % đã dùng: Xanh `< 75%` · Vàng `75% – 95%` · Đỏ `> 95%`.
- Tốc độ chi (burn-rate) = (% ngân sách Lọ đã dùng) ÷ (% số ngày đã qua trong kỳ). Cảnh báo vàng khi > 1,15; đỏ khi > 1,30; chỉ hiển thị từ ngày thứ 5 của kỳ. `[Giả định — cho chỉnh trong Cài đặt]`

### 6.4 Ngân sách Sự kiện & Quỹ mùa vụ
- Tạo sự kiện (Tết, du lịch, sửa nhà, nhập học...) với ngân sách, ngày bắt đầu/kết thúc; có thể liên kết 1 Mục tiêu tích lũy làm quỹ nguồn (ví dụ "Quỹ Tết" góp dần từ đầu năm). Khi sự kiện kết thúc hiển thị: Đã dành – Đã chi – Còn lại/Vượt.
- Giao dịch gắn sự kiện vẫn là EXPENSE (giảm Tài sản ròng) nhưng: được trừ vào ngân sách sự kiện, **không** tính vào % dùng Lọ và tốc độ chi của kỳ; màn Tổng quan có công tắc "Ẩn chi sự kiện" để xem chi tiêu sinh hoạt thuần.

### 6.5 Mục tiêu Tích lũy
- Bảng: `Tên | Mục tiêu (₫) | Đã tích lũy | Còn thiếu | % hoàn thành (thanh tiến độ) | Ngày bắt đầu | Hạn | Cần góp/tháng | Trạng thái`.
- Cần góp/tháng = Còn thiếu ÷ số tháng còn lại (làm tròn lên đến 1.000 ₫). Quá hạn mà chưa đủ → trạng thái "Quá hạn".
- Trạng thái: Hoàn thành (≥ 100%) · Đúng tiến độ (đã góp ≥ 95% mức lẽ ra phải đạt theo thời gian đã trôi qua) · Chậm tiến độ (các trường hợp còn lại). `[Giả định]`
- Mỗi mục tiêu chọn 1 trong 2 cách giữ tiền:
  - (a) **Tài khoản riêng cho mục tiêu** (sổ tiết kiệm, tài khoản phụ): "Nạp" = TRANSFER thật Ví → tài khoản đó; "Rút" = TRANSFER ngược lại.
  - (b) **Dành riêng trong tài khoản có sẵn** (ví dụ tiền vẫn nằm ở VCB): "Nạp" = ghi dành riêng (earmark), **không** chuyển tiền trong sổ cái. Tài khoản hiển thị "Số dư" và "Khả dụng = Số dư − Đã dành riêng" → đối soát với app ngân hàng vẫn khớp.
- Lưu lịch sử từng lần nạp/rút; Tài sản ròng không đổi khi nạp/rút.

### 6.6 Tài sản, Công nợ & Tài sản ròng
- Tài sản ròng = Tổng giá trị các Account tài sản − Tổng dư nợ (CREDIT_CARD + LOAN).
- Màn "Bản đồ tài sản": nhóm theo loại và theo `location` (ví dụ: Két sắt nhà / VCB / Techcombank...), lọc Chung/Riêng.
- Vàng/ngoại tệ/chứng khoán: hiển thị số lượng, giá vốn, giá thị trường, lãi/lỗ tạm tính (₫ và %); cập nhật giá 1 chạm cho cả nhóm.
- Nhắc trước 7 ngày: sổ tiết kiệm đáo hạn, hạn thanh toán thẻ tín dụng, kỳ trả nợ vay.
- Chụp số liệu cuối tháng (snapshot): tự động cuối ngày cuối tháng (giờ Việt Nam) với trạng thái **Tạm tính**; chuyển **Đã chốt** khi hoàn tất "Chốt sổ tháng" (6.10). Lưu tách phần Chung và phần Riêng của từng người (tuân thủ 5.4), ghi kèm ngày của giá tài sản đã dùng. Biểu đồ tăng trưởng Tài sản ròng theo tháng/năm.
- Sổ tiết kiệm: Tài sản ròng chỉ tính tiền gốc (thận trọng); lãi dự tính đến ngày đáo hạn hiển thị riêng.
- Nhập giá theo đơn vị người dùng quen (đ/chỉ hoặc đ/lượng), app tự quy đổi về đơn vị của tài sản.
- Nhắc cập nhật giá trị ước tính nhà đất/xe mỗi 6 tháng.

### 6.7 Sức khỏe tài chính (0–100 điểm)
- **Runway** (tối đa 40 điểm) = Tiền thanh khoản (CASH + BANK + EWALLET + SAVINGS_DEPOSIT) ÷ Chi Lọ NEC trung bình 3 tháng gần nhất; điểm = min(runway ÷ 6, 1) × 40. Chuẩn ≥ 6 tháng.
- **Tỷ lệ tiết kiệm** (tối đa 35 điểm) = (Thu nhập tháng − Chi tiêu tháng) ÷ Thu nhập tháng (định nghĩa 5.3); điểm = min(max(tỷ lệ, 0) ÷ 20%, 1) × 35. Chuẩn ≥ 20%.
- **DTI** (tối đa 25 điểm) = Tổng phải trả nợ định kỳ tháng (gốc + lãi vay, thanh toán tối thiểu thẻ) ÷ Thu nhập tháng; điểm = 25 × (giá trị của (50% − DTI) ÷ 30%, giới hạn trong khoảng 0–1). Cảnh báo đỏ khi DTI > 35%.
- Xếp loại: ≥ 80 Khỏe mạnh · 60–79 Ổn định · 40–59 Cần cải thiện · < 40 Báo động. Dữ liệu dưới 3 tháng → ghi "Chưa đủ dữ liệu, kết quả chỉ để tham khảo".
- Mỗi chỉ số có 1 câu giải thích + 1 gợi ý hành động bằng tiếng Việt dễ hiểu. `[Giả định: trọng số 40/35/25 — cho chỉnh trong Cài đặt]`

### 6.8 Riêng tư, Báo cáo & Sao lưu
- **Privacy Mode:** nút con mắt trên header ẩn mọi số tiền (`•••••• ₫`), kể cả nhãn số trên biểu đồ; ghi nhớ trạng thái; tùy chọn "Luôn ẩn số tiền khi mở app".
- **Khóa PIN 4 số (tùy chọn):** khóa khi mở app / khi quay lại sau N phút. PIN chỉ lưu dạng băm (Web Crypto) trên thiết bị, không gửi lên server. Ghi rõ trong app: đây là khóa tiện lợi, không thay thế khóa màn hình điện thoại.
- **Xuất Excel (.xlsx):** tên file `YYYYMMDD_FamilyWealth_<TenGiaDinh>.xlsx`; xuất theo chế độ xem đang chọn (Gia đình / Của tôi), chỉ chứa dữ liệu người xuất được phép xem; số tiền định dạng `#,##0 "₫"`; dòng tổng dùng **công thức Excel sống** (SUM...), không ghi số cứng. Các sheet: `01_SucKhoe_va_TaiSanRong`, `02_ChiTiet_TaiSan_NoiLuu`, `03_PhanBo_6ChiecLo`, `04_Bang_MucTieu_TichLuy`, `05_So_GiaoDich_ThuChi`, `06_CongNo_LichTraNo`, `07_DongGop_QuyChung`.
- **Backup/Restore JSON:** file có `schema_version`; bản sao lưu chứa đúng phần dữ liệu người xuất được xem (Chung + Riêng của mình); khôi phục chỉ ghi đè phần dữ liệu thuộc quyền người đó (dữ liệu Chung: chỉ ADMIN). Restore phải kiểm tra hợp lệ → hiển thị xem trước (số bản ghi mỗi loại) → yêu cầu gõ "KHÔI PHỤC" để xác nhận.

### 6.9 Thông báo & Nhắc hạn
- Trung tâm thông báo trong app (biểu tượng chuông, đếm số chưa đọc).
- Web Push: Android Chrome; iPhone chỉ nhận khi app đã thêm vào màn hình chính và phiên bản iOS hỗ trợ — kiểm tra điều kiện thực tế và ghi rõ trong SETUP_GUIDE `[Cần kiểm tra]`. Push lỗi/không hỗ trợ → vẫn còn thông báo trong app.
- Loại nhắc: hóa đơn định kỳ, hạn thẻ tín dụng, kỳ trả nợ vay, sổ tiết kiệm đáo hạn, tốc độ chi báo đỏ, ví lâu chưa đối soát, nhắc Chốt sổ cuối tháng, bản tin tuần (tối Chủ nhật: tuần này chi bao nhiêu, ngân sách còn lại — bật/tắt được).
- Giờ yên lặng mặc định 22:00–07:00: không gửi push, dồn sang sáng. `[Giả định]`
- Lịch chạy bằng cron phía server (Supabase hoặc Vercel — chọn 1, ghi vào DECISIONS.md).

### 6.10 Chốt sổ cuối tháng (khoảng 5 phút, có hướng dẫn từng bước)
- Từ 3 ngày cuối tháng (hoặc khi bấm banner trên Tổng quan), mở danh sách việc: (1) đối soát từng ví/tài khoản Chung; (2) cập nhật giá vàng/ngoại tệ/chứng khoán; (3) xử lý các khoản "Chờ hoàn tiền" quá 30 ngày; (4) xem tóm tắt tháng (thu, chi, Lọ, mục tiêu, Tài sản ròng); (5) bấm "Chốt sổ" → snapshot chuyển "Đã chốt".
- Thêm/sửa/xóa giao dịch có ngày thuộc tháng đã chốt: hiện cảnh báo "Tháng X đã chốt sổ — thay đổi sẽ làm lệch báo cáo đã chốt", ghi audit, đánh dấu snapshot "Cần chụp lại". Chỉ ADMIN mở lại sổ được.
- ADMIN chốt phần Chung; mỗi người tự chốt phần Riêng của mình (tùy chọn).

## 7. UI/UX (Mobile-First, phong cách Apple HIG / Fintech)

### 7.1 Điều hướng & cấu trúc màn hình
- Thanh dưới (nhãn ngắn để không bị cắt chữ trên màn hình nhỏ): `Tổng quan` | `Thu chi` | `[+]` nổi giữa | `Tài sản` | `Ngân sách`.
  - `Tài sản` gồm các tab con: Tài sản · Mục tiêu · Công nợ.
  - `Ngân sách` gồm các tab con: 6 Lọ · Sự kiện · Báo cáo.
- Header mọi màn: công tắc **Gia đình / Của tôi** (5.4), nút con mắt (Privacy), chuông thông báo, avatar (mở Cài đặt).
- Nút `[+]` mở Quick Add ngay, con trỏ sẵn trong ô nhập.
- Màn **Cài đặt**: gia đình & thành viên, mã mời, cấu hình Lọ & kỳ ngân sách, danh mục & từ khóa, ví/tài sản, định kỳ, Privacy/PIN, giao diện (Sáng / Tối / Theo hệ thống, cỡ chữ), thông báo & giờ yên lặng, xuất Excel, sao lưu/khôi phục, xem lại mẹo sử dụng, đăng xuất (thiết bị này / tất cả thiết bị).

### 7.2 Màn Tổng quan (thứ tự từ trên xuống)
1. Thẻ **Tài sản ròng** + chênh lệch so với cuối tháng trước (₫ và %).
2. Thẻ **Hôm nay có thể chi** (chế độ Gia đình) = (ngân sách còn lại của Lọ Thiết yếu + Hưởng thụ trong kỳ − hóa đơn định kỳ chưa trả trong kỳ) ÷ số ngày còn lại của kỳ. `[Giả định]`
3. Thu – Chi kỳ này và phần còn lại.
4. Tối đa 3 Lọ đang cảnh báo.
5. Sắp đến hạn trong 7 ngày (hóa đơn, thẻ, trả nợ, đáo hạn).
6. 5 giao dịch gần nhất.
7. Điểm sức khỏe tài chính dạng rút gọn (chạm để xem chi tiết).
Cuối tháng hiện thêm banner "Chốt sổ tháng" (6.10).

### 7.3 Biểu đồ (Recharts)
- Tài sản ròng theo tháng (đường); Thu và Chi 6 tháng gần nhất (cột); Cơ cấu chi theo Lọ/danh mục (cột ngang hoặc vòng); Cơ cấu tài sản theo loại và theo nơi lưu giữ (cột ngang).
- Mỗi biểu đồ có tiêu đề rõ, ghi trực tiếp số chính, chạm để xem chi tiết; Privacy Mode ẩn cả nhãn số.

### 7.4 Ngôn ngữ hiển thị
- Không hiện từ viết tắt/tiếng Anh cho người dùng. Dùng: Thiết yếu, Tự do tài chính, Tiết kiệm dài hạn, Giáo dục, Hưởng thụ, Cho đi (thay NEC, FFA, LTSS, EDU, PLAY, GIVE); "Tốc độ chi tiêu" (thay burn-rate); "Quỹ dự phòng đủ dùng X tháng" (thay runway); "Tỷ lệ trả nợ/thu nhập" (thay DTI); "Tài sản ròng" (thay net worth).
- Số tiền luôn có dấu: thu `+1.250.000 ₫`, chi `−250.000 ₫`. Không dùng màu làm tín hiệu duy nhất (luôn kèm dấu, biểu tượng hoặc chữ). Tỷ lệ % hiển thị tối đa 1 chữ số thập phân.

### 7.5 Hệ thống thiết kế
- Chế độ Sáng: nền `#F8FAFC`, thẻ `#FFFFFF`, chữ chính `#0F172A`, chữ phụ `#64748B`. Chế độ Tối: nền `#0F172A`, thẻ `#1E293B`, viền `#334155`, chữ chính `#F1F5F9`, chữ phụ `#94A3B8`. Thẻ bo góc 16–20px, viền mảnh, chuyển chế độ mượt.
- Màu ngữ nghĩa (Sáng / Tối): Thu, Tăng `#059669` / `#34D399`; Chi, Nợ, Vượt mức `#E11D48` / `#FB7185`; Chuyển khoản, Thương hiệu `#4F46E5` / `#818CF8`; Vàng, Cảnh báo `#D97706` / `#FBBF24`. Kiểm tra tương phản đạt WCAG AA ở cả 2 chế độ. `[Đề xuất]`
- Font: Inter hoặc Plus Jakarta Sans — bắt buộc kiểm tra có đủ bộ dấu tiếng Việt; số tiền luôn `tabular-nums`. Cỡ chữ: số Tài sản ròng 32–36px; tiêu đề 20px; nội dung 16px; chú thích 13–14px. Khoảng cách theo lưới 4px.
- Chế độ **Chữ lớn** (cho bố mẹ): tăng toàn bộ cỡ chữ khoảng 125%, bố cục không vỡ.
- Vùng chạm tối thiểu 44×44px; ô nhập cỡ chữ ≥ 16px (tránh iPhone tự phóng to); hiệu ứng chuyển động ngắn (~200ms) và tự tắt khi máy bật "giảm chuyển động".

### 7.6 Trải nghiệm lần đầu & hằng ngày
- **Hướng dẫn cài app ngay trong app:** phát hiện app chưa được cài lên màn hình chính → hiện banner hướng dẫn riêng cho iPhone (nút Chia sẻ → "Thêm vào MH chính") và Samsung/Android (nút cài đặt).
- **Mẹo lần đầu:** 4 gợi ý ngắn chỉ vào nút `[+]`, công tắc Gia đình/Của tôi, nút con mắt, Chốt sổ tháng; bỏ qua được, xem lại trong Cài đặt.
- **Dữ liệu mẫu:** nút "Xem thử với dữ liệu mẫu" tạo một gia đình demo tách biệt hoàn toàn, xóa 1 chạm; không bao giờ trộn với dữ liệu thật.
- **Cập nhật phiên bản:** khi có bản mới → thông báo "Có bản cập nhật — Tải lại" (không để người dùng kẹt ở bản cũ do bộ nhớ đệm).
- Có skeleton khi tải; màn hình trống có hướng dẫn bước tiếp theo; lỗi hiển thị bằng tiếng Việt dễ hiểu, không hiện mã lỗi kỹ thuật.
- **Offline:** xem dữ liệu đã tải gần nhất + thêm giao dịch mới (vào hàng đợi). Sửa/xóa/đối soát/chốt sổ cần có mạng (nút mờ kèm giải thích). Hiển thị "Đang offline — X giao dịch chờ đồng bộ"; tự đồng bộ khi có mạng lại hoặc khi mở app (không phụ thuộc Background Sync vì iOS không hỗ trợ ổn định).

## 8. YÊU CẦU PHI CHỨC NĂNG
- **Bảo mật:** RLS mọi bảng; hàm SQL/RPC dùng `security definer` chỉ khi bắt buộc và phải tự kiểm tra `auth.uid()`; header bảo mật cơ bản (CSP, X-Frame-Options); không log số tiền/thông tin tài chính ra console ở production.
- **Hiệu năng:** index theo (`family_id`, `occurred_on`); danh sách phân trang 50 dòng/lần; mục tiêu Lighthouse mobile: PWA đạt, Performance ≥ 85, Accessibility ≥ 90 `[Mục tiêu]`.
- **Vận hành:** kiểm tra chính sách hiện hành của gói miễn phí Supabase (giới hạn dung lượng, tạm dừng project khi không hoạt động, sao lưu) và Vercel; ghi rủi ro + cách xử lý vào SETUP_GUIDE `[Cần kiểm tra]`. Trong app nhắc ADMIN xuất Backup JSON hằng tháng.

## 9. KIỂM THỬ & TIÊU CHÍ HOÀN THÀNH (Definition of Done mỗi Phase)
"Đạt 100%" nghĩa là đồng thời:
1. 100% test pass (Vitest + test RLS + Playwright thuộc Phase đó);
2. `tsc --noEmit` 0 lỗi; lint 0 lỗi;
3. Coverage ≥ 90% cho thư mục logic nghiệp vụ (`src/lib/core` hoặc tương đương);
4. `npm run build` thành công.

Bộ test bắt buộc:
- **Kịch bản kế toán vàng:** trong 1 tháng: lương 30tr; quẹt thẻ tín dụng đi chợ 5tr; trả nợ thẻ 5tr; nạp mục tiêu 2tr (thử cả 2 cách giữ tiền ở 6.5); chi hộ 1tr; hoàn tiền 200k; mua 1 chỉ vàng 8tr. Kết quả bắt buộc: Thu nhập = 30.000.000; Chi tiêu = 4.800.000 (không phải 10tr hay 21tr); Tỷ lệ tiết kiệm = 84%; Tài sản ròng tăng đúng 25.200.000 (trước định giá lại vàng); Phải thu tăng 1.000.000; dư nợ thẻ về 0.
- **Làm tròn:** thu nhập 10.000.003 ₫ chia 6 Lọ → tổng các Lọ đúng 10.000.003 ₫.
- Tất cả dòng của bảng 5.3 và bảng Quick Add 6.2; lịch trả nợ vay; điểm sức khỏe tại các ngưỡng biên.
- **RLS:** 2 gia đình, 3 người dùng giả lập (A1 = ADMIN nhà A, A2 = MEMBER nhà A, B1 = nhà B): B1 không đọc/ghi được bất kỳ dữ liệu nào của nhà A; A2 không thấy Account PRIVATE của A1, kể cả trong số tổng; A2 không sửa được cấu hình Lọ; Realtime không đẩy dữ liệu sang sai người.
- **Offline:** tạo 3 giao dịch khi mất mạng → có mạng lại → đồng bộ đúng 3 bản ghi, không trùng.
- **Mô hình 2 lớp (chế độ Gia đình):** chồng lương 25tr vào tài khoản Riêng, nộp quỹ chung 15tr; vợ lương 12tr vào tài khoản Chung; vợ trả tiền điện 1tr bằng thẻ Riêng, gắn "Cả nhà"; Quỹ chung chi đi chợ 8tr. Kết quả bắt buộc: Thu nhập gia đình = 28.000.000; Chi tiêu gia đình = 9.000.000; số dư Quỹ chung tăng 19.000.000; chồng không thấy tên/số dư tài khoản Riêng của vợ và ngược lại.
- **Dành riêng (earmark):** VCB số dư 50tr, dành 10tr cho "Quỹ Tết" → Số dư VCB vẫn 50tr (khớp app ngân hàng), Khả dụng 40tr; Tài sản ròng không đổi.
- **Kỳ ngân sách:** ngày bắt đầu kỳ = 10 → giao dịch 09/12 thuộc kỳ 10/11–09/12, giao dịch 10/12 thuộc kỳ mới; báo cáo tháng 12 dương lịch vẫn gồm cả hai.
- **Chốt sổ:** sửa giao dịch thuộc tháng đã chốt → phải hiện cảnh báo, ghi audit, snapshot tháng đó chuyển "Cần chụp lại".
- **E2E (Playwright):** khung iPhone (WebKit) và Samsung (Chromium Android): đăng nhập (giả lập), Quick Add, đóng góp quỹ chung, đối soát, nạp mục tiêu, chốt sổ, xuất Excel.

## 10. KẾ HOẠCH THỰC HIỆN (mỗi Phase kết thúc bằng báo cáo + DỪNG)
Nguyên tắc: kiểm chứng rủi ro lớn nhất sớm nhất (cài PWA & đăng nhập trên iPhone thật) và cho Anh Toàn duyệt giao diện trước khi nối dữ liệu thật.
- **Phase 0 — Thiết kế (không viết code ứng dụng):** tạo `docs/DECISIONS.md`; sơ đồ ERD (Mermaid); danh sách bảng/cột/kiểu dữ liệu; ma trận quyền RLS (bảng × vai trò × thao tác); sơ đồ màn hình (sitemap) + mô tả bố cục từng màn; danh sách danh mục chi/thu mặc định kèm Lọ; danh sách test case nghiệp vụ; rủi ro kỹ thuật (OAuth trên iPhone standalone, Push iOS, giới hạn gói miễn phí); câu hỏi cần Anh Toàn trả lời — tối thiểu: (1) xác nhận mô hình 2 lớp 5.5; (2) tên app hiển thị trên màn hình chính (≤ 12 ký tự) và ý tưởng icon; (3) các giá trị `[Giả định]`.
  Bảng tối thiểu: `families`, `family_members`, `invites`, `accounts`, `asset_prices`, `categories`, `jars_config`, `budget_periods`, `transactions` (hỗ trợ split), `events`, `savings_goals`, `goal_earmarks`, `recurring_rules`, `loan_schedules`, `month_closings`, `net_worth_snapshots`, `notifications`, `quick_add_memory`, `audit_log`, `user_settings`.
- **Phase 1 — Nền tảng & Database:** khởi tạo Next.js + TS + Tailwind + khung PWA (manifest, icon, safe-area, service worker, thông báo cập nhật phiên bản); migrations SQL; RLS; seed danh mục & Lọ; script test RLS; **deploy bản preview lên Vercel** để mở được trên điện thoại.
  ⏸ **ĐIỂM CHỜ:** viết trước phần 1 của `SETUP_GUIDE.md` (tạo Supabase project, lấy URL & anon key, tạo Google OAuth Client, cấu hình Redirect URL, tạo tài khoản Vercel) từng bước cho người không chuyên; chờ Anh Toàn điền `.env.local` rồi mới chạy test cần database.
- **Phase 2 — Đăng nhập, Gia đình & Wizard khởi tạo** (mục 6.1). **Điều kiện qua Phase:** Anh Toàn tự cài app lên màn hình chính và đăng nhập Google thành công trên cả iPhone và Samsung thật.
- **Phase 3 — Logic lõi & Unit test:** Quick Add parser; sổ cái 6 loại giao dịch; mô hình 2 lớp (5.5); số dư & dành riêng (earmark); kỳ ngân sách; chia Lọ & tốc độ chi; "Hôm nay có thể chi"; mục tiêu; lịch trả nợ; định giá tài sản; Tài sản ròng; điểm sức khỏe; chốt sổ — đặt trong thư mục logic thuần (không phụ thuộc UI/DB) để test độc lập.
- **Phase 4a — Giao diện mẫu (dữ liệu giả):** dựng đủ các màn chính theo mục 7 (Tổng quan, Thu chi, Quick Add, Tài sản, Ngân sách, Cài đặt) với dữ liệu giả, deploy preview. ⏸ **DỪNG để Anh Toàn duyệt trên điện thoại thật**, sửa theo góp ý rồi mới sang 4b.
- **Phase 4b — Nối dữ liệu thật:** mục 6.2 → 6.6, Privacy/PIN (6.8), Realtime đồng bộ giữa các máy.
- **Phase 5 — Biểu đồ, Sức khỏe tài chính, Excel, Sao lưu, Offline, Thông báo, Snapshot & Chốt sổ:** mục 6.7 → 6.10.
- **Phase 6 — Hoàn thiện & Triển khai:** rà soát bảo mật theo mục 8; Lighthouse; E2E đầy đủ; hoàn thiện `SETUP_GUIDE.md` (Supabase, Google OAuth, deploy Vercel production, cài lên màn hình chính Samsung & iPhone — mô tả từng bước bằng lời); viết `docs/USER_GUIDE.md` tiếng Việt cho người nhà (mỗi tính năng 1 mục ngắn, ngôn ngữ đời thường).
- **Phase 7 — Dùng thử thực tế 7 ngày (UAT):** soạn `docs/UAT_CHECKLIST.md` (~30 việc cả nhà làm thử: nhập chi, đóng góp quỹ chung, đối soát, nạp mục tiêu, chốt sổ, xuất Excel...). Anh Toàn và gia đình dùng thật 7 ngày, gửi lỗi/góp ý → sửa → chốt phiên bản 1.0.

## 11. MẪU BÁO CÁO CUỐI MỖI PHASE
1. **Đã làm:** bảng `Hạng mục | Trạng thái (Xong / Một phần / Chưa) | File chính | Ghi chú`.
2. **Kết quả kiểm tra thật:** số test pass/fail theo nhóm, coverage, kết quả `tsc`, lint, build (dán dòng tóm tắt từ output).
3. **Giả định mới & quyết định** (đã ghi vào DECISIONS.md).
4. **Rủi ro / việc còn tồn.**
5. **Anh Toàn tự kiểm tra thế nào:** lệnh cần chạy (PowerShell) + thao tác cần bấm thử trên màn hình.
6. **Câu hỏi cần Anh Toàn trả lời** trước Phase tiếp theo.

## 12. BACKLOG (KHÔNG làm trong MVP — chỉ để thiết kế DB không chặn đường)
1. Sổ hiếu hỉ: ghi ai mừng/phúng nhà mình bao nhiêu, mình đi ai bao nhiêu, nhắc "đáp lễ".
2. Chụp ảnh hóa đơn/biên lai đính kèm giao dịch (Supabase Storage + RLS), sau đó OCR tự điền.
3. Nhập sao kê ngân hàng (CSV/Excel) có chống trùng.
4. Theo dõi chi phí theo từng con (học phí, sữa, bỉm, khám bệnh) — dựa trên trường "Chi cho ai".
5. Hợp đồng bảo hiểm: phí, ngày đóng, giá trị hoàn lại, người thụ hưởng.
6. Dự báo dòng tiền 30–90 ngày từ định kỳ + lịch trả nợ + đáo hạn.
7. Báo cáo "Họp gia đình cuối tháng": 1 màn tóm tắt so với tháng trước, chia sẻ dạng ảnh.
8. Đăng nhập bằng email (magic link) cho người không dùng Gmail.
9. Tự lấy giá vàng/tỷ giá từ nguồn công khai (chỉ khi có nguồn ổn định, hợp lệ).
10. Nhập giao dịch bằng giọng nói tiếng Việt.
11. Sổ tay tài sản khẩn cấp: nơi để giấy tờ, ngân hàng đang giao dịch, người liên hệ (không lưu mật khẩu/số tài khoản đầy đủ).
12. Nhắc theo lịch âm (giỗ, rằm, mùng 1, Tết) kèm ngân sách dự kiến.
13. Chi tiêu bằng ngoại tệ khi đi nước ngoài (quy đổi theo tỷ giá ngày chi).
14. Nhập dữ liệu ban đầu từ file Excel mẫu (danh sách tài sản, sổ tiết kiệm, khoản nợ).
