-- =====================================================================
-- FamilyWealth — 0003: Tạo gia đình, mã mời, dữ liệu mặc định (danh mục & Lọ)
-- =====================================================================

-- ---------- Danh mục & Lọ mặc định (docs/04_DEFAULT_CATEGORIES.md) ----------
create or replace function public.seed_family_defaults(p_family_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.jars_config(family_id) values (p_family_id) on conflict do nothing;

  insert into public.categories(family_id, name, kind, jar_code, sort_order, is_system, system_key)
  select p_family_id, c.name, c.kind::public.category_kind, c.jar::public.jar_code, c.ord, c.sys, c.key
  from (values
    -- Chi: Thiết yếu
    ('Đi chợ','EXPENSE','NEC',10,false,null),
    ('Ăn uống ở nhà','EXPENSE','NEC',20,false,null),
    ('Điện','EXPENSE','NEC',30,false,null),
    ('Nước','EXPENSE','NEC',40,false,null),
    ('Internet & điện thoại','EXPENSE','NEC',50,false,null),
    ('Tiền nhà / phí quản lý','EXPENSE','NEC',60,false,null),
    ('Gas & đồ gia dụng nhỏ','EXPENSE','NEC',70,false,null),
    ('Xăng xe','EXPENSE','NEC',80,false,null),
    ('Gửi xe, cầu đường','EXPENSE','NEC',90,false,null),
    ('Sửa xe, bảo dưỡng','EXPENSE','NEC',100,false,null),
    ('Đi lại (taxi, grab, xe khách)','EXPENSE','NEC',110,false,null),
    ('Học phí con','EXPENSE','NEC',120,false,null),
    ('Sữa, bỉm, đồ dùng con','EXPENSE','NEC',130,false,null),
    ('Y tế, thuốc men','EXPENSE','NEC',140,false,null),
    ('Bảo hiểm','EXPENSE','NEC',150,false,null),
    ('Giúp việc, dịch vụ nhà','EXPENSE','NEC',160,false,null),
    ('Lãi vay','EXPENSE','NEC',170,true,'LOAN_INTEREST'),
    -- Chi: Giáo dục
    ('Học thêm, năng khiếu','EXPENSE','EDU',200,false,null),
    ('Sách, văn phòng phẩm','EXPENSE','EDU',210,false,null),
    ('Khóa học người lớn','EXPENSE','EDU',220,false,null),
    -- Chi: Hưởng thụ
    ('Ăn ngoài, cà phê','EXPENSE','PLAY',300,false,null),
    ('Mua sắm quần áo','EXPENSE','PLAY',310,false,null),
    ('Giải trí, phim, game','EXPENSE','PLAY',320,false,null),
    ('Du lịch','EXPENSE','PLAY',330,false,null),
    ('Làm đẹp, thể thao','EXPENSE','PLAY',340,false,null),
    -- Chi: Cho đi
    ('Hiếu hỉ (cưới, ma, mừng)','EXPENSE','GIVE',400,false,null),
    ('Biếu bố mẹ hai bên','EXPENSE','GIVE',410,false,null),
    ('Từ thiện','EXPENSE','GIVE',420,false,null),
    ('Quà tặng','EXPENSE','GIVE',430,false,null),
    ('Chi hộ không thu hồi','EXPENSE','GIVE',440,true,'REIMBURSEMENT_WRITE_OFF'),
    -- Chi: Tiết kiệm dài hạn / Tự do tài chính
    ('Mua sắm lớn trong nhà','EXPENSE','LTSS',500,false,null),
    ('Phí đầu tư, phí giao dịch','EXPENSE','FFA',600,false,null),
    -- Chi hệ thống, không thuộc Lọ (is_investment)
    ('Lỗ đầu tư','EXPENSE',null,900,true,'INVESTMENT_LOSS'),
    -- Thu
    ('Lương','INCOME',null,1000,false,null),
    ('Thưởng','INCOME',null,1010,false,null),
    ('Kinh doanh, làm thêm','INCOME',null,1020,false,null),
    ('Cho thuê','INCOME',null,1030,false,null),
    ('Lãi tiết kiệm','INCOME',null,1040,true,'SAVINGS_INTEREST'),
    ('Cổ tức, lãi đầu tư','INCOME',null,1050,false,null),
    ('Được biếu, được tặng','INCOME',null,1060,false,null),
    ('Hoàn tiền, cashback','INCOME',null,1070,false,null),
    ('Thu khác','INCOME',null,1080,false,null),
    ('Lãi đầu tư (bán tài sản)','INCOME',null,1900,true,'INVESTMENT_GAIN')
  ) as c(name, kind, jar, ord, sys, key);
end $$;

-- ---------- Tạo gia đình (người tạo là ADMIN) ----------
create or replace function public.create_family(p_name text, p_display_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_family uuid;
begin
  if v_uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if exists (select 1 from public.family_members where user_id = v_uid and left_at is null) then
    raise exception 'ALREADY_IN_FAMILY'; -- [Giả định D-32] mỗi người thuộc 1 gia đình
  end if;
  insert into public.families(name, created_by) values (trim(p_name), v_uid) returning id into v_family;
  insert into public.family_members(family_id, user_id, role, display_name)
  values (v_family, v_uid, 'ADMIN', trim(p_display_name));
  insert into public.user_settings(user_id) values (v_uid) on conflict do nothing;
  perform public.seed_family_defaults(v_family);
  return v_family;
end $$;

-- ---------- Tạo mã mời 6 ký tự (chỉ ADMIN) ----------
-- Bảng chữ bỏ ký tự dễ nhầm 0/O, 1/I/L (31 ký tự).
create or replace function public.create_invite(p_family_id uuid, p_email text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code text;
  v_bytes bytea;
  i int;
begin
  if not public.is_family_admin(p_family_id) then raise exception 'ONLY_ADMIN'; end if;
  loop
    v_bytes := uuid_send(gen_random_uuid());
    v_code := '';
    for i in 0..5 loop  -- 6 byte đầu của UUID v4 là ngẫu nhiên hoàn toàn
      v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, i) % 31) + 1, 1);
    end loop;
    exit when not exists (select 1 from public.invites where code = v_code);
  end loop;
  insert into public.invites(family_id, code, email, created_by)
  values (p_family_id, v_code, nullif(trim(lower(p_email)), ''), auth.uid());
  return v_code;
end $$;

-- ---------- Tham gia gia đình bằng mã mời ----------
-- Trả về trạng thái (không raise) để lần nhập sai vẫn được ghi lại phục vụ giới hạn số lần.
-- Kết quả: OK | INVALID | LOCKED | ALREADY_IN_FAMILY | NOT_AUTHENTICATED
create or replace function public.join_family(p_code text, p_display_name text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_invite public.invites;
  v_fails int;
begin
  if v_uid is null then return 'NOT_AUTHENTICATED'; end if;

  select count(*) into v_fails from public.invite_attempts
  where user_id = v_uid and not success and attempted_at > now() - interval '15 minutes';
  if v_fails >= 5 then return 'LOCKED'; end if;

  select * into v_invite from public.invites
  where code = upper(trim(p_code)) and revoked_at is null and used_at is null and expires_at > now();

  if not found then
    insert into public.invite_attempts(user_id, success) values (v_uid, false);
    return 'INVALID';
  end if;

  if exists (select 1 from public.family_members where user_id = v_uid and left_at is null) then
    return 'ALREADY_IN_FAMILY';
  end if;

  insert into public.family_members(family_id, user_id, role, display_name)
  values (v_invite.family_id, v_uid, 'MEMBER', trim(p_display_name));
  update public.invites set used_by = v_uid, used_at = now() where id = v_invite.id;
  insert into public.user_settings(user_id) values (v_uid) on conflict do nothing;
  insert into public.invite_attempts(user_id, success) values (v_uid, true);
  return 'OK';
end $$;
