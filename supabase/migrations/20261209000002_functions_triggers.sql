-- =====================================================================
-- FamilyWealth — 0002: Hàm trợ giúp quyền, trigger, view
-- Hàm security definer: luôn set search_path = '' và tự kiểm tra auth.uid().
-- =====================================================================

-- ---------- Hàm trợ giúp quyền ----------
create or replace function public.is_family_member(p_family_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.family_members m
    where m.family_id = p_family_id and m.user_id = auth.uid() and m.left_at is null);
$$;

create or replace function public.is_family_admin(p_family_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.family_members m
    where m.family_id = p_family_id and m.user_id = auth.uid()
      and m.left_at is null and m.role = 'ADMIN');
$$;

-- Thấy được Account khi: là thành viên gia đình VÀ (Account Chung HOẶC mình là chủ sở hữu).
-- ADMIN cũng KHÔNG thấy Account PRIVATE của người khác (PLAN 5.4).
create or replace function public.can_see_account(p_account_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_account_id is not null and exists (
    select 1 from public.accounts a
    where a.id = p_account_id and a.deleted_at is null
      and public.is_family_member(a.family_id)
      and (a.visibility = 'SHARED' or a.owner_user_id = auth.uid()));
$$;

-- Thấy được giao dịch khi: thấy ít nhất 1 phía tài khoản, hoặc là chi tiêu "Cả nhà" trả từ TK riêng (PLAN 5.5).
create or replace function public.can_see_transaction(p_tx_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.transactions t
    where t.id = p_tx_id
      and public.is_family_member(t.family_id)
      and (public.can_see_account(t.from_account_id)
           or public.can_see_account(t.to_account_id)
           or t.is_family_expense));
$$;

-- Chủ sở hữu "riêng tư" của một Account (null nếu là Account Chung) — dùng cho audit.
create or replace function public.private_owner_of(p_account_id uuid)
returns uuid language sql stable security definer set search_path = '' as $$
  select a.owner_user_id from public.accounts a
  where a.id = p_account_id and a.visibility = 'PRIVATE';
$$;

-- ---------- updated_at ----------
create or replace function public.tg_set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['families','family_members','user_settings','accounts','asset_prices',
    'asset_valuations','categories','jars_config','budget_periods','savings_goals','events',
    'goal_earmarks','recurring_rules','loan_schedules','transactions','transaction_lines',
    'recurring_occurrences','month_closings','net_worth_snapshots']
  loop
    execute format('create trigger set_updated_at before update on public.%I
                    for each row execute function public.tg_set_updated_at()', t);
  end loop;
end $$;

-- ---------- Nhật ký thay đổi (audit_log) ----------
create or replace function public.tg_audit()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_row jsonb := coalesce(v_new, v_old);
  v_action public.audit_action;
  v_private uuid;
begin
  if tg_op = 'INSERT' then v_action := 'INSERT';
  elsif tg_op = 'DELETE' then v_action := 'DELETE';
  elsif (v_old->>'deleted_at') is null and (v_new->>'deleted_at') is not null then v_action := 'DELETE';
  elsif (v_old->>'deleted_at') is not null and (v_new->>'deleted_at') is null then v_action := 'RESTORE';
  else v_action := 'UPDATE';
  end if;

  -- Dòng liên quan tài khoản riêng → chỉ chủ sở hữu đọc được nhật ký
  if tg_table_name = 'accounts' then
    v_private := case when v_row->>'visibility' = 'PRIVATE' then (v_row->>'owner_user_id')::uuid end;
  elsif tg_table_name = 'transactions' then
    v_private := coalesce(public.private_owner_of((v_row->>'from_account_id')::uuid),
                          public.private_owner_of((v_row->>'to_account_id')::uuid));
  elsif v_row ? 'account_id' then
    v_private := public.private_owner_of((v_row->>'account_id')::uuid);
  end if;

  insert into public.audit_log(family_id, table_name, row_id, action, actor_user_id, before, after, private_owner_user_id)
  values ((v_row->>'family_id')::uuid, tg_table_name, (v_row->>'id')::uuid, v_action, auth.uid(), v_old, v_new, v_private);
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['families','family_members','accounts','asset_prices','asset_valuations',
    'categories','jars_config','budget_periods','savings_goals','events','goal_earmarks',
    'recurring_rules','loan_schedules','transactions','transaction_lines','month_closings']
  loop
    execute format('create trigger audit after insert or update or delete on public.%I
                    for each row execute function public.tg_audit()', t);
  end loop;
end $$;

-- ---------- Kiểm tra giao dịch ----------
-- Tài khoản phải cùng gia đình; REIMBURSEMENT phải vào Account Phải thu;
-- quantity_delta chỉ dùng khi 1 phía là tài sản tính theo số lượng.
create or replace function public.tg_validate_transaction()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_from public.accounts;
  v_to   public.accounts;
begin
  if new.from_account_id is not null then
    select * into v_from from public.accounts where id = new.from_account_id;
    if v_from.family_id <> new.family_id then raise exception 'TX_ACCOUNT_OTHER_FAMILY'; end if;
  end if;
  if new.to_account_id is not null then
    select * into v_to from public.accounts where id = new.to_account_id;
    if v_to.family_id <> new.family_id then raise exception 'TX_ACCOUNT_OTHER_FAMILY'; end if;
  end if;
  if new.tx_type = 'REIMBURSEMENT' and v_to.account_type <> 'RECEIVABLE' then
    raise exception 'TX_REIMBURSEMENT_NEEDS_RECEIVABLE';
  end if;
  if new.quantity_delta is not null
     and coalesce(v_from.account_type::text, '') not in ('GOLD','FOREIGN_CURRENCY','STOCK','FUND')
     and coalesce(v_to.account_type::text, '')   not in ('GOLD','FOREIGN_CURRENCY','STOCK','FUND') then
    raise exception 'TX_QUANTITY_NEEDS_QUANTITY_ASSET';
  end if;
  return new;
end $$;

create trigger validate_transaction before insert or update on public.transactions
  for each row execute function public.tg_validate_transaction();

-- Tổng dòng con = tổng giao dịch cha (INCOME/EXPENSE/REFUND), kiểm tra cuối transaction (deferred).
create or replace function public.check_transaction_lines(p_tx_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_tx public.transactions;
  v_sum bigint;
begin
  select * into v_tx from public.transactions where id = p_tx_id;
  if not found or v_tx.deleted_at is not null then return; end if;
  select coalesce(sum(amount), 0) into v_sum from public.transaction_lines where transaction_id = p_tx_id;
  if v_tx.tx_type in ('INCOME','EXPENSE','REFUND') then
    if v_sum <> v_tx.amount then
      raise exception 'TX_LINES_SUM_MISMATCH: tổng dòng % ≠ tổng giao dịch %', v_sum, v_tx.amount;
    end if;
  elsif v_sum <> 0 then
    raise exception 'TX_LINES_NOT_ALLOWED cho loại %', v_tx.tx_type;
  end if;
end $$;

create or replace function public.tg_check_lines_from_tx()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.check_transaction_lines(new.id);
  return null;
end $$;

create or replace function public.tg_check_lines_from_line()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform public.check_transaction_lines(coalesce(new.transaction_id, old.transaction_id));
  return null;
end $$;

create constraint trigger check_lines_tx after insert or update on public.transactions
  deferrable initially deferred for each row execute function public.tg_check_lines_from_tx();
create constraint trigger check_lines_line after insert or update or delete on public.transaction_lines
  deferrable initially deferred for each row execute function public.tg_check_lines_from_line();

-- ---------- Thành viên: luôn còn ≥ 1 ADMIN; MEMBER không tự nâng quyền ----------
create or replace function public.tg_family_members_before_update()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.family_id <> old.family_id or new.user_id <> old.user_id then
    raise exception 'MEMBER_IDENTITY_IMMUTABLE';
  end if;
  -- auth.uid() null = server/cron/migration (không giới hạn)
  if new.role is distinct from old.role
     and auth.uid() is not null and not public.is_family_admin(old.family_id) then
    raise exception 'ONLY_ADMIN_CAN_CHANGE_ROLE';
  end if;
  return new;
end $$;

create trigger family_members_before_update before update on public.family_members
  for each row execute function public.tg_family_members_before_update();

create or replace function public.tg_family_members_need_admin()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.families f where f.id = old.family_id)
     and not exists (select 1 from public.family_members
                     where family_id = old.family_id and role = 'ADMIN' and left_at is null) then
    raise exception 'FAMILY_NEEDS_ADMIN';
  end if;
  return null;
end $$;

create constraint trigger family_members_need_admin after update or delete on public.family_members
  deferrable initially deferred for each row execute function public.tg_family_members_need_admin();

-- ---------- Chốt sổ: chỉ ADMIN mở lại sổ ----------
create or replace function public.tg_month_closings_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and old.status = 'CLOSED' and new.status <> 'CLOSED'
     and not public.is_family_admin(old.family_id) then
    raise exception 'ONLY_ADMIN_CAN_REOPEN';
  end if;
  return new;
end $$;

create trigger month_closings_guard before update on public.month_closings
  for each row execute function public.tg_month_closings_guard();

-- ---------- Dành riêng (earmark) không vượt số dư tài khoản ----------
-- Số dư sổ cái = Σ tiền vào − Σ tiền ra. Người dùng chỉ lấy được số dư Account mình thấy được
-- (auth.uid() null = server/trigger nội bộ).
create or replace function public.account_ledger_balance(p_account_id uuid)
returns bigint language sql stable security definer set search_path = '' as $$
  select case when auth.uid() is null or public.can_see_account(p_account_id) then
    (select coalesce(sum(case when t.to_account_id = p_account_id then t.amount else -t.amount end), 0)::bigint
     from public.transactions t
     where t.deleted_at is null
       and (t.to_account_id = p_account_id or t.from_account_id = p_account_id))
  end;
$$;

create or replace function public.tg_goal_earmarks_check()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_total bigint;
begin
  select coalesce(sum(amount), 0) into v_total from public.goal_earmarks
  where account_id = new.account_id and deleted_at is null;
  if v_total < 0 then raise exception 'EARMARK_NEGATIVE'; end if;
  if v_total > public.account_ledger_balance(new.account_id) then
    raise exception 'EARMARK_EXCEEDS_BALANCE';
  end if;
  return null;
end $$;

create constraint trigger goal_earmarks_check after insert or update on public.goal_earmarks
  deferrable initially deferred for each row execute function public.tg_goal_earmarks_check();

-- ---------- View: số dư sổ cái & khả dụng (chỉ Account người gọi thấy được) ----------
create or replace view public.v_account_balances with (security_barrier = true) as
select a.id as account_id, a.family_id, a.name, a.account_type, a.visibility, a.owner_user_id,
       public.account_ledger_balance(a.id) as balance,
       coalesce((select sum(e.amount) from public.goal_earmarks e
                 where e.account_id = a.id and e.deleted_at is null), 0)::bigint as earmarked,
       public.account_ledger_balance(a.id)
         - coalesce((select sum(e.amount) from public.goal_earmarks e
                     where e.account_id = a.id and e.deleted_at is null), 0)::bigint as available,
       coalesce((select sum(case when t.to_account_id = a.id then t.quantity_delta else -t.quantity_delta end)
                 from public.transactions t
                 where t.deleted_at is null and t.quantity_delta is not null
                   and (t.to_account_id = a.id or t.from_account_id = a.id)), 0)::numeric(20,6) as quantity
from public.accounts a
where a.deleted_at is null and public.can_see_account(a.id);

-- ---------- View: giao dịch cho client (che phía tài khoản riêng của người khác — D-41) ----------
create or replace view public.v_transactions with (security_barrier = true) as
select t.id, t.family_id, t.client_id, t.tx_type, t.occurred_on, t.amount,
       case when public.can_see_account(t.from_account_id) then t.from_account_id end as from_account_id,
       case when public.can_see_account(t.to_account_id)   then t.to_account_id   end as to_account_id,
       case when t.from_account_id is not null and not public.can_see_account(t.from_account_id)
            then (select m.display_name from public.accounts a join public.family_members m
                    on m.family_id = a.family_id and m.user_id = a.owner_user_id and m.left_at is null
                  where a.id = t.from_account_id) end as from_private_owner_name,
       case when t.to_account_id is not null and not public.can_see_account(t.to_account_id)
            then (select m.display_name from public.accounts a join public.family_members m
                    on m.family_id = a.family_id and m.user_id = a.owner_user_id and m.left_at is null
                  where a.id = t.to_account_id) end as to_private_owner_name,
       t.quantity_delta, t.for_whom_kind, t.for_whom_user_id, t.is_family_expense, t.is_investment,
       t.event_id, t.recurring_rule_id, t.loan_schedule_id, t.refund_of_tx_id, t.adjustment_reason,
       t.note, t.source, t.created_at, t.updated_at, t.created_by
from public.transactions t
where t.deleted_at is null
  and public.is_family_member(t.family_id)
  and (public.can_see_account(t.from_account_id) or public.can_see_account(t.to_account_id) or t.is_family_expense);
