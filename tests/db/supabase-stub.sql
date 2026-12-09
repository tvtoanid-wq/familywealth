-- =====================================================================
-- CHỈ DÙNG CHO TEST TRÊN POSTGRES THƯỜNG (local / CI). KHÔNG chạy trên Supabase.
-- Giả lập phần tối thiểu của Supabase: schema auth, auth.users, auth.uid(),
-- các role anon/authenticated/service_role và quyền mặc định như Supabase.
-- =====================================================================
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;

create schema if not exists auth;
create table if not exists auth.users (
  id    uuid primary key,
  email text
);

-- Giống Supabase: đọc "sub" trong JWT claims của request hiện tại
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(coalesce(
    current_setting('request.jwt.claim.sub', true),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  ), '')::uuid;
$$;

grant usage on schema auth, public to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;

-- Supabase mặc định cấp ALL cho anon/authenticated trên bảng mới ở schema public.
-- Giả lập để chứng minh migration 0004 đã thu hồi đúng.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
