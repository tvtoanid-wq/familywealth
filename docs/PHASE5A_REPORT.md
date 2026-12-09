# BÁO CÁO PHASE 5a — EXCEL, SAO LƯU, LỌC THU CHI, GIAO DIỆN — 09/12/2026

## 1. Đã làm
| Hạng mục | Nội dung |
|---|---|
| Xuất Excel | Cài đặt → "Xuất Excel" (Cả gia đình / Của tôi). Tên `YYYYMMDD_FamilyWealth_<TenGiaDinh>.xlsx`, 7 sheet đúng PLAN 6.8, ₫ định dạng `#,##0 "₫"`, dòng tổng là công thức sống. |
| Sao lưu JSON | Tải sao lưu (cả gia đình / chỉ của tôi), có `schema_version`. |
| Khôi phục | Chọn tệp → kiểm tra hợp lệ → xem trước số bản ghi (thêm lại / đã có / bỏ qua) → gõ "KHÔI PHỤC". Chỉ thêm giao dịch còn thiếu, không ghi đè (D-122). |
| Thu chi | Tìm kiếm không dấu (danh mục, ghi chú, ví, số tiền), lọc Tháng này/Tất cả, ví, loại; sửa ngày + ghi chú; xóa. |
| Giao diện | Cài đặt → Sáng / Tối / Theo máy; Chữ lớn. Lưu theo máy. |

## 2. Kết quả kiểm tra thật
| Kiểm tra | Kết quả |
|---|---|
| tsc / eslint | 0 lỗi, 0 cảnh báo |
| Test | 294/294 pass (219 unit + 75 DB) |
| Build | Thành công, thêm `/api/export`, `/api/backup` |
| File Excel | Ghi rồi đọc lại bằng exceljs, kiểm tra công thức; **chưa mở bằng Excel thật** |

**Chưa kiểm tra:** tải file trên điện thoại thật (Samsung/iPhone), khôi phục với dữ liệu thật, Chữ lớn trên màn hình thật.

## 3. Giả định mới
D-120 → D-124 trong `docs/DECISIONS.md`.

## 4. Rủi ro / còn thiếu
- Khôi phục chưa dựng lại tài khoản/mục tiêu/sự kiện đã xóa.
- Sửa giao dịch chỉ ngày + ghi chú.
- Chữ lớn chưa phóng các nhãn nhỏ cố định px.
- Sức khỏe tài chính (6.7) đã có từ 4a; chỉnh trọng số 40/35/25 trong Cài đặt chưa làm.
- Còn Phase 5b: thông báo (chuông, Web Push, cron), nhắc hạn, Chốt sổ, snapshot, cảnh báo sửa tháng đã chốt. Chưa làm: banner cài app, mẹo lần đầu, toast cập nhật.

## 5. Anh Toàn tự kiểm tra (sau deploy)
1. Cài đặt → Xuất Excel → mở file trên điện thoại/máy tính: 7 sheet, số có ₫, dòng tổng đúng.
2. Cài đặt → Tải sao lưu → chọn lại chính tệp đó ở "Chọn tệp để khôi phục": phải báo "Sẽ thêm lại: 0".
3. Thu chi: gõ vào ô tìm, đổi bộ lọc; chạm một giao dịch → Sửa ngày/ghi chú.
4. Cài đặt → Tối, Chữ lớn.

## 6. Câu hỏi
1. Anh duyệt deploy 5a (không có migration mới)?
2. Anh có muốn đổi số tiền/ví của giao dịch bằng cách sửa trực tiếp không, hay "xóa rồi nhập lại" là đủ?
