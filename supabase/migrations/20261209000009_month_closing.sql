-- Phase 5b: Chốt sổ cuối tháng (PLAN 6.10) — khóa giao dịch tháng đã chốt, ghi snapshot tài sản ròng.

-- 1. Khóa: thêm/sửa/xóa giao dịch chạm Tài khoản của phạm vi đã chốt trong tháng đó → MONTH_CLOSED.
create or replace function public.tg_transactions_closed_guard()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  d date;
  v_dates date[];
begin
  if auth.uid() is null then return new; end if;
  v_dates := case when tg_op = 'UPDATE' then array[new.occurred_on, old.occurred_on] else array[new.occurred_on] end;
  foreach d in array v_dates loop
    if exists (
      select 1 from public.month_closings c
      where c.family_id = new.family_id and c.month = date_trunc('month', d)::date and c.status = 'CLOSED'
        and ((c.scope = 'SHARED' and exists (select 1 from public.accounts a
                where a.id in (new.from_account_id, new.to_account_id) and a.visibility = 'SHARED'))
          or (c.scope = 'PRIVATE' and exists (select 1 from public.accounts a
                where a.id in (new.from_account_id, new.to_account_id) and a.visibility = 'PRIVATE' and a.owner_user_id = c.scope_user_id)))
    ) then
      raise exception 'MONTH_CLOSED';
    end if;
  end loop;
  return new;
end $$;
create trigger transactions_closed_guard before insert or update on public.transactions
  for each row execute function public.tg_transactions_closed_guard();

-- 2. Chốt sổ: ghi trạng thái CLOSED + snapshot FINAL trong một bước (snapshot chỉ máy chủ ghi, nên dùng SECURITY DEFINER sau khi tự kiểm quyền).
create or replace function public.close_month(p_family_id uuid, p_month date, p_scope public.closing_scope, p_checklist jsonb, p_snapshot jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_scope_user uuid := case when p_scope = 'PRIVATE' then v_uid end;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
begin
  if v_uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not public.is_family_member(p_family_id) then raise exception 'NOT_MEMBER'; end if;
  if p_scope = 'SHARED' and not public.is_family_admin(p_family_id) then raise exception 'ONLY_ADMIN_CAN_CLOSE'; end if;
  if extract(day from p_month) <> 1 then raise exception 'INVALID_MONTH'; end if;
  if (p_month + interval '1 month')::date > v_today then raise exception 'NOT_ENDED'; end if;
  if exists (select 1 from public.month_closings c where c.family_id = p_family_id and c.scope = p_scope
             and c.scope_user_id is not distinct from v_scope_user and c.month = p_month and c.status = 'CLOSED') then
    raise exception 'ALREADY_CLOSED';
  end if;
  if exists (select 1 from public.month_closings c where c.family_id = p_family_id and c.scope = p_scope
             and c.scope_user_id is not distinct from v_scope_user and c.month < p_month and c.status <> 'CLOSED') then
    raise exception 'PREVIOUS_OPEN';
  end if;

  insert into public.month_closings (family_id, month, scope, scope_user_id, status, closed_by, closed_at, checklist)
  values (p_family_id, p_month, p_scope, v_scope_user, 'CLOSED', v_uid, now(), coalesce(p_checklist, '{}'))
  on conflict (family_id, month, scope, coalesce(scope_user_id, '00000000-0000-0000-0000-000000000000'::uuid))
  do update set status = 'CLOSED', closed_by = v_uid, closed_at = now(), checklist = coalesce(p_checklist, '{}');

  insert into public.net_worth_snapshots (family_id, month, scope, scope_user_id, status, total_assets, total_liabilities, net_worth, income, expense, breakdown, prices_as_of)
  values (p_family_id, p_month, p_scope, v_scope_user, 'FINAL',
    (p_snapshot->>'total_assets')::bigint, (p_snapshot->>'total_liabilities')::bigint, (p_snapshot->>'net_worth')::bigint,
    (p_snapshot->>'income')::bigint, (p_snapshot->>'expense')::bigint, coalesce(p_snapshot->'breakdown', '{}'), nullif(p_snapshot->>'prices_as_of', '')::date)
  on conflict (family_id, month, scope, coalesce(scope_user_id, '00000000-0000-0000-0000-000000000000'::uuid))
  do update set status = 'FINAL', total_assets = excluded.total_assets, total_liabilities = excluded.total_liabilities, net_worth = excluded.net_worth,
    income = excluded.income, expense = excluded.expense, breakdown = excluded.breakdown, prices_as_of = excluded.prices_as_of;
end $$;
revoke all on function public.close_month(uuid, date, public.closing_scope, jsonb, jsonb) from public, anon;
grant execute on function public.close_month(uuid, date, public.closing_scope, jsonb, jsonb) to authenticated;

-- 3. Mở lại sổ: ADMIN (phần Chung) hoặc chính chủ (phần Riêng). Snapshot → NEEDS_RETAKE.
create or replace function public.reopen_month(p_family_id uuid, p_month date, p_scope public.closing_scope)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_scope_user uuid := case when p_scope = 'PRIVATE' then v_uid end;
begin
  if v_uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if not public.is_family_member(p_family_id) then raise exception 'NOT_MEMBER'; end if;
  if p_scope = 'SHARED' and not public.is_family_admin(p_family_id) then raise exception 'ONLY_ADMIN_CAN_REOPEN'; end if;
  update public.month_closings c set status = 'REOPENED'
   where c.family_id = p_family_id and c.month = p_month and c.scope = p_scope and c.scope_user_id is not distinct from v_scope_user and c.status = 'CLOSED';
  if not found then raise exception 'NOT_CLOSED'; end if;
  update public.net_worth_snapshots s set status = 'NEEDS_RETAKE'
   where s.family_id = p_family_id and s.month = p_month and s.scope = p_scope and s.scope_user_id is not distinct from v_scope_user;
end $$;
revoke all on function public.reopen_month(uuid, date, public.closing_scope) from public, anon;
grant execute on function public.reopen_month(uuid, date, public.closing_scope) to authenticated;
