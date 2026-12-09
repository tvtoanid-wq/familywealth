# BÁO CÁO PHASE 1 — NỀN TẢNG & DATABASE (09/12/2026)

## 1. Đã làm
| Hạng mục | Trạng thái | File chính | Ghi chú |
|---|---|---|---|
| Khởi tạo Next.js 16.5.1 + TS strict + Tailwind 4 | Xong | `package.json`, `next.config.ts` | Script chạy được trên Windows (không dùng lệnh bash) |
| Khung PWA: manifest, icon, safe-area | Xong | `src/app/manifest.ts`, `public/icons/`, `src/app/globals.css` | Tên "Ví Nhà Mình", shortcut "Thêm chi tiêu nhanh", icon maskable + apple-touch-icon |
| Service worker + trang offline | Xong | `src/app/sw.ts`, `src/app/serwist/[path]/route.ts`, `src/app/~offline/page.tsx` | Serwist 9.6 (bản Turbopack) |
| Thông báo "Có bản cập nhật — Tải lại" | Xong | `src/components/pwa/UpdateBanner.tsx` | Chưa thử trên điện thoại thật |
| Header bảo mật (CSP, X-Frame-Options…) | Xong (bản đầu) | `next.config.ts` | Rà soát lại ở Phase 6 |
| Kết nối Supabase (cookie) | Xong (chưa nối DB thật) | `src/lib/supabase/*`, `src/proxy.ts`, `src/lib/env.ts` | Chạy được khi chưa có `.env.local` |
| Migrations SQL: 25 bảng, view, hàm, trigger | Xong | `supabase/migrations/2026120900000{1..3}_*.sql` | Đủ 20 bảng PLAN + 5 bảng phụ |
| RLS mọi bảng + ma trận quyền | Xong | `supabase/migrations/20261209000004_rls.sql` | Theo `docs/02_RLS_MATRIX.md` |
| Seed danh mục & Lọ | Xong | hàm `seed_family_defaults` | Tự chạy khi tạo gia đình |
| Script test RLS (3 người dùng giả lập) | Xong | `tests/db/rls.test.ts` | Chạy trên Postgres tạm |
| CI GitHub Actions | Xong | `.github/workflows/ci.yml` | Chạy mọi lần push |
| `SETUP_GUIDE.md` Phần 1 | Xong | `SETUP_GUIDE.md` | Chờ Anh làm theo |
| Deploy preview lên Vercel | **Chưa** | — | Cần tài khoản Vercel của Anh (SETUP Bước 6) |
| Chạy migration trên Supabase cloud | **Chưa** | — | Cần Anh tạo project (SETUP Bước 1–3) |

## 2. Kết quả kiểm tra thật (chạy trong môi trường của Claude, Linux, Node 22.23)
| Kiểm tra | Kết quả |
|---|---|
| `npm run typecheck` | 0 lỗi |
| `npm run lint` | 0 lỗi, 0 cảnh báo |
| Unit test (`npm run test`) | **8/8 pass** (2 file) |
| Test RLS & database (`npm run test:db`, Postgres 16 local) | **30/30 pass** |
| Coverage | 100% cho phần logic hiện có (`src/lib/env.ts`). Thư mục logic nghiệp vụ `src/lib/core` chưa có (làm ở Phase 3) |
| `npm run build` | Thành công; service worker 19 mục precache |
| Chạy thử bản build | `/` 200 · `/manifest.webmanifest` 200 · `/serwist/sw.js` 200 · `/~offline` 200 · có header CSP & X-Frame-Options |

Các ca test RLS đã pass: RLS-01 → RLS-06, RLS-08 → RLS-14 (gồm 4 ca mới: RLS-03b, RLS-11 chi "Cả nhà" từ thẻ riêng, RLS-12, RLS-13, RLS-14) + DB-01 → DB-09, TX-17, TX-18, EAR-01, "không có cột float", "RLS bật trên mọi bảng".
**Chưa test:** RLS-07 (Realtime) — cần Supabase thật, làm ở Phase 4b.

## 3. Giả định mới & quyết định (đã ghi `docs/DECISIONS.md`, mục G–H)
- Tên app "Ví Nhà Mình", icon nhà + đồng xu (D-70, D-71); 2 cách trả nợ vay (D-72).
- Tắt `cacheComponents` của Next 16 (D-16); dùng `src/proxy.ts` thay middleware (D-18); dùng Publishable key (D-19).
- Client không đọc được cột tài khoản trên bảng giao dịch gốc, chỉ đọc qua view che tài khoản riêng (D-33).
- Mỗi người thuộc 1 gia đình `[Giả định D-32]`.

## 4. Rủi ro / việc còn tồn
- **Phát hiện khi test:** nếu viết số lẻ trực tiếp trong câu SQL, Postgres tự làm tròn vào cột `bigint`. Qua API Supabase thì bị từ chối đúng (đã có test DB-09). Phase 3 sẽ kiểm tra thêm bằng zod ở phía app.
- Chưa có bản preview trên điện thoại → chưa kiểm chứng PWA trên iPhone/Samsung thật.
- Next.js có bản vá bảo mật ngày 15/12/2026 → nâng cấp đầu Phase 2 (D-81).
- Icon hiện là bản tạm do code sinh ra.

## 5. Anh Toàn tự kiểm tra thế nào
1. Làm theo `SETUP_GUIDE.md` Bước 0 → 7 (khoảng 45–60 phút).
2. Trên máy (PowerShell, trong `D:\Projects\familywealth`): `npm run check` → phải kết thúc không có dòng đỏ.
3. Trên GitHub: tab **Actions** của repo → lần chạy mới nhất có dấu ✓ xanh.
4. Trên điện thoại: cài app lên màn hình chính (Bước 7) → app mở toàn màn hình, icon đúng.

## 6. Câu hỏi / việc cần Anh Toàn trước Phase 2
1. Làm `SETUP_GUIDE.md` Phần 1 và gửi lại: địa chỉ Vercel + ảnh chụp app trên 2 điện thoại.
2. Cho em biết phiên bản iOS trên iPhone của vợ Anh (Cài đặt → Cài đặt chung → Giới thiệu).
3. Gõ **"OK Phase 1"** để sang Phase 2 (đăng nhập Google, tạo gia đình, mã mời, wizard khởi tạo).

---
⏸ **DỪNG** — chờ Anh Toàn hoàn tất SETUP Phần 1 và trả lời "OK Phase 1".
