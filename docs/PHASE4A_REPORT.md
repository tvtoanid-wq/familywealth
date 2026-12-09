# BÁO CÁO PHASE 4a — GIAO DIỆN MẪU (DỮ LIỆU GIẢ) — 09/12/2026

## 1. Đã làm
Đường dẫn xem thử: `/preview` (phải đăng nhập). Có thanh vàng "bản mẫu dữ liệu giả" trên mọi màn.
| Màn | Nội dung | Ghi chú |
|---|---|---|
| Khung chung | Thanh dưới 5 mục + nút [+] nổi; công tắc Gia đình/Của tôi; nút con mắt (ẩn số tiền, nhớ trên máy); chuông; avatar → Cài đặt | Vùng chạm ≥ 44px |
| Tổng quan | Tài sản ròng + chênh lệch so cuối tháng trước · Hôm nay có thể chi · Thu–Chi–Còn lại · Lọ cần chú ý · Sắp đến hạn 7 ngày · 5 giao dịch gần nhất · Sức khỏe tài chính | Đủ 7 mục PLAN 7.2 (chưa có banner Chốt sổ vì giữa tháng) |
| Thu chi | Nhóm theo ngày + tổng ngày, ô tìm kiếm, thanh lọc (bản mẫu chưa bấm được) | Dòng giao dịch có dấu +/−, biểu tượng, màu |
| Quick Add [+] | Gõ câu → hiện ngay Loại / Số tiền / Danh mục / Ngày / Ví bằng bộ phân tích thật của Phase 3 | Nút Lưu chỉ báo "chưa lưu" |
| Tài sản | 3 tab: Tài sản (cơ cấu + danh sách theo loại, vàng có lãi/lỗ) · Mục tiêu (tiến độ, cần góp/tháng) · Công nợ (khoản vay, phải thu, thẻ) | |
| Ngân sách | 3 tab: 6 Lọ (màu + dấu + chữ, tốc độ chi) · Sự kiện (Tết) · Báo cáo (điểm sức khỏe, 3 biểu đồ Recharts) | |
| Sáng/Tối | Theo cài đặt máy | Đã chụp thử cả hai |

Mọi con số trong bản mẫu **tính bằng logic lõi Phase 3**, không gõ tay (trừ biểu đồ T7–T10).

## 2. Kết quả kiểm tra thật
| Kiểm tra | Kết quả |
|---|---|
| tsc / lint | 0 lỗi |
| Test | **239/239 pass** (189 unit + 50 DB); coverage `src/lib/core` ≥ 96% |
| Build | Thành công, thêm 4 route `/preview*` |
| Chạy thật trên trình duyệt giả lập 390×844 (Chromium) | 9 màn + khung Quick Add: không lỗi console; chụp ảnh Sáng và Tối kiểm tra |

**Chưa kiểm tra:** máy Samsung/iPhone thật; chế độ Chữ lớn; mẹo lần đầu; banner cài app; offline — để Anh duyệt/đề xuất ở 4a rồi làm ở 4b.

## 3. Giả định mới
Không có quyết định mới ngoài D-102→D-112.

## 4. Rủi ro / còn thiếu so với PLAN mục 7
Chưa làm trong 4a (sẽ làm 4b hoặc theo góp ý): chế độ Chữ lớn, nút đổi Sáng/Tối trong Cài đặt, banner hướng dẫn cài app, mẹo 4 bước, nút "Xem thử dữ liệu mẫu" tách biệt, "Có bản cập nhật — Tải lại", hàng đợi offline, PIN.

## 5. Anh Toàn tự kiểm tra (sau khi em deploy)
Mở `https://familywealth-sepia.vercel.app/preview` trên điện thoại, xem lần lượt 5 mục dưới và chụp màn hình gửi em: Tổng quan · Thu chi · Tài sản (3 tab) · Ngân sách (3 tab) · bấm nút [+] gõ "đi chợ 250k".
Câu hỏi để góp ý: chữ có đủ lớn? Thứ tự các thẻ ở Tổng quan có hợp lý? Màn nào thừa/thiếu?

## 6. Câu hỏi
1. Anh cho phép em deploy bản xem thử lên Vercel chứ? (cần phiên chạy trên máy Anh, em sẽ hỏi lại đúng 1 lần ở đó)
2. Sau khi xem, Anh góp ý thì em sửa; xong Anh nói "OK Phase 4a" để sang 4b.
