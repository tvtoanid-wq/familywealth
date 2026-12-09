# PHASE 6 — Rà soát bảo mật, hiệu năng, kiểm thử, tài liệu

## 1. Đã làm
- `npm audit`: 8 → 0 lỗ hổng (overrides + `serverExternalPackages`). D-134.
- Rà soát bảo mật CSDL tự động (5 test SEC-*) → phát hiện quyền thừa của `anon` trên bảng mới → migration **0010** thu hồi. D-133.
- Header bảo mật (CSP có `wss://*.supabase.co` cho Realtime, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy) đã có từ Phase 1; kiểm lại bằng E2E. Không còn `console.log` trong `src`.
- Thu chi phân trang 50 dòng/lần (D-135). Biểu đồ năm nạp khi cuộn tới.
- Nhắc Quản lý sao lưu JSON đầu tháng (D-136).
- `SETUP_GUIDE.md` Phần 3 (cài lên màn hình chính Samsung/iPhone, thêm người dùng, việc định kỳ) + cập nhật rủi ro gói miễn phí; `docs/USER_GUIDE.md` (11 mục).

## 2. Kết quả kiểm tra thật
| Hạng mục | Kết quả |
|---|---|
| Unit + DB | **335/335** đạt; tsc, eslint sạch; build đạt `[Đã xác minh]` |
| npm audit | 0 lỗ hổng `[Đã xác minh]` |
| SEC-01..05 | đạt sau migration 0010 (chạy trên Postgres 16 cục bộ, **chưa** chạy trên Supabase thật) |
| E2E smoke (Chromium: Pixel 7 + iPhone 14 giả lập) | ALL PASS, 2 thiết bị |
| Lighthouse mobile (sandbox, mô phỏng 4x CPU, Chromium) | Accessibility 94–96 ✔ (≥90); Best-practices 96; **Performance: Thu chi 87, Tài sản 81, Ngân sách 82, Tổng quan 69–77 ✘ (<85 ở 3/4 trang)** |
| PWA | manifest standalone + icon + service worker trả 200 `[Đã xác minh]`; Lighthouse 12 không còn hạng mục PWA |

## 3. Giả định & quyết định
D-133..D-137 (docs/DECISIONS.md).

## 4. Rủi ro / chưa làm được
- **Performance chưa đạt mục tiêu ≥ 85** ở Tổng quan, Tài sản, Ngân sách trong môi trường mô phỏng; nguyên nhân chính là JS khởi động (≈2,4 s CPU giả lập) và LCP ≈ 4–5 s. Sandbox chậm hơn máy thật nên số liệu có thể thấp hơn thực tế `[Ước tính]`. Cần đo lại trên điện thoại thật/PageSpeed với địa chỉ Vercel; nếu vẫn thấp, Phase 7 sẽ tối ưu tiếp (tách bundle, bỏ Recharts cho biểu đồ đơn giản).
- **Chưa có WebKit/Safari thật** trong môi trường này → E2E iPhone chỉ là giả lập Chromium (D-137). Việc cài icon và đăng nhập trên iPhone phải do vợ Anh kiểm tay.
- Đăng nhập thật, Realtime 2 máy, offline, PIN trên điện thoại: **chưa được ai xác nhận** (cần Anh thử).
- Chưa làm (từ PLAN 7): banner gợi ý cài app, hướng dẫn lần đầu, nút gia đình demo, toast "có bản mới". Web Push hoãn theo quyết định của Anh.
- Việc phía Anh còn treo: xóa secret Google cũ `rBLr`, nối Vercel ↔ GitHub (Bước 9), đăng nhập iPhone.

## 5. Anh Toàn tự kiểm tra
☐ Đo PageSpeed: mở https://pagespeed.web.dev → dán `https://familywealth-sepia.vercel.app/login` → chụp màn hình điểm gửi em.
☐ Có hơn 50 giao dịch → Thu chi hiện nút **Xem thêm**.
☐ Đầu tháng, tài khoản Quản lý thấy nhắc sao lưu ở 🔔.
☐ Làm theo SETUP_GUIDE Bước 12 trên iPhone, báo kết quả.
☐ Đọc USER_GUIDE.md, nói chỗ nào sai/khó hiểu.

## 6. Câu hỏi
1. Cho phép deploy bản này (migration 0010 + Vercel)? Em sẽ xin "đồng ý deploy" riêng.
2. Điểm Performance: chấp nhận đo lại trên máy thật rồi tối ưu ở Phase 7, hay em tối ưu thêm ngay?
