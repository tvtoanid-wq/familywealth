# 02 — Ma trận quyền RLS (bảng × vai trò × thao tác)

Ký hiệu: ✅ được · ❌ không · 🔒 chỉ dòng của chính mình · S = chỉ dòng thuộc Account `SHARED` · P = Account `PRIVATE` của chính mình. "Người ngoài" = không thuộc gia đình (vd B1 với nhà A). Xóa = xóa mềm (UPDATE `deleted_at`); quyền DELETE thật bị thu hồi với mọi vai trò phía client.

| Bảng | ADMIN: Xem | ADMIN: Thêm/Sửa/Xóa | MEMBER: Xem | MEMBER: Thêm/Sửa/Xóa | Người ngoài |
|---|---|---|---|---|---|
| `families` | ✅ | Sửa ✅ | ✅ | ❌ | ❌ |
| `family_members` | ✅ | ✅ (thêm/đổi vai trò/xóa) | ✅ | 🔒 sửa tên/avatar/ví mặc định của mình; rời gia đình | ❌ |
| `invites` | ✅ | ✅ tạo / thu hồi | ❌ | ❌ | ❌ (chỉ dùng mã qua RPC `fn_join_family`) |
| `user_settings` | 🔒 | 🔒 | 🔒 | 🔒 | ❌ |
| `accounts` | S + P | S: ✅ · P: 🔒 | S + P | S: ✅ · P: 🔒 | ❌ |
| `asset_prices` | ✅ | ✅ | ✅ | ✅ | ❌ |
| `asset_valuations` | theo Account | theo Account | theo Account | theo Account | ❌ |
| `categories` | ✅ | ✅ (trừ `is_system`) | ✅ | Thêm ✅, sửa/xóa của mình | ❌ |
| `jars_config` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `budget_periods` | ✅ | ✅ | ✅ | ❌ | ❌ |
| `transactions` (đọc qua `v_transactions`) | dòng chạm ≥ 1 Account thấy được | nếu thấy được **cả hai** phía của giao dịch | như ADMIN | như ADMIN | ❌ |
| `transaction_lines` | theo giao dịch cha | theo giao dịch cha | theo giao dịch cha | theo giao dịch cha | ❌ |
| `events` | ✅ | ✅ | ✅ | ✅ | ❌ |
| `savings_goals` | SHARED + của mình | SHARED ✅ · PRIVATE 🔒 | SHARED + của mình | SHARED ✅ · PRIVATE 🔒 | ❌ |
| `goal_earmarks` | theo goal + Account | theo goal + Account | theo goal + Account | theo goal + Account | ❌ |
| `recurring_rules` / `recurring_occurrences` | theo Account | theo Account | theo Account | theo Account | ❌ |
| `loan_schedules` | theo Account vay | theo Account vay | theo Account vay | theo Account vay | ❌ |
| `month_closings` | ✅ | Chốt SHARED ✅; **mở lại** ✅ | ✅ | Chốt PRIVATE 🔒; không mở lại | ❌ |
| `net_worth_snapshots` | SHARED + PRIVATE của mình | ❌ (chỉ server/cron ghi) | SHARED + PRIVATE của mình | ❌ | ❌ |
| `notifications` | 🔒 | Đánh dấu đã đọc 🔒 | 🔒 | Đánh dấu đã đọc 🔒 | ❌ |
| `quick_add_memory` | 🔒 + dòng gia đình | 🔒 | 🔒 + dòng gia đình | 🔒 | ❌ |
| `audit_log` | dòng thuộc dữ liệu mình thấy được | ❌ (trigger ghi) | như ADMIN | ❌ | ❌ |

## Quy tắc bổ sung
1. **PRIVATE tuyệt đối:** ADMIN cũng không xem Account PRIVATE của người khác, kể cả qua số tổng (`fn_summary`, `fn_net_worth`, snapshot, Excel, Backup).
2. **Giao dịch Chung ↔ Riêng người khác** (vd vợ đóng góp từ TK riêng vào quỹ chung): chồng thấy giao dịch nhưng cột tài khoản riêng bị che → hiển thị "Tài khoản riêng của Vợ", không có tên TK, không có số dư.
3. **Sửa giao dịch:** chỉ khi người sửa thấy được cả hai phía; nếu không, chỉ người tạo/chủ TK riêng được sửa.
4. **Restore JSON:** dữ liệu Chung chỉ ADMIN; dữ liệu Riêng chỉ chủ sở hữu (RPC `security definer` tự kiểm tra `auth.uid()`).
5. **Realtime & Storage:** bật RLS tương tự; client chỉ dùng sự kiện để gọi lại view/hàm.
6. **Hàm `security definer`:** chỉ dùng cho `fn_join_family`, `fn_summary`, `fn_net_worth`, `fn_jar_usage`, `fn_health_score`, `fn_restore`, cron; bắt buộc `set search_path = ''` và kiểm tra thành viên ở dòng đầu.

## Kịch bản test RLS (Phase 1, 3 người dùng giả lập)
| ID | Kịch bản | Kỳ vọng |
|---|---|---|
| RLS-01 | B1 đọc/ghi bất kỳ bảng nào của nhà A | 0 dòng / lỗi quyền |
| RLS-02 | A2 đọc Account PRIVATE của A1 | 0 dòng |
| RLS-03 | A2 gọi `fn_net_worth(A, 'FAMILY')` và `'MINE'` | Không chứa giá trị Account PRIVATE của A1 |
| RLS-04 | A2 sửa `jars_config` | Bị từ chối |
| RLS-05 | A2 tạo mã mời / mở lại sổ đã chốt | Bị từ chối |
| RLS-06 | A1 chuyển Riêng → Chung; A2 đọc `v_transactions` | Thấy giao dịch, `from_account_id` = NULL, nhãn "TK riêng của A1" |
| RLS-07 | Realtime: A1 thêm giao dịch trên TK PRIVATE | A2 và B1 không nhận sự kiện |
| RLS-08 | Client gọi DELETE thật trên `transactions` | Bị từ chối |
| RLS-09 | B1 nhập mã mời sai 6 lần trong 15 phút | Lần 6 bị khóa |
| RLS-10 | Ghi `audit_log` trực tiếp từ client | Bị từ chối |
