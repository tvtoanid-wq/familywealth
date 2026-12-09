-- Phase 6: rà soát bảo mật. Bảng/view tạo sau migration 0004 có thể nhận quyền mặc định cho anon
-- (Supabase cấp sẵn qua default privileges). Thu hồi toàn bộ quyền của anon trên public.
revoke all on all tables    in schema public from anon;
revoke all on all sequences in schema public from anon;
revoke execute on all functions in schema public from anon;
alter default privileges in schema public revoke all on tables    from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon;
