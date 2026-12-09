-- =====================================================================
-- FamilyWealth — 0006: Ảnh đại diện tự chọn (Phase 2 bổ sung)
-- Ảnh được thu nhỏ trên điện thoại (192×192 JPEG) rồi lưu dạng data URL ngay trong hồ sơ
-- thành viên (≈ 15–30 KB) — không cần Supabase Storage (D-99).
-- =====================================================================
alter table public.family_members
  add column avatar_custom boolean not null default false;

alter table public.family_members
  add constraint family_members_avatar_ck check (
    avatar_url is null
    or (avatar_url ~ '^https://' and length(avatar_url) <= 2048)
    or (avatar_url ~ '^data:image/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$' and length(avatar_url) <= 60000)
  );

grant update (avatar_custom) on public.family_members to authenticated;
