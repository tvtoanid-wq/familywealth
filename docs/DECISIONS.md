# DECISIONS.md — Nhật ký quyết định FamilyWealth

> Nhãn: `[Quyết định]` đã chốt · `[Giả định]` tự chọn, rủi ro thấp · `[Cần Anh Toàn xác nhận]` chờ trả lời.
> Mỗi mục ghi ngày. Không xóa mục cũ; thay đổi thì thêm mục mới "Thay thế D-xx".

## A. Môi trường & quy trình (09/12/2026)

| ID | Nội dung | Nhãn |
|---|---|---|
| D-01 | Mã nguồn lưu trên **GitHub repo riêng tư `familywealth`**. Trên máy Windows clone về ổ local (ví dụ `D:\Projects\familywealth`), **không** đặt trong `G:\My Drive` (Google Drive đồng bộ `node_modules`/`.git` dễ hỏng repo). | [Quyết định] — Anh Toàn đồng ý 09/12 |
| D-02 | Tài liệu Phase 0 ở dạng `.md` trong `docs/`, kèm `PHASE0_REPORT.md` tóm tắt để đọc trên điện thoại. | [Quyết định] — Anh Toàn đồng ý 09/12 |
| D-03 | Người dùng thật: 2 vợ chồng; chồng Samsung (Android/Chrome), vợ iPhone (iOS/Safari). Ưu tiên test OAuth & Push trên iPhone sớm (Phase 1–2). | [Quyết định] |
| D-04 | Anh Toàn chưa có tài khoản Supabase / Vercel / Google Cloud. Phase 1 viết SETUP_GUIDE phần 1 hướng dẫn tạo từ đầu (dùng tài khoản Gmail hiện có). | [Quyết định] |
| D-05 | Hai Supabase project: `familywealth-dev` và `familywealth-prod`. Gói miễn phí tạm dừng project sau 7 ngày ít hoạt động (khôi phục được trong 1 năm) — project dev sẽ hay bị dừng, chấp nhận; prod dùng hằng ngày nên ít rủi ro. | [Quyết định] — nguồn: supabase.com/docs/guides/platform/free-project-pausing (đọc 09/12/2026) |

## B. Thư viện (phiên bản chốt cụ thể ở Phase 1, sau khi kiểm tra lại)

| ID | Nội dung | Nhãn |
|---|---|---|
| D-10 | Next.js nhánh **16.x** (bản mới nhất tại thời điểm viết: 16.5, phát hành 02/12/2026). Next.js có đợt vá bảo mật định kỳ ngày **15/12/2026** → Phase 1 cài bản vá mới nhất sau ngày này và ghi số phiên bản chính xác. | [Quyết định] — nguồn: nextjs.org/blog |
| D-11 | PWA/Service Worker: **Serwist** (`@serwist/next`, kế thừa next-pwa). Next 16 build mặc định bằng Turbopack → Phase 1 phải kiểm tra tài liệu `serwist.pages.dev/docs/next/turbo`; nếu chưa tương thích thì build bằng webpack hoặc tự viết SW tối giản theo hướng dẫn PWA chính thức của Next.js. | [Cần kiểm tra ở Phase 1] |
| D-12 | Auth: `@supabase/ssr` (phiên bằng cookie) theo hướng dẫn chính thức Supabase cho App Router. | [Quyết định] |
| D-13 | Còn lại theo PLAN mục 4: Tailwind, lucide-react, Recharts, zod, date-fns + date-fns-tz, exceljs, Vitest, Playwright, `idb` (IndexedDB), `web-push` (gửi Push). | [Quyết định], phiên bản ghi ở Phase 1 |
| D-14 | Cron: dùng **Supabase `pg_cron` + Edge Function** (snapshot cuối tháng, nhắc hạn, bản tin tuần). Lý do: chạy sát dữ liệu, không phụ thuộc giới hạn cron gói Vercel Hobby. | [Quyết định] |

## C. Mô hình dữ liệu

| ID | Nội dung | Nhãn |
|---|---|---|
| D-20 | **Một bảng `accounts`** cho mọi loại, cột riêng theo loại để nullable + ràng buộc `CHECK` theo `account_type` (thay vì 9 bảng con). Lý do: truy vấn số dư/Tài sản ròng đơn giản, RLS chỉ viết 1 lần. | [Quyết định] |
| D-21 | **Quy ước dấu số dư:** số dư sổ cái của mọi Account = Σ vào − Σ ra. Tài sản dương; nợ (CREDIT_CARD, LOAN) có số dư **âm**, hiển thị "Dư nợ = −số dư". Quẹt thẻ = tiền ra khỏi thẻ → dư nợ tăng; trả thẻ = tiền vào thẻ → dư nợ giảm. Tài sản ròng = Σ giá trị tất cả Account (nợ tự trừ). | [Quyết định] |
| D-22 | Tài sản theo số lượng (GOLD, FOREIGN_CURRENCY, STOCK, FUND): sổ cái giữ **giá vốn (₫)**, cột `quantity_delta numeric(20,6)` trên giao dịch giữ **số lượng**. Giá trị thị trường = số lượng × giá mới nhất `asset_prices`. Tài sản ròng dùng giá thị trường nếu có giá, chưa có giá → dùng giá vốn. | [Quyết định] |
| D-23 | REAL_ESTATE, VEHICLE, OTHER_ASSET: sổ cái giữ giá vốn; giá trị ước tính lưu ở `asset_valuations` (lịch sử). Tài sản ròng dùng giá ước tính mới nhất, chưa có → giá vốn. | [Quyết định] |
| D-24 | SAVINGS_DEPOSIT: Tài sản ròng chỉ tính gốc (số dư sổ cái); lãi dự tính hiển thị riêng, không lưu sổ. | [Quyết định] — theo PLAN 6.6 |
| D-25 | Giao dịch = `transactions` (phần đầu: loại, ngày, tài khoản, tổng tiền) + `transaction_lines` (dòng danh mục). Giao dịch không tách vẫn có đúng 1 dòng. Trigger hoãn (deferred) kiểm tra Σ dòng = tổng. TRANSFER/ADJUSTMENT có 0 dòng. | [Quyết định] |
| D-26 | Số dư: tính bằng view `v_account_balances` (không cache) ở MVP. Gia đình 2 người, vài nghìn giao dịch/năm → đủ nhanh với index. Chỉ thêm cache + trigger khi đo thấy chậm. | [Quyết định] |
| D-27 | Mục tiêu tích lũy cách (b) "dành riêng": bảng `goal_earmarks` (+ nạp / − rút). Khả dụng = Số dư − Σ earmark của tài khoản. Không cho Σ earmark vượt số dư (kiểm tra khi nạp). | [Quyết định] |
| D-28 | Xóa mềm `deleted_at` trên mọi bảng nghiệp vụ; `audit_log` ghi bằng trigger chung (before/after dạng `jsonb`). | [Quyết định] |
| D-29 | Chống trùng đồng bộ offline: `UNIQUE (family_id, client_id)` trên `transactions`; ghi bằng `upsert ... on conflict do nothing`. | [Quyết định] |
| D-30 | Mã mời: 6 ký tự từ bảng chữ `ABCDEFGHJKMNPQRSTUVWXYZ23456789` (bỏ 0/O/1/I/L), hạn 7 ngày, tối đa 5 lần nhập sai / 15 phút / người dùng. | [Giả định] |

## D. Quyền riêng tư & RLS

| ID | Nội dung | Nhãn |
|---|---|---|
| D-40 | Hàm trợ giúp `is_family_member(family_id)`, `is_family_admin(family_id)`, `can_see_account(account_id)` (`security definer`, `stable`, tự kiểm tra `auth.uid()`). | [Quyết định] |
| D-41 | **Che phía tài khoản riêng của người khác:** client **không** đọc trực tiếp bảng `transactions`; chỉ đọc qua view `v_transactions` (security barrier) — cột `from_account_id`/`to_account_id` thuộc Account người xem không được thấy được thay bằng `NULL` + nhãn "Tài khoản riêng của <tên>". Lý do: RLS chỉ lọc dòng, không che được cột. | [Quyết định] |
| D-42 | Mọi số tổng hợp (Tổng quan, Lọ, Tài sản ròng, Sức khỏe, Excel, snapshot) tính bằng **hàm SQL nhận tham số `view_mode` ('FAMILY' / 'MINE')**, bên trong chỉ cộng Account người gọi được thấy. Không tính tổng ở client từ dữ liệu thô. | [Quyết định] |
| D-43 | Realtime: chỉ phát sự kiện bảng đã bật RLS; client nhận sự kiện xong gọi lại view/hàm (không dùng payload thô để hiển thị). | [Quyết định] |

## E. Mô hình 2 lớp (PLAN 5.5)

| ID | Nội dung | Nhãn |
|---|---|---|
| D-50 | Áp dụng mô hình 2 lớp như PLAN 5.5. Công thức chế độ Gia đình: **Thu nhập GĐ** = INCOME vào Account Chung + Đóng góp (TRANSFER Riêng→Chung) + EXPENSE `is_family_expense` trả từ Riêng − Rút quỹ (TRANSFER Chung→Riêng, hiển thị dòng riêng). **Chi tiêu GĐ** = EXPENSE từ Account Chung + EXPENSE `is_family_expense` từ Riêng − REFUND tương ứng. Kiểm chứng tay với kịch bản mục 9: Thu 28tr, Chi 9tr, Quỹ chung +19tr ✓. | [Quyết định] — Anh Toàn xác nhận 09/12 (Q1) |

## F. Giả định nghiệp vụ còn mở (chờ Anh Toàn duyệt — xem `07_QUESTIONS.md`)

| ID | Nội dung | Nhãn |
|---|---|---|
| D-60 | Lọ FFA (Tự do tài chính) và LTSS (Tiết kiệm dài hạn) ít khi có "chi tiêu". Đề xuất tính "đã dùng" của 2 Lọ này = tiền **chuyển** vào Account đầu tư (FFA) / sổ tiết kiệm + nạp mục tiêu (LTSS) trong kỳ, cộng chi tiêu danh mục gắn Lọ đó. PLAN chưa quy định. | [Quyết định] — Anh Toàn đồng ý 09/12 (Q4) |
| D-61 | REFUND bắt buộc chọn danh mục gốc (mặc định = danh mục của giao dịch được hoàn nếu chọn được) → trừ vào Lọ của danh mục đó. | [Giả định] |
| D-62 | Các ngưỡng PLAN đánh `[Giả định]` (tốc độ chi 1,15/1,30; trạng thái mục tiêu 95%; trọng số sức khỏe 40/35/25; giờ yên lặng 22:00–07:00; công thức "Hôm nay có thể chi") giữ nguyên làm mặc định, cho chỉnh trong Cài đặt. | [Quyết định] — Anh Toàn đồng ý 09/12 (Q7) |

## G. Câu trả lời Phase 0 (Anh Toàn duyệt "đồng ý với đề xuất" — 09/12/2026)

| ID | Nội dung | Nhãn |
|---|---|---|
| D-70 | Q2: Tên app trên màn hình chính **"Ví Nhà Mình"** (11 ký tự). Tên mã nguồn/repo vẫn là `familywealth`. | [Quyết định] |
| D-71 | Q3: Icon = ngôi nhà trắng + đồng xu vàng trên nền tím chàm `#4F46E5`. Bản tạm sinh bằng `scripts/make-icons.py`; có thể thay bằng icon thiết kế sau. | [Quyết định] |
| D-72 | Q5: Phương thức trả nợ vay: `EQUAL_PRINCIPAL` (gốc đều, lãi trên dư nợ giảm dần), `ANNUITY` (trả đều hằng tháng), `OTHER` (nhập tay lịch). | [Quyết định] |
| D-73 | Q6: Danh mục mặc định theo `04_DEFAULT_CATEGORIES.md`. | [Quyết định] |
| D-74 | Q8: Ngày bắt đầu kỳ ngân sách mặc định = 1 (đổi được trong Cài đặt). | [Quyết định] |
| D-75 | Q9: iPhone của vợ Anh chạy **iOS 18.7.12** (Anh Toàn xác nhận 09/12) → đủ điều kiện PWA standalone và Web Push (cần ≥ 16.4). | [Đã xác minh – Anh Toàn] |
| D-76 | Q10: Anh Toàn là ADMIN; vợ là MEMBER. | [Quyết định] |

## H. Phase 1 (09/12/2026)

| ID | Nội dung | Nhãn |
|---|---|---|
| D-80 | Phiên bản đã cài: Next.js **16.5.1**, React 19.3.1, TypeScript 5, Tailwind CSS 4.3.3, `@supabase/ssr` 0.12.7, `@supabase/supabase-js` 2.120.0, zod 4.6.7, date-fns 4.4 + `@date-fns/tz` 1.5, lucide-react 1.89, Serwist (`serwist`, `@serwist/turbopack`) 9.6.0, Vitest 5.1.2, pg 8.23, Supabase CLI 3.5.0 (qua `npx`). Node ≥ 22. | [Quyết định] |
| D-81 | Next.js sẽ phát hành bản vá bảo mật ngày 15/12/2026 → nâng `next` lên bản vá mới nhất. Kiểm tra 09/12: `latest` vẫn là 16.5.1 (phát hành 07/12) nên chưa có gì để nâng; làm ngay khi bản vá ra (theo dõi trong BACKLOG). | [Quyết định] |
| D-15 | Test RLS chạy trên **Postgres tạm** (local hoặc GitHub Actions) với file giả lập `tests/db/supabase-stub.sql` (schema `auth`, `auth.uid()`, role `anon/authenticated`, quyền mặc định như Supabase). Không bao giờ chạy test xóa/tạo DB trên Supabase cloud (helper chặn host khác localhost). Test Realtime (RLS-07) cần Supabase thật → làm ở Phase 4b. | [Quyết định] |
| D-16 | Tắt `cacheComponents` của Next 16: app dữ liệu riêng từng người (cookie) và route service worker của Serwist cần route segment config không tương thích. | [Quyết định] |
| D-17 | Service worker: Serwist bản Turbopack (route `/serwist/sw.js`), `skipWaiting: false` + banner "Có bản cập nhật — Tải lại" gửi `SKIP_WAITING`. Tắt SW khi `npm run dev`. | [Quyết định] |
| D-18 | Next 16 đổi `middleware.ts` → `src/proxy.ts`: chỉ làm mới phiên Supabase (cookie); kiểm tra quyền thật nằm ở RLS. | [Quyết định] |
| D-19 | Biến môi trường dùng **Publishable key** (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, dạng `sb_publishable_...`; anon key cũ vẫn dùng được). Code từ chối nếu dán nhầm `sb_secret_`. | [Quyết định] |
| D-31 | "Số dư đầu kỳ" và "Chênh lệch đối soát" KHÔNG là danh mục mà là `adjustment_reason` (OPENING / RECONCILE) của giao dịch ADJUSTMENT. "Lãi/lỗ đầu tư" tách thành 2 danh mục hệ thống: "Lãi đầu tư (bán tài sản)" (thu) và "Lỗ đầu tư" (chi, không thuộc Lọ). Seed thực tế: 33 danh mục chi + 10 danh mục thu. | [Quyết định] |
| D-32 | Mỗi người dùng chỉ thuộc **1 gia đình** tại một thời điểm (tạo mới hoặc tham gia đều bị chặn nếu đang ở gia đình khác). | [Giả định] |
| D-33 | Client không được cấp quyền đọc cột `from_account_id`/`to_account_id` trên bảng `transactions` gốc (column privilege) — chỉ đọc qua `v_transactions`. Hàm `account_ledger_balance` trả `null` nếu người gọi không thấy Account. | [Quyết định] |
| D-34 | Ghi giao dịch trực tiếp vào bảng (có RLS) ở Phase 1–3; Phase 4b chuyển sang RPC `security definer` để ghi giao dịch + dòng tách trong 1 lần gọi. | [Giả định] |
| D-35 | CI GitHub Actions (`.github/workflows/ci.yml`): typecheck → lint → unit + coverage → test RLS (Postgres 16) → build, chạy mỗi lần push/PR. | [Quyết định] |

## I. Phase 2 — Đăng nhập, Gia đình & Wizard (09/12/2026)

| ID | Nội dung | Nhãn |
|---|---|---|
| D-90 | Đăng nhập Google bằng **chuyển trang** (redirect, luồng PKCE), không dùng popup. Trang `/auth/callback`: nếu đổi code lỗi nhưng đã có phiên (iPhone standalone đôi khi gọi callback 2 lần) thì vẫn coi là thành công. Thêm `prompt=select_account` để 2 vợ chồng dùng chung máy chọn đúng tài khoản. | [Quyết định] |
| D-91 | Service worker không bao giờ cache `/auth/*` (NetworkOnly). | [Quyết định] |
| D-92 | Proxy chỉ chặn người **chưa đăng nhập** (→ `/login?next=`). Điều hướng theo gia đình/wizard làm trong từng trang (`guardPage`) để không truy vấn DB ở mọi request. Tham số `next` được lọc chống chuyển hướng ra ngoài (`safeNextPath`). | [Quyết định] |
| D-93 | Tạo tài khoản + "Số dư đầu kỳ" qua 1 RPC `create_account_with_opening` (**SECURITY INVOKER** → RLS vẫn áp dụng, chủ sở hữu luôn là người gọi). Nợ (thẻ tín dụng, khoản vay) ghi ADJUSTMENT tiền **ra** → số dư âm. Vàng/ngoại tệ/CK lưu cả số lượng (`quantity_delta`) và giá trị ước tính tại ngày khai báo. | [Quyết định] |
| D-94 | Wizard đánh dấu xong trong `user_settings.onboarding_done = {done: true}`. "Bỏ qua tất cả" cũng tính là xong; mục bỏ qua thêm lại sau. Wizard chưa có nút sửa/xóa mục đã khai — sửa ở màn Tài sản (Phase 4b). | [Giả định] |
| D-95 | Mời qua email (PLAN 6.1): MVP **không gửi email** (cần dịch vụ gửi mail, thêm chi phí & cấu hình). Thay bằng nút **Chia sẻ** (Zalo/Messenger/SMS) gửi kèm link app + mã. Cột `invites.email` giữ để làm sau. | [Giả định — cần Anh Toàn đồng ý] |
| D-96 | Rời gia đình = RPC `leave_family` (đặt `left_at`, bỏ ví mặc định). Account Riêng vẫn thuộc người đó; Account Chung ở lại. Người quản lý duy nhất không rời được. Phải gõ "RỜI" để xác nhận. | [Quyết định] |
| D-97 | Đăng xuất mọi thiết bị = `signOut({scope: 'global'})` (thu hồi refresh token). Máy đang mở app có thể còn vào được tối đa đến khi access token hết hạn (mặc định 1 giờ). | [Đã xác minh – tài liệu Supabase Auth] |
| D-98 | Mô hình 50/30/20 và "Tự đặt" ở Phase 2 chỉ lưu lựa chọn (`families.budget_model`); cách tính ngân sách tương ứng làm ở Phase 3. | [Giả định] |
| D-99 | Ảnh đại diện: mặc định lấy ảnh Google (cập nhật mỗi lần đăng nhập); người dùng có thể **chọn ảnh từ điện thoại** — ảnh được cắt vuông, thu nhỏ 192×192 JPEG ngay trên máy rồi lưu dạng data URL trong `family_members.avatar_url` (≤ 60 KB, ràng buộc DB chỉ nhận https:// hoặc data:image/jpeg|png|webp). Không dùng Supabase Storage để khỏi thêm cấu hình. Cờ `avatar_custom` để đăng nhập lại không ghi đè ảnh tự chọn. | [Quyết định — Anh Toàn yêu cầu 09/12] |
| D-100 | Tên mặc định theo thứ tự Việt "Họ Đệm Tên" ghép từ `family_name` + `given_name` của Google (Google trả "Toàn Trần Văn"). Sửa được tên hiển thị trong Cài đặt. Chữ cái thay ảnh = chữ đầu của **tên** (từ cuối). | [Quyết định] |
| D-101 | Google Auth Platform để ở chế độ **Testing** + danh sách test users (tối đa 100). Không Publish được vì Branding đòi tên miền riêng + trang chính sách bảo mật; `*.vercel.app` không đăng ký làm authorized domain được. Người nhà mới dùng Gmail khác → phải thêm vào test users. | [Đã xác minh – Google Cloud Console 09/12] |
| D-102 | Mô hình 50/30/20 quy về 6 Lọ: Thiết yếu 50 · Hưởng thụ 20 + Cho đi 5 + Giáo dục 5 (= "Muốn" 30) · Tiết kiệm dài hạn 10 + Tự do tài chính 10 (= "Tiết kiệm" 20). Mô hình "Tự đặt" bắt buộc tổng đúng 100%. | [Quyết định] — Anh Toàn đồng ý 09/12 |
| D-103 | Chế độ "Của tôi" chỉ tính thu/chi phát sinh trên **TK Riêng của chính người xem**; chi từ Quỹ chung là của gia đình (không tính vào "Của tôi"); khoản nộp/rút quỹ chung hiện ở dòng riêng. Số dư & Tài sản ròng chế độ này = Chung + Riêng của mình. | [Quyết định] — Anh Toàn đồng ý 09/12 |
| D-104 | Chi từ TK Riêng gắn "Cả nhà" tính vừa là Chi của gia đình, vừa là Thu (đóng góp) của người trả; hoàn tiền khoản đó đảo ngược cả hai. Thu nhập vào TK Chung trực tiếp **không** tính là "đóng góp" của ai (L2-04). | [Quyết định từ PLAN 5.5] |
| D-105 | Quick Add: số < 1.000 không đơn vị hiểu là nghìn đồng và **luôn hỏi xác nhận**; số lẻ không đơn vị ("1.5") không đoán; "tỉ" và "xị" chỉ nhận khi gõ có dấu (tránh "ti vi"). Không bao giờ tự lưu giao dịch. | [Quyết định] |
| D-106 | Lịch trả nợ: kỳ 1 đến hạn sau đúng 1 tháng kể từ ngày giải ngân; lãi mỗi kỳ = dư nợ đầu kỳ × lãi/12, làm tròn đồng; kỳ cuối trả hết gốc nên bù chênh lệch làm tròn. Niên kim: số tiền trả đều làm tròn đồng. | [Giả định] |
| D-107 | Mục tiêu: "còn n tháng" = số tháng nguyên tới hạn (tối thiểu 1 khi chưa quá hạn); quá hạn mà chưa đủ → cần góp hết trong 1 tháng. Mức "lẽ ra phải có" tính tuyến tính theo ngày từ ngày bắt đầu đến hạn. | [Giả định] |
| D-108 | Điểm sức khỏe: mỗi thành phần làm tròn 2 số lẻ; thu nhập tháng = 0 → không chấm điểm tổng (hiện "Chưa có thu nhập tháng này"); chưa có chi tiêu → runway chưa tính (0 điểm). Cảnh báo DTI so sánh bằng số nguyên. | [Giả định] |
| D-109 | "Hôm nay có thể chi" làm tròn xuống đồng; nếu âm thì hiển thị 0 và báo số đã vượt. Hóa đơn chưa trả tính cả khoản quá hạn nằm trong kỳ. | [Giả định] |
| D-110 | Chốt tháng: chỉ chốt được tháng dương lịch đã kết thúc, chưa chốt và các tháng trước (từ tháng đầu có dữ liệu) đã chốt; tháng đã chốt khóa sửa/xóa giao dịch cho đến khi mở lại. | [Giả định] |
| D-111 | Giá trị tài sản: định giá thay thế giá vốn (vàng, CK, BĐS…); sổ tiết kiệm chỉ tính gốc; lãi dồn tích chỉ để hiển thị. Chia tiền theo phần dư lớn nhất dùng BigInt, không dùng số thực. | [Quyết định từ PLAN 5.1/5.4] |
| D-112 | Khoản vay mới mặc định **trả đều (niên kim)**; cho chọn lại gốc đều hoặc tự nhập. Danh mục→Lọ giữ nguyên (Học phí con = Thiết yếu; Mua sắm lớn = Tiết kiệm dài hạn). | [Quyết định] — Anh Toàn đồng ý 09/12 |
| D-113 | Biểu đồ năm ở Tổng quan: phương án B — 3 tab (Thu vs Chi theo tháng · Chi theo Lọ/danh mục · Thu theo nguồn: Lương/Thưởng/Đóng góp/Khác), cùng một hàm `buildYearSeries`. | [Quyết định] — Anh Toàn giao em chọn 09/12 |
| D-114 | Đồng bộ ≥ 2 máy: phương án A — Supabase Realtime **Broadcast** theo kênh riêng `family:<id>` (trigger DB gửi thông báo, policy trên `realtime.messages`), máy nhận chỉ `router.refresh()` (gộp 400 ms) để luôn đọc lại qua RLS; dự phòng làm mới khi mở lại app/có mạng. Không đẩy dữ liệu qua kênh. | [Quyết định] — chưa kiểm chứng được trên Supabase thật |
| D-115 | Lưu giao dịch qua RPC `create_transaction` (giao dịch + dòng danh mục trong **một** transaction DB, idempotent theo `client_id`). Xóa = xóa mềm (`deleted_at`), có nhật ký. | [Quyết định] |
| D-116 | Hàng đợi offline: lưu `localStorage` (tối đa 200), tự gửi khi có mạng/mở lại app; lỗi nghiệp vụ → bỏ mục đó, lỗi mạng → dừng giữ lại. Giao dịch gửi lại không tạo trùng nhờ `client_id`. | [Quyết định] |
| D-117 | PIN 4 số: PBKDF2-SHA256 150.000 vòng + muối ngẫu nhiên, lưu `localStorage` **từng máy** (không đồng bộ, không lên server); khóa khi mở app và sau N phút rời app (mặc định 1 phút); sai 5 lần chờ 30 giây, 8 lần chờ 5 phút. Quên PIN → đăng xuất rồi đăng nhập lại Google và xóa dữ liệu site. | [Giả định] |
| D-118 | Dữ liệu thật: số dư lấy từ `v_account_balances` (không tự cộng lại vì có giao dịch ẩn của TK Riêng người khác); giao dịch chi cho cả nhà từ TK Riêng của người kia được thêm "TK giữ chỗ ẩn" chỉ để tính Chi cả nhà (D-41/D-104). Hóa đơn định kỳ coi là chưa trả đến khi `next_due_on` lùi sang kỳ sau. Thu nhập dự kiến = thu thực tế (chưa có cấu hình AVG3/MANUAL — làm ở Phase 5). | [Giả định] |
| D-119 | Chi hộ (REIMBURSEMENT): tự tìm/tạo tài khoản Phải thu "Phải thu: <tên>" theo tên người nợ. | [Giả định] |
| D-120 | Phase 5 tách đôi: **5a** Excel + sao lưu/khôi phục + tìm/lọc/sửa Thu chi + giao diện (Sáng/Tối/Chữ lớn); **5b** thông báo + cron + Chốt sổ + snapshot. Lý do: mục 6.7→6.10 quá lớn cho một lần duyệt. | [Quyết định] |
| D-121 | Excel xuất ở máy chủ bằng exceljs (`/api/export`), theo chế độ xem đang chọn, dữ liệu đã qua RLS; dòng tổng là công thức SUM/SUMIF/`B−D`, không ghi số cứng. Điểm sức khỏe & % hoàn thành mục tiêu là số/công thức tính sẵn. | [Quyết định từ PLAN 6.8] |
| D-122 | Khôi phục sao lưu **chỉ thêm lại giao dịch còn thiếu** (theo `client_id`), không ghi đè/xóa gì; bỏ qua giao dịch có ví không còn/không có quyền; dữ liệu Chung chỉ ADMIN khôi phục; bắt buộc xem trước + gõ "KHÔI PHỤC". Khôi phục tài khoản/mục tiêu/sự kiện bị xóa: chưa làm (tệp có lưu để tham chiếu). | [Giả định] |
| D-123 | Sửa giao dịch: chỉ **ngày và ghi chú**; muốn đổi số tiền/ví/danh mục thì xóa rồi nhập lại, để sổ cái và dòng danh mục luôn khớp. | [Giả định] |
| D-124 | Giao diện Sáng/Tối/Theo máy và Chữ lớn lưu `localStorage` từng máy, áp trước khi vẽ (script nhỏ trong `<head>`). Cỡ chữ cố định bằng px (nhãn 11–13px) chưa phóng theo Chữ lớn. | [Giả định] |
| D-125 | **Người chi** (phương án B): cột `transactions.paid_by_user_id`, mặc định người nhập; chi từ TK Riêng → luôn là chủ TK (máy chủ ép, kể cả khi client gửi khác); người chi phải là thành viên. Giao dịch cũ: coi người nhập là người chi. | [Quyết định] — Anh Toàn đồng ý 09/12 |
| D-126 | Âm lịch tính tại chỗ (thuật toán thiên văn Hồ Ngọc Đức, UTC+7, năm 1900–2199), hiện ở đầu trang và ô chọn ngày; đã đối chiếu 09/12/2026 = 1/11 Bính Ngọ, mùng 1 Tết 2024–2027, tháng nhuận 6/2025. | [Đã xác minh – test] |
| D-127 | 10 nhóm danh mục có màu (mang từ app cũ) ánh xạ theo **tên** danh mục mặc định; danh mục tự thêm → "Chi phí khác". Không đổi bộ danh mục chi tiết hay Lọ. | [Quyết định] |
| D-128 | Ngân sách theo nhóm: bảng `group_budgets` (mỗi nhóm một số tiền/tháng), chỉ ADMIN sửa. Báo cáo "Theo nhóm" tính theo kỳ ngân sách hiện tại; chế độ Gia đình = chi từ Quỹ chung + chi cho cả nhà từ TK Riêng, chế độ Của tôi = chi từ TK Riêng của mình (D-103). Chi gắn Sự kiện vẫn tính ở báo cáo này. | [Giả định] |
| D-129 | Thông báo (6.9) chia hai: **trong app** làm ngay — nhắc tính trực tiếp từ dữ liệu khi mở app (hóa đơn, nợ, thẻ, sổ tiết kiệm đến hạn 7 ngày; Lọ báo đỏ/vàng; chốt sổ; ví lâu chưa đối soát; bản tin tuần Chủ nhật; mùng 1/rằm và đếm ngược Tết), trạng thái "đã đọc" lưu từng máy. **Web Push** (thông báo ra màn hình khóa) chưa làm vì cần khóa VAPID + khóa `service_role` + cron — chờ Anh đồng ý thiết lập (khuyến nghị Vercel Cron, gói miễn phí 1 lần/ngày là đủ cho nhắc theo ngày). | [Quyết định] — chọn 1 cron: Vercel Cron khi làm Push |
| D-130 | Giờ yên lặng 22:00–07:00 chỉ áp dụng cho Push (sau này); nhắc trong app không bị ảnh hưởng. | [Giả định] |
| D-131 | Chốt sổ: tháng chốt = tháng dương lịch đã kết thúc, theo thứ tự từ tháng đầu có dữ liệu. ADMIN chốt phần Chung, mỗi người tự chốt phần Riêng. Chốt = ghi `month_closings` + snapshot FINAL trong một lệnh (`close_month`, SECURITY DEFINER sau khi tự kiểm quyền). Tháng đã chốt **khóa cứng ở CSDL**: thêm/sửa/xóa giao dịch chạm ví của phạm vi đó bị `MONTH_CLOSED`; mở lại (`reopen_month`) chỉ ADMIN (Chung) / chính chủ (Riêng) và snapshot chuyển "Cần chụp lại". Khác PLAN 6.10 (cho sửa kèm cảnh báo): theo D-110 chọn khóa cứng cho an toàn số liệu. | [Quyết định] |
| D-132 | Snapshot chỉ ghi khi chốt sổ (FINAL); chưa có snapshot "Tạm tính" tự động cuối tháng vì cần cron — làm cùng Push. Giá tài sản trong snapshot lấy theo ngày chốt (ghi ở `prices_as_of`). | [Giả định] |
| D-133 | Rà soát bảo mật Phase 6: thêm bộ test tĩnh lược đồ `security-audit` (RLS mọi bảng; hàm SECURITY DEFINER đều `search_path=""`; anon không có quyền bảng/view; RPC ghi không mở cho anon/public; không cột mật khẩu/PIN/số thẻ). Phát hiện thật: bảng tạo sau migration 0004 (vd `group_budgets`, `month_closings`, `net_worth_snapshots`) nhận quyền mặc định cho `anon` → migration 0010 thu hồi toàn bộ quyền anon trên `public` và đặt default privileges. RLS vẫn chặn nên chưa lộ dữ liệu, nhưng bỏ quyền thừa theo nguyên tắc tối thiểu. | [Đã xác minh – test DB] |
| D-134 | `npm audit` 8 lỗ hổng (đều từ phụ thuộc con của exceljs) → xử lý bằng `overrides` (uuid, unzipper, glob) + `serverExternalPackages: ["exceljs"]`. Kết quả audit 0; build + test Excel đạt. Rủi ro: ép phiên bản phụ thuộc con có thể lệch API; đã có test xuất Excel. | [Đã xác minh] |
| D-135 | Thu chi phân trang **phía máy khách 50 dòng/lần** + nút "Xem thêm"; vẫn nạp tối đa 5.000 giao dịch gần nhất từ máy chủ (đủ nhiều năm cho 2 người). Phân trang phía máy chủ để Backlog nếu dữ liệu lớn. | [Giả định] |
| D-136 | Nhắc sao lưu: Quản lý được nhắc trong 7 ngày đầu mỗi tháng (không lưu "lần sao lưu cuối" nên không biết đã sao lưu chưa; nhắc theo lịch). | [Giả định] |
| D-137 | E2E Phase 6 chạy bằng `scripts/e2e-smoke.mjs` (Playwright, Chromium: Pixel 7 và iPhone 14 giả lập viewport/UA). **Không có WebKit thật** trong môi trường này nên chưa kiểm được Safari/iOS; đăng nhập thật chưa chạy được vì cần Supabase. Biểu đồ năm chỉ nạp khi cuộn tới (IntersectionObserver). | [Đã xác minh phạm vi] |
