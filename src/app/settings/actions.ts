"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireMember } from "@/lib/session";
import { isValidAvatarDataUrl } from "@/lib/core/profile";

export async function createInviteAction(): Promise<{ code?: string; error?: string }> {
  const s = await requireMember();
  if (s.membership.role !== "ADMIN") return { error: "Chỉ người quản lý tạo được mã mời" };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("create_invite", { p_family_id: s.membership.familyId });
  if (error || !data) return { error: "Chưa tạo được mã mời, vui lòng thử lại" };
  refresh();
  return { code: String(data) };
}

export async function revokeInviteAction(inviteId: string): Promise<{ error?: string }> {
  const s = await requireMember();
  if (!z.uuid().safeParse(inviteId).success) return { error: "Mã không hợp lệ" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("invites").update({ revoked_at: new Date().toISOString() })
    .eq("id", inviteId).eq("family_id", s.membership.familyId);
  if (error) return { error: "Chưa thu hồi được" };
  refresh();
  return {};
}

export async function leaveFamilyAction(confirmText: string): Promise<{ error?: string }> {
  const s = await requireMember();
  if (confirmText.trim().toUpperCase() !== "RỜI") return { error: "Gõ RỜI để xác nhận" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("leave_family", { p_family_id: s.membership.familyId });
  if (error) {
    return { error: error.message.includes("FAMILY_NEEDS_ADMIN")
      ? "Bạn là người quản lý duy nhất. Hãy chuyển quyền quản lý cho người khác trước khi rời."
      : "Chưa rời được, vui lòng thử lại" };
  }
  await supabase.from("user_settings").update({ onboarding_done: {} }).eq("user_id", s.userId);
  redirect("/onboarding");
}

const displayNameSchema = z.string().trim().min(1, "Vui lòng nhập tên").max(40, "Tối đa 40 ký tự");

export async function updateDisplayNameAction(name: string): Promise<{ error?: string }> {
  const s = await requireMember();
  const parsed = displayNameSchema.safeParse(name);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("family_members").update({ display_name: parsed.data })
    .eq("family_id", s.membership.familyId).eq("user_id", s.userId).is("left_at", null);
  if (error) return { error: "Chưa lưu được tên" };
  refresh();
  return {};
}

/** dataUrl = ảnh tự chọn (đã thu nhỏ trên máy); null = quay về ảnh Google. */
export async function updateAvatarAction(dataUrl: string | null): Promise<{ error?: string }> {
  const s = await requireMember();
  if (dataUrl !== null && !isValidAvatarDataUrl(dataUrl)) return { error: "Ảnh không hợp lệ hoặc quá lớn" };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("family_members")
    .update(dataUrl ? { avatar_url: dataUrl, avatar_custom: true } : { avatar_url: s.avatarUrl, avatar_custom: false })
    .eq("family_id", s.membership.familyId).eq("user_id", s.userId).is("left_at", null);
  if (error) return { error: "Chưa lưu được ảnh, vui lòng thử lại" };
  refresh();
  return {};
}
