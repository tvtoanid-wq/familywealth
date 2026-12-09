# BÁO CÁO PHASE 3 — LOGIC LÕI & UNIT TEST (09/12/2026)

## 1. Đã làm
Toàn bộ nằm trong `src/lib/core/` — thuần TypeScript, không phụ thuộc giao diện/CSDL. Tiền là số nguyên đồng.

| Hạng mục | Trạng thái | File | Ghi chú |
|---|---|---|---|
| Quick Add (từ lóng k/tr/củ/xị/lít/tỷ, "1tr25", ngày, loại giao dịch, danh mục, ví, thói quen) | Xong | `quickadd/{parser,slang,keywords}.ts` | D-105 |
| Chia tiền phần dư lớn nhất, làm tròn lên 1.000 | Xong | `rounding.ts` | BigInt, không tràn số |
| Sổ cái 6 loại giao dịch, kiểm tra hợp lệ, số dư, số lượng, chống trùng `client_id`, xóa mềm | Xong | `ledger.ts` | |
| Mô hình 2 lớp quỹ + chế độ "Gia đình" / "Của tôi" | Xong | `ledger.ts` | D-103, D-104 |
| Dành riêng (earmark), số dư khả dụng | Xong | `ledger.ts` | |
| Tổng tài sản ròng, thanh khoản | Xong | `ledger.ts` | D-111 |
| Nghiệp vụ nhiều bút toán (xóa nợ, trả nợ kỳ, tiết kiệm đáo hạn/tái tục, mua/bán tài sản) | Xong | `tx-builders.ts` | |
| Định giá: vàng chỉ/lượng/gram, lãi/lỗ, lãi tiết kiệm, ngoại tệ | Xong | `valuation.ts` | |
| Kỳ ngân sách (ngày 1–28) và tháng dương lịch | Xong | `periods.ts` | |
| 6 Lọ, 50/30/20, tùy chỉnh, màu, tốc độ chi, "Hôm nay có thể chi" | Xong | `jars.ts` | D-102, D-109 |
| Mục tiêu tích lũy | Xong | `goals.ts` | D-107 |
| Lịch trả nợ (gốc đều, niên kim, tự nhập) | Xong | `loans.ts` | D-106 |
| Điểm sức khỏe tài chính | Xong | `health.ts` | D-108 |
| Chốt tháng, khóa sửa, đối soát | Xong | `closing.ts` | D-110 |

## 2. Kết quả kiểm tra thật (môi trường Claude, Node 22, Postgres 16)
| Kiểm tra | Kết quả |
|---|---|
| `tsc --noEmit` | 0 lỗi |
| `npm run lint` | 0 lỗi, 0 cảnh báo |
| Unit test | **187/187 pass** (9 file; mới: 109) |
| Test DB & RLS | **50/50 pass** (không đổi) |
| Coverage `src/lib/core` | Lệnh 100% · Hàm 99,5% · Nhánh 96,8% (yêu cầu ≥ 90%) |
| `npm run build` | Thành công |
| CI GitHub (commit `7e7bc62`) | **Xanh** |

Đối chiếu số liệu mẫu của PLAN: GOLD-01 (Thu 30tr · Chi 4,8tr · tỷ lệ tiết kiệm 84% · TSR +25,2tr · Phải thu 1tr · dư nợ thẻ 0) · L2-01 (Thu 28tr · Chi 9tr · Quỹ chung +19tr) · GOAL-01 8.572.000 · LOAN-02 10.661.855 và Σ gốc 120.000.000 — **đều khớp**. Danh sách ca và file test: `docs/05_TEST_CASES.md` mục 12 (thêm 22 ca bổ sung).

**Chưa kiểm tra / không thuộc Phase này:** giao diện, ghi vào CSDL, chạy trên điện thoại. Phase 3 không có gì để Anh bấm thử; chưa deploy.

## 3. Giả định & quyết định mới (D-102 → D-111, `docs/DECISIONS.md`)
Cần Anh xác nhận 3 điều ảnh hưởng cách tính:
1. **D-102** 50/30/20 quy về 6 Lọ thế nào (xem bảng trong file).
2. **D-103** Chế độ "Của tôi" chỉ tính thu/chi trên TK Riêng của chính người xem; chi từ Quỹ chung không tính.
3. Danh mục → Lọ (từ Phase 0): "Học phí con" ở Thiết yếu; "Mua sắm lớn trong nhà" ở Tiết kiệm dài hạn.

## 4. Rủi ro / việc còn tồn
- Từ khóa Quick Add là bảng cố định; sẽ cần bổ sung theo cách vợ chồng Anh hay gõ (có thể thêm từ khóa riêng cho từng gia đình ở Phase sau).
- Lịch trả nợ chưa xử lý trả trước hạn/đổi lãi suất thả nổi (dùng kiểu "Tự nhập" D-72).
- Next.js bản vá 15/12 chưa có (D-81), sẽ nâng khi phát hành.
- Còn tồn từ Phase 2 (phía Anh): xóa secret Google cũ ****rBLr, nối Vercel↔GitHub, thử đăng nhập trên iPhone.

## 5. Anh Toàn tự kiểm tra
Không có bước nào trong Phase này. Chỉ cần đọc mục 3 và trả lời.

## 6. Câu hỏi
1. Anh đồng ý 3 điểm ở mục 3 chứ (hoặc muốn đổi điểm nào)?
2. Anh xác nhận cách trả nợ hay dùng: **gốc đều** hay **niên kim (trả đều)** — để đặt mặc định?
3. Anh nói **"OK Phase 3"** để em sang Phase 4 (cơ sở dữ liệu thật + màn hình nhập giao dịch).
