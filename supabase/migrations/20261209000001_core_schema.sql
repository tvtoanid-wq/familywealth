-- =====================================================================
-- FamilyWealth — 0001: Kiểu dữ liệu & bảng lõi
-- Luật: tiền = bigint (đồng), lãi suất = numeric(7,4), số lượng = numeric(20,6).
-- KHÔNG có cột float. KHÔNG có cột số tài khoản/thẻ đầy đủ, mật khẩu, PIN, OTP.
-- =====================================================================

-- ---------- Kiểu liệt kê ----------
create type public.member_role       as enum ('ADMIN', 'MEMBER');
create type public.budget_model      as enum ('JARS', 'RULE_50_30_20', 'CUSTOM');
create type public.account_type      as enum (
  'CASH', 'BANK', 'EWALLET', 'CREDIT_CARD', 'SAVINGS_DEPOSIT', 'GOLD',
  'FOREIGN_CURRENCY', 'STOCK', 'FUND', 'REAL_ESTATE', 'VEHICLE', 'OTHER_ASSET',
  'RECEIVABLE', 'LOAN');
create type public.visibility        as enum ('SHARED', 'PRIVATE');
create type public.interest_payout   as enum ('END_OF_TERM', 'MONTHLY', 'ADD_TO_PRINCIPAL');
create type public.asset_unit        as enum ('CHI', 'LUONG', 'GRAM', 'UNIT');
create type public.repay_method      as enum ('EQUAL_PRINCIPAL', 'ANNUITY', 'OTHER');
create type public.jar_code          as enum ('NEC', 'FFA', 'LTSS', 'EDU', 'PLAY', 'GIVE');
create type public.category_kind     as enum ('EXPENSE', 'INCOME');
create type public.tx_type           as enum ('INCOME', 'EXPENSE', 'TRANSFER', 'REIMBURSEMENT', 'REFUND', 'ADJUSTMENT');
create type public.for_whom_kind     as enum ('FAMILY', 'MEMBER', 'PARENTS');
create type public.adjustment_reason as enum ('OPENING', 'RECONCILE', 'OTHER');
create type public.tx_source         as enum ('QUICK_ADD', 'FORM', 'RECURRING', 'WIZARD', 'OFFLINE', 'SYSTEM');
create type public.hold_method       as enum ('ACCOUNT', 'EARMARK');
create type public.recurring_kind    as enum ('BILL', 'INCOME');
create type public.occurrence_status as enum ('PENDING', 'PAID', 'SKIPPED');
create type public.closing_scope     as enum ('SHARED', 'PRIVATE');
create type public.closing_status    as enum ('OPEN', 'CLOSED', 'REOPENED');
create type public.snapshot_status   as enum ('PROVISIONAL', 'FINAL', 'NEEDS_RETAKE');
create type public.audit_action      as enum ('INSERT', 'UPDATE', 'DELETE', 'RESTORE');

-- ---------- Gia đình & người dùng ----------
create table public.families (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (length(trim(name)) between 1 and 60),
  budget_model     public.budget_model not null default 'JARS',
  budget_start_day smallint not null default 1 check (budget_start_day between 1 and 28),
  timezone         text not null default 'Asia/Ho_Chi_Minh',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  created_by       uuid references auth.users(id) on delete set null,
  deleted_at       timestamptz
);

create table public.family_members (
  id                 uuid primary key default gen_random_uuid(),
  family_id          uuid not null references public.families(id) on delete cascade,
  user_id            uuid not null references auth.users(id) on delete cascade,
  role               public.member_role not null default 'MEMBER',
  display_name       text not null check (length(trim(display_name)) between 1 and 40),
  avatar_url         text,
  default_account_id uuid,
  joined_at          timestamptz not null default now(),
  left_at            timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create unique index family_members_active_uq on public.family_members(family_id, user_id) where left_at is null;
create index family_members_user_idx on public.family_members(user_id) where left_at is null;

create table public.invites (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families(id) on delete cascade,
  code        char(6) not null check (code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{6}$'),
  email       text,
  expires_at  timestamptz not null default now() + interval '7 days',
  revoked_at  timestamptz,
  used_by     uuid references auth.users(id) on delete set null,
  used_at     timestamptz,
  created_at  timestamptz not null default now(),
  created_by  uuid references auth.users(id) on delete set null
);
create unique index invites_code_uq on public.invites(code);

create table public.invite_attempts (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references auth.users(id) on delete cascade,
  attempted_at timestamptz not null default now(),
  success      boolean not null
);
create index invite_attempts_user_idx on public.invite_attempts(user_id, attempted_at desc);

create table public.user_settings (
  user_id             uuid primary key references auth.users(id) on delete cascade,
  theme               text not null default 'SYSTEM' check (theme in ('LIGHT', 'DARK', 'SYSTEM')),
  large_text          boolean not null default false,
  privacy_always_hide boolean not null default false,
  view_mode_default   text not null default 'FAMILY' check (view_mode_default in ('FAMILY', 'MINE')),
  quiet_from          time not null default '22:00',
  quiet_to            time not null default '07:00',
  weekly_digest       boolean not null default true,
  push_subscription   jsonb,
  onboarding_done     jsonb not null default '{}'::jsonb,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- ---------- Tài khoản ----------
create table public.accounts (
  id                  uuid primary key default gen_random_uuid(),
  family_id           uuid not null references public.families(id) on delete cascade,
  name                text not null check (length(trim(name)) between 1 and 60),
  account_type        public.account_type not null,
  location            text not null check (length(trim(location)) between 1 and 80), -- nơi đang nằm / cất giữ
  owner_user_id       uuid not null references auth.users(id) on delete restrict,
  visibility          public.visibility not null default 'SHARED',
  institution         text,
  last4               char(4) check (last4 ~ '^[0-9]{4}$'),
  note                text,
  archived            boolean not null default false,
  last_reconciled_on  date,
  -- Thẻ tín dụng
  credit_limit        bigint check (credit_limit >= 0),
  statement_day       smallint check (statement_day between 1 and 31),
  due_day             smallint check (due_day between 1 and 31),
  -- Sổ tiết kiệm / khoản vay
  term_months         smallint check (term_months > 0),
  interest_rate       numeric(7,4) check (interest_rate >= 0),
  opened_on           date,
  maturity_on         date,
  auto_renew          boolean,
  interest_payout     public.interest_payout,
  -- Vàng / ngoại tệ / chứng khoán / quỹ
  asset_code          text,
  unit                public.asset_unit,
  custodian           text,
  -- Tài sản lớn
  cost_basis          bigint check (cost_basis >= 0),
  docs_location       text,
  -- Phải thu
  debtor_name         text,
  expected_collect_on date,
  -- Khoản vay
  loan_principal      bigint check (loan_principal > 0),
  repay_day           smallint check (repay_day between 1 and 31),
  repay_method        public.repay_method,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  created_by          uuid references auth.users(id) on delete set null,
  deleted_at          timestamptz,
  -- Trường bắt buộc theo loại (PLAN 5.2)
  constraint accounts_credit_card_ck check (account_type <> 'CREDIT_CARD'
    or (credit_limit is not null and statement_day is not null and due_day is not null)),
  constraint accounts_savings_ck check (account_type <> 'SAVINGS_DEPOSIT'
    or (institution is not null and term_months is not null and interest_rate is not null
        and opened_on is not null and maturity_on is not null and auto_renew is not null
        and interest_payout is not null and maturity_on > opened_on)),
  constraint accounts_gold_ck check (account_type <> 'GOLD' or (asset_code is not null and unit is not null)),
  constraint accounts_fx_ck check (account_type <> 'FOREIGN_CURRENCY' or asset_code is not null),
  constraint accounts_invest_ck check (account_type not in ('STOCK', 'FUND') or (asset_code is not null and custodian is not null)),
  constraint accounts_big_asset_ck check (account_type not in ('REAL_ESTATE', 'VEHICLE', 'OTHER_ASSET')
    or (cost_basis is not null and docs_location is not null)),
  constraint accounts_receivable_ck check (account_type <> 'RECEIVABLE' or debtor_name is not null),
  constraint accounts_loan_ck check (account_type <> 'LOAN'
    or (loan_principal is not null and interest_rate is not null and term_months is not null
        and repay_day is not null and repay_method is not null))
);
create index accounts_family_idx on public.accounts(family_id) where deleted_at is null;

alter table public.family_members
  add constraint family_members_default_account_fk
  foreign key (default_account_id) references public.accounts(id) on delete set null;

create table public.asset_prices (
  id             uuid primary key default gen_random_uuid(),
  family_id      uuid not null references public.families(id) on delete cascade,
  asset_code     text not null,
  unit           public.asset_unit not null,
  price_per_unit bigint not null check (price_per_unit > 0),
  priced_on      date not null,
  source         text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  created_by     uuid references auth.users(id) on delete set null,
  deleted_at     timestamptz
);
create index asset_prices_lookup_idx on public.asset_prices(family_id, asset_code, priced_on desc);

create table public.asset_valuations (
  id              uuid primary key default gen_random_uuid(),
  family_id       uuid not null references public.families(id) on delete cascade,
  account_id      uuid not null references public.accounts(id) on delete cascade,
  estimated_value bigint not null check (estimated_value >= 0),
  valued_on       date not null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  created_by      uuid references auth.users(id) on delete set null,
  deleted_at      timestamptz
);

-- ---------- Danh mục, Lọ, kỳ ngân sách ----------
create table public.categories (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families(id) on delete cascade,
  name        text not null check (length(trim(name)) between 1 and 60),
  kind        public.category_kind not null,
  jar_code    public.jar_code,
  icon        text,
  sort_order  integer not null default 0,
  is_system   boolean not null default false,
  system_key  text, -- khóa nội bộ cho danh mục hệ thống (vd 'LOAN_INTEREST')
  parent_id   uuid references public.categories(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid references auth.users(id) on delete set null,
  deleted_at  timestamptz,
  constraint categories_income_no_jar_ck check (kind = 'EXPENSE' or jar_code is null)
);
create unique index categories_system_key_uq on public.categories(family_id, system_key) where system_key is not null;

create table public.jars_config (
  family_id      uuid primary key references public.families(id) on delete cascade,
  nec_pct        numeric(5,2) not null default 55,
  ffa_pct        numeric(5,2) not null default 10,
  ltss_pct       numeric(5,2) not null default 10,
  edu_pct        numeric(5,2) not null default 10,
  play_pct       numeric(5,2) not null default 10,
  give_pct       numeric(5,2) not null default 5,
  rollover       jsonb not null default '{"NEC":false,"FFA":false,"LTSS":false,"EDU":false,"PLAY":false,"GIVE":false}'::jsonb,
  burn_yellow    numeric(4,2) not null default 1.15,
  burn_red       numeric(4,2) not null default 1.30,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint jars_pct_range_ck check (least(nec_pct, ffa_pct, ltss_pct, edu_pct, play_pct, give_pct) >= 0),
  constraint jars_total_100_ck check (nec_pct + ffa_pct + ltss_pct + edu_pct + play_pct + give_pct = 100),
  constraint jars_burn_ck check (burn_yellow > 0 and burn_red > burn_yellow)
);

create table public.budget_periods (
  id                    uuid primary key default gen_random_uuid(),
  family_id             uuid not null references public.families(id) on delete cascade,
  period_start          date not null,
  period_end            date not null,
  planned_income        bigint not null default 0 check (planned_income >= 0),
  planned_income_source text not null default 'AVG3' check (planned_income_source in ('AVG3', 'MANUAL')),
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  created_by            uuid references auth.users(id) on delete set null,
  constraint budget_periods_range_ck check (period_end >= period_start)
);
create unique index budget_periods_uq on public.budget_periods(family_id, period_start);

-- ---------- Sự kiện & mục tiêu ----------
create table public.savings_goals (
  id            uuid primary key default gen_random_uuid(),
  family_id     uuid not null references public.families(id) on delete cascade,
  name          text not null check (length(trim(name)) between 1 and 60),
  target        bigint not null check (target > 0),
  starts_on     date not null,
  due_on        date not null,
  hold_method   public.hold_method not null,
  account_id    uuid references public.accounts(id) on delete restrict,
  visibility    public.visibility not null default 'SHARED',
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  completed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  created_by    uuid references auth.users(id) on delete set null,
  deleted_at    timestamptz,
  constraint savings_goals_dates_ck check (due_on > starts_on),
  constraint savings_goals_account_ck check (hold_method <> 'ACCOUNT' or account_id is not null)
);

create table public.events (
  id              uuid primary key default gen_random_uuid(),
  family_id       uuid not null references public.families(id) on delete cascade,
  name            text not null check (length(trim(name)) between 1 and 60),
  budget          bigint not null check (budget >= 0),
  starts_on       date not null,
  ends_on         date not null,
  funding_goal_id uuid references public.savings_goals(id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  created_by      uuid references auth.users(id) on delete set null,
  deleted_at      timestamptz,
  constraint events_dates_ck check (ends_on >= starts_on)
);

create table public.goal_earmarks (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families(id) on delete cascade,
  goal_id     uuid not null references public.savings_goals(id) on delete cascade,
  account_id  uuid not null references public.accounts(id) on delete restrict,
  amount      bigint not null check (amount <> 0), -- + nạp / − rút
  occurred_on date not null,
  note        text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  created_by  uuid references auth.users(id) on delete set null,
  deleted_at  timestamptz
);

-- ---------- Định kỳ & nợ vay ----------
create table public.recurring_rules (
  id                 uuid primary key default gen_random_uuid(),
  family_id          uuid not null references public.families(id) on delete cascade,
  kind               public.recurring_kind not null,
  name               text not null check (length(trim(name)) between 1 and 60),
  category_id        uuid references public.categories(id) on delete set null,
  account_id         uuid references public.accounts(id) on delete set null,
  amount             bigint not null check (amount > 0),
  frequency          text not null default 'MONTHLY' check (frequency in ('MONTHLY', 'QUARTERLY', 'YEARLY')),
  day_of_month       smallint not null check (day_of_month between 1 and 31),
  month_of_year      smallint check (month_of_year between 1 and 12),
  remind_days_before smallint not null default 3 check (remind_days_before between 0 and 30),
  next_due_on        date not null,
  active             boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  created_by         uuid references auth.users(id) on delete set null,
  deleted_at         timestamptz
);

create table public.loan_schedules (
  id               uuid primary key default gen_random_uuid(),
  family_id        uuid not null references public.families(id) on delete cascade,
  loan_account_id  uuid not null references public.accounts(id) on delete cascade,
  period_no        smallint not null check (period_no > 0),
  due_on           date not null,
  principal_due    bigint not null check (principal_due >= 0),
  interest_due     bigint not null check (interest_due >= 0),
  status           public.occurrence_status not null default 'PENDING',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  created_by       uuid references auth.users(id) on delete set null,
  unique (loan_account_id, period_no)
);

-- ---------- Giao dịch ----------
create table public.transactions (
  id                 uuid primary key default gen_random_uuid(),
  family_id          uuid not null references public.families(id) on delete cascade,
  client_id          uuid not null,               -- sinh ở thiết bị, chống trùng khi đồng bộ offline
  tx_type            public.tx_type not null,
  occurred_on        date not null,               -- ngày theo giờ Việt Nam
  amount             bigint not null check (amount > 0),
  from_account_id    uuid references public.accounts(id) on delete restrict,
  to_account_id      uuid references public.accounts(id) on delete restrict,
  quantity_delta     numeric(20,6),               -- số lượng vàng/CK/ngoại tệ (dương)
  for_whom_kind      public.for_whom_kind not null default 'FAMILY',
  for_whom_user_id   uuid references auth.users(id) on delete set null,
  is_family_expense  boolean not null default false,
  is_investment      boolean not null default false,
  event_id           uuid references public.events(id) on delete set null,
  recurring_rule_id  uuid references public.recurring_rules(id) on delete set null,
  loan_schedule_id   uuid references public.loan_schedules(id) on delete set null,
  refund_of_tx_id    uuid references public.transactions(id) on delete set null,
  adjustment_reason  public.adjustment_reason,
  note               text,
  source             public.tx_source not null default 'FORM',
  -- Chừa đường cho Backlog (không dùng ở MVP)
  attachment_path    text,
  import_hash        text,
  currency_code      char(3),
  fx_rate            numeric(20,6),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  created_by         uuid not null references auth.users(id) on delete restrict,
  deleted_at         timestamptz,
  constraint transactions_client_uq unique (family_id, client_id),
  constraint transactions_quantity_ck check (quantity_delta is null or quantity_delta > 0),
  constraint transactions_accounts_ck check (
    case tx_type
      when 'INCOME'        then to_account_id is not null and from_account_id is null
      when 'REFUND'        then to_account_id is not null and from_account_id is null
      when 'EXPENSE'       then from_account_id is not null and to_account_id is null
      when 'TRANSFER'      then from_account_id is not null and to_account_id is not null and from_account_id <> to_account_id
      when 'REIMBURSEMENT' then from_account_id is not null and to_account_id is not null and from_account_id <> to_account_id
      when 'ADJUSTMENT'    then (from_account_id is null) <> (to_account_id is null)
    end),
  constraint transactions_adjustment_ck check ((tx_type = 'ADJUSTMENT') = (adjustment_reason is not null)),
  constraint transactions_family_expense_ck check (not is_family_expense or tx_type = 'EXPENSE'),
  constraint transactions_for_whom_ck check ((for_whom_kind = 'MEMBER') = (for_whom_user_id is not null))
);
create index transactions_family_date_idx on public.transactions(family_id, occurred_on desc) where deleted_at is null;
create index transactions_from_idx on public.transactions(from_account_id) where deleted_at is null;
create index transactions_to_idx on public.transactions(to_account_id) where deleted_at is null;

create table public.transaction_lines (
  id             uuid primary key default gen_random_uuid(),
  family_id      uuid not null references public.families(id) on delete cascade,
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  category_id    uuid not null references public.categories(id) on delete restrict,
  amount         bigint not null check (amount > 0),
  note           text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index transaction_lines_tx_idx on public.transaction_lines(transaction_id);

create table public.recurring_occurrences (
  id             uuid primary key default gen_random_uuid(),
  family_id      uuid not null references public.families(id) on delete cascade,
  rule_id        uuid not null references public.recurring_rules(id) on delete cascade,
  due_on         date not null,
  status         public.occurrence_status not null default 'PENDING',
  transaction_id uuid references public.transactions(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (rule_id, due_on)
);

alter table public.loan_schedules
  add column paid_tx_principal_id uuid references public.transactions(id) on delete set null,
  add column paid_tx_interest_id  uuid references public.transactions(id) on delete set null;

-- ---------- Chốt sổ, snapshot, thông báo, ghi nhớ, nhật ký ----------
create table public.month_closings (
  id            uuid primary key default gen_random_uuid(),
  family_id     uuid not null references public.families(id) on delete cascade,
  month         date not null check (extract(day from month) = 1),
  scope         public.closing_scope not null,
  scope_user_id uuid references auth.users(id) on delete cascade,
  status        public.closing_status not null default 'OPEN',
  closed_by     uuid references auth.users(id) on delete set null,
  closed_at     timestamptz,
  checklist     jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint month_closings_scope_ck check ((scope = 'PRIVATE') = (scope_user_id is not null))
);
create unique index month_closings_uq on public.month_closings(family_id, month, scope, coalesce(scope_user_id, '00000000-0000-0000-0000-000000000000'::uuid));

create table public.net_worth_snapshots (
  id                uuid primary key default gen_random_uuid(),
  family_id         uuid not null references public.families(id) on delete cascade,
  month             date not null check (extract(day from month) = 1),
  scope             public.closing_scope not null,
  scope_user_id     uuid references auth.users(id) on delete cascade,
  status            public.snapshot_status not null default 'PROVISIONAL',
  total_assets      bigint not null,
  total_liabilities bigint not null,
  net_worth         bigint not null,
  income            bigint not null,
  expense           bigint not null,
  breakdown         jsonb not null default '{}'::jsonb,
  prices_as_of      date,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint net_worth_snapshots_scope_ck check ((scope = 'PRIVATE') = (scope_user_id is not null))
);
create unique index net_worth_snapshots_uq on public.net_worth_snapshots(family_id, month, scope, coalesce(scope_user_id, '00000000-0000-0000-0000-000000000000'::uuid));

create table public.notifications (
  id            uuid primary key default gen_random_uuid(),
  family_id     uuid references public.families(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  kind          text not null,
  title         text not null,
  body          text,
  link          text,
  scheduled_for timestamptz not null default now(),
  sent_push_at  timestamptz,
  read_at       timestamptz,
  created_at    timestamptz not null default now()
);
create index notifications_user_idx on public.notifications(user_id, scheduled_for desc);

create table public.quick_add_memory (
  id           uuid primary key default gen_random_uuid(),
  family_id    uuid not null references public.families(id) on delete cascade,
  user_id      uuid references auth.users(id) on delete cascade, -- null = ghi nhớ cấp gia đình
  keyword      text not null,
  category_id  uuid references public.categories(id) on delete cascade,
  account_id   uuid references public.accounts(id) on delete cascade,
  hits         integer not null default 1,
  last_used_at timestamptz not null default now()
);
create unique index quick_add_memory_uq on public.quick_add_memory(family_id, coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid), keyword);

create table public.audit_log (
  id                    bigint generated always as identity primary key,
  family_id             uuid,
  table_name            text not null,
  row_id                uuid,
  action                public.audit_action not null,
  actor_user_id         uuid,
  at                    timestamptz not null default now(),
  before                jsonb,
  after                 jsonb,
  private_owner_user_id uuid,   -- dòng liên quan Account PRIVATE: chỉ chủ sở hữu đọc được
  in_closed_month       boolean not null default false
);
create index audit_log_family_idx on public.audit_log(family_id, at desc);
