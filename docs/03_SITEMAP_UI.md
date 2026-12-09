# 03 — Sơ đồ màn hình (sitemap) & bố cục

## 1. Sitemap (route Next.js App Router)

```mermaid
flowchart TD
  L["login – Đăng nhập Google"] --> J{Đã có gia đình?}
  J -- Chưa --> F["onboarding – Tạo GĐ hoặc nhập mã mời"]
  F --> W["onboarding/wizard – 5 bước khởi tạo"]
  J -- Rồi --> H
  W --> H["/ – Tổng quan"]
  H --- T["transactions – Thu chi"]
  H --- A["assets – Tài sản"]
  H --- B["budget – Ngân sách"]
  H --- Q((+ Quick Add – bottom sheet))
  T --> T1["transactions/:id – Chi tiết, sửa"]
  T --> T2["transactions/new – Nhập tay"]
  A --> A1["assets – tab Tài sản + Bản đồ tài sản"]
  A --> A2["assets/goals – tab Mục tiêu"]
  A --> A3["assets/debts – tab Công nợ"]
  A1 --> A4["assets/accounts/:id – Chi tiết TK, đối soát, cập nhật giá"]
  A3 --> A5["assets/debts/:id – Lịch trả nợ"]
  B --> B1["budget – tab 6 Lọ"]
  B --> B2["budget/events – tab Sự kiện"]
  B --> B3["budget/reports – tab Báo cáo + biểu đồ"]
  H --> C["closing/:month – Chốt sổ tháng"]
  H --> HS["health – Sức khỏe tài chính"]
  H --> N["notifications – Thông báo"]
  H --> S["settings – Cài đặt"]
  S --> S1[gia đình & thành viên · mã mời · Lọ & kỳ NS · danh mục & từ khóa · ví/tài sản · định kỳ · Privacy/PIN · giao diện · thông báo · Excel · sao lưu/khôi phục · mẹo · đăng xuất]
```

## 2. Khung chung mọi màn
- **Header:** công tắc `Gia đình | Của tôi` · nút con mắt (ẩn số) · chuông (số chưa đọc) · avatar → Cài đặt.
- **Thanh dưới:** `Tổng quan` · `Thu chi` · **[+]** nổi giữa · `Tài sản` · `Ngân sách` (nhãn ≤ 9 ký tự, không bị cắt ở màn 360px).
- Banner: "Đang offline — X giao dịch chờ đồng bộ" · "Có bản cập nhật — Tải lại" · "Cài app lên màn hình chính" (chưa cài) · "Chốt sổ tháng" (3 ngày cuối tháng).
- Vùng chạm ≥ 44px; ô nhập ≥ 16px; tôn trọng `safe-area-inset`.

## 3. Bố cục từng màn
| Màn | Bố cục từ trên xuống | Trạng thái trống / lỗi |
|---|---|---|
| **Đăng nhập** | Logo + tên app · 1 câu giới thiệu · nút "Tiếp tục với Google" · dòng "Dữ liệu chỉ gia đình bạn xem được" | Lỗi OAuth → "Đăng nhập chưa thành công, thử lại" + nút thử lại |
| **Tạo/tham gia GĐ** | 2 thẻ lớn: "Tạo gia đình mới" · "Tôi có mã mời" (ô 6 ký tự tách ô, tự viết hoa) | Mã sai → còn N lần thử |
| **Wizard (5 bước)** | Thanh tiến độ 1/5 · nội dung bước · nút "Bỏ qua" & "Tiếp" ở đáy. Bước 2–4 dạng danh sách thẻ + nút "Thêm" | Bước cuối: tóm tắt Tài sản ròng ban đầu |
| **Tổng quan** | (1) Tài sản ròng + chênh tháng trước · (2) Hôm nay có thể chi · (3) Thu–Chi kỳ này · (4) ≤ 3 Lọ cảnh báo · (5) Sắp đến hạn 7 ngày · (6) 5 giao dịch gần nhất · (7) Điểm sức khỏe rút gọn · công tắc "Ẩn chi sự kiện" | Chưa có dữ liệu → thẻ "Bắt đầu: thêm khoản chi đầu tiên" chỉ vào [+] |
| **Quick Add (bottom sheet)** | Ô gõ 1 dòng (con trỏ sẵn) · gợi ý mẫu câu · hàng chip: Loại · Danh mục · Ví · Ngày · Chi cho ai · Sự kiện · nút **Lưu** lớn · link "Nhập tay" | Không hiểu câu → mở form điền sẵn phần đã hiểu; số < 1.000 → hỏi "80.000 ₫?" |
| **Nhập tay** | Chọn loại (6 nút) · số tiền + bàn phím số có `000` · danh mục (lưới icon) · ví từ/đến · ngày · Chi cho ai · ghi chú · "Tách hóa đơn" | Validate bằng zod, lỗi tiếng Việt |
| **Thu chi** | Ô tìm kiếm · chip lọc (thời gian, ví, danh mục, người, loại, sự kiện) · danh sách nhóm theo ngày (tổng thu/chi/ngày), mỗi dòng: avatar · danh mục · ghi chú · số tiền có dấu · phân trang 50 | Xung đột sửa → hộp thoại "Đã có người sửa" chọn bản giữ |
| **Tài sản** | Thẻ Tài sản ròng · nhóm theo loại (Thanh khoản / Tiết kiệm / Vàng / Ngoại tệ / CK / Tài sản lớn / Phải thu) · nút "Cập nhật giá" 1 chạm · chuyển sang **Bản đồ tài sản** (nhóm theo nơi lưu) | Chưa có → "Khai báo tài sản đầu tiên" |
| **Chi tiết tài khoản** | Số dư · Khả dụng (nếu có dành riêng) · ngày đối soát gần nhất · nút "Đối soát" · lịch sử giao dịch · (vàng/CK) số lượng, giá vốn, giá TT, lãi/lỗ | Quá 30 ngày chưa đối soát → nhãn nhắc |
| **Mục tiêu** | Bảng/thẻ: tên · thanh tiến độ % · còn thiếu · cần góp/tháng · trạng thái · nút Nạp/Rút | |
| **Công nợ** | Thẻ tín dụng (dư nợ/hạn mức, ngày đến hạn) · khoản vay (dư nợ, kỳ tới gốc+lãi) · Phải thu (người nợ, số ngày chờ, nút "Đã thu" / "Xóa nợ") | |
| **6 Lọ** | Thu nhập kế hoạch kỳ (sửa được) · 6 thẻ Lọ: ngân sách / đã dùng / còn lại / thanh màu + chữ trạng thái / tốc độ chi · nút "Phân bổ" (Auto-Allocation) | |
| **Sự kiện** | Danh sách sự kiện: ngân sách · đã chi · còn lại/vượt · quỹ nguồn liên kết | |
| **Báo cáo** | Biểu đồ: Tài sản ròng theo tháng · Thu/Chi 6 tháng · Cơ cấu chi theo Lọ/danh mục · Cơ cấu tài sản · Đóng góp quỹ chung theo thành viên (chỉ liệt kê) · nút **Xuất Excel** | |
| **Sức khỏe** | Điểm tổng + xếp loại · 3 thẻ chỉ số (giá trị, điểm, 1 câu giải thích, 1 gợi ý) · cảnh báo "Chưa đủ dữ liệu" nếu < 3 tháng | |
| **Chốt sổ** | Danh sách 5 bước có dấu tick · tóm tắt tháng · nút "Chốt sổ" | Cần mạng; offline → nút mờ + giải thích |
| **Thông báo** | Danh sách theo ngày, chưa đọc in đậm, chạm → đi tới màn liên quan | |
| **Cài đặt** | Nhóm mục theo PLAN 7.1; mục nguy hiểm (Khôi phục, Đăng xuất mọi thiết bị) ở cuối, màu đỏ, phải xác nhận | Khôi phục phải gõ "KHÔI PHỤC" |
