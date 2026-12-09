# BÁO CÁO PHASE 5b — THÔNG BÁO TRONG APP & CHỐT SỔ — 09/12/2026

## 1. Đã làm
| Hạng mục | Nội dung |
|---|---|
| Thông báo trong app | Chuông trên đầu mọi màn có số chưa đọc → trang **Thông báo**. Loại nhắc: hóa đơn/nợ vay/thẻ tín dụng/sổ tiết kiệm đến hạn trong 7 ngày · Lọ báo vàng/đỏ · nhắc chốt sổ · ví Chung lâu chưa đối soát (>30 ngày) · bản tin tuần (Chủ nhật) · mùng 1, rằm (nhắc hôm trước) · đếm ngược Tết. |
| Chốt sổ | Cài đặt → "Chốt sổ cuối tháng" (và banner trên Tổng quan khi có tháng chờ chốt). Tóm tắt Thu/Chi/Tài sản/Nợ/Tài sản ròng → 3 việc có tick → bấm Chốt. Phần Chung (người quản lý) và phần Riêng (mỗi người). Danh sách tháng đã chốt + nút Mở lại. |
| Khóa tháng đã chốt | Migration 0009: CSDL chặn thêm/sửa/xóa giao dịch chạm ví của phạm vi đã chốt (`MONTH_CLOSED`), app báo bằng tiếng Việt. |
| Snapshot | Khi chốt ghi ảnh chụp tài sản ròng cuối tháng (FINAL); mở lại → "Cần chụp lại". |

## 2. Kết quả kiểm tra thật
| Kiểm tra | Kết quả |
|---|---|
| tsc / eslint | 0 lỗi |
| Test | 329/329 pass (thêm 18: 8 DB chốt sổ, 6 nhắc hạn, 4 snapshot/tháng cần chốt) |
| Build | Thành công, thêm `/thong-bao`, `/chot-so` |

**Chưa kiểm tra:** trên điện thoại/dữ liệu thật; luồng chốt sổ thật trên Supabase (đã test trên Postgres cục bộ).

## 3. Giả định mới
D-129 → D-132 trong `docs/DECISIONS.md`.

## 4. Rủi ro / còn thiếu — cần Anh quyết
- **Web Push chưa làm.** Muốn có thông báo ra màn hình khóa Samsung/iPhone cần: tạo khóa VAPID, đưa khóa `service_role` của Supabase vào Vercel (Anh tự dán), bật Vercel Cron. iPhone chỉ nhận khi app đã cài ra màn hình chính (iOS 18.7 của vợ Anh đủ điều kiện). Rủi ro: khóa `service_role` rất nhạy cảm.
- Snapshot "Tạm tính" tự động cuối tháng cũng cần cron → làm cùng Push.
- Khóa cứng tháng đã chốt khác PLAN (PLAN cho sửa kèm cảnh báo): em chọn an toàn hơn (D-131).
- Nhắc ngày giỗ riêng theo âm lịch (nhập ngày) chưa làm; mới có mùng 1/rằm/Tết.
- Mục "Chờ hoàn tiền quá 30 ngày" trong chốt sổ mới là tick tay, chưa tự lọc danh sách.
- Banner cài app, mẹo lần đầu, toast cập nhật vẫn chưa làm.

## 5. Anh Toàn tự kiểm tra (sau deploy)
1. Bấm chuông → thấy danh sách nhắc; mở một mục thì số chưa đọc giảm.
2. Cài đặt → Chốt sổ cuối tháng: xem tháng cần chốt, các bước, nút Chốt chỉ sáng khi tick đủ 3 việc. (Em đề nghị Anh **chưa** bấm Chốt thật nếu chưa muốn khóa tháng đó; có nút Mở lại để hoàn tác.)
3. Sau khi chốt thử: thêm giao dịch vào ngày thuộc tháng đã chốt → phải bị chặn và báo tiếng Việt.

## 6. Câu hỏi
1. Anh duyệt deploy 5b (có **migration 0009**)?
2. Anh có muốn làm Web Push ngay sau đó không (Anh cần dán khóa bí mật qua phiên chạy)? Hay để sau khi dùng thử?
