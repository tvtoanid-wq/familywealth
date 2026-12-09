# BÁO CÁO PHASE 0 — THIẾT KẾ (09/12/2026)

## 1. Đã làm
| Hạng mục | Trạng thái | File chính | Ghi chú |
|---|---|---|---|
| Nhật ký quyết định | Xong | `docs/DECISIONS.md` | 30 mục; 4 mục `[Cần Anh Toàn xác nhận]` |
| ERD (Mermaid) | Xong | `docs/01_DATA_MODEL.md` §1 | |
| Danh sách bảng/cột/kiểu | Xong | `docs/01_DATA_MODEL.md` §2–4 | Đủ 20 bảng tối thiểu của PLAN + 5 bảng phụ (`asset_valuations`, `transaction_lines`, `recurring_occurrences`, `invite_attempts`, `goal_earmarks` có sẵn) |
| Ma trận quyền RLS | Xong | `docs/02_RLS_MATRIX.md` | Kèm 10 kịch bản test RLS |
| Sitemap + bố cục từng màn | Xong | `docs/03_SITEMAP_UI.md` | 18 màn |
| Danh mục mặc định | Xong (chờ duyệt) | `docs/04_DEFAULT_CATEGORIES.md` | 32 chi + 9 thu + 3 hệ thống + bảng từ lóng |
| Test case nghiệp vụ | Xong | `docs/05_TEST_CASES.md` | ~110 ca, đủ các bộ bắt buộc ở PLAN mục 9 |
| Rủi ro kỹ thuật | Xong | `docs/06_RISKS.md` | 12 rủi ro, 4 mức Cao |
| Câu hỏi cho Anh Toàn | Xong | `docs/07_QUESTIONS.md` | 10 câu |
| Backlog | Xong | `docs/BACKLOG.md` | Chép từ PLAN mục 12 |
| Repo GitHub `familywealth` | **Chưa** | — | Phiên làm việc không có quyền tạo repo → chờ Anh tạo (3 bước đã gửi) rồi em commit `docs:` |

## 2. Kết quả kiểm tra thật
Phase 0 không có code nên **chưa có test/tsc/lint/build để chạy**. Phần em đã kiểm tra thật:
- Tính tay lại kịch bản kế toán vàng: Thu 30.000.000 · Chi 4.800.000 · Tỷ lệ TK 84% · TSR +25.200.000 → **khớp PLAN**.
- Tính tay lại kịch bản 2 lớp: Thu GĐ 28.000.000 · Chi GĐ 9.000.000 · Quỹ chung +19.000.000 → **khớp PLAN**.
- Tính số kỳ vọng mới: GOAL-01 (8.572.000 ₫/tháng), LOAN-01/02 (niên kim ≈ 10.661.855 ₫/kỳ), ngưỡng điểm sức khỏe.

## 3. Giả định mới & quyết định chính (đã ghi DECISIONS.md)
- Một bảng `accounts` + CHECK theo loại; nợ mang số dư âm → Tài sản ròng = tổng số dư (D-20, D-21).
- Vàng/CK/ngoại tệ: sổ cái giữ giá vốn, `quantity_delta` giữ số lượng (D-22).
- Client không đọc bảng `transactions` trực tiếp; đọc qua view che phía tài khoản riêng người khác; mọi số tổng tính bằng hàm SQL theo chế độ xem (D-41, D-42).
- Cron bằng Supabase `pg_cron` + Edge Function (D-14). Next.js 16.x, cài bản vá sau 15/12/2026 (D-10).

## 4. Rủi ro / việc còn tồn
- **Cao:** đăng nhập Google trên iPhone standalone (R-01), lộ dữ liệu riêng qua số tổng (R-07), lệch số liệu (R-08), thư mục Google Drive (R-10).
- **Phát hiện trong PLAN cần Anh chốt:** cách tính Lọ Tự do tài chính / Tiết kiệm dài hạn (Q4); "dư nợ giảm dần" trùng "gốc đều" (Q5).
- Chưa có repo GitHub.

## 5. Anh Toàn tự kiểm tra thế nào
1. Mở các file trong thư mục `familywealth/docs/` (đọc trên điện thoại được).
2. Xem ERD: dán khối ```mermaid``` trong `01_DATA_MODEL.md` vào https://mermaid.live để xem sơ đồ.
3. Đọc nhanh `05_TEST_CASES.md` mục 3–4: đây là các con số app **bắt buộc** phải ra đúng.

## 6. Câu hỏi cần Anh Toàn trả lời trước Phase 1
Xem `docs/07_QUESTIONS.md` (Q1–Q10). Quan trọng nhất: **Q1** (mô hình 2 lớp), **Q2** (tên app), **Q4** (Lọ tiết kiệm/đầu tư), **Q5** (cách trả nợ vay).

---
⏸ **DỪNG.** Chờ Anh Toàn trả lời câu hỏi và gõ **"OK Phase 0"** để sang Phase 1 (khung Next.js + Supabase + RLS + deploy preview). Trước Phase 1 cần: repo GitHub đã tạo; Phase 1 em sẽ viết SETUP_GUIDE hướng dẫn tạo tài khoản Supabase/Vercel/Google Cloud từng bước.
