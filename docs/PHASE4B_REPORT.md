# BÁO CÁO PHASE 4b — NỐI DỮ LIỆU THẬT — 09/12/2026

## 1. Đã làm
| Hạng mục | Nội dung |
|---|---|
| Màn thật | `/` Tổng quan, `/thu-chi`, `/tai-san`, `/ngan-sach` đọc dữ liệu thật của gia đình (qua RLS), dùng **cùng** bộ dựng với bản mẫu → công thức một nơi. Chế độ Gia đình / Của tôi. Biểu đồ năm (D-113). |
| Quick Add lưu thật | Gõ câu → sửa được Loại, Ví, Danh mục, Ngày → Lưu. Chi từ TK Riêng có ô "chi cho cả nhà". Số < 1.000 phải xác nhận lần 2. Thu/Chi/Chuyển khoản/Chi hộ/Hoàn tiền. Nhớ thói quen. |
| Xóa giao dịch | Chạm dòng giao dịch → Xóa (xóa mềm, có nhật ký). Chưa có sửa giao dịch. |
| Thêm tài khoản | `/tai-khoan/them` (nút trong tab Tài sản) dùng lại form của wizard. |
| Offline | Mất mạng khi lưu → giữ trên máy, hiện dải "đang chờ gửi", tự gửi khi có mạng, không trùng (client_id). |
| Đồng bộ nhiều máy | Migration 0007: trigger + kênh Realtime riêng từng gia đình; app làm mới khi có thay đổi, khi mở lại, khi có mạng. Không giới hạn số máy. |
| PIN 4 số | Cài đặt → "Khóa PIN (máy này)": bật/tắt, khóa sau 0/1/5/15 phút, chờ khi sai nhiều. Chỉ lưu băm trên máy. |
| Migration 0007 | `create_transaction`, `bump_quick_add_memory`, Realtime. **Chưa đẩy lên Supabase thật** (chờ Anh duyệt deploy). |

## 2. Kết quả kiểm tra thật
| Kiểm tra | Kết quả |
|---|---|
| tsc / eslint | 0 lỗi, 0 cảnh báo |
| Unit | 206/206 pass |
| DB (Postgres 16 cục bộ) | 75/75 pass (10 giao dịch RPC + 15 cột bộ nạp + 50 cũ) |
| Coverage tổng | 98,3% dòng |
| Build production | Thành công, thêm 5 route |

**Chưa kiểm tra được (cần môi trường thật):** (1) đăng nhập + dữ liệu thật trên Supabase của Anh; (2) Realtime Broadcast giữa 2 máy — trigger/policy chỉ viết, DB cục bộ không có schema `realtime`; (3) màn khóa PIN và hàng đợi offline trên điện thoại; (4) iPhone. Bản `/preview` vẫn chạy được không cần Supabase.

## 3. Giả định & quyết định mới
D-113 → D-119 trong `docs/DECISIONS.md` (đáng chú ý: D-114 Realtime, D-117 PIN, D-118 hóa đơn định kỳ và thu nhập dự kiến).

## 4. Rủi ro / còn thiếu
- Realtime chưa kiểm chứng; nếu không chạy, app vẫn tự làm mới khi mở lại/có mạng.
- Thu chi: ô tìm kiếm và thanh lọc **chưa hoạt động**; chưa có **sửa** giao dịch; chưa có form Ngân sách/Mục tiêu/Sự kiện/Định kỳ (chỉ xem) — dự kiến Phase 5.
- Thu nhập dự kiến đang = thu thực tế nên Lọ chỉ có số khi đã có thu nhập trong kỳ.
- Chưa làm (PLAN 7): Chữ lớn, đổi Sáng/Tối, banner cài app, mẹo lần đầu, nút dữ liệu mẫu, toast cập nhật.
- Quên PIN: phải đăng xuất và xóa dữ liệu site.

## 5. Anh Toàn tự kiểm tra (sau khi deploy)
1. Đăng nhập → Tổng quan hiện đúng số dư các ví đã khai báo.
2. Bấm [+] gõ "đi chợ 250k" → chọn ví → Lưu → số dư giảm 250.000 và dòng mới ở Thu chi.
3. Bật 2 máy (Samsung + iPhone), lưu 1 giao dịch ở máy này → máy kia tự cập nhật trong vài giây (báo em kết quả).
4. Bật chế độ máy bay → lưu giao dịch → thấy dải "đang chờ gửi" → tắt chế độ máy bay → tự gửi.
5. Cài đặt → bật PIN → thoát app, mở lại → phải nhập PIN.

## 6. Câu hỏi
1. Anh duyệt em **deploy 4b** (đẩy migration 0007 + Vercel) chứ? Em sẽ hỏi 1 lần trên phiên chạy ở máy Anh.
2. Tìm kiếm/lọc và sửa giao dịch làm ở đầu Phase 5 được không?
