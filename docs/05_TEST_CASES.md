# 05 — Danh sách test case nghiệp vụ

Phase thực hiện: **P1** (RLS) · **P3** (logic lõi, Vitest) · **P4b/P5** (tích hợp) · **P6** (E2E Playwright). Danh sách này chỉ được **thêm**, không bớt. Số liệu kỳ vọng nào em tự tính đều đã ghi `[Em tự tính]`.

## 1. Sáu loại giao dịch (PLAN 5.3) — P3
| ID | Đầu vào | Kỳ vọng |
|---|---|---|
| TX-01 | INCOME 30tr vào VCB | VCB +30tr; Thu nhập +30tr; TSR +30tr |
| TX-02 | EXPENSE 250k từ Ví tiền mặt | Ví −250k; Chi +250k; TSR −250k |
| TX-03 | EXPENSE 5tr từ Thẻ tín dụng | Dư nợ thẻ +5tr; Chi +5tr; TSR −5tr |
| TX-04 | TRANSFER 5tr VCB → Thẻ | VCB −5tr; dư nợ thẻ −5tr; Thu/Chi không đổi; TSR không đổi |
| TX-05 | REIMBURSEMENT 1tr Ví → Phải thu "anh Nam" | Ví −1tr; Phải thu +1tr; Thu/Chi không đổi; TSR không đổi |
| TX-06 | TRANSFER 1tr Phải thu → Ví (anh Nam trả) | Phải thu về 0 |
| TX-07 | "Xóa nợ" Phải thu 1tr | EXPENSE 1tr danh mục "Chi hộ không thu hồi"; TSR −1tr |
| TX-08 | REFUND 200k vào VCB, danh mục gốc Mua sắm | VCB +200k; Chi −200k; Lọ Hưởng thụ đã dùng −200k; TSR +200k |
| TX-09 | ADJUSTMENT +500k (đối soát) | Số dư +500k; không vào Thu/Chi; có trong báo cáo đối soát |
| TX-10 | Chi tiêu tháng âm (REFUND > EXPENSE trong tháng) | Cho phép hiển thị âm, không lỗi |
| TX-11 | Trả góp kỳ: gốc 10tr + lãi 1,2tr | TRANSFER 10tr Ví → LOAN; EXPENSE 1,2tr "Lãi vay" |
| TX-12 | Sổ tiết kiệm đáo hạn: gốc 100tr, lãi 5tr, không tái tục | INCOME 5tr "Lãi tiết kiệm"; TRANSFER 100tr Sổ → Ví |
| TX-13 | Tái tục cộng lãi | Sổ cũ tất toán, sổ mới gốc 105tr, kỳ mới |
| TX-14 | Mua 1 chỉ vàng 8tr | TRANSFER 8tr Ví → GOLD, `quantity_delta` +1 chỉ; TSR không đổi (trước định giá) |
| TX-15 | Bán 1 chỉ giá vốn 8tr, giá bán 8,5tr | TRANSFER 8tr GOLD → Ví + INCOME 500k "Lãi/lỗ đầu tư" `is_investment`; Thu nhập tháng **không** +500k |
| TX-16 | Định giá vàng tăng từ 8tr → 8,6tr/chỉ | TSR +600k; **không** sinh giao dịch |
| TX-17 | Tách hóa đơn 1tr: Đi chợ 700k + Đồ dùng con 300k | Σ dòng = 1tr; lệch 1 đồng → từ chối |
| TX-18 | Gửi lại cùng `client_id` 2 lần | Chỉ 1 bản ghi |
| TX-19 | Xóa giao dịch | `deleted_at` có giá trị, số dư hoàn lại; khôi phục được; có `audit_log` |
| TX-20 | Quy đổi vàng: 1 lượng nhập giá 85tr/lượng, tài sản đơn vị chỉ | Giá = 8,5tr/chỉ; 1 chỉ = 3,75 g |

## 2. Quick Add (PLAN 6.2 — giữ nguyên 14 dòng bắt buộc + bổ sung) — P3
| ID | Gõ vào | Số tiền | Loại | Ghi chú |
|---|---|---|---|---|
| QA-01 | đi chợ 250k | 250.000 | EXPENSE | Đi chợ |
| QA-02 | điện nước 1tr25 | 1.250.000 | EXPENSE | |
| QA-03 | học phí 1tr05 | 1.050.000 | EXPENSE | |
| QA-04 | 1.5tr / 1,5 triệu | 1.500.000 | — | |
| QA-05 | 1.250.000 | 1.250.000 | — | |
| QA-06 | sửa xe 2 củ | 2.000.000 | EXPENSE | |
| QA-07 | cafe 1 xị / 3 lít | 100.000 / 300.000 | EXPENSE | |
| QA-08 | lương tháng 12 25tr | 25.000.000 | INCOME | "12" không bị hiểu là số tiền |
| QA-09 | chuyen vcb sang momo 2tr | 2.000.000 | TRANSFER | không dấu; VCB → MoMo |
| QA-10 | trả thẻ tín dụng 5tr | 5.000.000 | TRANSFER | |
| QA-11 | hoàn tiền shopee 120k | 120.000 | REFUND | |
| QA-12 | ứng hộ anh Nam 500k | 500.000 | REIMBURSEMENT | Phải thu "anh Nam" |
| QA-13 | hôm qua ăn phở 50k | 50.000 | EXPENSE | ngày = hôm qua (giờ VN) |
| QA-14 | đổ xăng 80 | 80.000? | EXPENSE | hỏi xác nhận |
| QA-15 `[bổ sung]` | an pho 50k | 50.000 | EXPENSE | không dấu → Ăn ngoài |
| QA-16 `[bổ sung]` | 2 tỷ | 2.000.000.000 | — | |
| QA-17 `[bổ sung]` | 1tr5 | 1.500.000 | — | "1tr5" = 1,5 triệu |
| QA-18 `[bổ sung]` | ngày 5/12 đóng học 3tr | 3.000.000 | EXPENSE | ngày 05/12 năm hiện tại |
| QA-19 `[bổ sung]` | câu không có số tiền "đi chợ" | — | — | mở form, điền sẵn danh mục |
| QA-20 `[bổ sung]` | gõ lần 2 "đi chợ 300k" sau khi lần 1 đổi ví sang MoMo | | | gợi ý ví MoMo (ghi nhớ thói quen) |

## 3. Kịch bản kế toán vàng (PLAN 9) — P3
| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| GOLD-01 | Lương 30tr; quẹt thẻ đi chợ 5tr; trả thẻ 5tr; nạp mục tiêu 2tr (cách a – TK riêng); chi hộ 1tr; hoàn tiền 200k; mua 1 chỉ vàng 8tr | Thu nhập 30.000.000 · Chi 4.800.000 · Tỷ lệ TK 84% · TSR +25.200.000 · Phải thu +1.000.000 · Dư nợ thẻ 0 `[Em tự tính lại: khớp]` |
| GOLD-02 | Như GOLD-01 nhưng nạp mục tiêu cách b (dành riêng) | Kết quả như GOLD-01; số dư VCB không giảm 2tr, Khả dụng giảm 2tr |

## 4. Mô hình 2 lớp (PLAN 5.5) — P3 + P4b
| ID | Kịch bản | Kỳ vọng (chế độ Gia đình) |
|---|---|---|
| L2-01 | Chồng lương 25tr TK Riêng, nộp quỹ chung 15tr; vợ lương 12tr TK Chung; vợ trả điện 1tr thẻ Riêng gắn "Cả nhà"; Quỹ chung chi đi chợ 8tr | Thu nhập GĐ 28.000.000 · Chi GĐ 9.000.000 · Quỹ chung +19.000.000 `[Em tự tính lại: khớp]` |
| L2-02 | Như trên, chồng xem chế độ "Của tôi" | Thu 25tr; khoản 15tr là TRANSFER; không thấy TK riêng của vợ |
| L2-03 | Rút quỹ chung 3tr về TK Riêng | Thu nhập GĐ ròng −3tr, hiển thị dòng "Rút quỹ chung" riêng, Chi không đổi |
| L2-04 | Báo cáo đóng góp theo thành viên | Chồng 15tr · Vợ 1tr (khoản điện) — chỉ liệt kê, không xếp hạng |

## 5. Làm tròn & Lọ — P3
| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| RND-01 | 10.000.003 ₫ chia 55/10/10/10/10/5 | Tổng 6 Lọ = 10.000.003 ₫ |
| RND-02 | 1 ₫ chia 6 Lọ | Tổng = 1 ₫, đúng 1 Lọ nhận 1 ₫ |
| RND-03 | Cấu hình Lọ tổng 99% | Từ chối lưu |
| JAR-01 | Kỳ đầu, chưa có lương, thu nhập kế hoạch nhập tay 30tr | Ngân sách Thiết yếu = 16,5tr (không phải 0) |
| JAR-02 | Thu thực nhận 35tr > kế hoạch 30tr | Ngân sách tính trên 35tr |
| JAR-03 | Ngưỡng màu 74,9% / 75% / 95% / 95,1% | Xanh / Vàng / Vàng / Đỏ |
| JAR-04 | Tốc độ chi ngày 4 của kỳ | Không hiển thị |
| JAR-05 | Tốc độ chi 1,15 / 1,16 / 1,30 / 1,31 | bình thường / vàng / vàng / đỏ |
| JAR-06 | Chi gắn Sự kiện Tết 5tr | Không tính vào % Lọ và tốc độ chi; vẫn giảm TSR |

## 6. Kỳ ngân sách, mục tiêu, earmark — P3
| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| PER-01 | Ngày bắt đầu kỳ = 10; giao dịch 09/12 và 10/12 | 09/12 thuộc kỳ 10/11–09/12; 10/12 thuộc kỳ mới; báo cáo tháng 12 gồm cả hai |
| PER-02 | Ngày bắt đầu kỳ = 28, tháng 2 | Kỳ 28/01–27/02 hợp lệ |
| EAR-01 | VCB 50tr, dành 10tr "Quỹ Tết" | Số dư 50tr · Khả dụng 40tr · TSR không đổi |
| EAR-02 | Dành riêng vượt số dư | Từ chối |
| GOAL-01 | Mục tiêu 100tr, đã có 40tr, còn 7 tháng | Cần góp/tháng = 8.572.000 (60tr ÷ 7 = 8.571.428,6 → làm tròn lên 1.000) `[Em tự tính]` |
| GOAL-02 | Quá hạn, chưa đủ | Trạng thái "Quá hạn" |
| GOAL-03 | Đã góp 95% / 94,9% mức lẽ ra phải đạt | Đúng tiến độ / Chậm tiến độ |

## 7. Lịch trả nợ — P3
| ID | Kịch bản | Kỳ vọng `[Em tự tính]` |
|---|---|---|
| LOAN-01 | Vay 120tr, 12 tháng, 12%/năm, **gốc đều** | Gốc 10.000.000/kỳ; lãi kỳ 1 = 1.200.000; lãi kỳ 12 = 100.000 |
| LOAN-02 | Vay 120tr, 12 tháng, 12%/năm, **trả đều (niên kim)** | Tổng trả mỗi kỳ ≈ 10.661.855; Σ gốc 12 kỳ = 120.000.000 đúng đến đồng (kỳ cuối bù lệch) |

> Lưu ý: PLAN ghi "dư nợ giảm dần / gốc đều / khác". Ở VN "dư nợ giảm dần" thường chính là gốc đều + lãi trên dư nợ còn lại → **trùng** với "gốc đều". Em đề xuất 2 phương thức: **Gốc đều (lãi trên dư nợ giảm dần)** và **Trả đều hằng tháng (niên kim)** — chờ Anh xác nhận.

## 8. Sức khỏe tài chính (ngưỡng biên) — P3
| ID | Đầu vào | Điểm kỳ vọng |
|---|---|---|
| HS-01 | Runway 6 tháng / 3 tháng / 0 | 40 / 20 / 0 |
| HS-02 | Tỷ lệ TK 20% / 10% / −5% | 35 / 17,5 / 0 |
| HS-03 | DTI 20% / 35% / 50% / 60% | 25 / 12,5 / 0 / 0; cảnh báo đỏ chỉ khi DTI > 35% (35,0% chưa đỏ, 35,1% đỏ) |
| HS-04 | Tổng 80 / 79,9 / 60 / 40 / 39,9 | Khỏe mạnh / Ổn định / Ổn định / Cần cải thiện / Báo động |
| HS-05 | Dữ liệu 2 tháng | Có dòng "Chưa đủ dữ liệu, kết quả chỉ để tham khảo" |
| HS-06 | Thu nhập tháng = 0 | Không chia cho 0; hiển thị "Chưa có thu nhập tháng này" |

## 9. Chốt sổ, snapshot — P5
| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| CLS-01 | Sửa giao dịch thuộc tháng đã chốt | Cảnh báo; audit `in_closed_month = true`; snapshot → "Cần chụp lại" |
| CLS-02 | MEMBER mở lại sổ | Từ chối |
| CLS-03 | Cron cuối ngày 31/12 giờ VN (17:00 UTC) | Snapshot "Tạm tính", tách Chung/Riêng, ghi ngày giá |

## 10. Offline & đồng bộ — P5
| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| OFF-01 | Mất mạng, thêm 3 giao dịch, có mạng lại | Đúng 3 bản ghi, không trùng |
| OFF-02 | Đồng bộ bị ngắt giữa chừng rồi gửi lại cả 3 | Vẫn 3 bản ghi |
| OFF-03 | Offline bấm Sửa/Xóa/Đối soát/Chốt sổ | Nút mờ + giải thích |

## 11. Riêng tư, xuất dữ liệu — P5
| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| PRV-01 | Bật con mắt | Mọi số (kể cả nhãn biểu đồ) thành `•••••• ₫` |
| XLS-01 | Xuất Excel chế độ Gia đình | 7 sheet đúng tên; dòng tổng là công thức `SUM`; không có dữ liệu Riêng của người khác |
| BAK-01 | Backup rồi Restore | Xem trước số bản ghi; phải gõ "KHÔI PHỤC"; MEMBER không ghi đè dữ liệu Chung |
| PIN-01 | Đặt PIN | PIN chỉ lưu dạng băm trên máy, không có request gửi PIN lên server |

## 12. RLS — xem `02_RLS_MATRIX.md` (RLS-01 → RLS-10) — P1

## 13. E2E (Playwright, khung iPhone WebKit + Samsung Chromium) — P6
E2E-01 Đăng nhập giả lập · E2E-02 Quick Add · E2E-03 Đóng góp quỹ chung · E2E-04 Đối soát · E2E-05 Nạp mục tiêu · E2E-06 Chốt sổ · E2E-07 Xuất Excel.

## 11. Đăng nhập, gia đình & wizard (PLAN 6.1) — P2
| ID | Kịch bản | Kỳ vọng | Tự động? |
|---|---|---|---|
| ONB-01 | Wizard: tiền mặt 2.500.000 | Số dư +2.500.000; 1 giao dịch ADJUSTMENT/OPENING nguồn WIZARD | DB test |
| ONB-02 | Thẻ tín dụng nợ 3.000.000 | Số dư −3.000.000 | DB test |
| ONB-03 | Khoản vay còn nợ 800tr | Số dư −800.000.000 | DB test |
| ONB-04 | Vàng 5 chỉ, giá trị 42,5tr | Số dư 42.500.000; số lượng 5 | DB test |
| ONB-05 | Ví số dư 0 | Có Account, không có giao dịch | DB test |
| ONB-06 | Sổ tiết kiệm thiếu lãi suất | Từ chối; không để lại Account mồ côi | DB test |
| ONB-07 | Số dư âm | Từ chối | DB test |
| ONB-08 | Người nhà B tạo Account vào nhà A qua RPC | Từ chối (RLS) | DB test |
| ONB-09 | Gửi owner_user_id của người khác trong JSON | Bị bỏ qua, chủ = người gọi; TK Riêng của vợ chồng không thấy | DB test |
| ONB-10 | Tài sản ròng ban đầu | = Σ số dư nhìn thấy được | DB test |
| INV-01..04 | Thu hồi mã · MEMBER không thấy mã · mã hết hạn · đang ở gia đình khác | INVALID / 0 dòng / INVALID / ALREADY_IN_FAMILY | DB test |
| MEM-01..03 | ADMIN duy nhất rời · thành viên rời · anon gọi RPC | Từ chối / mất quyền xem, TK chung ở lại / permission denied | DB test |
| AUTH-01 | Chưa đăng nhập mở `/settings` | Chuyển `/login?next=%2Fsettings` | Unit + chạy thử |
| AUTH-02 | `next=//evil.com` hoặc `https://…` | Bỏ qua, về `/` | Unit |
| AUTH-03 | Đăng nhập Google trên **iPhone đã cài app** (standalone) | Quay về app, đã đăng nhập | **Tay — Anh Toàn** |
| AUTH-04 | Đăng nhập Google trên **Samsung đã cài app** | Như trên | **Tay — Anh Toàn** |
| AUTH-05 | Đăng xuất mọi thiết bị trên máy A | Máy B phải đăng nhập lại (≤ 1 giờ) | **Tay** |
| ONB-UI-01 | Vợ nhập mã mời trên iPhone | Vào gia đình, thấy wizard rút gọn, thấy ví Chung | **Tay** |

## 12. Phase 3 — Logic lõi (unit test, chạy thật ngày 09/12/2026)
Các ca TX-01→20, QA-01→20, GOLD-01/02, L2-01→04, RND-01→03, JAR-01→06, PER-01/02, EAR-01/02, GOAL-01→03, LOAN-01/02, HS-01→06 ở các mục trên **đều đã có test tự động** (tất cả pass):

| Nhóm ca | File test |
|---|---|
| QA-01→20 | `src/lib/core/quickadd/parser.test.ts` |
| TX-01→20, GOLD-01/02, L2-01→04, EAR-01/02 | `src/lib/core/ledger.test.ts` |
| RND-01→03, JAR-01→06, PER-01/02 | `src/lib/core/periods-jars.test.ts` |
| GOAL-01→03, LOAN-01/02, HS-01→06 | `src/lib/core/goals-loans-health.test.ts` |

Ca bổ sung của Phase 3 (chỉ thêm, không sửa ca cũ):
| ID | Tình huống | Kết quả mong đợi |
|---|---|---|
| QA-21 | "mua 3 ti vi 5tr" | 5.000.000 (chữ "ti" không dấu không bị hiểu là "tỉ") |
| QA-22 | "tiền nhà 1.5" (số lẻ không đơn vị) | Không đoán số tiền, mở form |
| QA-23 | Ngày sai: "31/2", "ngày 40" | Bỏ qua, dùng hôm nay |
| QA-24 | "ĐI CHỢ 250K", "lương tháng 13 10tr" | Nhận đúng (hoa/thường), Thưởng thay vì Lương |
| QA-25 | "trả thẻ 5tr từ vcb" | TRANSFER VCB → Thẻ |
| TX-21 | REFUND một phần của khoản chi tách hóa đơn | Chỉ trừ đúng danh mục được hoàn |
| TX-22 | ADJUSTMENT âm (đối soát giảm) | Số dư giảm, vào báo cáo đối soát, không vào Chi |
| TX-23 | Bán vàng lỗ (bán 7,5tr, vốn 8tr) | EXPENSE 500k `is_investment`, Chi tháng không đổi |
| TX-24 | Tái tục / đáo hạn với lãi = 0 | Không sinh dòng lãi |
| L2-05 | REFUND một khoản "chi cả nhà" từ thẻ riêng | Giảm Chi GĐ, giảm Thu GĐ và đóng góp của người trả cùng số tiền |
| L2-06 | Chi riêng không gắn "Cả nhà" | Không vào báo cáo Gia đình; vào "Của tôi" |
| RND-04 | Chia 999.999.999.999.999 ₫ cho 3 phần | Không tràn số, tổng khớp |
| JAR-07 | Bật "chuyển phần dư sang tháng sau" cho Lọ Thiết yếu dư 1tr | Ngân sách Lọ này +1tr; Lọ khác không đổi |
| JAR-08 | 50/30/20 | Quy về 6 Lọ, tổng 100% |
| JAR-09 | "Hôm nay có thể chi" khi còn lại < hóa đơn chưa trả | 0 đ/ngày, hiển thị số đã vượt |
| GOAL-04 | Còn 6 ngày tới hạn (chưa đủ 1 tháng) | Tính là 1 tháng |
| LOAN-03 | Lãi 0%, gốc không chia hết cho số kỳ | Kỳ cuối bù, Σ gốc đúng |
| LOAN-04 | Lịch tự nhập (OTHER) | Từ chối nếu Σ gốc ≠ số vay hoặc kỳ không tăng dần |
| CLOSE-01 | Sửa giao dịch trong tháng đã chốt | Bị chặn (`MONTH_CLOSED`) |
| CLOSE-02 | Chốt tháng chưa kết thúc / đã chốt / tháng trước chưa chốt | Từ chối với lý do tương ứng |
| CLOSE-03 | Ảnh chụp tài sản cuối tháng | Chỉ tính giao dịch đến hết tháng đó |
| REC-01 | Đối soát số dư thực tế khớp / lệch | Khớp: không tạo giao dịch; lệch: ADJUSTMENT đúng chiều |

## 13. Phase 4b — dữ liệu thật, offline, PIN (tests/db/transactions.test.ts, tests/unit/{offline-queue,pin,view}.test.ts)
| Mã | Tình huống | Kỳ vọng |
|---|---|---|
| TX-17 | Chi tách hóa đơn 2 danh mục, tổng lệch | Lưu được khi đủ tổng; lệch → bị từ chối |
| TX-18 | Gửi lại cùng `client_id` | Trả cùng id, chỉ 1 bản ghi |
| TX-19 | Xóa mềm giao dịch | Số dư hoàn lại, có nhật ký; người nhà khác không xóa được |
| QA-20 | Ghi nhớ thói quen theo từ khóa | Lần sau gợi ý đúng ví/danh mục, đếm số lần |
| OFF-01..04 | Hàng đợi offline: trùng, dữ liệu hỏng, gửi từng phần, giới hạn 200 | Đúng thứ tự, không sập, dừng khi mất mạng |
| PIN-01..05 | Băm/so khớp PIN, muối khác, độ dài, khóa lại sau N phút, chờ sau sai nhiều | Không lưu PIN gốc; đúng ngưỡng |
| VIEW-01..06 | Dựng bức tranh: TK ẩn, chi cả nhà của người kia, số dư cuối tháng trước, bỏ số dư đầu kỳ, xóa mềm, 12 tháng | Đúng theo D-103/D-104 |
| LOAD-* | 14 truy vấn của bộ nạp dữ liệu chạy được trên lược đồ thật | Không lỗi cột |

## 14. Phase 5a — Excel, sao lưu, lọc (tests/unit/{excel,backup,tx-filter}.test.ts)
| Mã | Tình huống | Kỳ vọng |
|---|---|---|
| XLS-01..05 | Tên file, 7 sheet, công thức sống & định dạng ₫, đọc lại file, chế độ Của tôi | Đúng PLAN 6.8 |
| BKP-01..04 | Tệp rác/sai phiên bản, xem trước đếm đúng, tổng dòng lệch, danh mục không còn | Từ chối hoặc bỏ qua đúng |
| FLT-01..04 | Lọc tháng/tất cả, tìm không dấu, lọc loại/ví, nhiều từ | Đúng danh sách |

## 15. Phase 5a+ — từ app cũ (tests/unit/{lunar,group-report}.test.ts, tests/db/payer-budgets.test.ts)
| Mã | Tình huống | Kỳ vọng |
|---|---|---|
| LUN-01..04 | 09/12/2026, mùng 1 Tết 2024–2027, cuối năm âm, tháng nhuận, Trung thu | Đúng lịch |
| PAY-01..04 | Người chi mặc định, nhập hộ, TK riêng ép chủ TK, người ngoài | Đúng D-125 |
| GB-01..03 | Quyền ngân sách nhóm: ADMIN ghi, thành viên chỉ xem, gia đình khác không thấy | RLS đúng |
| GRP-01, RPT-01..05 | Ánh xạ nhóm, tách theo người chi, vượt ngân sách, TK riêng, tách hóa đơn, thiếu người chi | Đúng |

## 16. Phase 5b — thông báo, chốt sổ (tests/unit/{reminders,snapshot}.test.ts, tests/db/closing.test.ts)
| Mã | Tình huống | Kỳ vọng |
|---|---|---|
| REM-01..06 | Nhắc hạn, chốt sổ, bản tin tuần, mùng 1/rằm/Tết, ví lâu chưa đối soát, thứ tự & khóa duy nhất | Đúng |
| SNAP-01..03 | Số dư cuối tháng gỡ giao dịch sau đó, thu/chi tháng, phần Riêng tách khỏi Chung | Đúng |
| CLOSE-NEXT-01 | Tháng cần chốt kế tiếp | Đúng thứ tự, bỏ qua tháng đang chạy |
| CLOSE-DB-01..08 | Không chốt tháng chưa hết; chỉ ADMIN chốt/mở Chung; snapshot FINAL; khóa ví Chung khi đã chốt; mở lại → NEEDS_RETAKE; phần Riêng tự chốt, người khác không đọc | Đúng |


## 17. Phase 6 — bảo mật & hoàn thiện
| Mã | Nội dung | Tự động |
|---|---|---|
| SEC-01 | Mọi bảng public bật RLS | tests/db/security-audit |
| SEC-02 | Hàm SECURITY DEFINER đều `search_path=""` | tests/db/security-audit |
| SEC-03 | anon không có quyền trên bảng/view public | tests/db/security-audit |
| SEC-04 | RPC ghi không mở cho anon/public | tests/db/security-audit |
| SEC-05 | Không cột lưu mật khẩu/PIN/số thẻ | tests/db/security-audit |
| REM-BK | Nhắc sao lưu chỉ cho Quản lý, 7 ngày đầu tháng | tests/unit/reminders |
| E2E-01..07 | /preview 3 trang 200, header chống nhúng khung/nosniff, không tràn ngang, tìm→trống, mở khung nhập nhanh, manifest standalone, không lỗi console (2 thiết bị giả lập) | scripts/e2e-smoke.mjs |
| MAN-P6-1 | Phân trang: ≥ 51 giao dịch → hiện 50 + nút "Xem thêm (n)" | Thủ công |
