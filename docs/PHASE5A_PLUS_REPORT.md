# BÁO CÁO PHASE 5a+ — 4 TÍNH NĂNG TỪ APP SỔ THU CHI CŨ — 09/12/2026

## 1. Đã làm
| Tính năng app cũ | Trong Ví Nhà Mình |
|---|---|
| Người chi (Toàn / Trà My) | Quick Add có hàng nút "Người chi" (mặc định người nhập). Chi từ ví riêng thì tự là chủ ví và khóa. Dòng giao dịch hiện "· Toàn chi". |
| Dương lịch + Âm lịch | Dòng ngày ở đầu mọi màn: "Thứ tư, 09/12/2026 · Âm lịch 1/11 năm Bính Ngọ"; ô chọn ngày trong Quick Add hiện âm lịch. |
| 10 nhóm danh mục có màu | Ngân sách → tab "Theo nhóm": 10 nhóm cùng màu như app cũ. |
| Chi theo từng loại so với ngân sách | Mỗi nhóm: Ngân sách · Toàn chi · Trà My chi · Tổng đã chi · Còn lại/Vượt + thanh tiến độ. Người quản lý đặt ngân sách ở Cài đặt → "Ngân sách theo nhóm". |
| Migration 0008 | Cột `paid_by_user_id`, view `v_transactions`, `create_transaction` mới, bảng `group_budgets` (RLS). |

## 2. Kết quả kiểm tra thật
| Kiểm tra | Kết quả |
|---|---|
| tsc / eslint | 0 lỗi |
| Test | 311/311 pass (222 unit + 82 DB + …); thêm 17 test mới |
| Âm lịch | Đối chiếu đúng ảnh app cũ (09/12/2026 = 1/11 Bính Ngọ) và Tết 2024–2027, tháng nhuận 2025 |
| Build | Thành công; `/preview` vẫn chạy |

**Chưa kiểm tra:** trên điện thoại thật và dữ liệu thật (Quick Add có người chi, báo cáo nhóm).

## 3. Giả định mới
D-125 → D-128.

## 4. Rủi ro / còn thiếu
- Giao dịch cũ coi người nhập là người chi.
- Báo cáo nhóm tính theo kỳ ngân sách hiện tại, chưa chọn tháng khác.
- Chưa nhập ngân sách theo từng danh mục chi tiết, chỉ theo 10 nhóm.
- Chưa làm: nhắc ngày giỗ/lễ theo âm lịch (để Phase 5b cùng thông báo).
- Chưa có sheet Excel cho báo cáo nhóm.

## 5. Anh Toàn tự kiểm tra (sau deploy)
1. Đầu trang có ngày dương + âm lịch; mở [+] chọn ngày khác thấy âm lịch đổi theo.
2. [+] gõ "đi chợ 250k", chọn Trà My làm người chi từ Quỹ chung → dòng giao dịch ghi "Trà My chi".
3. Cài đặt (tài khoản quản lý) → đặt ngân sách vài nhóm → Ngân sách → "Theo nhóm" thấy Toàn chi / Trà My chi, Còn lại.

## 6. Câu hỏi
1. Anh duyệt deploy 5a+ (có **migration 0008**) chứ?
2. Anh cho em sang 5b sau khi Anh nói "OK Phase 5a+" (Anh chưa nói OK Phase 5a, em coi 5a và 5a+ duyệt chung)?
