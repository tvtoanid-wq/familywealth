-- =====================================================================
-- FamilyWealth — 0004: Row Level Security & quyền (docs/02_RLS_MATRIX.md)
-- Nguyên tắc: thu hồi toàn bộ quyền mặc định của Supabase, chỉ cấp đúng thứ cần.
-- Không cấp DELETE cho client (xóa = xóa mềm qua UPDATE deleted_at).
-- =====================================================================

-- ---------- Bật RLS trên MỌI bảng ----------
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;

-- ---------- Thu hồi quyền mặc định ----------
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

-- Hàm client được gọi (RPC) hoặc được policy/view dùng
grant execute on function public.is_family_member(uuid), public.is_family_admin(uuid),
  public.can_see_account(uuid), public.can_see_transaction(uuid),
  public.create_family(text, text), public.create_invite(uuid, text), public.join_family(text, text),
  public.account_ledger_balance(uuid)
  to authenticated;

-- ---------- families ----------
grant select, update (name, budget_model, budget_start_day) on public.families to authenticated;
create policy families_select on public.families for select to authenticated
  using (public.is_family_member(id));
create policy families_update on public.families for update to authenticated
  using (public.is_family_admin(id)) with check (public.is_family_admin(id));

-- ---------- family_members ----------
grant select, update (display_name, avatar_url, default_account_id, role, left_at) on public.family_members to authenticated;
create policy family_members_select on public.family_members for select to authenticated
  using (public.is_family_member(family_id));
create policy family_members_update on public.family_members for update to authenticated
  using (public.is_family_admin(family_id) or user_id = auth.uid())
  with check (public.is_family_admin(family_id) or user_id = auth.uid());

-- ---------- invites (chỉ ADMIN; tạo qua RPC create_invite, tham gia qua join_family) ----------
grant select, update (revoked_at) on public.invites to authenticated;
create policy invites_admin_select on public.invites for select to authenticated
  using (public.is_family_admin(family_id));
create policy invites_admin_update on public.invites for update to authenticated
  using (public.is_family_admin(family_id)) with check (public.is_family_admin(family_id));

-- invite_attempts, audit ghi bằng hàm security definer: không cấp quyền nào cho client.

-- ---------- user_settings (của chính mình) ----------
grant select, insert, update on public.user_settings to authenticated;
create policy user_settings_own on public.user_settings for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- accounts ----------
grant select, insert, update on public.accounts to authenticated;
create policy accounts_select on public.accounts for select to authenticated
  using (deleted_at is null and public.is_family_member(family_id)
         and (visibility = 'SHARED' or owner_user_id = auth.uid()));
create policy accounts_insert on public.accounts for insert to authenticated
  with check (public.is_family_member(family_id) and owner_user_id = auth.uid() and created_by = auth.uid());
create policy accounts_update on public.accounts for update to authenticated
  using (public.is_family_member(family_id) and (visibility = 'SHARED' or owner_user_id = auth.uid()))
  with check (public.is_family_member(family_id) and (visibility = 'SHARED' or owner_user_id = auth.uid()));

-- ---------- Bảng gắn với 1 Account: quyền theo Account ----------
grant select, insert, update on public.asset_valuations, public.goal_earmarks, public.loan_schedules to authenticated;
create policy asset_valuations_all on public.asset_valuations for all to authenticated
  using (public.can_see_account(account_id)) with check (public.can_see_account(account_id));
create policy loan_schedules_all on public.loan_schedules for all to authenticated
  using (public.can_see_account(loan_account_id)) with check (public.can_see_account(loan_account_id));

-- ---------- Bảng chung của gia đình: mọi thành viên xem & ghi ----------
grant select, insert, update on public.asset_prices, public.events to authenticated;
create policy asset_prices_all on public.asset_prices for all to authenticated
  using (public.is_family_member(family_id)) with check (public.is_family_member(family_id));
create policy events_all on public.events for all to authenticated
  using (public.is_family_member(family_id)) with check (public.is_family_member(family_id));

-- ---------- categories: thành viên thêm; sửa/xóa: ADMIN hoặc người tạo; danh mục hệ thống không sửa ----------
grant select, insert, update on public.categories to authenticated;
create policy categories_select on public.categories for select to authenticated
  using (public.is_family_member(family_id));
create policy categories_insert on public.categories for insert to authenticated
  with check (public.is_family_member(family_id) and not is_system and created_by = auth.uid());
create policy categories_update on public.categories for update to authenticated
  using (not is_system and (public.is_family_admin(family_id) or created_by = auth.uid()))
  with check (not is_system and (public.is_family_admin(family_id) or created_by = auth.uid()));

-- ---------- jars_config, budget_periods: xem = thành viên; sửa = ADMIN ----------
grant select, insert, update on public.jars_config, public.budget_periods to authenticated;
create policy jars_select on public.jars_config for select to authenticated using (public.is_family_member(family_id));
create policy jars_write on public.jars_config for update to authenticated
  using (public.is_family_admin(family_id)) with check (public.is_family_admin(family_id));
create policy budget_periods_select on public.budget_periods for select to authenticated using (public.is_family_member(family_id));
create policy budget_periods_insert on public.budget_periods for insert to authenticated with check (public.is_family_admin(family_id));
create policy budget_periods_update on public.budget_periods for update to authenticated
  using (public.is_family_admin(family_id)) with check (public.is_family_admin(family_id));

-- ---------- savings_goals ----------
grant select, insert, update on public.savings_goals to authenticated;
create policy savings_goals_select on public.savings_goals for select to authenticated
  using (public.is_family_member(family_id) and (visibility = 'SHARED' or owner_user_id = auth.uid()));
create policy savings_goals_insert on public.savings_goals for insert to authenticated
  with check (public.is_family_member(family_id) and owner_user_id = auth.uid()
              and (account_id is null or public.can_see_account(account_id)));
create policy savings_goals_update on public.savings_goals for update to authenticated
  using (public.is_family_member(family_id) and (visibility = 'SHARED' or owner_user_id = auth.uid()))
  with check (public.is_family_member(family_id) and (visibility = 'SHARED' or owner_user_id = auth.uid())
              and (account_id is null or public.can_see_account(account_id)));

create policy goal_earmarks_all on public.goal_earmarks for all to authenticated
  using (public.can_see_account(account_id)
         and exists (select 1 from public.savings_goals g where g.id = goal_id))
  with check (public.can_see_account(account_id)
              and exists (select 1 from public.savings_goals g where g.id = goal_id));

-- ---------- recurring ----------
grant select, insert, update on public.recurring_rules, public.recurring_occurrences to authenticated;
create policy recurring_rules_all on public.recurring_rules for all to authenticated
  using (public.is_family_member(family_id) and (account_id is null or public.can_see_account(account_id)))
  with check (public.is_family_member(family_id) and (account_id is null or public.can_see_account(account_id)));
create policy recurring_occurrences_all on public.recurring_occurrences for all to authenticated
  using (exists (select 1 from public.recurring_rules r where r.id = rule_id))
  with check (exists (select 1 from public.recurring_rules r where r.id = rule_id));

-- ---------- transactions ----------
-- Client ĐỌC qua view v_transactions (che phía TK riêng người khác).
-- Trên bảng gốc chỉ cấp SELECT các cột không nhạy cảm (đủ cho UPDATE ... WHERE id = ...).
grant select (id, family_id, client_id, updated_at, deleted_at, created_by) on public.transactions to authenticated;
grant insert, update on public.transactions to authenticated;
create policy transactions_select on public.transactions for select to authenticated
  using (public.is_family_member(family_id)
         and (public.can_see_account(from_account_id) or public.can_see_account(to_account_id) or is_family_expense));
-- Ghi/sửa: phải thấy được MỌI phía tài khoản của giao dịch
create policy transactions_insert on public.transactions for insert to authenticated
  with check (public.is_family_member(family_id) and created_by = auth.uid()
              and (from_account_id is null or public.can_see_account(from_account_id))
              and (to_account_id   is null or public.can_see_account(to_account_id)));
create policy transactions_update on public.transactions for update to authenticated
  using (public.is_family_member(family_id)
         and (from_account_id is null or public.can_see_account(from_account_id))
         and (to_account_id   is null or public.can_see_account(to_account_id)))
  with check (public.is_family_member(family_id)
              and (from_account_id is null or public.can_see_account(from_account_id))
              and (to_account_id   is null or public.can_see_account(to_account_id)));

grant select, insert, update on public.transaction_lines to authenticated;
create policy transaction_lines_select on public.transaction_lines for select to authenticated
  using (public.can_see_transaction(transaction_id));
create or replace function public.can_write_transaction(p_tx_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.transactions t
    where t.id = p_tx_id and public.is_family_member(t.family_id)
      and (t.from_account_id is null or public.can_see_account(t.from_account_id))
      and (t.to_account_id   is null or public.can_see_account(t.to_account_id)));
$$;
revoke execute on function public.can_write_transaction(uuid) from public, anon;
grant execute on function public.can_write_transaction(uuid) to authenticated;

create policy transaction_lines_insert on public.transaction_lines for insert to authenticated
  with check (public.can_write_transaction(transaction_id)
              and family_id = (select t.family_id from public.transactions t where t.id = transaction_id));
create policy transaction_lines_update on public.transaction_lines for update to authenticated
  using (public.can_write_transaction(transaction_id))
  with check (public.can_write_transaction(transaction_id)
              and family_id = (select t.family_id from public.transactions t where t.id = transaction_id));

grant select on public.v_transactions, public.v_account_balances to authenticated;

-- ---------- month_closings ----------
grant select, insert, update (status, closed_by, closed_at, checklist) on public.month_closings to authenticated;
create policy month_closings_select on public.month_closings for select to authenticated
  using (public.is_family_member(family_id) and (scope = 'SHARED' or scope_user_id = auth.uid()));
create policy month_closings_insert on public.month_closings for insert to authenticated
  with check (public.is_family_member(family_id) and (
    (scope = 'SHARED' and public.is_family_admin(family_id)) or (scope = 'PRIVATE' and scope_user_id = auth.uid())));
create policy month_closings_update on public.month_closings for update to authenticated
  using (public.is_family_member(family_id) and (
    (scope = 'SHARED' and public.is_family_admin(family_id)) or (scope = 'PRIVATE' and scope_user_id = auth.uid())))
  with check (public.is_family_member(family_id) and (
    (scope = 'SHARED' and public.is_family_admin(family_id)) or (scope = 'PRIVATE' and scope_user_id = auth.uid())));

-- ---------- net_worth_snapshots: chỉ đọc (server/cron ghi) ----------
grant select on public.net_worth_snapshots to authenticated;
create policy snapshots_select on public.net_worth_snapshots for select to authenticated
  using (public.is_family_member(family_id) and (scope = 'SHARED' or scope_user_id = auth.uid()));

-- ---------- notifications: chỉ người nhận; chỉ được đánh dấu đã đọc ----------
grant select, update (read_at) on public.notifications to authenticated;
create policy notifications_own on public.notifications for select to authenticated using (user_id = auth.uid());
create policy notifications_read on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------- quick_add_memory ----------
grant select, insert, update on public.quick_add_memory to authenticated;
create policy quick_add_memory_select on public.quick_add_memory for select to authenticated
  using (public.is_family_member(family_id) and (user_id is null or user_id = auth.uid()));
create policy quick_add_memory_write on public.quick_add_memory for insert to authenticated
  with check (public.is_family_member(family_id) and (user_id is null or user_id = auth.uid()));
create policy quick_add_memory_update on public.quick_add_memory for update to authenticated
  using (public.is_family_member(family_id) and (user_id is null or user_id = auth.uid()))
  with check (public.is_family_member(family_id) and (user_id is null or user_id = auth.uid()));

-- ---------- audit_log: chỉ đọc, ẩn dòng liên quan TK riêng của người khác ----------
grant select on public.audit_log to authenticated;
create policy audit_log_select on public.audit_log for select to authenticated
  using (public.is_family_member(family_id)
         and (private_owner_user_id is null or private_owner_user_id = auth.uid()));
