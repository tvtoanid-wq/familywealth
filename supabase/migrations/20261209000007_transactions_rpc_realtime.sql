-- Phase 4b: lưu giao dịch nguyên tử (kèm dòng danh mục), ghi nhớ thói quen Quick Add, thông báo thay đổi cho các máy khác.

-- 1. Tạo giao dịch + dòng danh mục trong CÙNG 1 transaction (ràng buộc "tổng dòng = tổng tiền" kiểm tra khi commit).
--    Idempotent theo client_id: gửi lại (mất mạng, bấm 2 lần, hàng đợi offline) chỉ có 1 bản ghi (TX-18).
--    SECURITY INVOKER: RLS vẫn áp dụng đầy đủ.
create or replace function public.create_transaction(p_family_id uuid, p_tx jsonb, p_lines jsonb default '[]'::jsonb)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid;
  v_client uuid := (p_tx->>'client_id')::uuid;
begin
  if auth.uid() is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select t.id into v_id from public.transactions t where t.family_id = p_family_id and t.client_id = v_client;
  if v_id is not null then return v_id; end if;

  insert into public.transactions (
    family_id, client_id, tx_type, occurred_on, amount, from_account_id, to_account_id, quantity_delta,
    for_whom_kind, is_family_expense, is_investment, event_id, refund_of_tx_id, adjustment_reason, note, source, created_by)
  values (
    p_family_id, v_client, (p_tx->>'tx_type')::public.tx_type, (p_tx->>'occurred_on')::date, (p_tx->>'amount')::bigint,
    nullif(p_tx->>'from_account_id', '')::uuid, nullif(p_tx->>'to_account_id', '')::uuid, nullif(p_tx->>'quantity_delta', '')::numeric,
    'FAMILY', coalesce((p_tx->>'is_family_expense')::boolean, false), coalesce((p_tx->>'is_investment')::boolean, false),
    nullif(p_tx->>'event_id', '')::uuid, nullif(p_tx->>'refund_of_tx_id', '')::uuid,
    nullif(p_tx->>'adjustment_reason', '')::public.adjustment_reason, nullif(p_tx->>'note', ''),
    coalesce(nullif(p_tx->>'source', '')::public.tx_source, 'FORM'), auth.uid())
  returning id into v_id;

  insert into public.transaction_lines (family_id, transaction_id, category_id, amount)
  select p_family_id, v_id, (l->>'category_id')::uuid, (l->>'amount')::bigint from jsonb_array_elements(p_lines) l;
  return v_id;
end $$;
revoke all on function public.create_transaction(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.create_transaction(uuid, jsonb, jsonb) to authenticated;

-- 2. Ghi nhớ thói quen: lần sau gõ cùng từ khóa → gợi ý đúng danh mục & ví (QA-20).
create or replace function public.bump_quick_add_memory(p_family_id uuid, p_keyword text, p_category_id uuid, p_account_id uuid)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if auth.uid() is null or coalesce(trim(p_keyword), '') = '' then return; end if;
  insert into public.quick_add_memory (family_id, user_id, keyword, category_id, account_id)
  values (p_family_id, auth.uid(), lower(trim(p_keyword)), p_category_id, p_account_id)
  on conflict (family_id, coalesce(user_id, '00000000-0000-0000-0000-000000000000'::uuid), keyword)
  do update set category_id = excluded.category_id, account_id = excluded.account_id,
                hits = public.quick_add_memory.hits + 1, last_used_at = now();
end $$;
revoke all on function public.bump_quick_add_memory(uuid, text, uuid, uuid) from public, anon;
grant execute on function public.bump_quick_add_memory(uuid, text, uuid, uuid) to authenticated;

-- 3. Đồng bộ nhiều máy: mỗi thay đổi phát một tín hiệu "có cập nhật" (không kèm dữ liệu) lên kênh riêng của gia đình.
--    Chỉ chạy trên Supabase thật (có schema realtime); môi trường test Postgres thuần bỏ qua.
do $outer$
begin
  if exists (select 1 from pg_namespace where nspname = 'realtime') and to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    execute $f$
      create or replace function public.tg_notify_family_change() returns trigger
      language plpgsql security definer set search_path = '' as $b$
      declare v_family uuid := coalesce(new.family_id, old.family_id);
      begin
        perform realtime.send(jsonb_build_object('t', tg_table_name), 'change', 'family:' || v_family::text, true);
        return null;
      end $b$ $f$;
    execute 'drop trigger if exists notify_change on public.transactions';
    execute 'create trigger notify_change after insert or update on public.transactions for each row execute function public.tg_notify_family_change()';
    execute 'drop trigger if exists notify_change on public.accounts';
    execute 'create trigger notify_change after insert or update on public.accounts for each row execute function public.tg_notify_family_change()';
    execute 'drop trigger if exists notify_change on public.savings_goals';
    execute 'create trigger notify_change after insert or update on public.savings_goals for each row execute function public.tg_notify_family_change()';
    execute 'drop trigger if exists notify_change on public.recurring_rules';
    execute 'create trigger notify_change after insert or update on public.recurring_rules for each row execute function public.tg_notify_family_change()';
    execute 'drop policy if exists family_members_receive on realtime.messages';
    execute $p$
      create policy family_members_receive on realtime.messages for select to authenticated
      using (realtime.topic() like 'family:%' and public.is_family_member(substr(realtime.topic(), 8)::uuid)) $p$;
  end if;
end $outer$;
