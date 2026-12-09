-- =====================================================================
-- FamilyWealth — 0005: Phase 2 — Wizard khởi tạo & quản lý thành viên
-- =====================================================================

-- ---------- Tạo Account + giao dịch "Số dư đầu kỳ" trong 1 lần gọi (nguyên tử) ----------
-- SECURITY INVOKER: chạy với quyền người gọi → mọi RLS của accounts/transactions vẫn áp dụng.
-- p_account: các trường của bảng accounts (JSON). family_id/owner/created_by do hàm tự đặt.
-- p_opening_amount: số dương. Tài sản → tiền VÀO tài khoản; Nợ (thẻ tín dụng, khoản vay) → tiền RA
--   (số dư âm = đang nợ, D-03). 0 hoặc null → không tạo giao dịch đầu kỳ.
-- p_quantity: số lượng vàng/ngoại tệ/CK (tùy chọn).
create or replace function public.create_account_with_opening(
  p_family_id uuid,
  p_account jsonb,
  p_opening_amount bigint default null,
  p_opening_on date default null,
  p_quantity numeric default null,
  p_client_id uuid default null
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  r public.accounts;
  v_id uuid;
  v_liability boolean;
begin
  if v_uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if p_opening_amount is not null and p_opening_amount < 0 then raise exception 'OPENING_MUST_BE_POSITIVE'; end if;
  if p_quantity is not null and p_quantity <= 0 then raise exception 'QUANTITY_MUST_BE_POSITIVE'; end if;

  r := jsonb_populate_record(null::public.accounts, p_account);

  insert into public.accounts(
    family_id, name, account_type, location, owner_user_id, visibility, institution, last4, note,
    credit_limit, statement_day, due_day, term_months, interest_rate, opened_on, maturity_on, auto_renew,
    interest_payout, asset_code, unit, custodian, cost_basis, docs_location, debtor_name, expected_collect_on,
    loan_principal, repay_day, repay_method, created_by)
  values (
    p_family_id, trim(r.name), r.account_type, trim(r.location), v_uid, coalesce(r.visibility, 'SHARED'),
    nullif(trim(r.institution), ''), r.last4, nullif(trim(r.note), ''),
    r.credit_limit, r.statement_day, r.due_day, r.term_months, r.interest_rate, r.opened_on, r.maturity_on, r.auto_renew,
    r.interest_payout, nullif(trim(r.asset_code), ''), r.unit, nullif(trim(r.custodian), ''), r.cost_basis,
    nullif(trim(r.docs_location), ''), nullif(trim(r.debtor_name), ''), r.expected_collect_on,
    r.loan_principal, r.repay_day, r.repay_method, v_uid)
  returning id into v_id;

  if coalesce(p_opening_amount, 0) > 0 then
    v_liability := r.account_type in ('CREDIT_CARD', 'LOAN');
    insert into public.transactions(
      family_id, client_id, tx_type, occurred_on, amount, from_account_id, to_account_id,
      quantity_delta, adjustment_reason, note, source, created_by)
    values (
      p_family_id, coalesce(p_client_id, gen_random_uuid()), 'ADJUSTMENT',
      coalesce(p_opening_on, (now() at time zone 'Asia/Ho_Chi_Minh')::date), p_opening_amount,
      case when v_liability then v_id end, case when v_liability then null else v_id end,
      p_quantity, 'OPENING', 'Số dư đầu kỳ', 'WIZARD', v_uid);
  end if;

  return v_id;
end $$;

revoke execute on function public.create_account_with_opening(uuid, jsonb, bigint, date, numeric, uuid) from public, anon;
grant execute on function public.create_account_with_opening(uuid, jsonb, bigint, date, numeric, uuid) to authenticated;

-- ---------- Rời gia đình ----------
-- Account RIÊNG đi theo người đó (vẫn thuộc owner, người còn lại vốn không thấy); Account CHUNG ở lại.
-- Bỏ ví mặc định đang trỏ tới Account chung. ADMIN cuối cùng không rời được (trigger FAMILY_NEEDS_ADMIN).
create or replace function public.leave_family(p_family_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  update public.family_members
     set left_at = now(), default_account_id = null
   where family_id = p_family_id and user_id = auth.uid() and left_at is null;
  if not found then raise exception 'NOT_A_MEMBER'; end if;
end $$;

revoke execute on function public.leave_family(uuid) from public, anon;
grant execute on function public.leave_family(uuid) to authenticated;
