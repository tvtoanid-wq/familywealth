# 01 — Mô hình dữ liệu (ERD + danh sách bảng/cột)

Quy ước chung cho **mọi bảng nghiệp vụ** (không nhắc lại ở từng bảng):
`id uuid PK default gen_random_uuid()` · `family_id uuid FK families` (trừ bảng cấp người dùng) · `created_at timestamptz default now()` · `updated_at timestamptz` (trigger) · `created_by uuid FK auth.users` · `deleted_at timestamptz null` (xóa mềm). RLS bật trên tất cả.

Kiểu dữ liệu: tiền `bigint` (đồng) · lãi suất `numeric(7,4)` · số lượng `numeric(20,6)` · ngày giao dịch `date` (giờ VN) · thời điểm `timestamptz`. **Không có cột float.**

## 1. ERD (Mermaid)

```mermaid
erDiagram
  families ||--o{ family_members : has
  families ||--o{ invites : issues
  families ||--o{ accounts : owns
  families ||--o{ categories : defines
  families ||--|| jars_config : config
  families ||--o{ budget_periods : plans
  families ||--o{ transactions : records
  families ||--o{ events : plans
  families ||--o{ savings_goals : targets
  families ||--o{ recurring_rules : schedules
  families ||--o{ month_closings : closes
  families ||--o{ net_worth_snapshots : snapshots
  families ||--o{ asset_prices : prices
  family_members }o--|| users : is
  users ||--|| user_settings : has
  users ||--o{ notifications : receives
  users ||--o{ quick_add_memory : learns
  accounts ||--o{ transactions : from_to
  accounts ||--o{ asset_valuations : valued
  accounts ||--o{ loan_schedules : repays
  accounts ||--o{ goal_earmarks : earmarked
  transactions ||--|{ transaction_lines : split
  transaction_lines }o--|| categories : classified
  categories }o--o| jars_config : jar_code
  events ||--o{ transactions : tagged
  events }o--o| savings_goals : funded_by
  savings_goals ||--o{ goal_earmarks : earmark
  savings_goals }o--o| accounts : held_in
  recurring_rules ||--o{ transactions : generates
  loan_schedules ||--o{ transactions : paid_by
  month_closings ||--o{ net_worth_snapshots : finalizes
```

## 2. Danh sách bảng

### 2.1 Gia đình & người dùng
| Bảng | Cột chính | Ràng buộc / ghi chú |
|---|---|---|
| `families` | `name text`, `budget_model text` (JARS / 50_30_20 / CUSTOM), `budget_start_day smallint` (1–28, mặc định 1), `timezone text` = 'Asia/Ho_Chi_Minh' | CHECK 1 ≤ start_day ≤ 28 |
| `family_members` | `family_id`, `user_id`, `role` (ADMIN / MEMBER), `display_name`, `avatar_url`, `default_account_id`, `joined_at`, `left_at` | UNIQUE (family_id, user_id) khi `left_at is null`; mỗi gia đình ≥ 1 ADMIN (trigger) |
| `invites` | `code char(6)`, `email text null`, `expires_at`, `revoked_at`, `used_by`, `used_at` | UNIQUE code (đang hiệu lực); bảng phụ `invite_attempts (user_id, attempted_at, success)` để giới hạn nhập sai |
| `user_settings` | `user_id PK`, `theme`, `large_text bool`, `privacy_always_hide bool`, `view_mode_default`, `quiet_from time`, `quiet_to time`, `weekly_digest bool`, `push_subscription jsonb`, `onboarding_done jsonb` | PIN **không** lưu ở server (chỉ IndexedDB trên máy) |

### 2.2 Tài khoản & giá
| Bảng | Cột chính | Ràng buộc / ghi chú |
|---|---|---|
| `accounts` | Chung: `name`, `account_type`, `location` (NOT NULL), `owner_user_id`, `visibility` (SHARED / PRIVATE), `institution`, `last4 char(4)`, `note`, `archived`, `last_reconciled_on date`. Riêng (nullable): `credit_limit bigint`, `statement_day`, `due_day`, `term_months`, `interest_rate numeric(7,4)`, `opened_on`, `maturity_on`, `auto_renew bool`, `interest_payout` (END / MONTHLY / ADD_TO_PRINCIPAL), `asset_code text` (SJC, NHAN_9999, USD, FPT…), `unit` (CHI / LUONG / GRAM / UNIT), `custodian`, `cost_basis bigint`, `docs_location`, `debtor_name`, `expected_collect_on`, `loan_principal bigint`, `repay_day`, `repay_method` (REDUCING / EQUAL_PRINCIPAL / OTHER) | CHECK theo `account_type` (ví dụ CREDIT_CARD bắt buộc limit/statement_day/due_day). `last4 ~ '^[0-9]{4}$'`. **Không có** cột số TK/thẻ đầy đủ, mật khẩu, PIN, OTP |
| `asset_prices` | `asset_code`, `unit`, `price_per_unit bigint`, `priced_on date`, `source text` | Lịch sử giá; giá mới nhất = max(priced_on) |
| `asset_valuations` | `account_id`, `estimated_value bigint`, `valued_on` | Cho nhà đất/xe/tài sản khác; nhắc 6 tháng |

### 2.3 Danh mục, Lọ, kỳ ngân sách
| Bảng | Cột chính | Ràng buộc / ghi chú |
|---|---|---|
| `categories` | `name`, `kind` (EXPENSE / INCOME), `jar_code` (NEC/FFA/LTSS/EDU/PLAY/GIVE, null cho thu), `icon`, `sort_order`, `is_system bool` (Lãi vay, Chi hộ không thu hồi, Lãi/lỗ đầu tư…), `parent_id` | Danh mục hệ thống không xóa được |
| `jars_config` | `family_id PK`, `nec_pct … give_pct numeric(5,2)`, `rollover jsonb` (theo từng Lọ), `burn_yellow numeric(4,2)` = 1.15, `burn_red` = 1.30 | CHECK tổng % = 100 |
| `budget_periods` | `period_start date`, `period_end date`, `planned_income bigint`, `planned_income_source` (AVG3 / MANUAL) | UNIQUE (family_id, period_start) |

### 2.4 Giao dịch
| Bảng | Cột chính | Ràng buộc / ghi chú |
|---|---|---|
| `transactions` | `client_id uuid`, `tx_type` (INCOME / EXPENSE / TRANSFER / REIMBURSEMENT / REFUND / ADJUSTMENT), `occurred_on date`, `amount bigint > 0`, `from_account_id`, `to_account_id`, `quantity_delta numeric(20,6)` (vàng/CK/ngoại tệ), `for_whom` (FAMILY / user_id / PARENTS), `is_family_expense bool`, `is_investment bool`, `event_id`, `recurring_rule_id`, `loan_schedule_id`, `refund_of_tx_id`, `adjustment_reason` (OPENING / RECONCILE / OTHER), `note`, `source` (QUICK_ADD / FORM / RECURRING / WIZARD / OFFLINE) | **UNIQUE (family_id, client_id)**; CHECK tài khoản theo loại (INCOME chỉ `to`, EXPENSE chỉ `from`, TRANSFER/REIMBURSEMENT cả hai và khác nhau, ADJUSTMENT đúng một phía); index (family_id, occurred_on) |
| `transaction_lines` | `transaction_id`, `category_id`, `amount bigint > 0`, `note` | Trigger hoãn: Σ lines = `transactions.amount` cho INCOME/EXPENSE/REFUND |

### 2.5 Sự kiện, mục tiêu, định kỳ, nợ vay
| Bảng | Cột chính | Ràng buộc / ghi chú |
|---|---|---|
| `events` | `name`, `budget bigint`, `starts_on`, `ends_on`, `funding_goal_id` | Giao dịch gắn sự kiện không tính vào % Lọ |
| `savings_goals` | `name`, `target bigint`, `starts_on`, `due_on`, `hold_method` (ACCOUNT / EARMARK), `account_id`, `visibility`, `owner_user_id`, `completed_at` | ACCOUNT → nạp/rút là TRANSFER thật |
| `goal_earmarks` | `goal_id`, `account_id`, `amount bigint` (+ nạp / − rút), `occurred_on` | Σ earmark theo account ≤ số dư |
| `recurring_rules` | `kind` (BILL / INCOME), `name`, `category_id`, `account_id`, `amount bigint`, `rrule` (MONTHLY + day / YEARLY…), `remind_days_before`, `next_due_on`, `active` | |
| `recurring_occurrences` | `rule_id`, `due_on`, `status` (PENDING / PAID / SKIPPED), `transaction_id` | Bảng phụ, để biết kỳ nào đã trả |
| `loan_schedules` | `loan_account_id`, `period_no`, `due_on`, `principal_due bigint`, `interest_due bigint`, `paid_tx_principal_id`, `paid_tx_interest_id`, `status` | Sinh tự động theo phương thức vay |

### 2.6 Chốt sổ, snapshot, thông báo, nhật ký
| Bảng | Cột chính | Ràng buộc / ghi chú |
|---|---|---|
| `month_closings` | `month date` (ngày 1), `scope` (SHARED / PRIVATE), `scope_user_id`, `status` (OPEN / CLOSED / REOPENED), `closed_by`, `closed_at`, `checklist jsonb` | UNIQUE (family_id, month, scope, scope_user_id) |
| `net_worth_snapshots` | `month date`, `scope`, `scope_user_id`, `status` (PROVISIONAL / FINAL / NEEDS_RETAKE), `total_assets`, `total_liabilities`, `net_worth`, `income`, `expense`, `breakdown jsonb`, `prices_as_of date` | Phần Chung và phần Riêng lưu tách dòng |
| `notifications` | `user_id`, `kind`, `title`, `body`, `link`, `scheduled_for`, `sent_push_at`, `read_at` | Chỉ người nhận đọc được |
| `quick_add_memory` | `user_id null` (null = cấp gia đình), `keyword`, `category_id`, `account_id`, `hits`, `last_used_at` | |
| `audit_log` | `table_name`, `row_id`, `action` (INSERT/UPDATE/DELETE/RESTORE), `actor_user_id`, `at`, `before jsonb`, `after jsonb`, `in_closed_month bool` | Chỉ thêm, không sửa/xóa; dòng thuộc Account PRIVATE chỉ chủ sở hữu đọc |

## 3. View & hàm SQL chính
| Tên | Vai trò |
|---|---|
| `v_account_balances` | Số dư sổ cái từng Account = Σ vào − Σ ra (bỏ `deleted_at`) |
| `v_account_available` | Khả dụng = số dư − Σ `goal_earmarks` |
| `v_holdings` | Số lượng hiện có, giá vốn bình quân, giá thị trường, lãi/lỗ tạm tính |
| `v_transactions` | View đọc giao dịch cho client — che phía Account riêng của người khác (D-41) |
| `fn_summary(family_id, view_mode, from, to)` | Thu nhập / Chi tiêu / Đóng góp / Rút quỹ theo định nghĩa 5.3 + 5.5 |
| `fn_net_worth(family_id, view_mode, as_of)` | Tài sản ròng theo D-21…D-24 |
| `fn_jar_usage(family_id, period_start)` | Ngân sách, đã dùng, % và tốc độ chi từng Lọ |
| `fn_health_score(family_id, view_mode, month)` | 3 chỉ số + điểm |
| `fn_recompute_balances()` | Kiểm tra đối chiếu (dùng khi có cache sau này) |

## 4. Chừa đường cho Backlog (không code ở MVP)
- `transactions.attachment_path` (null) → ảnh hóa đơn (BL-2); `transactions.import_hash` (null) → nhập sao kê chống trùng (BL-3).
- `for_whom` lưu user_id/nhãn → theo dõi chi phí từng con (BL-4) chỉ cần thêm bảng `dependents`.
- `transactions.currency_code` + `fx_rate` (null) → chi ngoại tệ khi đi nước ngoài (BL-13).
- `categories` + `events` đủ cho Sổ hiếu hỉ (BL-1) và nhắc lịch âm (BL-12) bằng bảng mới, không đổi bảng cũ.
