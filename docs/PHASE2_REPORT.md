# BÁO CÁO PHASE 2 — ĐĂNG NHẬP, GIA ĐÌNH & WIZARD (09/12/2026)

## 1. Đã làm
| Hạng mục | Trạng thái | File chính | Ghi chú |
|---|---|---|---|
| Đăng nhập Google 1 chạm (PKCE, chuyển trang) | Xong | `src/app/login/*`, `src/app/auth/callback/route.ts` | Callback chịu được iPhone gọi 2 lần (D-90) |
| Chặn trang khi chưa đăng nhập, chống chuyển hướng ra ngoài | Xong | `src/proxy.ts`, `src/lib/core/auth-routing.ts`, `src/lib/session.ts` | D-92 |
| Tạo gia đình / tham gia bằng mã mời 6 ký tự | Xong | `src/app/onboarding/*` | Ô mã tự viết hoa, báo lỗi tiếng Việt, khóa sau 5 lần sai (có từ Phase 1) |
| Tạo, chia sẻ (Zalo/Messenger), thu hồi mã mời | Xong | `src/app/settings/*` | Mời qua email: chưa làm (D-95) |
| Wizard 5 bước cho ADMIN, bỏ qua từng bước | Xong | `src/app/onboarding/wizard/*`, `src/lib/core/accounts.ts` | 14 loại tài khoản, form tự dựng theo loại; tóm tắt Tài sản ròng ban đầu |
| Số dư đầu kỳ ghi ADJUSTMENT "OPENING" (nợ ghi âm) | Xong | `supabase/migrations/20261209000005_onboarding.sql` | 1 RPC nguyên tử, RLS vẫn áp dụng (D-93) |
| Wizard rút gọn cho thành viên mới | Xong | `src/app/onboarding/member/*` | Chọn ví mặc định, thêm ví Riêng, 4 mẹo |
| Rời gia đình (TK Riêng đi theo người, TK Chung ở lại) | Xong | RPC `leave_family`, `src/app/settings/*` | Gõ "RỜI" để xác nhận |
| Đăng xuất máy này / mọi thiết bị | Xong | `src/app/auth/signout/route.ts` | D-97 |
| Danh mục mặc định kiểu Việt Nam | Xong (từ Phase 1) | `seed_family_defaults` | 33 chi + 10 thu |
| Nâng Next.js lên bản vá 15/12 | **Chưa** | — | Bản vá chưa phát hành (latest = 16.5.1). Làm ngay khi ra (D-81) |
| Đăng nhập thật trên iPhone/Samsung đã cài app | **Chờ Anh thử** | — | Điều kiện qua Phase 2 |
| Deploy bản Phase 2 + migration 0005 lên Supabase | **Chờ** | SETUP Bước 9–10 | Cần nối Vercel ↔ GitHub hoặc Claude chạy hộ trên máy Anh |

## 2. Kết quả kiểm tra thật (môi trường Claude, Linux, Node 22)
| Kiểm tra | Kết quả |
|---|---|
| `npm run typecheck` | 0 lỗi |
| `npm run lint` | 0 lỗi, 0 cảnh báo |
| Unit test | **65/65 pass** (3 file) — gồm 57 test mới cho `src/lib/core` |
| Test database & RLS (Postgres 16) | **47/47 pass** (30 cũ + 17 mới: ONB-01→10, INV-01→04, MEM-01→03) |
| Coverage `src/lib/core` | Lệnh 100% · Nhánh 99,5% · Hàm 100% |
| `npm run build` | Thành công, 15 route |
| Chạy thử bản build (chưa đăng nhập) | `/` → `/login` · `/settings` → `/login?next=%2Fsettings` · `/login` 200 có nút "Tiếp tục với Google" · `/auth/callback` không có code → `/login?error=…` · `POST /auth/signout` → 303 `/login` · `/serwist/sw.js` 200 |

**Chưa test được ở đây:** đăng nhập Google thật (cần tài khoản Google thật và điện thoại) → ca AUTH-03/04/05, ONB-UI-01 trong `docs/05_TEST_CASES.md` mục 11 do Anh thử tay.

## 3. Giả định mới & quyết định (`docs/DECISIONS.md` mục I)
- D-90 → D-98. Cần Anh đồng ý: **D-95** (mời bằng nút Chia sẻ thay cho gửi email).
- D-75 đã chốt: iOS 18.7.12.

## 4. Rủi ro / việc còn tồn
- **Google đang ở chế độ Testing** → vợ Anh sẽ bị chặn đăng nhập cho tới khi Publish app hoặc thêm vào test users (SETUP Bước 8).
- iPhone standalone + OAuth là điểm hay lỗi. Đã xử lý gọi callback 2 lần; nếu vẫn lỗi có cách dự phòng (SETUP Bước 11).
- Wizard chưa sửa/xóa được mục đã khai (D-94) → sửa ở màn Tài sản, Phase 4b.
- Trang đã xem có thể còn trong cache trình duyệt khi offline sau đăng xuất. Bảo vệ thêm bằng PIN/Privacy ở Phase 4b.
- Vercel chưa nối GitHub nên không tự deploy.

## 5. Anh Toàn tự kiểm tra thế nào
1. Làm SETUP Bước 8 → 10 (≈ 10 phút), hoặc để Claude chạy Bước 10 hộ trên máy.
2. PowerShell trong `D:\Projects\familywealth`: `git pull` rồi `npm run check` → không có dòng đỏ.
3. Samsung: mở app → đăng nhập Google → Tạo gia đình → làm wizard (thử khai 1 ví, 1 thẻ tín dụng) → thấy Tài sản ròng đúng.
4. Cài đặt → **Tạo mã mời mới** → Chia sẻ qua Zalo cho vợ.
5. iPhone: mở app → đăng nhập Google → **Tôi có mã mời** → nhập mã → wizard rút gọn → vào app thấy cùng tên gia đình.
6. Chụp màn hình bước 3 và 5 gửi Claude.

## 6. Câu hỏi cần Anh Toàn trả lời
1. Đồng ý D-95 (mời bằng nút Chia sẻ, chưa gửi email)?
2. Bước 10: Anh tự chạy hay để Claude chạy hộ trên máy Anh?
3. Thử xong, gõ **"OK Phase 2"** để sang Phase 3 (logic lõi: Quick Add, sổ cái, Lọ, mục tiêu, nợ…).

---
⏸ **DỪNG** — chờ Anh Toàn thử đăng nhập trên 2 điện thoại và trả lời "OK Phase 2".
