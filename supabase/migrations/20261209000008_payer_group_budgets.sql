-- Phase 5a+: "Người chi" cho từng giao dịch + ngân sách theo nhóm danh mục (mang từ app Sổ thu chi cũ sang).

-- 1. Người chi. Giao dịch cũ: coi người nhập là người chi.
alter table public.transactions add column paid_by_user_id uuid references auth.users(id) on delete set null;
update public.transactions set paid_by_user_id = created_by where paid_by_user_id is null;
create index transactions_paid_by_idx on public.transactions(family_id, paid_by_user_id) where deleted_at is null;

-- 2. View cho client: thêm cột ở CUỐI (create or replace chỉ cho phép thêm cuối).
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
       t.note, t.source, t.created_at, t.updated_at, t.created_by, t.paid_by_user_id
from public.transactions t
where t.deleted_at is null
  and public.is_family_member(t.family_id)
  and (public.can_see_account(t.from_account_id) or public.can_see_account(t.to_account_id) or t.is_family_expense);

-- 3. create_transaction nhận paid_by_user_id.
--    Chi từ TK Riêng → người chi = chủ TK (bỏ qua giá trị gửi lên). Người chi phải là thành viên gia đình.
create or replace function public.create_transaction(p_family_id uuid, p_tx jsonb, p_lines jsonb default '[]'::jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
  v_client uuid := (p_tx->>'client_id')::uuid;
  v_from uuid := nullif(p_tx->>'from_account_id', '')::uuid;
  v_payer uuid := coalesce(nullif(p_tx->>'paid_by_user_id', '')::uuid, auth.uid());
  v_owner uuid;
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select t.id into v_id from public.transactions t where t.family_id = p_family_id and t.client_id = v_client;
  if v_id is not null then return v_id; end if;

  if v_from is not null then
    select a.owner_user_id into v_owner from public.accounts a where a.id = v_from and a.visibility = 'PRIVATE';
    if v_owner is not null then v_payer := v_owner; end if;
  end if;
  if not exists (select 1 from public.family_members m where m.family_id = p_family_id and m.user_id = v_payer and m.left_at is null) then
    raise exception 'PAYER_NOT_MEMBER';
  end if;

  insert into public.transactions (
    family_id, client_id, tx_type, occurred_on, amount, from_account_id, to_account_id, quantity_delta,
    for_whom_kind, is_family_expense, is_investment, event_id, refund_of_tx_id, adjustment_reason, note, source, created_by, paid_by_user_id)
  values (
    p_family_id, v_client, (p_tx->>'tx_type')::public.tx_type, (p_tx->>'occurred_on')::date, (p_tx->>'amount')::bigint,
    v_from, nullif(p_tx->>'to_account_id', '')::uuid, nullif(p_tx->>'quantity_delta', '')::numeric,
    'FAMILY', coalesce((p_tx->>'is_family_expense')::boolean, false), coalesce((p_tx->>'is_investment')::boolean, false),
    nullif(p_tx->>'event_id', '')::uuid, nullif(p_tx->>'refund_of_tx_id', '')::uuid,
    nullif(p_tx->>'adjustment_reason', '')::public.adjustment_reason, nullif(p_tx->>'note', ''),
    coalesce(nullif(p_tx->>'source', '')::public.tx_source, 'FORM'), auth.uid(), v_payer)
  returning id into v_id;

  insert into public.transaction_lines (family_id, transaction_id, category_id, amount)
  select p_family_id, v_id, (l->>'category_id')::uuid, (l->>'amount')::bigint from jsonb_array_elements(p_lines) l;
  return v_id;
end $$;

-- 4. Ngân sách tháng theo NHÓM danh mục (10 nhóm cố định trong app; khóa nhóm là chữ).
create table public.group_budgets (
  id         uuid primary key default gen_random_uuid(),
  family_id  uuid not null references public.families(id) on delete cascade,
  group_key  text not null check (group_key ~ '^[a-z0-9-]{2,30}$'),
  amount     bigint not null check (amount >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null,
  unique (family_id, group_key)
);
alter table public.group_budgets enable row level security;
grant select, insert, update, delete on public.group_budgets to authenticated;
create policy group_budgets_select on public.group_budgets for select to authenticated using (public.is_family_member(family_id));
create policy group_budgets_insert on public.group_budgets for insert to authenticated with check (public.is_family_admin(family_id));
create policy group_budgets_update on public.group_budgets for update to authenticated
  using (public.is_family_admin(family_id)) with check (public.is_family_admin(family_id));
create policy group_budgets_delete on public.group_budgets for delete to authenticated using (public.is_family_admin(family_id));
create trigger set_updated_at before update on public.group_budgets for each row execute function public.tg_set_updated_at();
create trigger audit after insert or update or delete on public.group_budgets for each row execute function public.tg_audit();
