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
| D-50 | Áp dụng mô hình 2 lớp như PLAN 5.5. Công thức chế độ Gia đình: **Thu nhập GĐ** = INCOME vào Account Chung + Đóng góp (TRANSFER Riêng→Chung) + EXPENSE `is_family_expense` trả từ Riêng − Rút quỹ (TRANSFER Chung→Riêng, hiển thị dòng riêng). **Chi tiêu GĐ** = EXPENSE từ Account Chung + EXPENSE `is_family_expense` từ Riêng − REFUND tương ứng. Kiểm chứng tay với kịch bản mục 9: Thu 28tr, Chi 9tr, Quỹ chung +19tr ✓. | **[Cần Anh Toàn xác nhận]** |

## F. Giả định nghiệp vụ còn mở (chờ Anh Toàn duyệt — xem `07_QUESTIONS.md`)

| ID | Nội dung | Nhãn |
|---|---|---|
| D-60 | Lọ FFA (Tự do tài chính) và LTSS (Tiết kiệm dài hạn) ít khi có "chi tiêu". Đề xuất tính "đã dùng" của 2 Lọ này = tiền **chuyển** vào Account đầu tư (FFA) / sổ tiết kiệm + nạp mục tiêu (LTSS) trong kỳ, cộng chi tiêu danh mục gắn Lọ đó. PLAN chưa quy định. | [Cần Anh Toàn xác nhận] |
| D-61 | REFUND bắt buộc chọn danh mục gốc (mặc định = danh mục của giao dịch được hoàn nếu chọn được) → trừ vào Lọ của danh mục đó. | [Giả định] |
| D-62 | Các ngưỡng PLAN đánh `[Giả định]` (tốc độ chi 1,15/1,30; trạng thái mục tiêu 95%; trọng số sức khỏe 40/35/25; giờ yên lặng 22:00–07:00; công thức "Hôm nay có thể chi") giữ nguyên làm mặc định, cho chỉnh trong Cài đặt. | [Cần Anh Toàn xác nhận] |
